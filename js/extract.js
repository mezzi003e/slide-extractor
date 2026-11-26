"use strict";
// Frame sampling and slide detection.
function seek(v, t){
  return new Promise(res => { v.onseeked = () => res(); v.currentTime = Math.min(t, Math.max(0, v.duration - 0.05)); });
}
async function extract(job, step, frac, merge, onProgress){
  const v = await openVideo(job);
  const cx = Math.round(crop.x * v.videoWidth), cy = Math.round(crop.y * v.videoHeight);
  const cw = Math.max(16, Math.round(crop.w * v.videoWidth)), ch = Math.max(16, Math.round(crop.h * v.videoHeight));
  const scale = Math.min(1, 1920 / cw);
  const W = Math.round(cw * scale), H = Math.round(ch * scale);
  const full = document.createElement("canvas"); full.width = W; full.height = H;
  const fctx = full.getContext("2d");
  const sw = 192, sh = 108;
  const small = document.createElement("canvas"); small.width = sw; small.height = sh;
  const sctx = small.getContext("2d", { willReadFrequently: true });
  const gray = () => {
    sctx.drawImage(v, cx, cy, cw, ch, 0, 0, sw, sh);
    const d = sctx.getImageData(0, 0, sw, sh).data, g = new Uint8Array(sw * sh);
    for (let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = (d[i] * 3 + d[i+1] * 6 + d[i+2]) / 10;
    return g;
  };
  /* A "build" = the new frame still contains almost all the content (ink) of the previous slide, so it is the same slide with more revealed. */
  const isBuild = (a, b) => {
    let ink = 0, gone = 0; const row = new Uint8Array(sw);
    for (let y = 0; y < sh; y++){
      const o = y * sw; row.set(a.subarray(o, o + sw)); row.sort();
      const bg = row[sw >> 1];
      for (let x = 0; x < sw; x++){
        const r = a[o + x];
        if (r > 25 && Math.abs(r - bg) > 25){ ink++; if (Math.abs(b[o + x] - r) > 25) gone++; }
      }
    }
    return ink >= 30 && gone / ink < 0.12;
  };
  const slides = []; let ref = null;
  for (let t = 0; t < v.len && !abort; t += step){
    await seek(v, v.t0 + t);
    let g = gray(), changed = !ref;
    if (ref){
      let n = 0;
      for (let i = 0; i < g.length; i++) if (Math.abs(g[i] - ref[i]) > 30) n++;
      changed = n / g.length > frac;
    }
    if (changed){
      await seek(v, v.t0 + t + 0.8);   // let fades finish
      g = gray();
      fctx.drawImage(v, cx, cy, cw, ch, 0, 0, W, H);
      const blob = await new Promise(r => full.toBlob(r, "image/jpeg", 0.92));
      const s = { blob, w: W, h: H, t, url: URL.createObjectURL(blob) };
      if (merge && slides.length && isBuild(ref, g)){
        const old = slides[slides.length - 1];
        URL.revokeObjectURL(old.url); s.t = old.t; slides[slides.length - 1] = s;
      } else slides.push(s);
      ref = g;
    }
    onProgress(Math.min(1, t / v.len), slides.length);
  }
  URL.revokeObjectURL(v.src);
  return slides;
}

