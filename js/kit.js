/* shared kit: Lenis, nav, anchors, reveals, smoothed hero progress.
   A site's hero script sets window.HERO = { update(p, raw) } ; p is 0..1 over [data-hero]. */
(() => {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  window.KIT = { reduced, clamp, $, $$ };

  let lenis = null;
  if (window.Lenis && !reduced) lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const el = id.length > 1 ? $(id) : document.body;
    if (!el) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(el, { offset: id === "#top" ? 0 : -60, duration: 1.4 }) : el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }));

  const nav = $("[data-nav]");
  let lastY = 0;
  const onNav = () => {
    const y = scrollY;
    nav.classList.toggle("is-scrolled", y > 20);
    if (y > innerHeight && y > lastY + 4) nav.classList.add("is-hidden");
    else if (y < lastY - 4) nav.classList.remove("is-hidden");
    lastY = y;
  };
  addEventListener("scroll", onNav, { passive: true });

  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
  $$(".reveal").forEach((el) => {
    const i = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.transitionDelay = `${Math.min(i, 5) * 70}ms`;
    io.observe(el);
  });

  const hero = $("[data-hero]");
  let p = 0;
  const raw = () => {
    if (!hero) return 0;
    const r = hero.getBoundingClientRect();
    const len = Math.max(1, r.height - innerHeight);
    return clamp(-r.top / len);
  };
  const frame = (t) => {
    lenis && lenis.raf(t);
    if (hero) {
      const target = raw();
      p = reduced ? target : p + (target - p) * 0.12;
      if (Math.abs(target - p) < 0.0005) p = target;
      hero.style.setProperty("--p", p.toFixed(4));
      window.HERO && window.HERO.update(p, target, t);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("is-ready")));
})();
