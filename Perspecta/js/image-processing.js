import { clamp, destination, documentDestination, fitSize, orderCorners, rectangle } from "./geometry.js";
import { getHomography } from "./math.js";

const lerp = (a, b, t) => a + (b - a) * t;

// Input RGB is already composited on white. Reuse the destination buffer.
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

// Inverse mapping visits every destination center exactly once. A non-null
// background is only used for the area outside the synthetic sample page.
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

export function rectifyImage(image, corners) {
  const target = documentDestination(corners, image.source, image.pixels);
  const solution = getHomography(corners, target.corners);
  const pixels = warp(image.pixels, image.source, target, solution.inverse);
  return { ...solution, corners, target, pixels };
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
  page.fillStyle = "#1e1b4b";
  page.font = "bold 18px sans-serif";
  page.fillText("Linear Algebra — MATH 018", 42, 65);
  page.font = "15px monospace";
  page.fillStyle = "#334155";
  page.fillText("A = [ 1  2  3 ]", 42, 103);
  page.fillText("    [ 0  1  4 ]", 42, 127);
  page.fillText("    [ 0  0  1 ]", 42, 151);
  page.fillText("det(A) = 1  |  H^-1 Mapping", 42, 202);
  page.strokeStyle = "#4f46e5";
  page.lineWidth = 2;
  page.strokeRect(25, 34, size.width - 51, 190);

  // Project the entire flat page, including its text, through one mapping.
  const photo = surface({ width: 480, height: 360 });
  const { inverse } = getHomography(rectangle(size), corners);
  const flat = page.getImageData(0, 0, size.width, size.height);
  const { data } = warp(flat, size, photo.canvas, inverse, [226,232,240,255]);
  photo.putImageData(new ImageData(data, 480, 360), 0, 0);
  return prepare(photo.canvas, photo.canvas, corners);
}
