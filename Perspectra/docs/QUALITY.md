# Document quality audit

## Before implementation

Recorded on 16 December 2026 before replacing analyzer blob `1fb69f38`. All 38 Node tests passed, including a test that explicitly checked the three old normalization constants.

- `image-processing.js` composites on white and caps the working image at 4096 px per side and 4 million pixels. `state.correct` calls `analyzeQuality(result.pixels)` immediately after the inverse warp. The clean rectified bitmap supplies every sample. The 620 px preview, visible grid, pin markers and OCR preprocessing never enter this measurement. Any desk, margin, illustration or shadow *inside* the pins contributes fully.
- Every pixel contributes luma Y = 0.299R + 0.587G + 0.114B. The old analyzer accumulates ΣY and ΣY² for mean brightness and population standard deviation. It accumulates squared horizontal and vertical neighbor differences to obtain RMS edge detail, and counts absolute differences ≥16 to get a change fraction. There are 2wh − w − h pairs.
- A side under 16 px, standard deviation under 3, or change fraction above 30% suppresses the percentage. Otherwise brightness/150, deviation/45 and RMS/25, each capped at 1, receive equal weights of one third. The rounded mean times 100 drives the ring. The smallest uncapped ratio drives the tip. The UI shows three capped percentages and uses a warning color below 70%. It omits raw units.
- Global intensity spread conflates illumination changes with text contrast. Any sufficiently bright mean passes, even with clipped highlights. Edge energy increases with noise. Neither source resolution nor the amount of local stretching enters the score. There is no blur, noise-level or illumination measurement.
- The geometry layer already checks bounds, clockwise convexity, pair separation, minimum thickness, corner altitude and covered working area. Rejected geometry clears the committed result and score. During pin movement the previous report is invalidated, and cancellation restores it. A valid warp can still represent a poor sample. The old UI has no separate selection assessment. Its cached null result cannot distinguish invalid pins from an empty or pending Studio.

### Reproduced failures

Measured on 600 × 480 inputs before editing. A seeded 32-bit LCG (seed 18, multiplier 1664525, increment 1013904223) supplied successive independent black pixel masks on white, continuing the sequence across the three densities.

| Input | Change fraction | Old result |
| --- | ---: | ---: |
| 5% random black pixels | 9.33% | 100% |
| 10% random black pixels | 17.98% | 100% |
| 25% random black pixels | 37.44% | Unrated |
| Alternating vertical bands, 8 px wide, levels 70 and 240 | 6.18% | 100% |
| Black left tenth on white | 0.08% | 76% |
| Horizontal black-to-white ramp | 0% | 62% |
| Band pattern with pins (0,0), (300,0), (590,16), (290,16) | 12.50% | 100% |

The last selection passes the existing geometry checks. Its area is 4,800 square working pixels across a 16 px thickness. The output measures 301 × 291 because opposite edge lengths determine the target. Rating the result solely from its pixel statistics hid this stretching.

## Current analysis

See [Quality analysis](QUALITY_ANALYSIS.md) for the current formulas, thresholds, weights and recommendations. The remaining tables preserve the measurements from the original calibration run. See [freeze verification](TESTING.md) for the latest results.

## Calibration and verification

