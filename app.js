"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover:hover) and (pointer:fine)");
const mobile = matchMedia("(max-width:900px)");
let VIDEOS = [], active = "All", list = [], sel = 0, playing = false, immersive = false, lastTrigger = null;

/* ---- Error tracking hook: swap console.error for Sentry/etc. if you add one ---- */
function reportError(err){ console.error("[portfolio]", err); }
addEventListener("error", e => reportError(e.error || e.message));
addEventListener("unhandledrejection", e => reportError(e.reason));

const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const thumbOf = v => v.thumb || (v.type==="youtube" ? `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg` : "");
const pageUrl = v => v.type==="youtube" ? `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`
                   : v.type==="vimeo" ? `https://vimeo.com/${encodeURIComponent(v.id)}` : "";

const screen = $("#screen"), reelEl = $("#reel"), chipsEl = $("#chips"), studio = $("#studio"), workState = $("#workState"), workSec = $("#work"), stageCol = $(".stage-col");

/* ---- Fade sections in as they scroll into view; solid nav after scrolling ---- */
const io = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  entries.forEach(en => { if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); } });
}, {threshold:.12, rootMargin:"0px 0px -6% 0px"}) : null;
function watch(root){ root.querySelectorAll(".reveal:not(.in)").forEach(el => io ? io.observe(el) : el.classList.add("in")); }
watch(document);
const topBar = $("header.top");
const onScroll = () => topBar.classList.toggle("solid", scrollY > 8);
addEventListener("scroll", onScroll, {passive:true}); onScroll();

/* ---- States ---- */
function showLoading(){
  studio.hidden = false; workState.hidden = true; workSec.setAttribute("aria-busy","true");
  reelEl.innerHTML = Array(4).fill('<li class="sk"></li>').join("");
  screen.innerHTML = '<div class="poster in loading" role="status" aria-label="Loading videos"></div>';
}
function showState(title, text, button){
  studio.hidden = true; workState.hidden = false; workSec.setAttribute("aria-busy","false"); chipsEl.innerHTML = "";
  workState.innerHTML = `<h2>${title}</h2><p>${text}</p>${button||""}`;
}
function showError(){
  showState("The videos didn't load", "The video list in videos.js is missing or has a typo. Press F12 and open the Console tab to see the exact line.", '<button class="btn" id="retry" type="button" style="margin-top:1.5rem">Try again</button>');
  $("#retry").addEventListener("click", load);
}
function showEmpty(){ showState("No videos yet", "New videos will be added here. In the meantime, you can email me about a project.", '<a class="btn" href="#contact" style="margin-top:1.5rem">Get in touch</a>'); }

/* ---- Hero: the featured video, muted and looping in a portrait screen ---- */
function featuredIndex(){ const f = VIDEOS.findIndex(v=>v.featured); return f >= 0 ? f : 0; }
function setupHero(){
  const H = window.HERO || {}, feat = VIDEOS[featuredIndex()], hs = $("#heroScreen");
  const still = H.image || thumbOf(feat);
  hs.innerHTML = "";
  const p = document.createElement("div"); p.className = "poster in";
  if(still){ const im = new Image(); im.alt = ""; im.addEventListener("error", () => im.remove()); im.src = still; p.appendChild(im); }
  hs.appendChild(p);
  if(H.video){
    const vid = document.createElement("video");
    Object.assign(vid, {muted:true, loop:true, playsInline:true, preload:"metadata", src:H.video + (reduce.matches ? "#t=0.1" : "")});
    vid.setAttribute("aria-hidden","true"); vid.autoplay = !reduce.matches;
    vid.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
    vid.addEventListener("error", () => vid.remove()); hs.appendChild(vid);
    if(!reduce.matches) vid.play?.().catch(()=>{});
  }
  const hit = $("#heroHit"); hit.hidden = false; hit.setAttribute("aria-label", `Play ${feat.title} with sound`);
  $("#heroCap").textContent = `Featured: ${feat.title}, ${feat.duration}. Select the video to play it with sound.`;
}
function watchFeatured(){
  if(active !== "All") setActive("All");
  if(mobile.matches) openImmersive(); else workSec.scrollIntoView({behavior: reduce.matches ? "auto" : "smooth", block:"start"});
  play(featuredIndex());
}
$("#heroHit").addEventListener("click", watchFeatured);

