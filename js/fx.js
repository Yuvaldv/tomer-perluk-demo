/* motion layer: opt-in via data attributes.
   [data-split] word rise · [data-scrub] words light on scroll · [data-stack] stacking cards · [data-zoom] frame zoom
   [data-draw] svg strokes draw · [data-scrolly] sticky storytelling · [data-fan] fanned items · velocity .band__track */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const desk = matchMedia("(min-width: 901px)");
  if (reduced) { $$("[data-split]").forEach((el) => el.classList.add("is-in")); return; }

  const splitWords = (el, cls) => {
    let i = 0; const out = [];
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
          const o = document.createElement("span"); o.className = cls;
          const inner = document.createElement("span"); inner.textContent = p; inner.style.setProperty("--i", i++);
          o.appendChild(inner); frag.appendChild(o); out.push(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !/^(BR|SVG|BDI)$/i.test(n.tagName)) walk(n);
    });
    walk(el); return out;
  };

  const sio = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("is-in"); sio.unobserve(en.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  $$("[data-split]").forEach((el) => { el.classList.remove("reveal"); splitWords(el, "sw"); sio.observe(el); });
  /* clipped media can't trigger its own observer (zero visible area), so watch its parent */
  const mio = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.__media.forEach((m) => m.classList.add("is-in")); mio.unobserve(en.target); }
  }), { threshold: 0.12 });
  $$(".media.reveal").forEach((m) => { const p = m.parentElement; (p.__media ||= []).push(m); mio.observe(p); });
  $$("mark.hl").forEach((m) => { if (!m.closest("[data-split], .reveal")) sio.observe(m); });

  const scrubs = $$("[data-scrub]").map((el) => ({ el, words: splitWords(el, "sc"), n: -1 }));
  const stacks = $$("[data-stack]").map((el) => {
    const cards = $$(":scope > .stack__card", el); cards.forEach((c, i) => c.style.setProperty("--n", i)); return cards;
  });
  const zooms = $$("[data-zoom]");
  const draws = $$("[data-draw]").map((svg) => ({ svg, paths: $$("path, line, polyline, circle, ellipse", svg).map((p) => {
    const len = p.getTotalLength ? p.getTotalLength() : 1000;
    p.style.strokeDasharray = len; p.style.strokeDashoffset = len; return { p, len };
  }) }));
  const scrollies = $$("[data-scrolly]").map((el) => ({ el, steps: $$("[data-step]", el), shots: $$("[data-shot]", el), idx: -1 }));
  const fans = $$("[data-fan]");
  const bands = $$(".band__track").map((t) => { t.style.animation = "none"; return { t, x: 0 }; });

  let lastY = scrollY, vel = 0, dir = 1;
  const frame = () => {
    const vh = innerHeight, dy = scrollY - lastY; lastY = scrollY;
    if (dy) dir = dy > 0 ? 1 : -1;
    vel = vel * 0.9 + Math.min(Math.abs(dy), 120) * 0.1;
    for (const b of bands) {
      const half = b.t.scrollWidth / 2 || 1;
      b.x = (((b.x + (0.55 + vel * 0.22) * dir) % half) + half) % half;
      b.t.style.transform = `translate3d(${b.x.toFixed(1)}px,0,0)`;
    }
    for (const s of scrubs) {
      const r = s.el.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) continue;
      const n = Math.round(clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3)) * s.words.length);
      if (n !== s.n) { s.words.forEach((w, i) => w.classList.toggle("on", i < n)); s.n = n; }
    }
    for (const cards of stacks) for (let i = 0; i < cards.length; i++) {
      const a = cards[i], b = cards[i + 1];
      if (!b) { a.style.setProperty("--k", 0); continue; }
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      a.style.setProperty("--k", clamp(1 - (rb.top - ra.top) / Math.max(1, ra.height)).toFixed(3));
    }
    for (const z of zooms) {
      const r = z.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) continue;
      z.style.setProperty("--z", clamp((vh - r.top) / (vh * 0.85)).toFixed(3));
    }
    for (const d of draws) {
      const r = d.svg.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) continue;
      const p = clamp((vh * 0.85 - r.top) / Math.max(1, r.height + vh * 0.25));
      for (const { p: path, len } of d.paths) path.style.strokeDashoffset = (len * (1 - p)).toFixed(1);
    }
    for (const s of scrollies) {
      let best = 0, bd = Infinity;
      s.steps.forEach((st, i) => { const r = st.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - vh * 0.5); if (d < bd) { bd = d; best = i; } });
      if (best !== s.idx) {
        s.idx = best; s.steps.forEach((st, i) => st.classList.toggle("is-active", i === best));
        const shot = s.steps[best].dataset.step; s.shots.forEach((sh) => sh.classList.toggle("is-active", sh.dataset.shot === shot));
      }
      const r = s.el.getBoundingClientRect();
      s.el.style.setProperty("--sp", clamp((vh * 0.5 - r.top) / Math.max(1, r.height)).toFixed(3));
    }
    for (const f of fans) {
      if (!desk.matches) { f.style.setProperty("--fan", 1); continue; }
      const r = f.getBoundingClientRect(); f.style.setProperty("--fan", clamp((vh * 0.95 - r.top) / (vh * 0.55)).toFixed(3));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
