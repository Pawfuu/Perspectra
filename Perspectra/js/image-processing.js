import { clamp, destination, documentDestination, fitSize, orderCorners, rectangle } from "./geometry.js";
import { getHomography } from "./math.js";

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Blend left/right neighbors on two scanlines, then blend those results by
 * the fractional y offset. Repeating the last neighbor preserves edge pixels.
 * @param {object} pixels Working RGBA raster already composited on white.
 * @param {number} x Clamped fractional column.
 * @param {number} y Clamped fractional row.
 * @param {Uint8ClampedArray} out Destination buffer shared by all samples.
 * @param {number} index Byte offset of the destination pixel.
 * @returns {void}
 */
export function bilinearSample({ data, width, height }, x, y, out, index) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const left = (y0 * width + x0) * 4;
  const right = left + (x0 < width - 1 ? 4 : 0);
  const down = y0 < height - 1 ? width * 4 : 0;
  for (let k = 0; k < 3; k++) {
    const top = lerp(data[left + k], data[right + k], fx);
    const bottom = lerp(data[left + down + k], data[right + down + k], fx);
    out[index + k] = lerp(top, bottom, fy);
  }
  out[index + 3] = 255;
}

/**
 * Visit each output center once. Forward splatting would leave holes where
 * the page expands. H⁻¹ returns original coordinates before working-size scaling.
 * @param {object} pixels Working RGBA raster.
 * @param {object} source Full decoded dimensions defining H's input coordinates.
 * @param {object} size Required output width and height.
 * @param {number[][]} inverse Map from output centers to source centers.
 * @param {number[]|null} [background] Outside fill only for generating the sample.
 * @returns {object} Opaque RGBA output at the requested size.
 * @throws {Error} For an unstable denominator or a point outside the source
 * by more than 1e-7 times the longer side when no fill was supplied.
 */
export function warp(pixels, source, size, inverse, background = null) {
  const { width, height } = size;
  const [a,b,c] = inverse[0], [d,e,f] = inverse[1], [g,h,i] = inverse[2];
  const sx = pixels.width / source.width, sy = pixels.height / source.height;
  const data = new Uint8ClampedArray(width * height * 4);
  const tolerance = 1e-7 * Math.max(source.width, source.height);
  for (let v = 0; v < height; v++) {
    const xBase = b * v + c, yBase = e * v + f, wBase = h * v + i;
    for (let u = 0; u < width; u++) {
      const k = 4 * (v * width + u);
      const w = g * u + wBase;
      const x = (a * u + xBase) / w, y = (d * u + yBase) / w;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) ||
          Math.abs(w) <= 1e-12 * (Math.abs(g * u) + Math.abs(h * v) + Math.abs(i)) ||
          x < -tolerance || y < -tolerance ||
          x > source.width - 1 + tolerance || y > source.height - 1 + tolerance) {
        if (!background) throw new Error("A pixel mapped outside the source. Adjust the corners.");
        data.set(background, k);
        continue;
      }
      // Canvas resampling aligns the outer edges, so convert via center offsets.
      const px = clamp((x + 0.5) * sx - 0.5, pixels.width - 1);
      const py = clamp((y + 0.5) * sy - 0.5, pixels.height - 1);
      bilinearSample(pixels, px, py, data, k);
    }
  }
  return { width, height, data };
}

/**
 * Keep the exact mapping, input pins and resulting pixels in a single snapshot.
 * @param {object} image Decoded source dimensions and bounded working pixels.
 * @param {number[][]} corners Clockwise source pixel centers starting at top left.
 * @returns {object} Rectification used for display, verification and export.
 * @throws {Error} For rejected geometry, unstable arithmetic or invalid sampling.
 */
export function rectifyImage(image, corners) {
  const target = documentDestination(corners, image.source, image.pixels);
  const solution = getHomography(corners, target.corners);
  const pixels = warp(image.pixels, image.source, target, solution.inverse);
  const size = ({ width, height }) => ({ width, height });
  return { ...solution, corners: corners.map(p => [...p]), target, pixels,
    documentName: image.original?.name ?? (image.original ? "Sample document" : "Document"),
    source: size(image.source), working: size(image.pixels) };
}

function surface({ width, height }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d");
}

function prepare(original, drawable, corners) {
  const source = { width: drawable.width, height: drawable.height };
  const working = fitSize(source.width, source.height);
  const ctx = surface(working);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, working.width, working.height);
  ctx.drawImage(drawable, 0, 0, working.width, working.height);
  const pixels = ctx.getImageData(0, 0, working.width, working.height);
  const preview = surface(fitSize(source.width, source.height, 620));
  preview.drawImage(ctx.canvas, 0, 0, preview.canvas.width, preview.canvas.height);
  if (!corners) {
    const inset = n => Math.min(Math.round((n - 1) * 0.14), Math.floor((n - 2) / 2));
    const x = inset(source.width), y = inset(source.height);
    const r = source.width - 1 - x, b = source.height - 1 - y;
    corners = [[x,y],[r,y],[r,b],[x,b]];
  }
  return { original, source, preview: preview.canvas, pixels, corners };
}

export async function loadFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return prepare(file, img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function loadSampleDocument() {
  const corners = orderCorners([[95,55],[375,35],[425,315],[50,295]]);
  const size = destination(corners);
  const page = surface(size);
  page.fillStyle = "white";
  page.fillRect(0, 0, size.width, size.height);
  page.fillStyle = "#6445cc";
  page.font = "bold 12px Arial";
  page.fillText("MATH 018", 30, 36);
  page.fillText("LECTURE NOTES", 243, 36);
  page.fillRect(30, 48, 317, 2);
  page.fillStyle = "#1b1938";
  page.font = "bold 28px Arial";
  page.fillText("Linear Algebra", 30, 87);
  page.font = "17px Arial";
  page.fillText("Matrices and determinants", 30, 113);
  page.fillStyle = "#f2f0fc";
  page.fillRect(30, 132, 317, 94);
  page.fillStyle = "#17152d";
  page.font = "bold 18px monospace";
  page.fillText("A =", 46, 185);
  ["1  2  3", "0  1  4", "0  0  1"].forEach((row, k) => page.fillText(row, 99, 162 + 23 * k));
  page.strokeStyle = "#6545df";
  page.lineWidth = 2;
  page.stroke(new Path2D("M96 147H89V212H96 M178 147H185V212H178"));
  page.fillText("det(A) = 1", 212, 185);
  page.font = "16px Arial";
  page.fillText("The matrix is invertible.", 30, 255);

  // Project the entire flat page, including its text, through one mapping.
  const photo = surface({ width: 480, height: 360 });
  const { inverse } = getHomography(rectangle(size), corners);
  const flat = page.getImageData(0, 0, size.width, size.height);
  const { data } = warp(flat, size, photo.canvas, inverse, [230,231,241,255]);
  photo.putImageData(new ImageData(data, 480, 360), 0, 0);
  return prepare(photo.canvas, photo.canvas, corners);
}
