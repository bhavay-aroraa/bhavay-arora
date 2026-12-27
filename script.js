(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Theme toggle (light = lime, dark = black + orange). Remembers choice.
  const root = document.documentElement, tbtn = $("#theme"), meta = $('meta[name="theme-color"]');
  const applyTheme = (t) => {
    if (t === "dark") root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
    tbtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    if (meta) meta.setAttribute("content", t === "dark" ? "#0c0c0c" : "#fdf5ef");
  };
  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  tbtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.classList.add("theming"); applyTheme(next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    setTimeout(() => root.classList.remove("theming"), 600);
  });

  $("#year").textContent = new Date().getFullYear();

  // Ticker: duplicate for seamless loop
  const tk = $("#ticker"); tk.innerHTML += tk.innerHTML;

  // Reveal on scroll (staggered among siblings) + manifesto highlight wipe
  $$(".rv").forEach((el) => {
    const sibs = [...el.parentElement.children].filter((n) => n.classList.contains("rv"));
    el.style.setProperty("--rd", Math.max(0, sibs.indexOf(el)) * 0.1 + "s");
  });
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  $$(".rv, .hl").forEach((el) => io.observe(el));
  setTimeout(() => $$(".rv:not(.in), .hl:not(.in)").forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("in"); }), 2500);

  // Nav: highlight current section
  const links = $$(".nav nav a");
  const sections = links.map((a) => $("#" + a.dataset.s));
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.dataset.s === e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => s && spy.observe(s));
  addEventListener("scroll", () => { if (scrollY < 200) links.forEach((a) => a.classList.remove("on")); }, { passive: true });

  // Hero photo: gentle mouse parallax
  const photo = $("#photo");
  if (!reduce && matchMedia("(hover:hover)").matches) {
    addEventListener("pointermove", (e) => {
      const x = (e.clientX / innerWidth - 0.5) * 2, y = (e.clientY / innerHeight - 0.5) * 2;
      photo.style.transform = `translate(${x * 10}px, ${y * 8}px) rotate(${x * 1.2}deg)`;
    }, { passive: true });
  }

  // Selected work: vertical scroll drives sideways movement (desktop)
  const pin = $("#work"), sticky = $(".work-sticky"), track = $("#track"), cards = $$(".card"), dots = $$("#dots i");
  let dist = 0;
  const desktop = () => innerWidth > 960;
  function sizePin() {
    if (!desktop()) { pin.style.height = ""; track.style.transform = ""; cards.forEach((c) => (c.style.transform = "")); return; }
    dist = Math.max(0, track.scrollWidth - innerWidth);
    pin.style.height = dist + sticky.offsetHeight + innerHeight * 0.15 + "px";
  }
  let ticking = false;
  function update() {
    ticking = false;
    if (!desktop()) return;
    const r = pin.getBoundingClientRect();
    const range = pin.offsetHeight - sticky.offsetHeight;
    const p = clamp((74 - r.top) / Math.max(1, range));
    const x = -Math.min(1, p / 0.88) * dist;
    track.style.transform = `translate3d(${x}px,0,0)`;
    cards.forEach((c) => {
      const b = c.getBoundingClientRect();
      const d = clamp(Math.abs(b.left + b.width / 2 - innerWidth / 2) / (innerWidth * 0.55));
      c.style.transform = `translateY(${d * 16}px) scale(${1 - d * 0.07})`;
    });
    const idx = Math.round(clamp(p / 0.88) * (dots.length - 1));
    dots.forEach((d, i) => d.classList.toggle("on", i === idx));
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", () => { sizePin(); req(); });
  addEventListener("load", () => { sizePin(); update(); });
  addEventListener("pageshow", () => { sizePin(); update(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { sizePin(); update(); });
  if (window.ResizeObserver) new ResizeObserver(() => { sizePin(); req(); }).observe(track);
  sizePin(); update();

  // Mobile: swipe track updates dots (hidden) — nothing needed

  // Process: step highlights as it scrolls into view, and on hover
  const steps = $$("#steps li");
  const setStep = (i) => steps.forEach((s, k) => s.classList.toggle("on", k === i));
  steps.forEach((s, i) => s.addEventListener("pointerenter", () => setStep(i)));
  const stepsEl = $("#steps");
  let cur = 0, timer = null;
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting && !reduce) timer = setInterval(() => { cur = (cur + 1) % steps.length; setStep(cur); }, 1800);
  }, { threshold: 0.4 }).observe(stepsEl);
})();

// Count-up for impact numbers (final text is already in the HTML, so no-JS still shows it)
(() => {
  const els = document.querySelectorAll(".big[data-count]");
  if (!els.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const run = (el) => {
    const to = +el.dataset.count, pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(to * e) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
})();
