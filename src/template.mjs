// Six short pages per language. All text comes from content.<lang>.json.
const LINKS = {
  email: 'mailto:pedram.peiroasfia@hec.ca',
  scholar: 'https://scholar.google.com/citations?user=rJGShsAAAAAJ&hl=en',
  github: 'https://github.com/PedramPeiro',
  linkedin: 'https://www.linkedin.com/in/pedrampeiro/',
  youtube: 'https://www.youtube.com/@pedrampeiroasfia',
  delage: 'https://scholar.google.com/citations?user=ciH2ROgAAAAJ&hl=en',
  daryalal: 'https://scholar.google.com/citations?user=Aj30LrYAAAAJ&hl=en',
};
const SITE = 'https://pedrampeiro.github.io/';
export const PAGES = ['about', 'research', 'projects', 'teaching', 'cv', 'game'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const a = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const each = (list, fn) => list.map(fn).join('\n');
const rows = (list) => `<ul class="rows">${each(list, ([when, what, where]) => `<li><span>${esc(when)}</span><span>${esc(what)}${where ? `<small>${esc(where)}</small>` : ''}</span></li>`)}</ul>`;

const body = {
  about: (c) => `
    ${each(c.about.bio, (p) => `<p>${esc(p).replace('{delage}', a(LINKS.delage, 'Erick Delage')).replace('{daryalal}', a(LINKS.daryalal, 'Maryam Daryalal'))}</p>`)}
    <p><strong>${esc(c.about.areasLabel)}${c.lang === 'fr' ? '\u00a0' : ''}:</strong> ${esc(c.about.areas)}.</p>
    <p>${esc(c.about.gameLine).replace('{game}', a('game/', c.about.gameLink))}</p>
    <h2>${esc(c.about.newsLabel)}</h2>
    ${rows(c.about.news)}`,

  research: (c) => `
    ${each(c.research.groups, (g) => `<h2>${esc(g.heading)}</h2>
    ${each(g.items, (p) => `<div class="paper"><h3${c.lang === 'fr' ? ' lang="en"' : ''}>${esc(p.title)}</h3>
      <p>${esc(p.authors).replace('P. Peiroasfia', '<strong>P. Peiroasfia</strong>')}</p>
      <p class="note">${esc(p.note)}</p>${p.url ? `<p>${a(p.url, p.link)}</p>` : ''}</div>`)}`)}
    <h2>${esc(c.research.talksLabel)}</h2>${rows(c.research.talks)}
    <h2>${esc(c.research.serviceLabel)}</h2>${rows(c.research.service)}`,

  projects: (c) => each(c.projects.groups, (g) => `<h2>${esc(g.heading)}</h2>
    ${each(g.items, ([name, where, text, url]) => `<div class="paper"><h3>${esc(name)}</h3>
      <p class="note">${esc(where)}</p>
      <p>${esc(text)}${url ? ` ${a(url, c.projects.linkLabel)}` : ''}</p></div>`)}`),

  teaching: (c) => `
    <h2>${esc(c.teaching.label)}</h2>
    ${each(c.teaching.places, ([place, list]) => `<h3 class="place">${esc(place)}</h3>${rows(list)}`)}
    <h2>${esc(c.teaching.videoLabel)}</h2>
    <p>${esc(c.teaching.video).replace('{link}', a(LINKS.youtube, c.teaching.videoLink))}</p>`,

  cv: (c) => each(c.cv.sections, ([h, list]) => `<h2>${esc(h)}</h2>${rows(list)}`),
};

function game(c, root) {
  const g = c.game;
  return `<main class="wrap gamepage" id="game">
  <h2>${esc(g.heading)}</h2>
  <p class="rules">${esc(g.rules)}</p>
  <div class="tree" id="tree" role="img" aria-label="${esc(g.treeAlt)}"></div>
  <div id="counter" class="counter">
    <div class="forecast"><h3 id="fc-title"></h3><ul id="fc-list"></ul></div>
    <form class="bake" id="bake-form">
      <label for="bake">${esc(g.howMany)}</label>
      <div class="bagels" id="bagels" aria-hidden="true"></div>
      <input type="range" id="bake" min="0" max="14" step="1" value="8">
      <button type="submit" id="bake-btn"></button>
    </form>
    <dl class="stock">
      <div><dt>${esc(g.left)}</dt><dd id="left"></dd></div>
      <div><dt>${esc(g.till)}</dt><dd id="till"></dd></div>
    </dl>
  </div>
  <p id="log" class="log" role="status">${esc(g.start)}</p>
  <div id="result" class="result" hidden></div>
</main>
<script type="application/json" id="strings">${JSON.stringify({ locale: c.locale, ...g }).replace(/</g, '\\u003c')}</script>
<script type="module" src="${root}assets/game.js"></script>`;
}

export const pathOf = (lang, page) => (lang === 'fr' ? 'fr/' : '') + (page === 'about' ? '' : `${page}/`);

export function render(c, page) {
  const here = pathOf(c.lang, page);
  const root = '../'.repeat(here.split('/').length - 1) || './';
  const to = (p, lang = c.lang) => root + pathOf(lang, p);
  const title = page === 'about' ? 'Pedram Peiroasfia' : `${c.nav[page]} | Pedram Peiroasfia`;
  const links = [[LINKS.email, c.email], [LINKS.scholar, 'Google Scholar'], [LINKS.github, 'GitHub'], [LINKS.linkedin, 'LinkedIn']];
  return `<!DOCTYPE html>
<html lang="${c.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(c.description)}">
<link rel="canonical" href="${SITE}${here}">
<link rel="alternate" hreflang="en" href="${SITE}${pathOf('en', page)}">
<link rel="alternate" hreflang="fr" href="${SITE}${pathOf('fr', page)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(c.description)}">
<meta property="og:image" content="${SITE}assets/pedram.webp">
<link rel="icon" href="${root}assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}assets/style.css">
</head>
<body>
<header><div class="wrap">
  <div><h1 class="name"><a href="${to('about')}">Pedram Peiroasfia</a></h1><p class="role">${esc(c.role)}, HEC Montréal</p></div>
  <nav aria-label="${esc(c.nav.label)}">
    ${each(PAGES, (p) => `<a href="${to(p)}"${p === page ? ' aria-current="page"' : ''}>${esc(c.nav[p])}</a>`)}
    <a href="${to(page, c.nav.otherLang)}" lang="${c.nav.otherLang}" hreflang="${c.nav.otherLang}">${esc(c.nav.other)}</a>
  </nav>
</div></header>
${page === 'game' ? game(c, root) : `<div class="wrap cols${page === 'about' ? '' : ' sub'}">
  <aside class="side">
    <img src="${root}assets/pedram.webp" width="480" height="664" alt="${esc(c.photoAlt)}">
    <ul>${each(links, ([h, t]) => `<li>${a(h, t)}</li>`)}</ul>
  </aside>
  <main class="main">${body[page](c)}
  </main>
</div>`}
<footer><div class="wrap">© 2026 Pedram Peiroasfia</div></footer>
</body>
</html>
`;
}
