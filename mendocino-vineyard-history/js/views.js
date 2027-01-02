// views.js: one function per page. Each returns { title, html, mount }.
// mount(root) runs after the HTML is on the page and wires up controls.

import { feedbackUrl } from './feedback.js';
import {
  db,
  entity,
  nameOf,
  hrefOf,
  avaName,
  relsFrom,
  relsTo,
  spanText,
  vintagesText,
  sortByTime,
  overlapStatus,
  personRelationships,
  rolesOf,
} from './store.js';
import { html, join, plural, capitalize, makeCiter, debounce } from './util.js';
import { timeline, segments, place } from './timeline.js';
import { renderLineage, lineageLegend } from './lineage.js';
import { renderTree, treeLegend } from './tree.js';
import { renderOwnership, ownershipLegend, ownershipModel } from './alluvial.js';

const link = ref => html`<a href="${hrefOf(ref)}">${nameOf(ref)}</a>`;

function years(rel) {
  const v = vintagesText(rel);
  const span = spanText(rel);
  if (v && span === 'years not documented') return capitalize(v);
  return v ? html`${capitalize(span)}<br /><span class="muted">${v}</span>` : capitalize(span);
}

function table(headers, rows) {
  if (!rows.length) return '';
  return html`<div class="table-wrap">
    <table class="facts">
      <thead>
        <tr>
          ${headers.map(h => html`<th scope="col">${h}</th>`)}
        </tr>
      </thead>
      <tbody>
        ${rows.map(
          cells => html`<tr>
            ${cells.map((c, i) => html`<td data-label="${headers[i]}">${c}</td>`)}
          </tr>`,
        )}
      </tbody>
    </table>
  </div>`;
}

function section(title, body, intro) {
  return html`<section class="section">
    <h2>${title}</h2>
    ${intro ? html`<p class="section__intro">${intro}</p>` : ''}
    ${body}
  </section>`;
}

function sourcesSection(citer) {
  return section(`Sources (${citer.count()})`, citer.list(), 'Numbers in the page link to these pages. Each link opens the original in a new tab.');
}

function crumbs(items) {
  return html`<nav class="crumbs" aria-label="Breadcrumb">
    ${join(
      items.map(([text, href]) => (href ? html`<a href="${href}">${text}</a>` : html`<span>${text}</span>`)),
      html`<span aria-hidden="true">/</span>`,
    )}
  </nav>`;
}

function filterBox(id, label, placeholder) {
  return html`<div class="filter">
    <label for="${id}">${label}</label>
    <input id="${id}" type="search" placeholder="${placeholder}" autocomplete="off" />
    <p class="filter__empty muted" hidden>Nothing matches that filter. Clear it to see the full list.</p>
  </div>`;
}

function wireFilter(root, inputId, itemSelector, groupSelector) {
  const input = root.querySelector(`#${inputId}`);
  const empty = root.querySelector('.filter__empty');
  if (!input) return;
  input.addEventListener(
    'input',
    debounce(() => {
      const q = input.value.trim().toLowerCase();
      let any = false;
      root.querySelectorAll(itemSelector).forEach(el => {
        const hit = !q || el.dataset.search.includes(q);
        el.hidden = !hit;
        if (hit) any = true;
      });
      if (groupSelector) {
        root.querySelectorAll(groupSelector).forEach(g => {
          g.hidden = !g.querySelector(`${itemSelector}:not([hidden])`);
        });
      }
      empty.hidden = any;
    }, 80),
  );
}

// ---------- home ----------

function ownershipStrip(vineyardRef) {
  const owners = sortByTime(relsTo(vineyardRef, 'owns_vineyard'));
  const parts = [];
  owners.forEach((r, i) => {
    for (const s of segments(r)) parts.push({ ...s, alt: i % 2 === 1 });
  });
  if (!parts.length) return html`<span class="strip strip--empty" aria-hidden="true"></span>`;
  parts.sort((a, b) => Number(b.unknown) - Number(a.unknown));
  return html`<span class="strip" aria-hidden="true">
    ${parts.map(s => html`<i class="${s.unknown ? 'unknown' : s.alt ? 'alt' : ''}" style="${place(s.lo, s.hi)}"></i>`)}
  </span>`;
}

// The archive covers the whole county and gives Anderson Valley the deepest coverage.
const FOCUS = 'anderson-valley';
const usesFocus = labelRef => relsFrom(labelRef, 'sources_from').some(r => entity(r.to)?.obj.ava === FOCUS);

