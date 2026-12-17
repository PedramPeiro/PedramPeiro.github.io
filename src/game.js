import * as M from './model.js';

const S = JSON.parse(document.getElementById('strings').textContent);
const $ = (id) => document.getElementById(id);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const money = (n) => new Intl.NumberFormat(S.locale, { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n);
const pct = (p) => new Intl.NumberFormat(S.locale, { style: 'percent' }).format(p);
const still = matchMedia('(prefers-reduced-motion: reduce)');

const { policy } = M.solve();
let state;

/* ---------- scenario tree ---------- */
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent, text) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (text != null) n.textContent = text;
  parent?.append(n);
  return n;
};
const box = $('tree');
let svg, nodes, frame, size = 0;

// Every node is a weather sequence, e.g. "02" = clear then storm.
const allNodes = () => {
  const out = [''];
  for (let d = 0, from = 0; d < M.DAYS; d++) {
    const to = out.length;
    for (; from < to; from++) for (let w = 0; w < 3; w++) out.push(out[from] + w);
  }
  return out;
};
const KEYS = allNodes();

// The branch that happened gets most of the space, so the remaining
// futures always have room to fan out from where the player stands.
function layout(H) {
  const real = state.history.map((h) => h.weather).join('');
  const y = {};
  const place = (key, top, bottom) => {
    y[key] = (top + bottom) / 2;
    if (key.length === M.DAYS) return;
    const onPath = real.length > key.length && real.startsWith(key);
    let t = top;
    for (let w = 0; w < 3; w++) {
      const share = onPath ? (real[key.length] === String(w) ? 0.72 : 0.14) : 1 / 3;
      const h = (bottom - top) * share;
      place(key + w, t, t + h);
      t += h;
    }
  };
  place('', 26, H - 6);
  return { y, real };
}

function drawTree(animate) {
  const W = box.clientWidth;
  const H = W < 600 ? 250 : 320;
  const right = W < 600 ? 108 : 116;
  const x = (d) => 8 + (d * (W - 8 - right)) / M.DAYS;
  if (!svg || size !== W) {
    size = W;
    box.replaceChildren();
    svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H }, box);
    S.dayNames.forEach((d, i) => el('text', { x: x(i + 1), y: 13, class: 'day', 'text-anchor': 'middle' }, svg, d));
    nodes = {};
    for (const k of KEYS) if (k) nodes[k] = { path: el('path', {}, svg), y: H / 2, py: H / 2 };
    svg.marks = el('g', {}, svg);
    animate = false;
  }
  const { y, real } = layout(H);
  const now = state.history.length;
  for (const k of KEYS) {
    if (!k) continue;
    const n = nodes[k];
    const prev = k.length === 1 ? 0 : +k[k.length - 2];
    n.path.setAttribute('class', real.startsWith(k) ? 'real' : k.startsWith(real) ? 'live' : 'dead');
    n.path.style.setProperty('--p', M.TRANSITION[prev][+k[k.length - 1]]);
  }
  for (let i = 1; i <= real.length; i++) svg.insertBefore(nodes[real.slice(0, i)].path, svg.marks);

  const from = Object.fromEntries(Object.entries(nodes).map(([k, n]) => [k, n.y]));
  const paint = (t) => {
    const e = 1 - (1 - t) ** 3;
    const at = (k) => (k ? from[k] + (y[k] - from[k]) * e : (26 + H - 6) / 2);
    for (const k in nodes) {
      const n = nodes[k];
      const a = x(k.length - 1), b = x(k.length), m = (a + b) / 2;
      n.y = at(k);
      n.path.setAttribute('d', `M${a} ${at(k.slice(0, -1)).toFixed(1)}C${m} ${at(k.slice(0, -1)).toFixed(1)} ${m} ${n.y.toFixed(1)} ${b} ${n.y.toFixed(1)}`);
    }
  };
  const marks = () => {
    svg.marks.replaceChildren();
    for (let i = 0; i <= real.length; i++) {
      const k = real.slice(0, i);
      el('circle', { cx: x(i), cy: k ? y[k] : (20 + H) / 2, r: i === now ? 7 : 4.5, class: i === now ? 'here' : 'been' }, svg.marks);
    }
    if (now < M.DAYS) {
      const w = now ? state.weather : M.START_WEATHER;
      for (let t = 0; t < 3; t++) el('text', { x: x(now + 1) + 8, y: y[real + t] + 4, class: 'odds' }, svg.marks, `${S.weather[t]} ${pct(M.TRANSITION[w][t])}`);
    }
  };
  cancelAnimationFrame(frame);
  svg.marks.replaceChildren();
  if (!animate || still.matches || document.hidden) { paint(1); marks(); return; }
  const t0 = performance.now();
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / 650);
    paint(k);
    if (k < 1) frame = requestAnimationFrame(tick);
    else marks();
  };
  frame = requestAnimationFrame(tick);
}

