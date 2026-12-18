# OCR audit and verification

## Baseline at 4903272

The original `app.js` passed `outputCanvas` to `extractText`. In `ui.js`, `paintResult` writes the committed `result.pixels` directly into that canvas. The crop pins and grid live on the input canvas. Compare shows a separate preview and leaves the output intact. OCR therefore used clean PNG-resolution pixels even during comparison. CSS sizing and the 620 px preview never entered recognition.

The original file can contain more detail. Before rectification, `prepare` limits the working bitmap to 4096 px per side and 4 million pixels. The output size follows the selected working samples. The old OCR helper then multiplied both dimensions by the integer part of 1400 divided by the longer side, clamped to 1–3. That enlarged even the legible receipt by 2×. The 377 × 285 MATH 018 sample became 1131 × 855. Enlargement cannot recover discarded samples.

The bundled Tesseract.js 6.0.1, core 6.0.0 and English LSTM model were retained. The unconfigured worker reported SINGLE_BLOCK (PSM 6). Page confidence was present, but the default response had null blocks. The code kept only trimmed `data.text`, assigned it to `state.extractedText` and synchronized a textarea. The editor retained newlines it received. No word boxes, paragraph grouping or column positions survived. A single block assumption can join unrelated text, drop symbols and misplace blank lines. A general English model has no representation for the two-dimensional relationships in equations or matrix brackets.

The original job identity, load ID, result reference and rectification revision checks already rejected stale responses. The new implementation keeps them and commits text and review metadata together. A superseding load aborts OCR. Cancellation, timeout, a failed retry or an empty result leaves the previous document available. A cancelled pin drag also restores formatting and review data.

## Browser workflow

Document Studio and OCR Editor share one editable document. Opening either page leaves Tesseract unloaded until extraction. The side-by-side view has a smaller display copy for proofreading. Recognition uses the clean committed correction or the higher-detail crop described below. Neither the preview nor the reference canvas supplies recognition pixels.

The OCR module dynamically imports the local Tesseract.js 6.0.1 bundle. It checks the English model with a same-origin HEAD request before worker startup. Hosts returning 405 or 501 fall back to the worker’s GET. Failed imports use a fresh URL on retry. Model data, the worker and WebAssembly come from the static host. Processing runs on the device. No image is sent to an OCR service. Perspective correction and math run independently.

Startup and image preparation are indeterminate. During recognition, the editor and Studio workflow follow the worker’s reported fraction for the current pass. An optional second pass has its own label and progress. The review shows the rectified OCR page size before any retry enlargement. Navigation inside the app preserves a running job. Duplicate requests are ignored. A failure leaves the previous text and PNG available. Restore missing files or connectivity and choose **Retry OCR** or **Re-extract**.

The pinned ESM bundle has [one local callback](../vendor/tesseract/NOTICE.md) to capture the browser Worker during creation. This closes the gap when a worker starts but initialization never resolves. A native error, message decoding error, Tesseract error, cancellation or two-minute deadline interrupts pending work. Cleanup releases the timer, aborts pending resource work and terminates the public worker or its native handle during startup. Replacing a document, changing pins and leaving the page also cancel active recognition. A blocking image decode or pixel loop may finish before cancellation is processed.

The English model is intended for print. Handwriting, complex layouts, tables, mathematical notation and small, blurred or shadowed text need careful review. Confidence expresses the engine’s certainty about recognized content. It does not verify transcription accuracy or completeness, and it is not recalculated after manual edits. Layout recovery uses positions and spacing without guessing missing words. DOCX preserves editable paragraphs and basic styles. Its page layout can differ from the photograph.

## Experiments and implementation

The trial used generated pages and the existing sample with local browser workers. Counts below are whitespace-normalized character edits. Native-size PSM 6 on the shadow fixture gave 130 edits at **95/100 confidence**. The worker recognized only the well-lit ends of lines. Confidence cannot measure omitted regions.

| Native-size PSM 6 trial | Shadow | Low resolution | MATH 018 |
| --- | ---: | ---: | ---: |
| Original rectified pixels | 130 | 2 | 17 |
| Grayscale | 129 | 4 | 17 |
| Local mean normalization | 0 | 3 | 16 |
| Adaptive threshold at 85% of the local mean | 0 | 9 | 11 |
| 25% blend with 3 × 3 mean | 130 | 3 | 17 |

- **Source detail.** If a downscaled upload has a crop with at least 15% potential linear resolution gain, OCR can decode the original again, sample its bounding rectangle and call the existing rectifier on translated pins. Both the region and output retain the Studio size limits. Decode or crop failure falls back to the clean output. The 920 × 510 crop of a 4000 × 3000 file matched the original fixture exactly. A second decode can increase peak memory and latency.
- **Lighting.** Sample an 8 × 8 grid of tiles. Use upper-quartile green intensity as a quick paper estimate in each. A spread above 65 levels between the low and high tile quantiles triggers a private grayscale copy divided by a local mean. The radius is 5.5% of the shorter side with a 12 px minimum. Otherwise pass the color page through. No routine thresholding or blur. Dark graphics and colored paper can mislead this heuristic.
- **Skew.** Use the bundled worker's `rotateAuto` option. It estimates residual angle and only rotates at an absolute estimate of at least 0.005 radians. The tilted trial returned about −0.046 radians and reduced one error to zero. Clean notes returned zero rotation. This does not handle arbitrary orientation.
- **Scale and fallback.** Request text and blocks. Retry at up to 2× for median word height below 17 px or no text, subject to the pixel limits and a 25% minimum enlargement. Low-resolution PSM 6 gave 2 edits at native scale and 0 at both 2× and 3×. Printed notes below confidence 85 or with no text can switch to sparse segmentation on the same retry. Prefer a nonempty retry over an empty result. Otherwise require higher confidence and at least 90% of the first pass's non-whitespace length. These cutoffs are heuristics. The worker has a two-minute timeout.

