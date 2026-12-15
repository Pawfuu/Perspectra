# Perspectra

See beyond the page. • MATH 018 Linear Algebra, Long Examination 2

Perspectra corrects the perspective of a page using four manually positioned pins. Inspect the actual linear system, copy the calculation or save the rectified PNG. Processing stays in the browser.

## Run

Open the repository root in a static web host such as VS Code Live Server. Visit `/RectifyLA/` on that host. For example, with Live Server on port 5500, open [Document Studio](http://127.0.0.1:5500/RectifyLA/). Native JavaScript modules require HTTP or HTTPS in typical browsers. Double-clicking the HTML file can block imports. Use localhost or HTTPS for clipboard access.

1. Start with the generated sample or choose **Upload Photo**.
2. Place TL, TR, BR and BL around the page in that order. Keep the polygon convex. The pin keeps its offset from your finger or mouse, including at release. The arrow repeats correction.
3. Use the inverse grid to inspect the page. Open **Full Matrix Log** to review the computation. Both copy actions include full-precision values.
4. Select **Download PNG** after successful correction. An invalid or collapsed crop clears the result and disables exports. Adjust the pins or reload the sample. During repair, the error stays in place until release to keep the canvas steady.

There are no runtime packages, third-party math or graphics libraries, API keys, application server or build step. The code uses browser modules, Canvas, Image, Blob, Pointer Events and the Clipboard API. Node.js is only needed for command-line tests. No installation of npm packages is required. OCR, editable document export and study tools are outside this phase.

## Verify

Run `node --test` from the repository root using a recent Node.js release. The tests use only built-in modules. The browser suite runs separately at [tests/browser.html](tests/browser.html) through the same static host. It uses generated files, synthetic pointer events and an isolated app frame. A passing run ends with DONE. The suite intercepts the clipboard and anchor click to avoid changing the system clipboard or saving files. PNG encoding and decoding run in the browser.

**Phase 1.1, 15 December 2026** — 29 Node tests passed on Node.js 24.18.0 and 32 browser checks passed in Brave on Windows. A separate native mouse drag verified recovery from a folded crop. Physical touch capture, OS clipboard permissions, actual download saving, other browser engines and screen readers remain untested.

## Module boundaries

The HTML loads [one entry point](RectifyLA/js/app.js). Each module owns one part of the workflow.

| Module in `RectifyLA/js/` | Responsibility |
| --- | --- |
| `app.js` | Initializes once, binds events and coordinates user actions. |
| `state.js` | Owns state transitions, load ordering, drag transactions, invalidation and export guards. |
| `geometry.js` | Orders unordered points, validates labeled pins, converts display coordinates and chooses bounded rectangle sizes. |
| `math.js` | Pure matrix operations, normalized homography, elimination trace, inversion, projection checks and local basis. |
| `image-processing.js` | Decodes, prepares and caches image pixels. Generates the sample and implements inverse mapping and bilinear sampling. |
| `quality-analyzer.js` | Measures image content, estimates quality and suggests a check. |
| `ui.js` | Draws canvases and renders navigation, progress, errors, matrices and availability from state. |
| `export.js` | Formats the full calculation, writes to the clipboard and prepares a PNG blob. |

The controller creates one state object. `image.original` retains the input File or sample canvas. `image.source` holds decoded dimensions. `image.preview` and `image.pixels` carry their own sizes. The initial selection is supplied with the image. Only `state.corners` is edited. A successful `result` groups its input pins, destination, H, inverse, determinant, log, pixels and quality report. Clearing that reference invalidates the whole set.

Each load gets a request ID. Only the newest successful load can advance `imageRevision`. A failed load retains the previous document. The first change in a drag advances `rectificationRevision` and clears outputs immediately. Cancellation restores the snapshot while the revision remains advanced, so earlier pending exports stay invalid. Pointer release computes once. A stale PNG completion cannot initiate a download for a newer crop. Clipboard feedback belongs to a single attempt and result. Retries, document replacements and crop changes clear obsolete feedback.

The reserved text, manual-edit flag and OCR progress are reset together when a document or crop changes. If the flag is set, a confirmation is required before discarding text. A declined change preserves the previous state. This guard is tested using seeded state. No OCR engine or editor is loaded.

## Processing limits

The preview’s longest side is at most 620 px. Working and output buffers each have a 4096 px side limit and a 4,000,000 pixel limit. The output size follows the selected edges measured in the working buffer. For a 4032 × 3024 photo, a 2309 × 1732 working buffer yields a 1663 × 1248 default crop. The original source coordinates still define H. Perspective correction can enlarge parts of a page, and resizing cannot restore lost detail. Large uploads are decoded before reduction. Rectification and analysis run on the main thread, so very large files can still stress phone memory or pause rendering.

Geometrically unusable selections are rejected before sampling. A valid image remains exportable but receives no quality percentage if either side is below 16 px, intensity standard deviation is below 3, or more than 30% of horizontal and vertical neighbor pairs differ by at least 16 intensity levels. This last safeguard catches the tested noise and stripe patterns. It can also flag densely printed pages.

For other images the estimate uses mean, standard deviation and root-mean-square neighboring differences of weighted RGB intensity. Each is divided by an empirical reference (150, 45 and 25 respectively), capped at 1 and averaged as a percentage. The weakest measurement guides the suggestion. These thresholds are conservative heuristics and remain uncalibrated for real documents. They cannot predict OCR accuracy.

See the [mathematical explanation and worked examples](docs/MATHEMATICS.md) and [audit and progress checklist](docs/AUDIT.md).
