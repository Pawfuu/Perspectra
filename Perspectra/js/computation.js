import { basisAt, multiply, transformPoint } from "./math.js";
import { distance, workingCorners } from "./geometry.js";

export const labels = ["Top left", "Top right", "Bottom right", "Bottom left"];
export const dimensions = size => size.width + " × " + size.height + " px";
export const point = (p, fmt = String) => "(" + p.map(x => fmt(x)).join(", ") + ")";
export const equations = [
  "w = h7 x + h8 y + 1",
  "u = (h1 x + h2 y + h3) / w",
  "v = (h4 x + h5 y + h6) / w",
  "",
  "x h1 + y h2 + h3 − xu h7 − yu h8 = u",
  "x h4 + y h5 + h6 − xv h7 − yv h8 = v",
  "",
  "[ x  y  1  0  0  0  −xu  −yu | u ]",
  "[ 0  0  0  x  y  1  −xv  −yv | v ]"
].join("\n");

/** Two vectors pointing away from each pin give its interior angle in degrees. */
export function cornerVectors(corners) {
  return corners.map((p, i) => {
    const next = corners[(i + 1) % 4], previous = corners[(i + 3) % 4];
    const a = next.map((x, j) => x - p[j]);
    const b = previous.map((x, j) => x - p[j]);
    const length = distance(p, next), otherLength = distance(p, previous);
    const dot = a[0] * b[0] + a[1] * b[1];
    // A valid crop has nonzero edges. Clamp roundoff at the ends of acos's domain.
    const cosine = Math.max(-1, Math.min(1, dot / (length * otherLength)));
    return { a, b, length, otherLength, dot, angle: Math.acos(cosine) * 180 / Math.PI };
  });
}

/** Expand pixel-space H for teaching. The solver inverts a balanced Hₙ separately. */
export function cofactorExpansion(H) {
  const cofactors = H.map((row, i) => row.map((_, j) => {
    const [[a, b], [c, d]] = H.filter((_, r) => r !== i)
      .map(line => line.filter((_, k) => k !== j));
    return (-1) ** (i + j) * (a * d - b * c);
  }));
  const adjugate = cofactors.map((row, i) => row.map((_, j) => cofactors[j][i]));
  return { cofactors, adjugate };
}

/** Apply one plane operator to an independent Cartesian column vector. */
export function classroomTransform(operator, input = [2, 1], { degrees = 90, scale = 2, axis = "x" } = {}) {
  const radians = degrees * Math.PI / 180;
  // Keep quarter turns exact so a point on an axis stays on an axis.
  const cos = degrees % 90 === 0 ? Math.round(Math.cos(radians)) : Math.cos(radians);
  const sin = degrees % 90 === 0 ? Math.round(Math.sin(radians)) : Math.sin(radians);
  const matrix = {
    identity: [[1, 0], [0, 1]],
    dilation: [[scale, 0], [0, scale]],
    rotation: [[cos, -sin], [sin, cos]],
    reflection: axis === "x" ? [[1, 0], [0, -1]] : [[-1, 0], [0, 1]]
  }[operator];
  return { matrix, input, output: multiply(matrix, input.map(x => [x])).flat() };
}

export function formatMatrix(rows, fmt = String, augmented = false) {
  const strings = rows.map(row => row.map(x => fmt(x)));
  const widths = rows[0].map((_, j) => Math.max(...strings.map(row => row[j].length)));
  return strings.map(row => "[ " + row.map((x, j) =>
    (augmented && j === row.length - 1 ? "| " : "") + x.padStart(widths[j])
  ).join("  ") + " ]").join("\n");
}