/* ---- Work: filter chips, index list, portrait player ---- */
function renderChips(){
  const cats = [...new Set(VIDEOS.map(v=>v.category))];
  chipsEl.innerHTML = ["All", ...cats].map(c => `<button class="chip" type="button" data-cat="${esc(c)}" aria-pressed="${c===active}">${esc(c)}</button>`).join("");
}
function rthumb(v){
  const t = thumbOf(v);
  const inner = t ? `<img src="${esc(t)}" alt="" loading="lazy"${v.type === "file" ? ` data-fb="${esc(v.id)}"` : ""}>`
    : v.type === "file" ? `<video muted playsinline preload="metadata" tabindex="-1" aria-hidden="true" src="${esc(v.id)}#t=0.1"></video>` : "";
  return `<span class="rthumb" aria-hidden="true">${inner}</span>`;
}
reelEl.addEventListener("error", e => {
  const t = e.target; if(t.tagName !== "IMG" && t.tagName !== "VIDEO") return;
  if(t.tagName === "IMG" && t.dataset.fb){   /* thumbnail image missing: use the video's first frame instead */
    const vid = document.createElement("video");
    Object.assign(vid, {muted:true, playsInline:true, preload:"metadata", src:t.dataset.fb + "#t=0.1"}); vid.setAttribute("aria-hidden","true"); vid.tabIndex = -1;
    t.replaceWith(vid);
  }else t.remove();
}, true);
function renderList(){
  reelEl.innerHTML = list.map((i, n) => { const v = VIDEOS[i];
    return `<li class="rw reveal" style="--d:${Math.min(n,5)*.05}s"><button class="row" type="button" data-i="${i}" aria-label="Play ${esc(v.title)}, ${esc(v.duration)}">
      <span class="no">${String(n+1).padStart(2,"0")}</span>${rthumb(v)}
      <span class="tt"><span class="ttl">${esc(v.title)}</span>${v.note ? `<span class="note">${esc(v.note)}</span>` : ""}</span>
      <span class="meta">${esc(v.category)} · ${esc(v.year)} · ${esc(v.duration)}</span></button></li>`; }).join("");
  watch(reelEl);
}
function setActive(cat){
  active = cat; list = VIDEOS.map((v,i)=>i).filter(i => cat==="All" || VIDEOS[i].category===cat);
  renderChips(); renderList(); stopMedia(); select(list[0]);
}
function showPoster(v){
  screen.querySelectorAll(".poster").forEach(p => { p.classList.remove("in"); setTimeout(() => p.remove(), 400); });
  const p = document.createElement("div"); p.className = "poster";
  const t = thumbOf(v);
  if(v.type === "file"){
    const vid = document.createElement("video");   /* muted loop, so hovering a title shows the real footage */
    Object.assign(vid, {muted:true, loop:true, playsInline:true, preload:"metadata", src:v.id + (reduce.matches ? "#t=0.1" : "")});
    vid.autoplay = !reduce.matches; if(t) vid.poster = t; vid.addEventListener("error", () => vid.remove());
    p.appendChild(vid); if(!reduce.matches) vid.play?.().catch(()=>{});
  }else if(t){ const im = new Image(); im.alt = ""; im.addEventListener("error", () => im.remove()); im.src = t; p.appendChild(im); }
  const m = screen.querySelector(".media"); m ? screen.insertBefore(p, m) : screen.appendChild(p);
  requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add("in")));
}
function select(i){
  sel = i; const v = VIDEOS[i];
  $$(".row").forEach(r => r.removeAttribute("aria-current"));
  reelEl.querySelector(`.row[data-i="${i}"]`)?.setAttribute("aria-current","true");
  $("#reelCount").textContent = `${list.indexOf(i) + 1} / ${list.length}`;
  $("#nowTitle").textContent = v.title; $("#nowMeta").textContent = `${v.category}, ${v.year}, ${v.duration}`; $("#nowNote").textContent = v.note || "";
  const link = $("#nowLink"), href = pageUrl(v); link.hidden = !href; if(href) link.href = href;
  if(!playing) showPoster(v);
}
function stopMedia(){
  screen.querySelector(".media")?.remove(); playing = false;
  $$(".row.is-playing").forEach(r => { r.classList.remove("is-playing"); r.style.removeProperty("--p"); });
}
function play(i){
  stopMedia(); select(i); playing = true;
  const v = VIDEOS[i], row = reelEl.querySelector(`.row[data-i="${i}"]`);
  row?.classList.add("is-playing");
  const layer = document.createElement("div"); layer.className = "media";
  layer.innerHTML = '<div class="spin" role="status" aria-label="Loading video"></div>';
  const done = () => layer.querySelector(".spin")?.remove();
  const fail = () => {
    if(v.type !== "file"){ layer.innerHTML = '<p role="alert">This video couldn\'t be played. It may have been moved or removed.</p>'; return; }
    const link = `<br><a href="${esc(v.id)}" target="_blank" rel="noopener">Open the file directly</a>`;
    layer.innerHTML = '<p role="alert">Checking this video…</p>';
    fetch(v.id, {method:"HEAD"}).then(r => {
      layer.innerHTML = r.ok ? `<p role="alert"><b>This device can't play the file.</b><br>Save it as an .mp4 using the H.264 video format and try again.${link}</p>`
                             : `<p role="alert"><b>The file wasn't found.</b><br>Nothing is at <code>${esc(v.id)}</code>. Check the folder and the file name.</p>`;
    }).catch(() => { layer.innerHTML = `<p role="alert">This video couldn't be played.${link}</p>`; });
  };
  let el;
  if(v.type === "file"){
    el = document.createElement("video");
    Object.assign(el, {controls:true, autoplay:true, playsInline:true, src:v.id}); el.setAttribute("aria-label", v.title);
    el.addEventListener("loadeddata", done); el.addEventListener("error", fail);
    el.addEventListener("timeupdate", () => { if(el.duration) row?.style.setProperty("--p", el.currentTime/el.duration); });
    el.addEventListener("ended", () => step(1, true));
  }else{
    el = document.createElement("iframe"); el.title = v.title; el.allowFullscreen = true;
    el.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    el.src = v.type === "youtube" ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0&playsinline=1`
                                  : `https://player.vimeo.com/video/${encodeURIComponent(v.id)}?autoplay=1`;
    el.addEventListener("load", done);
  }
  layer.appendChild(el); screen.appendChild(layer);
  if(v.type === "file") el.play?.().catch(() => {});   /* starts inside the tap, which phones require */
}
function step(d, autoplay){
  if(!list.length) return;
  const n = list[(list.indexOf(sel) + d + list.length) % list.length];
  if(playing || autoplay){
    if(n === sel && autoplay){ stopMedia(); select(n); return; }
    play(n);
    if(immersive && !reduce.matches && screen.animate) screen.animate([{transform:`translateY(${d*48}px)`, opacity:.2}, {transform:"none", opacity:1}], {duration:240, easing:"ease-out"});
  }else select(n);
}

