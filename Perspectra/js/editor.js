/**
 * Serialize the editable surface without saving or exporting HTML. Browsers
 * represent Enter with block boundaries and Shift+Enter with BR elements.
 * A final placeholder BR keeps an empty block selectable and adds no text.
 */
export function readRuns(editor) {
  const runs = [];
  function append(text, style = {}) {
    if (text) runs.push({ text, ...style });
  }
  function visit(parent, style) {
    let afterBlock = false;
    for (const child of parent.childNodes) {
      const block = child.nodeName === "DIV" || child.nodeName === "P";
      if (afterBlock || (block && child.previousSibling)) append("\n");
      afterBlock = block;
      if (child.nodeType === Node.TEXT_NODE) append(child.data, style);
      else if (child.nodeName === "BR") {
        if (child.nextSibling) append("\n");
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const css = child.style;
        visit(child, {
          bold: style.bold || child.matches("b,strong") || css.fontWeight === "bold" || Number(css.fontWeight) >= 600,
          italic: style.italic || child.matches("i,em") || css.fontStyle === "italic",
          underline: style.underline || child.matches("u") || css.textDecoration.includes("underline")
        });
      }
    }
  }
  visit(editor, {});
  return runs;
}

export const plainText = runs => runs.map(run => run.text).join("");

/** Restore a cancelled crop or a new extraction using only trusted text nodes. */
function restore(editor, runs) {
  const fragment = document.createDocumentFragment();
  for (const run of runs) {
    let node = document.createTextNode(run.text);
    for (const [key, tag] of [["bold","b"], ["italic","i"], ["underline","u"]]) {
      if (!run[key]) continue;
      const wrapper = document.createElement(tag);
      wrapper.append(node);
      node = wrapper;
    }
    fragment.append(node);
  }
  editor.replaceChildren(fragment);
  editor.scrollTop = editor.scrollLeft = 0;
}

let displayed;
export function showDocument(editor, state, enabled) {
  if (editor.contentEditable !== String(enabled)) editor.contentEditable = String(enabled);
  const version = state.textRuns ?? state.ocrReview;
  // Avoid replacing live nodes on progress, input or navigation. Replacing
  // them would move the caret and invalidate the browser's undo history.
  if (displayed === version) return;
  displayed = version;
  restore(editor, state.textRuns ?? [{ text: state.extractedText }]);
  const structured = state.ocrReview?.mode === "receipt";
  editor.classList.toggle("structured", structured);
  const cells = state.extractedText.split("\n").flatMap(row => row.split("\t").slice(0,-1));
  editor.style.tabSize = structured ? String(cells.reduce((n,s) => Math.max(n, s.length+2), 6)) : "";
}

/** Keep native selection and undo for formatting. Paste plain text only. */
export function bindEditor(editor, buttons, changed) {
  // Retain the original editor's plain value API for integrations.
  Object.defineProperty(editor, "value", {
    get: () => plainText(readRuns(editor)),
    set: text => restore(editor, [{ text }])
  });
  editor.oninput = () => {
    displayed = readRuns(editor);
    changed(displayed);
  };
  editor.ondrop = event => event.preventDefault();
  editor.onpaste = event => {
    event.preventDefault();
    document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
  };
  for (const button of buttons) {
    button.onmousedown = e => e.preventDefault();
    button.onclick = () => {
      editor.focus();
      document.execCommand(button.dataset.format);
    };
  }
  document.addEventListener("selectionchange", () => {
    if (!editor.contains(document.getSelection()?.anchorNode)) return;
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(document.queryCommandState(button.dataset.format)));
    }
  });
}