export function home(query = {}) {
  const byAva = new Map();
  for (const v of db.vineyards) {
    if (!byAva.has(v.ava)) byAva.set(v.ava, []);
    byAva.get(v.ava).push(v);
  }
  for (const list of byAva.values()) list.sort((x, y) => x.name.localeCompare(y.name));
  const focus = byAva.get(FOCUS) || [];
  const rest = db.avas.filter(a => a.id !== FOCUS && byAva.has(a.id));
  const restCount = db.vineyards.length - focus.length;
  const researched = db.labels.filter(l => l.researched).length;

  // Figures for the Anderson Valley section come from the data, so they stay true when the data changes.
  const focusRefs = new Set(focus.map(v => `vineyard:${v.id}`));
  const focusRels = db.relationships.filter(r => focusRefs.has(r.to));
  const focusLabels = new Set(focusRels.filter(r => r.type === 'sources_from').map(r => r.from)).size;
  const focusParties = new Set(focusRels.filter(r => r.type === 'owns_vineyard' || r.type === 'farms_vineyard').map(r => r.from)).size;
  const grapeCount = new Map();
  for (const v of focus) for (const g of new Set(v.varieties)) grapeCount.set(g, (grapeCount.get(g) || 0) + 1);
  const topGrapes = [...grapeCount].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 3).map(g => g[0]);

  const card = v => {
    const ref = `vineyard:${v.id}`;
    const owners = new Set(relsTo(ref, 'owns_vineyard').map(r => r.from)).size;
    const labels = new Set(relsTo(ref, 'sources_from').map(r => r.from)).size;
    const grapes = v.varieties.slice(0, 3).join(', ');
    const search = [v.name, ...(v.aka || []), avaName(v.ava), v.ava_text, ...v.varieties].join(' ').toLowerCase();
    return html`<li class="card-item" data-search="${search}" data-region="${v.ava === FOCUS ? 'av' : 'rest'}">
      <a class="card" href="${hrefOf(ref)}">
        <span class="card__name">${v.name}</span>
        <span class="card__meta">${grapes || 'Grapes not documented'}</span>
        ${ownershipStrip(ref)}
        <span class="card__stats">${owners ? plural(owners, 'owner') : 'Owner not documented'}, ${plural(labels, 'label')}</span>
      </a>
    </li>`;
  };

  return {
    title: 'Vineyards',
    html: html`
      <header class="page-head">
        <h1>Mendocino County vineyards since 1970</h1>
        <p class="lede">
          Pick a vineyard and follow it through its owners and growers, the winemakers who worked with its fruit, the labels on the bottle, and the
          companies behind those labels. The archive covers the whole county and looks most closely at Anderson Valley. Every fact links to the
          page it came from.
        </p>
        <dl class="stats">
          <div><dt>Vineyards</dt><dd>${db.vineyards.length}</dd></div>
          <div><dt>${researched === db.labels.length ? 'Labels' : 'Labels researched'}</dt><dd>${researched}</dd></div>
          <div><dt>People and families</dt><dd>${db.people.length}</dd></div>
          <div><dt>Sources</dt><dd>${db.sources.length}</dd></div>
        </dl>
      </header>
      <div class="controls controls--home">
        <div class="controls__view" role="group" aria-label="Choose which part of the county to show">
          <button type="button" class="btn" data-show="all" aria-pressed="true">All vineyards (${db.vineyards.length})</button>
          <button type="button" class="btn" data-show="av" aria-pressed="false">Anderson Valley (${focus.length})</button>
          <button type="button" class="btn" data-show="rest" aria-pressed="false">Rest of the county (${restCount})</button>
        </div>
        ${filterBox('vineyard-filter', 'Filter vineyards', 'Name, appellation, or grape')}
      </div>
      <p class="strip-note muted"><span class="strip strip--demo" aria-hidden="true"><i style="left:0;width:35%"></i><i class="alt" style="left:35%;width:35%"></i><i class="unknown" style="left:70%;width:30%"></i></span> The bar on each card shows documented owners from ${db.meta.start_year} to ${db.meta.end_year}. A change of shade is a change of owner. A pale bar means the start or end year is not documented.</p>
      ${focus.length
        ? html`<section class="region region--focus" aria-labelledby="region-av">
            <h2 id="region-av">Anderson Valley <span class="count">${focus.length}</span></h2>
            <div class="region__intro">
              <p>
                Anderson Valley has the deepest coverage in the archive. ${capitalize(plural(focus.length, 'vineyard'))} of the
                ${db.vineyards.length} are here.
                ${topGrapes.length === 3 ? `The grapes their sources name most often are ${topGrapes[0]}, ${topGrapes[1]}, and ${topGrapes[2]}.` : ''}
              </p>
              <dl class="stats stats--small">
                <div><dt>Owners and growers</dt><dd>${focusParties}</dd></div>
                <div><dt>Labels using the fruit</dt><dd>${focusLabels}</dd></div>
              </dl>
              <p class="muted region__links">
                <a href="#/labels?show=av">Labels using Anderson Valley fruit</a>
                <a href="#/ownership?show=av">Who owns those labels</a>
              </p>
            </div>
            <ul class="cards" role="list">
              ${focus.map(card)}
            </ul>
          </section>`
        : ''}
      ${rest.length
        ? html`<section class="region" aria-labelledby="region-rest">
            <h2 id="region-rest">The rest of Mendocino County <span class="count">${restCount}</span></h2>
            ${rest.map(
              a => html`<section class="ava" aria-labelledby="ava-${a.id}">
                <h3 id="ava-${a.id}">${a.name} <span class="count">${byAva.get(a.id).length}</span></h3>
                <ul class="cards" role="list">
                  ${byAva.get(a.id).map(card)}
                </ul>
              </section>`,
            )}
          </section>`
        : ''}
    `,
    mount(root) {
      const input = root.querySelector('#vineyard-filter');
      const empty = root.querySelector('.filter__empty');
      const buttons = [...root.querySelectorAll('[data-show]')];
      const state = { show: ['av', 'rest'].includes(query.show) ? query.show : 'all' };
      const apply = () => {
        const q = input.value.trim().toLowerCase();
        let any = false;
        root.querySelectorAll('.card-item').forEach(el => {
          const hit = (!q || el.dataset.search.includes(q)) && (state.show === 'all' || el.dataset.region === state.show);
          el.hidden = !hit;
          if (hit) any = true;
        });
        root.querySelectorAll('.ava, .region').forEach(g => {
          g.hidden = !g.querySelector('.card-item:not([hidden])');
        });
        empty.hidden = any;
        for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.show === state.show ? 'true' : 'false');
      };
      for (const b of buttons) {
        b.addEventListener('click', () => {
          state.show = b.dataset.show;
          history.replaceState(null, '', state.show === 'all' ? '#/' : `#/?show=${state.show}`);
          apply();
        });
      }
      input.addEventListener('input', debounce(apply, 80));
      apply();
    },
  };
}

// ---------- vineyard ----------