The repository had no real photographs. Five public originals from [Andrew Campbell’s OpenCV Document Scanner sample collection](https://github.com/andrewdcampbell/OpenCV-Document-Scanner/tree/master/sample_images) were downloaded to temporary storage and inspected. Only the images were used. No OpenCV code or new dependencies were introduced. The app makes no requests for these files.

The [comparison page](../tests/quality.html) runs deterministic controls automatically. To reproduce the optional calibration, select the five original files with their original names. The test uses the Studio decoder, manually chosen pins in preview coordinates scaled to source size, and the unchanged rectifier. The pins are recorded in that page. A test runner supplied the files locally for the recorded run in headless Chrome 159 on Windows.

| Photo | Rectified px | Old score | New with equal weights | Selected weights | Main observation |
| --- | --- | ---: | ---: | ---: | --- |
| desk.JPG | 1188 × 1591 | 71 | 91 | 90 | Legible print, modest background spread of 26 |
| receipt.jpg | 821 × 1200 | 80 | 77 | 76 | Strong ink, 712 effective px and lighting spread of 49 |
| chart.JPG | 1993 × 1493 | 81 | 56 | 56 | Strong side shadow, spread of 102 |
| math_cheat_sheet.JPG | 1692 × 2165 | 71 | 52 | 50 | Faint writing, separation of 55 and lighting spread of 96 |
| notepad.JPG | 1424 × 1998 | 54 | Unrated | Unrated | Mostly ruled paper, only 14.6% of tiles passed the stroke check |

Manual calibration prioritized the evenly lit printed page over the smaller receipt, and both above the shadowed chart and faint math sheet. The original three checks gave every photo the same focus recommendation. A first six-metric trial used 26/22/18/14/12/8 for sharpness, contrast, resolution, noise, lighting and brightness. The chart initially outranked the faint notes in visual usability but scored 59 against 62 because a hard cap depended on one weak metric. The final policy replaces that cap with a graded penalty and gives local separation and lighting more weight. The equal-weight column holds all other final rules constant. Weight changes alone had small effects. These are five development examples, with no independent labels or held-out validation. No statistical calibration of readability or OCR performance is implied.

### Matched controls

Each change was applied independently to the same rectified desk page. [Fixture code](../tests/quality-fixtures.js) also runs the same ten conditions on a deterministic 720 × 960 page of strokes. Higher numbers are better for scores. Raw noise and lighting spread are better when lower.

| Condition | Desk estimate | Stroke estimate | Desk measurement and interpretation |
| --- | ---: | ---: | --- |
| Original | 90 | 89 | Sharpness 1.06, σ 0.66, mean 198.67, separation 103.28, spread 26, effective span 1009 px |
| Gaussian blur, σ 2 px, radius 6 | 48 | 59 | Sharpness fell to 0.50 |
| Horizontal motion, 15 px box | Unrated | 41 | Sharpness fell to 0.40. Only 1.4% of tiles retained sufficient two-axis changes |
| Seeded Gaussian noise, σ 14 | 64 | 62 | Estimated σ rose to 14.92 |
| 35% brightness | 52 | 53 | Mean fell to 69.54 |
| Add 145 and clip | 45 | 71 | Mean reached 254.30 with 97.4% near white. Separation fell to 14 |
| 24% contrast about level 170 | 54 | 59 | Local separation fell to 25 |
| Left-to-right shading, 28% to 100% | 48 | 50 | Lighting spread rose to 139 |
| 3 × 3 area reduction | 62 | 61 | Effective span fell to 396 px |
| Bilinear enlargement back to original dimensions | 55 | 56 | Effective span stayed below the reduced input at 389 px |

Every degradation lowered the estimate or removed it. Some individual metrics moved counterintuitively. Clipping sharpened surviving edge transitions, and downsampling increased the edge ratio on the artificial stroke page. A sharpness ratio alone cannot establish usability. The enlargement check also detected the exact 3× grid on the stroke fixture with source metadata removed. Interpolated noise, geometric artwork, natural textures, sparse receipts, large margins and non-document objects inside the crop remain confounders.

### Regression record

- Before editing, all 38 Node tests passed. The old test requiring the retired three contributions and a positive score for a modular color ramp was revised to check an unrated ramp, real two-axis strokes and a same-size blank. Five new tests bring the passing total to 43 with Node 24.18.0. The original seven failure probes now all withhold a score, including the stretched selection with source context. A valid stretched warp remains exportable.
- The [Studio suite](../tests/browser.html), [responsive suite](../tests/responsive.html) and [OCR suite](../tests/ocr.html) reached DONE. Verification covered invalidation and restoration, the quality report at nine widths from 320 to 1920 CSS px, clean PNG output, blank-page diagnostics, real worker recognition, replacement, cancellation, retry, editing and TXT/DOCX exports. The eight OCR comparisons matched the [previous OCR measurements](OCR.md).
- The first responsive run exposed a selector targeting a label instead of its bar. A full-frame sampling test also exposed fractional edge overcounting. Both were corrected and retested. The initial analyzer work left the homography, geometry, image-processing and OCR modules unchanged. The subsequent six-page update moved the report to its own page and updated [OCR resource handling](OCR.md#browser-workflow). Physical phones and other browser engines remain untested.
