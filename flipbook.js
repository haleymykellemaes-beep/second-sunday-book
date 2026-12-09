const TOTAL = 32;
const CACHE = "final-draft-turn-dec8";
const TURN_MS = 420;

// Cover alone, then blank | Proverbs (page 2 on the right) so the verse
// doesn't open on the left. Remaining PDF pages pair as 3|4, 5|6, …
function buildSpreads() {
  const spreads = [
    { left: null, right: 1 },
    { left: "blank", right: 2 },
  ];
  for (let p = 3; p <= TOTAL; p += 2) {
    const left = p;
    const right = p + 1 <= TOTAL ? p + 1 : null;
    spreads.push({ left, right });
  }
  return spreads;
}

const SPREADS = buildSpreads();
const state = { index: 0, turning: false };

const $ = (id) => document.getElementById(id);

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

async function animateTurn(delta) {
  const from = SPREADS[state.index];
  const to = SPREADS[state.index + delta];
  const stage = $("book-stage");
  const flipper = $("flipper");
  const front = $("flip-front-img");
  const back = $("flip-back-img");

  const goingNext = delta > 0;
  // Hinge from the outer page of the open spread.
  const frontPage = goingNext ? from.right : from.left;
  const backPage = goingNext ? to.left : to.right;

  // Skip fancy leaf when both sides are single/cover-ish and there's little to flip.
  const canFlip =
    frontPage != null &&
    frontPage !== "blank" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!canFlip) {
    state.index += delta;
    render();
    return;
  }

  front.src = leafSrc(frontPage);
  if (backPage != null && backPage !== "blank") {
    back.src = leafSrc(backPage);
    back.style.visibility = "visible";
  } else {
    back.removeAttribute("src");
    back.style.visibility = "hidden";
  }

  flipper.classList.remove("dir-next", "dir-prev", "is-flipping", "is-active");
  // Force reflow so the next animation always restarts.
  void flipper.offsetWidth;

  flipper.classList.add("is-active", goingNext ? "dir-next" : "dir-prev");
  stage.classList.add(goingNext ? "is-turning-next" : "is-turning-prev");

  // Hide the page being peeled so it doesn't double-show under the leaf.
  if (goingNext) {
    $("page-right").style.visibility = "hidden";
  } else {
    $("page-left").style.visibility = "hidden";
  }

  flipper.classList.add("is-flipping");

  // Swap base content at mid-turn (leaf covers the change).
  await wait(TURN_MS * 0.48);
  state.index += delta;
  render();
  $("page-left").style.visibility = "";
  $("page-right").style.visibility = "";

  await wait(TURN_MS * 0.52);

  flipper.classList.remove("is-flipping", "is-active", "dir-next", "dir-prev");
  stage.classList.remove("is-turning-next", "is-turning-prev");
  front.removeAttribute("src");
  back.removeAttribute("src");
}

async function go(delta) {
  if (state.turning) return;
  const next = state.index + delta;
  if (next < 0 || next >= SPREADS.length) return;

  state.turning = true;
  render(); // disable controls during turn
  try {
    await animateTurn(delta);
  } finally {
    state.turning = false;
    render();
    preloadNeighbors();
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

render();
preloadNeighbors();
