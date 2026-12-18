import { dimensions, equations, formatMatrix, labels, mathSummary, operation, point, substitution } from "./computation.js";

const byId = id => document.getElementById(id);
const rounded = x => String(Number(x.toPrecision(6)));
const augmented = rows => formatMatrix(rows, rounded, true).split("\n")
  .map((line, i) => "R" + (i + 1) + "  " + line).join("\n");
const error = x => x.toExponential(3);

function table(id, rows) {
  const body = byId(id);
  body.replaceChildren();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const cell of row) tr.insertCell().textContent = cell;
  }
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
    for (const element of document.querySelectorAll(".derivation pre, .derivation tbody, .derivation p[id], #targetSize")) {
      element.replaceChildren();
    }
    return;
  }
  const { log, target, corners, source, working } = result;
  const { scales, solved, triangular, checks, dx, dy, mappedCenter } = data;
  const set = (id, value) => { byId(id).textContent = value; };
  set("targetSize", dimensions(target));
  set("sourceDimensions", "Source " + dimensions(source) + " · Working image " + dimensions(working) +
    " · Destination " + dimensions(target));
  table("cornerPairs", corners.map((p, i) => [labels[i], point(p), point(target.corners[i])]));
  set("sourceT", formatMatrix(log.sourceT, rounded));
  set("targetT", formatMatrix(log.targetT, rounded));
  table("normalizedPairs", log.sourcePoints.map((p, i) =>
    ["R" + (2*i+1) + " & R" + (2*i+2), point(p, rounded), point(log.targetPoints[i], rounded)]));
  set("equations", equations);
  set("originalSystem", augmented(data.system));
  set("scales", scales.map(s => operation(s, rounded)).join("\n"));
  frames = data.frames;
  frames.forEach((s, i) => {
    const name = s.type === "scaled" ? "Scaled rows" : s.type === "pivot" ?
      "Pivot " + (s.col + 1) : "Clear R" + (s.row + 1) + ", C" + (s.col + 1);
    select.add(new Option((i + 1) + ". " + name, i));
  });
  showFrame(0);
  set("triangular", augmented(triangular));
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
