const TOTAL = 33;
const CACHE = "blank-after-cover-dec8";

// Cover alone (page 1), then spreads 2–3, 4–5, … last odd leftover alone.
function buildSpreads() {
  const spreads = [{ left: null, right: 1 }];
  for (let p = 2; p <= TOTAL; p += 2) {
    const left = p;
    const right = p + 1 <= TOTAL ? p + 1 : null;
    spreads.push({ left, right });
  }
  return spreads;
}

const SPREADS = buildSpreads();
const state = { index: 0 };

const $ = (id) => document.getElementById(id);

function pageSrc(n) {
  const num = String(n).padStart(2, "0");
  return `pages/page-${num}.png?v=${CACHE}`;
}

function setPage(figureId, imgId, pageNum) {
  const figure = $(figureId);
  const img = $(imgId);
  if (pageNum == null) {
    figure.hidden = true;
    img.removeAttribute("src");
    img.alt = "";
    return;
  }
  figure.hidden = false;
  img.src = pageSrc(pageNum);
  img.alt = `Page ${pageNum}`;
}

function labelFor(spread) {
  const { left, right } = spread;
  if (left == null && right != null) return `${right}`;
  if (right == null && left != null) return `${left}`;
  return `${left}–${right}`;
}

function render() {
  const spread = SPREADS[state.index];
  const atStart = state.index === 0;
  const atEnd = state.index === SPREADS.length - 1;
  const isSingle = spread.left == null || spread.right == null;

  $("spread").classList.toggle("is-single", isSingle);
  $("spread").classList.toggle("is-cover", spread.left == null && spread.right === 1);

  setPage("page-left", "img-left", spread.left);
  setPage("page-right", "img-right", spread.right);

  const label = labelFor(spread);
  $("count").textContent = `${label} / ${TOTAL}`;
  document.title = `${label} · Second Sunday at Grammie's`;

  $("prev").disabled = atStart;
  $("next").disabled = atEnd;
  $("edge-prev").disabled = atStart;
  $("edge-next").disabled = atEnd;
}

function go(delta) {
  const next = state.index + delta;
  if (next < 0 || next >= SPREADS.length) return;
  state.index = next;
  render();
  preloadNeighbors();
}

function preloadNeighbors() {
  for (const offset of [-1, 1, 2]) {
    const i = state.index + offset;
    if (i < 0 || i >= SPREADS.length) continue;
    const { left, right } = SPREADS[i];
    for (const n of [left, right]) {
      if (n == null) continue;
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
