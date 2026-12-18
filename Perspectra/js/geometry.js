// Pixel centers run from (0, 0) to (width - 1, height - 1).
export const distance = ([x, y], [u, v]) => Math.hypot(u - x, v - y);
export const clamp = (x, max) => Math.min(max, Math.max(0, x));

function checkPoints(points) {
  // Array.every skips empty slots. Check all four positions, even in sparse inputs.
  if (!Array.isArray(points) || points.length !== 4 ||
      !Array.from(points).every(p => Array.isArray(p) && p.length === 2 &&
        Number.isFinite(p[0]) && Number.isFinite(p[1]))) {
    throw new Error("Select four finite corner points.");
  }
}

// Only for unordered input. Never silently reorder an existing user's pins.
export function orderCorners(points) {
  checkPoints(points);
  const cx = points.reduce((s, p) => s + p[0], 0) / 4;
  const cy = points.reduce((s, p) => s + p[1], 0) / 4;
  const angle = ([x, y]) => Math.atan2(y - cy, x - cx);
  const ring = [...points].sort((a, b) => angle(a) - angle(b));
  const score = ([x, y]) => x + y;
  const start = ring.reduce((i, p, j) => score(p) < score(ring[i]) ? j : i, 0);
  return ring.slice(start).concat(ring.slice(0, start));
}

/**
 * Check labeled corners without reordering a user's crossed or folded selection.
 * @param {number[][]} points TL, TR, BR, BL in a frame with y increasing downward.
 * @param {{width:number,height:number}} [bounds] Pixel dimensions, when applicable.
 * @returns {number} Area in square coordinate units, split along the TL–BR diagonal.
 * @throws {Error} For invalid bounds, near-zero turns, separation or area.
 */
export function validateQuad(points, bounds) {
  checkPoints(points);
  if (bounds && points.some(([x, y]) =>
    x < 0 || y < 0 || x > bounds.width - 1 || y > bounds.height - 1)) {
    throw new Error("Keep all four corners inside the image.");
  }
  const edges = points.map(([x, y], i) => {
    const [u, v] = points[(i + 1) % 4];
    return [u - x, v - y];
  });
  const lengths = edges.map(e => Math.hypot(...e));
  const span = Math.max(...lengths);
  // Long edges can hide a nearly collapsed diagonal. Check all six pairs.
  const separation = Math.min(...lengths, distance(points[0], points[2]), distance(points[1], points[3]));
  if (!Number.isFinite(span) || separation <= span * 1e-6 || (bounds && separation < 1)) {
    throw new Error("Move overlapping or very close corners apart.");
  }
  // Consistent positive turns in y-down screen coordinates imply strict convexity.
  let twiceArea = 0;
  for (let i = 0; i < 4; i++) {
    const [a, b] = edges[i], [c, d] = edges[(i + 1) % 4];
    const cross = a * d - b * c;
    if (Math.abs(cross) <= 1e-6 * lengths[i] * lengths[(i + 1) % 4]) {
      throw new Error("Three corners are nearly collinear. Widen the selection.");
    }
    if (cross < 0) throw new Error("Use clockwise TL, TR, BR, BL order without crossing or folding edges.");
    if (i % 2 === 0) twiceArea += cross;
  }
  if (twiceArea < 2e-5 * span * span) throw new Error("The page is too thin. Widen the selection.");
  return twiceArea / 2;
}

export function fitSize(width, height, maxSide = 4096, maxPixels = 4_000_000) {
  if (![width, height].every(n => Number.isSafeInteger(n) && n >= 2)) {
    throw new Error("The image must contain at least two rows and columns.");
  }
  const scale = Math.min(1, maxSide / Math.max(width, height), Math.sqrt(maxPixels / (width * height)));
  return {
    width: Math.max(2, Math.floor(width * scale)),
    height: Math.max(2, Math.floor(height * scale))
  };
}

export function rectangle({ width, height }) {
  return [[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]];
}

function spans([a, b, c, d]) {
  return [Math.max(distance(a, b), distance(d, c)), Math.max(distance(a, d), distance(b, c))];
}

export function destination(corners) {
  const [width, height] = spans(corners);
  // A span of N-1 between first and last centers contains N pixels.
  const size = fitSize(1 + Math.round(width), 1 + Math.round(height));
  return { ...size, corners: rectangle(size) };
}

/**
 * Resampling aligns outside edges. Shift centers by half a pixel before scaling
 * and clamp the result because a boundary center can fall between working pixels.
 * @param {number[][]} corners Source pixel centers.
 * @param {{width:number,height:number}} source Decoded image dimensions.
 * @param {{width:number,height:number}} working Bounded processing dimensions.
 * @returns {number[][]} Corresponding working pixel centers.
 */
export function workingCorners(corners, source, working) {
  if (source.width === working.width && source.height === working.height) return corners;
  return corners.map(([x, y]) => [
    clamp((x + 0.5) * (working.width / source.width) - 0.5, working.width - 1),
    clamp((y + 0.5) * (working.height / source.height) - 0.5, working.height - 1)
  ]);
}

/**
 * Size the rectangle from available samples, independently of CSS zoom.
 * @param {number[][]} corners Clockwise source pixel centers.
 * @param {object} source Decoded image dimensions.
 * @param {object} pixels Working raster with width and height.
 * @returns {{width:number,height:number,corners:number[][]}} Inclusive destination.
 * @throws {Error} For invalid geometry or insufficient working coverage.
 */
export function documentDestination(corners, source, pixels) {
  let area = validateQuad(corners, source);
  const points = workingCorners(corners, source, pixels);
  if (points !== corners) area = validateQuad(points, pixels);

  // A convex polygon's minimum width occurs normal to one of its edges.
  const thickness = Math.min(...points.map(([x, y], i) => {
    const [u, v] = points[(i + 1) % 4];
    const dx = u - x, dy = v - y;
    const projections = points.map(([px, py]) => dx * (py - y) - dy * (px - x));
    return Math.max(...projections) / Math.hypot(dx, dy);
  }));
  if (thickness < 4) throw new Error("The selection is too thin. Include more of the page.");
  // A large triangle with a fourth pin on an edge can have ample total area.
  // Require each corner to stand at least one sample off its neighbors' line.
  for (let i = 0; i < 4; i++) {
    const [x, y] = points[i], [u, v] = points[(i + 1) % 4], [a, b] = points[(i + 2) % 4];
    const twiceTriangle = Math.abs((a - x) * (v - y) - (b - y) * (u - x));
    if (twiceTriangle < Math.hypot(a - x, b - y)) {
      throw new Error("A pin is too close to the line between its neighbors. Adjust that corner.");
    }
  }
  const [width, height] = spans(points);
  if (area < 64 || area < width * height / 32) {
    throw new Error("Too little image detail in this selection. Spread the pins around the page.");
  }
  return destination(points);
}

// Canvas drawing and CSS event coordinates measure from the outside edge.
export function toDisplay([x, y], source, display) {
  return [(x + 0.5) * display.width / source.width, (y + 0.5) * display.height / source.height];
}

export function fromDisplay([x, y], source, display) {
  return [
    clamp(x * source.width / display.width - 0.5, source.width - 1),
    clamp(y * source.height / display.height - 0.5, source.height - 1)
  ];
}
