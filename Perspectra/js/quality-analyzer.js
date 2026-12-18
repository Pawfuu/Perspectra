import { distance, rectangle, validateQuad, workingCorners } from "./geometry.js";

// Each pair is [poor, good] in measurement units. Decreasing pairs reward
// lower values. Keep the measurements independent of the scoring policy.
export const qualityPolicy = {
  weights: { sharpness: 24, contrast: 23, resolution: 16, noise: 12, lighting: 17, brightness: 8 },
  ranges: {
    sharpness: [.32, .90], contrast: [15, 120], resolution: [120, 900],
    noise: [22, 3], lighting: [110, 20], brightness: [55, 165]
  },
  minSpan: 32, minCoverage: .2, minTaper: .18, minOccupied: .16,
  minSeparation: 10, minSignalToNoise: 3, maxNoise: 35, maxImpulses: .02,
  weakestPenalty: .35
};

const unit = x => Math.max(0, Math.min(1, x));
const normalize = (x, [poor, good]) => unit((x - poor) / (good - poor));
const quantile = (sorted, p) => sorted[Math.floor((sorted.length - 1) * p)];

function percentile(histogram, count, p) {
  const rank = Math.ceil(p * count);
  let sum = 0;
  for (let i = 0; i < histogram.length; i++) {
    sum += histogram[i];
    if (sum >= rank) return i;
  }
  return 0;
}

/**
 * Bound useful sampling by the working crop, including its compressed end.
 * Output dimensions alone can greatly overstate the detail in a skewed page.
 */
function selection(page, { source = page, working = source, corners = rectangle(source) }, policy) {
  validateQuad(corners,source);
  const points = workingCorners(corners, source, working);
  const area = validateQuad(points);
  const lengths = points.map((p,i) => distance(p,points[(i+1)%4]));
  const [top,right,bottom,left] = lengths;
  const w = Math.max(top,bottom), h = Math.max(left,right);
  const coverage = area / (w*h);
  const taper = Math.min(Math.min(top,bottom)/w, Math.min(left,right)/h);
  const span = Math.min(page.width, page.height, 1 + Math.min(...lengths, area / Math.max(w,h)));
  const dimensions = ({width,height}) => [width,height];
  const status = coverage < policy.minCoverage || taper < policy.minTaper ? "stretched" :
    span < policy.minSpan ? "small" : "usable";
  return { status, span, coverage, taper, source: dimensions(source), working: dimensions(working),
    output: dimensions(page) };
}

/** Estimate paper and ink locally, so a broad shadow cannot supply all the contrast. */
function tileStats(gray, width, height) {
  const paper = [], spans = [];
  let occupied = 0;
  const bins = new Uint32Array(256);
  const cols = Math.min(12, Math.floor(width/8)), rows = Math.min(12, Math.floor(height/8));
  for (let row = 0; row < rows; row++) {
    const y0 = Math.floor(row*height/rows), y1 = Math.floor((row+1)*height/rows);
    for (let col = 0; col < cols; col++) {
      const x0 = Math.floor(col*width/cols), x1 = Math.floor((col+1)*width/cols);
      bins.fill(0);
      let nx = 0, ny = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y*width+x;
          bins[gray[i]]++;
          if (x > x0 && Math.abs(gray[i]-gray[i-1]) > 8) nx++;
          if (y > y0 && Math.abs(gray[i]-gray[i-width]) > 8) ny++;
        }
      }
      const count = (x1-x0)*(y1-y0);
      if (Math.min(nx,ny) > count*.025) occupied++;
      const light = percentile(bins,count,.8);
      paper.push(light);
      spans.push(light - percentile(bins,count,.04));
    }
  }
  paper.sort((a,b) => a-b);
  spans.sort((a,b) => a-b);
  return { occupied: occupied/(rows*cols), lighting: quantile(paper,.9) - quantile(paper,.1), separation: quantile(spans,.8) };
}

/**
 * Exact integer enlargement often leaves changes or second differences
 * concentrated on one grid phase. Require agreement in both axes. This
 * cannot recover the scale of an arbitrary resampled or compressed file.
 */
function gridFactor(horizontal, vertical) {
  function concentrated(values, step) {
    const bins = new Float64Array(step);
    let total = 0;
    for (let i = 0; i < values.length; i++) {
      bins[i%step] += values[i];
      total += values[i];
    }
    return total > 0 && Math.max(...bins) >= .98*total;
  }
  for (let step = 6; step >= 2; step--) {
    if (concentrated(horizontal,step) && concentrated(vertical,step)) return step;
  }
  return 1;
}

