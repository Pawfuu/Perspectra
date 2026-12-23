import {
  classroomTransform, determinantSteps, dimensions, equations, formatMatrix, labels,
  mathSummary, operation, point, substitution
} from "./computation.js";

const byId = id => document.getElementById(id);
const rounded = x => String(Number(x.toPrecision(6)));
const augmented = rows => formatMatrix(rows, rounded, true).split("\n")
  .map((line, i) => "R" + (i + 1) + "  " + line).join("\n");
const error = x => x.toExponential(3);
const set = (id, value) => { byId(id).textContent = value; };
const pair = p => point(p, rounded);
const dotWork = (a, b) => a.map((x, i) => `(${rounded(x)})(${rounded(b[i])})`).join(" + ");

function table(id, rows) {
  const body = byId(id);
  body.replaceChildren();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const cell of row) tr.insertCell().textContent = cell;
  }
}

function renderVectors({ corners, log, target }, { vectors, workingLengths }) {
  const [A, B, , D] = corners.map(pair);
  const { a, b, length, otherLength, dot, angle } = vectors[0];
  const norm = v => `√((${rounded(v[0])})² + (${rounded(v[1])})²)`;
  set("vectorWork", [
    `a = B − A = ${B} − ${A} = ${pair(a)}`,
    `b = D − A = ${D} − ${A} = ${pair(b)}`,
    `‖a‖ = ${norm(a)} ≈ ${rounded(length)} px`,
    `‖b‖ = ${norm(b)} ≈ ${rounded(otherLength)} px`,
    `a · b = ${dotWork(a, b)} ≈ ${rounded(dot)}`,
    "θ = arccos((a · b) / (‖a‖ ‖b‖))",
    `  ≈ arccos(${rounded(dot)} / (${rounded(length)} × ${rounded(otherLength)})) ≈ ${rounded(angle)}°`
  ].join("\n"));
  table("edgeRows", vectors.map((v, i) => [
    "ABCD"[i] + " · " + labels[i], pair(v.a), rounded(v.length), rounded(v.dot), rounded(v.angle) + "°"
  ]));
  const [top, right, bottom, left] = workingLengths;
  const size = (a, b) => `1 + round(max(${rounded(a)}, ${rounded(b)})) ≈ ${1 + Math.round(Math.max(a,b))} px`;
  set("sizeWork", `Width  (top, bottom) = ${size(top, bottom)}\nHeight (right, left) = ${size(right, left)}\nFinal size = ${dimensions(target)}`);
  set("centerWork", `¼(A + B + C + D)\n≈ ¼[${corners.map(pair).join(" + ")}]\n≈ ${pair(log.center)}`);
}

const plane = byId("vectorPlane");
const vectorX = byId("vectorX"), vectorY = byId("vectorY");
const unit = 26; // SVG units per Cartesian grid square.

/** Changing this classroom operator never edits the rectification or its report. */
function renderOperator() {
  const operator = byId("operator").value;
  const degrees = byId("rotationAngle").valueAsNumber;
  const scale = byId("scaleFactor").valueAsNumber;
  const axis = byId("reflectionAxis").value;
  const { matrix, input, output } = classroomTransform(operator,
    [vectorX.valueAsNumber, vectorY.valueAsNumber], { degrees, scale, axis });
  byId("angleControl").hidden = operator !== "rotation";
  byId("scaleControl").hidden = operator !== "dilation";
  byId("axisControl").hidden = operator !== "reflection";
  set("angleValue", degrees + "°");
  set("scaleValue", scale + "×");
  set("vectorXValue", input[0]);
  set("vectorYValue", input[1]);
  set("operatorHint", {
    identity: "Identity leaves both coordinates unchanged. The two points overlap.",
    dilation: "Multiply both coordinates by the scale factor. A factor below 1 shortens the vector.",
    rotation: "Positive angles turn counterclockwise. Rotation preserves length.",
    reflection: axis === "x" ? "Keep x and reverse the sign of y." : "Keep y and reverse the sign of x."
  }[operator]);
  // A diagonal vector rotated onto an axis can leave a tiny trigonometric residual.
  const display = value => Math.abs(value) < 1e-12 ? "0" : rounded(value);
  const relation = operator === "rotation" && degrees % 90 !== 0 ? "≈" : "=";
  set("vectorInput", "○ Input " + point(input));
  set("vectorOutput", "● Output " + point(output, display));
  set("operatorWork", [
    "M (2 × 2)", formatMatrix(matrix, display), "",
    "x = " + point(input) + "ᵀ",
    "Mx " + relation + " " + point(output, display) + "ᵀ"
  ].join("\n"));
  set("operatorRows", matrix.map((row, i) =>
    `Row ${i+1} · x = ${dotWork(row, input)} ${relation} ${display(output[i])}`).join("\n"));
  for (const [name, [x, y]] of [["input", input], ["output", output]]) {
    byId(name + "Ray").setAttribute("d", `M0 0 L${unit*x} ${-unit*y}`);
    byId(name + "Pin").setAttribute("cx", unit*x);
    byId(name + "Pin").setAttribute("cy", -unit*y);
  }
}
renderOperator();
byId("operator").onchange = renderOperator;
byId("reflectionAxis").onchange = renderOperator;
const sliders = [vectorX, vectorY, byId("rotationAngle"), byId("scaleFactor")];
for (const slider of sliders) slider.oninput = renderOperator;
byId("resetOperator").onclick = () => {
  for (const slider of sliders) slider.value = slider.defaultValue;
  byId("operator").value = "rotation";
  byId("reflectionAxis").value = "x";
  renderOperator();
};

