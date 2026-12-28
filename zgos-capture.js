/* zgos-capture.js : à ajouter dans un jeu hébergé sur un autre site que ZGOS.
   <script src="zgos-capture.js"></script>
   Le jeu envoie les images de ses canvas à ZGOS, uniquement quand ZGOS les demande.
   Pour n'accepter que ton ZGOS : <script src="zgos-capture.js" data-zgos="https://ton-site.fr"></script> */
(() => {
  if (parent === window) return;
  // horloge accélérée (réglage « Vitesse » de ZGOS)
  function timeWarp(w){if(w.__zw)return;const P=w.performance,pn=P.now.bind(P),dn=w.Date.now,raf=w.requestAnimationFrame.bind(w),st=w.setTimeout.bind(w),si=w.setInterval.bind(w);
   let real=pn(),virt=real;const off=dn()-real;w.__zw=1;w.__zs=1;w.__raf=raf;
   const now=()=>{const t=pn();virt+=(t-real)*w.__zs;real=t;return virt};
   P.now=now;w.Date.now=()=>Math.round(off+now());w.requestAnimationFrame=cb=>raf(()=>cb(now()));
   w.setTimeout=(f,d,...a)=>st(f,(d||0)/w.__zs,...a);w.setInterval=(f,d,...a)=>si(f,(d||0)/w.__zs,...a)}
  timeWarp(window);
  const realRaf = window.__raf;
  const allowed = document.currentScript?.dataset.zgos;
  const cv = document.createElement("canvas");
  let raf = 0, last = 0, busy = false, target = "*";

  function frame(time) {
    raf = realRaf(frame);
    if (busy || time - last < 30) return;
    last = time;
    const k = Math.min(devicePixelRatio || 1, 1280 / Math.max(innerWidth, innerHeight));
    const w = Math.round(innerWidth * k / 2) * 2, h = Math.round(innerHeight * k / 2) * 2;
    if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const x = cv.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, w, h);
    document.querySelectorAll("canvas").forEach(c => {
      if (!c.width || !c.height || getComputedStyle(c).visibility === "hidden") return;
      const r = c.getBoundingClientRect();
      try { x.drawImage(c, r.x * k, r.y * k, r.width * k, r.height * k); } catch {}
    });
    busy = true;
    createImageBitmap(cv)
      .then(bmp => parent.postMessage({ type: "ZGOS_FRAME", bmp }, target, [bmp]))
      .catch(() => {})
      .finally(() => { busy = false; });
  }

  addEventListener("message", e => {
    if (e.source !== parent || !["ZGOS_CAP", "ZGOS_SPEED"].includes(e.data?.type)) return;
    if (allowed && e.origin !== allowed) return;
    target = e.origin === "null" ? "*" : e.origin;
    if (e.data.type === "ZGOS_SPEED") { window.__zs = Math.min(3, Math.max(1, +e.data.speed || 1)); return; }
    if (e.data.cmd === "ping") parent.postMessage({ type: "ZGOS_HELLO" }, target);
    if (e.data.cmd === "start" && !raf) raf = realRaf(frame);
    if (e.data.cmd === "stop") { cancelAnimationFrame(raf); raf = 0; }
  });
})();
