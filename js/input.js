"use strict";
// File picking, .ts grouping and the slide-area selector.
let queue = [], abort = false;
const drop = $("drop"), input = $("files");
const isTS = f => /\.(ts|m2ts|mts)$/i.test(f.name);
let picked = [];
function setFiles(list){
  picked = [...list].filter(f => isTS(f) || f.type.startsWith("video/") || /\.(mp4|webm|mov|mkv)$/i.test(f.name));
  const n = picked.filter(isTS).length;
  $("tsopt").hidden = n < 2; $("tsjoin").checked = n > 5;
  buildQueue();
}
function buildQueue(){
  const ts = picked.filter(isTS).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  queue = picked.filter(f => !isTS(f)).map(f => ({ name: f.name, files: [f], ts: false }));
  if (ts.length > 1 && $("tsjoin").checked) queue.push({ name: ts[0].name.replace(/\.[^.]+$/, "") + "_joined", files: ts, ts: true });
  else ts.forEach(f => queue.push({ name: f.name, files: [f], ts: true }));
  $("queue").textContent = queue.length ? queue.length + " video" + (queue.length > 1 ? "s" : "") + " ready: " + queue.map(j => j.name).join(", ") : "";
  $("go").disabled = !queue.length;
  $("cropbox").hidden = !queue.length;
  if (queue.length) loadPreview(queue[0]);
}

/* ---------- slide area selection ---------- */
let crop = { x: 0, y: 0, w: 1, h: 1 };
const stage = $("stage"), sel = $("sel"), prev = $("prev");
function showSel(){
  const full = crop.w >= 0.999 && crop.h >= 0.999;
  sel.hidden = full;
  sel.style.left = crop.x * 100 + "%"; sel.style.top = crop.y * 100 + "%";
  sel.style.width = crop.w * 100 + "%"; sel.style.height = crop.h * 100 + "%";
}
async function loadPreview(job){
  crop = { x: 0, y: 0, w: 1, h: 1 }; showSel();
  let v;
  try {
    v = await openVideo(job);
    await seek(v, v.t0 + Math.min(v.len * 0.05, 120));
    const k = Math.min(1, 960 / v.videoWidth);
    prev.width = Math.round(v.videoWidth * k); prev.height = Math.round(v.videoHeight * k);
    prev.getContext("2d").drawImage(v, 0, 0, prev.width, prev.height);
  } catch (e) { $("status").textContent = e.message; }
  if (v) URL.revokeObjectURL(v.src);
}
let start = null;
const pt = e => { const r = stage.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
stage.addEventListener("pointerdown", e => { start = pt(e); stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", e => {
  if (!start) return;
  const p = pt(e);
  crop = { x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) };
  showSel();
});
stage.addEventListener("pointerup", () => {
  start = null;
  if (crop.w < 0.05 || crop.h < 0.05) crop = { x: 0, y: 0, w: 1, h: 1 };
  showSel();
});
$("reset").addEventListener("click", () => { crop = { x: 0, y: 0, w: 1, h: 1 }; showSel(); });
input.addEventListener("change", () => setFiles(input.files));
["dragover","dragenter"].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add("over"); }));
["dragleave","drop"].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", ev => setFiles(ev.dataTransfer.files));
$("sens").addEventListener("input", e => $("sensv").textContent = e.target.value);
$("tsjoin").addEventListener("change", buildQueue);

