import { qualityPolicy, recommendation } from "./quality-analyzer.js";

const byId = id => document.getElementById(id);
const percent = n => Math.round(100*n) + "%";
const size = dimensions => dimensions.join(" × ");
const indicators = {
  sharpness: ["Sharpness", q => q.sharpness == null ? "No clear edges" : q.sharpness.toFixed(2) + " edge ratio",
    "Measures how abruptly strokes change after smoothing. Blur or strong directional smearing lowers this ratio."],
  contrast: ["Local contrast", q => Math.round(q.contrast) + " levels",
    "Estimates the gap between ink and paper within small regions, allowing for noise."],
  resolution: ["Effective resolution", q => q.resolution == null ? "Unknown" : "≈ " + Math.round(q.resolution) + " px",
    "Estimates usable samples across the shorter span. Stretching and soft edges can reduce detail."],
  noise: ["Noise", q => "σ ≈ " + q.noise.toFixed(1) + " levels · " + (100*q.impulseFraction).toFixed(2) + "% isolated",
    "Estimates random variation and isolated specks. Fine texture can resemble noise."],
  lighting: ["Lighting uniformity", q => Math.round(q.lighting) + " levels apart",
    "Compares brighter and darker paper regions. Shadows or dark graphics can widen this gap."],
  brightness: ["Brightness", q => Math.round(q.brightness) + " / 255 · " + percent(q.highlights) + " near white · " +
    percent(q.shadows) + " near black", "Checks average luminance and exposure. White paper is expected when ink remains distinct."]
};

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  return el;
}

/** Show physical measurements even when evidence is too weak for percentages. */
function measurement(name, quality) {
  const [title, format, explanation] = indicators[name];
  const score = quality.ratings?.[name];
  const section = document.createElement("section");
  const heading = element("h4",title);
  if (score !== undefined) {
    const status = score < .45 ? "Poor" : score < .8 ? "Check" : "Good";
    heading.append(element("span",status + " · " + percent(score),score < .8 ? "caution" : "good"));
  }
  section.append(heading, element("strong",format(quality)), element("p",explanation));
  if (score < .8) section.append(element("p",recommendation(name,quality),"action"));
  const [poor,good] = qualityPolicy.ranges[name];
  section.append(element("small","Poor " + poor + " · Good " + good + " · Weight " + qualityPolicy.weights[name] + "%"));
  return section;
}

function details(quality, error, tip) {
  const geometry = quality?.geometry;
  const status = error ? "invalid" : geometry.status;
  const labels = { usable: "Selection suitable for analysis", small: "Insufficient source samples",
    stretched: "Excessive perspective stretch", invalid: "Invalid selection" };
  byId("detailScore").textContent = quality?.score == null ? "Unrated" : quality.score + "%";
  byId("detailTip").textContent = tip;
  byId("selectionStatus").textContent = labels[status];
  byId("selectionStats").textContent = geometry?.source ?
    "Source " + size(geometry.source) + " · Working " + size(geometry.working) + " · Output " + size(geometry.output) +
    " px. The crop supplies about " + Math.round(geometry.span) + " samples across its narrow span." +
    (quality.enlargement > 1 ? " A regular grid suggests " + quality.enlargement + "× enlargement." : "") :
    "Adjust the four pins around the document before measuring.";
  const measured = quality?.brightness != null;
  byId("qualityMeasurements").hidden = !measured;
  byId("ratingGuide").textContent = quality?.ratings ?
    "Higher ratings are better. Each scale runs from poor to good. Exposure and specks can lower a rating. The weakest rating reduces the weighted average." :
    "Raw readings only. There is too little reliable evidence to rate this page.";
  byId("measurements").replaceChildren(...(measured ? Object.keys(indicators).map(name => measurement(name,quality)) : []));
}

let previous, previousError;
/** Link the summary and dialog to one committed crop, independently of the canvas cache. */
export function renderQuality(quality, error) {
  if (quality === previous && error === previousError) return;
  previous = quality;
  previousError = error;
  const score = quality?.score ?? null;
  byId("qualityScore").textContent = score === null ? "—" : score + "%";
  byId("qualityLabel").textContent = error ? "Invalid selection" : quality && score === null ? "Unrated" : "Quality estimate";
  const ring = document.querySelector(".score-ring");
  ring.style.setProperty("--score", (score ?? 0) + "%");
  ring.classList.toggle("low", score !== null && score < 70);
  const tip = error || quality?.tip || "Rectify a document for a quality estimate.";
  byId("qualityTip").textContent = tip;
  for (const row of document.querySelectorAll("[data-measure]")) {
    const value = quality?.ratings?.[row.dataset.measure];
    row.querySelector(":scope > div > span").style.width = percent(value ?? 0);
    row.classList.toggle("low", value < .8);
    row.querySelector("b").textContent = value === undefined ? "—" : percent(value);
  }
  byId("qualityDetails").disabled = !quality && !error;
  if (quality || error) details(quality,error,tip);
  else {
    byId("qualityDialog").close();
    byId("measurements").replaceChildren();
  }
}
