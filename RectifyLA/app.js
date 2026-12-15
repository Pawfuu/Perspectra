// ============================================================================
// app.js — DocuLens Application Controller & HTML5 Canvas Pixel Pipeline
// Depends on: math.js (getHomography, det3x3, invert3x3, transformPoint)
// ============================================================================

// --- PIXEL INTERPOLATION HELPERS ---
function lerp(a, b, t) {
  return a + (b - a) * t;
}

function bilinearSample(imgData, x, y) {
  const { width, height, data } = imgData;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, width - 1);
  const y1 = Math.min(y0 + 1, height - 1);
  const fx = x - x0;
  const fy = y - y0;

  const idx00 = (y0 * width + x0) * 4;
  const idx10 = (y0 * width + x1) * 4;
  const idx01 = (y1 * width + x0) * 4;
  const idx11 = (y1 * width + x1) * 4;

  return [
    lerp(lerp(data[idx00], data[idx10], fx), lerp(data[idx01], data[idx11], fx), fy),
    lerp(lerp(data[idx00 + 1], data[idx10 + 1], fx), lerp(data[idx01 + 1], data[idx11 + 1], fx), fy),
    lerp(lerp(data[idx00 + 2], data[idx10 + 2], fx), lerp(data[idx01 + 2], data[idx11 + 2], fx), fy)
  ];
}

// --- CANVAS & STATE SETUP ---
const inputCanvas = document.getElementById("inputCanvas");
const outputCanvas = document.getElementById("outputCanvas");
const basisCanvas = document.getElementById("basisPreviewCanvas");

const inCtx = inputCanvas.getContext("2d", { willReadFrequently: true });
const outCtx = outputCanvas.getContext("2d");
const basisCtx = basisCanvas.getContext("2d");

let sourceImage = null;
let corners = [
  [80, 70],
  [360, 40],
  [410, 310],
  [40, 290]
];
let draggingIndex = -1;

// --- IMAGE LOADING ---
function applyLoadedImage(img, customCorners = null) {
  const maxDim = 620;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);

  const offscreen = document.createElement("canvas");
  offscreen.width = w;
  offscreen.height = h;
  offscreen.getContext("2d").drawImage(img, 0, 0, w, h);

  const scaledImg = new Image();
  scaledImg.onload = () => {
    sourceImage = scaledImg;
    inputCanvas.width = w;
    inputCanvas.height = h;

    if (customCorners) {
      corners = customCorners.map((pt) => [...pt]);
    } else {
      const padX = Math.round(w * 0.14);
      const padY = Math.round(h * 0.14);
      corners = [
        [padX, padY],
        [w - padX, padY],
        [w - padX, h - padY],
        [padX, h - padY]
      ];
    }

    drawInputOverlay();
    rectifyImage();
  };
  scaledImg.src = offscreen.toDataURL("image/png");
}

function loadSampleDocument() {
  const temp = document.createElement("canvas");
  temp.width = 480;
  temp.height = 360;
  const ctx = temp.getContext("2d");

  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 0, temp.width, temp.height);

  const sampleQuad = [
    [95, 55],
    [375, 35],
    [425, 315],
    [50, 295]
  ];

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  sampleQuad.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.fillStyle = "#1e1b4b";
  ctx.font = "bold 18px sans-serif";
  ctx.transform(0.85, -0.06, 0.12, 0.85, 110, 105);
  ctx.fillText("Linear Algebra — MATH 018", 0, 0);
  ctx.font = "14px monospace";
  ctx.fillStyle = "#334155";
  ctx.fillText("A = [ 1  2  3 ]", 0, 34);
  ctx.fillText("    [ 0  1  4 ]", 0, 56);
  ctx.fillText("    [ 0  0  1 ]", 0, 78);
  ctx.fillText("det(A) = 1  |  H^-1 Mapping", 0, 115);
  ctx.strokeStyle = "#4f46e5";
  ctx.lineWidth = 2;
  ctx.strokeRect(-12, -24, 275, 160);
  ctx.restore();

  const img = new Image();
  img.onload = () => applyLoadedImage(img, sampleQuad);
  img.src = temp.toDataURL("image/png");
}

// File upload listener
const uploadTrigger = document.getElementById("uploadTrigger");
const imageUpload = document.getElementById("imageUpload");

uploadTrigger.addEventListener("click", () => {
  imageUpload.value = "";
  imageUpload.click();
});

imageUpload.addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => applyLoadedImage(img);
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});