| Studio choice | PSM | Observations and output |
| --- | --- | --- |
| Printed notes | 3, AUTO | Keep engine block order. Use line gaps, indentation and paragraph boundaries. Clean notes had zero normalized errors with 3, 4 and 6. |
| Single column | 6, SINGLE_BLOCK | For one continuous column of similarly sized print. Preserves physical lines and inserts blank lines at larger gaps. |
| Receipt / table | 4, SINGLE_COLUMN | Read across rows. Cluster words by vertical center, split wide horizontal gaps and infer recurring column starts. Use editable tabs, including empty fields. On this receipt PSM 3 dropped the price column (27 edits), 11 had 15 edits and 4 and 6 had zero. Choose this mode explicitly. |
| Sparse text | 11, SPARSE_TEXT | Group nearby lines into rows, then read top to bottom and left to right. On MATH 018, 2× sparse gave 8 edits versus 13 with 2× AUTO. This ordering can interleave independent columns. |

The warning reports original OCR confidence and examples of words below 75. Proofread all numbers and formulas, including high-confidence ones. The editor accepts plain-text paste and supports bold, italic and underline via browser editing commands. Its serializer records text runs instead of retaining HTML. Copy and TXT use the same Unicode text. DOCX packages WordprocessingML paragraphs, tab characters and styled runs in a stored ZIP with no external dependency or embedded image. It does not generate Word equations or a semantic table. Re-extraction asks before replacing manual edits. Refreshing the page discards in-memory work.

## Measured results

Run [the browser comparison](../tests/ocr.html) on the same static host as the app. Expand the reference section to inspect the actual inputs and [transcriptions](../tests/ocr-fixtures.js). The first seven cases were recorded with the original code before editing. The suite also reproduces the old scaling and default worker on identical inputs, including an additional equation case. The old and reproduced results agreed on the original seven cases.

These are controlled, generated images checked visually against their text, including the built-in projected MATH 018 page. No user scans or physical camera captures were supplied. The notes variants share text. The receipt uses one tab between fields and an empty quantity for Total. The matrix transcription follows visual row order with two spaces between entries. Drawn borders and the matrix bracket paths are graphics and excluded. A blank line marks a paragraph gap.

CER is the minimum number of Unicode character insertions, deletions and substitutions divided by the number of reference characters. The primary score trims and collapses each whitespace run to one space on both sides. Case, punctuation and symbols count. Exact CER also counts line breaks, repeated spaces and tabs as written. Results were measured on Windows with headless Chrome 159.0.8154.59. Fonts, rasterization and the installed browser can affect scores.

| Input and layout | Normalized edits before → after | CER before → after | Exact CER before → after |
| --- | --- | --- | --- |
| Printed notes, 920 × 510 | 0 → 0 / 179 | 0% → 0% | 1.11% → 0% |
| Same notes under gradient shadow | 130 → 0 / 179 | 72.63% → 0% | 72.78% → 0% |
| Low resolution, 338 × 187, single column | 0 → 0 / 179 | 0% → 0% | 1.11% → 0% |
| Receipt, 670 × 480, receipt mode | 0 → 0 / 88 | 0% → 0% | 12.36% → 0% |
| MATH 018, 377 × 285, printed notes | 12 → 8 / 122 | 9.84% → 6.56% | 16.03% → 9.16% |
| Sparse labels, 920 × 510, sparse mode | 0 → 0 / 22 | 0% → 0% | 8.33% → 0% |
| Notes tilted 0.045 radians | 1 → 0 / 179 | 0.56% → 0% | 1.67% → 0% |
| Quadratic equations, 920 × 510, printed notes | 21 → 19 / 69 | 30.43% → 27.54% | 30.43% → 27.54% |

Normalized CER improved on four pages and held steady on four. No page worsened overall. Individual tokens did worsen. For example, the quadratic term x² went from `x2` to `xX2`. Δ, ± and √ were unreliable. MATH 018 still produced `Matnces` and read some zeros as letters. The receipt matched the reference including its tabs, but merged cells, irregular baselines, right-aligned numbers and long fields may still break alignment. The shadow fixture accounts for most of the improvement. These scores cannot predict the accuracy of other documents.

## Regression checks

- Node.js 24.18.0 passed all 47 tests during the freeze review. Checks cover document order, missing receipt fields, retry selection, lighting detection, DOCX structure, CER and mathematical reproducibility.
- [Browser regressions](../tests/browser.html) and [responsive checks](../tests/responsive.html) reached DONE. Tests cover the existing image transformations, PNG, loading, cancellation, blank page, clipboard, UTF-8 TXT and nine viewport widths.
- The OCR suite reached DONE with unchanged input pixels, recognition of the 920 × 510 original-detail crop, comparison mode, repeat extraction, formatted edits retained across pages and a declined retry. Failure tests included an HTTP 503 for the model, a missing worker script, cancellation and a simulated deadline during stalled initialization and a message decoding error. Tests counted native worker terminations through recovery, upload during recognition, switching documents and reuploading the same file. The populated editor fit at 320, 390, 861, 1280 and 1440 CSS pixels.
- The in-page tests intercepted downloads and clipboard writes. [Freeze checks](TESTING.md) also saved real browser downloads to temporary storage. The DOCX blob contained escaped Unicode text, formatting and tabs. A separate ZIP integrity check and Python `python-docx` read, edit, save and reopen test passed. Rendering in desktop Word, physical mobile devices, other browser engines and OS clipboard permission prompts were not tested. Browser support for native formatting commands can vary.
