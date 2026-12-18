# Document quality analysis

## Reading the report

Open **Document quality → View detailed analysis** in Studio. The card shows three normalized ratings and an overall estimate. **Quality Analyzer** shows all six measurements beside the corrected page. Expand a row to inspect the method, range endpoints and weight. Recommendations are ordered from the weakest rating. A separate selection section shows source, working and output sizes. Higher ratings always mean better estimated conditions. The percentage is a heuristic index of image conditions for reading printed material. It is neither an OCR success probability nor a measure of human reading performance.

The calculation runs once per corrected result on unmodified rectified pixels. It also receives source and working dimensions and the selected pins. Results are discarded with the crop. Neither analysis nor a withheld score changes the corrected PNG or OCR input. On a four-million-pixel page the luma and smoothing arrays require about 12 MB combined, plus small histograms. Processing remains synchronous. Very large inputs can briefly block the UI.

### Measurements and normalization

The [policy and implementation](../js/quality-analyzer.js) use six name-keyed weights. To test a different policy, supply a copy of `qualityPolicy` as the third argument to `analyzeQuality(page, context, policy)`. Use nonnegative weights with a positive sum, distinct range endpoints and a weakest penalty in [0,1]. For measurement x with poor endpoint a and good endpoint b, the base rating is **clamp((x − a)/(b − a), 0, 1)**. Decreasing ranges reward lower values.

| Metric | Raw units | Poor → good | Weight | What can mislead it |
| --- | --- | --- | ---: | --- |
| Sharpness | Noise-adjusted curvature / gradient ratio | 0.32 → 0.90 | 24% | Thin strokes, halftones, ringing or strongly oriented text |
| Local contrast | Luma levels of estimated ink separation | 15 → 120 | 23% | Graphics, sparse pages or colored text |
| Effective resolution | Estimated useful short-span samples | 120 → 900 | 16% | Unknown enlargement history, differing text sizes and localized blur |
| Noise | Estimated residual standard deviation, luma levels | 22 → 3 | 12% | Compression, textured paper, interpolation and ink density |
| Lighting uniformity | Spread of local paper levels | 110 → 20 | 17% | Dark photographs, paper colors and large headings |
| Brightness | Mean luma out of 255 | 55 → 165 | 8% | Dark paper, inverted print and naturally white margins |

All intensities use rounded 8-bit Y = 0.299R + 0.587G + 0.114B. These are encoded image levels, not physical light measurements. Spatial derivatives ignore the outside row and column at each filter step. Let C(z) clamp to [0,1].

1. **Noise.** On the original luma plane, L = 4Y − left − right − above − below. Estimate σ = median(|L|)/(0.67449√20). For independent Gaussian noise the squared coefficients sum to 20 and the median absolute standard-normal sample is about 0.67449. Separately measure f, the fraction of centers more than 40 levels above all four neighbors or below all four. Cap the noise rating at 1 − C((f − 0.001)/0.015). This catches isolated dots that escape a median.
2. **Sharpness.** Smooth each axis with [1, 2, 1]/4. For each axis subtract 0.09375σ² from the mean squared first difference and floor at zero, giving Gx and Gy. Subtract 0.40625σ² from the smoothed mean squared Laplacian and floor at zero to obtain D. These constants are the squared coefficient sums of the corresponding filters after smoothing. With G = Gx + Gy above 0.01, sharpness = √(D/G) × √C(min(Gx,Gy)/(0.30 max(Gx,Gy))). This downweights strong directional imbalance, since motion can preserve sharp edges in one direction. G at or below 0.01 leaves sharpness unknown.
3. **Lighting and contrast.** Split into up to 12 × 12 tiles, each at least 8 pixels wide and tall. Estimate paper with tile P80 and ink with P04. Lighting spread is P90 − P10 across paper estimates. Contrast is max(0, P80 of the tile gaps − 2.59σ). The Gaussian P80–P04 spread is about 2.59σ. Using tile gaps reduces the effect of a smooth lighting gradient. The higher percentile of gaps helps skip empty margins. No text detector is assumed.
4. **Brightness.** Average Y over the entire crop. Fractions H and B count Y ≥ 250 and Y ≤ 5. Cap brightness at the lesser of 1 − C((B − 0.20)/0.50) and 1 − C((H − 0.45)/0.45) × (1 − C((contrast − 15)/100)). This guards against crushed shadows and near-white crops with disappearing ink. A bright sheet with clear print can pass.
5. **Selection and resolution.** Map the pins into the working bitmap with the rectifier's pixel-center conversion and boundary clamp. Let A be quadrilateral area and W and H the longer edges of the two opposing pairs. Coverage = A/(WH). Taper is the smaller of the two shorter/longer edge ratios. Available span is the minimum of both output dimensions, one plus the shortest working edge, and 1 + A/max(W,H). Severe shear reduces area even if all edges are long.
6. **Enlargement.** Sum absolute first differences by column and by row. Also accumulate absolute second differences above a two-level rounding allowance. For each statistic, test integer grid periods from 6 down to 2. If at least 98% of the energy occurs at one position modulo the period on each axis, use the largest matching period as a possible enlargement factor k. Otherwise k = 1. Limit span to the shorter output side divided by k, then multiply by C(sharpness/0.8). The result is a sampling estimate in pixels. It cannot identify all upscaling kernels or recover true camera resolution, DPI or letter height. Regular graphics can mimic an enlargement grid.

