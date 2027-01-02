// app.js: loads the data, routes the hash to a view, and runs the header search.

import { load, search, hrefOf, kindLabel } from './store.js';
import { html } from './util.js';
import * as views from './views.js';
import { feedbackUrl, feedbackBox } from './feedback.js';

const app = document.getElementById('app');
let cleanup = null;

const ROUTES = [
  [/^\/?$/, (m, q) => views.home(q), 'vineyards'],
  [/^\/vineyard\/([^/]+)$/, (m, q) => views.vineyard(m[1], q), 'vineyards', 'vineyard'],
  [/^\/labels$/, (m, q) => views.labels(q), 'labels'],
  [/^\/label\/([^/]+)$/, m => views.label(m[1]), 'labels', 'label'],
  [/^\/people$/, () => views.people(), 'people'],
  [/^\/person\/([^/]+)$/, m => views.person(m[1]), 'people', 'person'],
  [/^\/companies$/, () => views.companies(), 'companies'],
  [/^\/company\/([^/]+)$/, m => views.company(m[1]), 'companies', 'company'],
  [/^\/ownership$/, (m, q) => views.ownership(q), 'ownership'],
  [/^\/about$/, () => views.about(), 'about'],
];

function route(first) {
  const [rawPath, rawQuery = ''] = location.hash.replace(/^#/, '').split('?');
  const path = decodeURIComponent(rawPath) || '/';
  const query = Object.fromEntries(new URLSearchParams(rawQuery));
  let view = null;
  let nav = '';
  let kind = '';
  for (const [re, make, section, recordKind] of ROUTES) {
    const m = path.match(re);
    if (m) {
      view = make(m, query);
      nav = section;
      kind = recordKind || '';
      break;
    }
  }
  if (!view) view = views.notFound();

  if (cleanup) cleanup();
  cleanup = null;
  // A page about one record ends with the feedback box. The footer link carries the page on screen.
  const found = view.title !== 'Not found';
  const box = kind && found ? feedbackBox(view.title, kind).toString() : '';
  app.innerHTML = `<div class="page">${view.html.toString()}${box}</div>`;
  const footerLink = document.getElementById('footer-feedback');
  if (footerLink) footerLink.href = feedbackUrl(kind && found ? `${view.title} (${kind})` : '');
  document.title = view.title === 'Vineyards' ? 'Mendocino Vineyard History' : `${view.title} | Mendocino Vineyard History`;
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (view.mount) cleanup = view.mount(app) || null;
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (!first) app.focus({ preventScroll: true });
}

// ---------- header search ----------

function setupSearch() {
  const input = document.getElementById('site-search');
  const list = document.getElementById('search-results');
  let hits = [];
  let active = -1;

  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  };
  const paint = () => {
    if (!input.value.trim()) return close();
    list.innerHTML = hits.length
      ? hits
          .map((h, i) =>
            html`<li id="hit-${i}" role="option" aria-selected="${i === active}" data-i="${i}">
              <span class="search__name">${h.name}</span><span class="search__type search__type--${h.type}">${kindLabel(h.ref)}</span>
            </li>`.toString(),
          )
          .join('')
      : '<li class="search__none" role="option" aria-disabled="true">No match. Try a vineyard, label, or surname.</li>';
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (active >= 0) input.setAttribute('aria-activedescendant', `hit-${active}`);
    else input.removeAttribute('aria-activedescendant');
  };
  const go = i => {
    const h = hits[i];
    if (!h) return;
    input.value = '';
    close();
    input.blur();
    location.hash = hrefOf(h.ref);
  };

  input.addEventListener('input', () => {
    hits = search(input.value);
    active = hits.length ? 0 : -1;
    paint();
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' && hits.length) {
      e.preventDefault();
      active = (active + 1) % hits.length;
      paint();
    } else if (e.key === 'ArrowUp' && hits.length) {
      e.preventDefault();
      active = (active - 1 + hits.length) % hits.length;
      paint();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(active >= 0 ? active : 0);
    } else if (e.key === 'Escape') {
      close();
    }
  });
  input.addEventListener('focus', () => {
    if (input.value.trim()) paint();
  });
  list.addEventListener('mousedown', e => {
    const li = e.target.closest('li[data-i]');
    if (!li) return;
    e.preventDefault();
    go(Number(li.dataset.i));
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.search')) close();
  });
}

// ---------- start ----------

load()
  .then(() => {
    setupSearch();
    window.addEventListener('hashchange', () => route(false));
    route(true);
  })
  .catch(err => {
    app.innerHTML = `<div class="page"><div class="empty">
      <h1>The archive could not be loaded</h1>
      <p class="muted">The data files did not arrive. Check the connection and reload the page. If you opened the file straight from disk, serve the folder over HTTP.</p>
      <p><button class="btn" type="button" onclick="location.reload()">Reload</button></p>
    </div></div>`;
    console.error(err);
  });