chipsEl.addEventListener("click", e => {
  const b = e.target.closest(".chip"); if(!b) return;
  setActive(b.dataset.cat); chipsEl.querySelector('[aria-pressed="true"]').focus();
});
reelEl.addEventListener("click", e => { const r = e.target.closest(".row"); if(!r) return; if(mobile.matches) openImmersive(); play(+r.dataset.i); });
reelEl.addEventListener("mouseover", e => {
  if(!fine.matches || playing) return;
  const r = e.target.closest(".row"); if(r && +r.dataset.i !== sel) select(+r.dataset.i);
});
reelEl.addEventListener("focusin", e => {
  const r = e.target.closest(".row");
  if(r && !playing && r.matches(":focus-visible") && +r.dataset.i !== sel) select(+r.dataset.i);
});
$("#prev").addEventListener("click", () => step(-1));
$("#next").addEventListener("click", () => step(1));
const fsBtn = $("#full"), fsReq = screen.requestFullscreen || screen.webkitRequestFullscreen;
if(fsReq) fsBtn.addEventListener("click", () => fsReq.call(screen)); else fsBtn.hidden = true;

/* ---- Phones: full-screen vertical viewer (swipe up/down, Back closes it) ---- */
function openImmersive(){
  if(immersive) return;
  immersive = true; lastTrigger = document.activeElement;
  stageCol.classList.add("immersive"); document.documentElement.classList.add("noscroll");
  stageCol.setAttribute("role","dialog"); stageCol.setAttribute("aria-modal","true"); stageCol.setAttribute("aria-label","Video viewer");
  try{ history.pushState({reel:1}, ""); }catch(_){}
  $("#reelClose").focus({preventScroll:true});
}
function closeImmersive(fromPop){
  if(!immersive) return;
  immersive = false; stopMedia();
  stageCol.classList.remove("immersive"); document.documentElement.classList.remove("noscroll");
  ["role","aria-modal","aria-label"].forEach(k => stageCol.removeAttribute(k));
  if(!fromPop && history.state && history.state.reel) history.back();
  lastTrigger?.focus?.({preventScroll:true});
}
$("#reelClose").addEventListener("click", () => closeImmersive());
addEventListener("popstate", () => closeImmersive(true));
addEventListener("keydown", e => { if(e.key === "Escape" && immersive) closeImmersive(); });
mobile.addEventListener?.("change", e => { if(!e.matches) closeImmersive(); });
let sy = null, sx = 0;
stageCol.addEventListener("touchstart", e => { if(!immersive || e.touches.length !== 1){ sy = null; return; } sy = e.touches[0].clientY; sx = e.touches[0].clientX; }, {passive:true});
stageCol.addEventListener("touchend", e => {
  if(!immersive || sy === null) return;
  const t = e.changedTouches[0], dy = t.clientY - sy, dx = t.clientX - sx; sy = null;
  if(Math.abs(dy) > 72 && Math.abs(dy) > Math.abs(dx)*1.5) step(dy < 0 ? 1 : -1);
}, {passive:true});

