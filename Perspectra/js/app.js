import { distance, fromDisplay, toDisplay } from "./geometry.js";
import { loadFile, loadSampleDocument } from "./image-processing.js";
import { copyMath, copyText, downloadMath, downloadPNG, downloadText, downloadDocx } from "./export.js";
import { bindEditor, plainText } from "./editor.js";
import { extractText } from "./ocr.js";
import { byId, compact, drawInput, input, output, render, renderProgress, showFeedback, tabs } from "./ui.js";
import {
  cancelOCR, clearImage, correct, createState, currentResultGuard, finishDrag, movePin,
  replaceImage, setCorners, startDrag
} from "./state.js";

const state = createState();
const refresh = () => render(state);
const confirmDiscard = () => window.confirm("Discard manually edited text and continue?");
const beforeCompute = () => {
  refresh();
  return new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
};

function announce(message) {
  state.message = message;
  showFeedback(state);
  setTimeout(() => {
    if (state.message === message) {
      state.message = "";
      showFeedback(state);
    }
  }, 3500);
}

function reportError(error) {
  state.error = error.message;
  state.copyFeedback = null;
  showFeedback(state);
}

function menu(open) {
  byId("menu").setAttribute("aria-expanded", String(open));
  byId("nav").classList.toggle("open", open);
}
byId("menu").onclick = () => menu(!byId("nav").classList.contains("open"));
document.addEventListener("click", e => {
  if (!e.target.closest(".sidebar")) menu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && byId("nav").classList.contains("open")) {
    menu(false);
    byId("menu").focus();
  }
});
byId("nav").addEventListener("focusout", e => {
  if (e.relatedTarget && !e.relatedTarget.closest(".sidebar")) menu(false);
});

const pages = [...document.querySelectorAll(".nav-item")];
function currentPage() {
  return pages.find(button => button.dataset.tab === location.hash.slice(1))?.dataset.tab ?? "home";
}

