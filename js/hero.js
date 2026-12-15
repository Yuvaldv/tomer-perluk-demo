/* Scroll film: one WebP sequence drawn on a sticky canvas, driven by GSAP ScrollTrigger.
   Poster first; frames load after page load, coarse to fine; the nearest ready frame is drawn while the exact one decodes. */
(() => {
  const root = document.documentElement, hero = document.querySelector("[data-film]"), nav = document.querySelector("[data-nav]");
  const onFilm = () => nav.classList.toggle("on-film", hero.getBoundingClientRect().bottom > 70);
  addEventListener("scroll", onFilm, { passive: true }); onFilm();
  if (!root.classList.contains("film-on")) return;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove("film-on"); return; }
  gsap.registerPlugin(ScrollTrigger);

  /* stitched line between sections */
  document.querySelectorAll("[data-thread]").forEach((svg) => {
    const line = svg.querySelector(".thread__line");
    line.setAttribute("pathLength", 1);
    gsap.fromTo(line, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: svg, start: "top 88%", end: "bottom 42%", scrub: 0.6 } });
  });

  const N = 361, canvas = hero.querySelector("[data-canvas]"), ctx = canvas.getContext("2d");
  const small = innerWidth <= 760, dir = `img/film/${small ? "sm" : "lg"}/`;
  /* horizontal focus per keyframe, so the stitches stay in view on narrow screens */
  const FOCUS = [[0, 0.36], [0.333, 0.5], [0.667, 0.34], [1, 0.22]];
  const focusAt = (p) => { for (let i = 1; i < FOCUS.length; i++) if (p <= FOCUS[i][0]) { const [a, x] = FOCUS[i - 1], [b, y] = FOCUS[i]; return x + ((p - a) / (b - a)) * (y - x); } return 0.22; };
  const blobs = new Array(N), ready = new Map(), busy = new Set(), KEEP = small ? 26 : 16;
  let cur = 0, drawn = -1, heading = 1;

  const paint = (i) => {
    const bm = ready.get(i); if (!bm) return;
    const W = canvas.width, H = canvas.height, s = Math.max(W / bm.width, H / bm.height), w = bm.width * s, h = bm.height * s;
    const fx = W / H < 1.3 ? focusAt(i / (N - 1)) : 0.5;
    ctx.drawImage(bm, Math.min(0, Math.max(W - w, W / 2 - w * fx)), (H - h) / 2, w, h);
    drawn = i; hero.classList.add("is-live");
  };
  const draw = () => {
    if (ready.has(cur)) { if (drawn !== cur) paint(cur); return; }
    let best = -1; for (const i of ready.keys()) if (best < 0 || Math.abs(i - cur) < Math.abs(best - cur)) best = i;
    if (best >= 0 && best !== drawn && (drawn < 0 || Math.abs(best - cur) < Math.abs(drawn - cur))) paint(best);
  };
  const decode = (i) => {
    if (i < 0 || i >= N || !blobs[i] || ready.has(i) || busy.has(i) || busy.size > 5) return;
    busy.add(i);
    createImageBitmap(blobs[i]).then((bm) => {
      ready.set(i, bm);
      while (ready.size > KEEP) { let far = -1; for (const k of ready.keys()) if (far < 0 || Math.abs(k - cur) > Math.abs(far - cur)) far = k; ready.get(far).close(); ready.delete(far); }
      draw();
    }).catch(() => {}).finally(() => { busy.delete(i); if (!ready.has(cur)) want(); });
  };
  const nearestBlob = () => { for (let d = 0; d < N; d++) { if (blobs[cur + d]) return cur + d; if (blobs[cur - d]) return cur - d; } return -1; };
  const want = () => { decode(nearestBlob()); for (let k = 1; k <= 5; k++) decode(cur + k * heading); decode(cur - heading); };

  const order = [], seen = new Set();
  for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  const pull = async () => {
    while (order.length) {
      const i = order.shift();
      for (let t = 0; t < 2 && !blobs[i]; t++) try { const r = await fetch(`${dir}${String(i + 1).padStart(3, "0")}.webp`); if (r.ok) blobs[i] = await r.blob(); } catch {}
      if (Math.abs(i - cur) < 9) want();
    }
  };
  const start = () => { for (let k = 0; k < 8; k++) pull(); };
  document.readyState === "complete" ? start() : addEventListener("load", start, { once: true });

  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect();
    const w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; const k = drawn; drawn = -1; ready.has(k) ? paint(k) : draw(); }
  };
  new ResizeObserver(fit).observe(canvas); fit();

  const film = { f: 0 }, phases = hero.querySelectorAll("[data-phase]"), marks = hero.querySelectorAll("[data-marks] li");
  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom bottom", scrub: 0.5 },
    onUpdate() {
      const n = Math.round(film.f); if (n !== cur) { heading = n > cur ? 1 : -1; cur = n; want(); draw(); }
      const p = tl.progress(); marks.forEach((m, i) => m.style.setProperty("--m", Math.min(1, Math.max(0, p * 4 - i)).toFixed(3)));
    },
  });
  /* camera rests a moment on each keyframe so the line can be read */
  const K = [0, (N - 1) / 3, (2 * (N - 1)) / 3, N - 1].map(Math.round);
  tl.to(film, { f: K[1], duration: 1 }, 0.12).to(film, { f: K[2], duration: 1 }, 1.4).to(film, { f: K[3], duration: 1 }, 2.68).to({}, { duration: 0.5 }, 3.68);
  const show = (el, t) => tl.fromTo(el, { autoAlpha: 0, yPercent: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: 0.24, ease: "power2.out" }, t);
  const hide = (el, t) => tl.to(el, { autoAlpha: 0, y: -28, duration: 0.2, ease: "power1.in" }, t);
  hide(phases[0], 0.42);
  show(phases[1], 0.86); hide(phases[1], 1.62);
  show(phases[2], 2.12); hide(phases[2], 2.9);
  show(phases[3], 3.36);
  window.FILM = { state: () => ({ cur, drawn, have: blobs.filter(Boolean).length, N }) };
})();
