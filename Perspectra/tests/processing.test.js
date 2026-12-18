import test from "node:test";
import assert from "node:assert/strict";
import { documentDestination, fitSize, rectangle, validateQuad } from "../js/geometry.js";
import { rectifyImage, warp } from "../js/image-processing.js";
import { analyzeQuality } from "../js/quality-analyzer.js";
import { strokes } from "./quality-fixtures.js";
import { mathSummary, downloadPNG } from "../js/export.js";
import { transformPoint } from "../js/math.js";
import { extractText } from "../js/ocr.js";
import {
  cancelOCR, clearImage, correct, createState, currentResultGuard, finishDrag, movePin,
  replaceImage, setCorners, startDrag
} from "../js/state.js";

const I = [[1,0,0],[0,1,0],[0,0,1]];
function fixture(width = 100, height = 80) {
  const source = {width, height};
  const data = new Uint8ClampedArray(width * height * 4);
  for (let k = 0; k < data.length; k += 4) data.set([k % 253, k % 181, k % 137, 255], k);
  return { source, pixels:{...source, data}, corners:rectangle(source) };
}

test("full-frame identity includes all 8,000 opaque pixels and exact RGB borders", () => {
  const image = fixture();
  const result = rectifyImage(image, image.corners);
  assert.deepEqual(result.pixels, image.pixels);
});

test("exported matrix preserves subpixel pins, coefficients and inverse mapping", () => {
  const image = fixture();
  const corners = [[6.25,9.75],[85,1],[98.5,78],[1,73]];
  const result = rectifyImage(image, corners);
  const text = mathSummary(result);
  assert.match(text, /6\.25, 9\.75/);
  assert.match(text, /Upper triangular system/);
  const lines = text.split("H = Td⁻¹ Hn Ts\n")[1].split("\n").slice(0, 3);
  const H = lines.map(row => row.slice(1, -1).trim().split(/\s+/).map(Number));
  assert.deepEqual(H, result.H);
  corners.forEach((p, i) => {
    const [x, y] = transformPoint(H, ...p);
    const [u, v] = result.target.corners[i];
    assert.ok(Math.hypot(x - u, y - v) < 1e-9);
  });
});

test("PNG encoding completion after an edit cannot start a stale download", async () => {
  const s = createState();
  await replaceImage(s, () => fixture());
  let finish;
  const pending = downloadPNG({toBlob(callback) { finish = callback; }}, currentResultGuard(s));
  startDrag(s, 1, 0);
  movePin(s, 1, [5,5]);
  finish(new Blob(["unused"]));
  await pending;
  assert.equal(s.result, null);
});

test("perspective warp maps an interior landmark to an independently known pixel", () => {
  // The longer horizontal edge has length sqrt(200), giving a span of 14.
  // (u,v) = (28 - 280/x, 20(y-10)/x), so (7,6) samples (40/3,14).
  const image = fixture(31,31);
  for (let y = 0; y < 31; y++) for (let x = 0; x < 31; x++) {
    image.pixels.data.set([x * 3,y * 3,100,255], (31*y+x)*4);
  }
  const { pixels } = rectifyImage(image, [[10,10],[20,10],[20,30],[10,20]]);
  assert.deepEqual([pixels.width, pixels.height], [15,21]);
  const k = (6 * pixels.width + 7) * 4;
  assert.deepEqual([...pixels.data.slice(k, k+4)], [40,42,100,255]);
});

test("bilinear midpoint, last center, controlled downscaling and out-of-domain rejection", () => {
  const pixels = { width:2, height:2, data:[0,0,0,255,80,10,10,255,160,20,20,255,240,30,30,255] };
  const size = {width:3,height:3};
  const scaled = warp(pixels, pixels, size, [[0.5,0,0],[0,0.5,0],[0,0,1]]);
  assert.deepEqual([...scaled.data.slice(16,20)], [120,15,15,255]);
  assert.deepEqual([...scaled.data.slice(-4)], [240,30,30,255]);
  assert.deepEqual(warp(pixels, size, size, I), scaled);
  assert.throws(() => warp(pixels, pixels, size, I), /outside/);
  assert.throws(() => warp(pixels, pixels, pixels, [[1,0,0],[0,1,0],[1,0,-1]]), /outside/);
});

test("image budgets keep the processing source larger than the preview", () => {
  const {width, height} = fitSize(4032,3024);
  assert.ok(width * height <= 4_000_000 && width > 2000);
  assert.equal(fitSize(4032,3024,620).width, 620);
  assert.throws(() => fitSize(1,50));
});

