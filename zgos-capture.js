/* zgos-capture.js : à ajouter dans un jeu hébergé sur un autre site que ZGOS.
   <script src="zgos-capture.js"></script>
   Le jeu envoie les images de ses canvas à ZGOS, uniquement quand ZGOS les demande.
   Pour n'accepter que ton ZGOS : <script src="zgos-capture.js" data-zgos="https://ton-site.fr"></script> */
(() => {
  if (parent === window) return;
  const allowed = document.currentScript?.dataset.zgos;
  const cv = document.createElement("canvas");
  let raf = 0, last = 0, busy = false, target = "*";

  function frame(time) {
    raf = requestAnimationFrame(frame);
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
    if (e.source !== parent || e.data?.type !== "ZGOS_CAP") return;
    if (allowed && e.origin !== allowed) return;
    target = e.origin === "null" ? "*" : e.origin;
    if (e.data.cmd === "ping") parent.postMessage({ type: "ZGOS_HELLO" }, target);
    if (e.data.cmd === "start" && !raf) raf = requestAnimationFrame(frame);
    if (e.data.cmd === "stop") { cancelAnimationFrame(raf); raf = 0; }
  });
})();
