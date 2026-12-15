// ============================================================================
// math.js — Pure Linear Algebra & Projective Homography Engine (DocuLens)
// ============================================================================

/**
 * 1. DIRECT LINEAR TRANSFORMATION (DLT)
 * Builds an 8x8 coefficient matrix A and 8x1 target vector b from 4 corner pairs,
 * then solves A * h = b to assemble the 3x3 Homography Matrix H.
 */
function getHomography(src, dst) {
  const A = [];
  const b = [];

  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i]; // Skewed corner on input photo
    const [u, v] = dst[i]; // Flat rectangle corner on output

    // Horizontal equation: x*h0 + y*h1 + h2 - (x*u)*h6 - (y*u)*h7 = u
    A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    b.push(u);

    // Vertical equation: x*h3 + y*h4 + h5 - (x*v)*h6 - (y*v)*h7 = v
    A.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    b.push(v);
  }

  const h = solveGauss(A, b);

  // Pack 8 solved parameters into a 3x3 matrix (h8 = 1 by convention)
  const H = [
    [h[0], h[1], h[2]],
    [h[3], h[4], h[5]],
    [h[6], h[7], 1]
  ];

  return { H, A, b };
}

/**
 * 2. GAUSSIAN ELIMINATION WITH PARTIAL PIVOTING
 * Reduces the 8x9 augmented matrix [A | b] to upper-triangular Row Echelon Form,
 * then solves for [h0..h7] via back-substitution.
 */
function solveGauss(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  // Phase A: Forward Elimination
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) {
        maxRow = row;
      }
    }
    [M[col], M[maxRow]] = [M[maxRow], M[col]];

    if (Math.abs(M[col][col]) < 1e-10) {
      throw new Error("Invalid corner placement: 3 or more pins are collinear.");
    }

    for (let row = col + 1; row < n; row++) {
      const factor = M[row][col] / M[col][col];
      for (let k = col; k <= n; k++) {
        M[row][k] -= factor * M[col][k];
      }
    }
  }

  // Phase B: Back-Substitution
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = M[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= M[i][j] * x[j];
    }
    x[i] /= M[i][i];
  }

  return x;
}

/**
 * 3. DETERMINANT OF A 3x3 MATRIX (Cofactor Expansion)
 */
function det3x3(M) {
  const [[a, b, c], [d, e, f], [g, h, i]] = M;
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

/**
 * 4. INVERSE OF A 3x3 MATRIX: H^-1 = (1 / det(H)) * Adjugate(H)
 */
function invert3x3(M) {
  const det = det3x3(M);
  if (Math.abs(det) < 1e-10) {
    throw new Error("Homography matrix is singular (det = 0) and cannot be inverted.");
  }

  const [[a, b, c], [d, e, f], [g, h, i]] = M;
  const invDet = 1 / det;

  return [
    [(e * i - f * h) * invDet, (c * h - b * i) * invDet, (b * f - c * e) * invDet],
    [(f * g - d * i) * invDet, (a * i - c * g) * invDet, (c * d - a * f) * invDet],
    [(d * h - e * g) * invDet, (b * g - a * h) * invDet, (a * e - b * d) * invDet]
  ];
}

/**
 * 5. HOMOGENEOUS COORDINATE TRANSFORMATION
 * Multiplies 3x3 matrix M by [x, y, 1]^T and divides by w to return 2D [x', y'].
 */
function transformPoint(M, x, y) {
  const u = M[0][0] * x + M[0][1] * y + M[0][2];
  const v = M[1][0] * x + M[1][1] * y + M[1][2];
  const w = M[2][0] * x + M[2][1] * y + M[2][2];
  return [u / w, v / w];
}