import test from "node:test";
import assert from "node:assert/strict";
import {
  basisAt, checkMapping, det3x3, getHomography, invert3x3, multiply, solveGauss, transformPoint
} from "../js/math.js";
import {
  destination, fromDisplay, orderCorners, rectangle, toDisplay, validateQuad
} from "../js/geometry.js";
import {
  classroomTransform, cofactorExpansion, computation, cornerVectors, formatMatrix, mathSummary
} from "../js/computation.js";

function close(actual, expected, tol = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tol, actual + " vs " + expected);
}
function compare(actual, expected, tol) {
  const values = actual.flat();
  assert.equal(values.length, expected.flat().length);
  expected.flat().forEach((x, i) => close(values[i], x, tol));
}

const I = [[1,0,0],[0,1,0],[0,0,1]];
const sample = [[95,55],[375,35],[425,315],[50,295]];
const square = rectangle({ width: 51, height: 51 });

test("Explorer angles use two outgoing edges and source norms stay separate from working spans", () => {
  const corners = [[0,0],[4,0],[7,4],[3,4]];
  const vectors = cornerVectors(corners);
  assert.deepEqual(vectors[0].a, [4,0]);
  assert.deepEqual(vectors[0].b, [3,4]);
  compare(vectors.map(v => v.length), [4,5,4,5]);
  compare(vectors.map(v => v.dot), [12,-12,12,-12]);
  compare(vectors.map(v => v.angle), [53.13010235,126.86989765,53.13010235,126.86989765], 1e-8);
  assert.ok(cornerVectors(square).every(v => v.dot === 0 && v.angle === 90));
  const source = { width: 480, height: 360 }, working = { width: 240, height: 180 };
  const target = destination(sample.map(p => p.map(x => x/2 - 0.25)));
  const data = computation({ corners: sample, source, working, target, ...getHomography(sample, target.corners) });
  compare(data.workingLengths, data.vectors.map(v => v.length / 2));
  const [a,b,w] = data.homogeneous;
  compare([a/w,b/w], target.corners[2]);
});

test("classroom REF divides every augmented entry by its pivot without changing the trace", () => {
  const target = destination(sample), source = {width:480, height:360};
  const result = { ...getHomography(sample, target.corners), corners:sample, target, source, working:source };
  const before = structuredClone(result.log.steps);
  const { ref, triangular } = computation(result);
  assert.deepEqual(result.log.steps, before);
  assert.equal(ref.length, 8);
  assert.ok(triangular.some((row, i) => row[i] !== 1));
  ref.forEach((row, i) => {
    assert.equal(row.length, 9);
    assert.equal(row.findIndex(x => x !== 0), i);
    assert.equal(row[i], 1);
    compare(row.map(x => x * triangular[i][i]), triangular[i]);
    close(row.slice(0,8).reduce((sum, x, j) => sum + x * result.log.h[j], 0), row[8]);
  });
});

test("Unit 2 Example 4 and the photo agree with the cofactor and inverse definitions", () => {
  const M = [[2,0,-1],[1,1,0],[0,-2,3]];
  assert.deepEqual(cofactorExpansion(M).cofactors, [[3,-3,-2],[2,6,4],[1,-1,2]]);
  assert.equal(det3x3(M), 8);
  const photo = getHomography(sample, destination(sample).corners);
  for (const { H, inverse } of [{ H:M, inverse:invert3x3(M) }, photo]) {
    const { cofactors, adjugate } = cofactorExpansion(H);
    const det = H[0].reduce((sum, x, j) => sum + x * cofactors[0][j], 0);
    close(det, det3x3(H));
    compare(multiply(H, adjugate), I.map(row => row.map(x => x * det)));
    compare(adjugate.map(row => row.map(x => x / det)), inverse);
    compare(multiply(inverse, H), I);
  }
});

test("Unit 2 plane operators act on the classroom column (2, 1)ᵀ", () => {
  for (const [name, expected] of Object.entries({
    identity:[2,1], dilation:[4,2], rotation:[-1,2], reflection:[2,-1]
  })) {
    const { matrix, input, output } = classroomTransform(name);
    assert.deepEqual(input, [2,1]);
    assert.deepEqual(matrix.map(row => row.length), [2,2]);
    assert.deepEqual(output, expected);
  }
});

