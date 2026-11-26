"use strict";
// Results view, downloads and the Extract button.
function render(file, slides){
  const base = file.name.replace(/\.[^.]+$/, "");
  const box = document.createElement("section"); box.className = "vid";
  box.innerHTML = '<header><h2></h2><div><button class="pdf">Download PDF</button> <button class="zip alt">Download images (ZIP)</button></div></header><div class="grid"></div>';
  const h2 = box.querySelector("h2"), grid = box.querySelector(".grid");
  const title = () => { h2.innerHTML = ""; h2.append(base + " "); const s = document.createElement("small"); s.textContent = slides.length + " slides"; h2.append(s); };
  const draw = () => {
    title(); grid.innerHTML = "";
    slides.forEach((s, i) => {
      const d = document.createElement("div"); d.className = "s";
      const img = new Image(); img.src = s.url; img.alt = "Slide " + (i + 1);
      const tm = document.createElement("em"); tm.textContent = (i + 1) + " · " + fmt(s.t);
      const x = document.createElement("button"); x.textContent = "×"; x.title = "Remove this slide"; x.setAttribute("aria-label", "Remove slide " + (i + 1));
      x.onclick = () => { slides.splice(i, 1); draw(); };
      d.append(img, tm, x); grid.append(d);
    });
  };
  box.querySelector(".pdf").onclick = async () => {
    if (!slides.length) return;
    const items = []; for (const s of slides) items.push({ w: s.w, h: s.h, bytes: await bytesOf(s) });
    save(buildPDF(items), base + "_slides.pdf");
  };
  box.querySelector(".zip").onclick = async () => {
    if (!slides.length) return;
    const files = []; for (let i = 0; i < slides.length; i++) files.push({ name: base + "_slide_" + String(i + 1).padStart(3, "0") + ".jpg", bytes: await bytesOf(slides[i]) });
    save(buildZip(files), base + "_slides.zip");
  };
  draw(); $("results").append(box);
}

$("go").addEventListener("click", async () => {
  abort = false;
  const step = Math.max(0.5, parseFloat($("step").value) || 2), frac = parseFloat($("sens").value) / 100;
  $("go").disabled = true; $("stop").hidden = false; $("barw").hidden = false; $("results").innerHTML = "";
  for (let i = 0; i < queue.length && !abort; i++){
    const f = queue[i];
    try {
      const slides = await extract(f, step, frac, $("merge").checked, (p, n) => {
        $("bar").style.width = ((i + p) / queue.length * 100) + "%";
        $("status").textContent = "Video " + (i + 1) + " of " + queue.length + " (" + f.name + "): " + Math.round(p * 100) + "%, " + n + " slides found";
      });
      if (slides.length) render(f, slides);
      else if (!abort) { $("status").textContent = "No slides found in " + f.name + ". Lower the sensitivity or check more often."; await new Promise(r => setTimeout(r, 2500)); }
    } catch (err) { $("status").textContent = err.message; }
  }
  $("status").textContent = abort ? "Stopped." : "Done. Check the slides below, remove any you don’t want, then download.";
  $("go").disabled = false; $("stop").hidden = true;
});
$("stop").addEventListener("click", () => abort = true);
