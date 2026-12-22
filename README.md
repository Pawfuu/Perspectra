<div id="top"></div>

<div align="center">
<img width="2172" height="724" alt="Perspectra_ See Beyond the Page" src="https://github.com/user-attachments/assets/cc309755-f73d-4963-83f7-31ba1577d726" />

<p>
  <strong>Transform photographed notes into clearer, editable learning materials while exploring the mathematics behind perspective correction.</strong>
</p>

<p>
  <strong>Perspectra · MATH 018 — Linear Algebra, Long Examination 2</strong><br>
</p>

<a href="#about"><img src="https://img.shields.io/badge/ABOUT-Overview-2563EB?style=for-the-badge" alt="Jump to About the Project" /></a>
<a href="#features"><img src="https://img.shields.io/badge/FEATURES-Explore-7C3AED?style=for-the-badge" alt="Jump to Features" /></a>
<a href="#demo"><img src="https://img.shields.io/badge/DEMO-Open%20Site-E67E22?style=for-the-badge" alt="Jump to Live Demo" /></a>
<a href="#installation"><img src="https://img.shields.io/badge/INSTALLATION-Get%20Started-16A34A?style=for-the-badge" alt="Jump to Installation" /></a>
<a href="#previews"><img src="https://img.shields.io/badge/PREVIEWS-Screenshots-DC3545?style=for-the-badge" alt="Jump to Previews" /></a>

</div>

---

> [!TIP]
> **Try it on your phone.** Scan the QR code in the banner or visit the [link](https://perspectra-ten.vercel.app/).
<div id="about"></div>

## 🚀 About the Project

**Perspectra** is a mobile-friendly, browser-based application built for **MATH 018 — Linear Algebra, Long Examination 2**. Users photograph or upload a document at an angle, place four corner pins around the page, and rectify it with a projective transformation. They can inspect the actual calculations, evaluate the document's image quality, and extract editable English text using OCR.

Unlike an ordinary scanner workflow, Perspectra makes the mathematics **visible, reproducible, and explainable**. The application implements its own matrix and geometry operations rather than relying on an external math or graphics library.

> [!NOTE]
> This is an academic project and a document-processing tool, not a guarantee of perfect restoration or transcription. The OCR output and document quality estimates should be checked, especially for small print and mathematical notation.

### 🎯 Problem Statement

Students commonly keep notes, handouts, and whiteboards as photographs. Perspective distortion, limited resolution, shadows, and blur can make these images difficult to read, while photographed text cannot be edited directly. Traditional scanning interfaces rarely explain how the mathematical correction works.

Perspectra addresses three practical needs:

- **Correct photographed documents:** Convert a selected quadrilateral into a rectangular image using a manually implemented homography.
- **Understand the transformation:** Reveal Gaussian elimination, matrix inversion, homogeneous coordinates, and actual intermediate calculations.
- **Reuse study material:** Analyze image quality and turn printed text into an editable document, while keeping the user responsible for verifying OCR mistakes.



> [!IMPORTANT]
> **Intended users:** Students working with photographed lecture notes, handouts, textbook extracts, classroom whiteboards, and other planar printed documents. The workflow is suitable for demonstrations of projective geometry and numerical methods.

---

<div id="features"></div>

## ✨ Key Features

### 📷 Document Studio — Capture and Rectify

> [!CAUTION]
> The **quality score is a heuristic estimate**, not a measured OCR accuracy percentage. A noisy or highly textured document may still fool image statistics. An *unrated* document can remain exportable when its geometry is valid.

| Feature | Description |
| :--- | :--- |
| **Photo upload and built-in sample** | Upload an image or load the generated sample in the demonstration page. |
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

### 🔎 OCR Editor — Extract, Correct, and Export

| Feature | Description |
| :--- | :--- |
| **Four recognition layouts** | Printed notes, single column, receipt/table, and sparse text. |
| **Local English OCR** | Tesseract.js loads its worker, WebAssembly, and English language model on demand. |
| **Editable recognition output** | Compare extracted text against the rectified page and manually correct mistakes. |
| **Basic formatting** | Apply bold, italic, and underline to selected text where supported by the browser. |
| **Copy and text export** | Copy text, download TXT, or export editable DOCX with basic inline formatting. |
| **Edit protection** | Confirm before re-extraction replaces manual corrections. |
---

<div id="previews"></div>

---

<div id="tech-stack"></div>

## 🧰 Tech Stack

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

**QR code:** The banner contains a QR code for the listed Vercel URL.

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

### References

- [MDN — Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [MDN — Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)
- [Tesseract.js](https://github.com/naptha/tesseract.js)
- [Vercel documentation](https://vercel.com/docs)


<div align="center">

**Perspectra — See beyond the page.**  
<em>Capture. Rectify. Extract. Learn.</em>

<a href="#top">Back to top ↑</a>

</div>
