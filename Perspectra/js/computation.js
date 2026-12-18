import { basisAt, multiply, transformPoint } from "./math.js";
import { distance } from "./geometry.js";

export const labels = ["Top left", "Top right", "Bottom right", "Bottom left"];
export const dimensions = size => size.width + " × " + size.height + " px";
export const point = (p, fmt = String) => "(" + p.map(x => fmt(x)).join(", ") + ")";
export const equations = [
  "w = h7 x + h8 y + 1",
  "u = (h1 x + h2 y + h3) / w",
  "v = (h4 x + h5 y + h6) / w",
  "",
  "[ x  y  1  0  0  0  −xu  −yu | u ]",
  "[ 0  0  0  x  y  1  −xv  −yv | v ]"
].join("\n");

export function formatMatrix(rows, fmt = String, augmented = false) {
  const strings = rows.map(row => row.map(x => fmt(x)));
  const widths = rows[0].map((_, j) => Math.max(...strings.map(row => row[j].length)));
  return strings.map(row => "[ " + row.map((x, j) =>
    (augmented && j === row.length - 1 ? "| " : "") + x.padStart(widths[j])
  ).join("  ") + " ]").join("\n");
}

export function operation(step, fmt = String) {
  const { col, pivot, row, type } = step;
  if (type === "scale") return "R" + (row + 1) + " ← R" + (row + 1) + " / " + fmt(step.divisor);
  if (type === "scaled") return "Scaled system";
  if (type === "pivot") {
    const swap = pivot === col ? "Keep R" + (col + 1) : "Swap R" + (col + 1) + " ↔ R" + (pivot + 1);
    return "Column " + (col + 1) + " · Select R" + (pivot + 1) + " with pivot " + fmt(step.value) + ". " + swap + ".";
  }
  return "Factor = " + fmt(step.entry) + " / (" + fmt(step.divisor) + ") = " + fmt(step.factor) +
    "\nR" + (row + 1) + " ← R" + (row + 1) + " − (" + fmt(step.factor) + ") R" + (col + 1);
}

export function substitution(step, triangular, h, fmt = String) {
  const { row, rhs, divisor, value } = step;
  const entries = triangular[row];
  let numerator = fmt(entries.at(-1));
  for (let j = row + 1; j < h.length; j++) {
    if (entries[j]) numerator += " − (" + fmt(entries[j]) + ")(" + fmt(h[j]) + ")";
  }
  return "h" + (row + 1) + " = (" + numerator + ") / (" + fmt(divisor) + ")\n" +
    "   = " + fmt(rhs) + " / (" + fmt(divisor) + ") = " + fmt(value);
}

/**
 * Verify A h − b in normalized units and corner distances in pixel units.
 * @param {object} result Committed rectification including its solver trace.
 * @returns {object} Frames, substitutions, identity products, residuals and
 * local directions computed from the original values before display rounding.
 */
export function computation({ corners, target, H, inverse, log }) {
  const { A, b, h, steps, center } = log;
  const checks = corners.map((p, i) => {
    const q = target.corners[i];
    const forward = transformPoint(H, ...p), backward = transformPoint(inverse, ...q);
    return { forward, backward, error: distance(forward, q), inverseError: distance(backward, p) };
  });
  const [dx, dy] = basisAt(H, center);
  const residual = A.map((row, i) => row.reduce((sum, x, j) => sum + x * h[j], 0) - b[i]);
  return {
    system: A.map((row, i) => [...row, b[i]]),
    scales: steps.filter(s => s.type === "scale"),
    frames: steps.filter(s => s.matrix && s.type !== "triangular"),
    triangular: steps.find(s => s.type === "triangular").matrix,
    solved: steps.filter(s => s.type === "solve"),
    checks, residual, identity: multiply(H, inverse), reverseIdentity: multiply(inverse, H),
    dx, dy, mappedCenter: transformPoint(H, ...center)
  };
}

/**
 * @param {object} result Committed document and mapping for this export.
 * @param {object} [data] Checks computed for the same result during rendering.
 * @returns {string} Reproducible report using round-trip binary64 decimal strings.
 */
export function mathSummary(result, data = computation(result)) {
  const { documentName, source, working, corners, target, H, inverse, determinant, log } = result;
  const { system, frames, scales, triangular, solved, checks, residual, identity, reverseIdentity, dx, dy, mappedCenter } = data;
  const augmented = rows => formatMatrix(rows, String, true);
  return [
    "Perspectra • MATH 018 • Perspective rectification",
    "Document " + JSON.stringify(documentName),
    "Source " + dimensions(source) + " · Working " + dimensions(working) + " · Destination " + dimensions(target),
    "Pixel centers, x rightward and y downward. Each span includes both endpoints.",
    ...corners.map((p, i) => labels[i] + "  " + point(p) + " → " + point(target.corners[i])),
    "", "1. Normalization and homography equations",
    "Translate each centroid to the origin and scale mean distance to √2.",
    "Source normalization Ts", formatMatrix(log.sourceT),
    "Destination normalization Td", formatMatrix(log.targetT),
    ...log.sourcePoints.map((p, i) => labels[i] + "  " + point(p) + " → " + point(log.targetPoints[i])),
    "Normalized coordinates (x, y) → (u, v). Hn uses row-major h1 to h8, h9 = 1.",
    equations, "", "Original 8×9 augmented matrix [A | b]", augmented(system),
    "", "2. Gaussian elimination with scaled partial pivoting",
    "Divide each row by its largest absolute coefficient, excluding b when choosing the divisor.",
    ...scales.map(s => operation(s)),
    "Choose the largest absolute entry at or below the diagonal. Matrices follow each operation.",
    ...frames.flatMap(s => ["", operation(s), augmented(s.matrix)]),
    "", "Upper triangular system", augmented(triangular),
    "", "3. Back-substitution",
    ...solved.map(s => substitution(s, triangular, log.h)),
    "Solution vector h = " + point(log.h) + "ᵀ",
    "Normalized Hn", formatMatrix(log.normalized),
    "", "4. Pixel coordinates",
    "H projects source points onto the rectified page. Divide by the third coordinate.",
    "(a, b, w)ᵀ = H (x, y, 1)ᵀ    (u, v) = (a / w, b / w)",
    "H = Td⁻¹ Hn Ts", formatMatrix(H), "det(H) = " + determinant,
    "H⁻¹ locates the source sample for each destination pixel, using bilinear interpolation.",
    "H⁻¹ = Ts⁻¹ Hn⁻¹ Td", formatMatrix(inverse),
    "", "5. Numerical verification",
    "A h − b = " + point(residual) + "ᵀ",
    "H H⁻¹", formatMatrix(identity), "H⁻¹ H", formatMatrix(reverseIdentity),
    "Corner mapping residual = Euclidean distance from projected to expected point (px)",
    ...checks.map((c, i) => labels[i] + "  H → " + point(c.forward) + "  error " + c.error +
      "  H⁻¹ → " + point(c.backward) + "  error " + c.inverseError),
    "Maximum forward error (px) = " + log.forwardError,
    "Maximum inverse error (px) = " + log.inverseError,
    "", "6. Local directions",
    "H is linear in homogeneous coordinates. Division by w generally makes the Cartesian map nonlinear.",
    "Source centroid " + point(log.center) + " → " + point(mappedCenter),
    "Jᵢⱼ = (Hᵢⱼ − pᵢ H₃ⱼ) / w, where p = (u, v) is the mapped centroid and w is its homogeneous denominator.",
    "J eₓ = " + point(dx), "J eᵧ = " + point(dy)
  ].join("\n");
}