test("destination dimensions follow covered working samples, including full-frame borders", () => {
  const source = {width:4032, height:3024};
  const working = fitSize(source.width, source.height);
  const crop = [[564,423],[3467,423],[3467,2600],[564,2600]];
  const target = documentDestination(crop, source, working);
  assert.deepEqual([target.width,target.height], [1663,1248]);
  assert.deepEqual(documentDestination(rectangle(source), source, working).corners, rectangle(working));
  const small = [[20,20],[31,20],[31,31],[20,31]];
  assert.doesNotThrow(() => documentDestination(small, source, source));
  assert.throws(() => documentDestination(small, source, working), /too little/i);
});

test("every pair including both diagonals must be separated in image space", () => {
  const bounds = {width:100,height:100};
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const points = [[10,10],[80,10],[80,80],[10,80]];
    points[j] = [points[i][0] + 0.5, points[i][1]];
    assert.throws(() => validateQuad(points, bounds), /overlapping/);
  }
});

test("reject subpixel diagonals, thin selections and poor coverage before producing a report", async () => {
  const image = fixture(480,360);
  const cases = [
    [[[0,0],[239,0],[478,0.1],[239,0.1]], /overlapping/],
    [[[0,0],[100,0],[180,3],[80,3]], /too thin/],
    [[[0,0],[200,0],[400,0.005],[0,300]], /too close to the line/],
    [[[0,0],[200,0],[400,5],[200,5]], /too little/i],
    [[[10,10],[15,10],[15,15],[10,15]], /too little/i]
  ];
  const state = createState();
  await replaceImage(state, () => image);
  assert.ok(state.result.quality);
  for (const [corners, reason] of cases) {
    await replaceImage(state, () => ({...image, corners}));
    assert.match(state.error, reason);
    assert.equal(state.result, null);
    assert.equal(currentResultGuard(state)(), false);
  }
});

test("tiny images, periodic stripes and seeded binary noise do not receive quality scores", () => {
  let seed = 18;
  for (const side of [5, 120, 600]) {
    const {pixels} = fixture(side, side);
    for (let i = 0; i < side * side; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const ink = side === 120 ? i % 3 === 0 : seed < 2 ** 30;
      const value = ink ? 0 : 255;
      pixels.data.set([value, value, value, 255], i * 4);
    }
    const report = analyzeQuality(pixels);
    assert.equal(report.score, null);
    assert.match(report.tip, side === 5 ? /few pixels/ : /noise/);
  }
});

test("same-size blank and contrasted images receive different reports", () => {
  // The old fixture is a modular color ramp with almost entirely one-way
  // variation. Use actual two-axis stroke structure for the rated case.
  assert.equal(analyzeQuality(fixture().pixels).score, null);
  const pixels = strokes();
  const busy = analyzeQuality(pixels);
  pixels.data.fill(255);
  const blank = analyzeQuality(pixels);
  assert.equal(blank.score, null);
  assert.ok(busy.score > 0 && busy.sharpness > 0 && busy.contrast > blank.contrast);
  assert.equal(blank.sharpness, null);
  assert.equal(blank.ratings, undefined);
});

test("late successes and late failures cannot overwrite a newer image", async () => {
  const s = createState();
  let resolve, reject;
  const first = replaceImage(s, () => new Promise(r => { resolve = r; }));
  const second = replaceImage(s, () => new Promise((_, r) => { reject = r; }));
  const latest = fixture(50);
  await replaceImage(s, () => latest);
  resolve(fixture(70));
  reject(new Error("stale"));
  await Promise.all([first, second]);
  assert.equal(s.image, latest);
  assert.equal(s.imageRevision, 1);
  assert.equal(s.error, "");
  assert.equal(s.processing, null);
});

test("invalid edits remove all stale results, owner alone moves, cancellation restores", async () => {
  const s = createState();
  await replaceImage(s, () => fixture());
  const saved = s.result, guard = currentResultGuard(s);
  assert.ok(saved.quality && guard());
  s.extractedText = "edited";
  s.textEdited = true;
  s.ocrProgress = 0.5;
  assert.ok(startDrag(s, 3, 0));
  assert.equal(startDrag(s, 4, 1), false);
  movePin(s, 4, [1,1]);
  assert.equal(s.result, saved);
  movePin(s, 3, [1,1], () => true);
  assert.equal(s.result, null);
  assert.equal(s.ocrProgress, null);
  assert.equal(s.extractedText, "");
  finishDrag(s, 3, true);
  assert.equal(s.result, saved);
  assert.equal(s.extractedText, "edited");
  assert.equal(guard(), false);
  startDrag(s, 3, 0);
  movePin(s, 3, s.corners[1], () => true);
  finishDrag(s, 3);
  assert.equal(s.result, null);
  assert.match(s.error, /overlapping/);
  startDrag(s, 3, 0);
  movePin(s, 3, [0,0]);
  finishDrag(s, 3);
  assert.ok(s.result && !s.error);
});

