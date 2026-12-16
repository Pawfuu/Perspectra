const median = values => values.sort((a,b) => a-b)[Math.floor(values.length / 2)];
const height = item => item.bbox.y1 - item.bbox.y0;
const center = item => item.bbox.y0 + height(item) / 2;

/** Group nearby baselines across blocks before reading left to right. */
function rowsOf(items, lineHeight) {
  const rows = [];
  for (const item of [...items].sort((a,b) => center(a) - center(b))) {
    const row = rows.at(-1);
    if (row && center(item) - center(row[0]) <= .55 * lineHeight) row.push(item);
    else rows.push([item]);
  }
  return rows.map(row => row.sort((a,b) => a.bbox.x0 - b.bbox.x0));
}

/** Find repeated column starts. Keep missing fields empty instead of shifting amounts left. */
function receiptText(words, size) {
  const rows = rowsOf(words, size).map(row => {
    const cells = [];
    row.forEach((word, i) => {
      if (i && word.bbox.x0 - row[i-1].bbox.x1 < size * 1.65) {
        cells.at(-1).text += " " + word.text;
      } else cells.push({ x: word.bbox.x0, text: word.text });
    });
    return cells;
  });
  const columns = [];
  for (const cell of rows.flatMap(row => row.slice(1)).sort((a,b) => a.x-b.x)) {
    if (columns.length && cell.x - columns.at(-1).x < size * 1.5) columns.at(-1).count++;
    else columns.push({ x: cell.x, count: 1 });
  }
  return rows.map(row => {
    const fields = [];
    for (const cell of row) {
      const index = columns.filter(c => c.count > 1 && c.x <= cell.x + size).length;
      fields[Math.max(fields.length, index)] = cell.text;
    }
    return fields.join("\t");
  }).join("\n");
}

function paragraphText(lines, size) {
  const steps = lines.slice(1).map((line, i) => center(line) - center(lines[i])).filter(d => d > 0);
  const spacing = median(steps) || size;
  let text = "", previous;
  for (const line of lines) {
    if (previous) {
      // Keep the engine's block order (important for columns), but recover
      // paragraph gaps even when the engine reports one continuous block.
      const gap = line.bbox.y0 - previous.bbox.y1;
      const paragraph = gap > size * 1.65 || gap < -size ||
        (previous.paragraph !== line.paragraph &&
          (gap > spacing * .75 || (gap >= 0 && line.bbox.x0 - previous.bbox.x0 > size)));
      text += paragraph ? "\n\n" : "\n";
    }
    text += line.text.trim();
    previous = line;
  }
  return text;
}

/** Reduce the worker's nested block tree to plain text and review metadata. */
export function readPage(data, mode) {
  const lines = (data.blocks ?? []).flatMap(block => block.paragraphs.flatMap(paragraph =>
    paragraph.lines.filter(l => l.text?.trim() && l.bbox).map(line => ({ ...line, paragraph }))));
  const words = lines.flatMap(line => line.words ?? []).filter(w => w.text?.trim() && w.bbox);
  const size = median(words.map(height)) || median(lines.map(height));
  let text = data.text?.trim() ?? "";
  if (mode === "receipt" && words.length) {
    text = receiptText(words, size);
  } else if (mode === "sparse" && lines.length) {
    const rows = rowsOf(lines, size).map(row => ({
      bbox: row[0].bbox, text: row.map(l => l.text.trim()).join("\t")
    }));
    text = paragraphText(rows, size);
  } else if (lines.length) {
    text = paragraphText(lines, median(lines.map(height)));
  }
  const uncertain = words.filter(word => word.confidence < 75);
  return { text, mode, confidence: data.confidence, size, uncertain: uncertain.length,
    examples: uncertain.slice(0, 3).map(word => word.text) };
}

/** A retry must retain content as well as improve mean confidence. */
export function preferRetry(first, retry) {
  const length = page => page.text.replace(/\s/g, "").length;
  if (!length(first)) return retry;
  return retry.confidence > first.confidence && length(retry) >= .9 * length(first) ? retry : first;
}
