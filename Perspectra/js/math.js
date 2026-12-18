import { distance, validateQuad } from "./geometry.js";

const EPS = 1e-12;
const SOLVE_TOL = 1e-10;
const INVERSE_TOL = 1e-8;
const MIN_NORMAL = 2 ** -1022;

// Require normal binary64 values or exact zero. A vanished nonzero product
// or quotient must not silently turn an elimination or pivot into zero.
function checked(value, nonzero = false) {
  if (!Number.isFinite(value)) throw new Error("Nonfinite matrix entry or intermediate result.");
  if (value === 0 ? nonzero : Math.abs(value) < MIN_NORMAL) {
    throw new Error("Numerical underflow. Rescale the system.");
  }
  return value;
}

const product = (a, b) => checked(a * b, a !== 0 && b !== 0);
const quotient = (a, b) => checked(a / b, a !== 0);

function validateMatrix(M, rows = M?.length, cols = M?.[0]?.length) {
  if (!Array.isArray(M) || !rows || !cols || M.length !== rows) {
    throw new Error("Invalid matrix dimensions.");
  }
  for (const row of M) {
    if (!Array.isArray(row) || row.length !== cols) throw new Error("Invalid matrix dimensions.");
    for (const value of row) checked(value);
  }
}

function rowScale(row) {
  const scale = Math.max(...row.map(Math.abs));
  if (!scale) throw new Error("The matrix is singular (zero row).");
  return scale;
}

/**
 * @param {number[][]} A Left matrix, m × n.
 * @param {number[][]} B Right matrix, n × p.
 * @returns {number[][]} Row-by-column dot products, m × p.
 * @throws {Error} For incompatible shapes or unsupported numeric magnitudes.
 */
export function multiply(A, B) {
  validateMatrix(A);
  validateMatrix(B);
  if (A[0].length !== B.length) throw new Error("Incompatible matrix dimensions.");
  return A.map(row => B[0].map((_, j) =>
    row.reduce((sum, x, k) => checked(sum + product(x, B[k][j])), 0)));
}

/**
 * Solve A x = b by scaled partial pivoting without changing the input arrays.
 * Dividing the whole row by its largest coefficient avoids forming multipliers
 * such as 1e-200 / 1e200 that would vanish in binary64 arithmetic.
 * @param {number[][]} A Square coefficient matrix.
 * @param {number[]} b One value per row.
 * @param {object[]} [steps] Append the actual row operations and solved entries.
 * @param {boolean} [snapshots] Copy intermediate matrices for Math Explorer.
 * @returns {number[]} Solution in the original column order.
 * @throws {Error} For malformed input, scaled pivots ≤ 1e-12, unsupported
 * arithmetic or scaled residuals exceeding the 1e-10 relative bound.
 */
export function solveGauss(A, b, steps = [], snapshots = false) {
  if (!Array.isArray(b)) throw new Error("Expected one right-hand side.");
  const n = b.length;
  validateMatrix(A, n, n);
  for (const value of b) checked(value);
  const scaled = A.map((row, i) => {
    const divisor = rowScale(row);
    steps.push({ type: "scale", row: i, divisor });
    return [...row, b[i]].map(value => quotient(value, divisor));
  });
  const M = scaled.map(row => [...row]);
  // Copy the actual rows at each operation. Only the eight-equation teaching
  // trace opts into this storage cost. Neither A nor the live rows are rounded.
  const record = step => {
    if (snapshots) step.matrix = M.map(row => [...row]);
    steps.push(step);
  };
  if (snapshots) record({ type: "scaled" });
  for (let col = 0; col < n; col++) {
    // Choose only among unprocessed rows. Placing the largest absolute
    // coefficient on the diagonal keeps each elimination factor at most 1 in magnitude.
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) <= EPS) throw new Error("The linear system is singular or ill-conditioned.");
    [M[col], M[pivot]] = [M[pivot], M[col]];
    record({ type: "pivot", col, pivot, value: M[col][col] });
    for (let row = col + 1; row < n; row++) {
      const entry = M[row][col], divisor = M[col][col];
      const factor = quotient(entry, divisor);
      if (factor === 0) continue;
      M[row][col] = 0;
      for (let k = col + 1; k <= n; k++) {
        M[row][k] = checked(M[row][k] - product(factor, M[col][k]));
      }
      record({ type: "eliminate", row, col, entry, divisor, factor });
    }
  }
  steps.push({ type: "triangular", matrix: M });
  const x = new Array(n);
  // In row i every x[j] to the right is now known. Subtract these terms
  // in order before dividing by the diagonal to recover x[i].
  for (let i = n - 1; i >= 0; i--) {
    let rhs = M[i][n];
    for (let j = i + 1; j < n; j++) rhs = checked(rhs - product(M[i][j], x[j]));
    x[i] = quotient(rhs, M[i][i]);
    steps.push({ type: "solve", row: i, rhs, divisor: M[i][i], value: x[i] });
  }
  // Check each original equation. Divide both sides by a common magnitude
  // before computing the residual so even a large finite solution can be tested.
  const norm = Math.max(...x.map(Math.abs));
  for (const row of scaled) {
    const unit = Math.max(norm, Math.abs(row[n])) || 1;
    let error = -row[n] / unit, bound = Math.abs(error);
    for (let j = 0; j < n; j++) {
      error += row[j] * (x[j] / unit);
      bound += Math.abs(row[j]) * (norm / unit);
    }
    if (!Number.isFinite(error) || Math.abs(error) > SOLVE_TOL * bound) {
      throw new Error("Solution residual too large. Rescale the system.");
    }
  }
  return x;
}