/* ---------- counter ---------- */
const bagel = '<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="8.5" fill="none" stroke-width="8"/><path d="M8 7.5l1.6 1M14 4.6v2M20 8l-1.5 1.2M22.5 14h-2M19 20l-1.2-1.4M13 23v-2M6.8 18.6l1.6-1M5 13l2 .3"/></svg>';
$('bagels').innerHTML = Array.from({ length: M.MAX_BAKE }, (_, i) => `<span data-n="${i + 1}">${bagel}</span>`).join('');
$('bagels').addEventListener('click', (e) => {
  const n = +e.target.closest('span')?.dataset.n;
  if (!n) return;
  $('bake').value = n === +$('bake').value ? n - 1 : n;
  showBake();
});
$('bake').addEventListener('input', showBake);
$('bake-form').addEventListener('submit', (e) => { e.preventDefault(); playDay(); });

function showBake() {
  const n = +$('bake').value;
  [...$('bagels').children].forEach((b, i) => b.classList.toggle('on', i < n));
  $('bake').setAttribute('aria-valuetext', fill(S.dozen, { n }));
  $('bake-btn').textContent = n ? fill(S.bake, { n }) : S.bakeNone;
}

function showCounter() {
  const d = state.history.length;
  $('fc-title').textContent = fill(S.forecast, { day: S.dayLong[d] });
  $('fc-list').innerHTML = [0, 1, 2].map((w) => {
    const p = M.TRANSITION[state.weather][w];
    return `<li><span class="odds-bar" style="--p:${p}"></span><b>${pct(p)} ${S.weather[w]}</b><span>${S.demandHint[w]}</span></li>`;
  }).join('');
  $('left').textContent = fill(S.dozen, { n: state.left });
  $('till').textContent = money(state.till);
  showBake();
}

function playDay() {
  const d = state.history.length;
  if (d >= M.DAYS) return;
  const { weather, demand } = state.future[d];
  const bake = +$('bake').value;
  const r = M.step(state.left, bake, demand);
  state.history.push({ weather, demand, bake });
  Object.assign(state, { left: r.next, weather, till: state.till + r.profit });
  const extra = (r.missed ? fill(S.missed, { n: r.missed }) : '') + (r.wasted ? fill(S.wasted, { n: r.wasted }) : '');
  $('log').textContent = fill(S.log, { day: S.dayLong[d], weather: S.weather[weather], demand, sold: r.sold, extra, profit: money(r.profit) });
  drawTree(true);
  if (d + 1 < M.DAYS) showCounter();
  else finish();
}

