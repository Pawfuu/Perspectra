# Perspectra

See beyond the page. • MATH 018 Linear Algebra, Long Examination 2

Perspectra corrects a photographed page using four manually positioned pins. Inspect the linear system, compare the result with the photo, save the corrected PNG or extract editable English text. Processing stays in the browser.

## Run

Open the repository root in a static web host such as VS Code Live Server. Visit `/Perspecta/` on that host. For example, with Live Server on port 5500, open [Perspectra Home](http://127.0.0.1:5500/Perspecta/). Native JavaScript modules require HTTP or HTTPS in typical browsers. Double-clicking the HTML file can block imports. Use localhost or HTTPS for clipboard access.

The six pages are Home (`#home`), Document Studio (`#studio`), Math Explorer (`#math-log`), Quality Analyzer (`#quality`), OCR Editor (`#ocr`) and Help (`#help`). Use the menu or browser history to move between pages in one tab. They share the current image, crop, analysis and edited text. Reloading opens the MATH 018 sample again.

1. From Home, choose **Open Document Studio** for the generated sample or **Upload photo** for your own image. The remove button clears the page. On phones the menu also offers **Load sample**.
2. Drag the four corners around the page in clockwise order starting at top left. **Coordinates** accepts source pixel positions and the Up and Down arrows move one pixel. **Reset** restores the initial selection. Changing the crop clears old results and asks before discarding edited text.
3. Correction runs after load and pin release. Choose **Rectify document** to repeat it and enter the phone results view. A folded, collapsed or otherwise invalid crop disables export until repaired. Use **Compare** to switch between the clean original and correction. **Download PNG** always saves the corrected page.
4. Open **Math Explorer** to follow the current crop from the four corner pairs through Gaussian elimination. Use **Previous**, **Next** or the step selector to inspect intermediate matrices. **Copy all steps** and **Save report** provide the same full-precision calculation. The UTF-8 file is named `Perspectra-Computation.txt`. It includes the uploaded filename, so check that before sharing it.
5. In **OCR Editor**, choose **Printed notes**, **Single column**, **Receipt / table** or **Sparse text**, then **Extract text**. For receipts, choose the receipt layout before extracting. On phones the Text tab opens the layout selector. Changing the selector applies to the next extraction.
6. Compare the editable text with the corrected page in **OCR Editor**. Enlarge the reference to check uncertain words. Confidence describes the engine’s certainty about what it recognized. It can miss lines or misread handwriting, tables and complex layouts. Verify prices, small print, matrices and formulas even at high confidence. Correct the text and select words to apply bold, italic or underline. **Copy text** and **TXT** use plain text. **DOCX** keeps editable text and formatting. **Re-extract** asks before replacing edits. Export before leaving or refreshing because work is held in memory.

The last two Studio steps track optional text extraction and text export. A PNG or math report can be saved independently. The outlined step is current. During OCR the percentage comes from the current recognition pass. A second pass starts its own percentage. TXT or DOCX completes the text workflow, and editing again reopens the export step. Completion means the browser was asked to download the file. The app cannot confirm a disk write.

For a scan check, open **Document quality → View detailed analysis** after rectification. This opens **Quality Analyzer**. Expand each measurement to see how it contributes to the estimate. On phones, choose the **Quality** tab. Inspect sharpness, contrast, effective resolution, noise, lighting and brightness alongside the crop assessment. Higher ratings indicate better conditions. An unrated page can still be exported if its geometry is valid.

The Studio uses three columns from 1280 CSS pixels, two image cards above the editor from 861 to 1279, and one task at a time through 860. The phone results tabs support Left, Right, Home and End. Only the pin canvas restricts single-finger panning. Pinch zoom remains available. Use a recent browser with native modules, Canvas, Pointer Events, container units, dialogs, Web Workers and WebAssembly.

## Dependencies

The included [OCR files](Perspecta/vendor/tesseract/) are the only external runtime dependency. They add about 11 MB to the project. **Extract text** loads one of two local WebAssembly variants and the English model on demand. The static host must serve JavaScript modules, the worker and the compressed language file. Progress follows the current recognition pass. If loading fails, check the local files and connection, then use **Retry OCR** or **Re-extract**. The corrected PNG and any previous edits remain available. No CDN, API key, application server, npm installation or build step is needed. All matrix operations, geometry, grid projection and pixel mapping use the project’s own JavaScript.

| Pinned npm package | Included files and attribution |
| --- | --- |
| [Tesseract.js 6.0.1](https://www.npmjs.com/package/tesseract.js/v/6.0.1) | ESM browser bundle with a [local worker startup callback](Perspecta/vendor/tesseract/NOTICE.md) and worker from `dist/`. [Apache 2.0](Perspecta/vendor/tesseract/LICENSE.md), [bundle notices](Perspecta/vendor/tesseract/tesseract.min.js.LICENSE.txt) and [worker notices](Perspecta/vendor/tesseract/worker.min.js.LICENSE.txt). |
| [tesseract.js-core 6.0.0](https://www.npmjs.com/package/tesseract.js-core/v/6.0.0) | LSTM and SIMD LSTM WebAssembly bundles. [Apache 2.0](Perspecta/vendor/tesseract/LICENSE). |
| [@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0) | English `4.0.0_best_int/eng.traineddata.gz` from the MIT-licensed package. [Language data repository](https://github.com/naptha/tessdata) and [package notices](Perspecta/vendor/tesseract/NOTICE.md). |

TXT and the calculation report use native Blob downloads. DOCX uses the project's own ZIP and WordprocessingML writer with TextEncoder. The editable surface uses contenteditable and browser editing commands. Formatting support varies by browser. The DOCX contains paragraphs, tabs and basic inline styles. It does not reproduce page graphics, formulas as Word equations or real table cells. See [OCR limitations and measurements](docs/OCR.md).

## Verify

Run `node --test` from the repository root using a recent Node.js release. The tests use only built-in modules. The browser suite runs separately at [tests/browser.html](tests/browser.html) through the same static host. It uses generated files, synthetic pointer events and an isolated app frame. A passing run ends with DONE. The suite intercepts the clipboard and anchor click to avoid changing the system clipboard or saving files. PNG encoding and decoding run in the browser.

Run [tests/responsive.html](tests/responsive.html) on the same host to test desktop, tablet and mobile frame widths, keyboard editing, result tabs, navigation, report bars, the blank page, real OCR and UTF-8 text export. Keep the page visible until DONE. See the [Phase 3 verification record](docs/AUDIT.md#phase-3-studio-and-math-explorer) for results and limitations.

Run [tests/ocr.html](tests/ocr.html) for the paired recognition benchmark, crop, editor, worker failure and document export checks. See [OCR audit and results](docs/OCR.md) for the reference text conventions, measured character errors and remaining limitations.

Run [tests/quality.html](tests/quality.html) for controlled image changes and optional local photo calibration. The [quality audit](docs/QUALITY.md) includes formulas, thresholds, image sources and measured outcomes.

## Module boundaries

The HTML loads [one entry point](Perspecta/js/app.js). Each module owns one part of the workflow.

| Module in `Perspecta/js/` | Responsibility |
| --- | --- |
| `app.js` | Initializes once, binds events and coordinates user actions. |
| `state.js` | Owns state transitions, load ordering, drag transactions, invalidation and export guards. |
| `geometry.js` | Orders unordered points, validates labeled pins, converts display coordinates and chooses bounded rectangle sizes. |
| `math.js` | Pure matrix operations, normalized homography, elimination trace, inversion, projection checks and local basis. |
| `computation.js`, `math-view.js` | Build the full-precision report, verify the solution and render the interactive walkthrough of recorded solver operations. |
| `image-processing.js` | Decodes, prepares and caches image pixels. Generates the sample and implements inverse mapping and bilinear sampling. |
| `quality-analyzer.js`, `quality-view.js` | Measure the rectified image and its source support, apply the quality policy and render the Studio summary and detailed report. |
| `ui.js` | Draws canvases and renders navigation, progress, errors, matrices and availability from state. |
| `ocr.js` | Loads local Tesseract assets, runs an English recognition job, reports progress and handles cancellation, errors and worker cleanup. |
| `ocr-image.js`, `ocr-layout.js` | Prepare an isolated recognition page and recover lines, paragraphs, tab-separated rows and uncertainty information. |
| `editor.js`, `docx.js` | Preserve plain text and styled runs, and package editable WordprocessingML locally. |
| `export.js` | Writes to the clipboard and prepares calculation, PNG, UTF-8 TXT and DOCX downloads. |

The controller creates one state object. `image.original` retains the input File or sample canvas. `image.source` holds decoded dimensions. `image.preview` and `image.pixels` carry their own sizes. The initial selection is supplied with the image. Only `state.corners` is edited. A successful `result` groups its input pins, destination, H, inverse, determinant, log, pixels and quality report. Clearing that reference invalidates the whole set.

Each load gets a request ID. Only the newest successful load can advance `imageRevision`. A failed load retains the previous document. The first change in a drag advances `rectificationRevision` and clears outputs immediately. Cancellation restores the snapshot while the revision remains advanced, so earlier pending exports stay invalid. Pointer release computes once. A stale PNG completion cannot initiate a download for a newer crop. Clipboard feedback belongs to a single attempt and result. Retries, document replacements and crop changes clear obsolete feedback.

Each recognition job checks the result, load request, crop revision and job identity before publishing progress or text. Cancellation invalidates the job immediately. The local worker callback allows termination even during startup. Jobs time out after two minutes. Re-extraction preserves edits until a successful replacement. A failed OCR job leaves the corrected image available. OCR can re-read a detailed crop from the original upload or retry small print at up to twice the size. Neither changes the corrected PNG. Math Explorer always describes the committed rectification used for PNG, independently of private OCR preprocessing.

## Processing limits

The preview’s longest side is at most 620 px. Working and output buffers each have a 4096 px side limit and a 4,000,000 pixel limit. The output size follows the selected edges measured in the working buffer. For a 4032 × 3024 photo, a 2309 × 1732 working buffer yields a 1663 × 1248 default crop. The original source coordinates still define H. Perspective correction can enlarge parts of a page, and resizing cannot restore lost detail. Large uploads are decoded before reduction. Rectification and analysis run on the main thread, so very large files can still stress phone memory or pause rendering.

The geometry engine rejects invalid selections before sampling. The analyzer separately withholds its estimate for severe stretching, insufficient source detail, weak structure or excessive noise. It uses the corrected image and working crop dimensions before any OCR preprocessing. The weighted estimate is a heuristic for printed pages. It cannot predict OCR accuracy, identify every artificial enlargement or distinguish all textured backgrounds from documents.

See the [mathematical explanation and worked examples](docs/MATHEMATICS.md) and [audit and progress checklist](docs/AUDIT.md).
