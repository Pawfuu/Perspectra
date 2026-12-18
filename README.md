# Perspectra

See beyond the page. • MATH 018 Linear Algebra, Long Examination 2

Perspectra corrects a photographed page using four manually positioned pins. Inspect the linear system, compare the result with the photo, save the corrected PNG or extract editable English text. Processing stays in the browser.

## Run

From the repository root, start a local HTTP server with Python 3. No npm install or build is required for development.

```sh
cd Perspectra
python -m http.server 5500 --bind 127.0.0.1
```

Open [Perspectra](http://127.0.0.1:5500/). Stop the server with Ctrl+C. On Windows, you can substitute `py` for `python`. With VS Code Live Server, open `Perspectra/index.html` and use the URL it provides. Opening the file directly can block modules and OCR. Clipboard access may require localhost or HTTPS.

## Deploy to Vercel

Set **Root Directory** to `Perspectra` in [Vercel’s build settings](https://vercel.com/docs/builds/configure-a-build). Use the **Other** framework preset. [vercel.json](Perspectra/vercel.json) skips installation, runs `npm run build` and serves `dist/` at the site root. The entry point is `/`.

The build copies only `index.html`, `style.css`, `js/` and `vendor/`, including OCR assets and license notices. Tests, fixtures, technical documentation and package configuration stay out of the published files. For a local preview, run `npm run build` in `Perspectra/` with Node.js 24, then serve `dist/` with `python -m http.server 5500 --bind 127.0.0.1 --directory dist`.

## Usage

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

The included [OCR files](Perspectra/vendor/tesseract/) are the only external runtime dependency. They add about 11 MB to the project. **Extract text** loads one of two local WebAssembly variants and the English model on demand. The static host must serve JavaScript modules, the worker and the compressed language file. Progress follows the current recognition pass. If loading fails, check the local files and connection, then use **Retry OCR** or **Re-extract**. The corrected PNG and any previous edits remain available. The app runs directly from a static server without a CDN or API key. All matrix operations, geometry, grid projection and pixel mapping use the project’s own JavaScript.

| Pinned npm package | Included files and attribution |
| --- | --- |
| [Tesseract.js 6.0.1](https://www.npmjs.com/package/tesseract.js/v/6.0.1) | ESM browser bundle with a [local worker startup callback](Perspectra/vendor/tesseract/NOTICE.md) and worker from `dist/`. [Apache 2.0](Perspectra/vendor/tesseract/LICENSE.md), [bundle notices](Perspectra/vendor/tesseract/tesseract.min.js.LICENSE.txt) and [worker notices](Perspectra/vendor/tesseract/worker.min.js.LICENSE.txt). |
| [tesseract.js-core 6.0.0](https://www.npmjs.com/package/tesseract.js-core/v/6.0.0) | LSTM and SIMD LSTM WebAssembly bundles. [Apache 2.0](Perspectra/vendor/tesseract/LICENSE). |
| [@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0) | English `4.0.0_best_int/eng.traineddata.gz` from the MIT-licensed package. [Language data repository](https://github.com/naptha/tessdata) and [package notices](Perspectra/vendor/tesseract/NOTICE.md). |

TXT and the calculation report use native Blob downloads. DOCX uses the project's own ZIP and WordprocessingML writer with TextEncoder. The editable surface uses contenteditable and browser editing commands. Formatting support varies by browser. The DOCX contains paragraphs, tabs and basic inline styles. It does not reproduce page graphics, formulas as Word equations or real table cells. See [OCR limitations and measurements](Perspectra/docs/OCR.md).

## Verification and developer documentation

With Node.js 24, run `npm --prefix Perspectra test` from the repository root or `npm test` inside `Perspectra/`. The browser suites are separate. [Testing and freeze results](Perspectra/docs/TESTING.md) covers every suite, the latest outcomes, manual checks and remaining device coverage.

- [Architecture](Perspectra/docs/ARCHITECTURE.md) explains module boundaries, state and asynchronous ownership.
- [Mathematics](Perspectra/docs/MATHEMATICS.md) traces the solve, sampling, local directions and numerical limits.
- [Quality analysis](Perspectra/docs/QUALITY_ANALYSIS.md) covers the measurements, weights, calibration and recommendations.
- [OCR](Perspectra/docs/OCR.md) records recognition experiments, worker lifecycle and limitations.
- [Audit](Perspectra/docs/AUDIT.md) and [changelog](Perspectra/docs/CHANGELOG.md) record the fixes and their history.
- [MATH 018 report guide](Perspectra/docs/PROJECT_REPORT_GUIDE.md) maps the exam brief to evidence and two sample computations.

## Processing limits

The preview’s longest side is at most 620 px. Working and output buffers each have a 4096 px side limit and a 4,000,000 pixel limit. The output size follows the selected edges measured in the working buffer. For a 4032 × 3024 photo, a 2309 × 1732 working buffer yields a 1663 × 1248 default crop. The original source coordinates still define H. Perspective correction can enlarge parts of a page, and resizing cannot restore lost detail. Large uploads are decoded before reduction. Rectification and analysis run on the main thread, so very large files can still stress phone memory or pause rendering.

The geometry engine rejects invalid selections before sampling. The analyzer separately withholds its estimate for severe stretching, insufficient source detail, weak structure or excessive noise. It uses the corrected image and working crop dimensions before any OCR preprocessing. The weighted estimate is a heuristic for printed pages. It cannot predict OCR accuracy, identify every artificial enlargement or distinguish all textured backgrounds from documents.
