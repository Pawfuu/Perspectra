import { currentResultGuard } from "./state.js";

const assets = new URL("../vendor/tesseract/", import.meta.url).href;

// Enlarge small print for segmentation without changing the exported pixels.
function recognitionImage(canvas) {
  const factor = Math.min(3, Math.floor(1400 / Math.max(canvas.width, canvas.height)));
  if (factor < 2) return canvas;
  const page = document.createElement("canvas");
  page.width = canvas.width * factor;
  page.height = canvas.height * factor;
  page.getContext("2d").drawImage(canvas, 0, 0, page.width, page.height);
  return page;
}

async function recognize(canvas, signal, progress) {
  let worker, timer, fail;
  const interrupted = new Promise((_, reject) => { fail = reject; });
  const stop = () => fail(new Error("Text recognition cancelled."));
  signal.addEventListener("abort", stop, { once: true });
  timer = setTimeout(() => fail(new Error("Recognition timed out. Try a smaller crop.")), 120000);
  let closed = false;
  try {
    const { default: engine } = await Promise.race([
      import("../vendor/tesseract/tesseract.esm.min.js"), interrupted
    ]);
    const ready = engine.createWorker("eng", 1, {
      workerPath: assets + "worker.min.js", workerBlobURL: false,
      corePath: assets, langPath: assets, cacheMethod: "none",
      errorHandler: () => fail(new Error("OCR could not read this page. Check the crop and try again.")),
      logger: event => {
        if (event.status === "recognizing text") progress(event.progress);
      }
    }).then(instance => {
      // Initialization may finish after the document has been replaced.
      if (closed) return instance.terminate();
      worker = instance;
    });
    await Promise.race([ready, interrupted]);
    signal.throwIfAborted();
    progress(0);
    const { data } = await Promise.race([worker.recognize(recognitionImage(canvas)), interrupted]);
    return data.text.trim();
  } finally {
    closed = true;
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
    await worker?.terminate();
  }
}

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
    const text = await run(canvas, job.controller.signal, fraction => {
      if (!active()) return;
      job.fraction = fraction;
      update();
    });
    if (!active()) return;
    if (!text.trim()) throw new Error("No text found. Check the crop, focus and lighting.");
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
