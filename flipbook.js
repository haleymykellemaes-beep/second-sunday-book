const TOTAL = 33; // PDF pages 1–32 + final QR sample page
const CACHE = "turns-words-dec8";
const TURN_MS = 680;
const SETTLE_MS = 520;

// Cover alone, then blank | Proverbs (page 2 on the right) so the verse
// doesn't open on the left. Story pages pair as 3|4 … 31|32, then QR alone.
// Phones held upright show one page at a time so the words stay readable.
const singleMQ = window.matchMedia("(max-width: 720px) and (orientation: portrait)");
let SINGLE_MODE = singleMQ.matches;

function buildSpreads() {
  if (SINGLE_MODE) {
    const out = [];
    for (let p = 1; p <= TOTAL; p++) out.push({ left: null, right: p });
    return out;
  }
  const storyLast = TOTAL - 1; // last PDF page before QR
  const spreads = [
    { left: null, right: 1 },
    { left: "blank", right: 2 },
  ];
  for (let p = 3; p <= storyLast; p += 2) {
    const left = p;
    const right = p + 1 <= storyLast ? p + 1 : null;
    spreads.push({ left, right });
  }
  // Closing QR sample card — alone on the right, like the cover.
  spreads.push({ left: null, right: TOTAL });
  return spreads;
}

let SPREADS = buildSpreads();

// Full-page rasters: soft “text” settle for verse/dedication/text-panel pages,
// gentle zoom settle for illustration-heavy pages. (Cannot animate words inside PNGs.)
const TEXTISH = new Set([
  2, // Proverbs
  3, // dedication
  9, 10, 11, 12, 13, 14, 15, 16, // early story text panels
  17, 18, 19, 20, 21, 22, 23, // mid story text panels
  25, 26, 27, 28, 31, // later text panels
  33, // QR sample
]);

const state = { index: 0, turning: false, turnId: 0 };

const $ = (id) => document.getElementById(id);
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function pageSrc(n) {
  const num = String(n).padStart(2, "0");
  return `pages/page-${num}.png?v=${CACHE}`;
}

function setPage(figureId, imgId, pageNum) {
  const figure = $(figureId);
  const img = $(imgId);
  figure.classList.remove("is-blank");

  if (pageNum == null) {
    figure.hidden = true;
    img.removeAttribute("src");
    img.alt = "";
    return;
  }

  figure.hidden = false;

  if (pageNum === "blank") {
    figure.classList.add("is-blank");
    img.removeAttribute("src");
    img.alt = "";
    return;
  }

  img.src = pageSrc(pageNum);
  img.alt = `Page ${pageNum}`;
}

function labelFor(spread) {
  const { left, right } = spread;
  const L = left === "blank" ? null : left;
  const R = right === "blank" ? null : right;
  if (L == null && R != null) return `${R}`;
  if (R == null && L != null) return `${L}`;
  return `${L}–${R}`;
}

function isSingle(spread) {
  const hasLeft = spread.left != null;
  const hasRight = spread.right != null;
  return !(hasLeft && hasRight);
}

function playSettle() {}

/** Load + decode images before they are shown so nothing pops in mid-turn. */
const decoded = new Map();
function ensureDecoded(pageNum) {
  if (pageNum == null || pageNum === "blank") return Promise.resolve();
  const src = pageSrc(pageNum);
  if (!decoded.has(src)) {
    const img = new Image();
    img.src = src;
    const p = (img.decode ? img.decode() : Promise.resolve()).catch(() => {});
    decoded.set(src, { img, p });
  }
  return decoded.get(src).p;
}

function ensureSpreadDecoded(spread) {
  // Never wait forever on a slow network — cap at 1.5s.
  return Promise.race([
    Promise.all([ensureDecoded(spread.left), ensureDecoded(spread.right)]),
    wait(1500),
  ]);
}

