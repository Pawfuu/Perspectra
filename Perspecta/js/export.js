import { createDocx } from "./docx.js";

const matrix = rows => rows.map(row => "[ " + row.join("  ") + " ]").join("\n");

function formatStep(step) {
  const { col, pivot, row, type } = step;
  if (type === "scale") return "R" + (row + 1) + " ← R" + (row + 1) + " / " + step.divisor;
  if (type === "pivot") {
    const swap = pivot === col ? "" : "swap R" + (col + 1) + " and R" + (pivot + 1) + ", ";
    return "Column " + (col + 1) + " • " + swap + "pivot " + step.value;
  }
  if (type === "eliminate") {
    return "R" + (row + 1) + " ← R" + (row + 1) + " − (" + step.factor + ") R" + (col + 1);
  }
  if (type === "triangular") return "\nUpper triangular system\n" + matrix(step.matrix) + "\n";
  return "h" + (row + 1) + " = " + step.rhs + " / " + step.divisor + " = " + step.value;
}

// Serialize numbers directly from the committed result, never from rounded DOM text.
export function mathSummary({ corners, target, H, inverse, determinant, log }) {
  const system = log.A.map((row, i) => [...row, "|", log.b[i]]);
  return [
    "Perspectra • MATH 018 • Source → destination pixel centers",
    ...corners.map((p, i) => "(" + p.join(", ") + ") → (" + target.corners[i].join(", ") + ")"),
    "", "Source normalization Ts", matrix(log.sourceT),
    "Destination normalization Td", matrix(log.targetT),
    "", "Normalized [A | b] • row-major h1 to h8, h9 = 1", matrix(system),
    "", ...log.steps.map(formatStep),
    "", "Normalized Hn", matrix(log.normalized),
    "H = Td⁻¹ Hn Ts", matrix(H), "det(H) = " + determinant,
    "H⁻¹ = Ts⁻¹ Hn⁻¹ Td", matrix(inverse),
    "Maximum forward error (px) = " + log.forwardError,
    "Maximum inverse error (px) = " + log.inverseError
  ].join("\n");
}

export async function copyText(text) {
  if (!navigator.clipboard) throw new Error("Clipboard unavailable. Select the text and copy it manually.");
  await navigator.clipboard.writeText(text);
}

export function copyMath(result) {
  return copyText(mathSummary(result));
}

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