/**
 * Estimate pixel noise from the median absolute five-point Laplacian.
 * An isolated black or white dot can escape this median, so also count
 * centers that differ from all four neighbors in the same direction.
 */
function spatialStats(gray, width, height) {
  const smooth = new Uint16Array(gray.length);
  const residual = new Uint32Array(1021);
  const columnChanges = new Float64Array(width), rowChanges = new Float64Array(height);
  const dxx = new Float64Array(width), dyy = new Float64Array(height);
  let impulses = 0, changes = 0;
  for (let y = 1; y < height-1; y++) {
    for (let x = 1; x < width-1; x++) {
      const i = y*width+x, c = gray[i];
      const l = gray[i-1], r = gray[i+1], t = gray[i-width], b = gray[i+width];
      const neighbors = l+r+t+b;
      residual[Math.abs(4*c-neighbors)]++;
      if (c > Math.max(l,r,t,b)+40 || c < Math.min(l,r,t,b)-40) impulses++;
      columnChanges[x] += Math.abs(c-l);
      rowChanges[y] += Math.abs(c-t);
      dxx[x] += Math.max(0,Math.abs(2*c-l-r)-2);
      dyy[y] += Math.max(0,Math.abs(2*c-t-b)-2);
      if (Math.abs(c-l) >= 16) changes++;
      if (Math.abs(c-t) >= 16) changes++;
      // Separable [1,2,1]/4 in each axis reduces pixel-scale variation.
      const diagonals = gray[i-width-1]+gray[i-width+1]+gray[i+width-1]+gray[i+width+1];
      smooth[i] = 4*c + 2*neighbors + diagonals;
    }
  }
  const n = (width-2)*(height-2);
  const noise = percentile(residual,n,.5) / (Math.sqrt(20)*.67449);
  const threshold = Math.max(5, 1.4*noise);
  let xEnergy = 0, yEnergy = 0, lap = 0, horizontal = 0, vertical = 0;
  for (let y = 2; y < height-2; y++) {
    for (let x = 2; x < width-2; x++) {
      const i = y*width+x, c = smooth[i];
      const dx = c-smooth[i-1], dy = c-smooth[i-width];
      const d2 = dx + dy + 2*c - smooth[i+1] - smooth[i+width];
      xEnergy += dx*dx;
      yEnergy += dy*dy;
      lap += d2*d2;
      if (Math.abs(dx) >= 16*threshold) horizontal++;
      if (Math.abs(dy) >= 16*threshold) vertical++;
    }
  }
  // Subtract expected white-noise energies using the squared norms of
  // the composed filters. The ratio reduces dependence on ink coverage.
  const count = (width-4)*(height-4);
  const gx = Math.max(0, xEnergy/(256*count) - .09375*noise**2);
  const gy = Math.max(0, yEnergy/(256*count) - .09375*noise**2);
  const signal = gx + gy;
  const curvature = Math.max(0, lap/(256*count) - .40625*noise**2);
  const balance = signal > 0 ? Math.min(gx,gy)/Math.max(gx,gy) : 0;
  const sharpness = signal > .01 ? Math.sqrt(curvature/signal) * Math.sqrt(unit(balance/.3)) : null;
  const enlargement = Math.max(gridFactor(columnChanges,rowChanges),gridFactor(dxx,dyy));
  return { sharpness, balance, enlargement, noise, impulseFraction: impulses/n, changeFraction: changes/(2*n),
    horizontal: horizontal/count, vertical: vertical/count };
}

/** Convert raw values to desirability fractions. All six use higher = better. */
function scoreMetrics(values, policy) {
  const { ranges, weights } = policy;
  const ratings = {};
  for (const name of Object.keys(weights)) ratings[name] = normalize(values[name],ranges[name]);
  // White paper alone is normal. Penalize clipped highlights when ink is weak too.
  const glare = unit((values.highlights-.45)/.45) * (1-unit((values.contrast-15)/100));
  ratings.brightness = Math.min(ratings.brightness, 1-glare, 1-unit((values.shadows-.2)/.5));
  ratings.noise = Math.min(ratings.noise, 1-unit((values.impulseFraction-.001)/.015));
  let sum = 0, total = 0;
  for (const [name, weight] of Object.entries(weights)) {
    sum += ratings[name]*weight;
    total += weight;
  }
  const weakest = Object.keys(ratings).reduce((a,b) => ratings[a] < ratings[b] ? a : b);
  // A page with one severe defect should not appear excellent by averaging.
  const score = Math.round(100 * sum/total * (1-policy.weakestPenalty*(1-ratings[weakest])));
  return { ratings, score, weakest };
}

