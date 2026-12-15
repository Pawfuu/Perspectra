import { basisAt, transformPoint } from "./math.js";
import { toDisplay } from "./geometry.js";
import { mathSummary } from "./export.js";

export const byId = id => document.getElementById(id);
export const input = byId("inputCanvas"), output = byId("outputCanvas");
const ctx = input.getContext("2d");
const basisCanvas = byId("basisPreviewCanvas");
const basisCtx = basisCanvas.getContext("2d");
const labels = ["TL", "TR", "BR", "BL"];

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

function drawBasisDiagram({ H, corners }) {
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

  const center = [0, 1].map(k => corners.reduce((s, p) => s + p[k], 0) / 4);
  const [i, j] = basisAt(H, center);
  const scale = 55 / Math.max(Math.hypot(...i), Math.hypot(...j));
  drawArrow(basisCtx, cx, cy, cx + scale * i[0], cy + scale * i[1], "#ef4444", "i'");
  drawArrow(basisCtx, cx, cy, cx + scale * j[0], cy + scale * j[1], "#10b981", "j'");
}

function drawGrid(result, display) {
  const project = (u, v) => display(transformPoint(result.inverse, u, v));
  const w = result.target.width - 1, h = result.target.height - 1;
  ctx.strokeStyle = "rgba(99,102,241,0.45)";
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
  const origin = project(0, 0);
  drawArrow(ctx, ...origin, ...project(w / 4, 0), "#ef4444", "u");
  drawArrow(ctx, ...origin, ...project(0, h / 4), "#10b981", "v");
}

export function drawInput({ image, corners, grid, result }) {
  if (!image) return;
  const { preview, source } = image;
  if (input.width !== preview.width || input.height !== preview.height) {
    input.width = preview.width;
    input.height = preview.height;
  }
  ctx.drawImage(preview, 0, 0);
  const display = p => toDisplay(p, source, preview);
  if (grid && result) drawGrid(result, display);
  const pins = corners.map(display);
  ctx.strokeStyle = "#4f46e5";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  pins.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.stroke();
  pins.forEach(([x,y], i) => {
    ctx.fillStyle = "#4f46e5";
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "white";
    ctx.stroke();
    ctx.fillStyle = "#1e1b4b";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText(labels[i], x + 13, y - 8);
  });
  byId("srcCoordsText").textContent = corners.map(p => "(" + p.map(Math.round).join(",") + ")").join(" ");
}

export function showView(state) {
  for (const btn of document.querySelectorAll(".nav-item")) {
    const selected = state.view === btn.dataset.tab;
    btn.classList.toggle("active", selected);
    btn.setAttribute("aria-pressed", String(selected));
    byId("tab-" + btn.dataset.tab).hidden = !selected;
  }
}

function showError(message) {
  byId("errorBox").textContent = message;
  byId("errorBox").hidden = !message;
}

const copyButtons = ["copyMathBtn", "copyMathBtn2"].map(id => {
  const button = byId(id);
  return { button, label: button.textContent };
});

export function showFeedback(state) {
  // Keep the banner in the layout until release so the canvas stays under the pin.
  showError(state.drag?.banner ?? (state.copyFeedback?.error || state.error));
  for (const { button, label } of copyButtons) {
    button.textContent = state.copyFeedback?.copied === button.id ? "Copied!" : label;
  }
}

const previewMatrix = M => M.map(row =>
  "[ " + row.map(x => Number(x.toPrecision(6)).toString().padStart(12)).join(" ") + " ]"
).join("\n");

function renderOutput(result) {
  const { pixels, H, inverse, determinant, quality } = result;
  output.width = pixels.width;
  output.height = pixels.height;
  output.getContext("2d").putImageData(new ImageData(pixels.data, pixels.width, pixels.height), 0, 0);
  byId("outSizeText").textContent = "Output: " + pixels.width + " × " + pixels.height + " px";
  byId("matrixHOut").textContent = previewMatrix(H);
  byId("matrixHInvOut").textContent = previewMatrix(inverse);
  byId("augMatrixOut").textContent = mathSummary(result);
  byId("detBadge").textContent = "Determinant: " + Number(determinant.toPrecision(7));
  byId("qualityScore").textContent = quality.score === null ? "—" : quality.score + "%";
  byId("qualityTip").textContent = quality.tip;
  drawBasisDiagram(result);
}

export function render(state) {
  const { result, processing, drag, image } = state;
  const valid = Boolean(result && !processing);
  showFeedback(state);
  drawInput(state);
  // A wrapped size label can change the height of the centered workspace row.
  const holdingSize = Boolean(drag?.previous?.result);
  byId("outSizeText").style.visibility = holdingSize ? "hidden" : "";
  byId("rectifyBtn").disabled = !image || !!processing || !!drag;
  for (const id of ["downloadBtn", "copyMathBtn", "copyMathBtn2"]) byId(id).disabled = !valid;
  byId("qInvertible").textContent = valid ? "Non-Singular" : "—";
  byId("qWarp").textContent = valid ? "Successful" : processing ? "Loading…" : "Pending";
  document.querySelector(".status-dot").hidden = !valid;
  document.querySelector(".score-ring").classList.toggle("unrated", !valid || result.quality.score === null);
  const step = processing || !image ? 0 : !valid ? 1 : state.exported ? 4 : 3;
  document.querySelectorAll(".step").forEach((element, i) => {
    element.classList.toggle("done", i < step);
    element.classList.toggle("active", i === step);
    element.querySelector(".step-dot").textContent = i < step ? "✓" : String(i + 1);
  });
  if (valid) {
    renderOutput(result);
    const { source, pixels } = image;
    if (pixels.width !== source.width || pixels.height !== source.height) {
      byId("outSizeText").textContent += " · Working image: " + pixels.width + " × " + pixels.height;
    }
  } else {
    output.getContext("2d").clearRect(0, 0, output.width, output.height);
    basisCtx.clearRect(0, 0, basisCanvas.width, basisCanvas.height);
    if (!holdingSize) byId("outSizeText").textContent = "—";
    for (const id of ["matrixHOut","matrixHInvOut","detBadge","augMatrixOut","qualityScore"]) {
      byId(id).textContent = "—";
    }
    byId("qualityTip").textContent = "";
  }
}