function render() {
  const spread = SPREADS[state.index];
  const atStart = state.index === 0;
  const atEnd = state.index === SPREADS.length - 1;

  $("spread").classList.toggle("is-single", isSingle(spread));
  $("spread").classList.toggle(
    "is-cover",
    spread.left == null && spread.right === 1
  );

  setPage("page-left", "img-left", spread.left);
  setPage("page-right", "img-right", spread.right);

  const label = labelFor(spread);
  $("count").textContent = `${label} / ${TOTAL}`;
  document.title = `${label} · Second Sunday at Grammie's`;

  $("prev").disabled = atStart || state.turning;
  $("next").disabled = atEnd || state.turning;
  $("edge-prev").disabled = atStart || state.turning;
  $("edge-next").disabled = atEnd || state.turning;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function leafSrc(pageNum) {
  if (pageNum == null || pageNum === "blank") return "";
  return pageSrc(pageNum);
}

function lockStageHeight(px) {
  const stage = $("book-stage");
  const h =
    px != null
      ? Math.ceil(px)
      : Math.ceil(stage.getBoundingClientRect().height);
  stage.style.minHeight = `${h}px`;
  stage.style.height = `${h}px`;
}

function unlockStageHeight() {
  const stage = $("book-stage");
  stage.style.minHeight = "";
  stage.style.height = "";
}

function resetFlipperPlacement(flipper) {
  flipper.style.top = "";
  flipper.style.bottom = "";
  flipper.style.left = "";
  flipper.style.right = "";
  flipper.style.width = "";
  flipper.style.height = "";
  flipper.style.transformOrigin = "";
}

/** Place the hinged leaf exactly over the page being turned (fixes cover/single). */
function placeFlipper(flipper, pageEl, goingNext) {
  const stage = $("book-stage");
  const stageRect = stage.getBoundingClientRect();
  const pageRect = pageEl.getBoundingClientRect();

  flipper.style.top = `${pageRect.top - stageRect.top}px`;
  flipper.style.bottom = "auto";
  flipper.style.height = `${pageRect.height}px`;
  flipper.style.width = `${pageRect.width}px`;
  flipper.style.left = `${pageRect.left - stageRect.left}px`;
  flipper.style.right = "auto";
  flipper.style.transformOrigin = goingNext ? "left center" : "right center";
}

function cleanupTurn() {
  const stage = $("book-stage");
  const sheet = $("sheet");
  const flipper = $("flipper");
  const front = $("flip-front-img");
  const back = $("flip-back-img");

  flipper.classList.remove("is-flipping", "is-active", "dir-next", "dir-prev", "peel-out", "peel-in");
  stage.classList.remove("is-turning-next", "is-turning-prev");
  sheet.classList.remove("is-turning");
  $("spread").classList.remove("is-soft-out", "is-soft-in");
  resetFlipperPlacement(flipper);

  $("page-left").style.visibility = "";
  $("page-right").style.visibility = "";

  front.removeAttribute("src");
  back.removeAttribute("src");
  back.style.visibility = "";
  $("flip-back").classList.remove("is-paper");

  unlockStageHeight();
}

async function softCrossfade(delta) {
  const stage = $("book-stage");
  const spreadEl = $("spread");
  const beforeH = stage.getBoundingClientRect().height;
  lockStageHeight(beforeH);
  spreadEl.classList.add("is-soft-out");
  await wait(200);

  state.index += delta;
  render();
  await Promise.all(
    ["img-left", "img-right"].map((id) => {
      const im = $(id);
      return im.src && im.decode ? im.decode().catch(() => {}) : null;
    })
  );
  unlockStageHeight();
  const afterH = stage.getBoundingClientRect().height;
  lockStageHeight(Math.max(beforeH, afterH));

  spreadEl.classList.remove("is-soft-out");
  void spreadEl.offsetWidth;
  spreadEl.classList.add("is-soft-in");
  await wait(320);
  spreadEl.classList.remove("is-soft-in");
  cleanupTurn();
}

/** Phone portrait: the page lifts away to the left (next) or lays back down (prev). */
async function singlePageTurn(delta, from, to) {
  const sheet = $("sheet");
  const flipper = $("flipper");
  const front = $("flip-front-img");
  const back = $("flip-back-img");
  const goingNext = delta > 0;

  lockStageHeight();
  sheet.classList.add("is-turning");
  back.removeAttribute("src");
  back.style.visibility = "hidden";

  // The leaf shows the old page (next) or the incoming page (prev).
  front.src = pageSrc(goingNext ? from.right : to.right);
  if (front.decode) await front.decode().catch(() => {});

  flipper.classList.remove("is-flipping", "is-active", "dir-next", "dir-prev", "peel-out", "peel-in");
  resetFlipperPlacement(flipper);
  placeFlipper(flipper, $("page-right"), true);

  if (goingNext) {
    // New page goes underneath (already decoded), old page lifts off the top.
    const under = $("img-right");
    under.src = pageSrc(to.right);
    if (under.decode) await under.decode().catch(() => {});
  }

  void flipper.offsetWidth;
  flipper.classList.add("is-active", goingNext ? "peel-out" : "peel-in");

  await new Promise((resolve) => {
    const done = (e) => {
      if (e && e.target !== flipper) return;
      flipper.removeEventListener("animationend", done);
      resolve();
    };
    flipper.addEventListener("animationend", done);
    setTimeout(done, TURN_MS + 120);
  });

  if (!goingNext) {
    // Leaf now fully covers the page: put the new page underneath first.
    const under = $("img-right");
    under.src = pageSrc(to.right);
    if (under.decode) await under.decode().catch(() => {});
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }

  state.index += delta;
  render();
  await new Promise((r) => requestAnimationFrame(r));
  flipper.classList.remove("peel-out", "peel-in");
  cleanupTurn();
}

async function animateTurn(delta) {
  const from = SPREADS[state.index];
  const to = SPREADS[state.index + delta];
  const stage = $("book-stage");
  const sheet = $("sheet");
  const flipper = $("flipper");
  const front = $("flip-front-img");
  const back = $("flip-back-img");
  const flipBack = $("flip-back");

  const goingNext = delta > 0;
  const frontPage = goingNext ? from.right : from.left;
  const backPage = goingNext ? to.left : to.right;
  const peelEl = goingNext ? $("page-right") : $("page-left");

  // Cover / single ↔ blank|Proverbs / QR: soft open/close (also when the
  // peel face is blank/null — previously those fell through to an instant jump).
  const needsSoft =
    isSingle(from) ||
    isSingle(to) ||
    frontPage === "blank" ||
    backPage === "blank";

  if (reducedMotion()) {
    state.index += delta;
    render();
    return;
  }

  await ensureSpreadDecoded(to);

  if (SINGLE_MODE) {
    await singlePageTurn(delta, from, to);
    return;
  }

  if (needsSoft) {
    await softCrossfade(delta);
    return;
  }

  if (!peelEl || peelEl.hidden || frontPage == null) {
    state.index += delta;
    render();
    return;
  }

  lockStageHeight();
  sheet.classList.add("is-turning");

  front.src = leafSrc(frontPage);
  back.src = leafSrc(backPage);
  back.style.visibility = "visible";
  flipBack.classList.remove("is-paper");
  await Promise.all([
    front.decode ? front.decode().catch(() => {}) : null,
    back.decode ? back.decode().catch(() => {}) : null,
  ]);

  flipper.classList.remove("is-flipping", "is-active", "dir-next", "dir-prev");
  resetFlipperPlacement(flipper);
  placeFlipper(flipper, peelEl, goingNext);

  // The page revealed underneath the leaf is the destination's same side.
  const underId = goingNext ? "img-right" : "img-left";
  const underPage = goingNext ? to.right : to.left;
  const underImg = $(underId);
  underImg.src = pageSrc(underPage);
  if (underImg.decode) await underImg.decode().catch(() => {});

  // The side the leaf lands on: swap it while the leaf covers it, so it is
  // already showing the new page (fully decoded) before the leaf goes away.
  const landId = goingNext ? "img-left" : "img-right";
  const landPage = goingNext ? to.left : to.right;
  const landImg = $(landId);

  void flipper.offsetWidth;
  flipper.classList.add("is-active", goingNext ? "dir-next" : "dir-prev");
  flipper.classList.add("is-flipping");

  const landed = new Promise((resolve) => {
    const done = (e) => {
      if (e && e.target !== flipper) return; // ignore the shade's animationend
      flipper.removeEventListener("animationend", done);
      resolve();
    };
    flipper.addEventListener("animationend", done);
    setTimeout(done, TURN_MS + 120);
  });

  // Past halfway the leaf is over the landing side — swap it now.
  await wait(TURN_MS * 0.55);
  let landReady = Promise.resolve();
  if (landPage != null && landPage !== "blank") {
    landImg.src = pageSrc(landPage);
    landImg.alt = `Page ${landPage}`;
    landReady = landImg.decode ? landImg.decode().catch(() => {}) : landReady;
  }

  await Promise.all([landed, landReady]);
  // Let the browser paint the swapped page under the leaf before removing it.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  state.index += delta;
  render();
  await new Promise((r) => requestAnimationFrame(r));
  cleanupTurn();
}

async function go(delta) {
  if (state.turning) return;
  const next = state.index + delta;
  if (next < 0 || next >= SPREADS.length) return;

  const turnId = ++state.turnId;
  state.turning = true;
  render(); // disable controls during turn
  try {
    await animateTurn(delta);
  } catch (err) {
    cleanupTurn();
    console.warn("page turn interrupted", err);
  } finally {
    if (turnId === state.turnId) {
      state.turning = false;
      render();
      preloadNeighbors();
    }
  }
}

function preloadNeighbors() {
  for (const offset of [1, -1, 2]) {
    const i = state.index + offset;
    if (i < 0 || i >= SPREADS.length) continue;
    ensureDecoded(SPREADS[i].left);
    ensureDecoded(SPREADS[i].right);
  }
}

$("prev").addEventListener("click", () => go(-1));
$("next").addEventListener("click", () => go(1));
$("edge-prev").addEventListener("click", () => go(-1));
$("edge-next").addEventListener("click", () => go(1));

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    go(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    go(1);
  }
});

// Swipe to turn on touch screens.
(() => {
  let x0 = null;
  let y0 = null;
  const sheet = $("sheet");
  sheet.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
  }, { passive: true });
  sheet.addEventListener("touchend", (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
  }, { passive: true });
})();

// Rotate phone / resize window: switch between one page and two-page spreads,
// staying on the same page.
singleMQ.addEventListener("change", () => {
  const cur = SPREADS[state.index];
  const page = [cur.left, cur.right].find((p) => typeof p === "number") || 1;
  SINGLE_MODE = singleMQ.matches;
  SPREADS = buildSpreads();
  const i = SPREADS.findIndex((s) => s.left === page || s.right === page);
  state.index = i < 0 ? 0 : i;
  render();
  preloadNeighbors();
});

render();
preloadNeighbors();
playSettle(SPREADS[state.index]);
