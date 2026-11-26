"use strict";
// Minimal PDF writer: one JPEG per page, no libraries.
function buildPDF(items){
  const parts = [], off = []; let pos = 0;
  const put = d => { const b = typeof d === "string" ? enc.encode(d) : d; parts.push(b); pos += b.length; };
  put("%PDF-1.4\n");
  off[1] = pos; put("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  off[2] = pos; put("2 0 obj\n<< /Type /Pages /Kids [" + items.map((_, i) => (3 + i*3) + " 0 R").join(" ") + "] /Count " + items.length + " >>\nendobj\n");
  items.forEach((it, i) => {
    const p = 3 + i*3, c = p + 1, im = p + 2, body = "q " + it.w + " 0 0 " + it.h + " 0 0 cm /Im0 Do Q";
    off[p] = pos; put(p + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + it.w + " " + it.h + "] /Resources << /XObject << /Im0 " + im + " 0 R >> >> /Contents " + c + " 0 R >>\nendobj\n");
    off[c] = pos; put(c + " 0 obj\n<< /Length " + body.length + " >>\nstream\n" + body + "\nendstream\nendobj\n");
    off[im] = pos; put(im + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + it.w + " /Height " + it.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + it.bytes.length + " >>\nstream\n");
    put(it.bytes); put("\nendstream\nendobj\n");
  });
  const total = 3 + items.length * 3, xref = pos;
  let x = "xref\n0 " + total + "\n0000000000 65535 f \n";
  for (let i = 1; i < total; i++) x += String(off[i]).padStart(10, "0") + " 00000 n \n";
  put(x + "trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
  return new Blob(parts, { type: "application/pdf" });
}