/** Expand the three signed minors in row one, using the same order as det3x3. */
export function determinantSteps({ H, determinant }, { cofactors }, fmt = String) {
  const lines = cofactors[0].map((value, j) => {
    const [a, b] = H[1].filter((_, k) => k !== j).map(fmt);
    const [c, d] = H[2].filter((_, k) => k !== j).map(fmt);
    return `C1${j+1} = ${j === 1 ? "−" : "+"}[(${a})(${d}) − (${b})(${c})] = ${fmt(value)}`;
  });
  const terms = H[0].map((x, j) => `(${fmt(x)})(${fmt(cofactors[0][j])})`);
  return [...lines, "", "det(H) = H11 C11 + H12 C12 + H13 C13",
    "       = " + terms.join(" + "), "det(H) = " + fmt(determinant)].join("\n");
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
export function computation({ corners, target, H, inverse, log, source, working }) {
  const { A, b, h, steps, center } = log;
  const checks = corners.map((p, i) => {
    const q = target.corners[i];
    const forward = transformPoint(H, ...p), backward = transformPoint(inverse, ...q);
    const homogeneous = multiply(H, [...p, 1].map(x => [x])).flat();
    return { forward, backward, homogeneous, error: distance(forward, q), inverseError: distance(backward, p) };
  });
  const [dx, dy] = basisAt(H, center);
  const triangular = steps.find(s => s.type === "triangular").matrix;
  // Lesson 2.1 requires leading ones. Scale a copy, keeping the trace untouched.
  const ref = triangular.map((row, i) => row.map(x => x / row[i]));
  const pins = workingCorners(corners, source, working);
  const workingLengths = pins.map((p, i) => distance(p, pins[(i + 1) % 4]));
  const residual = A.map((row, i) => row.reduce((sum, x, j) => sum + x * h[j], 0) - b[i]);
  return {
    vectors: cornerVectors(corners), workingLengths, ...cofactorExpansion(H),
    // Keep the report's worked example fixed when exploring other pins.
    homogeneous: checks[2].homogeneous,
    system: A.map((row, i) => [...row, b[i]]),
    scales: steps.filter(s => s.type === "scale"),
    frames: steps.filter(s => s.matrix && s.type !== "triangular"),
    triangular, ref,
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
  const { documentName, source, working, corners, target, H, inverse, log } = result;
  const { system, frames, scales, triangular, solved, checks, residual, identity, reverseIdentity, dx, dy, mappedCenter } = data;
  const augmented = rows => formatMatrix(rows, String, true);
  return [
    "Perspectra • Perspective rectification",
    "Document " + JSON.stringify(documentName),
    "Source " + dimensions(source) + " · Working " + dimensions(working) + " · Destination " + dimensions(target),
    "Pixel centers, x rightward and y downward. Each span includes both endpoints.",
    ...corners.map((p, i) => labels[i] + "  " + point(p) + " → " + point(target.corners[i])),
    "", "1. Plane vectors",
    "At each source pin, a points to the next pin and b to the previous pin.",
    ...data.vectors.map((v, i) => labels[i] + "  a = " + point(v.a) + "  b = " + point(v.b) +
      "  ‖a‖ = " + v.length + " px  a·b = " + v.dot + "  angle = " + v.angle + "°"),
    "Mean of four source pins = " + point(log.center),
    "Working edge lengths (top, right, bottom, left) in px = " + point(data.workingLengths),
    "", "2. Matrices and linear systems",
    "Project extension · Normalization and homography equations",
    "Translate each centroid to the origin and scale mean distance to √2.",
    "Source normalization Ts", formatMatrix(log.sourceT),
    "Destination normalization Td", formatMatrix(log.targetT),
    ...log.sourcePoints.map((p, i) => labels[i] + "  " + point(p) + " → " + point(log.targetPoints[i])),
    "Normalized coordinates (x, y) → (u, v). Hn uses row-major h1 to h8, h9 = 1.",
    equations, "", "Original 8×9 augmented matrix [A | b]", augmented(system),
    "", "3. Gaussian elimination",
    "Numerical choice · Scaled partial pivoting",
    "Divide each row by its largest absolute coefficient, excluding b when choosing the divisor.",
    ...scales.map(s => operation(s)),
    "Choose the largest absolute entry at or below the diagonal. Matrices follow each operation.",
    ...frames.flatMap(s => ["", operation(s), augmented(s.matrix)]),
    "", "Upper triangular system", augmented(triangular),
    "", "Back-substitution",
    ...solved.map(s => substitution(s, triangular, log.h)),
    "Solution vector h = " + point(log.h) + "ᵀ",
    "Normalized Hn", formatMatrix(log.normalized),
    "A h − b = " + point(residual) + "ᵀ",
    "", "Classroom comparison · Row echelon form (REF)",
    "Divide each triangular row, including its right side, by its diagonal entry.", augmented(data.ref),
    "", "4. Determinants and inverses",
    "H projects source points onto the rectified page. Divide by the third coordinate.",
    "(a, b, w)ᵀ = H (x, y, 1)ᵀ    (u, v) = (a / w, b / w)",
    "H = Td⁻¹ Hn Ts", formatMatrix(H), determinantSteps(result, data),
    "Cofactors of H", formatMatrix(data.cofactors), "adj(H) = Cᵀ", formatMatrix(data.adjugate),
    "H⁻¹ = adj(H) / det(H). The engine inverts the balanced normalized map and restores pixel units.",
    "H⁻¹ locates the source sample for each destination pixel, using bilinear interpolation.",
    "H⁻¹ = Ts⁻¹ Hn⁻¹ Td", formatMatrix(inverse),
    "", "Numerical verification",
    "H H⁻¹", formatMatrix(identity), "H⁻¹ H", formatMatrix(reverseIdentity),
    "Corner mapping residual = Euclidean distance from projected to expected point (px)",
    ...checks.map((c, i) => labels[i] + "  H → " + point(c.forward) + "  error " + c.error +
      "  H⁻¹ → " + point(c.backward) + "  error " + c.inverseError),
    "Maximum forward error (px) = " + log.forwardError,
    "Maximum inverse error (px) = " + log.inverseError,
    "", "5. Projective application · Bottom right",
    "H " + point([...corners[2], 1]) + "ᵀ = " + point(data.homogeneous) + "ᵀ",
    "After division by w = " + data.homogeneous[2] + " → " + point(checks[2].forward),
    "", "Advanced implementation · Local directions",
    "H is linear in homogeneous coordinates. Division by w generally makes the Cartesian map nonlinear.",
    "Source centroid " + point(log.center) + " → " + point(mappedCenter),
    "Jᵢⱼ = (Hᵢⱼ − pᵢ H₃ⱼ) / w, where p = (u, v) is the mapped centroid and w is its homogeneous denominator.",
    "J eₓ = " + point(dx), "J eᵧ = " + point(dy)
  ].join("\n");
}
