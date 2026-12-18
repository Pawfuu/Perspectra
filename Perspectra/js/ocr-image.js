import { destination, fitSize } from "./geometry.js";
import { rectifyImage } from "./image-processing.js";

/**
 * Re-read a cropped region only when the Studio's working-size cap cost useful
 * samples. Reuse the same corner mapping and pixel budget on this private copy.
 * A decode failure still leaves the committed, overlay-free output available.
 */
export async function recognitionPage(canvas, image, result, signal) {
  if (!(image?.original instanceof Blob) || image.pixels.width === image.source.width) return canvas;
  const target = destination(result.corners);
  if (target.width < canvas.width * 1.15) return canvas;
  const xs = result.corners.map(p => p[0]), ys = result.corners.map(p => p[1]);
  const x = Math.floor(Math.min(...xs)), y = Math.floor(Math.min(...ys));
  const source = { width: Math.ceil(Math.max(...xs)) - x + 1, height: Math.ceil(Math.max(...ys)) - y + 1 };
  const size = fitSize(source.width, source.height);
  if (size.width / source.width < 1.15 * image.pixels.width / image.source.width) return canvas;
  const url = URL.createObjectURL(image.original);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    signal.throwIfAborted();
    const copy = document.createElement("canvas");
    copy.width = size.width;
    copy.height = size.height;
    const ctx = copy.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, copy.width, copy.height);
    ctx.drawImage(photo, x, y, source.width, source.height, 0, 0, copy.width, copy.height);
    const pixels = ctx.getImageData(0, 0, copy.width, copy.height);
    const corners = result.corners.map(([u,v]) => [u - x, v - y]);
    const page = rectifyImage({ source, pixels }, corners).pixels;
    copy.width = page.width;
    copy.height = page.height;
    ctx.putImageData(new ImageData(page.data, page.width, page.height), 0, 0);
    return copy;
  } catch {
    signal.throwIfAborted();
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Estimate paper brightness in each tile, ignoring most foreground strokes. */
export function unevenPaper(data, width, height) {
  const levels = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const tile = [];
      for (let j = 0; j < 8; j++) {
        const y = Math.floor((row * 8 + j) * height / 64);
        for (let k = 0; k < 8; k++) {
          const x = Math.floor((col * 8 + k) * width / 64);
          tile.push(data[4 * (y * width + x) + 1]);
        }
      }
      levels.push(tile.sort((a,b) => a - b)[48]);
    }
  }
  levels.sort((a,b) => a - b);
  return levels[56] - levels[7] > 65;
}

/**
 * Divide luminance by a local paper estimate. A summed-area table keeps the
 * work linear in pixel count. Retain antialiasing and faint strokes in gray.
 */
export function normalizeLighting(canvas) {
  const { width, height } = canvas;
  const image = canvas.getContext("2d").getImageData(0, 0, width, height);
  const d = image.data;
  if (!unevenPaper(d, width, height)) return canvas;
  const stride = width + 1;
  const sum = new Uint32Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      const gray = Math.round(.299 * d[i] + .587 * d[i+1] + .114 * d[i+2]);
      d[i] = gray;
      row += gray;
      sum[(y+1)*stride+x+1] = sum[y*stride+x+1] + row;
    }
  }
  const radius = Math.max(12, Math.round(Math.min(width, height) * .055));
  for (let y = 0; y < height; y++) {
    const t = Math.max(0, y-radius), b = Math.min(height, y+radius+1);
    for (let x = 0; x < width; x++) {
      const l = Math.max(0, x-radius), r = Math.min(width, x+radius+1);
      const total = sum[b*stride+r] - sum[t*stride+r] - sum[b*stride+l] + sum[t*stride+l];
      const mean = total / ((r-l)*(b-t));
      const i = 4 * (y*width+x);
      d[i] = d[i+1] = d[i+2] = 255 * d[i] / Math.max(20, mean);
    }
  }
  const copy = document.createElement("canvas");
  copy.width = width;
  copy.height = height;
  copy.getContext("2d").putImageData(image, 0, 0);
  return copy;
}

/** Give small glyphs more segmentation samples, never exceeding the Studio cap. */
export function enlargePrint(canvas) {
  const size = fitSize(2 * canvas.width, 2 * canvas.height);
  if (size.width < canvas.width * 1.25) return canvas;
  const copy = document.createElement("canvas");
  copy.width = size.width;
  copy.height = size.height;
  copy.getContext("2d").drawImage(canvas, 0, 0, size.width, size.height);
  return copy;
}
