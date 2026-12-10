// Decorative flower backdrop: plumeria, hibiscus, lily and cherry blossom,
// drawn as SVG and tucked around the edges of the viewport.
(function () {
  let uid = 0;

  function petals(count, path, fill, extra = "") {
    let out = "";
    for (let i = 0; i < count; i++) {
      out += `<g transform="rotate(${(360 / count) * i})"><path d="${path}" fill="${fill}" ${extra}/></g>`;
    }
    return out;
  }

  function grad(id, stops) {
    return `<radialGradient id="${id}" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse">${stops
      .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
      .join("")}</radialGradient>`;
  }

  function plumeria(white) {
    const id = `pl${uid++}`;
    const stops = white
      ? [[0, "#f3b93a"], [0.18, "#fbe39a"], [0.42, "#fffaf0"], [1, "#ffffff"]]
      : [[0, "#f2a12b"], [0.22, "#f6cd5c"], [0.55, "#f8e39d"], [1, "#fbf0c8"]];
    const petal =
      "M0,0 C-30,-12 -52,-55 -40,-82 C-30,-102 2,-106 22,-92 C40,-78 38,-48 22,-26 C14,-14 6,-5 0,0Z";
    const crease = "M0,0 Q-12,-40 -16,-74";
    let creases = "";
    for (let i = 0; i < 5; i++) {
      creases += `<path d="${crease}" transform="rotate(${72 * i})" fill="none" stroke="${
        white ? "rgba(220,190,120,.28)" : "rgba(200,140,40,.25)"
      }" stroke-width="1.6" stroke-linecap="round"/>`;
    }
    return `<svg viewBox="-110 -110 220 220"><defs>${grad(id, stops)}</defs>
      ${petals(5, petal, `url(#${id})`, 'stroke="#fffbea" stroke-width="2.5" stroke-linejoin="round"')}
      ${creases}</svg>`;
  }

  function hibiscus() {
    const id = `hb${uid++}`;
    const petal =
      "M0,0 C-45,-20 -70,-70 -45,-95 C-30,-108 -10,-100 0,-104 C12,-110 35,-108 50,-92 C72,-68 45,-20 0,0Z";
    let veins = "";
    for (let i = 0; i < 5; i++) {
      for (const dx of [-18, 0, 18]) {
        veins += `<path d="M0,0 Q${dx * 0.6},-45 ${dx},-85" transform="rotate(${72 * i})" fill="none" stroke="rgba(170,20,80,.18)" stroke-width="1.2"/>`;
      }
    }
    let pollen = "";
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      pollen += `<circle cx="${30 + Math.cos(a) * 7}" cy="${-62 + Math.sin(a) * 7}" r="3.2" fill="#f7c948"/>`;
    }
    return `<svg viewBox="-110 -110 220 220"><defs>${grad(id, [
      [0, "#9e0f45"], [0.18, "#d22d68"], [0.48, "#ef6797"], [1, "#f8a9c6"],
    ])}</defs>
      ${petals(5, petal, `url(#${id})`, 'stroke="#ffd6e4" stroke-width="1.6" stroke-linejoin="round"')}
      ${veins}
      <path d="M0,0 Q12,-30 30,-62" stroke="#e33f78" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${pollen}<circle cx="30" cy="-62" r="4" fill="#d6336c"/></svg>`;
  }

  function blossom() {
    const id = `bl${uid++}`;
    const petal =
      "M0,0 C-28,-15 -42,-60 -22,-82 C-14,-90 -5,-88 0,-79 C5,-88 14,-90 22,-82 C42,-60 28,-15 0,0Z";
    let stamens = "";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 22 + (i % 3) * 5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      stamens += `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="#e8758f" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="2.8" fill="#f2bd3c"/>`;
    }
    return `<svg viewBox="-110 -110 220 220"><defs>${grad(id, [
      [0, "#e44a74"], [0.2, "#f496b0"], [0.55, "#fbd0dc"], [1, "#fff2f6"],
    ])}</defs>
      ${petals(5, petal, `url(#${id})`, 'stroke="#fff6f9" stroke-width="2" stroke-linejoin="round"')}
      ${stamens}<circle r="6" fill="#f7d36b"/></svg>`;
  }

  function lily() {
    const id = `ly${uid++}`;
    const petal = "M0,0 C-24,-25 -22,-72 0,-102 C22,-72 24,-25 0,0Z";
    let spots = "";
    let mids = "";
    for (let i = 0; i < 6; i++) {
      mids += `<path d="M0,-6 L0,-92" transform="rotate(${60 * i})" stroke="rgba(255,240,245,.7)" stroke-width="2.2" stroke-linecap="round"/>`;
      for (let k = 0; k < 6; k++) {
        const y = -18 - k * 7;
        const x = (k % 2 ? 5 : -5) + (k % 3) - 1;
        spots += `<circle cx="${x}" cy="${y}" r="1.7" fill="#8f1747" transform="rotate(${60 * i})"/>`;
      }
    }
    let stamens = "";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const x = Math.cos(a) * 46;
      const y = Math.sin(a) * 46;
      stamens += `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="#c9dd9a" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="6" ry="2.6" fill="#b5532b" transform="rotate(${(a * 180) / Math.PI} ${x} ${y})"/>`;
    }
    return `<svg viewBox="-110 -110 220 220"><defs>${grad(id, [
      [0, "#dfeaa8"], [0.16, "#f6b7cf"], [0.45, "#e2598f"], [1, "#f6b6cf"],
    ])}</defs>
      ${petals(6, petal, `url(#${id})`, 'stroke="#ffe4ee" stroke-width="1.6" stroke-linejoin="round"')}
      ${mids}${spots}${stamens}</svg>`;
  }

  const MAKERS = {
    plumeria: () => plumeria(false),
    plumeriaWhite: () => plumeria(true),
    hibiscus,
    blossom,
    lily,
  };

  // [type, x (fraction of width), y (fraction of height), size (× base), rotation]
  const LAYOUT = [
    ["plumeria", 0.03, 0.04, 1.3, 12],
    ["hibiscus", 0.17, -0.01, 0.62, -18],
    ["plumeriaWhite", 0.1, 0.2, 0.5, 30],
    ["plumeria", 0.98, 0.03, 1.2, -24],
    ["lily", 1.0, 0.36, 0.85, 14],
    ["blossom", 0.0, 0.52, 0.48, 8],
    ["plumeriaWhite", 0.97, 0.64, 0.55, -6],
    ["plumeria", 0.04, 0.95, 1.35, -8],
    ["blossom", 0.2, 0.95, 0.5, 22],
    ["lily", 0.32, 0.97, 0.6, -30],
    ["plumeria", 0.96, 0.95, 1.05, 36],
    ["hibiscus", 0.82, 0.97, 0.62, 10],
    ["blossom", 0.66, 0.94, 0.38, -12],
  ];

  function build() {
    let layer = document.querySelector(".flora");
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "flora";
      layer.setAttribute("aria-hidden", "true");
      document.body.prepend(layer);
      LAYOUT.forEach(([type], i) => {
        const el = document.createElement("div");
        el.className = `flower flower-${type}`;
        el.innerHTML = MAKERS[type]();
        el.style.setProperty("--dur", `${9 + (i % 5) * 1.7}s`);
        el.style.setProperty("--delay", `${-(i * 1.3)}s`);
        layer.appendChild(el);
      });
    }
    place(layer);
  }

  function place(layer) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const base = Math.max(120, Math.min(300, Math.min(w, h * 1.1) * 0.24));
    [...layer.children].forEach((el, i) => {
      const [, x, y, size, rot] = LAYOUT[i];
      const px = Math.round(base * size);
      el.style.width = `${px}px`;
      el.style.height = `${px}px`;
      el.style.left = `${Math.round(x * w)}px`;
      el.style.top = `${Math.round(y * h)}px`;
      el.style.setProperty("--r", `${rot}deg`);
    });
  }

  let t;
  window.addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(() => place(document.querySelector(".flora")), 120);
  });

  build();
})();
