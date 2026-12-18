import { qualityPolicy, recommendation } from "./quality-analyzer.js";

const byId = id => document.getElementById(id);
const percent = n => Math.round(100*n) + "%";
const size = dimensions => dimensions.join(" × ");
const indicators = {
  sharpness: ["Sharpness", q => q.sharpness == null ? "No clear edges" : q.sharpness.toFixed(2) + " edge ratio",
    "Compares a smoothed Laplacian with gradient energy after subtracting estimated noise. Blur or directional smearing lowers the ratio."],
  contrast: ["Local contrast", q => Math.round(q.contrast) + " levels",
    "Compares bright and dark luminance percentiles within small regions, allowing for noise."],
  resolution: ["Effective resolution", q => q.resolution == null ? "Unknown" : "≈ " + Math.round(q.resolution) + " px",
    "Uses the working crop’s narrow span, adjusted for stretching, edge softness and signs of enlargement."],
  noise: ["Noise", q => "σ ≈ " + q.noise.toFixed(1) + " levels · " + (100*q.impulseFraction).toFixed(2) + "% isolated",
    "Uses the median absolute Laplacian residual and checks for isolated specks. Texture can resemble noise."],
  lighting: ["Lighting uniformity", q => Math.round(q.lighting) + " levels apart",
    "Compares the 90th and 10th percentiles of local paper brightness. Shadows or dark graphics can widen this gap."],
  brightness: ["Brightness", q => Math.round(q.brightness) + " / 255 · " + percent(q.highlights) + " near white · " +
    percent(q.shadows) + " near black", "Averages weighted RGB luminance and checks near-white and near-black pixels. White paper is expected when ink remains distinct."]
};

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  return el;
}

/** Each row opens its own formula summary, leaving the readings easy to compare. */
function measurement(name, quality) {
  const [title, format, explanation] = indicators[name];
  const rating = quality.ratings?.[name];
  const section = document.createElement("details");
  const heading = document.createElement("summary");
  const line = element("span", title, "metric-title");
  line.append(element("small", format(quality)));
  heading.append(line);
  if (rating === undefined) {
    heading.append(element("span", "Unrated", "neutral"));
  } else {
    const status = rating < .45 ? "Poor" : rating < .8 ? "Check" : "Good";
    heading.append(element("span", status + " · " + percent(rating), rating < .8 ? "caution" : "good"));
  }
  const [poor, good] = qualityPolicy.ranges[name];
  section.append(heading, element("p", explanation),
    element("small", "Poor " + poor + " · Good " + good + " · Weight " + qualityPolicy.weights[name] + "%"));
  return section;
}

function details(quality, error, tip) {
  const geometry = quality?.geometry;
  const status = error ? "invalid" : geometry?.status;
  const labels = { usable: "Selection suitable for analysis", small: "Insufficient source samples",
    stretched: "Excessive perspective stretch", invalid: "Invalid selection" };
  const score = quality?.score ?? null;
  const ring = byId("detailScore").parentElement;
  ring.style.setProperty("--score", (score ?? 0) + "%");
  ring.classList.toggle("low", score !== null && score < 80);
  byId("detailScore").textContent = score === null ? "—" : score + "%";
  byId("detailStatus").textContent = score === null ? "Unrated" :
    score >= 80 ? "Good reading conditions" : "Needs improvement";
  const weak = quality?.weakest;
  byId("detailTip").textContent = score === null ? tip :
    quality.ratings[weak] < .8 ? indicators[weak][0] + " has the lowest rating at " + percent(quality.ratings[weak]) + "." :
    "All six measurements are in the good range.";
  byId("selectionStatus").textContent = labels[status] ?? "No corrected page";
  byId("selectionStats").textContent = geometry?.source ?
    "Source " + size(geometry.source) + " · Working " + size(geometry.working) + " · Output " + size(geometry.output) +
    " px. The crop supplies about " + Math.round(geometry.span) + " samples across its narrow span." +
    (quality.enlargement > 1 ? " A regular grid suggests " + quality.enlargement + "× enlargement." : "") :
    "Select a document and place the four pins in Document Studio.";
  const measured = quality?.brightness != null;
  byId("qualityMeasurements").hidden = !measured;
  byId("ratingGuide").textContent = quality?.ratings ?
    "Open a row for the method and weight. Higher ratings are better." :
    "Raw readings only. There is too little reliable evidence to rate this page.";
  const order = ["sharpness","brightness","contrast","resolution","noise","lighting"];
  byId("measurements").replaceChildren(...(measured ? order.map(name => measurement(name,quality)) : []));
  const advice = Object.entries(quality?.ratings ?? {}).filter(([,rating]) => rating < .8)
    .sort((a,b) => a[1] - b[1]).map(([name]) => recommendation(name,quality));
  byId("recommendations").replaceChildren(...(advice.length ? advice : [tip]).map(text => element("li",text)));
}

let previous, previousError;
/** Link the Studio summary and full report to one committed crop. */
export function renderQuality(quality, error) {
  if (quality === previous && error === previousError) return;
  previous = quality;
  previousError = error;
  const score = quality?.score ?? null;
  byId("qualityScore").textContent = score === null ? "—" : score + "%";
  byId("qualityLabel").textContent = error ? "Invalid selection" : quality && score === null ? "Unrated" : "Quality estimate";
  const ring = byId("qualityScore").parentElement;
  ring.style.setProperty("--score", (score ?? 0) + "%");
  ring.classList.toggle("low", score !== null && score < 80);
  const tip = error || quality?.tip || "Rectify a document for a quality estimate.";
  byId("qualityTip").textContent = tip;
  for (const row of document.querySelectorAll("[data-measure]")) {
    const value = quality?.ratings?.[row.dataset.measure];
    row.querySelector(":scope > div > span").style.width = percent(value ?? 0);
    row.classList.toggle("low", value < .8);
    row.querySelector("b").textContent = value === undefined ? "—" : percent(value);
  }
  byId("qualityDetails").disabled = !quality && !error;
  details(quality,error,tip);
}
