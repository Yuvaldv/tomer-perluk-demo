/* shared premium sections: progress bar, counters, parallax, pinned gallery, process line, mobile menu. Runs after kit.js. */
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const desk = matchMedia("(min-width: 901px)");

  /* mobile menu */
  const burger = $("[data-burger]"), menu = $("[data-mmenu]");
  if (burger && menu) {
    const set = (open) => {
      burger.setAttribute("aria-expanded", open);
      menu.classList.toggle("is-open", open);
      menu.toggleAttribute("inert", !open);
      document.documentElement.style.overflow = open ? "hidden" : "";
    };
    set(false);
    burger.addEventListener("click", () => set(burger.getAttribute("aria-expanded") !== "true"));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => set(false)));
    addEventListener("keydown", (e) => e.key === "Escape" && set(false));
  }

  /* counters */
  const fmt = (v, d) => v.toFixed(d);
  const cio = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (!en.isIntersecting) return;
    cio.unobserve(en.target);
    const el = en.target, to = parseFloat(el.dataset.count), d = (el.dataset.count.split(".")[1] || "").length;
    const suffix = el.dataset.suffix || "";
    if (reduced) { el.textContent = fmt(to, d) + suffix; return; }
    const t0 = performance.now(), dur = 1600;
    const tick = (t) => {
      const k = clamp((t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt(to * e, d) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  $$("[data-count]").forEach((el) => cio.observe(el));

  /* scroll-linked bits */
  const bar = $(".progress");
  const para = $$(".media img, .ctaband > img");
  const gal = $("[data-gallery]"), track = gal && $(".gallery__track", gal);
  const proc = $$(".process");
  let galDist = 0;

  const sizeGallery = () => {
    if (!gal) return;
    if (!desk.matches || reduced) { gal.style.height = ""; galDist = 0; track.style.setProperty("--gx", 0); return; }
    galDist = Math.max(0, track.scrollWidth - innerWidth);
    gal.style.height = `${innerHeight + galDist}px`;
  };
  sizeGallery();
  addEventListener("resize", sizeGallery);
  addEventListener("load", sizeGallery);
  desk.addEventListener?.("change", sizeGallery);

  const vh = () => innerHeight;
  const frame = () => {
    const max = document.documentElement.scrollHeight - vh();
    bar && bar.style.setProperty("--sp", clamp(scrollY / Math.max(1, max)).toFixed(4));
    if (!reduced) {
      for (const img of para) {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh() + 100) continue;
        const k = (r.top + r.height / 2 - vh() / 2) / vh();
        img.style.setProperty("--py", (k * -60).toFixed(1));
      }
    }
    if (gal && galDist) {
      const r = gal.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - vh()));
      track.style.setProperty("--gx", (p * galDist).toFixed(1)); // RTL: content overflows left, so shift right
      gal.style.setProperty("--gp", p.toFixed(4));
    }
    for (const el of proc) {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--pp", clamp((vh() * 0.8 - r.top) / (r.height + vh() * 0.2)).toFixed(4));
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  /* magnetic buttons (fine pointers) */
  if (!reduced && matchMedia("(pointer: fine)").matches) {
    $$("[data-magnetic]").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
      });
      b.addEventListener("pointerleave", () => (b.style.transform = ""));
    });
  }

  /* faq: one open at a time */
  $$(".faq details").forEach((d, _, all) => d.addEventListener("toggle", () => {
    if (d.open) all.forEach((o) => o !== d && (o.open = false));
  }));
})();
