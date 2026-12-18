// Minimal Open Packaging Conventions package. All entry names are ASCII,
// all parts UTF-8, and the ZIP uses stored entries (no compression).
const mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const encoder = new TextEncoder();

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

function zip(parts) {
  const files = [], directory = [];
  let offset = 0, length = 0;
  for (const [path, content] of Object.entries(parts)) {
    const name = encoder.encode(path), data = encoder.encode(xml + content);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(12, 33, true); // DOS date 1980-01-01
    local.setUint32(14, crc32(data), true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    files.push(local.buffer, name, data);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer, 6, 26).set(new Uint8Array(local.buffer, 4));
    entry.setUint32(42, offset, true);
    directory.push(entry.buffer, name);
    offset += local.byteLength + name.length + data.length;
    length += entry.byteLength + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, directory.length / 2, true);
  end.setUint16(10, directory.length / 2, true);
  end.setUint32(12, length, true);
  end.setUint32(16, offset, true);
  return new Blob([...files, ...directory, end.buffer], { type: mime });
}

function escapeText(text) {
  return text.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Serialize editable Word paragraphs and formatted runs, never an image or raw HTML. */
export function createDocx(runs) {
  const paragraph = '<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="2880"/>' +
    '<w:tab w:val="left" w:pos="5760"/></w:tabs><w:spacing w:after="0"/></w:pPr>';
  const body = [paragraph];
  for (const { text, bold, italic, underline } of runs) {
    const props = (bold ? "<w:b/>" : "") + (italic ? "<w:i/>" : "") +
      (underline ? '<w:u w:val="single"/>' : "");
    for (const piece of text.split(/(\r\n?|\n|\t)/)) {
      if (!piece) continue;
      if (/^[\r\n]/.test(piece)) body.push("</w:p>", paragraph);
      else {
        const value = piece === "\t" ? "<w:tab/>" : '<w:t xml:space="preserve">' + escapeText(piece) + "</w:t>";
        body.push("<w:r><w:rPr>", props, "</w:rPr>", value, "</w:r>");
      }
    }
  }
  return zip({
    "[Content_Types].xml": '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="' + mime + '.main+xml"/></Types>',
    "_rels/.rels": '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    "word/document.xml": '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      "<w:body>" + body.join("") + "</w:p></w:body></w:document>"
  });
}