test("declined discards and failed loads preserve edits, accepted replacement clears them", async () => {
  const s = createState();
  const image = fixture();
  await replaceImage(s, () => image);
  s.extractedText = "notes";
  s.textEdited = true;
  let warnings = 0;
  const decline = () => { warnings++; return false; };
  await replaceImage(s, () => fixture(), decline);
  startDrag(s, 1, 0);
  movePin(s, 1, [5,5], decline);
  assert.equal(warnings, 2);
  assert.equal(s.drag, null);
  await replaceImage(s, () => { throw Error("bad file"); });
  assert.match(s.error, /bad file/);
  assert.equal(s.image, image);
  assert.equal(s.extractedText, "notes");
  await replaceImage(s, () => fixture(), () => true);
  assert.equal(s.extractedText, "");
  assert.equal(s.textEdited, false);
  assert.equal(s.imageRevision, 2);
});

test("a queued correction cannot replace a newer image or revive a cleared page", async () => {
  const s = createState();
  await replaceImage(s, () => fixture());
  let release;
  const gate = () => new Promise(resolve => { release = resolve; });
  const pending = correct(s, gate);
  assert.equal(s.processing, "rectifying");
  await replaceImage(s, () => fixture(112));
  const saved = s.result;
  release();
  await pending;
  assert.equal(s.result, saved);
  const next = correct(s, gate);
  clearImage(s);
  release();
  await next;
  assert.equal(s.result, null);
  assert.equal(s.processing, null);
  assert.equal(s.image, null);
});

test("a failed upload during pending pin correction cannot strand the previous crop", async () => {
  const s = createState();
  await replaceImage(s, () => fixture());
  let release;
  const corners = [[4,4],[99,0],[99,79],[0,79]];
  const pending = setCorners(s, corners, () => true, () => new Promise(resolve => { release = resolve; }));
  await replaceImage(s, async () => { throw Error("corrupt"); });
  release();
  await pending;
  assert.match(s.error, /corrupt/);
  assert.deepEqual(s.result?.corners, corners);
  assert.ok(currentResultGuard(s)());
});

test("a failed replacement keeps the invalid selection diagnosis and blocks exports", async () => {
  const s = createState();
  await replaceImage(s, () => fixture());
  await setCorners(s, [[0,0],[0,0],[99,79],[0,79]]);
  await replaceImage(s, async () => { throw Error("unsupported"); });
  assert.match(s.error, /unsupported/);
  assert.match(s.selectionError, /overlapping/);
  assert.equal(currentResultGuard(s)(), false);
});

test("aborted OCR progress, errors and completions belong only to the original crop", async () => {
  const s = createState();
  await replaceImage(s, () => fixture());
  const jobs = [];
  const run = (_, signal, progress) => new Promise((resolve, reject) => {
    jobs.push({ signal, progress, resolve, reject });
  });
  const start = () => extractText(s, null, () => {}, () => true, run);
  const first = start();
  await start();
  assert.equal(jobs.length, 1, "a duplicate extraction cannot launch a second worker");
  jobs[0].progress(0.4);
  assert.equal(s.ocrProgress.fraction, 0.4);
  cancelOCR(s);
  assert.ok(jobs[0].signal.aborted);
  const second = start();
  jobs[0].progress(1);
  jobs[0].reject(new Error("old failure"));
  await first;
  assert.equal(s.ocrError, "");
  assert.equal(s.ocrProgress.fraction, null);
  await setCorners(s, [[4,4],[99,0],[99,79],[0,79]]);
  assert.ok(jobs[1].signal.aborted);
  jobs[1].resolve("late recognition");
  await second;
  assert.equal(s.extractedText, "");
  assert.equal(s.ocrDone, false);
  const third = start();
  await replaceImage(s, () => fixture(127));
  jobs[2].resolve("wrong image");
  await third;
  assert.equal(s.extractedText, "");
  assert.ok(jobs[2].signal.aborted);
  assert.ok(currentResultGuard(s)());
});

test("empty OCR or failed retries leave image export and existing manual changes intact", async () => {
  const s = createState();
  await replaceImage(s, () => fixture());
  const attempt = (allow, run) => extractText(s, null, () => {}, () => allow, run);
  await attempt(true, async () => "  ");
  assert.match(s.ocrError, /No text/);
  assert.ok(currentResultGuard(s)());
  await attempt(true, async () => "recognized");
  assert.equal(s.ocrError, "");
  assert.ok(s.ocrDone);
  s.extractedText = "manual edits";
  s.textEdited = true;
  await attempt(false, async () => "overwrite");
  assert.equal(s.extractedText, "manual edits");
  await attempt(true, async () => { throw Error("worker failed"); });
  assert.match(s.ocrError, /worker failed/);
  assert.equal(s.extractedText, "manual edits");
  assert.equal(s.textEdited, true);
  const saved = s.result;
  clearImage(s, () => false);
  await setCorners(s, [[4,4],[99,0],[99,79],[0,79]], () => false);
  assert.equal(s.result, saved);
  assert.equal(s.extractedText, "manual edits");
});