/** Invert the responsive SVG transform, then snap to the sliders' half-unit steps. */
function moveVector(event) {
  const pointer = new DOMPoint(event.clientX, event.clientY).matrixTransform(plane.getScreenCTM().inverse());
  vectorX.valueAsNumber = Math.round(2 * pointer.x / unit) / 2;
  vectorY.valueAsNumber = Math.round(-2 * pointer.y / unit) / 2;
  renderOperator();
}
plane.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0 || !event.target.matches("#vectorPad, #inputPin")) return;
  plane.setPointerCapture(event.pointerId);
  moveVector(event);
};
plane.onpointermove = plane.onpointerup = event => {
  if (plane.hasPointerCapture(event.pointerId)) moveVector(event);
};

function renderInverse(result, data) {
  const { H, inverse, determinant } = result;
  const { cofactors, adjugate, identity } = data;
  set("detWork", determinantSteps(result, data, rounded));
  set("cofactors", formatMatrix(cofactors, rounded));
  set("adjugate", formatMatrix(adjugate, rounded));
  set("inverseWork", [
    "H⁻¹ = adj(H) / det(H)",
    `(H⁻¹)₂₁ = C₁₂ / det(H) ≈ ${rounded(cofactors[0][1])} / (${rounded(determinant)})`,
    `        ≈ ${rounded(adjugate[1][0] / determinant)}`
  ].join("\n"));
  set("productWork", "(H H⁻¹)₁₁ ≈ " + dotWork(H[0], inverse.map(row => row[0])) + " ≈ " + rounded(identity[0][0]));
}

function renderProjection({ corners, target }, checks) {
  const i = Number(byId("projectionCorner").value);
  const { homogeneous, forward } = checks[i];
  const [a, b, w] = homogeneous.map(rounded);
  set("projectionWork", [
    "(a, b, w)ᵀ = H " + pair([...corners[i], 1]) + "ᵀ",
    "          ≈ " + pair(homogeneous) + "ᵀ",
    `(a/w, b/w) ≈ (${a} / ${w}, ${b} / ${w})`,
    "          ≈ " + pair(forward) + " px",
    "Target    = " + pair(target.corners[i]) + " px"
  ].join("\n"));
}

const select = byId("traceFrame");
let frames = [];
function showFrame(index) {
  const step = frames[index];
  if (!step) return;
  select.selectedIndex = index;
  byId("prevFrame").disabled = index === 0;
  byId("nextFrame").disabled = index === frames.length - 1;
  byId("operation").textContent = (index + 1) + " / " + frames.length + " · " + operation(step, rounded);
  const lines = augmented(step.matrix).split("\n");
  byId("intermediate").replaceChildren(...lines.map((line, i) => {
    const node = document.createElement(i === (step.row ?? step.col) ? "mark" : "span");
    node.textContent = line + (i < lines.length - 1 ? "\n" : "");
    return node;
  }));
}
select.onchange = () => showFrame(select.selectedIndex);
byId("prevFrame").onclick = () => showFrame(select.selectedIndex - 1);
byId("nextFrame").onclick = () => showFrame(select.selectedIndex + 1);

function renderRowExample(steps) {
  const { row, col, factor } = steps.find(step => step.type === "eliminate");
  const multiple = rounded(Math.abs(factor));
  const target = row + 1, pivot = col + 1;
  set("rowExample", `R${target} ← R${target} ${factor < 0 ? "+" : "−"} ${multiple} × R${pivot}`);
  const action = factor < 0 ? "Add" : "Subtract";
  const direction = factor < 0 ? "to" : "from";
  set("rowExplanation", `${action} ${multiple} times row ${pivot} ${direction} row ${target}. ` +
    `This gives a zero in column ${pivot} of row ${target} without changing the solution.`);
}