export function vineyard(id, query = {}) {
  const e = entity(`vineyard:${id}`);
  if (!e) return null;
  const v = e.obj;
  const ref = e.ref;
  const citer = makeCiter();
  const S = db.meta.start_year;
  const L = db.meta.end_year;

  const owners = sortByTime(relsTo(ref, 'owns_vineyard'));
  const farmers = sortByTime(relsTo(ref, 'farms_vineyard'));
  const wines = sortByTime(relsTo(ref, 'sources_from'));

  const summary = html`<p class="lede">${v.summary} ${citer.cite(v.sources.slice(0, 4))}</p>`;

  const facts = [
    ['Appellation', v.ava_text || avaName(v.ava)],
    ['First planted', v.planted_year || 'Not documented'],
    ['Size', v.acres ? `${v.acres} acres` : 'Not documented'],
    v.aka && v.aka.length ? ['Also known as', v.aka.join(', ')] : null,
  ].filter(Boolean);

  const ownerRows = owners.map(r => [link(r.from), 'Owner', years(r), html`${r.note} ${citer.cite(r.sources)}`]);
  const farmerRows = farmers.map(r => [link(r.from), capitalize(r.role || 'grower'), years(r), html`${r.note} ${citer.cite(r.sources)}`]);

  const makersFor = r => {
    if (r.winemakers && r.winemakers.length) return join(r.winemakers.map(link));
    const tenures = sortByTime(relsTo(r.from, 'winemaker_at')).filter(t => overlapStatus(t, r) === 'yes');
    if (!tenures.length) return html`<span class="muted">Not named in the sources</span>`;
    return html`${join(tenures.map(t => link(t.from)))} <span class="muted">(label winemaker in these years)</span>`;
  };
  const wineRows = wines.map(r => [link(r.from), r.wine || r.variety || 'Wine', years(r), makersFor(r), html`${r.note} ${citer.cite(r.sources)}`]);

  const tl = year =>
    timeline(
      [
        { title: 'Owners', rows: owners.map(r => ({ name: nameOf(r.from), href: hrefOf(r.from), rel: r })) },
        { title: 'Growers and managers', rows: farmers.map(r => ({ name: nameOf(r.from), href: hrefOf(r.from), sub: r.role, rel: r })) },
        { title: 'Labels that made wine from the vineyard', rows: wines.map(r => ({ name: nameOf(r.from), href: hrefOf(r.from), sub: r.wine, rel: r })) },
      ],
      { year },
    );

  citer.touch(v.sources);

  return {
    title: v.name,
    html: html`
      ${crumbs([
        ['Vineyards', '#/'],
        [v.ava_text || avaName(v.ava), null],
      ])}
      <header class="page-head">
        <p class="eyebrow">Vineyard</p>
        <h1>${v.name}</h1>
        ${v.summary ? summary : ''}
        <dl class="facts-list">
          ${facts.map(([k, val]) => html`<div><dt>${k}</dt><dd>${val}</dd></div>`)}
          ${v.varieties.length ? html`<div class="facts-list__wide"><dt>Grapes</dt><dd>${v.varieties.join(', ')}</dd></div>` : ''}
        </dl>
      </header>

      <section class="section" aria-labelledby="lineage-h">
        <h2 id="lineage-h">Lineage</h2>
        <p class="section__intro" id="lineage-intro"></p>
        <div class="controls">
          <div class="controls__view controls__view--wide" role="group" aria-label="Choose a view">
            <button type="button" class="btn" id="view-chart" aria-pressed="true">Chart</button>
            <button type="button" class="btn" id="view-tree" aria-pressed="false">Tree</button>
          </div>
          <div class="controls__year">
            <label for="year">Year</label>
            <input id="year" type="range" min="${S}" max="${L}" step="1" value="${L}" aria-describedby="year-out" />
            <output id="year-out" for="year">All years</output>
          </div>
          <button type="button" class="btn" id="all-years" aria-pressed="true">All years</button>
          <button type="button" class="btn" id="play" aria-pressed="false">Play</button>
          <label class="check"><input type="checkbox" id="undated" checked /> Include links without documented years</label>
        </div>
        <div id="lineage" class="lineage" aria-live="polite"></div>
        <div id="lineage-legend"></div>
      </section>

      <section class="section" aria-labelledby="timeline-h">
        <h2 id="timeline-h">Timeline</h2>
        <div id="timeline">${tl(null)}</div>
      </section>

      ${ownerRows.length || farmerRows.length
        ? section('Owners and growers', table(['Who', 'Role', 'Years', 'What the sources say'], [...ownerRows, ...farmerRows]))
        : section('Owners and growers', html`<p class="muted">The sources read so far do not name an owner or grower.</p>`)}
      ${wineRows.length
        ? section('Wines made from this vineyard', table(['Label', 'Wine', 'Vintages', 'Winemaker', 'What the sources say'], wineRows))
        : ''}
      ${v.open_questions && v.open_questions.length
        ? section(
            'Where the sources disagree or fall short',
            html`<ul class="questions">
              ${v.open_questions.map(q => html`<li>${q}</li>`)}
            </ul>`,
          )
        : ''}
      ${sourcesSection(citer)}
    `,
    mount(root) {
      const asked = Number(query.year);
      const state = {
        year: Number.isInteger(asked) && asked >= S && asked <= L ? asked : null,
        includeUndated: query.undated !== '0',
        view: query.view === 'tree' ? 'tree' : 'chart',
      };
      const box = root.querySelector('#lineage');
      const intro = root.querySelector('#lineage-intro');
      const legend = root.querySelector('#lineage-legend');
      const slider = root.querySelector('#year');
      const out = root.querySelector('#year-out');
      const all = root.querySelector('#all-years');
      const play = root.querySelector('#play');
      const undated = root.querySelector('#undated');
      const tlBox = root.querySelector('#timeline');
      const viewButtons = { chart: root.querySelector('#view-chart'), tree: root.querySelector('#view-tree') };
      const INTRO = {
        chart: 'Read left to right. Show every documented link at once, or pick a year to see who was involved then.',
        tree: 'Read from the ground up. Roots are the owners and growers. Branches are the labels, placed at the first year the sources document each one. Pick a year or press Play to watch the tree grow.',
      };

      // Keep the choice in the address so a view can be shared as a link.
      const remember = () => {
        const q = [
          state.view === 'tree' ? 'view=tree' : '',
          state.year != null ? `year=${state.year}` : '',
          state.includeUndated ? '' : 'undated=0',
        ]
          .filter(Boolean)
          .join('&');
        history.replaceState(null, '', `#/vineyard/${encodeURIComponent(v.id)}${q ? `?${q}` : ''}`);
      };
      if (state.year != null) slider.value = String(state.year);
      undated.checked = state.includeUndated;

      const draw = () => {
        (state.view === 'tree' ? renderTree : renderLineage)(box, v, state);
        out.textContent = state.year == null ? 'All years' : String(state.year);
        all.setAttribute('aria-pressed', state.year == null ? 'true' : 'false');
        slider.classList.toggle('is-idle', state.year == null);
      };
      const drawView = () => {
        for (const [name, btn] of Object.entries(viewButtons)) btn.setAttribute('aria-pressed', name === state.view ? 'true' : 'false');
        intro.textContent = INTRO[state.view];
        legend.innerHTML = (state.view === 'tree' ? treeLegend : lineageLegend).toString();
        draw();
      };
      const drawTimeline = debounce(() => {
        tlBox.innerHTML = tl(state.year).toString();
      }, 120);
      const setYear = year => {
        state.year = year;
        if (year != null) slider.value = String(year);
        draw();
        drawTimeline();
        remember();
      };

      // Play steps the year forward from the start of the archive to its last year.
      let timer = null;
      const stop = () => {
        if (timer) clearInterval(timer);
        timer = null;
        play.textContent = 'Play';
        play.setAttribute('aria-pressed', 'false');
        box.setAttribute('aria-live', 'polite');
      };
      play.addEventListener('click', () => {
        if (timer) return stop();
        box.setAttribute('aria-live', 'off');
        play.textContent = 'Pause';
        play.setAttribute('aria-pressed', 'true');
        setYear(state.year == null || state.year >= L ? S : state.year + 1);
        timer = setInterval(() => {
          if (state.year >= L) return stop();
          setYear(state.year + 1);
        }, 300);
      });

      slider.addEventListener('input', () => {
        stop();
        setYear(Number(slider.value));
      });
      all.addEventListener('click', () => {
        stop();
        setYear(null);
      });
      undated.addEventListener('change', () => {
        state.includeUndated = undated.checked;
        draw();
        remember();
      });
      for (const [name, btn] of Object.entries(viewButtons)) {
        btn.addEventListener('click', () => {
          state.view = name;
          drawView();
          remember();
        });
      }
      const onResize = debounce(draw, 150);
      window.addEventListener('resize', onResize);
      drawView();
      if (state.year != null) tlBox.innerHTML = tl(state.year).toString();
      return () => {
        stop();
        window.removeEventListener('resize', onResize);
      };
    },
  };
}

