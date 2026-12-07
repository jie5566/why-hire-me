// Builds the search-friendly parts of the site from index.html.
// Run after editing a case study or changing the domain:
//   node scripts/build-pages.mjs
// No packages needed (Node 18+).
//
// It writes:
//   work/<case>/index.html  one real page per case study (Google can index these)
//   sitemap.xml             every page Google should know about
//   index.html              only the block between <!-- seo:start --> and <!-- seo:end -->

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

// The one place to change when the site moves to https://jiechen.design
const SITE = 'https://portfolio.jiechen.design';

const NAME = 'Jie Chen';
const HOME_TITLE = 'Jie Chen — Digital Designer in Stockholm · UX, code & AI';
const LINKEDIN = 'https://www.linkedin.com/in/jie-chen-1768a725/';
const VISUAL = 'https://visual.jiechen.design/';
const EMAIL = 'contact@jiechen.design';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const indexPath = path.join(root, 'index.html');
let index = fs.readFileSync(indexPath, 'utf8');

// ---------- read the case data and the renderer straight from index.html ----------
const casesSrc = slice(index, 'var CASES = {', '(function () {\n  var box');
const renderSrc = slice(index, '  function render(c) {', '  function show(id) {');
const ctx = { document: { querySelector: (sel) => findBySelector(index, sel) } };
vm.createContext(ctx);
vm.runInContext(casesSrc + '\nthis.CASES = CASES; this.TOOLS_UL = TOOLS_UL;\n' + renderSrc + '\nthis.render = render;', ctx);
const CASES = ctx.CASES;

// The order the cases appear on the homepage
const order = [...index.matchAll(/href="(?:#|\/work\/)([a-z0-9-]+)\/?"[^>]*data-case|data-case="([a-z0-9-]+)"|class="card[^"]*"[^>]*href="#([a-z0-9-]+)"/g)]
  .map((m) => m[1] || m[2] || m[3])
  .filter((id, i, a) => CASES[id] && a.indexOf(id) === i);
for (const id of Object.keys(CASES)) if (!order.includes(id)) order.push(id);

const styleBlock = index.match(/<style>[\s\S]*?<\/style>/)[0];
const modeScript = index.match(/<script>\s*\/\* set the mode before first paint[\s\S]*?<\/script>/)[0];
const fontLinks = index.match(/<link rel="preconnect"[\s\S]*?display=swap" rel="stylesheet">/)[0];

// ---------- helpers ----------
function slice(s, start, end) {
  const a = s.indexOf(start);
  const b = s.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error('Could not find "' + start + '" in index.html');
  return s.slice(a, b);
}

// Finds the first element whose class list contains every class in a selector like ".media.viz"
function findBySelector(html, sel) {
  const classes = sel.split('.').filter(Boolean);
  const re = /<([a-z0-9]+)\s[^>]*class="([^"]*)"[^>]*>/g;
  let m;
  while ((m = re.exec(html))) {
    const list = m[2].split(/\s+/);
    if (!classes.every((c) => list.includes(c))) continue;
    const tag = m[1];
    const open = new RegExp('<' + tag + '[\\s>]|</' + tag + '>', 'g');
    open.lastIndex = m.index + m[0].length;
    let depth = 1, t;
    while (depth && (t = open.exec(html))) depth += t[0].startsWith('</') ? -1 : 1;
    return { outerHTML: html.slice(m.index, open.lastIndex) };
  }
  return null;
}