function load(){
  showLoading();
  try{
    const data = window.VIDEOS_DATA;
    if(!Array.isArray(data)) throw new Error("videos.js is missing or has a typo");
    VIDEOS = data; active = "All";
    if(!VIDEOS.length){ $("#heroScreen").innerHTML = '<div class="poster in"></div>'; return showEmpty(); }
    setupHero(); setActive("All"); workSec.setAttribute("aria-busy","false");
  }catch(err){ reportError(err); showError(); }
}

/* ---- Contact form: validates, then opens the visitor's email app. Nothing is sent to or stored on a server. ---- */
const form = $("#contactForm"), statusEl = $("#status");
let lastSend = 0;
function setErr(id, msg){
  const input = $("#"+id), out = $("#"+id+"Err");
  out.textContent = msg; input.setAttribute("aria-invalid", msg ? "true" : "false");
  return !msg;
}
form.addEventListener("submit", e => {
  e.preventDefault();
  if(form.querySelector('[name="website"]').value) return;        /* honeypot: bots fill this */
  const name = $("#name").value.trim(), email = $("#email").value.trim(), message = $("#message").value.trim();
  const ok = [
    setErr("name", name ? "" : "Enter your name."),
    setErr("email", !email ? "Enter your email address." : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "" : "Enter a valid email address, like name@example.com."),
    setErr("message", message.length>=10 ? "" : "Write at least 10 characters so I know what you need.")
  ].every(Boolean);
  if(!ok){ form.querySelector('[aria-invalid="true"]').focus(); statusEl.textContent = ""; return; }
  const wait = 30000 - (Date.now()-lastSend);                     /* client-side cooldown only */
  if(wait>0){ statusEl.textContent = `Please wait ${Math.ceil(wait/1000)} seconds before sending again.`; return; }
  lastSend = Date.now();
  location.href = `mailto:you@example.com?subject=${encodeURIComponent("Video project from "+name)}&body=${encodeURIComponent(message+"\n\nReply to: "+email)}`;
  statusEl.textContent = "Your email app should open with the message ready to send. If it doesn't, write to you@example.com.";
});

$("#year").textContent = new Date().getFullYear();
load();