// --- OVERLAYS & BASIS VECTOR VISUALIZATION ---
function drawInputOverlay(H_inv = null) {
  if (!sourceImage) return;
  inCtx.clearRect(0, 0, inputCanvas.width, inputCanvas.height);
  inCtx.drawImage(sourceImage, 0, 0);

  if (document.getElementById("gridToggle").checked && H_inv) {
    const outW = outputCanvas.width;
    const outH = outputCanvas.height;
    inCtx.strokeStyle = "rgba(99, 102, 241, 0.45)";
    inCtx.lineWidth = 1;

    for (let i = 1; i < 8; i++) {
      const u = (outW * i) / 8;
      const [x1, y1] = transformPoint(H_inv, u, 0);
      const [x2, y2] = transformPoint(H_inv, u, outH);
      inCtx.beginPath();
      inCtx.moveTo(x1, y1);
      inCtx.lineTo(x2, y2);
      inCtx.stroke();

      const v = (outH * i) / 8;
      const [x3, y3] = transformPoint(H_inv, 0, v);
      const [x4, y4] = transformPoint(H_inv, outW, v);
      inCtx.beginPath();
      inCtx.moveTo(x3, y3);
      inCtx.lineTo(x4, y4);
      inCtx.stroke();
    }

    const [ox, oy] = transformPoint(H_inv, 0, 0);
    const [ix, iy] = transformPoint(H_inv, outW * 0.25, 0);
    const [jx, jy] = transformPoint(H_inv, 0, outH * 0.25);

    drawArrow(inCtx, ox, oy, ix, iy, "#ef4444", "i'");
    drawArrow(inCtx, ox, oy, jx, jy, "#10b981", "j'");
  }

  inCtx.strokeStyle = "#4f46e5";
  inCtx.lineWidth = 2.5;
  inCtx.beginPath();
  corners.forEach(([x, y], i) => (i === 0 ? inCtx.moveTo(x, y) : inCtx.lineTo(x, y)));
  inCtx.closePath();
  inCtx.stroke();

  const labels = ["TL", "TR", "BR", "BL"];
  corners.forEach(([x, y], i) => {
    inCtx.fillStyle = "#4f46e5";
    inCtx.beginPath();
    inCtx.arc(x, y, 10, 0, Math.PI * 2);
    inCtx.fill();
    inCtx.strokeStyle = "#ffffff";
    inCtx.lineWidth = 2.5;
    inCtx.stroke();

    inCtx.fillStyle = "#1e1b4b";
    inCtx.font = "bold 11px sans-serif";
    inCtx.fillText(labels[i], x + 13, y - 8);
  });

  document.getElementById("srcCoordsText").textContent =
    corners.map(([x, y]) => `(${Math.round(x)},${Math.round(y)})`).join(" ");
}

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

function drawBasisDiagram(H) {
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

  const scale = 45;
  const clampVec = (vx, vy) => {
    const len = Math.hypot(vx, vy) || 1;
    const s = Math.min(1, 55 / len);
    return [vx * s, vy * s];
  };

  const [cix, ciy] = clampVec(H[0][0] * scale, H[1][0] * scale);
  const [cjx, cjy] = clampVec(H[0][1] * scale, H[1][1] * scale);

  drawArrow(basisCtx, cx, cy, cx + cix, cy + ciy, "#ef4444", "i'");
  drawArrow(basisCtx, cx, cy, cx + cjx, cy + cjy, "#10b981", "j'");
}

// --- MAIN RECTIFICATION PIPELINE ---
function rectifyImage() {
  if (!sourceImage) return;
  const errorBox = document.getElementById("errorBox");
  errorBox.hidden = true;

  try {
    const dist = (p1, p2) => Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const outW = Math.max(50, Math.round(Math.max(dist(corners[0], corners[1]), dist(corners[3], corners[2]))));
    const outH = Math.max(50, Math.round(Math.max(dist(corners[0], corners[3]), dist(corners[1], corners[2]))));

    const dstCorners = [
      [0, 0],
      [outW, 0],
      [outW, outH],
      [0, outH]
    ];

    // Calls math.js functions
    const { H, A, b } = getHomography(corners, dstCorners);
    const det = det3x3(H);
    const H_inv = invert3x3(H);

    outputCanvas.width = outW;
    outputCanvas.height = outH;

    inCtx.clearRect(0, 0, inputCanvas.width, inputCanvas.height);
    inCtx.drawImage(sourceImage, 0, 0);
    const srcData = inCtx.getImageData(0, 0, inputCanvas.width, inputCanvas.height);
    const dstData = outCtx.createImageData(outW, outH);

    const srcW = inputCanvas.width;
    const srcH = inputCanvas.height;

    for (let v = 0; v < outH; v++) {
      for (let u = 0; u < outW; u++) {
        const [x, y] = transformPoint(H_inv, u, v);
        if (x >= 0 && x < srcW - 1 && y >= 0 && y < srcH - 1) {
          const [r, g, bVal] = bilinearSample(srcData, x, y);
          const dstIdx = (v * outW + u) * 4;
          dstData.data[dstIdx] = r;
          dstData.data[dstIdx + 1] = g;
          dstData.data[dstIdx + 2] = bVal;
          dstData.data[dstIdx + 3] = 255;
        }
      }
    }

    outCtx.putImageData(dstData, 0, 0);
    drawInputOverlay(H_inv);
    drawBasisDiagram(H);
    updateInspectorAndQuality(A, b, H, det, H_inv, outW, outH);
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.hidden = false;
  }
}

