import test from "node:test";
import assert from "node:assert/strict";
import { analyzeQuality, qualityPolicy } from "../Perspecta/js/quality-analyzer.js";
import { createState, replaceImage, setCorners } from "../Perspecta/js/state.js";
import { strokes, variants } from "./quality-fixtures.js";

test("matched degradations move the intended measurements and lower the estimate", () => {
  const source = strokes(), before = source.data.slice(), reports = {};
  for (const [name,page,context] of variants(source)) {
    const r = reports[name] = analyzeQuality(page,context);
    assert.ok(Number.isFinite(r.score), name);
    if (name !== "original") assert.ok(r.score < reports.original.score, name);
    if (name === "enlarged") {
      const unknown = analyzeQuality(page);
      assert.equal(unknown.enlargement, 3);
      assert.ok(unknown.resolution <= reports.reduced.resolution);
    }
  }
  assert.deepEqual(source.data,before);
  const {original, gaussian, motion, noise, dim, bright, faint, shadow, reduced, enlarged} = reports;
  assert.ok(gaussian.sharpness < original.sharpness && motion.sharpness < original.sharpness);
  assert.ok(noise.noise > original.noise && noise.ratings.noise < original.ratings.noise);
  assert.ok(dim.brightness < original.brightness && dim.ratings.brightness < original.ratings.brightness);
  assert.ok(bright.brightness > original.brightness && bright.ratings.brightness < original.ratings.brightness);
  assert.ok(faint.contrast < original.contrast);
  assert.ok(shadow.lighting > original.lighting);
  assert.ok(enlarged.resolution <= reduced.resolution && reduced.resolution < original.resolution);
});

test("normalization, weights and weakest factor match the documented policy", () => {
  const page = strokes(), r = analyzeQuality(page);
  const {weights} = qualityPolicy;
  assert.deepEqual(r.ratings, {sharpness:1,contrast:1,resolution:600/780,noise:1,lighting:1,brightness:1});
  assert.equal(Object.values(weights).reduce((a,b) => a+b),100);
  const mean = (84 + 16*600/780)/100;
  assert.equal(r.score, Math.round(100*mean*(1-.35*(1-600/780))));
  const custom = analyzeQuality(page,{},{
    ...qualityPolicy, weights: {...weights,resolution:32}, weakestPenalty:0
  });
  assert.equal(custom.score, Math.round(100*(84+32*600/780)/116));
});

test("low-density impulses, random gray noise, broad stripes, borders and ramps are unrated", () => {
  const width = 600, height = 480, data = new Uint8ClampedArray(width*height*4);
  let seed = 18;
  for (const mode of [.05,.10,.25,"random","bands","border","ramp"]) {
    for (let i=0; i<width*height; i++) {
      const x = i%width;
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      const u = seed/2**32;
      const v = mode === "ramp" ? x*255/599 : mode === "border" ? (x<60 ? 0 : 255) :
        mode === "bands" ? (x%16<8 ? 70 : 240) : mode === "random" ? 160+40*u : (u<mode ? 0 : 255);
      data.set([v,v,v,255],4*i);
    }
    const report = analyzeQuality({width,height,data});
    assert.equal(report.score,null,String(mode));
    assert.equal(report.ratings,undefined);
    if (typeof mode === "number") assert.equal(report.reason,"noise");
  }
});

test("poor sampling does not invalidate a successful warp and invalid corners clear the report", async () => {
  const state = createState();
  const pixels = strokes();
  const corners = [[0,0],[300,0],[590,16],[290,16]];
  await replaceImage(state, () => ({source:pixels,pixels,corners}));
  assert.equal(state.result.pixels.width,301);
  assert.equal(state.result.pixels.height,291);
  assert.equal(state.result.quality.reason,"stretched");
  assert.equal(state.result.quality.score,null);
  assert.equal(state.selectionError,"");
  await setCorners(state,[[0,0],[14,0],[14,15],[0,15]]);
  assert.equal(state.result.quality.reason,"small");
  await setCorners(state,[[0,0],[0,0],[14,15],[0,15]]);
  assert.equal(state.result,null);
  assert.match(state.selectionError,/overlap/);
  assert.equal(analyzeQuality(pixels,{corners:state.corners}).geometry.status,"invalid");
});

test("available detail follows working samples even with a larger source and output", () => {
  const page = strokes();
  const r = analyzeQuality(page,{source:{width:1440,height:1920},working:{width:360,height:480}});
  assert.equal(r.geometry.span,360);
  assert.equal(r.resolution,360);
  assert.deepEqual(r.geometry.output,[720,960]);
});
