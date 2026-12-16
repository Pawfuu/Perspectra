# Perspectra

See beyond the page. • MATH 018 Linear Algebra, Long Examination 2

Perspectra corrects a photographed page using four manually positioned pins. Inspect the linear system, compare the result with the photo, save the corrected PNG or extract editable English text. Processing stays in the browser.

## Run

Open the repository root in a static web host such as VS Code Live Server. Visit `/Perspecta/` on that host. For example, with Live Server on port 5500, open [Document Studio](http://127.0.0.1:5500/Perspecta/). Native JavaScript modules require HTTP or HTTPS in typical browsers. Double-clicking the HTML file can block imports. Use localhost or HTTPS for clipboard access.

1. Start with the generated sample or choose **Upload photo**. The remove button clears the page. On phones the menu also offers **Load sample**.
2. Drag the four corners around the page in clockwise order starting at top left. **Coordinates** accepts source pixel positions and the Up and Down arrows move one pixel. **Reset** restores the initial selection. Changing the crop clears old results and asks before discarding edited text.
3. Correction runs after load and pin release. Choose **Rectify document** to repeat it and enter the phone results view. A folded, collapsed or otherwise invalid crop disables export until repaired. Use **Compare** to switch between the clean original and correction. **Download PNG** always saves the corrected page.
4. Toggle the inverse grid and open the inspector to compare H with its inverse. **Math Explorer** shows the full-precision computation and actual elimination steps. Its large log scrolls independently.
5. Choose **Extract text**. Review the English OCR result, edit the text, then choose **Copy text** or **Export TXT**. Confirm matrices, formulas, small print and unusual symbols against the image. Text recognition can misread these or lose their layout. Documents and edits are in memory only. Export before leaving or refreshing.

The Studio uses three columns from 1280 CSS pixels, two image cards above the editor from 861 to 1279, and one task at a time through 860. The phone results tabs support Left, Right, Home and End. Only the pin canvas restricts single-finger panning. Pinch zoom remains available. Use a recent browser with native modules, Canvas, Pointer Events, container units, dialogs, Web Workers and WebAssembly.

## Dependencies

The included [OCR files](Perspecta/vendor/tesseract/) are the only external runtime dependency. They add about 11 MB to the project. **Extract text** loads one of two local WebAssembly variants and the English model on demand. The static host must serve JavaScript modules and the compressed language file. No CDN, API key, application server, npm installation or build step is needed. All matrix operations, geometry, grid projection and pixel mapping use the project’s own JavaScript.

| Pinned npm package | Included files and attribution |
| --- | --- |
| [Tesseract.js 6.0.1](https://www.npmjs.com/package/tesseract.js/v/6.0.1) | ESM browser bundle and worker from `dist/`. [Apache 2.0](Perspecta/vendor/tesseract/LICENSE.md), [bundle notices](Perspecta/vendor/tesseract/tesseract.min.js.LICENSE.txt) and [worker notices](Perspecta/vendor/tesseract/worker.min.js.LICENSE.txt). |
| [tesseract.js-core 6.0.0](https://www.npmjs.com/package/tesseract.js-core/v/6.0.0) | LSTM and SIMD LSTM WebAssembly bundles. [Apache 2.0](Perspecta/vendor/tesseract/LICENSE). |
| [@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0) | English `4.0.0_best_int/eng.traineddata.gz` from the MIT-licensed package. [Language data repository](https://github.com/naptha/tessdata) and [package notices](Perspecta/vendor/tesseract/NOTICE.md). |

## Verify

Run `node --test` from the repository root using a recent Node.js release. The tests use only built-in modules. The browser suite runs separately at [tests/browser.html](tests/browser.html) through the same static host. It uses generated files, synthetic pointer events and an isolated app frame. A passing run ends with DONE. The suite intercepts the clipboard and anchor click to avoid changing the system clipboard or saving files. PNG encoding and decoding run in the browser.

Run [tests/responsive.html](tests/responsive.html) on the same host to test desktop, tablet and mobile frame widths, keyboard editing, result tabs, navigation, report bars, the blank page, real OCR and UTF-8 text export. Keep the page visible until DONE. See the [Phase 3 verification record](docs/AUDIT.md#phase-3-studio-and-math-explorer) for results and limitations.

## Module boundaries

The HTML loads [one entry point](Perspecta/js/app.js). Each module owns one part of the workflow.

| Module in `Perspecta/js/` | Responsibility |
| --- | --- |
| `app.js` | Initializes once, binds events and coordinates user actions. |
| `state.js` | Owns state transitions, load ordering, drag transactions, invalidation and export guards. |
| `geometry.js` | Orders unordered points, validates labeled pins, converts display coordinates and chooses bounded rectangle sizes. |
| `math.js` | Pure matrix operations, normalized homography, elimination trace, inversion, projection checks and local basis. |
| `image-processing.js` | Decodes, prepares and caches image pixels. Generates the sample and implements inverse mapping and bilinear sampling. |
| `quality-analyzer.js` | Measures image content, estimates quality and suggests a check. |
| `ui.js` | Draws canvases and renders navigation, progress, errors, matrices and availability from state. |
| `ocr.js` | Loads local Tesseract assets, runs an English recognition job, reports progress and handles cancellation, errors and worker cleanup. |
| `export.js` | Formats the full calculation, writes to the clipboard and prepares PNG and UTF-8 TXT downloads. |

The controller creates one state object. `image.original` retains the input File or sample canvas. `image.source` holds decoded dimensions. `image.preview` and `image.pixels` carry their own sizes. The initial selection is supplied with the image. Only `state.corners` is edited. A successful `result` groups its input pins, destination, H, inverse, determinant, log, pixels and quality report. Clearing that reference invalidates the whole set.

Each load gets a request ID. Only the newest successful load can advance `imageRevision`. A failed load retains the previous document. The first change in a drag advances `rectificationRevision` and clears outputs immediately. Cancellation restores the snapshot while the revision remains advanced, so earlier pending exports stay invalid. Pointer release computes once. A stale PNG completion cannot initiate a download for a newer crop. Clipboard feedback belongs to a single attempt and result. Retries, document replacements and crop changes clear obsolete feedback.

Each recognition job checks the result, load request, crop revision and job identity before publishing progress or text. Cancellation invalidates the job immediately. A worker still initializing terminates when it becomes available. Jobs time out after two minutes. Re-extraction preserves edits until a successful replacement. A failed OCR job leaves the corrected image available. Small images can be enlarged up to three times for OCR without changing their output dimensions.

## Processing limits

The preview’s longest side is at most 620 px. Working and output buffers each have a 4096 px side limit and a 4,000,000 pixel limit. The output size follows the selected edges measured in the working buffer. For a 4032 × 3024 photo, a 2309 × 1732 working buffer yields a 1663 × 1248 default crop. The original source coordinates still define H. Perspective correction can enlarge parts of a page, and resizing cannot restore lost detail. Large uploads are decoded before reduction. Rectification and analysis run on the main thread, so very large files can still stress phone memory or pause rendering.

Geometrically unusable selections are rejected before sampling. A valid image remains exportable but receives no quality percentage if either side is below 16 px, intensity standard deviation is below 3, or more than 30% of horizontal and vertical neighbor pairs differ by at least 16 intensity levels. This last safeguard catches the tested noise and stripe patterns. It can also flag densely printed pages.

For other images the estimate uses mean, standard deviation and root-mean-square neighboring differences of weighted RGB intensity. Each is divided by an empirical reference (150, 45 and 25 respectively), capped at 1 and averaged as a percentage. The weakest measurement guides the suggestion. These thresholds are conservative heuristics and remain uncalibrated for real documents. They cannot predict OCR accuracy.

See the [mathematical explanation and worked examples](docs/MATHEMATICS.md) and [audit and progress checklist](docs/AUDIT.md).