const minor = (a, b, c, d) => checked(product(a, d) - product(b, c));

/**
 * Expand along row one with alternating cofactor signs (+, −, +).
 * @param {number[][]} M A finite 3 × 3 matrix.
 * @returns {number} Determinant of this particular matrix scale.
 * @throws {Error} If a minor or product exceeds supported numeric limits.
 */
export function det3x3(M) {
  validateMatrix(M, 3, 3);
  const [[a,b,c],[d,e,f],[g,h,i]] = M;
  const first = product(a, minor(e,f,h,i));
  const second = product(b, minor(d,f,g,i));
  return checked(checked(first - second) + product(c, minor(d,e,g,h)));
}

/**
 * Invert a row-balanced matrix by transposing its cofactors and dividing by det.
 * @param {number[][]} M A finite 3 × 3 matrix.
 * @returns {number[][]} Inverse after undoing the balancing on its columns.
 * @throws {Error} For singularity, excessive cancellation or a deviation
 * from identity above 1e-8 in either multiplication order.
 */
export function invert3x3(M) {
  validateMatrix(M, 3, 3);
  // N = D⁻¹ M has unit row maxima, so M⁻¹ = N⁻¹ D⁻¹ (divide columns).
  const scales = M.map(rowScale);
  const scaled = M.map((row, k) => row.map(x => quotient(x, scales[k])));
  const [[a, b, c], [d, e, f], [g, h, i]] = scaled;
  const det = det3x3(scaled);
  const magnitude = Math.abs(a * e * i) + Math.abs(a * f * h) +
    Math.abs(b * d * i) + Math.abs(b * f * g) + Math.abs(c * d * h) + Math.abs(c * e * g);
  if (Math.abs(det) <= EPS * magnitude) throw new Error("Singular or unstable matrix.");
  const adj = [
    [minor(e,f,h,i), minor(c,b,i,h), minor(b,c,e,f)],
    [minor(f,d,i,g), minor(a,c,g,i), minor(c,a,f,d)],
    [minor(d,e,g,h), minor(b,a,h,g), minor(a,b,d,e)]
  ];
  const inverse = adj.map(row => row.map((x, j) => quotient(quotient(x, det), scales[j])));
  for (const test of [multiply(M, inverse), multiply(inverse, M)]) {
    if (test.some((row, r) => row.some((x, k) => Math.abs(x - Number(r === k)) > INVERSE_TOL))) {
      throw new Error("Inverse residual too large. The matrix is numerically unstable.");
    }
  }
  return inverse;
}

/**
 * Project (x,y,1) and divide by w to return to the Cartesian image plane.
 * @param {number[][]} M Forward or inverse 3 × 3 projective map.
 * @param {number} x Horizontal coordinate in its input frame.
 * @param {number} y Vertical coordinate in its input frame.
 * @returns {number[]} Projected [u,v].
 * @throws {Error} For nonfinite output or w within 1e-12 of zero relative
 * to the sum of the absolute denominator terms.
 */
