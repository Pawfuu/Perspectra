import { distance, fromDisplay, toDisplay } from "./geometry.js";
import { loadFile, loadSampleDocument } from "./image-processing.js";
import { copyMath, downloadPNG } from "./export.js";
import { byId, drawInput, input, output, render, showFeedback, showView } from "./ui.js";
import {
  correct, createState, currentResultGuard, finishDrag, movePin, replaceImage, startDrag
} from "./state.js";

const state = createState();
const confirmDiscard = () => window.confirm("Discard manually edited text and continue?");

async function openDocument(load) {
  const pending = replaceImage(state, load, confirmDiscard);
  const request = state.loadId;
  render(state);
  await pending;
  if (state.loadId === request) render(state);
}

const fileInput = byId("imageUpload");
byId("uploadTrigger").addEventListener("click", () => {
  fileInput.value = "";
  fileInput.click();
});
fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  if (file) openDocument(() => loadFile(file));
});
byId("sampleBtn").addEventListener("click", () => openDocument(loadSampleDocument));
byId("rectifyBtn").addEventListener("click", () => {
  correct(state);
  render(state);
});
byId("gridToggle").addEventListener("change", event => {
  state.grid = event.target.checked;
  drawInput(state);
});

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
  input.addEventListener(type, event => {
    if (event.pointerId !== state.drag?.pointerId) return;
    if (type === "pointerup") updatePin(event);
    finishDrag(state, event.pointerId, type !== "pointerup");
    render(state);
  });
}

for (const btn of document.querySelectorAll(".nav-item")) {
  btn.addEventListener("click", () => {
    state.view = btn.dataset.tab;
    showView(state);
  });
}

function reportError(error) {
  state.error = error.message;
  state.copyFeedback = null;
  showFeedback(state);
}

byId("downloadBtn").addEventListener("click", async () => {
  const isCurrent = currentResultGuard(state);
  if (!isCurrent()) return;
  try {
    await downloadPNG(output, isCurrent);
    if (isCurrent()) {
      state.exported = true;
      render(state);
    }
  } catch (error) {
    if (isCurrent()) reportError(error);
  }
});

for (const id of ["copyMathBtn", "copyMathBtn2"]) {
  byId(id).addEventListener("click", async () => {
    const isCurrent = currentResultGuard(state);
    if (!isCurrent()) return;
    const feedback = {};
    state.copyFeedback = feedback;
    showFeedback(state);
    try {
      await copyMath(state.result);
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

showView(state);
openDocument(loadSampleDocument);