export function recommendation(name, values) {
  const tips = {
    sharpness: "Refocus on the letters and steady the camera.",
    brightness: values.highlights > .45 ? "Reduce glare or exposure to recover pale strokes." :
      "Use brighter, diffuse light to recover dark areas.",
    contrast: "Check faint text and use a higher-contrast original if available.",
    resolution: "Move closer and capture the page at full resolution.",
    noise: "Use more light and avoid heavy compression or digital zoom.",
    lighting: "Move shadows off the page and light both sides evenly."
  };
  return tips[name];
}

/**
 * Analyze clean rectified RGBA pixels without changing them. Supply the original
 * source size, working size and pins when a warp or resize preceded analysis.
 * A null score means the evidence is insufficient for a readability estimate.
 * @param {{width:number,height:number,data:Uint8ClampedArray}} page White-backed output.
 * @param {object} [context] Original dimensions, working dimensions and source pins.
 * @param {object} [policy] Ranges, weights and rejection thresholds for printed pages.
 * @returns {object} Geometry, available measurements, guidance and a heuristic score.
 */
export function analyzeQuality(page, context = {}, policy = qualityPolicy) {
  const { data, width, height } = page;
  if (width < 2 || height < 2) {
    return { geometry: { status: "small" }, reason: "small", score: null, tip: "Too few pixels to analyze." };
  }
  let geometry;
  try {
    geometry = selection(page,context,policy);
  } catch (error) {
    return { geometry: { status: "invalid" }, reason: "invalid", score: null, tip: error.message };
  }
  const unrated = (reason,tip,values = {}) => ({ ...values, geometry, reason, tip, score: null });
  if (geometry.status === "small") return unrated("small","Too few pixels across the page. Include more of the document.");
  if (geometry.status === "stretched") return unrated("stretched","Selection is too stretched. Realign the corners or photograph straight on.");

  const gray = new Uint8Array(width*height);
  let sum = 0, highlights = 0, shadows = 0;
  for (let i = 0; i < gray.length; i++) {
    const k = 4*i;
    const value = Math.round(.299*data[k] + .587*data[k+1] + .114*data[k+2]);
    gray[i] = value;
    sum += value;
    if (value >= 250) highlights++;
    if (value <= 5) shadows++;
  }
  const tiles = tileStats(gray,width,height);
  const spatial = spatialStats(gray,width,height);
  const { noise, impulseFraction, changeFraction, horizontal, vertical, sharpness } = spatial;
  const contrast = Math.max(0, tiles.separation - 2.59*noise);
  const available = Math.min(geometry.span, Math.min(width,height)/spatial.enlargement);
  const resolution = sharpness === null ? null : available * unit(sharpness/.8);
  const values = { ...spatial, occupied: tiles.occupied, brightness: sum/gray.length, highlights: highlights/gray.length,
    shadows: shadows/gray.length, lighting: tiles.lighting, contrast, resolution };

  if (impulseFraction > policy.maxImpulses || noise > policy.maxNoise ||
      (changeFraction > .30 && noise < 5) || (noise > 3 && contrast < policy.minSignalToNoise*noise)) {
    return unrated("noise","Dense noise or repetitive patterns. Check the crop and retake the photo.",values);
  }
  if (tiles.occupied < policy.minOccupied || Math.min(horizontal,vertical) < .0006 ||
      Math.min(horizontal,vertical) < .07*Math.max(horizontal,vertical)) {
    const tip = values.highlights > .9 ? "Nearly white page. Check for blank paper or overexposure." :
      values.brightness < 55 ? "Very dark page. Increase the light and check the crop." :
      "Too few distinct strokes. Check for blur, empty areas or repeated lines.";
    return unrated("structure",tip,values);
  }
  if (contrast < policy.minSeparation || sharpness === null) {
    return unrated("signal", noise > 8 ? "Too much noise to separate text from paper. Use more light." :
      "Too little local contrast. Check the crop, exposure and focus.",values);
  }
  const result = scoreMetrics(values,policy);
  const tip = result.ratings[result.weakest] < .8 ? recommendation(result.weakest,values) :
    "Check small lettering and numbers on the enlarged page.";
  return { ...values, geometry, ...result, tip };
}
