# Perspectra architecture

Perspectra is a static, single-document browser app. The browser decodes a local image, solves the geometry, samples pixels and optionally runs English OCR. A static host serves the files. No application backend, accounts or persistent document store are involved.

## Module map

[HTML](../index.html) defines six hash routes, dialogs and the editor. [CSS](../style.css) switches the Studio layout at 860 and 1280 CSS pixels. [The controller](../js/app.js) binds handlers once. Navigate between views without creating another editor or worker.

| Module in `Perspectra/js/` | Responsibility |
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

The pinned [OCR distribution](../vendor/tesseract/NOTICE.md) includes a startup callback in the ESM bundle. Keep the worker, model, both WebAssembly variants and licenses together. [Tests](TESTING.md) run separately from the application.

## Document state

The controller creates one state object. `image.original` retains the input File or sample canvas. `image.source` holds decoded dimensions. `image.preview` and `image.pixels` carry their own sizes. The initial selection is supplied with the image. Only `state.corners` is edited. A successful `result` groups its input pins, destination, H, inverse, determinant, log, pixels and quality report. Clearing that reference invalidates the whole set.

Each load gets a request ID. Accepting a replacement or clearing the document advances `imageRevision`. A failed load retains the previous document. The first change in a drag advances `rectificationRevision` and clears outputs immediately. Cancellation restores the snapshot while the revision remains advanced, so earlier pending exports stay invalid. Pointer release computes once. A stale PNG completion cannot initiate a download for a newer crop. Clipboard feedback belongs to a single attempt and result. Retries, document replacements and crop changes clear obsolete feedback.

Each recognition job checks the result, load request, crop revision and job identity before publishing progress or text. Cancellation invalidates the job immediately. The local worker callback allows termination even during startup. Jobs time out after two minutes. Re-extraction preserves edits until a successful replacement. A failed OCR job leaves the corrected image available. OCR can re-read a detailed crop from the original upload or retry small print at up to twice the size. Neither changes the corrected PNG. Math Explorer always describes the committed rectification used for PNG, independently of private OCR preprocessing.

## From input to output

1. **Load.** `openDocument` calls `replaceImage`. Image decoding uses a short-lived object URL. The sample uses an actual perspective warp of a flat page. The file input releases its reference after selection, allowing another pick of the same file.
2. **Select.** Pointer motion in CSS pixels is converted to original pixel centers. Numerical edits use those same coordinates. The first drag change snapshots the previous selection and dependent data. Only the owning pointer can commit or cancel it.
3. **Rectify.** `correct` yields for one UI update, checks ownership and calls `rectifyImage`. Geometry and quality share `workingCorners`. The selected working edges determine the destination size, while the solver uses source coordinates. H⁻¹ sends each destination pixel to a source sample. The grid stays on the separate input preview.
4. **Inspect.** `analyzeQuality` measures the clean output. `computation` reads the trace and checks the result in both directions. The diagram and Math Explorer share the same Jacobian. Report, PNG and OCR actions require a valid current result. A low or unavailable quality rating alone never blocks export.
5. **Transcribe.** `extractText` owns one abort controller. The worker reports per-pass progress. The editor keeps plain text, optional styled runs and the original OCR diagnostics. Re-extracting after an edit asks for confirmation. Only successful recognition replaces the edited document.
6. **Save or remove.** PNG encoding is asynchronous. TXT and DOCX use the current editor snapshot. Only text downloads finish the final Studio step. Clipboard errors stay with their request. Removal cancels recognition and clears the visible and hidden document buffers. Refresh returns to the sample.

## Failure paths

| Situation | Expected state |
| --- | --- |
| Newest load fails during pending pin correction | Resume correction of the retained pins, keep the load error and ignore the interrupted callback. |
| Rejected selection | Remove the previous pixels, solution, quality and OCR references. Keep the image and expose the geometry error for repair. |
| Cancelled drag | Restore the crop, report and edits. Superseded asynchronous jobs stay cancelled. |
| OCR error, timeout or cancellation | Terminate the worker, release its listeners and timer, keep the last successful edits and allow another attempt. |
| No document | Display the upload action, hide the calculation and disable all document exports. |

The synchronous warp and image analysis can delay painting on large files. Worker cancellation does not interrupt the main thread in the middle of a pixel loop.