const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const shorten = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,.;:]$/, '') + '…');
const abs = (p) => SITE + '/' + p.replace(/^\//, '');
const rootPaths = (h) => h.replace(/(src|href|poster)="(assets|films|talks)\//g, '$1="/$2/');

function caseImage(c) {
  const first = (c.img && c.img[0]) || (c.figs && c.figs[0]) || (c.pair && c.pair[0]);
  return first ? abs(first[0]) : abs('assets/og-home.jpg');
}

const personLd = {
  '@type': 'Person',
  '@id': SITE + '/#jie',
  name: NAME,
  jobTitle: 'Digital designer',
  description: 'Designer who sees the whole product: product thinking, UX/UI, front-end code and AI.',
  url: SITE + '/',
  image: abs('assets/portrait.jpg'),
  email: 'mailto:' + EMAIL,
  address: { '@type': 'PostalAddress', addressLocality: 'Stockholm', addressCountry: 'SE' },
  knowsAbout: ['Product design', 'UX design', 'UI design', 'Front-end development', 'AI workflows', 'Brand design'],
  sameAs: [LINKEDIN, VISUAL],
};

function headTags({ title, description, url, image, type, ld }) {
  return [
    '<title>' + attr(title) + '</title>',
    '<meta name="description" content="' + attr(description) + '">',
    '<link rel="canonical" href="' + url + '">',
    '<meta name="author" content="' + NAME + '">',
    '<meta property="og:type" content="' + type + '">',
    '<meta property="og:site_name" content="Jie Chen">',
    '<meta property="og:title" content="' + attr(title) + '">',
    '<meta property="og:description" content="' + attr(description) + '">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + image + '">',
    '<meta property="og:locale" content="en_GB">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="theme-color" content="#FAFAF8" media="(prefers-color-scheme: light)">',
    '<meta name="theme-color" content="#0E1511" media="(prefers-color-scheme: dark)">',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<link rel="sitemap" type="application/xml" href="/sitemap.xml">',
    '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>',
  ].join('\n');
}

// ---------- 1. homepage SEO block ----------
const homeDescription = text(index.match(/<meta name="description" content="([^"]*)"/)[1]);
const homeLd = {
  '@context': 'https://schema.org',
  '@graph': [
    personLd,
    { '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: 'Jie Chen — Portfolio', author: { '@id': SITE + '/#jie' } },
    {
      '@type': 'ItemList',
      name: 'Case studies',
      itemListElement: order.map((id, i) => ({ '@type': 'ListItem', position: i + 1, url: abs('work/' + id + '/'), name: text(CASES[id].title) })),
    },
  ],
};
const seoBlock = '<!-- seo:start (generated by scripts/build-pages.mjs, edit the script instead) -->\n' +
  headTags({ title: HOME_TITLE, description: homeDescription, url: SITE + '/', image: abs('assets/og-home.jpg'), type: 'website', ld: homeLd }) +
  '\n<!-- seo:end -->';

if (index.includes('<!-- seo:start')) {
  index = index.replace(/<!-- seo:start[\s\S]*?<!-- seo:end -->/, seoBlock);
} else {
  // first run: replace the old title, description and icon with the block
  index = index
    .replace(/<title>[^<]*<\/title>\n/, '')
    .replace(/<meta name="description" content="[^"]*">\n/, '')
    .replace(/<link rel="icon" href="data:[^"]*">\n/, '')
    .replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '$&\n' + seoBlock);
}
fs.writeFileSync(indexPath, index);

// ---------- 2. one page per case study ----------
const pageCss = `<style>
/* case-study page: the reader sheet as a normal page */
.case-page { min-height: 100vh; }
.case-page .case-sheet { transform: none; }
.case-body h1 { margin: 0; font-size: calc(clamp(34px, 4.4vw, 58px) * var(--d-scale)); line-height: 1.02; }
.case-bar .brand { display: inline-flex; align-items: center; gap: 12px; color: var(--ink); text-decoration: none; }
.case-bar .brand .logo { width: 16px; height: auto; }
.case-bar .back { height: 40px; display: inline-flex; align-items: center; padding: 0 16px; border: 1px solid var(--line); border-radius: 999px; color: var(--ink); text-decoration: none; }
.case-bar .back:hover { border-color: var(--ink); }
.case-kick { color: var(--soft); margin: 0 0 -18px !important; }
.case-nav { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 clamp(20px, 5vw, 56px) 56px; }
.case-nav a { display: flex; flex-direction: column; gap: 6px; padding: 18px 20px; border: 1px solid var(--line); border-radius: 6px; text-decoration: none; color: var(--ink); }
.case-nav a:hover { border-color: var(--ink); }
.case-nav a span { color: var(--soft); }
.case-nav .next { text-align: right; grid-column: 2; }
.case-foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding: 22px clamp(20px, 5vw, 56px) 40px; border-top: 1px solid var(--line); color: var(--soft); }
.case-foot a { color: inherit; }
.case-foot .links { display: flex; gap: 20px; }
@media (max-width: 600px) { .case-nav { grid-template-columns: 1fr; } .case-nav .next { grid-column: 1; text-align: left; } .case-bar .brand span { display: none; } }
</style>`;

const pageJs = `<script>
document.querySelectorAll('.deck-box').forEach(function (bx) {
  var fit = function () { bx.style.setProperty('--ds', (bx.clientWidth / 1280).toFixed(4)); };
  fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(bx);
});
document.querySelectorAll('.case-pair img').forEach(function (im) {
  var set = function () { if (im.naturalWidth) im.parentNode.style.flexGrow = (im.naturalWidth / im.naturalHeight).toFixed(4); };
  if (im.complete) set(); else im.addEventListener('load', set);
});
</script>`;

const logo = '<svg class="logo" viewBox="0 0 790 873" aria-hidden="true"><path fill="currentColor" d="M328 0H788L474 873H359L635 108H288Z"/><path fill="currentColor" d="M36 763H366L328 873H0Z"/></svg>';

fs.rmSync(path.join(root, 'work'), { recursive: true, force: true });
order.forEach((id, i) => {
  const c = CASES[id];
  const url = abs('work/' + id + '/');
  const titleText = text(c.title);
  const description = shorten(text(c.lead), 158);
  const image = caseImage(c);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      personLd,
      {
        '@type': 'CreativeWork',
        name: titleText,
        headline: titleText,
        description,
        url,
        image,
        inLanguage: 'en',
        genre: 'Case study',
        author: { '@id': SITE + '/#jie' },
        isPartOf: { '@type': 'WebSite', url: SITE + '/' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Jie Chen', item: SITE + '/' },
          { '@type': 'ListItem', position: 2, name: titleText, item: url },
        ],
      },
    ],
  };

  let body = rootPaths(ctx.render(c))
    .replace('<a href="#contact" data-close>', '<a href="/#contact">')
    // the page has its own h1; the reader used h2 because it sat on top of the homepage
    .replace('<h2 class="disp" id="case-title">', '<h1 class="disp" id="case-title">')
    .replace(/(id="case-title">[\s\S]*?)<\/h2>/, '$1</h1>');
  // first image loads right away, the rest lazily
  body = body.replace('loading="lazy"', 'fetchpriority="high"');

  const prev = order[i - 1], next = order[i + 1];
  const nav = '<nav class="case-nav" aria-label="More case studies">' +
    (prev ? '<a class="prev" href="/work/' + prev + '/"><span class="mono">← Previous</span>' + text(CASES[prev].title) + '</a>' : '') +
    (next ? '<a class="next" href="/work/' + next + '/"><span class="mono">Next →</span>' + text(CASES[next].title) + '</a>' : '') +
    '</nav>';

  const html = `<!DOCTYPE html>
<html lang="en" data-mode="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${headTags({ title: titleText + ' — Jie Chen', description, url, image, type: 'article', ld })}
${modeScript}
${fontLinks}
${styleBlock}
${pageCss}
</head>
<body>
<main class="case-page">
  <div class="case-sheet">
    <header class="case-bar">
      <a class="brand" href="/" aria-label="Jie Chen, portfolio home">${logo}<span class="mono">Jie Chen</span></a>
      <a class="back mono" href="/#plan">All work</a>
    </header>
    <article class="case-body">
      <p class="case-kick mono">${c.kicker}</p>
      ${body}
    </article>
    ${nav}
    <footer class="case-foot mono">
      <span>© 2026 Jie Chen · Stockholm</span>
      <span class="links"><a href="mailto:${EMAIL}">${EMAIL}</a><a href="${LINKEDIN}">LinkedIn ↗</a></span>
    </footer>
  </div>
</main>
${pageJs}
</body>
</html>
`;
  fs.mkdirSync(path.join(root, 'work', id), { recursive: true });
  fs.writeFileSync(path.join(root, 'work', id, 'index.html'), html);
});

// ---------- 3. sitemap ----------
const today = new Date().toISOString().slice(0, 10);
const urls = [SITE + '/', ...order.map((id) => abs('work/' + id + '/')), abs('talks/lovable/')];
fs.writeFileSync(path.join(root, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => '  <url><loc>' + u + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') +
  '\n</urlset>\n');

fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + SITE + '/sitemap.xml\n');

console.log('Built ' + order.length + ' case pages: ' + order.join(', '));