export function transformPoint(M, x, y) {
  validateMatrix(M, 3, 3);
  const [a, b, c] = M[2];
  const w = a * x + b * y + c;
  if (Math.abs(w) <= EPS * (Math.abs(a * x) + Math.abs(b * y) + Math.abs(c))) {
    throw new Error("The projection reaches the line at infinity.");
  }
  const u = (M[0][0] * x + M[0][1] * y + M[0][2]) / w;
  const v = (M[1][0] * x + M[1][1] * y + M[1][2]) / w;
  if (![u, v, w].every(Number.isFinite)) throw new Error("Nonfinite projection.");
  return [u, v];
}

function normalize(points) {
  const x = points.reduce((s, p) => s + p[0], 0) / 4;
  const y = points.reduce((s, p) => s + p[1], 0) / 4;
  const mean = points.reduce((sum, p) => sum + distance(p, [x, y]), 0) / 4;
  const s = Math.SQRT2 / mean;
  return {
    center: [x, y],
    T: [[s, 0, -s * x], [0, s, -s * y], [0, 0, 1]],
    inverse: [[1 / s, 0, x], [0, 1 / s, y], [0, 0, 1]],
    points: points.map(([u, v]) => [(u - x) * s, (v - y) * s])
  };
}

export function checkMapping(H, src, dst) {
  validateMatrix(H, 3, 3);
  // w is affine. On a convex domain its extremes occur at the vertices.
  const [a, b, c] = H[2];
  const w = src.map(([x, y]) => a * x + b * y + c);
  const margin = 1e-9 * Math.max(...w.map(Math.abs));
  if (!w.every(v => v > margin) && !w.every(v => v < -margin)) {
    throw new Error("The projection is unbounded or unstable inside the selection.");
  }
  const error = Math.max(...src.map((p, i) => distance(transformPoint(H, ...p), dst[i])));
  const span = Math.max(...dst.map(p => distance(p, dst[0])));
  if (!Number.isFinite(error) || error > 1e-7 * Math.max(1, span)) {
    throw new Error("Corner reprojection failed. Adjust the selection.");
  }
  return error;
}

/**
 * Fit a plane-to-plane mapping to exactly four corresponding points.
 * @param {number[][]} src Clockwise source coordinates in y-down order.
 * @param {number[][]} dst Corresponding destination coordinates in the same order.
 * @returns {object} Pixel-space H, inverse, determinant and normalized solve trace.
 * @throws {Error} If either quad is invalid, the solve is unstable, a pole
 * crosses the page or a corner misses by more than 1e-7 of the reference span.
 */
export function getHomography(src, dst) {
  validateQuad(src);
  validateQuad(dst);
  const source = normalize(src), target = normalize(dst);
  const A = [], b = [], steps = [];
  // In the normalized frame the origin is the interior source centroid.
  // Its denominator can be set to 1 even when original H[2][2] is zero.
  source.points.forEach(([x, y], i) => {
    const [u, v] = target.points[i];
    // Multiply u and v by w = h7*x + h8*y + 1. Move the h7 and h8
    // terms to the left to obtain two linear equations per paired corner.
    A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    A.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    b.push(u, v);
  });
  const h = solveGauss(A, b, steps, true);
  const normalized = [h.slice(0, 3), h.slice(3, 6), [h[6], h[7], 1]];
  const H = multiply(target.inverse, multiply(normalized, source.T));
  const inverse = multiply(source.inverse, multiply(invert3x3(normalized), target.T));
  const determinant = det3x3(H);
  if (!Number.isFinite(determinant) || determinant === 0) throw new Error("Unstable determinant.");
  const forwardError = checkMapping(H, src, dst);
  const inverseError = checkMapping(inverse, dst, src);
  return {
    H, inverse, determinant,
    log: { A, b, h, steps, sourceT: source.T, targetT: target.T,
      sourcePoints: source.points, targetPoints: target.points, center: source.center,
      normalized, forwardError, inverseError }
  };
}

/**
 * Differentiate the Cartesian quotients at one point. For example,
 * du/dx = (H11 − u H31) / w, so perspective changes the direction with position.
 * @param {number[][]} H Forward map.
 * @param {number[]} point Source anchor [x,y].
 * @returns {number[][]} Two Jacobian columns in output pixels per input pixel.
 */
export function basisAt(H, [x, y]) {
  // The Jacobian maps local directions without sampling outside a narrow crop.
  const [u, v] = transformPoint(H, x, y);
  const w = H[2][0] * x + H[2][1] * y + H[2][2];
  return [0, 1].map(k => [
    (H[0][k] - u * H[2][k]) / w,
    (H[1][k] - v * H[2][k]) / w
  ]);
}