/** Keep all six routes in this document so page changes retain the crop and edits. */
function navigate(view, panel = state.panel, record = true) {
  menu(false);
  if (record && view !== currentPage()) history.pushState(null, "", "#" + view);
  state.view = view;
  state.panel = panel;
  refresh();
  byId("main").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
for (const button of document.querySelectorAll(".nav-item, [data-go]")) {
  button.onclick = () => navigate(button.dataset.tab || button.dataset.go, button.dataset.panel);
}
window.addEventListener("hashchange", () => navigate(currentPage(), state.panel, false));
byId("backStudio").onclick = () => navigate("studio");
byId("exploreBtn").onclick = () => navigate("math-log");
byId("editBtn").onclick = () => navigate("studio", "adjust");
tabs.forEach((tab, index) => {
  tab.onclick = () => {
    state.panel = tab.getAttribute("aria-controls");
    refresh();
    tab.focus();
  };
  tab.onkeydown = e => {
    const target = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    tabs[(target + tabs.length) % tabs.length].click();
  };
});
function layout() {
  menu(false);
  if (compact.matches && state.ocrProgress) state.panel = "text";
  byId("inspector").open = !compact.matches;
  refresh();
}
compact.addEventListener("change", layout);
new ResizeObserver(() => drawInput(state)).observe(input);

async function openDocument(load) {
  const pending = replaceImage(state, load, confirmDiscard, beforeCompute);
  const request = state.loadId;
  refresh();
  await pending;
  if (state.loadId === request) refresh();
}

const fileInput = byId("imageUpload");
byId("uploadTrigger").onclick = byId("chooseFile").onclick = byId("homeUpload").onclick = () => {
  fileInput.click();
};
fileInput.onchange = () => {
  const file = fileInput.files[0];
  // State owns the file after selection. Release the input's reference so
  // clearing the document frees it and choosing the same file fires change.
  fileInput.value = "";
  if (file) {
    if (state.view !== "studio") navigate("studio", "adjust");
    openDocument(() => loadFile(file));
  }
};
byId("sampleBtn").onclick = byId("mobileSample").onclick = () => {
  navigate("studio");
  openDocument(loadSampleDocument);
};
byId("clearBtn").onclick = () => {
  clearImage(state, confirmDiscard);
  refresh();
  if (!state.image) {
    byId("pinForm").reset();
    byId("sourceSize").textContent = "";
    byId("chooseFile").focus();
  }
};
byId("rectifyBtn").onclick = async () => {
  const id = state.loadId;
  await correct(state, beforeCompute);
  if (id !== state.loadId) return;
  if (state.result && compact.matches && state.view === "studio") {
    navigate("studio", "preview");
  } else {
    refresh();
    if (state.result) announce("Document rectified. Quality analysis complete.");
  }
};
byId("resetBtn").onclick = async () => {
  await setCorners(state, state.image.corners, confirmDiscard, beforeCompute);
  refresh();
};
byId("gridToggle").onchange = event => {
  state.grid = event.target.checked;
  drawInput(state);
};
byId("compareBtn").onclick = () => {
  state.compare = !state.compare;
  refresh();
};
for (const btn of document.querySelectorAll("[data-close]")) btn.onclick = () => btn.closest("dialog").close();
byId("expandBtn").onclick = byId("expandProof").onclick = () => {
  const zoom = byId("largeCanvas");
  zoom.width = output.width;
  zoom.height = output.height;
  zoom.getContext("2d").drawImage(output, 0, 0);
  byId("zoom").showModal();
};
byId("zoom").onclose = () => { byId("largeCanvas").width = 0; };

const fields = [...document.querySelectorAll("#pinForm input")];
byId("coordinatesBtn").onclick = () => {
  const { source, pixels } = state.image;
  byId("sourceSize").textContent = "Source " + source.width + " × " + source.height +
    " px · Working image " + pixels.width + " × " + pixels.height + " px";
  fields.forEach((field, k) => {
    field.max = (k % 2 ? source.height : source.width) - 1;
    field.value = state.corners[Math.floor(k / 2)][k % 2];
  });
  byId("pins").showModal();
  fields[0].focus();
};
byId("pinForm").onkeydown = e => {
  if (e.target.tagName !== "INPUT" || !["ArrowUp","ArrowDown"].includes(e.key)) return;
  e.preventDefault();
  const value = Number(e.target.value) + (e.key === "ArrowUp" ? 1 : -1);
  e.target.value = Math.max(0, Math.min(Number(e.target.max), value));
};
byId("pinForm").onsubmit = async e => {
  e.preventDefault();
  const points = state.corners.map((_, k) => [fields[2*k].valueAsNumber, fields[2*k+1].valueAsNumber]);
  byId("pins").close();
  await setCorners(state, points, confirmDiscard, beforeCompute);
  refresh();
};

function pointer(event) {
  const rect = input.getBoundingClientRect();
  return { rect, point: [event.clientX - rect.left, event.clientY - rect.top] };
}

input.addEventListener("pointerdown", event => {
  if (!state.image || event.button !== 0 || state.drag) return;
  const { rect, point } = pointer(event);
  const distances = state.corners.map(p => distance(toDisplay(p, state.image.source, rect), point));
  const closest = Math.min(...distances);
  if (closest <= 28 && startDrag(state, event.pointerId, distances.indexOf(closest), point)) {
    try {
      input.setPointerCapture(event.pointerId);
    } catch {
      finishDrag(state, event.pointerId, true);
      reportError(new Error("Unable to capture the pointer. Try dragging the pin again."));
    }
  }
});

function updatePin(event) {
  const { press, pin } = state.drag;
  const { rect, point } = pointer(event);
  const dx = point[0] - press[0], dy = point[1] - press[1];
  // Apply the entire displacement to the original pin, including on pointerup.
  // A stationary click anywhere within the hit radius leaves it exactly unchanged.
  const [x, y] = toDisplay(pin, state.image.source, rect);
  const next = dx === 0 && dy === 0 ? pin : fromDisplay([x + dx, y + dy], state.image.source, rect);
  movePin(state, event.pointerId, next, confirmDiscard);
}

input.addEventListener("pointermove", event => {
  if (event.pointerId !== state.drag?.pointerId) return;
  const first = !state.drag.previous;
  updatePin(event);
  if (first) render(state);
  else drawInput(state);
});

for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
  input.addEventListener(type, async event => {
    if (event.pointerId !== state.drag?.pointerId) return;
    if (type === "pointerup") updatePin(event);
    await finishDrag(state, event.pointerId, type !== "pointerup", beforeCompute);
    render(state);
  });
}

