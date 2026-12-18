/* Written reviews.
   Only add REAL messages from clients, with their permission. While this list is empty, nothing is shown.
   Each entry:  {name:"Maya R.", handle:"@mayamakes", text:"Their actual words.", img:"images/maya.jpg"}
   handle and img are optional. Without img, no picture is shown. */
(() => {
  const TESTIMONIALS = [];

  const talk = document.getElementById("talk"); if(!talk || !TESTIMONIALS.length) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  talk.innerHTML = TESTIMONIALS.map((t, i) => `<figure class="msg reveal" style="--d:${Math.min(i,5)*.05}s">
      <blockquote class="tx">${esc(t.text)}</blockquote>
      <figcaption class="who">${t.img ? `<span class="av"><img src="${esc(t.img)}" alt="" loading="lazy"></span>` : ""}
        <span><span class="nm">${esc(t.name)}</span>${t.handle ? `<br><span class="hd">${esc(t.handle)}</span>` : ""}</span></figcaption></figure>`).join("");
  document.getElementById("reviews").hidden = false;
  document.getElementById("talkBlock").hidden = false;
  if(typeof watch === "function") watch(talk);
})();