// ---------- label ----------

export function labels(query = {}) {
  const sorted = [...db.labels].sort((a, b) => a.name.localeCompare(b.name));
  const focusCount = sorted.filter(l => usesFocus(`label:${l.id}`)).length;
  const row = l => {
    const ref = `label:${l.id}`;
    const used = [...new Set(relsFrom(ref, 'sources_from').map(r => r.to))];
    const vineyards = used.length;
    // The filter also matches the appellations of the vineyards a label used.
    const places = [...new Set(used.map(v => avaName(entity(v)?.obj.ava)))];
    const search = [l.name, l.location || '', ...places].join(' ').toLowerCase();
    return html`<li class="row-item" data-search="${search}" data-region="${usesFocus(ref) ? 'av' : 'rest'}">
      <a class="row" href="${hrefOf(ref)}">
        <span class="row__name">${l.name}</span>
        <span class="row__meta">${l.founded_year ? `Founded ${l.founded_year}` : ''}${l.founded_year && l.location ? ', ' : ''}${l.location || ''}</span>
        <span class="row__meta">${plural(vineyards, 'vineyard')} in the archive</span>
        <span>${l.researched ? '' : html`<span class="tag">Not yet researched</span>`}</span>
      </a>
    </li>`;
  };
  return {
    title: 'Labels',
    html: html`
      <header class="page-head">
        <h1>Labels</h1>
        <p class="lede">
          A label is the brand on the bottle.
          ${db.labels.every(l => l.researched)
            ? `All ${db.labels.length} labels have their winemakers and owners researched.`
            : `${db.labels.filter(l => l.researched).length} labels have their winemakers and owners researched. The rest appear because a source names them as making wine from one of the vineyards.`}
        </p>
      </header>
      <div class="controls controls--home">
        <div class="controls__view" role="group" aria-label="Choose which labels to list">
          <button type="button" class="btn" data-show="all" aria-pressed="true">All labels (${sorted.length})</button>
          <button type="button" class="btn" data-show="av" aria-pressed="false">Using Anderson Valley fruit (${focusCount})</button>
        </div>
        ${filterBox('label-filter', 'Filter labels', 'Name, town, or appellation')}
      </div>
      <ul class="rows rows--tagged" role="list">
        ${sorted.map(row)}
      </ul>
    `,
    mount(root) {
      const input = root.querySelector('#label-filter');
      const empty = root.querySelector('.filter__empty');
      const buttons = [...root.querySelectorAll('[data-show]')];
      const state = { show: query.show === 'av' ? 'av' : 'all' };
      const apply = () => {
        const q = input.value.trim().toLowerCase();
        let any = false;
        root.querySelectorAll('.row-item').forEach(el => {
          const hit = (!q || el.dataset.search.includes(q)) && (state.show === 'all' || el.dataset.region === 'av');
          el.hidden = !hit;
          if (hit) any = true;
        });
        empty.hidden = any;
        for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.show === state.show ? 'true' : 'false');
      };
      for (const b of buttons) {
        b.addEventListener('click', () => {
          state.show = b.dataset.show;
          history.replaceState(null, '', state.show === 'all' ? '#/labels' : '#/labels?show=av');
          apply();
        });
      }
      input.addEventListener('input', debounce(apply, 80));
      apply();
    },
  };
}

