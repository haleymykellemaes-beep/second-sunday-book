const TOTAL = 33; // PDF pages 1–32 + final QR sample page
const CACHE = "turns-words-dec8";
const TURN_MS = 420;
const SETTLE_MS = 520;

// Cover alone, then blank | Proverbs (page 2 on the right) so the verse
// doesn't open on the left. Story pages pair as 3|4 … 31|32, then QR alone.
function buildSpreads() {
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

const SPREADS = buildSpreads();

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

function clearSettle(figure) {
  figure.classList.remove("is-settling", "settle-rise", "settle-zoom");
}

function playSettle(spread) {
  if (reducedMotion()) return;

  const pairs = [
    ["page-left", spread.left],
    ["page-right", spread.right],
  ];

  for (const [id, pageNum] of pairs) {
    const figure = $(id);
    clearSettle(figure);
    if (pageNum == null || pageNum === "blank" || figure.hidden) continue;

    const kind = TEXTISH.has(pageNum) ? "settle-rise" : "settle-zoom";
    // Retrigger animation even when turning quickly between spreads.
    void figure.offsetWidth;
    figure.classList.add("is-settling", kind);
  }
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

  flipper.classList.remove("is-flipping", "is-active", "dir-next", "dir-prev");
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
  const sheet = $("sheet");
  const beforeH = stage.getBoundingClientRect().height;
  lockStageHeight(beforeH);
  sheet.classList.add("is-turning");
  stage.classList.add(delta > 0 ? "is-turning-next" : "is-turning-prev");
  $("spread").classList.add("is-soft-out");

  await wait(Math.min(220, TURN_MS * 0.45));
  state.index += delta;
  render();

  // Re-lock to the taller of before/after so single↔spread doesn't pop.
  unlockStageHeight();
  const afterH = stage.getBoundingClientRect().height;
  lockStageHeight(Math.max(beforeH, afterH));

  $("spread").classList.remove("is-soft-out");
  $("spread").classList.add("is-soft-in");

  await wait(Math.min(300, TURN_MS * 0.6));
  $("spread").classList.remove("is-soft-in");
  cleanupTurn();
  playSettle(SPREADS[state.index]);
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
    playSettle(SPREADS[state.index]);
    return;
  }

  if (needsSoft) {
    await softCrossfade(delta);
    return;
  }

  if (!peelEl || peelEl.hidden || frontPage == null) {
    state.index += delta;
    render();
    playSettle(SPREADS[state.index]);
    return;
  }

  lockStageHeight();
  sheet.classList.add("is-turning");

  front.src = leafSrc(frontPage);
  back.src = leafSrc(backPage);
  back.style.visibility = "visible";
  flipBack.classList.remove("is-paper");

  flipper.classList.remove("is-flipping", "is-active", "dir-next", "dir-prev");
  resetFlipperPlacement(flipper);
  placeFlipper(flipper, peelEl, goingNext);
  void flipper.offsetWidth;

  flipper.classList.add("is-active", goingNext ? "dir-next" : "dir-prev");
  stage.classList.add(goingNext ? "is-turning-next" : "is-turning-prev");

  // Hide only the page being peeled so the leaf is the sole face.
  peelEl.style.visibility = "hidden";

  flipper.classList.add("is-flipping");

  // Mid-turn: swap base spread while the leaf is edge-on.
  await wait(TURN_MS * 0.48);
  state.index += delta;
  render();

  // Second half: leaf covers the destination side (left when going next).
  if (goingNext) {
    $("page-left").style.visibility = "hidden";
    $("page-right").style.visibility = "";
  } else {
    $("page-right").style.visibility = "hidden";
    $("page-left").style.visibility = "";
  }

  await wait(TURN_MS * 0.52);

  cleanupTurn();
  playSettle(SPREADS[state.index]);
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
  for (const offset of [-1, 1, 2]) {
    const i = state.index + offset;
    if (i < 0 || i >= SPREADS.length) continue;
    const { left, right } = SPREADS[i];
    for (const n of [left, right]) {
      if (n == null || n === "blank") continue;
      const img = new Image();
      img.src = pageSrc(n);
    }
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

["page-left", "page-right"].forEach((id) => {
  $(id).addEventListener("animationend", (event) => {
    if (
      event.animationName === "pageSettleRise" ||
      event.animationName === "pageSettleZoom" ||
      event.animationName === "settleVignette"
    ) {
      clearSettle($(id));
    }
  });
});

render();
preloadNeighbors();
playSettle(SPREADS[state.index]);
