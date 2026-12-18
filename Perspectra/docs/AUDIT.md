# Perspectra audit

## Code freeze review, 18 December 2026

The original audit below describes historical behavior. The current implementation and limitations are in [Architecture](ARCHITECTURE.md), [Mathematics](MATHEMATICS.md) and [Testing](TESTING.md). The review covered the 19 changed files from `9da1111` through `e444b2e`, including the two new math modules, browser tests, documentation and vendor notice. Removing the documented callback and its header in memory reproduced the prior ESM bundle byte for byte. No other vendor changes were needed.

| Finding | Root cause | Current resolution |
| --- | --- | --- |
| H1, H9, M6 · stale output or feedback | Shared state could outlive its crop or request. | Atomic invalidation, request IDs, per-job guards and awaited clipboard/PNG operations. |
| H2, H3, M2 · invalid projections and edge loss | An invertible matrix can cross a pole. Poor scaling and mixed coordinate conventions compounded the error. | Convexity and coverage checks, normalized solve, sign and residual checks, inclusive pixel centers and clamped bilinear neighbors. |
| H4, H5 · misleading math | Rounded output and global Cartesian arrows obscured the actual solve. | Full-precision trace, replay tests, both inverse products and shared Jacobian at a specified anchor. |
| H6, H7, M3 · sample and resolution | The original projection and low-resolution processing path discarded evidence. | A single projective sample, retained source, bounded working raster, independent overlay and optional detailed OCR crop. |
| H8 · quality and progress | Old global measures rewarded noise and PNG saved the text-export state. | Six measured indicators, unrated cases and separate text completion. |
| M1, M4, M5, L1 · controls and maintenance | Pointer handling, layout and legacy naming were mixed in a single controller. | Pointer ownership, rollback, keyboard fields, responsive views, Perspectra branding and separate modules. |

### Regressions found during this review

- A rejected upload superseded a queued correction after its previous result was invalidated. The old callback correctly stopped, leaving a valid selection without a result. The newest failed load now resumes only an unfinished crop and preserves the file error.
- Sparse corner arrays skipped validation through JavaScript's array iteration rules. The validator now checks every slot and both coordinates before arithmetic.
- Hiding an image retained file input and canvas references. Removal releases those buffers, clears the coordinate summary and resets the form. The repeated-upload fixture now creates a fresh file list on every selection.
- Duplicate working-coordinate conversions and Jacobian evaluation could diverge between displays. Both now use shared calculations. Unused badge and textarea styles were removed.

### Freeze checklist

- [x] Review application, report, vendor patch, style and test changes.
- [x] Reproduce failures with focused tests, fix them and rerun the full suites.
- [x] Exercise desktop and emulated touch, inspect exports and rerun the five photo comparisons.
- [x] Document execution, ownership, formulas, test evidence, references and report requirements.
- [ ] Physical device, non-Chromium, screen reader, native permission and desktop Word checks remain manual.
- [ ] Group-authored PDF, contribution verification and submission remain separate from code freeze.

## Historical pre-redesign audit

**15 December 2026 · MATH 018 Long Examination 2 · Internal target Friday, 18 December 2026**

**First priority — prevent incorrect exports.** After two corner pins overlapped, the app displayed an error alongside “Successful” and kept the previous PNG available for download. The math summary can also mix new corners with an old solution. Fix result validity before adding OCR, which would otherwise inherit the same problem.

**Keep the current engine.** The sample maps its four corners accurately at full precision. The largest error rises to **54.94 px** when the displayed matrix is reused. The project needs reliable geometry checks and reproducible explanations more urgently than a replacement solver.