export function label(id) {
  const e = entity(`label:${id}`);
  if (!e) return null;
  const l = e.obj;
  const ref = e.ref;
  const citer = makeCiter();

  const makers = sortByTime(relsTo(ref, 'winemaker_at'));
  const owners = sortByTime(relsTo(ref, 'owns_label'));
  const wines = [...relsFrom(ref, 'sources_from')].sort((a, b) => nameOf(a.to).localeCompare(nameOf(b.to)) || (a.start || 9999) - (b.start || 9999));
  const land = [...relsFrom(ref, 'owns_vineyard'), ...relsFrom(ref, 'farms_vineyard')];

  const facts = [
    ['Founded', l.founded_year || 'Not documented'],
    l.founders && l.founders.length ? ['Founders', l.founders.join(', ')] : null,
    l.location ? ['Location', l.location] : null,
  ].filter(Boolean);

  const body = html`
    ${makers.length || owners.length || wines.length
      ? section(
          'Timeline',
          timeline([
            { title: 'Winemakers', rows: makers.map(r => ({ name: nameOf(r.from), href: hrefOf(r.from), sub: r.role === 'consulting winemaker' ? 'consulting' : '', rel: r })) },
            { title: 'Owners', rows: owners.map(r => ({ name: nameOf(r.from), href: hrefOf(r.from), rel: r })) },
            { title: 'Vineyards', rows: wines.map(r => ({ name: nameOf(r.to), href: hrefOf(r.to), sub: r.wine, rel: r })) },
          ]),
        )
      : ''}
    ${makers.length
      ? section('Winemakers', table(['Who', 'Role', 'Years', 'What the sources say'], makers.map(r => [link(r.from), capitalize(r.role || 'winemaker'), years(r), html`${r.note} ${citer.cite(r.sources)}`])))
      : ''}
    ${owners.length
      ? section('Owners', table(['Who', 'Years', 'What the sources say'], owners.map(r => [link(r.from), years(r), html`${r.note} ${citer.cite(r.sources)}`])))
      : ''}
    ${wines.length
      ? section(
          'Vineyards and wines',
          table(
            ['Vineyard', 'Wine', 'Vintages', 'Winemaker named', 'What the sources say'],
            wines.map(r => [
              link(r.to),
              r.wine || r.variety || 'Wine',
              years(r),
              r.winemakers && r.winemakers.length ? join(r.winemakers.map(link)) : html`<span class="muted">Not named</span>`,
              html`${r.note} ${citer.cite(r.sources)}`,
            ]),
          ),
        )
      : ''}
    ${land.length
      ? section(
          'Vineyards the label owns or farms',
          table(
            ['Vineyard', 'Role', 'Years', 'What the sources say'],
            sortByTime(land).map(r => [link(r.to), r.type === 'owns_vineyard' ? 'Owner' : capitalize(r.role || 'grower'), years(r), html`${r.note} ${citer.cite(r.sources)}`]),
          ),
        )
      : ''}
  `;
  citer.touch(l.sources);

  return {
    title: l.name,
    html: html`
      ${crumbs([
        ['Labels', '#/labels'],
        [l.name, null],
      ])}
      <header class="page-head">
        <p class="eyebrow">Label ${l.researched ? '' : html`<span class="tag">Not yet researched</span>`}</p>
        <h1>${l.name}</h1>
        ${l.summary ? html`<p class="lede">${l.summary} ${citer.cite(l.sources.slice(0, 4))}</p>` : ''}
        ${l.researched
          ? ''
          : html`<p class="lede">This label appears because a source names it as making wine from a vineyard in the archive. Its winemakers and owners have not been researched yet.</p>`}
        <dl class="facts-list">
          ${facts.map(([k, val]) => html`<div><dt>${k}</dt><dd>${val}</dd></div>`)}
        </dl>
      </header>
      ${body} ${sourcesSection(citer)}
    `,
  };
}

// ---------- people and companies ----------

function sortKey(p) {
  if (p.kind === 'person') {
    const parts = p.name.replace(/,? (Jr\.?|Sr\.?|II|III)$/i, '').split(' ');
    return `${parts[parts.length - 1]} ${p.name}`.toLowerCase();
  }
  return p.name.replace(/^the /i, '').toLowerCase();
}

export function people() {
  const sorted = [...db.people].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const kindText = { person: '', family: 'Family', group: 'Partnership' };
  const row = p => {
    const ref = `person:${p.id}`;
    const roles = rolesOf(ref);
    return html`<li class="row-item" data-search="${p.name.toLowerCase()} ${roles.join(' ')}">
      <a class="row" href="${hrefOf(ref)}">
        <span class="row__name">${p.name}</span>
        <span class="row__meta">${capitalize(roles.join(', '))}</span>
        <span class="row__meta">${kindText[p.kind]}</span>
      </a>
    </li>`;
  };
  return {
    title: 'People',
    html: html`
      <header class="page-head">
        <h1>People</h1>
        <p class="lede">Owners, growers, vineyard managers, and winemakers named in the sources. Families and partnerships have their own pages. The list is sorted by surname.</p>
      </header>
      ${filterBox('people-filter', 'Filter people', 'Name or role, such as winemaker')}
      <ul class="rows" role="list">
        ${sorted.map(row)}
      </ul>
    `,
    mount(root) {
      wireFilter(root, 'people-filter', '.row-item');
    },
  };
}