test("interactive plane operators use the current vector and parameters", () => {
  const input = [-2.5, 1.5];
  compare(classroomTransform("reflection", input, { axis:"y" }).output, [2.5, 1.5]);
  compare(classroomTransform("dilation", input, { scale:0.25 }).output, [-0.625, 0.375]);
  compare(classroomTransform("rotation", input, { degrees:-90 }).output, [1.5, 2.5]);
  compare(classroomTransform("rotation", [1,1], { degrees:45 }).output, [0, Math.SQRT2]);
  for (let degrees = -180; degrees <= 180; degrees += 5) {
    const { output } = classroomTransform("rotation", input, { degrees });
    close(Math.hypot(...output), Math.hypot(...input));
  }
  assert.deepEqual(input, [-2.5, 1.5]);
});

test("scaled partial pivoting swaps rows, preserves input and rejects singular systems", () => {
  const A = [[0,2],[1,1]], b = [4,3], steps = [];
  compare(solveGauss(A, b, steps), [1,2]);
  assert.equal(steps.find(s => s.type === "pivot").pivot, 1);
  assert.deepEqual(A, [[0,2],[1,1]]);
  assert.deepEqual(b, [4,3]);
  compare(solveGauss([[1e-20,0],[0,2e-20]], [2e-20,6e-20]), [2,3]);
  assert.throws(() => solveGauss([[1,2],[2,4]], b), /singular/);
  assert.throws(() => solveGauss([[NaN]], [1]), /Nonfinite/);
});

test("row scaling handles extreme exponents without dropping a required elimination", () => {
  const large = 1e200, small = 1e-200;
  const b = [2e200, 3e-200];
  assert.throws(() => solveGauss([[large,large],[small,small]], b), /singular/);
  const steps = [];
  compare(solveGauss([[large,large],[small,2e-200]], b, steps), [1,1]);
  assert.deepEqual(steps.filter(s => s.type === "scale").map(s => s.divisor), [large,2e-200]);
  assert.ok(steps.some(s => s.type === "eliminate" && s.factor !== 0));
});

test("the former overflow example yields a finite triangular system and a correct solution", () => {
  const steps = [];
  const solution = solveGauss([[1e308,1e308],[1e308,-1e308]], [1e308,0], steps);
  compare(solution, [0.5,0.5]);
  assert.ok(steps.find(s => s.type === "triangular").matrix.flat().every(Number.isFinite));
  assert.throws(() => solveGauss([[1,1],[1,-1]], [1e308,-1e308]), /Nonfinite/);
  assert.throws(() => solveGauss([[1e200,1e-200],[0,1]], [1,2]), /underflow/);
  assert.throws(() => solveGauss([[1e-200]], [1e200]), /Nonfinite/);
});

test("residual check rejects finite solutions with excessive elimination growth", () => {
  // The last column doubles at each pivot. A finite answer can still be inaccurate.
  const n = 40;
  const A = Array.from({length:n}, (_, i) => Array.from({length:n}, (_, j) =>
    j === n - 1 || i === j ? 1 : i > j ? -1 : 0));
  assert.throws(() => solveGauss(A, A.map((_, i) => (i + 1) / 10)), /Solution residual/);
});

test("matrix APIs reject incompatible, ragged, sparse, empty and nonfinite data", () => {
  assert.throws(() => multiply([[1,2]], I), /dimensions/);
  assert.throws(() => multiply([[1],[1,2]], [[1]]), /dimensions/);
  assert.throws(() => multiply([], []), /dimensions/);
  assert.throws(() => multiply([[1e200]], [[1e200]]), /Nonfinite/);
  assert.throws(() => multiply([[1,,3]], I), /Nonfinite/);
  assert.throws(() => solveGauss([[1,2]], [1]), /dimensions/);
  assert.throws(() => solveGauss([[1]], [Infinity]), /Nonfinite/);
  assert.throws(() => solveGauss([], []), /dimensions/);
  for (const bad of [I.map(row => [...row,999]), [...I, I[0]], [[1]], null, [I[0],I[1],[1,2]]]) {
    assert.throws(() => invert3x3(bad), /dimensions/);
    assert.throws(() => det3x3(bad), /dimensions/);
    assert.throws(() => transformPoint(bad, 0, 0), /dimensions/);
  }
  assert.throws(() => det3x3([[1e308,0,0],[0,1e308,0],[0,0,1]]), /Nonfinite/);
  assert.throws(() => invert3x3([[1,2,3],[4,Infinity,6],[7,8,9]]), /Nonfinite/);
  compare(multiply([[1,2,3],[4,5,6]], [[1],[0],[-1]]), [[-2],[-2]]);
});

