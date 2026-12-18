import { rectifyImage } from "./image-processing.js";
import { analyzeQuality } from "./quality-analyzer.js";

export function createState() {
  return {
    image: null, corners: [], imageRevision: 0, rectificationRevision: 0,
    result: null, extractedText: "", textEdited: false, ocrProgress: null,
    ocrMode: "notes", ocrReview: null, textRuns: null,
    processing: null, error: "", selectionError: "", copyFeedback: null, loadId: 0, drag: null,
    view: "home", panel: "adjust", grid: true, compare: false, exported: false,
    ocrDone: false, ocrError: "", exporting: false, message: ""
  };
}

export function cancelOCR(state) {
  state.ocrProgress?.controller?.abort();
  state.ocrProgress = null;
}

/**
 * Discard all outputs derived from the previous pin set in one transaction.
 * Even after a cancelled drag restores pixels, the advanced revision prevents a
 * pending download from publishing after the user changed the selection.
 * @param {object} state Shared document state, updated in place.
 * @returns {void}
 */
function invalidate(state) {
  state.rectificationRevision++;
  state.result = null; // Includes the solution, log, pixels and quality report.
  state.extractedText = "";
  state.ocrReview = state.textRuns = null;
  state.textEdited = false;
  cancelOCR(state);
  state.ocrDone = state.compare = state.exporting = false;
  state.ocrError = state.message = "";
  state.exported = false;
  state.copyFeedback = null;
  state.error = state.selectionError = "";
}

export function clearImage(state, confirmDiscard) {
  if (state.textEdited && !confirmDiscard()) return;
  state.loadId++;
  invalidate(state);
  state.imageRevision++;
  state.image = state.processing = state.drag = null;
  state.corners = [];
  state.panel = "adjust";
}

export function setCorners(state, corners, confirmDiscard, beforeCompute) {
  if (!state.image || state.processing || state.drag) return;
  if (state.corners.every(([x,y], i) => x === corners[i][0] && y === corners[i][1])) return;
  if (state.textEdited && !confirmDiscard()) return;
  invalidate(state);
  state.corners = corners;
  return correct(state, beforeCompute);
}

/**
 * Commit the warp, solver trace and quality report together for the same load.
 * @param {object} state Shared document state with source-space pins.
 * @param {Function} [beforeCompute] Yield to paint before the synchronous warp.
 * @returns {Promise<void>} Rejected geometry is reported through selectionError.
 */
export async function correct(state, beforeCompute) {
  if (!state.image || state.processing || state.drag || state.ocrProgress) return;
  const id = state.loadId;
  state.processing = "rectifying";
  state.compare = false;
  state.message = "";
  state.copyFeedback = null;
  try {
    // Let the pending state paint before the synchronous pixel loop.
    if (beforeCompute) await beforeCompute();
    if (state.loadId !== id) return;
    const result = rectifyImage(state.image, state.corners);
    result.quality = analyzeQuality(result.pixels, {
      source: state.image.source, working: state.image.pixels, corners: result.corners
    });
    state.result = result;
    state.error = state.selectionError = "";
  } catch (error) {
    if (id !== state.loadId) return;
    state.result = null;
    state.panel = "adjust";
    state.exported = false;
    state.error = state.selectionError = error.message;
  } finally {
    if (state.loadId === id) state.processing = null;
  }
}

/**
 * Keep the current document until a replacement decodes and edits may be discarded.
 * @param {object} state Shared state. Only the newest loadId may commit.
 * @param {Function} load Decode a file or generate the sample.
 * @param {Function} [confirmDiscard] Confirm replacement of edited OCR text.
 * @param {Function} [beforeCompute] Optional paint boundary before correction.
 * @returns {Promise<void>} Load failures leave an error and the previous document.
 */
export async function replaceImage(state, load, confirmDiscard, beforeCompute) {
  const id = ++state.loadId;
  if (state.drag) finishDrag(state, state.drag.pointerId, true);
  cancelOCR(state);
  state.exporting = false;
  state.message = "";
  state.processing = "loading";
  state.copyFeedback = null;
  state.error = "";
  try {
    const image = await load();
    if (id !== state.loadId) return;
    if (state.textEdited && !confirmDiscard()) return;
    invalidate(state);
    state.imageRevision++;
    state.image = image;
    state.corners = image.corners;
    state.panel = "adjust";
  } catch (error) {
    if (id !== state.loadId) return;
    // This load superseded any correction waiting for its paint frame. Resume
    // that crop only if there is no committed result or known geometry error.
    if (state.image && !state.result && !state.selectionError) {
      state.processing = null;
      await correct(state, beforeCompute);
    }
    if (id === state.loadId) state.error = "Unable to load image. " + (error?.message || "Check the file format.");
    return;
  } finally {
    if (id === state.loadId) state.processing = null;
  }
  return correct(state, beforeCompute);
}

export function startDrag(state, pointerId, index, press) {
  if (!state.image || state.processing || state.drag || !state.corners[index]) return false;
  state.drag = { pointerId, index, press, pin: state.corners[index], previous: null };
  return true;
}

export function movePin(state, pointerId, point, confirmDiscard) {
  const drag = state.drag;
  if (!drag || drag.pointerId !== pointerId) return;
  const current = state.corners[drag.index];
  if (current[0] === point[0] && current[1] === point[1]) return;
  if (!drag.previous) {
    if (state.textEdited && !confirmDiscard()) {
      state.drag = null;
      return;
    }
    const { corners, result, extractedText, textEdited, ocrDone, ocrError, exported, error } = state;
    drag.previous = { corners, result, extractedText, textEdited, ocrDone, ocrError, exported, error,
      ocrReview: state.ocrReview, textRuns: state.textRuns, selectionError: state.selectionError };
    drag.banner = state.copyFeedback?.error || error || ocrError;
    invalidate(state);
  }
  state.corners = state.corners.map((p, i) => i === drag.index ? point : p);
}

export function finishDrag(state, pointerId, cancel = false, beforeCompute) {
  const drag = state.drag;
  if (!drag || drag.pointerId !== pointerId) return;
  state.drag = null;
  if (!drag.previous) return;
  if (cancel) Object.assign(state, drag.previous);
  else return correct(state, beforeCompute);
}

// Async exports must still refer to the same successful crop and request.
export function currentResultGuard(state) {
  const { result, loadId, rectificationRevision } = state;
  return () => Boolean(result && state.result === result && !state.processing &&
    state.loadId === loadId && state.rectificationRevision === rectificationRevision);
}
