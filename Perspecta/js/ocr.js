import { currentResultGuard } from "./state.js";
import { recognitionPage, normalizeLighting, enlargePrint } from "./ocr-image.js";
import { readPage, preferRetry } from "./ocr-layout.js";

const assets = new URL("../vendor/tesseract/", import.meta.url).href;
let importAttempt = 0;

/** A failed module URL may be cached by the browser. Retry only failed imports. */
async function loadEngine() {
  const url = new URL("tesseract.esm.min.js", assets);
  if (importAttempt) url.searchParams.set("retry", importAttempt);
  try {
    return (await import(url.href)).default;
  } catch {
    importAttempt++;
    throw new Error("Could not load the local OCR engine. Check the static host and retry.");
  }
}

/** Hosts without HEAD support fall back to Tesseract's GET. */
async function checkEnglish(signal) {
  try {
    const response = await fetch(assets + "eng.traineddata.gz", { method: "HEAD", signal, mode: "same-origin" });
    if (response.status === 405 || response.status === 501) return;
    if (!response.ok || response.headers.get("content-type")?.includes("text/html")) throw new Error();
  } catch {
    signal.throwIfAborted();
    throw new Error("Could not load the English OCR model. Check the local files or connection and retry.");
  }
}

/** Run one isolated English worker per extraction, including at most one retry. */
async function recognize(canvas, signal, progress, { image, result, ocrMode = "notes" }) {
  let worker, nativeWorker, fail;
  let retrying = false;
  const resources = new AbortController();
  const interrupted = new Promise((_, reject) => { fail = reject; });
  const stop = () => fail(new Error("Text recognition cancelled."));
  signal.addEventListener("abort", stop, { once: true });
  const timer = setTimeout(() => fail(new Error("Recognition timed out. Try a smaller crop.")), 120000);
  const workerFailed = () => fail(new Error(worker ? "OCR could not read this page. Check the crop and retry." :
    "Could not load local OCR resources. Check the worker and English model files."));
  try {
    const [engine] = await Promise.race([
      Promise.all([loadEngine(), checkEnglish(resources.signal)]), interrupted
    ]);
    signal.throwIfAborted();
    const modes = { notes: engine.PSM.AUTO, column: engine.PSM.SINGLE_BLOCK,
      receipt: engine.PSM.SINGLE_COLUMN, sparse: engine.PSM.SPARSE_TEXT };
    const ready = engine.createWorker("eng", engine.OEM.LSTM_ONLY, {
      workerPath: assets + "worker.min.js", workerBlobURL: false,
      corePath: assets, langPath: assets, cacheMethod: "none",
      // Local bundle hook. createWorker can hang or reject before it returns
      // a public handle. Keep the native handle from the instant it spawns.
      onWorker(instance) {
        nativeWorker = instance;
        instance.addEventListener("error", workerFailed);
        instance.addEventListener("messageerror", workerFailed);
      },
      errorHandler: workerFailed,
      logger: event => {
        if (event.status === "recognizing text" && Number.isFinite(event.progress)) {
          progress(event.progress, retrying);
        }
      }
    });
    try {
      worker = await Promise.race([ready, interrupted]);
    } catch (error) {
      if (error instanceof Error) throw error;
      throw new Error("Could not load the local OCR worker. Check the worker files and retry.");
    }
    signal.throwIfAborted();
    progress(null, false, "Preparing rectified image…");
    const page = normalizeLighting(await Promise.race([recognitionPage(canvas, image, result, resources.signal), interrupted]));
    async function read(input, mode) {
      await Promise.race([worker.setParameters({ tessedit_pageseg_mode: modes[mode] }), interrupted]);
      signal.throwIfAborted();
      progress(0, retrying);
      // The bundled core estimates residual skew and skips rotation for near-level pages.
      const { data } = await Promise.race([
        worker.recognize(input, { rotateAuto: true }, { text: true, blocks: true }), interrupted
      ]);
      return readPage(data, mode);
    }
    const first = await read(page, ocrMode);
    let best = first;
    if (!first.text || first.size < 17 || first.confidence < 85) {
      const larger = !first.text || first.size < 17 ? enlargePrint(page) : page;
      const mode = ocrMode === "notes" && (!first.text || first.confidence < 85) ? "sparse" : ocrMode;
      if (larger !== page || mode !== ocrMode) {
        retrying = true;
        best = preferRetry(first, await read(larger, mode));
      }
    }
    return { ...best, pageWidth: page.width, pageHeight: page.height };
  } finally {
    resources.abort();
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
    nativeWorker?.removeEventListener("error", workerFailed);
    nativeWorker?.removeEventListener("messageerror", workerFailed);
    if (worker) await worker.terminate();
    else nativeWorker?.terminate();
  }
}

/** Commit text and its diagnostics atomically, only to the crop that requested them. */
export async function extractText(state, canvas, update, confirmDiscard, run = recognize) {
  const current = currentResultGuard(state);
  if (!current() || state.drag || state.ocrProgress || (state.textEdited && !confirmDiscard())) return;
  const job = { controller: new AbortController(), fraction: null };
  const active = () => current() && state.ocrProgress === job;
  state.ocrProgress = job;
  state.message = state.error = state.ocrError = "";
  state.copyFeedback = null;
  update();
  try {
    const result = await run(canvas, job.controller.signal, (fraction, retrying = false, stage = "") => {
      if (!active()) return;
      job.fraction = Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : null;
      job.stage = stage;
      job.retrying = retrying;
      update(job);
    }, state);
    if (!active()) return;
    const { text, ...review } = typeof result === "string" ? { text: result } : result;
    if (!text.trim()) throw new Error("No text found. Check the crop, focus and lighting.");
    state.ocrReview = review;
    state.textRuns = null;
    state.extractedText = text;
    state.textEdited = state.exported = false;
    state.ocrDone = true;
    state.message = "Text extracted. Review the results before exporting.";
  } catch (error) {
    if (active()) state.ocrError = error?.message || "Could not load OCR. Check the local files and retry.";
  } finally {
    if (state.ocrProgress === job) {
      state.ocrProgress = null;
      update();
    }
  }
}
