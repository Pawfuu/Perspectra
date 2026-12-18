# OCR distribution

Perspectra includes selected files from the npm archives for Tesseract.js 6.0.1, tesseract.js-core 6.0.0 and @tesseract.js-data/eng 1.0.0. See the [dependency table](../../../README.md#dependencies) for the file selection, sources and license links. Use the English files only for optical character recognition.

**Local modification to tesseract.esm.min.js** (2026-12-18). In the browser worker factory, Perspectra inserted `if(t.onWorker)t.onWorker(r);` just before the native worker is returned. This optional callback exposes the handle before asynchronous initialization so cancellation, startup failures and timeouts can terminate it. The worker script, core and model are unchanged. When replacing the bundle, retain equivalent startup access and run the stalled-worker check in `tests/ocr.html`.

The English package lists Balearica as author, Balearica and jeromewu as contributors, and MIT as the package license. The upstream [Tesseract project](https://github.com/tesseract-ocr/tesseract) and its [trained models](https://github.com/tesseract-ocr/tessdata_best) use the Apache License 2.0 included here. The browser bundles include the additional third-party notices in the two LICENSE.txt files.

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