test("inverse balances independent row scales and rejects inaccurate adjugates", () => {
  const diagonal = [[1e200,0,0],[0,1,0],[0,0,1e-200]];
  assert.equal(det3x3(diagonal), 1);
  const inverse = invert3x3(diagonal);
  compare(multiply(diagonal, inverse), I);
  compare(multiply(inverse, diagonal), I);
  const unstable = [[1,1,1],[1,1.000001,1],[1,1,1.00001]];
  assert.throws(() => invert3x3(unstable), /Inverse residual/);
});

test("cofactor determinant, adjugate inverse and projective scale", () => {
  const M = [[1,2,3],[0,1,4],[5,6,0]];
  assert.equal(det3x3(M), 1);
  for (const k of [1e-10, 1, -1e10]) {
    const S = M.map(row => row.map(x => k * x));
    compare(multiply(S, invert3x3(S)), I);
    compare(transformPoint(S, 1, 1), [6/11,5/11]);
  }
  assert.throws(() => invert3x3([[1,2,3],[4,5,6],[7,8,9]]), /[Ss]ingular/);
  assert.throws(() => invert3x3(I.map(row => row.map(() => 0))), /singular/);
});

test("normalization preserves identity and recovers the original zero-h33 example", () => {
  compare(getHomography(square, square).H, I);
  const src = [[10,10],[20,10],[20,30],[10,20]];
  const { H, inverse } = getHomography(src, square);
  close(H[2][2], 0);
  compare(transformPoint(H, 15, 15), [100/3,50/3]);
  compare(multiply(H, inverse), I);
});

test("sample and translated large-coordinate fixtures round-trip both ways", () => {
  for (const [offset, scale] of [[0,1],[5e6, 100]]) {
    const src = sample.map(p => p.map(v => offset + v * scale));
    const { H, inverse, log } = getHomography(src, square);
    compare(src.map(p => transformPoint(H, ...p)), square, 1e-7);
    compare(square.map(p => transformPoint(inverse, ...p)), src, 1e-7);
    assert.ok(log.forwardError < 1e-7 && log.inverseError < 1e-7);
  }
});

test("actual elimination log replays to the triangular system and solved coefficients", () => {
  const { log } = getHomography(sample, square);
  const M = log.A.map((row, i) => [...row, log.b[i]]);
  const h = [];
  for (const step of log.steps) {
    const { type, col, pivot, row, factor } = step;
    if (type === "scale") M[row] = M[row].map(value => value / step.divisor);
    if (type === "pivot") [M[col], M[pivot]] = [M[pivot], M[col]];
    if (type === "eliminate") M[row] = M[row].map((v, j) => v - factor * M[col][j]);
    if (type === "triangular") compare(M, step.matrix);
    if (type === "solve") h[row] = step.rhs / step.divisor;
  }
  compare(h, log.normalized.flat().slice(0, 8));
  compare(log.A.map(row => row.reduce((s, v, j) => s + v * h[j], 0)), log.b);
});