for (const id of ["showH", "showInverse"]) {
  byId(id).onclick = () => {
    const inverse = id === "showInverse";
    byId("matrixHOut").hidden = inverse;
    byId("matrixHInvOut").hidden = !inverse;
    byId("showH").setAttribute("aria-pressed", String(!inverse));
    byId("showInverse").setAttribute("aria-pressed", String(inverse));
  };
}

async function extract() {
  if (state.ocrProgress) {
    cancelOCR(state);
    refresh();
    announce("Recognition cancelled.");
    return;
  }
  state.ocrMode = byId("ocrMode").value;
  const task = extractText(state, output, job => job ? renderProgress(state) : refresh(), () =>
    window.confirm("Replace your edits and formatting if extraction succeeds?"));
  const job = state.ocrProgress;
  await task;
  if (job && state.message && !job.controller.signal.aborted) announce(state.message);
}
byId("extractBtn").onclick = extract;
window.addEventListener("pagehide", () => {
  if (state.ocrProgress) {
    cancelOCR(state);
    refresh();
  }
});
byId("mobileExtract").onclick = () => {
  byId("textTab").click();
  if (!state.ocrDone && !state.ocrProgress) extract();
};
bindEditor(byId("editor"), document.querySelectorAll("[data-format]"), runs => {
  state.textRuns = runs;
  state.extractedText = plainText(runs);
  state.textEdited = true;
  state.exported = false;
  state.copyFeedback = null;
  state.ocrError = state.message = "";
  refresh();
});
function exportDocument(docx) {
  try {
    if (docx) downloadDocx(state.textRuns ?? [{ text: state.extractedText }]);
    else downloadText(state.extractedText);
    state.exported = true;
    refresh();
    announce((docx ? "DOCX" : "TXT") + " download started.");
  } catch (error) {
    reportError(error);
  }
}
byId("exportTextBtn").onclick = () => exportDocument(false);
byId("exportDocxBtn").onclick = () => exportDocument(true);
byId("downloadMathBtn").onclick = () => {
  if (!currentResultGuard(state)()) return;
  try {
    downloadMath(state.result);
    announce("Computation report download started.");
  } catch (error) {
    reportError(error);
  }
};
byId("downloadBtn").onclick = async () => {
  const isCurrent = currentResultGuard(state);
  if (!isCurrent()) return;
  state.exporting = true;
  refresh();
  try {
    await downloadPNG(output, isCurrent);
    if (isCurrent()) {
      announce("PNG download started.");
    }
  } catch (error) {
    if (isCurrent()) reportError(error);
  } finally {
    if (isCurrent()) {
      state.exporting = false;
      refresh();
    }
  }
};

for (const id of ["copyMathBtn", "copyMathBtn2", "copyTextBtn"]) {
  byId(id).addEventListener("click", async () => {
    const isCurrent = currentResultGuard(state);
    if (!isCurrent()) return;
    const feedback = {};
    state.message = "";
    state.copyFeedback = feedback;
    showFeedback(state);
    try {
      if (id === "copyTextBtn") await copyText(state.extractedText);
      else await copyMath(state.result);
      if (!isCurrent() || state.copyFeedback !== feedback) return;
      feedback.copied = id;
      setTimeout(() => {
        if (state.copyFeedback !== feedback) return;
        state.copyFeedback = null;
        showFeedback(state);
      }, 1500);
    } catch (error) {
      if (!isCurrent() || state.copyFeedback !== feedback) return;
      feedback.error = error.message || "Unable to copy the calculation.";
    }
    showFeedback(state);
  });
}

state.view = currentPage();
layout();
openDocument(loadSampleDocument);