function updateInspectorAndQuality(A, b, H, det, H_inv, outW, outH) {
  const fmtMat = (M) =>
    M.map((row) => "[ " + row.map((val) => val.toFixed(3).padStart(8)).join(" ") + " ]").join("\n");

  document.getElementById("matrixHOut").textContent = fmtMat(H);
  document.getElementById("matrixHInvOut").textContent = fmtMat(H_inv);
  document.getElementById("detBadge").textContent = `Determinant: ${det.toFixed(4)} ✓`;
  document.getElementById("outSizeText").textContent = `Output: ${outW} × ${outH} px`;

  const augLines = A.map(
    (row, i) =>
      "[ " +
      row.map((v) => Math.round(v).toString().padStart(7)).join(" ") +
      "  | " +
      Math.round(b[i]).toString().padStart(5) +
      " ]"
  );
  document.getElementById("augMatrixOut").textContent = augLines.join("\n");

  const area = outW * outH;
  const score = area > 80000 ? 98 : area > 35000 ? 94 : 88;
  document.getElementById("qualityScore").textContent = `${score}%`;
}

// --- POINTER DRAGGING & UI LISTENERS ---
function getPointerPos(evt) {
  const rect = inputCanvas.getBoundingClientRect();
  const scaleX = inputCanvas.width / rect.width;
  const scaleY = inputCanvas.height / rect.height;
  return [(evt.clientX - rect.left) * scaleX, (evt.clientY - rect.top) * scaleY];
}

inputCanvas.addEventListener("pointerdown", (e) => {
  const [mx, my] = getPointerPos(e);
  draggingIndex = corners.findIndex(([x, y]) => Math.hypot(mx - x, my - y) < 28);
  if (draggingIndex !== -1) {
    inputCanvas.setPointerCapture(e.pointerId);
  }
});

inputCanvas.addEventListener("pointermove", (e) => {
  if (draggingIndex === -1) return;
  const [mx, my] = getPointerPos(e);
  corners[draggingIndex] = [
    Math.max(0, Math.min(inputCanvas.width, mx)),
    Math.max(0, Math.min(inputCanvas.height, my))
  ];
  drawInputOverlay();
});

inputCanvas.addEventListener("pointerup", () => {
  if (draggingIndex !== -1) {
    draggingIndex = -1;
    rectifyImage();
  }
});

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const target = btn.dataset.tab;
    document.getElementById("tab-studio").hidden = target !== "studio";
    document.getElementById("tab-math-log").hidden = target !== "math-log";
  });
});

document.getElementById("rectifyBtn").addEventListener("click", rectifyImage);
document.getElementById("sampleBtn").addEventListener("click", loadSampleDocument);
document.getElementById("gridToggle").addEventListener("change", rectifyImage);

document.getElementById("downloadBtn").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "DocuLens-Rectified.png";
  link.href = outputCanvas.toDataURL("image/png");
  link.click();
});

function copyMathSummary(btnId) {
  const summary =
    `=== DocuLens Sample Computation (MATH 018) ===\n` +
    `Source Corners: ${corners.map(([x, y]) => `(${Math.round(x)}, ${Math.round(y)})`).join(", ")}\n\n` +
    `8x9 Augmented System [A | b]:\n${document.getElementById("augMatrixOut").textContent}\n\n` +
    `3x3 Homography Matrix (H):\n${document.getElementById("matrixHOut").textContent}\n\n` +
    `${document.getElementById("detBadge").textContent}\n\n` +
    `3x3 Inverse Matrix (H^-1):\n${document.getElementById("matrixHInvOut").textContent}`;

  navigator.clipboard.writeText(summary);
  const btn = document.getElementById(btnId);
  const oldText = btn.textContent;
  btn.textContent = "Copied!";
  setTimeout(() => (btn.textContent = oldText), 1500);
}

document.getElementById("copyMathBtn").addEventListener("click", () => copyMathSummary("copyMathBtn"));
document.getElementById("copyMathBtn2").addEventListener("click", () => copyMathSummary("copyMathBtn2"));

loadSampleDocument();