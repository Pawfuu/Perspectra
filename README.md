<div id="top"></div>

<div align="center">

<img src="Perspectra/docs/assets/perspectra-banner.png" width="100%" alt="Perspectra — See beyond the page. Capture, Rectify, Extract, Learn. Scan the QR code to open the linked web deployment." />

<p>
  <strong>A browser-based document rectification, quality analysis, OCR, and Linear Algebra learning studio.</strong><br>
  Transform photographed notes into clearer, editable learning materials while exploring the mathematics behind perspective correction.
</p>

<p>
  <strong>Perspectra · MATH 018 — Linear Algebra, Long Examination 2</strong><br>
  <em>See beyond the page. &bull; Capture. Rectify. Extract. Learn.</em>
</p>

<a href="#about"><img src="https://img.shields.io/badge/ABOUT-Overview-2563EB?style=for-the-badge" alt="Jump to About the Project" /></a>
<a href="#features"><img src="https://img.shields.io/badge/FEATURES-Explore-7C3AED?style=for-the-badge" alt="Jump to Features" /></a>
<a href="#demo"><img src="https://img.shields.io/badge/DEMO-Open%20Site-E67E22?style=for-the-badge" alt="Jump to Live Demo" /></a>
<a href="#installation"><img src="https://img.shields.io/badge/INSTALLATION-Get%20Started-16A34A?style=for-the-badge" alt="Jump to Installation" /></a>
<a href="#previews"><img src="https://img.shields.io/badge/PREVIEWS-Screenshots-DC3545?style=for-the-badge" alt="Jump to Previews" /></a>

</div>

---

