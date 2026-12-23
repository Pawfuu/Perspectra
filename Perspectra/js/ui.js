import { renderQuality } from "./quality-view.js";
import { transformPoint } from "./math.js";
import { computation } from "./computation.js";
import { toDisplay } from "./geometry.js";
import { renderComputation } from "./math-view.js";
import { showDocument } from "./editor.js";

export const byId = id => document.getElementById(id);
export const input = byId("inputCanvas"), output = byId("outputCanvas");
const ctx = input.getContext("2d");
const basisCanvas = byId("basisPreviewCanvas");
const basisCtx = basisCanvas.getContext("2d");
export const compact = matchMedia("(max-width: 860px)");

function drawArrow(ctx, x1, y1, x2, y2, color, label) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 9 * Math.cos(angle - 0.4), y2 - 9 * Math.sin(angle - 0.4));
  ctx.lineTo(x2 - 9 * Math.cos(angle + 0.4), y2 - 9 * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();

  ctx.font = "bold 12px sans-serif";
  ctx.fillText(label, x2 + 5, y2 + 5);
}

function drawBasisDiagram({ dx: i, dy: j }) {
  const w = basisCanvas.width;
  const h = basisCanvas.height;
  const cx = w / 2;
  const cy = h / 2;

  basisCtx.clearRect(0, 0, w, h);

  basisCtx.strokeStyle = "#f1f5f9";
  basisCtx.lineWidth = 1;
  for (let x = 0; x <= w; x += 20) {
    basisCtx.beginPath();
    basisCtx.moveTo(x, 0);
    basisCtx.lineTo(x, h);
    basisCtx.stroke();
  }
  for (let y = 0; y <= h; y += 20) {
    basisCtx.beginPath();
    basisCtx.moveTo(0, y);
    basisCtx.lineTo(w, y);
    basisCtx.stroke();
  }

  basisCtx.strokeStyle = "#cbd5e1";
  basisCtx.beginPath();
  basisCtx.moveTo(cx, 0);
  basisCtx.lineTo(cx, h);
  basisCtx.moveTo(0, cy);
  basisCtx.lineTo(w, cy);
  basisCtx.stroke();

  const scale = 47 / Math.max(Math.hypot(...i), Math.hypot(...j));
  drawArrow(basisCtx, cx, cy, cx + scale * i[0], cy + scale * i[1], "#be2634", "x");
  drawArrow(basisCtx, cx, cy, cx + scale * j[0], cy + scale * j[1], "#087849", "y");
}

function drawGrid(result, display) {
  const project = (u, v) => display(transformPoint(result.inverse, u, v));
  const w = result.target.width - 1, h = result.target.height - 1;
  ctx.strokeStyle = "rgba(101,69,223,0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 1; k < 8; k++) {
    const u = w * k / 8, v = h * k / 8;
    ctx.moveTo(...project(u, 0));
    ctx.lineTo(...project(u, h));
    ctx.moveTo(...project(0, v));
    ctx.lineTo(...project(w, v));
  }
  ctx.stroke();
}


function sizeCanvas(canvas, { width, height }) {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  canvas.style.setProperty("--aspect", width / height);
}

