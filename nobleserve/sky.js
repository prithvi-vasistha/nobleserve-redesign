// Home page sky. The template fakes notched image corners and edge fades by painting
// blocks in the page color (#0a0a0a) on top. With light behind the page those blocks
// would show, so this turns them into a real clip-path and real masks instead.
(() => {
  if (!document.querySelector(".ns-sky")) return;
  document.documentElement.classList.add("ns-has-sky");

  const notched = [
    { box: ".image-wrapper", shape: ":scope > .image_shape" },
    { box: ".bg-image", shape: ":scope > .cta-image_shape" },
  ];

  // Outline of the box minus the shape rectangles, traced on the grid their edges make.
  const outline = (w, h, rects) => {
    const xs = [...new Set([0, w, ...rects.flatMap((r) => [r.x0, r.x1])])].sort((a, b) => a - b);
    const ys = [...new Set([0, h, ...rects.flatMap((r) => [r.y0, r.y1])])].sort((a, b) => a - b);
    const open = (i, j) => {
      if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
      const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
      return !rects.some((r) => cx > r.x0 && cx < r.x1 && cy > r.y0 && cy < r.y1);
    };
    // Directed boundary edges, clockwise around open cells.
    const next = new Map();
    const key = (x, y) => `${x},${y}`;
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      if (!open(i, j)) continue;
      const [l, r, t, b] = [xs[i], xs[i + 1], ys[j], ys[j + 1]];
      if (!open(i, j - 1)) next.set(key(l, t), [r, t]);
      if (!open(i + 1, j)) next.set(key(r, t), [r, b]);
      if (!open(i, j + 1)) next.set(key(r, b), [l, b]);
      if (!open(i - 1, j)) next.set(key(l, b), [l, t]);
    }
    const start = next.keys().next().value;
    if (!start) return [];
    const points = [];
    let at = start.split(",").map(Number);
    for (let guard = 0; guard < 400; guard++) {
      points.push(at);
      at = next.get(key(...at));
      if (!at || key(...at) === start) break;
    }
    // Drop points that sit on a straight line.
    return points.filter((p, i) => {
      const a = points[(i - 1 + points.length) % points.length], c = points[(i + 1) % points.length];
      return !((a[0] === p[0] && p[0] === c[0]) || (a[1] === p[1] && p[1] === c[1]));
    });
  };

  // SVG path with every corner rounded: outer box corners by the box radius, notch corners by the shape radius.
  const rounded = (points, w, h, outer, inner) => points.map((p, i) => {
    const a = points[(i - 1 + points.length) % points.length], c = points[(i + 1) % points.length];
    const corner = (p[0] === 0 || p[0] === w) && (p[1] === 0 || p[1] === h);
    const lenA = Math.hypot(a[0] - p[0], a[1] - p[1]), lenC = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const r = Math.min(corner ? outer : inner, lenA / 2, lenC / 2);
    const s = [p[0] + ((a[0] - p[0]) / lenA) * r, p[1] + ((a[1] - p[1]) / lenA) * r];
    const e = [p[0] + ((c[0] - p[0]) / lenC) * r, p[1] + ((c[1] - p[1]) / lenC) * r];
    const sweep = (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]) > 0 ? 1 : 0;
    return `${i ? "L" : "M"}${s[0].toFixed(1)} ${s[1].toFixed(1)}A${r} ${r} 0 0 ${sweep} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
  }).join("") + "Z";

  const clip = (box, shapeSelector) => {
    const shapes = [...box.querySelectorAll(shapeSelector)];
    const b = box.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const rects = shapes.filter((s) => getComputedStyle(s).display !== "none").map((s) => {
      const r = s.getBoundingClientRect();
      return { x0: Math.max(0, Math.round(r.left - b.left)), y0: Math.max(0, Math.round(r.top - b.top)), x1: Math.min(Math.round(b.width), Math.round(r.right - b.left)), y1: Math.min(Math.round(b.height), Math.round(r.bottom - b.top)) };
    }).filter((r) => r.x1 > r.x0 && r.y1 > r.y0);
    const w = Math.round(b.width), h = Math.round(b.height);
    const outer = parseFloat(getComputedStyle(box).borderTopLeftRadius) || parseFloat(getComputedStyle(box.querySelector("img") || box).borderTopLeftRadius) || 16;
    const inner = shapes.length ? parseFloat(getComputedStyle(shapes[0]).borderBottomRightRadius) || parseFloat(getComputedStyle(shapes[0]).borderTopLeftRadius) || outer : outer;
    box.style.clipPath = `path("${rounded(outline(w, h, rects), w, h, outer, inner)}")`;
    box.classList.add("ns-clipped");
  };

  const boxes = [];
  for (const { box, shape } of notched) {
    for (const el of document.querySelectorAll(box)) if (el.querySelector(shape)) boxes.push([el, shape]);
  }
  const redraw = () => boxes.forEach(([el, shape]) => clip(el, shape));
  redraw();
  // Shapes are sized in percent, so redraw only when a box changes size.
  const sizes = new ResizeObserver((entries) => entries.forEach((entry) => {
    const found = boxes.find(([el]) => el === entry.target);
    if (found) clip(...found);
  }));
  boxes.forEach(([el]) => sizes.observe(el));

  // Edge fades: measure the template's painted fade and use it as a mask instead.
  const fade = (wrap, selector, axis) => {
    const f = wrap.querySelector(selector);
    if (!f) return;
    const size = Math.round(axis === "x" ? f.getBoundingClientRect().width : f.getBoundingClientRect().height);
    wrap.style.setProperty("--ns-fade", `${size}px`);
    wrap.classList.add(axis === "x" ? "ns-fade-x" : "ns-fade-y");
  };
  document.querySelectorAll(".logo-marquee").forEach((el) => fade(el, ".logo-marquee_fadeout", "x"));
  document.querySelectorAll(".testimonials01_wrapper").forEach((el) => fade(el, ".testimonials01_fadeout", "y"));
})();
