import { createDocx } from "./docx.js";
import { mathSummary } from "./computation.js";
export { mathSummary };

export function downloadMath(result) {
  const text = mathSummary(result);
  download(new Blob([text], { type: "text/plain;charset=utf-8" }), "Perspectra-Computation.txt");
}

export async function copyText(text) {
  if (!navigator.clipboard) throw new Error("Clipboard unavailable. Select the text and copy it manually.");
  await navigator.clipboard.writeText(text);
}

export function copyMath(result) {
  return copyText(mathSummary(result));
}

/**
 * @param {HTMLCanvasElement} canvas Overlay-free rectified pixels.
 * @param {Function} isCurrent Check crop ownership after asynchronous encoding.
 * @returns {Promise<void>} Start the download only if the same crop still owns it.
 * @throws {Error} When the browser cannot encode the current page.
 */
export async function downloadPNG(canvas, isCurrent) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!isCurrent()) return;
  if (!blob) throw new Error("Unable to encode the corrected PNG.");
  download(blob, "Perspectra-Rectified.png");
}

export function downloadText(text) {
  if (!text.trim()) throw new Error("There is no text to export.");
  download(new Blob([text], { type: "text/plain;charset=utf-8" }), "Perspectra-Text.txt");
}

export function downloadDocx(runs) {
  if (!runs.some(run => run.text.trim())) throw new Error("There is no text to export.");
  download(createDocx(runs), "Perspectra-Text.docx");
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.download = name;
    link.href = url;
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