export function drawInput({ image, corners, grid, result, drag, processing }) {
  if (!image) return;
  const { preview, source } = image;
  sizeCanvas(input, preview);
  ctx.drawImage(preview, 0, 0);
  const display = p => toDisplay(p, source, preview);
  if (grid && result) drawGrid(result, display);
  const pins = corners.map(display);
  // Keep pins legible at the CSS display size without resampling the source.
  const unit = input.width / (input.clientWidth || input.width);
  ctx.lineWidth = 2.25 * unit;
  ctx.strokeStyle = !result && !drag && !processing ? "#dc2626" : "#6545df";
  ctx.beginPath();
  pins.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.stroke();
  if (grid && result) {
    const { width, height } = result.target;
    const project = (u, v) => display(transformPoint(result.inverse, u, v));
    drawArrow(ctx, ...pins[0], ...project((width-1)/4, 0), "#be2634", "u");
    drawArrow(ctx, ...pins[0], ...project(0, (height-1)/4), "#087849", "v");
  }
  ctx.fillStyle = ctx.strokeStyle;
  ctx.strokeStyle = "white";
  pins.forEach(([x,y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, (i === drag?.index ? 11 : 8) * unit, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  byId("srcCoordsText").textContent = corners.map(p => "(" + p.map(Math.round).join(",") + ")").join(" ");
}

const steps = document.querySelectorAll(".step");
steps.forEach((item, i) => { item.dataset.short = ["Upload", "Adjust", "Rectify", "Extract", "Export"][i]; });
export const tabs = [...document.querySelectorAll("[role=tab]")];

function workflow(state, adjusting) {
  const { image, processing, result, drag, ocrDone } = state;
  if (!image || processing === "loading") return 0;
  if (processing === "rectifying") return 2;
  if (!result || drag?.previous || adjusting) return 1;
  if (state.ocrProgress) return 3;
  return ocrDone ? 4 : 3;
}

const introductions = {
  "math-log": "See how four corners become a flat page.",
  quality: "Review the measured image conditions and the estimated readability.",
  ocr: "Compare the corrected page with your editable English text.",
  help: "Learn how to correct, inspect and transcribe a page."
};

/** Move the same editor between Studio and the focused proofreading view.
 * No second state, duplicate OCR worker or HTML copy is needed. */
function arrangeWorkspace(view) {
  const editorPage = view === "ocr";
  const host = byId(editorPage ? "ocrWorkspace" : "studioWorkspace");
  if (byId("text").parentElement !== host) host.append(byId("text"));
  const proofHost = byId(view === "quality" ? "qualityProof" : "ocrWorkspace");
  if (byId("proof").parentElement !== proofHost) proofHost.prepend(byId("proof"));
  byId("proofCheck").hidden = !editorPage;
  byId("editorTitle").textContent = editorPage ? "Editable text" : "OCR editor";
  byId("openEditor").hidden = editorPage;
}

function showView(state) {
  const { view, panel, processing, image, result } = state;
  const studio = view === "studio";
  let title;
  for (const btn of document.querySelectorAll(".nav-item")) {
    const selected = view === btn.dataset.tab;
    btn.classList.toggle("active", selected);
    if (selected) {
      btn.setAttribute("aria-current", "page");
      title = btn.textContent.trim();
    } else btn.removeAttribute("aria-current");
    byId("tab-" + btn.dataset.tab).hidden = !selected;
  }
  if (document.body.dataset.view !== view) {
    document.body.dataset.view = view;
    arrangeWorkspace(view);
  }
  document.querySelector(".page-head").hidden = view === "home";
  const name = byId("documentName");
  name.hidden = view === "home" || view === "help" || !image || !!processing;
  name.textContent = image?.original?.name || "Sample document";
  byId("studioActions").hidden = !studio;
  byId("backStudio").hidden = studio;
  document.body.dataset.panel = panel;
  const adjusting = panel === "adjust";
  const mobile = compact.matches;
  const step = workflow(state, mobile && adjusting);
  const job = state.ocrProgress;
  const percent = job?.fraction == null ? "" : Math.round(job.fraction * 100) + "%";
  steps[3].style.setProperty("--fraction", percent || "0%");
  const heading = !studio || !mobile || !image ? title :
    adjusting ? "Adjust corners" : "Document results";
  byId("heading").textContent = heading;
  document.title = heading + " · Perspectra";
  const instruction = processing === "loading" ? "Loading image" :
    processing === "rectifying" ? "Rectifying document" : !image ? "Add a photo to begin" : adjusting ? "Align all four pins" :
    job ? (job.retrying ? "Pass 2 " : "Reading ") + (percent || "…") :
    step === 4 ? (state.exported ? "Text exported" : "Review and export") :
    state.ocrError ? "Retry OCR" : "Extract text";
  byId("subtitle").textContent = !studio ? introductions[view] ?? "" :
    mobile ? "Step " + (step + 1) + " of 5 · " + instruction : "Capture. Rectify. Extract. Learn.";
  byId("extractStep").textContent = job ? (percent ? (job.retrying ? "Pass 2 " : "OCR ") + percent : "Loading…") :
    state.ocrError && !state.ocrDone ? "Retry OCR" : "Extract text";
  steps.forEach((item, i) => {
    const done = i < step || (step === 4 && i === 4 && state.exported);
    const active = i === step && !done;
    item.classList.toggle("done", done);
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
    item.setAttribute("aria-label", item.lastElementChild.textContent + (done ? " completed" : active ? " current" : " pending"));
  });
  tabs.forEach(tab => {
    const id = tab.getAttribute("aria-controls");
    const selected = panel === id;
    tab.tabIndex = selected ? 0 : -1;
    tab.setAttribute("aria-selected", String(selected));
    if (mobile && studio) {
      byId(id).setAttribute("role", "tabpanel");
      byId(id).setAttribute("aria-labelledby", tab.id);
    } else {
      byId(id).removeAttribute("role");
      byId(id).removeAttribute("aria-labelledby");
    }
  });
  byId("editBtn").hidden = !result;
}

const copyButtons = ["copyMathBtn", "copyMathBtn2", "copyTextBtn"].map(id => {
  const button = byId(id);
  return { button, label: button.textContent };
});

export function showFeedback(state) {
  const error = state.drag?.banner ?? (state.copyFeedback?.error || state.error || state.ocrError);
  if (byId("errorBox").textContent !== error) byId("errorBox").textContent = error;
  byId("errorBox").hidden = !error;
  for (const { button, label } of copyButtons) {
    button.querySelector("span").textContent = state.copyFeedback?.copied === button.id ? "Copied!" : label;
  }
  const status = byId("notice");
  const message = state.processing === "loading" ? "Loading image…" :
    state.processing === "rectifying" ? "Rectifying document…" :
    state.copyFeedback?.copied ? "Copied to clipboard." : state.message;
  const next = message || (state.ocrProgress ? byId("ocrHelp").textContent :
    state.drag ? "Adjusting corners." : state.result ? "Rectification and quality analysis complete." :
    state.image ? "Adjust the corners before exporting." :
    "Upload a document or load the sample.");
  if (status.textContent !== next) status.textContent = next;
  status.className = message ? "toast" : "sr";
}

const previewMatrix = M => M.map(row =>
  row.map(x => Number(x.toPrecision(5)).toString().padStart(10)).join(" ")
).join("\n");

let paintedResult;
function paintResult(result, image) {
  if (paintedResult === result) return;
  paintedResult = result;
  // A committed result has passed the nonzero determinant and inverse checks.
  byId("qInvertible").textContent = result ? "Invertible" : "—";
  byId("qWarp").textContent = result ? "Successful" : "Pending";
  byId("mathDetails").hidden = !result;
  if (!result) {
    renderComputation(null);
    output.getContext("2d").clearRect(0, 0, output.width, output.height);
    basisCtx.clearRect(0, 0, basisCanvas.width, basisCanvas.height);
    for (const id of ["outSizeText","matrixHOut","matrixHInvOut","detBadge","forwardError","fullDet"]) {
      byId(id).textContent = "—";
    }
    return;
  }
  const { pixels, H, inverse, determinant, log } = result;
  sizeCanvas(output, pixels);
  output.getContext("2d").putImageData(new ImageData(pixels.data, pixels.width, pixels.height), 0, 0);
  const before = byId("beforeCanvas");
  sizeCanvas(before, image.preview);
  before.getContext("2d").drawImage(image.preview, 0, 0);
  byId("outSizeText").textContent = pixels.width + " × " + pixels.height + " px";
  byId("fullH").textContent = byId("matrixHOut").textContent = previewMatrix(H);
  byId("fullInverse").textContent = byId("matrixHInvOut").textContent = previewMatrix(inverse);
  byId("fullDet").textContent = byId("detBadge").textContent = "det(H) = " + Number(determinant.toPrecision(7));
  byId("forwardError").textContent = log.forwardError.toExponential(2) + " px";
  const data = computation(result);
  drawBasisDiagram(data);
  renderComputation(result, data);
}

let proofResult;
/** This smaller reference is for display only. OCR and exports use output. */
function renderProof(state, valid) {
  const canvas = byId("proofCanvas");
  const result = valid ? state.result : null;
  byId("expandProof").disabled = !valid;
  canvas.hidden = !valid;
  byId("proofEmpty").hidden = valid;
  byId("proofSize").textContent = valid ? output.width + " × " + output.height + " px" : "";
  if (!valid) {
    if (proofResult) canvas.width = 0;
    proofResult = null;
    return;
  }
  if (proofResult === result || !["quality","ocr"].includes(state.view)) return;
  const scale = Math.min(1, 1500 / Math.max(output.width, output.height));
  canvas.width = Math.round(output.width*scale);
  canvas.height = Math.round(output.height*scale);
  canvas.getContext("2d").drawImage(output,0,0,canvas.width,canvas.height);
  proofResult = result;
}

function renderEditor(state, valid) {
  const { ocrProgress: job, ocrError, ocrDone, extractedText } = state;
  const editing = ocrDone && !job;
  const editor = byId("editor");
  editor.hidden = !editing;
  showDocument(editor, state, valid && editing);
  byId("ocrMode").disabled = !!job;
  byId("formatTools").hidden = !editing;
  for (const button of document.querySelectorAll("[data-format]")) button.disabled = !valid;
  const review = state.ocrReview;
  const note = byId("ocrReview");
  note.hidden = !editing;
  if (editing && review) {
    const hasConfidence = Number.isFinite(review.confidence);
    const warning = review.uncertain > 0 || (hasConfidence && review.confidence < 85);
    note.classList.toggle("warning", warning);
    const details = review.uncertain ? "Check " + review.uncertain + " uncertain " +
      (review.uncertain === 1 ? "word" : "words") + " (" + review.examples.join(", ") + "). " :
      warning ? "Low recognition confidence. " : "";
    const confidence = hasConfidence ?
      "OCR confidence " + review.confidence + "/100 reflects the engine’s certainty about recognized words. It can miss lines. " :
      "OCR confidence unavailable. ";
    const size = review.pageWidth ? "OCR page " + review.pageWidth + " × " + review.pageHeight + " px. " : "";
    const message = size + confidence + details + "Verify numbers, formulas and spacing.";
    if (note.textContent !== message) note.textContent = message;
  }
  byId("ocrEmpty").hidden = editing;
  byId("ocrTitle").textContent = job ? (job.fraction === null ? job.stage || "Loading OCR…" :
    job.retrying ? "Checking a second pass…" : "Recognizing text…") :
    ocrError ? "Couldn’t extract text" : "Turn images into text";
  byId("ocrHelp").textContent = job ? (job.fraction === null ? (job.stage ? "Checking page detail and lighting…" : "Preparing English recognition…") :
    Math.round(job.fraction * 100) + "% of this pass") :
    ocrError || (valid ? "Choose a layout for English text. Use Receipt / table to keep prices with items." :
      "Rectify a page to enable English text extraction.");
  const progress = byId("progress");
  progress.hidden = !job;
  if (job?.fraction != null) progress.value = job.fraction;
  else progress.removeAttribute("value");
  byId("privacy").hidden = editing || state.view !== "ocr";
  byId("wordCount").hidden = !editing;
  byId("wordCount").textContent = (extractedText.match(/\S+/g)?.length ?? 0) + " words";
  for (const id of ["copyTextBtn","exportTextBtn","exportDocxBtn"]) {
    byId(id).hidden = !editing;
    byId(id).disabled = !valid || !editing || !extractedText.trim();
  }
  const button = byId("extractBtn");
  button.disabled = !valid;
  button.classList.toggle("primary", !editing && !job);
  button.classList.toggle("soft", !!editing || !!job);
  button.querySelector("span").textContent = job ? "Cancel" : editing ? "Re-extract" : ocrError ? "Retry OCR" : "Extract text";
  byId("mobileExtract").querySelector("span").textContent = editing ? "Review text" : job ? "View progress" : "Extract text";
}

// Worker events should not redraw the input, analysis or proofing canvases.
export function renderProgress(state) {
  showView(state);
  renderEditor(state, true);
  showFeedback(state);
}

export function render(state) {
  const { result, processing, drag, image } = state;
  const valid = Boolean(result && !processing);
  showView(state);
  input.hidden = !image;
  if (!image) {
    // A hidden canvas retains its backing pixels. Also clear the comparison
    // buffer when the last selection was invalid and paintResult already ran.
    for (const canvas of [input, output, byId("beforeCanvas")]) {
      if (canvas.width) canvas.width = 0;
    }
    byId("srcCoordsText").textContent = "";
  }
  byId("inputEmpty").hidden = !!image;
  byId("emptyTitle").textContent = processing ? "Loading image…" : "Add a document";
  for (const id of ["resetBtn", "coordinatesBtn", "gridToggle", "clearBtn"]) {
    byId(id).disabled = !image || !!processing || !!drag;
  }
  byId("rectifyBtn").disabled = !valid || !!drag || !!state.ocrProgress || state.exporting;
  if (processing === "rectifying") byId("rectifyBtn").setAttribute("aria-busy", "true");
  else byId("rectifyBtn").removeAttribute("aria-busy");
  byId("rectifyBtn").querySelector("span").textContent =
    processing === "rectifying" ? "Rectifying…" : "Rectify document";
  for (const id of ["copyMathBtn","copyMathBtn2","downloadMathBtn","expandBtn","compareBtn","mobileExtract","showH","showInverse"]) {
    byId(id).disabled = !valid;
  }
  byId("downloadBtn").disabled = !valid || state.exporting;
  const compare = valid && state.compare;
  byId("compareBtn").setAttribute("aria-pressed", String(compare));
  byId("compareBtn").querySelector("span").textContent = compare ? "Show result" : "Compare";
  output.hidden = !valid || compare;
  byId("beforeCanvas").hidden = !compare;
  byId("outputEmpty").hidden = valid;
  byId("outputEmpty").querySelector("span").textContent = processing === "rectifying" ? "Rectifying…" :
    processing ? "Loading image…" : image ? "Adjust the four corners to see a result." : "Rectify a page to preview it here.";
  renderQuality(valid ? result.quality : null, processing || drag?.previous ? "" : state.selectionError);
  byId("mathIntro").textContent = processing === "loading" ? "Loading the new image…" :
    processing === "rectifying" ? "Calculating the correction for these corners…" :
    valid ? "Values are rounded here. Copy or save the report for full precision." :
    !image ? "Open Document Studio to upload a photo or load the sample." :
    state.selectionError ? "This selection is invalid. Adjust the corners in Document Studio." :
    "Finish adjusting the corners to see the calculation.";
  paintResult(valid ? result : null, image);
  renderProof(state, valid);
  if (valid) byId("outSizeText").textContent = compare ? "Original image" : output.width + " × " + output.height + " px";
  renderEditor(state, valid);
  showFeedback(state);
  drawInput(state);
}