export function companies() {
  const sorted = [...db.companies].sort((a, b) => a.name.localeCompare(b.name));
  const row = c => {
    const ref = `company:${c.id}`;
    const labelsOwned = new Set(relsFrom(ref, 'owns_label').map(r => r.to)).size;
    const vineyardsOwned = new Set([...relsFrom(ref, 'owns_vineyard'), ...relsFrom(ref, 'farms_vineyard')].map(r => r.to)).size;
    return html`<li class="row-item" data-search="${c.name.toLowerCase()}">
      <a class="row" href="${hrefOf(ref)}">
        <span class="row__name">${c.name}</span>
        <span class="row__meta">${plural(labelsOwned, 'label')}</span>
        <span class="row__meta">${plural(vineyardsOwned, 'vineyard')}</span>
      </a>
    </li>`;
  };
  return {
    title: 'Companies',
    html: html`
      <header class="page-head">
        <h1>Companies</h1>
        <p class="lede">
          Corporations, investor groups, and farming companies that own or owned a label or a vineyard in the archive. The
          <a href="#/ownership">ownership chart</a> shows how labels moved between founders and companies over time.
        </p>
      </header>
      ${filterBox('company-filter', 'Filter companies', 'Name')}
      <ul class="rows" role="list">
        ${sorted.map(row)}
      </ul>
    `,
    mount(root) {
      wireFilter(root, 'company-filter', '.row-item');
    },
  };
}

const GROUPS = [
  ['owns_vineyard', 'Vineyards owned'],
  ['farms_vineyard', 'Vineyards farmed or managed'],
  ['winemaker_at', 'Winemaking'],
  ['sources_from', 'Wines where the sources name this winemaker'],
  ['owns_label', 'Labels owned'],
];

function partyPage(ref, items, head) {
  const citer = makeCiter();
  const sections = [];
  const tlGroups = [];
  for (const [type, title] of GROUPS) {
    const rows = items.filter(it => it.rel.type === type);
    if (!rows.length) continue;
    rows.sort((a, b) => (a.rel.start || a.rel.end || 9999) - (b.rel.start || b.rel.end || 9999));
    const via = it => (it.via ? html` <span class="muted">(as part of ${link(it.via)})</span>` : '');
    if (type === 'sources_from') {
      tlGroups.push({ title, rows: rows.map(it => ({ name: `${nameOf(it.rel.from)}, ${nameOf(it.rel.to)}`, href: hrefOf(it.rel.to), sub: it.rel.wine, rel: it.rel })) });
      sections.push(
        section(
          title,
          table(
            ['Label', 'Vineyard', 'Wine', 'Vintages', 'What the sources say'],
            rows.map(it => [link(it.rel.from), link(it.rel.to), it.rel.wine || it.rel.variety || 'Wine', years(it.rel), html`${it.rel.note} ${citer.cite(it.rel.sources)}`]),
          ),
        ),
      );
      continue;
    }
    const roleOf = r => (type === 'farms_vineyard' || type === 'winemaker_at' ? capitalize(r.role || '') : 'Owner');
    tlGroups.push({
      title,
      rows: rows.map(it => ({ name: nameOf(it.rel.to), href: hrefOf(it.rel.to), sub: type === 'farms_vineyard' || type === 'winemaker_at' ? it.rel.role : '', rel: it.rel })),
    });
    sections.push(
      section(
        title,
        table(
          [type === 'owns_label' || type === 'winemaker_at' ? 'Label' : 'Vineyard', 'Role', 'Years', 'What the sources say'],
          rows.map(it => [html`${link(it.rel.to)}${via(it)}`, roleOf(it.rel), years(it.rel), html`${it.rel.note} ${citer.cite(it.rel.sources)}`]),
        ),
      ),
    );
  }
  return html`
    ${head}
    ${tlGroups.length ? section('Timeline', timeline(tlGroups)) : html`<div class="empty"><p><strong>No relationships are recorded for this name yet.</strong></p><p class="muted">The name appears in a source, but without a role the archive can place.</p><p><a class="btn" href="#/">Browse vineyards</a></p></div>`}
    ${sections} ${tlGroups.length ? sourcesSection(citer) : ''}
  `;
}

export function person(id) {
  const e = entity(`person:${id}`);
  if (!e) return null;
  const p = e.obj;
  const kind = p.kind === 'person' ? 'Person' : p.kind === 'family' ? 'Family' : 'Partnership';
  const members = (p.members || []).map(m => `person:${m}`).filter(r => entity(r));
  const groups = db.groupsOf.get(e.ref) || [];
  const roles = rolesOf(e.ref);
  const head = html`
    ${crumbs([
      ['People', '#/people'],
      [p.name, null],
    ])}
    <header class="page-head">
      <p class="eyebrow">${kind}</p>
      <h1>${p.name}</h1>
      <dl class="facts-list">
        ${roles.length ? html`<div><dt>Roles in the archive</dt><dd>${capitalize(roles.join(', '))}</dd></div>` : ''}
        ${members.length ? html`<div><dt>Members</dt><dd>${join(members.map(link))}</dd></div>` : ''}
        ${groups.length ? html`<div><dt>Part of</dt><dd>${join(groups.map(link))}</dd></div>` : ''}
      </dl>
    </header>
  `;
  return { title: p.name, html: partyPage(e.ref, personRelationships(e.ref), head) };
}

export function company(id) {
  const e = entity(`company:${id}`);
  if (!e) return null;
  const head = html`
    ${crumbs([
      ['Companies', '#/companies'],
      [e.obj.name, null],
    ])}
    <header class="page-head">
      <p class="eyebrow">Company</p>
      <h1>${e.obj.name}</h1>
    </header>
  `;
  return { title: e.obj.name, html: partyPage(e.ref, relsFrom(e.ref).map(rel => ({ rel, via: null })), head) };
}

// ---------- about ----------

// ---------- ownership ----------

