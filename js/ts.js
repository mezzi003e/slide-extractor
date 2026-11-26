"use strict";
/* .ts (MPEG transport stream) is converted to MP4 in the browser with mux.js, loaded only when needed */
function loadScript(src){
  return new Promise((ok, bad) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => bad(new Error("Couldn’t load the .ts converter. Check your internet connection, or convert the file to MP4 first.")); document.head.append(s); });
}
function codecsFrom(s){
  if (Array.isArray(s.tracks) && s.tracks.length && s.tracks.every(t => t.codec)) return s.tracks.map(t => t.codec).join(",");
  const u = new Uint8Array(s.initSegment);
  const find = str => { const b = [...str].map(c => c.charCodeAt(0)); for (let i = 0; i < u.length - 8; i++) if (u[i] === b[0] && u[i+1] === b[1] && u[i+2] === b[2] && u[i+3] === b[3]) return i; return -1; };
  const hex = n => n.toString(16).padStart(2, "0"), list = [];
  const a = find("avcC");
  if (a >= 0) list.push("avc1." + hex(u[a+5]) + hex(u[a+6]) + hex(u[a+7]));
  if (find("mp4a") >= 0){
    const aac = ["mp4a.40.2", "mp4a.40.5"].find(c => MediaSource.isTypeSupported('video/mp4; codecs="' + list.concat(c).join(",") + '"')) || "mp4a.40.2";
    list.push(aac);
  }
  return list.join(",");
}
async function attachTS(v, files){
  if (!window.muxjs) await loadScript("https://cdn.jsdelivr.net/npm/mux.js@6.3.0/dist/mux.min.js");
  const tx = new muxjs.mp4.Transmuxer(), chunks = []; let mime = null;
  tx.on("data", s => {
    if (!mime){
      mime = 'video/mp4; codecs="' + codecsFrom(s) + '"';
      const u = new Uint8Array(s.initSegment.byteLength + s.data.byteLength);
      u.set(s.initSegment, 0); u.set(s.data, s.initSegment.byteLength); chunks.push(u);
    } else chunks.push(new Uint8Array(s.data));
  });
  for (const f of files){ tx.push(new Uint8Array(await f.arrayBuffer())); tx.flush(); }
  if (!mime || !window.MediaSource || !MediaSource.isTypeSupported(mime)) throw new Error("This .ts file uses a format your browser can’t play (" + (mime || "no video found") + "). Try Chrome or Edge, or convert it to MP4.");
  const ms = new MediaSource(); v.src = URL.createObjectURL(ms);
  await new Promise(r => ms.addEventListener("sourceopen", r, { once: true }));
  const sb = ms.addSourceBuffer(mime);
  let bad = false; sb.addEventListener("error", () => bad = true);
  try {
    for (const c of chunks){ sb.appendBuffer(c); await new Promise(r => sb.addEventListener("updateend", r, { once: true })); if (bad) break; }
  } catch (e) {
    throw new Error("This .ts file is too big to convert in the browser (" + e.name + "). Convert it to MP4 first, for example with VLC or: ffmpeg -i 360p.ts -c copy 360p.mp4");
  }
  if (bad || !sb.buffered.length) throw new Error("The .ts converter produced no playable video. The file may be encrypted or use an unsupported codec (" + mime + "). Convert it to MP4 first, for example with VLC or: ffmpeg -i 360p.ts -c copy 360p.mp4");
  ms.endOfStream();
}
async function openVideo(job){
  const v = document.createElement("video");
  v.muted = true; v.preload = "auto";
  const ready = new Promise((ok, bad) => { v.onloadedmetadata = ok; v.onerror = () => bad(new Error("Your browser can’t read " + job.name + ". Try MP4 (H.264) or WebM.")); });
  ready.catch(() => {});
  if (job.ts) await attachTS(v, job.files); else v.src = URL.createObjectURL(job.files[0]);
  await ready;
  if (job.ts && v.buffered.length){
    v.t0 = v.buffered.start(0);
    v.len = v.buffered.end(v.buffered.length - 1) - v.t0;
  } else { v.t0 = 0; v.len = v.duration; }
  if (!isFinite(v.len) || v.len < 1) throw new Error("Couldn’t read the length of " + job.name + ". The video looks empty or unsupported. Try converting it to MP4 first.");
  return v;
}