This section records the original audit. All four application files were unchanged during that pass. Line numbers refer to the pre-refactor snapshot. See the [implementation checklist](#phase-1-implementation-checklist) for the initial remediation and the [math notes](MATHEMATICS.md) for the corrected algorithms.

## Scope and architecture

The complete workspace initially contained one directory, `RectifyLA/`, with four files. The desktop and mobile mockups and current-app screenshot came from the request. The exam brief was the separate five-page `MATH 018 LE2.pdf` in the parent directory. No alternate controller text, test suite, package manifest, build configuration or run guide was present.

| Source | Responsibility and data flow |
| --- | --- |
| [index.html](../index.html) | Defines the sidebar, Studio, matrix log, three canvases and controls. Loads two classic scripts in order at lines 181–182, after the markup. |
| [style.css](../style.css) | Flex shell, grid cards, canvas sizing, status styles and one responsive breakpoint at 900 px. |
| math.js ([current module](../js/math.js)) | Five DOM-free functions. `getHomography` constructs two equations per point pair. `solveGauss` copies the augmented system, pivots, eliminates and back-substitutes. `det3x3`, `invert3x3` and `transformPoint` implement cofactor expansion, adjugate inversion and homogeneous division. |
| app.js ([current entry point](../js/app.js)) | Owns `sourceImage`, four ordered corners and `draggingIndex`. Handles loading, drawing, sampling, the inspector, tabs, clipboard and PNG export. Calls `loadSampleDocument()` once at startup. |

**Image path.** A file goes through FileReader, an Image, a resized canvas, a PNG data URL and another Image. The sample starts with a generated canvas. Both paths reach `applyLoadedImage`, which installs the scaled source, sets pins and runs `rectifyImage`. A pointer release, the arrow or the overlay checkbox runs correction again.

**Coordinate path.** The controller estimates the output width and height from the longer opposing edges, with a 50 px minimum. H maps source pins in TL, TR, BR, BL order to the rectangle. Each output pixel maps back through H⁻¹ to a fractional source point. The controller redraws the clean source before reading pixels, blends four RGB neighbors and restores the overlay afterward. Preserve that separation so guides never enter the exported image.

**Dependencies.** The app uses browser APIs and local scripts only. No third-party math, graphics, OCR, document-generation or font download was found. Inter is a preferred local font with system fallbacks. Node.js, Brave and the local PDF text extractor were audit tools only. No runtime dependency or backend was added.

## Reports checked against this snapshot

| Report | Verdict and evidence |
| --- | --- |
| Old application controller in `math.js` | **Absent.** Lines 1–119 have no DOM, canvas, state initialization or event bindings. |
| Duplicate globals, functions, event handlers or bootstrap | **Absent.** Five top-level names in the engine and 22 in the controller, with no overlap. Twelve listener sites create 13 distinct target/event bindings because each navigation button gets a click handler. The two copy buttons deliberately share one function. |
| Competing nearest-neighbor and bilinear implementations | **Absent.** Only `app.js:7–30,316–328` samples pixels. The center of a 2×2 test returned the expected RGB mean, (120, 15, 15). |
| Missing `detOut` or other DOM targets | **Absent.** All 21 unique referenced IDs resolve among 23 unique HTML IDs, including the dynamic copy targets. `detBadge` is the active output. The two unreferenced IDs are `qInvertible` and `qWarp`. |
| Area scoring, 620 px cap, inconsistent sample, incomplete log, incorrect basis, weak pointer and geometry handling, layout issues and fixed statuses | **Confirmed**, with details and qualifications below. The input overlay already divides by the homogeneous coordinate. The separate basis preview does not. |

There is no legacy controller to delete. All named functions have callers or event bindings. The initial corner literals, static status hooks and old branding are the main cleanup candidates. See L1.

## Findings and proposed resolutions

**High** means a user can receive a wrong result, lose meaningful image information, or present misleading mathematical evidence. **Medium** means a demonstrable interaction, reliability, accessibility or performance issue. **Low** denotes isolated cleanup. Proposed changes below are pending.

### H1 · High · Invalid edits leave a downloadable previous result

**Where and why.** `app.js:283–338,380–395,411–435` — `rectifyImage` catches failures by updating only `errorBox`. Dragging updates live corners while the previous output, inspector and actions remain active. `copyMathSummary` reads both live state and rendered text. Download always serializes the current canvas, even before a valid result exists.

**Evidence.** After a valid sample, moving TL onto TR produced a collinearity error. The browser retained byte-identical PNG data, unchanged H, an enabled download and “Successful.”

**Resolution.** Give each source and corner revision an identity. Invalidate dependent results immediately on change. Publish pixels, matrices, quality and export permissions together only after a successful solve and warp for that revision. Copy from that same result. Keep a recoverable last valid selection.

**Regression risk.** Over-eager clearing can destroy a useful selection or future OCR edits. Test failed edits, cancellation, recovery and a new upload during processing.

### H2 · High · An invertible matrix can still produce an invalid page

**Where and why.** `app.js:283–328,372–395` and `math.js:10–36,58–60,94–118` — the controller accepts crossed, concave and extremely thin shapes. A pivot or determinant check cannot establish that the page is convex or that the denominator stays away from zero. `transformPoint` divides unconditionally.

**Evidence.** Crossed pins (0,0), (100,100), (100,0), (0,100) mapped to a 141×100 rectangle with det(H) = −1.41. The inverse denominators at its corners were 1, −1, −1, 1. The continuous center mapped to nonfinite coordinates. A concave crop with BR at (30,30) also passed inversion. A 100×0.00001 strip passed the solve.

**Resolution.** Require finite in-bounds points, distinct edges, sufficient area and consistent nonzero signed turns in the expected screen order. Check the inverse denominator at all rectangle corners for a common sign and a safe relative margin. It is affine in the output coordinates, so its extrema occur at corners. Guard individual projections and verify finite forward and inverse reprojection errors. Explain which pins to adjust.

**Regression risk.** Fixed pixel thresholds can reject small valid crops. Test rotated pages, strong perspective, reversed order, duplicates, thin shapes and crossings at multiple scales.

### H3 · High · The solver can misdiagnose valid geometry

**Where and why.** `math.js:10–36,44–80,94–107` — raw products such as xu can dwarf the constant column. The solver fixes h₃₃ = 1 and uses absolute 10⁻¹⁰ pivot and determinant cutoffs. Every small pivot receives the same collinearity message.

**Evidence.** The convex source (10,10), (20,10), (20,30), (10,20) to a 50×50 square was rejected as collinear. Its valid matrix has rows [100, 0, −1000], [0, 50, −500], [1, 0, 0]. Substitution gives all four destinations, with w = x positive throughout the crop. No scalar multiple can set its last entry to 1. Separately, `invert3x3` rejected 0.0001 I, a scaled identity with determinant 10⁻¹².

**Resolution.** Center and scale both point sets, solve in normalized coordinates using the existing pivoting implementation, then denormalize with H = T_dest⁻¹ H_normalized T_source. Allow the final h₃₃ to be zero. Use scale-aware tests, finite checks and residuals. Distinguish geometry errors from numerical failure.

**Regression risk.** Normalization changes the coefficients students see. Show both coordinate systems and the scale convention. Compare mapped points when testing equivalent matrices.

### H4 · High · The computation log cannot reproduce the correction

**Where and why.** `math.js:44–80`, `app.js:340–357,418–432`, `index.html:165–175` — elimination correctly works on a copy, but discards it and all operations. “Copy All Steps” copies the eight initial rows rounded to integers, rounded pins, three-decimal matrices and a four-decimal determinant. It omits destination correspondences and actual row operations.

**Evidence.** The browser showed eight original rows. With the sample, h₃₁ ≈ 0.000711792 and h₃₂ ≈ 0.001627221 become 0.001 and 0.002. Reapplying the displayed H to the four source corners produced a maximum error of 54.9433 px. This is a reporting error. The warp uses full precision.

**Resolution.** Record actual pivot choices, swaps, row multipliers, triangular system and back-substitution during the solve. Offer step navigation and a copyable, round-trip precision record including source, destination, normalization, H, determinant, inverse and one worked inverse pixel sample. Clearly label rounded previews.

**Regression risk.** A separately recomputed explanation may diverge from the solver. Replay the recorded operations and compare the exported matrix against the committed corner residuals.

### H5 · High · The basis preview misrepresents a projective map

**Where and why.** `app.js:153–188,237–280` — `drawBasisDiagram` takes the first two entries of each of H’s first two columns and clamps each length independently. Under perspective, direction and scale depend on position. `drawInputOverlay` correctly projects endpoints through H⁻¹, but draws quarter-page displacements under the same labels.

**Resolution.** Name the space, mapping direction, anchor p and step. For F(p) = normalized H[p,1]ᵀ, draw F(p + e₁) − F(p) and F(p + e₂) − F(p) with a common display scale. Describe these as finite displacements. Use the Jacobian at p if displaying derivatives. Let the user move the anchor and inspect numeric values. Label the inverse grid separately.

**Regression risk.** Mixing H and H⁻¹ reverses the lesson. Check identity, translation, shear and a perspective example at two anchors. Preserve the canvas’s downward-positive y convention.

### H6 · High · The sample uses two incompatible transformations

**Where and why.** `app.js:87–128` — `loadSampleDocument` fills a non-parallelogram using `sampleQuad`, then applies a separate affine `ctx.transform` to the text and border. The supplied screenshot shows residual skew inside a flattened page. The sample is 480×360 today. Custom pins would also need scaling if a future sample exceeded the cap.

**Resolution.** Render one flat reference page including the text and border. Use the manual inverse sampler to project the whole page onto the sample quadrilateral. Retain a known reference aspect ratio and genuinely independent point fixtures for tests. The longer-edge estimate in `rectifyImage` cannot recover a photographed sheet’s true physical proportions from arbitrary corners alone.

**Regression risk.** Two resampling passes can soften glyphs, and a shared bug can cancel in a round trip. Test independent interior landmarks and line straightness as well as corners.

### H7 · High · Preview resizing discards the export and OCR source

**Where and why.** `app.js:51–85,305–325` — `applyLoadedImage` limits the longest edge to 620 px and stores only that derivative. Browser tests reduced 4032×3024 to 620×465, then to 446×335 with default pins. Increasing CSS size cannot recover the discarded detail.

**Resolution.** Keep a clean, resolution-aware source separate from a lightweight preview. Store normalized or source-space pins and make the preview conversion explicit. Use the best suitable source for final correction, PNG and future OCR. Enforce a pixel budget, disclose reductions and reject unsupported dimensions.

**Regression risk.** One 4032×3024 RGBA buffer alone needs about 46.5 MiB. Avoid simultaneous full-size copies on phones. Check portrait orientation, extreme aspect ratios, memory use and pin alignment after resize.

### H8 · High · The quality report and workflow imply unearned success

**Where and why.** `index.html:56–67,99,139–159`, `app.js:340–362`, `style.css:289–292,469–479` — the first two steps are always done and Rectify is always active. The dot, ring color, invertibility and warp labels are fixed. The initial 98% becomes 98 above 80,000 output pixels, 94 above 35,000 up to 80,000, otherwise 88. No image content enters the score. Bilinear sampling is implemented, but a method label cannot establish success.

**Evidence.** A blank white PNG and a striped PNG of the same dimensions each scored 98%. A smaller blank image scored 88%.

**Resolution.** Drive progress and actions from actual state, distinguishing sample use, adjustments, processing, errors and completed outputs. Treat extraction as optional for PNG. Evaluate the clean rectified page at a controlled analysis scale. Measure edge sharpness, light distribution and clipping, luminance spread and useful source resolution. Flag blank or insufficient-content pages separately. Explain each metric and recommend an action such as refocusing or moving away from glare. Withhold a composite until calibrated.

**Regression risk.** Blank margins, sparse notes and textured backgrounds confound simple thresholds. Compare matched sharp/blurred, bright/dim and blank/text fixtures. A failed warp must leave no positive quality claim.

### H9 · High · An older load can replace a newer document

**Where and why.** `app.js:51–85,125–150` — sample and upload callbacks share writable state. FileReader and both image decodes lack error handling and an indication of which request is current. A controlled callback test completed a 200 px-wide load before an earlier 100 px-wide one. The source reverted to 100 px.

**Resolution.** Issue a request ID before starting any sample or file load. Ignore stale completions and failures at every asynchronous boundary. Validate decoded dimensions, handle read/decode errors and release temporary resources. Tie any future OCR job to the same document and crop revision.

**Regression risk.** Revoking a URL prematurely can break a pending decode. Test sample → upload, upload A → B, corrupt files, same-file retry and cancellation while keeping any retained previous result clearly identified.

## Interaction, rendering and maintenance

| ID and severity | Affected code and root cause | Proposed resolution | Regression risk and test |
| --- | --- | --- | --- |
| M1 · Medium | `app.js:365–395` tracks only a pin index. There is no pointer ownership, cancel or lost-capture cleanup. A synthetic move after cancellation still moved TL to (80,80). | Track one pointer ID, choose the nearest pin in CSS pixels and handle up, cancel and lost capture with one idempotent cleanup path. Restore the prior selection on cancellation. | A normal release also loses capture. Verify one correction per completed drag, two fingers, off-canvas release and app switching. |
| M2 · Medium | `app.js:11–30,159–184,289–328,383–386` mixes width/height boundaries with pixel indices. The strict sampler guard excludes the last row and column even though neighbors are clamped. Skipped pixels stay transparent and sampled alpha is forced to 255. | Adopt one convention across pins, grid, dimensions and mapping. For center coordinates, span 0 through W−1 and H−1 and count both endpoints. Handle numerical edge tolerance and define a white-paper or alpha-preserving policy. | A 100×80 opaque full-frame fixture left 179 transparent pixels. Check all borders, transparent input and exact identity dimensions. |
| M3 · Medium | `app.js:51–85,125–149,283–333,409–416` repeats data URL encoding, decoding and canvas readback. Each pixel creates coordinate and RGB arrays. The grid toggle repeats the entire synchronous warp. | Cache clean source pixels and the latest valid inverse. Redraw only the overlay when toggled. Use blobs for PNG. Profile high-resolution processing before choosing chunked rows or a worker. | Stale caches can mix documents. Compare output pixels, count warps per toggle and measure interaction latency and memory on a phone. No timing benchmark was run. |
| M4 · Medium | `index.html:5,26–33,67,75–103,126–129` and `style.css:315–321` restrict zoom, apply grab styling and touch suppression to every canvas and offer pointer-only pin editing. The arrow has a title but little visible guidance. Errors lack live announcements. | Restore zoom and scrolling. Restrict gesture handling to editing, add labeled keyboard/numeric pin controls, visible focus, descriptive canvas summaries, a named Rectify action, current-view semantics and announced errors. | Verify keyboard-only completion, screen-reader order, 200% zoom and touch scrolling outside active editing. |
| M5 · Medium | `style.css:34–49,125–129,207–217,260–266,352–364,497–543` caps main content at 1280 px next to a 240 px sidebar. Space-between distributes the brand, menu and footer vertically. The single breakpoint stacks the dashboard while preserving the horizontal header and stepper. | Keep navigation under the brand and push only the footer down. Let the workspace expand with bounded reading widths. Use shrinkable grid tracks and earlier wrapping. On phones lead with corner editing, then switch to results with accessible preview, text and quality views as each becomes functional. | Check the measured widths below, narrow landscape, long matrix rows and focus retention across view changes. Avoid stretching the bitmap to fill a wide card. |
| M6 · Medium | `app.js:418–435` reports “Copied!” before the clipboard promise resolves. Overlapping timers can restore the wrong label. | Await the write, handle unsupported or rejected access, offer selectable text and reset a single feedback timer per button. | Try denied access, rapid clicks and a local-file launch. No real clipboard write was performed in this audit. |
| L1 · Low | `app.js:41–48,63–82,413,420`, `math.js:2`, `index.html:6–21,181–183` retain throwaway initial pins, DocuLens labels and a missing explicit HTML end tag. The browser can infer the end tag. The initial pins are overwritten on load but reachable by early pointer events. | Initialize editing only after decode, consolidate branding as Perspectra in the title, sidebar, summaries and filename, and close the document explicitly. Reuse the current tagline and product statement. | Preserve IDs, script order, same-file reloading and the sample startup path. Keep the two unused status IDs if wiring them to actual state. |

## Verification record

### Local browser checks

Brave on Windows loaded the unchanged files via a temporary loopback server. A same-origin test page resized an iframe, selected the log, dispatched synthetic pointer events and supplied generated PNG files through the upload handler. Pointer capture was stubbed for synthetic events. The temporary server was stopped. The following values are CSS pixels, rounded where appropriate.

| Frame width | Document scroll width | Main right edge | Menu top | Stepper visible / content |
| ---: | ---: | ---: | ---: | ---: |
| 320 | 371 | 306 | 12 | 273 / 502 |
| 390 | 376 | 376 | 12 | 343 / 502 |
| 768 | 755 | 755 | 13 | 721 / 721 |
| 901 | 951 | 951 | 406 | 653 / 653 |
| 1024 | 1010 | 1010 | 406 | 712 / 712 |
| 1440 | 1440 | 1440 | 627 | 1142 / 1142 |
| 2560 | 2560 | 1520 | 627 | 1222 / 1222 |

Frames were 844 px tall up to 1024 px wide and 1350 px tall thereafter. Scrollbars reduce available width. The full page overflowed at 320 and 901. At 390 the stepper scrolled internally. At 2560 the layout left 1040 px to the right of the main panel. These are desktop browser measurements at constrained widths. Physical touch devices, other engines, assistive technologies and actual file saving remain untested.

### Reproducible math and controller checks

Node.js 24.18.0 ran both scripts in memory. `node --check RectifyLA/math.js` and `node --check RectifyLA/app.js` each exited 0. DOM and canvas substitutes were used for listener counts, controlled callback order and the opaque edge fixture. The browser checks above used real canvas rendering. No test framework was installed.

| Fixture | Actual result |
| --- | --- |
| 300×200 identity rectangle | det(H) = 1. Maximum forward and inverse corner errors both 0. |
| Pivot swap, 2y = 4 and x + y = 3 | Returned (1, 2). |
| Built-in pins (95,55), (375,35), (425,315), (50,295) to (0,0), (376,0), (376,284), (0,284) | det(H) = 3.7394452735632706. Maximum Euclidean corner errors 5.68 × 10⁻¹⁴ px forward and 1.17 × 10⁻¹³ px inverse. Browser output 376×284. |
| Duplicate first pair and three collinear points, tested separately | Both raised the same collinearity error. Rejection worked. Diagnosis needs refinement. |
| Opaque 100×80 source with corners (0,0), (100,0), (100,80), (0,80) | 179 transparent pixels, exactly one row plus one column minus their intersection. Using (99,79) as the opposite endpoint instead yielded a 99×79 output. |

To repeat the main failure, load the sample, save the displayed H for comparison, then drag TL onto TR and release. Check the error, success label, matrix and enabled download together. To repeat the precision test, apply `transformPoint` to each sample pin using first the returned H and then H rounded entrywise to three decimals. Compare each result with its destination using Euclidean distance.

## Exam alignment and implementation checklist

The exam brief, sections II and IV–VII, assigns 25 points to mathematical accuracy and understanding, 20 to functionality, 20 to application and creativity, 15 to code organization and 20 to documentation. Image transformation is an eligible application. The brief requires a short execution guide and at least two explained sample computations in the project PDF. The internal target is 18 December. The brief lists 20 December 2026 for submission.

The current app demonstrates manual matrix operations, linear systems, elimination and inverse image mapping. It exports PNG and copies math. OCR, an editable text view, editable document export and study tools are product goals beyond the exam’s stated requirements. The mockup’s scores and extra navigation are illustrative. Only add destinations backed by working features.

### Completed in this pass

- [x] Inventory the workspace, read all four files and compare the references and exam brief.
- [x] Trace initialization, listener ownership, IDs, image processing and mathematical operations.
- [x] Check valid and invalid fixtures, reproduce stale output, inspect quality claims and measure responsive layouts.
- [x] Record severity, evidence, root causes, proposed resolutions and regression risks.

### Phase 1 implementation checklist

15 December 2026. The original findings above remain as the baseline. See [README](../../README.md) for the module map, processing limits and test instructions.

- [x] Preserve the Studio, sample, upload, grid, inspector, log, copy and PNG flows. Switch to one module bootstrap. Remove the original two scripts after browser verification.
- [x] Protect revisions and outputs (H1, H9, M1, M6). Reject stale loads and PNG completions, handle pointer cancellation and guard manual edits. Await clipboard writes.
- [x] Harden geometry and sampling (H2, H3, M2). Test singular and crossed input, a valid zero-h₃₃ case, inverse residuals, identity borders and an independent interior color.
- [x] Make the computation reproducible (H4–H6). Record and replay the actual elimination steps, copy full precision, evaluate the local Jacobian and project the sample as one page.
- [x] Separate preview and working resolution, cache source pixels, use PNG blobs, derive workflow status and replace area-only scoring with measured heuristics (H7, H8, M3). Restore zoom and restrict gesture interception to the input canvas (part of M4).
- [x] Verify 20 Node tests and 19 Brave browser checks. The browser tests use synthetic pointer events, a test clipboard and intercepted download clicks. PNG encoding and decoding use real browser APIs.

### Phase 1.1 stabilization and regression review

15 December 2026. The findings below refer to the Phase 1 verification report. The earlier audit above remains a historical snapshot.

- [x] Keep the validation banner and output footer space stable during a repair drag. Verify the same source Y after a one-pixel horizontal motion, exact recovery in the browser test and rollback on cancellation.
- [x] Apply the original grab offset through the final pointer release, including releases with no intermediate move. A stationary offset click leaves the pin unchanged.
- [x] Check all six distances, effective thickness, corner height and usable area in the working image. The 0.1 px striped selection now clears all derived results and disables export.
- [x] Size the destination from working pixels. Suppress percentages on tiny images and the tested dense noise and stripe fixtures. The [run guide](../../README.md) describes the heuristics and limits.
- [x] Validate dimensions, scale the entire augmented row, record each division and replay the logged operations. Check intermediate values and solution residuals. Balance rows for inversion and check both identity products. See [numerical limits](MATHEMATICS.md#supported-numerical-limits).
- [x] Reset stale clipboard feedback on retry or document change, ignore late failures and allow existing controls to wrap at 320 px.

| Verification | Observed outcome |
| --- | --- |
| Node.js 24.18.0 | 29 of 29 tests passed, including extreme exponents, finite inaccurate solutions, near-singular inverses and malformed matrices. |
| Brave on Windows | 32 of 32 browser checks passed twice. PNG encoding and decoding used real browser APIs. Clipboard and disk writes were intercepted. |
| Native mouse | After a folded crop, dragging back to the visible corner placed TL at (95,54) against the original (95,55). The previous recovery missed by about 105 source pixels vertically. |
| Additional seeded checks run in memory | 10,000 valid projective maps, 50,000 interior points, maximum forward error below 3.5 × 10⁻¹¹ px. Both solve and inversion rejected all 5,000 singular integer fixtures. Independent bilinear calculations matched all 606,550 tested RGB pixels. |

**No remaining blocker was reproduced in the Phase 1.1 checks.** The quality estimate still needs calibration on real pages. The tests do not establish physical touch behavior, permission handling by the operating system or performance on resource-constrained phones. No Phase 2 work was started.

### Remaining work at the end of Phase 1.1

1. [ ] **Validate on real devices.** Profile large images and calibrate the quality estimates on varied documents. Test touchscreen capture, clipboard permissions, disk saving, mobile memory and other browser engines.
2. [ ] **Adapt the interface** in a later pass (M4, M5). Add keyboard pin editing and interactive step navigation. Retest all seven widths, physical touch, keyboard, screen readers and zoom.
3. [ ] **Add editable extraction and export** in a later pass. Pin and acknowledge Tesseract.js and its worker, core and language data if used. Document any DOCX dependency and network requirements. Verify recognition, cancellation, editing and exported text in a document reader. Keep PNG available if OCR fails.
4. [ ] **Prepare exam evidence.** Include source, run guide, dependency and source acknowledgments, screenshots and a PDF covering title and members, introduction, objectives, mathematics, methodology, demonstration, sample computations, conclusion and references. Confirm each member can explain the implementation.

## Phase 3 Studio and Math Explorer

- [x] Repair test imports, the browser frame URL and current documentation links after the original folder rename. The original two Node suites failed to resolve their imports. All 29 original tests passed after the path fix.
- [x] Replace the old shell with responsive cards, a branded sidebar and phone navigation, SVG controls, a five-step progress indicator, independent scrolling logs and collapsible matrix previews. Display only implemented destinations.
- [x] Add keyboard coordinates, reset, comparison and an enlarged clean result. Preserve pixel-center conversion, pointer ownership, offsets and cancellation. Keep `math.js` and `geometry.js` byte-for-byte identical. The sample retains its original pins and 377 × 285 output.
- [x] Reuse the analyzer’s measured contributions for brightness, contrast and edge detail. Suppress percentages on unrated images. Keep the scoring thresholds and computation intact.
- [x] Add local English OCR with progress, cancellation, retry, an editable plain-text result, copy and TXT export. Protect edits and reject stale jobs. See [dependencies](../../README.md#dependencies).
- [x] Exercise the required widths and three extra widths. Add new regressions for stale corrections, cancelled recognition and failed re-extraction.
- [ ] Repeat both browser suites after the final refinements. Check real touch, permission prompts, saved files, other engines, screen readers and larger classroom photos on mobile hardware.

| Check | Evidence |
| --- | --- |
| Node.js 24.18.0 | 32 tests passed. This includes the original 29, extended quality assertions and three new asynchronous state tests. |
| Brave on Windows, first pass | All 32 existing browser checks passed. A native mouse drag moved a pin in a 390 px frame. Clipboard and file saving were intercepted in tests. |
| Responsive checks in Brave | Passed at 360, 390, 768, 1024, 1440 and 1920 CSS pixels, plus 320, 861 and 1280. Checks included viewport overflow, panel placement, controls, coordinates, reset, compare, enlargement, phone tabs and internal matrix scrolling. |
| OCR and TXT in Brave | Cancellation, sample recognition, editing, intercepted copy, UTF-8 blob text and clear passed. The OCR engine read “Linear Algebra” but misread some body text and matrix entries. Review is necessary. |
| Follow-up | Visual inspection found a tablet sidebar scrollbar and full-width bars despite lower numeric percentages. Corrected the artwork margins and bar selector. Also refined pending and invalid states, grid arrows and mobile result spacing. Added browser assertions for sidebar overflow, the bars and blank-page failure. Browser access was lost before rerunning these changes. Both bundled WebAssembly variants returned empty text on a blank image in a separate Node check. |
