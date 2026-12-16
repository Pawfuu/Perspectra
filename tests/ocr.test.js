import test from "node:test";
import assert from "node:assert/strict";
import { readPage, preferRetry } from "../Perspecta/js/ocr-layout.js";
import { unevenPaper } from "../Perspecta/js/ocr-image.js";
import { createDocx } from "../Perspecta/js/docx.js";
import { distance, flat } from "./ocr-fixtures.js";

function line(text, x, y, confidence = 95) {
  const bbox = { x0:x, x1:x + text.length * 10, y0:y, y1:y+20 };
  return { text, bbox, words: [{ text, bbox, confidence }] };
}
const block = (...lines) => ({ paragraphs: [{ lines }] });

test("keep column order, physical line breaks and vertical paragraph gaps", () => {
  const blocks = [block(line("A",0,0), line("B",0,30), line("C",0,100)), block(line("D",200,0))];
  assert.equal(readPage({ blocks }, "notes").text, "A\nB\n\nC\n\nD");
  assert.equal(readPage({ blocks }, "sparse").text, "A\tD\nB\n\nC");
  assert.equal(readPage({ text:" A\n\nB\n", blocks:null }, "notes").text, "A\n\nB");
});

test("reconstruct receipt rows from shuffled columns with a missing quantity", () => {
  const blocks = [
    block(line("Price",300,0), line("1.50",300,41,40), line("1.50",300,81)),
    block(line("Item",0,0), line("Tea",0,40), line("Total",0,80)),
    block(line("Qty",160,0), line("1",160,40))
  ];
  const result = readPage({ blocks }, "receipt");
  assert.equal(result.text, "Item\tQty\tPrice\nTea\t1\t1.50\nTotal\t\t1.50");
  assert.equal(result.uncertain, 1);
  assert.deepEqual(result.examples, ["1.50"]);
});

test("a confident fragment cannot displace a fuller first pass", () => {
  const full = { text:"Full sentence", confidence:80 };
  const fragment = { text:"Full", confidence:97 };
  assert.equal(preferRetry(full, fragment), full);
  assert.equal(preferRetry(full, { ...full, confidence:79 }), full);
  assert.equal(preferRetry({ text:"" }, fragment), fragment);
  assert.equal(preferRetry(full, { ...full, confidence:90 }).confidence, 90);
});

test("paper sampling tolerates thin ink and detects broad brightness variation", () => {
  const pixels = new Uint8Array(64*64*4).fill(255);
  for (let i = 0; i < 64*64; i += 5) pixels[4*i+1] = 0;
  assert.equal(unevenPaper(pixels,64,64), false);
  pixels.fill(85,0,pixels.length/2);
  assert.equal(unevenPaper(pixels,64,64), true);
});

test("DOCX ZIP contains formatted, escaped, editable Unicode paragraphs and tabs", async () => {
  const blob = createDocx([{text:"Δ & <x>\n\n",bold:true}, {text:"a\tb\u0001",italic:true,underline:true}]);
  const bytes = new DataView(await blob.arrayBuffer());
  const parts = {};
  let at = 0;
  const decode = (start,n) => new TextDecoder().decode(new Uint8Array(bytes.buffer,start,n));
  while (bytes.getUint32(at,true) === 0x04034b50) {
    const n = bytes.getUint16(at+26,true), length = bytes.getUint32(at+18,true);
    parts[decode(at+30,n)] = decode(at+30+n,length);
    at += 30+n+length;
  }
  assert.equal(bytes.getUint32(at,true), 0x02014b50);
  assert.equal(bytes.getUint32(bytes.byteLength-6,true), at);
  assert.deepEqual(Object.keys(parts), ["[Content_Types].xml","_rels/.rels","word/document.xml"]);
  const body = parts["word/document.xml"];
  assert.ok(body.includes("Δ &amp; &lt;x&gt;") && !body.includes("\u0001"));
  assert.equal(body.match(/<w:p>/g).length, 3);
  for (const tag of ["<w:b/>","<w:i/>","<w:u ","<w:tab/>"]) assert.ok(body.includes(tag));
});

test("CER counts code points, substitutions, insertions and deletions", () => {
  assert.equal(distance("aπ🙂", "aX"), 2);
  assert.equal(distance("abc", "axbc"), 1);
  assert.equal(distance(flat("a\t\tb"),flat("a\nb")), 0);
});