export function ownership(query = {}) {
  const model = ownershipModel();
  const years = model.years;
  const some = model.rows.filter(r => r.changed).length;
  const focusRows = model.rows.filter(r => r.focus).length;
  const picks = new Set([...model.bands.map(b => b.id), ...model.rows.map(r => r.ref)]);
  const ownerCell = row =>
    row.owners.length
      ? join(row.owners.map(o => html`${link(o.from)} <span class="muted">${spanText(o)}</span>`), html`<br />`)
      : html`<span class="muted">No owner named in the sources</span>`;
  return {
    title: 'Ownership',
    html: html`
      <header class="page-head">
        <h1>Label ownership over time</h1>
        <p class="lede">
          Each ribbon is one label. It runs from the year the label was founded to ${years[years.length - 1]}. A ribbon that moves to another row
          marks a change of owner. Point at a ribbon to read its owners. Select it to open the label.
        </p>
      </header>

      <div class="controls">
        <div class="controls__view" role="group" aria-label="Choose which labels to draw">
          <button type="button" class="btn" id="al-some" aria-pressed="true">Labels that changed hands (${some})</button>
          <button type="button" class="btn" id="al-av" aria-pressed="false">Labels using Anderson Valley fruit (${focusRows})</button>
          <button type="button" class="btn" id="al-all" aria-pressed="false">All labels (${model.rows.length})</button>
        </div>
        <div class="controls__pick">
          <label for="al-pick">Highlight</label>
          <select id="al-pick">
            <option value="">Nothing</option>
            <optgroup label="Owners">
              ${model.bands.map(b => html`<option value="${b.id}">${b.name}</option>`)}
            </optgroup>
            <optgroup label="Labels" id="al-pick-labels"></optgroup>
          </select>
        </div>
      </div>
      <div id="alluvial" class="al"></div>
      ${ownershipLegend}

      <section class="section" aria-labelledby="al-rules">
        <h2 id="al-rules">How the chart decides</h2>
        <div class="prose">
          <p>
            The columns are every fifth year from ${years[0]} to ${years[years.length - 2]}, and then ${years[years.length - 1]}. A change of owner
            is drawn between the two columns it falls between, so the chart does not show the exact year. The label pages do. The top row holds
            people, families, and partnerships. A company has its own row when it has owned two or more labels in the archive. The rest share
            one row.
          </p>
          <p>
            A solid stretch means the sources confirm the owner for that year. A dashed stretch means the sources name the owner but do not
            confirm the year. A label sits in the bottom row when the sources name no owner for the year. It also sits there when they name
            a person and a company, or two kinds of company, and give no years to separate them.
          </p>
          <p>
            Three rules settle the remaining cases. When a person and a company are both confirmed for a year, the company is shown. When two
            possible owners both have a start year and neither has an end year, the later one is used. A current owner with no start year is
            not placed before the last year documented for an earlier owner.
          </p>
          <p>
            "Labels that changed hands" means labels with more than one owner of record, or with a company owner. "Labels using Anderson
            Valley fruit" means labels that a source ties to at least one Anderson Valley vineyard in the archive.
            ${model.undrawn.length
              ? `${model.undrawn.map(l => l.name).join(', ')} ${model.undrawn.length === 1 ? 'is' : 'are'} not drawn, because the sources give no year for ${model.undrawn.length === 1 ? 'it' : 'them'}.`
              : ''}
          </p>
        </div>
      </section>

      <section class="section" aria-labelledby="al-table-h">
        <h2 id="al-table-h">The same information as a table</h2>
        <p class="section__intro">Owners are listed in time order with the years the sources give. The sources are cited on each label page.</p>
        <div id="al-table"></div>
      </section>
    `,
    mount(root) {
      const state = { show: ['all', 'av'].includes(query.show) ? query.show : 'some', pick: picks.has(query.pick) ? query.pick : null };
      const box = root.querySelector('#alluvial');
      const some = root.querySelector('#al-some');
      const all = root.querySelector('#al-all');
      const av = root.querySelector('#al-av');
      const pick = root.querySelector('#al-pick');
      const pickLabels = root.querySelector('#al-pick-labels');
      const tableBox = root.querySelector('#al-table');
      let chart = null;

      const remember = () => {
        const q = [state.show === 'some' ? '' : `show=${state.show}`, state.pick ? `pick=${encodeURIComponent(state.pick)}` : ''].filter(Boolean).join('&');
        history.replaceState(null, '', `#/ownership${q ? `?${q}` : ''}`);
      };
      const drawChart = () => {
        chart = renderOwnership(box, state);
      };
      const draw = () => {
        drawChart();
        some.setAttribute('aria-pressed', state.show === 'some' ? 'true' : 'false');
        av.setAttribute('aria-pressed', state.show === 'av' ? 'true' : 'false');
        all.setAttribute('aria-pressed', state.show === 'all' ? 'true' : 'false');
        // A highlighted label that is not drawn in this set is dropped.
        if (state.pick && state.pick.startsWith('label:') && !chart.rows.some(r => r.ref === state.pick)) {
          state.pick = null;
          chart.repaint();
        }
        pickLabels.innerHTML = chart.rows.map(r => html`<option value="${r.ref}">${r.label.name}</option>`.toString()).join('');
        pick.value = state.pick || '';
        tableBox.innerHTML = table(
          ['Label', 'Founded', 'Owners'],
          chart.rows.map(r => [link(r.ref), r.label.founded_year || html`<span class="muted">Not documented</span>`, ownerCell(r)]),
        ).toString();
        tableBox.querySelectorAll('tbody tr').forEach((tr, i) => {
          tr.dataset.ref = chart.rows[i].ref;
        });
      };

      for (const [button, show] of [[some, 'some'], [av, 'av'], [all, 'all']]) {
        button.addEventListener('click', () => {
          state.show = show;
          draw();
          remember();
        });
      }
      pick.addEventListener('change', () => {
        state.pick = pick.value || null;
        chart.repaint();
        remember();
      });
      // Pointing at a table row lights up its ribbon.
      tableBox.addEventListener('pointerover', ev => {
        const tr = ev.target.closest('tr[data-ref]');
        if (chart) chart.hover(tr ? tr.dataset.ref : null);
      });
      tableBox.addEventListener('pointerleave', () => chart && chart.hover(null));

      const onResize = debounce(drawChart, 150);
      window.addEventListener('resize', onResize);
      draw();
      return () => window.removeEventListener('resize', onResize);
    },
  };
}