// Copy the Studio's clean canvases at preview size, without pins or grid lines.
function preview(id, source) {
  const canvas = byId(id);
  const scale = Math.min(1, 620 / Math.max(source.width, source.height));
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
}

/** Use the same Jacobian and residuals as the Studio diagram and full report.
 * @param {object|null} result Committed rectification, or null during invalidation.
 * @param {object} [data] Checks and frames for this exact result, when present.
 * @returns {void}
 */
export function renderComputation(result, data) {
  const diagram = byId("localBasis").getContext("2d");
  diagram.clearRect(0, 0, diagram.canvas.width, diagram.canvas.height);
  frames = [];
  select.replaceChildren();
  if (!result) {
    byId("projectionCorner").onchange = null;
    for (const details of document.querySelectorAll("#mathDetails details[open]")) details.open = false;
    for (const canvas of document.querySelectorAll(".result-pair canvas")) canvas.width = 0;
    for (const element of document.querySelectorAll("#mathDetails :is(pre, tbody, p[id], code), #targetSize, #resultSize")) {
      element.replaceChildren();
    }
    return;
  }
  const { log, target, corners, source, working } = result;
  const { scales, solved, triangular, checks, dx, dy, mappedCenter } = data;
  renderVectors(result, data);
  renderInverse(result, data);
  byId("projectionCorner").onchange = () => renderProjection(result, checks);
  renderProjection(result, checks);
  set("targetSize", dimensions(target));
  set("resultSize", dimensions(target));
  preview("mathOriginal", byId("beforeCanvas"));
  preview("mathCorrected", byId("outputCanvas"));
  set("sourceDimensions", "Source " + dimensions(source) + " · Working image " + dimensions(working) +
    " · Destination " + dimensions(target));
  table("cornerPairs", corners.map((p, i) => ["ABCD"[i] + " · " + labels[i], pair(p), point(target.corners[i])]));
  set("sourceT", formatMatrix(log.sourceT, rounded));
  set("targetT", formatMatrix(log.targetT, rounded));
  table("normalizedPairs", log.sourcePoints.map((p, i) =>
    ["R" + (2*i+1) + " & R" + (2*i+2), point(p, rounded), point(log.targetPoints[i], rounded)]));
  set("equations", equations);
  const [x, y] = log.sourcePoints[0].map(rounded);
  const [u, v] = log.targetPoints[0].map(rounded);
  set("pairWork", [
    `(x, y) ≈ (${x}, ${y}) → (u, v) ≈ (${u}, ${v})`,
    `R1 · −xu ≈ −(${x})(${u}) ≈ ${rounded(log.A[0][6])},  −yu ≈ ${rounded(log.A[0][7])}`,
    `R2 · −xv ≈ −(${x})(${v}) ≈ ${rounded(log.A[1][6])},  −yv ≈ ${rounded(log.A[1][7])}`
  ].join("\n"));
  set("originalSystem", augmented(data.system));
  set("scales", scales.map(s => operation(s, rounded)).join("\n"));
  frames = data.frames;
  renderRowExample(frames);
  frames.forEach((s, i) => {
    const name = s.type === "scaled" ? "Scaled rows" : s.type === "pivot" ?
      "Pivot " + (s.col + 1) : "Clear R" + (s.row + 1) + ", C" + (s.col + 1);
    select.add(new Option((i + 1) + ". " + name, i));
  });
  showFrame(0);
  set("triangular", augmented(triangular));
  set("ref", augmented(data.ref));
  set("substitution", solved.map(s => substitution(s, triangular, log.h, rounded)).join("\n\n"));
  set("solution", log.h.map((v, i) => "h" + (i + 1) + " = " + v).join("\n"));
  set("normalized", formatMatrix(log.normalized, rounded));
  set("residual", "A h − b = " + point(data.residual, error) + "ᵀ");
  for (const id of ["identity", "reverseIdentity"]) set(id, formatMatrix(data[id], rounded));
  table("cornerChecks", [
    ...checks.map((c, i) => [labels[i], error(c.error), error(c.inverseError)]),
    ["Maximum", error(log.forwardError), error(log.inverseError)]
  ]);
  diagram.drawImage(byId("basisPreviewCanvas"), 0, 0);
  set("anchor", "Source centroid " + point(log.center, rounded) + " maps to " + point(mappedCenter, rounded) + ".");
  set("directions", "Red · J eₓ = " + point(dx, rounded) + "\nGreen · J eᵧ = " + point(dy, rounded));
  set("augMatrixOut", mathSummary(result, data));
  byId("augMatrixOut").scrollTop = byId("augMatrixOut").scrollLeft = 0;
}
