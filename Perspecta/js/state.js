import { rectifyImage } from "./image-processing.js";
import { analyzeQuality } from "./quality-analyzer.js";

export function createState() {
  return {
    image: null, corners: [], imageRevision: 0, rectificationRevision: 0,
    result: null, extractedText: "", textEdited: false, ocrProgress: null,
    processing: null, error: "", copyFeedback: null, loadId: 0, drag: null,
    view: "studio", grid: true, exported: false
  };
}

function invalidate(state) {
  state.rectificationRevision++;
  state.result = null; // Includes the solution, log, pixels and quality report.
  state.extractedText = "";
  state.textEdited = false;
  state.ocrProgress = null;
  state.exported = false;
  state.copyFeedback = null;
  state.error = "";
}

export function correct(state) {
  if (!state.image || state.processing || state.drag) return;
  state.processing = "rectifying";
  state.copyFeedback = null;
  try {
    const result = rectifyImage(state.image, state.corners);
    result.quality = analyzeQuality(result.pixels);
    state.result = result;
    state.error = "";
  } catch (error) {
    state.result = null;
    state.exported = false;
    state.error = error.message;
  } finally {
    state.processing = null;
  }
}

// A failed or superseded decode never clears the previous document or edits.
export async function replaceImage(state, load, confirmDiscard) {
  const id = ++state.loadId;
  if (state.drag) finishDrag(state, state.drag.pointerId, true);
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
  } catch (error) {
    if (id === state.loadId) state.error = "Unable to load image. " + error.message;
    return;
  } finally {
    if (id === state.loadId) state.processing = null;
  }
  correct(state);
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
    const { corners, result, extractedText, textEdited, ocrProgress, exported, error } = state;
    drag.previous = { corners, result, extractedText, textEdited, ocrProgress, exported, error };
    drag.banner = state.copyFeedback?.error || error;
    invalidate(state);
  }
  state.corners = state.corners.map((p, i) => i === drag.index ? point : p);
}

export function finishDrag(state, pointerId, cancel = false) {
  const drag = state.drag;
  if (!drag || drag.pointerId !== pointerId) return;
  state.drag = null;
  if (!drag.previous) return;
  if (cancel) Object.assign(state, drag.previous);
  else correct(state);
}

// Async exports must still refer to the same successful crop and request.
export function currentResultGuard(state) {
  const { result, loadId, rectificationRevision } = state;
  return () => Boolean(result && state.result === result && !state.processing &&
    state.loadId === loadId && state.rectificationRevision === rectificationRevision);
}