test("every reported matrix follows the actual full-precision row operation", () => {
  const corners = [[95.11111111111111,55.125], ...sample.slice(1)];
  const target = destination(corners);
  const result = { ...getHomography(corners, target.corners), corners, target,
    documentName: "test.png", source: {width:480,height:360}, working: {width:480,height:360} };
  const { log } = result;
  const data = computation(result);
  const report = mathSummary(result);
  const rows = data.system.map((row, i) => row.map(v => v / data.scales[i].divisor));
  assert.equal(data.frames.filter(s => s.type === "pivot").length, 8);
  let position = report.indexOf(formatMatrix(data.system, String, true));
  assert.ok(position >= 0);
  for (const { type, matrix, col, row, pivot, factor } of data.frames) {
    if (type === "pivot") {
      assert.equal(Math.abs(rows[pivot][col]), Math.max(...rows.slice(col).map(r => Math.abs(r[col]))));
      [rows[pivot], rows[col]] = [rows[col], rows[pivot]];
    } else if (type === "eliminate") {
      assert.equal(factor, rows[row][col] / rows[col][col]);
      rows[row][col] = 0;
      for (let j = col+1; j < 9; j++) rows[row][j] -= rows[col][j] * factor;
    }
    assert.deepEqual(matrix, rows);
    position = report.indexOf(formatMatrix(rows, String, true), position + 1);
    assert.ok(position >= 0, "missing intermediate matrix in report");
  }
  assert.deepEqual(data.triangular, rows);
  assert.deepEqual(log.h, log.normalized.flat().slice(0,8));
  assert.ok(report.includes("95.11111111111111") && report.includes(log.h.join(", ")));
  assert.equal(Math.max(...data.checks.map(c => c.error)), log.forwardError);
  assert.equal(Math.max(...data.checks.map(c => c.inverseError)), log.inverseError);
  assert.ok(data.residual.every(r => Math.abs(r) < 1e-12));
  compare(data.identity, I);
  compare(data.reverseIdentity, I);
  const delta = 1e-4;
  const [x,y] = log.center;
  const derivative = (dx,dy) => transformPoint(result.H, x+dx, y+dy).map((v,k) =>
    (v - transformPoint(result.H, x-dx, y-dy)[k]) / (2*delta));
  compare([data.dx,data.dy], [derivative(delta,0),derivative(0,delta)], 1e-8);
});

test("rejects poles and denominator sign changes even with four finite vertices", () => {
  const H = [[1,0,0],[0,1,0],[1,0,-25]];
  assert.throws(() => transformPoint(H, 25, 2), /infinity/);
  assert.throws(() => checkMapping(H, square, square), /unbounded/);
  assert.throws(() => checkMapping(I, square, sample), /reprojection/);
});

test("Jacobian columns include homogeneous division and vary with the anchor", () => {
  const H = [[1,0,4],[0,1,6],[0.5,0,1]];
  compare(basisAt(H, [0,0]), [[-1,-3],[0,1]]);
  compare(basisAt(H, [2,0]), [[-0.25,-0.75],[0,0.5]]);
  compare(basisAt([[1,0,5],[0,1,-10],[0,0,1]], [17,20]), [[1,0],[0,1]]);
});

test("basis stays local when one pixel beyond the centroid is a pole", () => {
  const src = [[0,0],[1,0],[1,1],[0,3]];
  const { H } = getHomography(src, destination(src).corners);
  assert.throws(() => transformPoint(H, 1.5, 1), /infinity/);
  assert.ok(basisAt(H, [0.5,1]).flat().every(Number.isFinite));
});

test("unordered points can be ordered once but invalid pin sequences never auto-sort", () => {
  const [a,b,c,d] = sample;
  assert.deepEqual(orderCorners([d,b,a,c]), sample);
  for (const bad of [[a,a,c,d],[a,c,b,d],[a,d,c,b],[a,b,[170,140],d],
      [[0,0],[1,0],[2,0],[0,1]], [[0,0],[100,0],[100,1e-5],[0,1e-5]],
      [a,b,c,[NaN,2]], [a,b,c]]) {
    assert.throws(() => getHomography(bad, square));
  }
  assert.throws(() => validateQuad(sample, {width:425,height:360}), /inside/);
});

test("missing corner and coordinate slots are rejected before edge arithmetic", () => {
  const [a,b,c,d] = sample;
  for (const invalid of [[a,,c,d], [[,55],b,c,d], [a,b,c,[50,Infinity]]]) {
    assert.throws(() => validateQuad(invalid), /finite corner/);
    assert.throws(() => orderCorners(invalid), /finite corner/);
  }
});

test("inclusive pixel centers and CSS conversion work with asymmetric resizing", () => {
  const source = { width:4032, height:3024 }, display = { width:301, height:227 };
  const rect = rectangle({ width:100, height:80 });
  assert.deepEqual(destination(rect), { width:100, height:80, corners:rect });
  for (const p of [...rectangle(source), [123.75,456.25]]) {
    compare(fromDisplay(toDisplay(p, source, display), source, display), p);
  }
  assert.deepEqual(fromDisplay([-10,300], source, display), [0,3023]);
});
