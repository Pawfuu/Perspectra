# Perspectra regression record

## Repository move and deployment check

The Node suite and all four browser pages produced the results above both before and after the move into `Perspectra/`. Chrome, Edge and Brave also completed the local workflow at 1440 px with a mouse and 375 px with touch emulation. The move preserved every runtime file byte for byte. A path check resolved 73 local Markdown links and 63 relative HTML and JavaScript references.

A local `vercel build --prod` with the [documented root directory](../../README.md#deploy-to-vercel) produced 28 files. They matched the source HTML, CSS, modules and vendor assets exactly. Serving that output over loopback returned the same HTML at `/` and `/index.html`. In Chrome, both viewport sizes passed drag, reset, PNG, OCR, edited TXT and DOCX, math report and elimination controls. Requests for `/tests/`, `/tests/browser.html`, `/tests/ocr-fixtures.js`, `/docs/`, `/docs/TESTING.md`, `/package.json`, `/vercel.json` and `/README.md` all returned 404. This check used local project settings. No live deployment was tested.
**18 December 2026 · Windows · Code freeze candidate following `e444b2e`**

## Result

All executed regression suites passed on the final run. The initial 44 Node tests passed before additional cases were introduced. The expanded suite has 47 tests. Three new checks exposed application defects, and one browser fixture needed correction. See the failure log below. Physical-device and other unexecuted checks remain open.

## Reproduce

From the repository root, run `cd Perspectra`, then `npm test` with Node.js 24.18.0 or a compatible release. No npm install is required. Run `python -m http.server 5500 --bind 127.0.0.1` with Python 3 or use the [alternate server instructions](../../README.md#run). The freeze checks exercised Python 3.12.16's static server on port 5500 and automatically assigned loopback ports, plus a separate loopback test host.

On the Windows review machine, Python was available through the bundled runtime and absent from PATH. From `Perspectra/`, this PowerShell equivalent uses that existing installation when available.

```powershell
$runtime = Get-Content "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/selected-framework"
& "$runtime/dependencies/python/python.exe" -m http.server 5500 --bind 127.0.0.1
```

Visit each page below from the same server. Keep it in the foreground until DONE or FAIL. Node does not run the HTML pages. The OCR comparison can take longer on slow machines. The deliberately missing worker in the failure test can cause a network error in developer tools. The quality page prints measurements for comparison and does not assert thresholds itself.

| Final check | Expected | Observed | Status |
| --- | --- | --- | --- |
| `npm test` | All math, processing, OCR and quality cases complete without error | 47 passed, 0 failed, 0 skipped | Pass |
| [Browser](http://127.0.0.1:5500/tests/browser.html) | Current results and correct exports across valid, invalid and replaced inputs | 54 PASS lines and DONE | Pass |
| [Responsive](http://127.0.0.1:5500/tests/responsive.html) | No page overflow or clipped controls, usable tabs, blank-page recovery and TXT | 9 viewport sizes plus 2 workflow groups, DONE | Pass |
| [OCR](http://127.0.0.1:5500/tests/ocr.html) | Real English recognition and progress, controlled failures, retry and replacement | 46 PASS lines and DONE | Pass |
| [Quality](http://127.0.0.1:5500/tests/quality.html) | All nine degradations score below the stroke control | Control 89. Blur 59, motion 41, noise 62, dim 53, bright 71, faint 59, shadow 50, reduced 61, enlarged 56 | Pass |

## Functional evidence

| Case | Expected and observed | Status |
| --- | --- | --- |
| Entry, sample and empty state | Home opened with six destinations. The projectively generated sample corrected to 377 × 285. Removing a document cleared references, disabled exports and exposed upload. | Pass |
| DOM and navigation | All 166 IDs were unique. ARIA and icon references resolved. History retained the crop. | Pass |
| Large and repeated files | A 4032 × 3024 PNG used a 620 px preview and 1663 × 1248 default output. A newer sample superseded the pending file. Repeated receipt and notes uploads cleared old text and updated the report. | Pass |
| Corrupt, unsupported and tiny files | Invalid PNG data and a PDF-like unsupported file retained the prior page. A 4 × 4 crop disabled dependent actions. A single-column image failed before replacement. | Pass |
| Pin ownership and cancellation | Offset grabs, release without a prior move, unrelated pointer, lost capture, cancellation, repair and Reset behaved as expected. | Pass |
| Invalid geometry | Duplicate, missing, nonfinite, crossed, concave, collinear, thin and out-of-bounds inputs rejected. Invalid selections cleared prior math, analysis and exports. | Pass |
| Solver and report | Identity, zero final h33, extreme scaling, singularity, pivot swaps, poles and inverse checks behaved as expected. Row replay matched every intermediate matrix. The sample's largest forward error was 5.8944 × 10⁻¹⁴ px. Numeric differences matched the local Jacobian. | Pass |
| Grid, compare and PNG | Grid changed only the input. A decoded download matched the clean output. Identity preserved all 8,000 pixels and a perspective landmark matched RGBA (40,42,100,255). Superseded PNG encoding initiated no download. | Pass |
| Quality | Six indicators agreed across views. Blank and noisy fixtures had no rating. The five optional photographs yielded 90, 76, 56, 50 and unrated for desk, receipt, chart, math sheet and notepad respectively. | Pass |
| OCR and editing | Real worker progress reached 100% on each fixture. A 4000 × 3000 file supplied a 920 × 510 OCR crop. Text, formatting, blank lines, tabs and Unicode survived editing and navigation. | Pass |
| Failure, contention and recovery | Empty text, HTTP 503, missing worker, stalled startup, injected timeout callback and message error preserved the expected state. Cancellation, overlapping requests, upload during OCR and repeated files left no stale job or extra tracked worker. The two-minute deadline was triggered directly. | Pass |
| Clipboard and exports | Mocked rejection showed an error. Late failure could not undo a newer copy. Captured UTF-8 TXT matched edits. The downloaded report matched the current full-precision log. | Pass |

### Desktop and touch emulation

The in-page suites ran in headless Chrome 159.0.8154.107 at 320, 360, 390, 768, 861, 1024, 1280, 1440 and 1920 CSS px for the responsive checks. Arrow keys adjusted coordinates. Left, Right, Home and End changed the active results tab. Expanded math sections scrolled independently.

Additional local automation used temporary Playwright profiles with installed Windows browsers, a loopback server and downloads to temporary storage. This runner is separate from the repository tests. Chrome screenshots at both sizes were visually inspected. These browsers all use Chromium.

| Installed browser | 1440 × 1000 mouse | 375 × 830 emulated touch |
| --- | --- | --- |
| Chrome 159.0.8154.107 | Pass | Pass |
| Edge 159.0.4402.55 | Pass | Pass |
| Brave 1.101.66 | Pass | Pass |

Each run dragged a pin, reset, rectified, saved PNG, extracted and edited English text, saved TXT and DOCX, and compared the downloaded math report with the current log. The touch runs also cancelled a drag and used the results tabs. No uncaught page error was observed in these runs. Each of the six PNGs decoded at 377 × 285. All six Word packages passed ZIP integrity, matched the corresponding two-line Unicode TXT and accepted an edit followed by save and reopen using python-docx 1.2.0. Those verification tools are optional and are not application dependencies.

### Failure log

| Failing check before correction | Cause and repair | Final status |
| --- | --- | --- |
| Sparse pin list | Empty array slots bypassed validation and caused a TypeError. Every position is now checked. | Passed on rerun |
| Failed upload during queued correction | A superseded paint callback left the retained selection without a result. Resume only the unfinished selection on the current failed load. | Passed on rerun |
| Remove document | Hidden canvases, selected file and coordinate summary remained populated. Release the references on selection or removal. | Passed on rerun |
| Repeat-upload fixture after cleanup | The test reused an emptied live FileList. It now supplies a fresh selection for each File. | Passed on rerun |

An additional temporary exam script initially matched three Studio links. Scoping its selector to Home allowed the run to complete. Both [report examples](PROJECT_REPORT_GUIDE.md) were entered through the actual UI on port 5500. The measured size, determinant and maximum forward error were 377 × 285 px, 1.2192087915982692 and 5.89 × 10⁻¹⁴ px for the sample, then 15 × 21 px, 1.6592592592592583 and 9.61 × 10⁻¹⁵ px for the second case. Reset and English OCR passed on the same host.

**No regression tests remained failed.** Recognition accuracy is a separate measurement. The equation fixture retained 19 normalized character edits out of 69 and the sample retained 8 out of 122. See [OCR results](OCR.md) before claiming transcription accuracy.

## Not executed and manual checks

- **Physical Android and iOS hardware.** Open the same project via a trusted HTTPS static host or a local server on the device. A phone's loopback address refers to that phone. Drag all four pins, interrupt a drag, rotate, zoom, scroll outside the canvas and confirm that Preview, Text and Quality remain usable. Try a large camera photo and observe memory and responsiveness.
- **Firefox and Safari/WebKit.** Repeat all four HTML suites and the edited export sequence in each engine. Check module loading, worker startup, formatting, focus and downloads.
- **Native clipboard permissions, assistive technology and desktop Word.** On localhost or HTTPS, allow and deny clipboard access, then paste the result into a plain editor. Check tab order, error announcements and focus with a screen reader and 200% zoom. Open a DOCX in Word, edit a paragraph, save and reopen to check appearance.
- **Long-running memory pressure and a real two-minute worker stall.** The tests check termination and a simulated deadline. They do not establish endurance or real-time behavior on constrained devices.

For a quick desktop confirmation, start with **Load sample**, drag the top-left pin onto the top-right pin and verify that PNG and math export become unavailable. Reset, toggle the grid, inspect the elimination steps, extract text, correct one word and save both text formats. For a phone-sized browser check, repeat at 375 px with touch emulation and verify the progress strip stays at Extract after downloading only the PNG.