> [!TIP]
> **Try it on your phone.** Scan the QR code in the banner or visit the [deployment URL currently listed on the repository](https://perspectra-ten.vercel.app/). **Verify the URL on your phone before distributing the README**; the QR encodes that address, but its availability has not been independently confirmed.

<div id="about"></div>

## 🚀 About the Project

**Perspectra** is a mobile-friendly, browser-based application built for **MATH 018 — Linear Algebra, Long Examination 2**. Users photograph a document at an angle, place four corner pins around the page, and rectify it with a projective transformation. They can inspect the actual calculations, evaluate the document's image quality, and extract editable English text using OCR.

Unlike an ordinary scanner workflow, Perspectra makes the mathematics **visible, reproducible, and explainable**. The application implements its own matrix and geometry operations rather than relying on an external math or graphics library.

> [!NOTE]
> This is an academic project and a document-processing tool, not a guarantee of perfect restoration or transcription. The OCR output and document quality estimates should be checked, especially for small print and mathematical notation.

### 🎯 Problem Statement

Students commonly keep notes, handouts, and whiteboards as photographs. Perspective distortion, limited resolution, shadows, and blur can make these images difficult to read, while photographed text cannot be edited directly. Traditional scanning interfaces rarely explain how the mathematical correction works.

Perspectra addresses three practical needs:

- **Correct photographed documents:** Convert a selected quadrilateral into a rectangular image using a manually implemented homography.
- **Understand the transformation:** Reveal Gaussian elimination, matrix inversion, homogeneous coordinates, and actual intermediate calculations.
- **Reuse study material:** Analyze image quality and turn printed text into an editable document, while keeping the user responsible for verifying OCR mistakes.

### 💡 The Solution

Perspectra connects document capture to learning and editing in one browser-based workflow:

`Upload → Adjust 4 corners → Rectify → Inspect math & quality → Extract text → Export`

> [!IMPORTANT]
> **Intended users:** Students working with photographed lecture notes, handouts, textbook extracts, classroom whiteboards, and other planar printed documents. The workflow is suitable for demonstrations of projective geometry and numerical methods.

---

<div id="features"></div>

## ✨ Key Features

### 📷 Document Studio — Capture and Rectify

| Feature | Description |
| :--- | :--- |
| **Photo upload and built-in sample** | Upload an image or load the generated MATH 018 demonstration page. |
| **Four adjustable corners** | Position TL, TR, BR, and BL pins; reset the selection or enter precise pixel coordinates. |
| **Perspective correction** | Construct a 3×3 homography and rectify the page through inverse pixel mapping and bilinear interpolation. |
| **Geometry safeguards** | Reject folded, crossed, collapsed, or otherwise unusable selections before exporting. |
| **Before/after comparison** | Compare the clean original with the rectified output, without exporting UI overlays. |
| **PNG download** | Save the corrected raster image independently of OCR. |

### 🧮 Math Explorer — See the Linear Algebra

| Feature | Description |
| :--- | :--- |
| **Homography inspector** | Display the current source/destination correspondences and transformation matrices. |
| **Gaussian elimination walkthrough** | Step through pivot selection, row operations, elimination, and back-substitution. |
| **Determinant and inverse** | Inspect the determinant, inverse homography, and numerical verification. |
| **Local basis visualization** | Explore the locally transformed basis directions, accounting for homogeneous division. |
| **Computation export** | Copy the full-precision calculation or save `Perspectra-Computation.txt`. |

### 📊 Document Quality Analyzer — Evaluate the Scan

| Measurement | What it helps assess |
| :--- | :--- |
| **Sharpness and edge detail** | Whether useful page features appear sufficiently distinct; noise can distort this estimate. |
| **Brightness and lighting** | Exposure and uneven illumination across the selected page. |
| **Contrast** | Global or local separation of image intensities. |
| **Effective resolution** | Available source detail relative to the selected crop and output. |
| **Noise** | High-frequency image variation that may not represent readable text. |
| **Crop suitability** | Whether severe stretching, weak content, or insufficient source detail warrants withholding the score. |
| **Recommendations** | Actionable suggestions based on the actual measurements, not a fixed success badge. |

> [!CAUTION]
> The **quality score is a heuristic estimate**, not a measured OCR accuracy percentage. A noisy or highly textured document may still fool image statistics. An *unrated* document can remain exportable when its geometry is valid.

### 🔎 OCR Editor — Extract, Correct, and Export

| Feature | Description |
| :--- | :--- |
| **Four recognition layouts** | Printed notes, single column, receipt/table, and sparse text. |
| **Local English OCR** | Tesseract.js loads its worker, WebAssembly, and English language model on demand. |
| **Editable recognition output** | Compare extracted text against the rectified page and manually correct mistakes. |
| **Basic formatting** | Apply bold, italic, and underline to selected text where supported by the browser. |
| **Copy and text export** | Copy text, download TXT, or export editable DOCX with basic inline formatting. |
| **Edit protection** | Confirm before re-extraction replaces manual corrections. |

### 📱 Responsive Experience

Perspectra provides six navigable views: **Home**, **Document Studio**, **Math Explorer**, **Quality Analyzer**, **OCR Editor**, and **Help**. The active document, crop, calculations, and text remain shared as users switch views in the same tab. The workspace adapts from three columns on wide desktops to a single-task mobile flow.

---

<div id="previews"></div>

## 🎥 Feature Demonstrations & Previews

### Document Studio — Working sample

<div align="center">
  <img src="Perspectra/docs/assets/document-studio-sample.webp" width="100%" alt="A Perspectra sample showing corner selection, the rectified Linear Algebra page, editable OCR, and the quality inspector." />
  <br><sub>Screenshot supplied from the project's sample-document workflow. OCR characters are not guaranteed accurate.</sub>
</div>

### Other screens

| View | What to capture for the final README |
| :--- | :--- |
| **Math Explorer** | Actual 8×9 augmented system and recorded elimination steps. |
| **Quality Analyzer** | Measured sharpness, brightness, contrast, noise, resolution, and improvement suggestions. |
| **OCR Editor** | Printed-document recognition side by side with corrected text. |
| **Mobile view** | Upload, corner adjustment, review tabs, and export. |

<!-- Replace this comment with real screenshots/GIFs once they have been captured and reviewed.
     Avoid including receipts, personal identifiers, or uploaded private documents. -->

---

<div id="tech-stack"></div>

## 🧰 Tech Stack

### 🔵 Core Technologies

| Technology | Usage |
| :--- | :--- |
| **Vanilla HTML5, CSS3, JavaScript (ES modules)** | Interface, responsive views, state management, and application workflow. |
| **HTML Canvas API** | Image decoding, pixel buffers, overlays, and rectified raster output. |
| **Custom Linear Algebra engine** | Homography, normalization, Gaussian elimination, determinant, inverse, and numerical verification. |
| **Custom image-processing code** | Inverse pixel mapping, bilinear interpolation, geometry checks, and quality measurements. |
| **Vercel** | Static production hosting from a built `dist/` directory. |

### 🔍 Included OCR Dependency

| Pinned package | Purpose and attribution |
| :--- | :--- |
| [Tesseract.js 6.0.1](https://www.npmjs.com/package/tesseract.js/v/6.0.1) | Browser OCR bundle and worker; [license](Perspectra/vendor/tesseract/LICENSE.md), [bundle notices](Perspectra/vendor/tesseract/tesseract.min.js.LICENSE.txt), [worker notices](Perspectra/vendor/tesseract/worker.min.js.LICENSE.txt). |
| [tesseract.js-core 6.0.0](https://www.npmjs.com/package/tesseract.js-core/v/6.0.0) | LSTM and SIMD LSTM WebAssembly; [license](Perspectra/vendor/tesseract/LICENSE). |
| [@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0) | Local English language model; [notices](Perspectra/vendor/tesseract/NOTICE.md). |

**No cloud database, backend server, or AI API key is needed for the core application.** The bundled OCR runtime is approximately 11 MB and is loaded when recognition is requested. All mathematical operations and pixel mapping remain implemented in the project's own JavaScript.

---

<div id="installation"></div>

## 🛠️ Local Setup & Installation

**Prerequisites:** A recent browser and a local HTTP server. Python 3 or VS Code Live Server is sufficient for development. Opening `index.html` through `file://` can prevent JavaScript modules and OCR workers from loading.

### Step 1 — Clone the Repository

```bash
git clone https://github.com/Pawfuu/Perspectra.git
cd Perspectra
```

### Step 2 — Run the Application

```bash
cd Perspectra
python -m http.server 5500 --bind 127.0.0.1
```

Open **[http://127.0.0.1:5500/](http://127.0.0.1:5500/)**. On Windows, `py -m http.server 5500 --bind 127.0.0.1` can be used instead. Press `Ctrl+C` to stop the server.

With VS Code **Live Server**, open `Perspectra/index.html` and use the address shown by the extension.

### Step 3 — Use the Document Studio

1. Choose **Open Document Studio** or **Upload photo**.
2. Adjust the four corners in order: top-left, top-right, bottom-right, bottom-left.
3. Click **Rectify document**, then compare the corrected image with the original.
4. Open **Math Explorer** or **Quality Analyzer** to inspect the result.
5. Open **OCR Editor**, select a recognition layout, and click **Extract text**.
6. Correct the text and download **PNG**, **TXT**, **DOCX**, or the computation report as needed.

> [!NOTE]
> OCR confidence describes what the recognition engine believes it found; it does **not** guarantee correct text. Verify prices, equations, numbers, tables, and handwriting carefully. Work is kept in browser memory, so export changes before refreshing.

### Step 4 — Run Tests (Optional for Everyday Use)

With **Node.js 24** installed, from the repository root:

```bash
npm --prefix Perspectra test
```

Browser test pages are separate. See [testing documentation](Perspectra/docs/TESTING.md) for the instructions and recorded results. Tests do not need to be deployed to the public website.

---

<div id="demo"></div>

## 🌐 Live Demo

The GitHub repository currently advertises the following Vercel address. **Confirm that it loads successfully before sharing it publicly.**

| Destination | Link |
| :--- | :--- |
| 🌍 **Perspectra web app** | [https://perspectra-ten.vercel.app/](https://perspectra-ten.vercel.app/) |
| 🧮 **Math Explorer** | [Open Math Explorer](https://perspectra-ten.vercel.app/#math-log) |
| 📊 **Quality Analyzer** | [Open Quality Analyzer](https://perspectra-ten.vercel.app/#quality) |
| 🔎 **OCR Editor** | [Open OCR Editor](https://perspectra-ten.vercel.app/#ocr) |
| 📁 **Source repository** | [github.com/Pawfuu/Perspectra](https://github.com/Pawfuu/Perspectra) |

**QR code:** The banner contains a QR code for the listed Vercel URL. If the production URL changes, regenerate the banner with the included script:

```bash
python -m pip install pillow qrcode
python Perspectra/tools/generate_banner.py --url https://YOUR-VERIFIED-DEPLOYMENT-URL/
```

Test the QR on your phone after updating the image and before committing it.

### Deploying to Vercel

This repository uses the following settings:

| Setting | Value |
| :--- | :--- |
| Git repository | `Pawfuu/Perspectra` |
| Production branch | `main` |
| Framework preset | `Other` |
| Root directory | `Perspectra` |
| Build command | `npm run build` (defined in project configuration) |
| Output directory | `dist` |

The build copies `index.html`, `style.css`, `js/`, and `vendor/` into `dist/`. Tests, docs, fixtures, and source package metadata are not part of the published site. See [`Perspectra/vercel.json`](Perspectra/vercel.json) for the project's build configuration.

---

<div id="mathematics"></div>

## 🧠 Mathematics Behind Perspectra

A projective homography relates a source point \((x,y)\) to a destination point \((u,v)\):

$$
\begin{bmatrix}u'\\v'\\w'\end{bmatrix}
=
\underbrace{\begin{bmatrix}
h_{11}&h_{12}&h_{13}\\
h_{21}&h_{22}&h_{23}\\
h_{31}&h_{32}&h_{33}
\end{bmatrix}}_{H}
\begin{bmatrix}x\\y\\1\end{bmatrix},
\qquad u=\frac{u'}{w'},\;v=\frac{v'}{w'}.
$$

Four valid point correspondences yield eight constraints. Perspectra constructs the corresponding linear system, applies coordinate normalization, and solves it using **Gaussian elimination with partial pivoting**. It computes the determinant and inverse, then uses \(H^{-1}\) for destination-to-source pixel mapping with **bilinear interpolation**.

**What the Math Explorer exposes:** input correspondences, normalization matrices, augmented equations, pivot choices, row operations, triangular system, back-substitution, homography, inverse, and reprojection checks. Display rounding does not replace full-precision calculations.

For the complete derivations and numerical limitations, read [MATHEMATICS.md](Perspectra/docs/MATHEMATICS.md).

---

<div id="documentation"></div>

## 📚 Verification & Developer Documentation

| Document | What it contains |
| :--- | :--- |
| [Architecture](Perspectra/docs/ARCHITECTURE.md) | Module boundaries, state, rendering, and asynchronous operations. |
| [Mathematics](Perspectra/docs/MATHEMATICS.md) | Equations, transformations, sampling, and numerical limits. |
| [Quality analysis](Perspectra/docs/QUALITY_ANALYSIS.md) | Image measurements, weighting, calibration, and recommendations. |
| [OCR](Perspectra/docs/OCR.md) | Recognition experiments, worker lifecycle, layouts, and limitations. |
| [Audit](Perspectra/docs/AUDIT.md) | Earlier defects, causes, and verified fixes. |
| [Changelog](Perspectra/docs/CHANGELOG.md) | Development milestones and updates. |
| [Testing & freeze results](Perspectra/docs/TESTING.md) | Executed test suites, outcomes, and outstanding coverage. |
| [MATH 018 report guide](Perspectra/docs/PROJECT_REPORT_GUIDE.md) | Suggested examination evidence and sample computations. |

> [!IMPORTANT]
> Source code, automated tests, and technical documentation are retained in GitHub for reproducibility. The production build intentionally excludes development-only materials.

---

<div id="limitations"></div>

## ⚠️ Known Limitations & Processing Limits

- **OCR:** Handwriting, mathematical notation, real tables, and multi-column layouts can be misrecognized. Editable DOCX exports preserve basic paragraphs, tabs, and inline formatting, **not** faithful original page layouts or native Word equation objects.
- **Quality rating:** A weighted heuristic, not a measure of OCR accuracy or a guarantee of readability. The analyzer may withhold its rating for weak structure, noise, insufficient detail, or severe stretching.
- **Perspective correction:** Assumes a planar document with a valid selected quadrilateral. It cannot recover detail already lost to blur, poor capture resolution, or excessive enlargement.
- **Resolution:** Preview longest side ≤ 620 px. Working and output buffers have a 4096 px side cap and 4,000,000-pixel cap each. Exported dimensions may exceed the effective detail in a selected crop.
- **Performance:** Image decoding and rectification can use considerable memory or block the main thread on slower phones.
- **Storage:** Uploaded documents and manual edits are not permanently stored by the app. Download your results before refreshing or closing the tab.

---

<div id="credits"></div>

## 👥 Project Information & Acknowledgments

**Project:** Perspectra — See beyond the page.  
**Course:** MATH 018 — Linear Algebra, Long Examination 2  
**Source:** [Pawfuu/Perspectra](https://github.com/Pawfuu/Perspectra)

### References

- [MDN — Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [MDN — Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)
- [Tesseract.js](https://github.com/naptha/tesseract.js)
- [Vercel documentation](https://vercel.com/docs)

All external dependencies and licenses are acknowledged in the repository. This README documents the application described in the supplied project notes; verify the deployed build and update its screenshots and links as the implementation changes.

---

<div align="center">

**Perspectra — See beyond the page.**  
<em>Capture. Rectify. Extract. Learn.</em>

<a href="#top">Back to top ↑</a>

</div>
