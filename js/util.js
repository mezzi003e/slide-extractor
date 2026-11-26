"use strict";
// Small helpers shared by the other scripts.
const $ = id => document.getElementById(id);
const enc = new TextEncoder();
const fmt = s => { s = Math.round(s); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return (h ? h + ":" + String(m).padStart(2,"0") : m) + ":" + String(x).padStart(2,"0"); };
function save(blob, name){
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const bytesOf = async s => new Uint8Array(await s.blob.arrayBuffer());
