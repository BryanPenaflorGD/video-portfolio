/* Screenshot pinboard: drag, shuffle, tidy, and a viewer.
   Only add REAL screenshots of messages from clients, with their permission. While this list is empty, nothing is shown.
   Each entry:  {src:"images/review-1.jpg", alt:"Message from Maya about the travel video", caption:"@mayamakes"}
   Tip: resize screenshots to about 1000px wide so the page stays fast. Crop out names or faces you don't have permission to show. */
(() => {
  const GALLERY = [];

  const wall = document.getElementById("wall"); if(!wall) return;
  const items = GALLERY.filter(g => g.src).map(g => ({src:g.src, caption:g.caption || "", alt:g.alt || ("Message from " + (g.caption || "a client")), x:0, y:0, r:0, z:1}));
  if(!items.length) return;
  document.getElementById("reviews").hidden = false;
  document.getElementById("wallBlock").hidden = false;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)"), fine = matchMedia("(hover:hover) and (pointer:fine)");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  wall.innerHTML = items.map((it, i) => `<button class="pin" type="button" data-i="${i}" style="--i:${i}" aria-label="Open screenshot ${i+1} of ${items.length}${it.caption ? ": " + esc(it.caption) : ""}">
    <span class="ph"><img class="bg" src="${esc(it.src)}" alt="" draggable="false" aria-hidden="true"><img class="fg" src="${esc(it.src)}" alt="${esc(it.alt)}" draggable="false" loading="lazy"></span>
    <span class="cap">${esc(it.caption)}</span></button>`).join("");
  const pins = [...wall.querySelectorAll(".pin")];
  let fw = 208, fh = 300, mode = "scatter";
  const apply = (p, it) => { p.style.setProperty("--x", it.x + "px"); p.style.setProperty("--y", it.y + "px"); p.style.setProperty("--r", it.r + "deg"); };

  /* "scatter": loose and slightly rotated.  "tidy": a neat grid. */
  function layout(m, shuffle){
    mode = m;
    const W = wall.clientWidth || 1000, n = items.length, narrow = W < 700;
    const rows = narrow ? Math.ceil(n/2) : n <= 3 ? 1 : n <= 8 ? 2 : 3, cols = Math.ceil(n/rows);
    fw = Math.round(Math.min(240, Math.max(128, (W/cols) * (narrow ? .92 : 1.04))) / 8) * 8;
    fh = (fw - 16)*1.25 + 16 + 32;
    wall.style.setProperty("--fw", fw + "px");
    const order = items.map((_, i) => i);
    if(shuffle) for(let i = n - 1; i > 0; i--){ const j = Math.floor(Math.random()*(i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let H;
    if(m === "scatter"){
      const stepX = cols > 1 ? (W - fw)/(cols - 1) : 0;
      order.forEach((idx, k) => {
        const c = k % cols, r = Math.floor(k / cols), it = items[idx];
        it.x = Math.max(0, Math.min(W - fw, c*stepX + (Math.random()*2 - 1)*fw*.08));
        it.y = r*fh*.82 + (c % 2 ? 24 : 0) + (Math.random()*2 - 1)*12 + 16;
        it.r = +((Math.random()*4 + 2)*(Math.random() < .5 ? -1 : 1)).toFixed(1);
      });
      H = (rows - 1)*fh*.82 + fh + 56;
    }else{
      const g = 16, tc = Math.max(1, Math.min(n, Math.floor((W + g)/(fw + g)))), tr = Math.ceil(n/tc);
      order.forEach((idx, k) => {
        const c = k % tc, r = Math.floor(k / tc), inRow = Math.min(tc, n - r*tc), it = items[idx];
        it.x = (W - (inRow*fw + (inRow - 1)*g))/2 + c*(fw + g); it.y = r*(fh + g) + 16; it.r = 0;
      });
      H = tr*(fh + g) + 16;
    }
    wall.style.height = Math.round(H) + "px";
    pins.forEach((p, i) => apply(p, items[i]));
  }
  layout("scatter", true);
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => layout(mode, false), 200); });
  document.getElementById("shuffle")?.addEventListener("click", () => { wall.classList.add("settled"); layout("scatter", true); });
  document.getElementById("tidy")?.addEventListener("click", () => { wall.classList.add("settled"); layout("tidy", false); });

  const enter = () => { wall.classList.add("go"); setTimeout(() => wall.classList.add("settled"), reduce.matches ? 0 : items.length*60 + 700); };
  if("IntersectionObserver" in window && !reduce.matches){
    const io = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)){ enter(); io.disconnect(); } }, {threshold:.2});
    io.observe(wall);
  }else{ enter(); wall.classList.add("settled"); }

  /* Drag to rearrange (mouse only; touch scrolls the page as usual) */
  let drag = null, zTop = items.length + 1, suppress = false;
  wall.addEventListener("pointerdown", e => {
    const p = e.target.closest(".pin"); if(!p || e.button !== 0 || !fine.matches) return;
    const it = items[+p.dataset.i]; drag = {p, it, sx:e.clientX, sy:e.clientY, ox:it.x, oy:it.y, moved:false};
    try{ p.setPointerCapture?.(e.pointerId); }catch(_){}
  });
  wall.addEventListener("pointermove", e => {
    if(!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if(!drag.moved){ if(Math.hypot(dx, dy) < 6) return; drag.moved = true; drag.p.classList.add("drag"); drag.it.z = ++zTop; drag.p.style.setProperty("--z", drag.it.z); }
    const W = wall.clientWidth || 1000, H = parseFloat(wall.style.height) || 640;
    drag.it.x = Math.max(-fw*.15, Math.min(W - fw*.85, drag.ox + dx)); drag.it.y = Math.max(-fh*.1, Math.min(H - fh*.8, drag.oy + dy));
    apply(drag.p, drag.it);
  });
  const endDrag = () => { if(!drag) return; drag.p.classList.remove("drag"); if(drag.moved){ suppress = true; setTimeout(() => suppress = false, 0); } drag = null; };
  wall.addEventListener("pointerup", endDrag); wall.addEventListener("pointercancel", endDrag);

  /* Viewer */
  const lb = document.createElement("dialog"); lb.id = "lb"; lb.setAttribute("aria-label", "Screenshot viewer");
  lb.innerHTML = `<figure class="lb-fig"><img id="lbImg" alt=""><figcaption id="lbCap"></figcaption></figure>
    <div class="lb-ctl"><button type="button" id="lbPrev">Previous</button><span id="lbN" aria-live="polite"></span><button type="button" id="lbNext">Next</button><button type="button" class="lb-x" id="lbClose">Close</button></div>`;
  document.body.appendChild(lb);
  const img = lb.querySelector("#lbImg"), cap = lb.querySelector("#lbCap"), num = lb.querySelector("#lbN");
  let cur = 0;
  function show(i){ cur = i; const it = items[i]; img.src = it.src; img.alt = it.alt; cap.textContent = it.caption; num.textContent = `${i+1} of ${items.length}`; }
  function open(i){ show(i); lb.showModal(); lb.querySelector("#lbClose").focus(); }
  function step(d){ show((cur + d + items.length) % items.length); }
  wall.addEventListener("click", e => { const p = e.target.closest(".pin"); if(p && !suppress) open(+p.dataset.i); });
  lb.querySelector("#lbPrev").addEventListener("click", () => step(-1));
  lb.querySelector("#lbNext").addEventListener("click", () => step(1));
  lb.querySelector("#lbClose").addEventListener("click", () => lb.close());
  lb.addEventListener("click", e => { if(e.target === lb) lb.close(); });
  lb.addEventListener("keydown", e => { if(e.key === "ArrowRight") step(1); else if(e.key === "ArrowLeft") step(-1); });
  lb.addEventListener("close", () => pins[cur]?.focus({preventScroll:true}));
})();