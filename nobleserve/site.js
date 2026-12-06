// Counts the figures up once when they scroll into view.
(() => {
  const figures = document.querySelectorAll("[data-count]:not([data-count-plain])");
  if (!figures.length || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const run = (el) => {
    const target = Number(el.dataset.count);
    const start = performance.now();
    const duration = 1400;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      run(entry.target);
    }
  }, { threshold: 0.6 });
  for (const el of figures) { el.textContent = "0"; observer.observe(el); }
})();

// Whole cards are clickable, not only their button or title link: the industry slides,
// the home service cards, the home case study, index rows and list items with one link.
// The real link stays in place for keyboards and screen readers; a click anywhere else on
// the card follows it. A drag (swiping the slider) or a text selection doesn't count as a click.
(() => {
  const cards = ".slider_slide, .card.is-icon-left, .review-block_card, .ns-rule.is-index .ns-rule_row, .w-richtext li";
  for (const card of document.querySelectorAll(cards)) {
    const links = [...card.querySelectorAll("a[href]")];
    if (new Set(links.map((a) => a.getAttribute("href"))).size !== 1 || card.querySelector("button, input, select, textarea")) continue;
    const link = links[0];
    card.classList.add("ns-hit");
    let down = null;
    card.addEventListener("pointerdown", (event) => { down = [event.clientX, event.clientY]; });
    card.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) return;
      if (down && Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 6) return;
      if (String(getSelection?.() || "")) return;
      if (event.metaKey || event.ctrlKey) { window.open(link.href, "_blank", "noopener"); return; }
      link.click();
    });
  }
})();