/* ---------- end of the week ---------- */
function histogram(runs, you, mean) {
  const W = 640, H = 190, base = 150, width = 25;
  const lo = Math.floor(Math.min(runs[0], you) / width) * width;
  const hi = Math.ceil((Math.max(runs.at(-1), you) + 1) / width) * width;
  const bins = Array((hi - lo) / width).fill(0);
  runs.forEach((r) => bins[Math.floor((r - lo) / width)]++);
  const x = (v) => 10 + ((v - lo) / (hi - lo)) * (W - 20);
  const top = Math.max(...bins);
  const tail = runs[Math.floor(runs.length / 10) - 1];
  const bars = bins.map((n, i) => {
    const h = (n / top) * 110;
    const from = lo + i * width;
    return `<rect x="${x(from) + 1}" y="${base - h}" width="${x(from + width) - x(from) - 2}" height="${h}" class="${from + width <= tail + width / 2 ? 'tail' : 'bin'}"/>`;
  }).join('');
  const anchor = (v) => (x(v) < 60 ? 'start' : x(v) > W - 60 ? 'end' : 'middle');
  const label = fill(S.histAlt, { min: money(runs[0]), max: money(runs.at(-1)), mean: money(mean), you: money(you) });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${bars}
    <line x1="10" x2="${W - 10}" y1="${base}" y2="${base}" class="axis"/>
    <text x="10" y="${base + 18}">${money(lo)}</text><text x="${W - 10}" y="${base + 18}" text-anchor="end">${money(hi)}</text>
    <line x1="${x(you)}" x2="${x(you)}" y1="22" y2="${base}" class="you"/>
    <text x="${x(you)}" y="15" text-anchor="${anchor(you)}" class="you-t">${S.you} ${money(you)}</text></svg>`;
}

function finish() {
  const demands = state.future.map((f) => f.demand);
  const opt = M.playPolicy(policy, state.future);
  const best = M.hindsight(demands);
  const you = state.till;
  const runs = M.simulate(policy, 1000, state.seed + 1);
  const mean = runs.reduce((a, b) => a + b) / runs.length;
  const worst = runs.slice(0, runs.length / 10);
  const cvar = worst.reduce((a, b) => a + b) / worst.length;
  const rows = [
    ['you', S.you, '', you, state.history.map((h) => h.bake)],
    ['opt', S.policy, S.policyNote, opt.profit, opt.bakes],
    ['ora', S.oracle, S.oracleNote, best.profit, best.bakes],
  ];
  const verdict = you > opt.profit ? S.verdictWin : you === opt.profit ? S.verdictTie : S.verdictLose;
  const scale = Math.max(best.profit, 1);
  $('counter').hidden = true;
  const out = $('result');
  out.hidden = false;
  out.innerHTML = `
    <h3 tabindex="-1" id="end-h">${S.endHeading}</h3>
    <p class="verdict">${verdict}</p>
    <div class="scores">${rows.map(([c, name, note, v]) => `<div class="score ${c}"><span class="who"><b>${name}</b>${note ? ` ${note}` : ''}</span><span class="bar"><i style="width:${Math.max(0, (v / scale) * 100)}%"></i></span><b class="amount">${money(v)}</b></div>`).join('')}</div>
    <div class="end-grid">
      <div class="scroll"><table><caption>${S.bakes}</caption>
        <thead><tr><td></td>${S.dayNames.map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(([, name, , , b]) => `<tr><th scope="row">${name}</th>${b.map((n) => `<td>${n}</td>`).join('')}</tr>`).join('')}
        <tr class="dem"><th scope="row">${S.wanted}</th>${demands.map((n) => `<td>${n}</td>`).join('')}</tr></tbody></table>
        <p class="toy">${S.toy}</p></div>
      <div><h4>${S.histHeading}</h4>${histogram(runs, you, mean)}
        <p>${fill(S.histText, { mean: money(mean), cvar: money(cvar) })} ${S.histBridge}</p></div>
    </div>
    <p class="actions"><button type="button" id="again">${S.again}</button> <a href="../research/">${S.toResearch}</a></p>`;
  $('again').addEventListener('click', () => { start(); $('bake').focus({ preventScroll: true }); $('game').scrollIntoView(); });
  $('end-h').focus({ preventScroll: true });
}

function start(seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
  state = { seed, future: M.sampleFuture(M.rng(seed)), history: [], weather: M.START_WEATHER, left: 0, till: 0 };
  $('result').hidden = true;
  $('counter').hidden = false;
  $('log').textContent = S.start;
  $('bake').value = 8;
  showCounter();
  drawTree(true);
}

const asked = new URLSearchParams(location.search).get('seed');
start(asked ? Number(asked) >>> 0 : undefined);
new ResizeObserver(() => { if (box.clientWidth !== size) drawTree(false); }).observe(box);