export function about() {
  const count = type => db.relationships.filter(r => r.type === type).length;
  const researched = db.labels.filter(l => l.researched).length;
  const files = ['vineyards', 'labels', 'people', 'companies', 'relationships', 'sources', 'avas', 'meta'];
  return {
    title: 'About',
    html: html`
      <header class="page-head">
        <h1>About this archive</h1>
        <p class="lede">
          The archive asks one question. For a given Mendocino County vineyard, who owned it, who farmed it, which labels bottled its fruit, who made
          those wines, and who owned those labels, from 1970 to today? It covers the whole county and looks most closely at Anderson Valley.
        </p>
      </header>
      <div class="prose">
        <h2>What is in it</h2>
        <p>
          The archive holds ${db.vineyards.length} vineyards, ${db.labels.length} labels, ${db.people.length} people, families, and partnerships, and
          ${db.companies.length} companies. ${db.vineyards.filter(v => v.ava === FOCUS).length} of the vineyards are in Anderson Valley.
          ${researched === db.labels.length
            ? 'Every label has been researched for its winemakers and owners.'
            : `${researched} of the labels have been researched for their winemakers and owners. The other ${db.labels.length - researched} appear only because a source names them as making wine from one of the vineyards.`}
        </p>
        <p>
          The links between them are the substance. There are ${count('owns_vineyard')} records of vineyard ownership, ${count('farms_vineyard')} of
          farming or vineyard management, ${count('sources_from')} of a label making wine from a vineyard, ${count('winemaker_at')} winemaker
          tenures, and ${count('owns_label')} records of label ownership. They rest on ${db.sources.length} source pages.
        </p>
        <h2>How it was gathered</h2>
        <p>
          Each vineyard and each ${researched === db.labels.length ? '' : 'researched '}label was looked up on the open web. Winery histories, grower pages, trade press, newspaper archives, and
          reference works were read. A fact was kept only when a page stated it in words that could be quoted back. Facts without a source were left
          out. Some labels here also appear in the companion Sonoma County archive. Their records were reused so the two sites agree. The data was last built on ${db.meta.built ? String(db.meta.built).slice(0, 10) : 'an unrecorded date'}.
        </p>
        <h2>How to read it</h2>
        <p>
          A vineyard page opens with a lineage chart. It reads left to right, from the vineyard to its owners and growers, then to the winemakers,
          the labels, and the owners of those labels. The year slider narrows the chart to one year. A solid box means the sources give years for
          that link. A dashed box means the sources name the link but give no years for it, or the years they give do not confirm it.
        </p>
        <p>
          Winemakers are matched to a vineyard in two ways. Some sources name the winemaker of a specific wine. Where they do not, the chart shows
          the winemakers who held the post at the label during the years the label used the vineyard. That second match is an inference from two
          sourced facts, and the wine tables mark it as such. When the sources do not say when a winemaker left the label, the match to a later
          wine is drawn with a dashed box.
        </p>
        <p>
          The same section can be switched to a tree. The trunk is the vineyard. It runs from ${db.meta.start_year} at the ground line to
          ${db.meta.end_year} at the top. Each label is a branch that joins the trunk at the first year the sources tie the label to the vineyard.
          A label with no such year sits in a separate group above the trunk. Owners and growers are the roots, with the oldest deepest. The depth
          of a root is an order and not a scale of years. The Play button steps through the years so the tree grows in place.
        </p>
        <p>
          The <a href="#/ownership">Ownership page</a> draws one ribbon for each label across every fifth year. The rows are kinds of owner, and a
          ribbon that changes row marks a change of owner. The width of a ribbon means one label. It does not show volume or value. A dashed
          stretch means the sources name the owner but do not confirm the year. The page lists the rules it uses when the sources leave a year
          open.
        </p>
        <h2>What it does not know</h2>
        <p>
          Many links have no documented start or end year. The site says so and does not guess. Sources sometimes disagree on a date or an acreage.
          Where they do, the more cautious reading is used and the disagreement is listed on the vineyard page. Ownership of private companies is
          often reported loosely, so a named owner may be a majority owner or the public face of a group. Grape contracts change every year, and a
          label listed as current may have stopped buying fruit since the source was written. In the same way, a winemaker or owner shown as
          current reflects what the sources said when they were written.
        </p>
        <p>
          The archive is a starting set. A vineyard or label that is missing has not been ruled out. It has not been researched yet.
        </p>
        <h2>Help keep it current</h2>
        <p>
          Readers can add to the archive. Each vineyard, label, person, and company page ends with a link to a short form, and the same link
          sits at the foot of every page. The form asks for a link to a public web page and a note on what it shows. A suggestion is checked
          against that page before anything changes on the site, so a link matters more than a recollection.
        </p>
        <p><a class="btn btn--primary" href="${feedbackUrl()}" target="_blank" rel="noopener">Suggest a source or correction</a></p>
        <h2>The data files</h2>
        <p>
          The site is a set of static files. All of the data sits in plain JSON that anyone can download, check, and correct. The files are
          ${join(files.map(f => html`<a href="./data/${f}.json">${f}.json</a>`))}.
        </p>
      </div>
    `,
  };
}

export function notFound() {
  return {
    title: 'Not found',
    html: html`<div class="empty">
      <h1>That page is not in the archive</h1>
      <p class="muted">The link may be out of date, or the name may have been merged with another record.</p>
      <p><a class="btn" href="#/">Browse vineyards</a></p>
    </div>`,
  };
}