### Eligibility and scoring

The existing geometry checks still run before the warp. Invalid corners clear the result, and the report shows the selection error separately. A successful warp remains available even if any of the following rules suppresses a score.

- Coverage below 0.20 or taper below 0.18 indicates excessive stretch. A usable span below 32 samples is too small.
- Withhold for f above 2%, σ above 35, or more than 30% of sampled neighbor changes reaching 16 when σ is below 5. Also withhold when σ exceeds 3 and contrast is below 3σ.
- At least 16% of tiles must contain differences above 8 in each direction at more than 2.5% of tile pixels per direction. In the smoothed image count changes at least max(5, 1.4σ) on each axis. The smaller fraction must reach 0.06% and at least 7% of the larger fraction.
- Require local contrast of at least 10 and a defined sharpness measure. Sparse text, ruled paper or severe blur can legitimately remain unrated. Raw measurements remain visible where available.

For eligible pages let M = Σ(wᵢ rᵢ)/Σwᵢ and m = min(rᵢ). The overall estimate is **round(100 M [1 − 0.35(1 − m)])**. This keeps a single severe defect from being averaged away. The detailed report labels ratings below 45% poor, 45% to below 80% check, and 80% or above good, before rounding. The summary recommends addressing the weakest rating below 80%. Both score rings use amber below 80%. The overall estimate combines related signals, including the effect of sharpness on resolution. It is intentionally conservative.

## Recommendations

The detailed report orders every rating below 80% from weakest to strongest. The Studio summarizes the weakest one. For a fully satisfactory set, check small lettering and numbers on the enlarged page.

| Weak measurement | Suggested action |
| --- | --- |
| Sharpness | Steady the camera and refocus on the characters. |
| Local contrast | Check faint strokes against a clearer original. |
| Effective resolution | Move closer while keeping the full page in frame. |
| Noise | Increase light and reduce compression or digital zoom. |
| Lighting | Move shadows away and illuminate both edges evenly. |
| Brightness | Reduce glare for washed-out paper or use diffuse light for dark areas. |

## Calibration limits

The [quality audit](QUALITY.md#calibration-and-verification) records results for five public development photographs and ten controlled conditions. The examples guided the choice of weights. There are no independent readability labels or held-out human ratings. Treat the score as guidance for recapture. Optical focus, actual text size, compression and page content can produce similar measurements.

The [freeze tests](TESTING.md) repeated the photo checks locally. Minor raw differences can result from browser decoding and resampling. The five final scores matched the historical ordering. The equal-weight comparison on the math sheet was 53 this time, one point above the earlier 52.
