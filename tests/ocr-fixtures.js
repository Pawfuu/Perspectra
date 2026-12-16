import { loadSampleDocument, rectifyImage } from "../Perspecta/js/image-processing.js";
import { rectangle } from "../Perspecta/js/geometry.js";

const notes = `Field notes
Record the date and the place of each visit.
Keep a clear list of changes in the garden.

Water the plants before the afternoon heat.
Check the soil again after sunset.`;
const receipt = `CAMPUS STORE
Item\tQty\tPrice
Blue pen\t2\t3.00
Paper pad\t1\t4.50
Tea bags\t3\t6.00
Total\t\t13.50`;
const math = `MATH 018\tLECTURE NOTES

Linear Algebra
Matrices and determinants

1  2  3
A =\t0  1  4\tdet(A) = 1
0  0  1

The matrix is invertible.`;
const sparse = "Room 14\n\nExit B\n\nDesk 32";
const symbols = "Quadratic equations\nx² + 2x + 1 = 0\nΔ = b² − 4ac\nx = (−b ± √Δ) / (2a)";
export const cases = [
  ["notes", notes, "notes"], ["shadow", notes, "notes"], ["low", notes, "column"],
  ["receipt", receipt, "receipt"], ["math", math, "notes"], ["sparse", sparse, "sparse"],
  ["tilt", notes, "notes"], ["symbols", symbols, "notes"]
];

function page(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#151521";
  return ctx;
}

/** Use full-frame pin positions for the generated fixtures. The bundled sample has its own pins. */
export function fixture(name) {
  let image;
  if (name === "math") image = loadSampleDocument();
  else {
    let ctx = page(920, 510);
    if (name === "receipt") {
      ctx = page(670, 480);
      ctx.font = "30px Courier New";
      receipt.split("\n").forEach((row, i) => row.split("\t").forEach((cell, k) => {
        ctx.fillText(cell, [50, 340, 500][k], 65 + i * 66);
      }));
    } else if (name === "symbols") {
      ctx.font = "42px Cambria";
      symbols.split("\n").forEach((line,i) => ctx.fillText(line, 55, 85 + i * 85));
    } else if (name === "sparse") {
      ctx.font = "32px Arial";
      ctx.fillText("Room 14", 50, 70);
      ctx.fillText("Exit B", 705, 200);
      ctx.fillText("Desk 32", 350, 455);
    } else {
      if (name === "tilt") ctx.rotate(0.045);
      notes.split("\n").forEach((line, i) => {
        ctx.font = i ? "34px Arial" : "bold 43px Arial";
        ctx.fillText(line, 55, 80 + i * 65);
      });
      if (name === "shadow") {
        const shade = ctx.createLinearGradient(0, 0, 920, 250);
        shade.addColorStop(0, "rgba(0,0,0,0.76)");
        shade.addColorStop(0.44, "rgba(0,0,0,0.62)");
        shade.addColorStop(0.73, "rgba(0,0,0,0)");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, 920, 510);
      }
      if (name === "low") {
        const small = page(338, 187);
        small.imageSmoothingQuality = "high";
        small.drawImage(ctx.canvas, 0, 0, 338, 187);
        ctx = small;
      }
    }
    const source = ctx.canvas;
    image = { source, corners: rectangle(source), pixels: ctx.getImageData(0, 0, source.width, source.height) };
  }
  const { pixels } = rectifyImage(image, image.corners);
  const output = page(pixels.width, pixels.height);
  output.putImageData(new ImageData(pixels.data, pixels.width, pixels.height), 0, 0);
  return output.canvas;
}

/** Levenshtein edits over Unicode code points. */
export function distance(reference, actual) {
  const a = [...reference], b = [...actual];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (const c of a) {
    const row = [prev[0] + 1];
    b.forEach((d, j) => row.push(Math.min(prev[j + 1] + 1, row[j] + 1, prev[j] + (c !== d))));
    prev = row;
  }
  return prev[b.length];
}
export const flat = s => s.trim().replace(/\s+/g, " ");
