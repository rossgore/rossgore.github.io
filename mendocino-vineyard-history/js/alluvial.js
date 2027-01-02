// alluvial.js: the ownership chart. Each ribbon is one label, read left to right through time.
// Rows are kinds of owner. A ribbon that changes row marks a change of owner.
// Ribbon width means one label. It does not mean volume, acreage, or value.
// Solid means the sources confirm the owner for that year. Dashed means they name the owner but not the year.

import { db, relsTo, relsFrom, statusAt, nameOf, hrefOf, sortByTime } from './store.js';
import { html, raw, spanShort } from './util.js';

const NODE_W = 10;
const BAND_GAP = 18;
const HEAD_H = 46;
const LABEL_W = 208;
const MIN_W = 1040;
const PAD = 32;
const X0 = 20;

const FOUNDERS = 'founders';
const OTHER = 'other';
const OPEN = 'open';
const COLORS = { [FOUNDERS]: '#c39a5f', [OTHER]: '#7d7484', [OPEN]: '#cfc6b8' };
const PALETTE = ['#7b1e3a', '#2c4a6e', '#4f6428', '#c2622d', '#6a4c93', '#1f7a7a', '#4a90b8', '#8a7a1f'];

// The years drawn as columns: every fifth year, then the last year of the archive.
export function stepYears() {
  const out = [];
  for (let y = db.meta.start_year; y <= db.meta.end_year - 3; y += 5) out.push(y);
  out.push(db.meta.end_year);
  return out;
}

// The first year a label can be drawn. The founding year when known, else the earliest year any source gives.
function firstYear(label, owners) {
  if (label.founded_year) return label.founded_year;
  const ref = `label:${label.id}`;
  const years = [];
  for (const r of [...owners, ...relsTo(ref, 'winemaker_at'), ...relsFrom(ref, 'sources_from')]) {
    if (r.start != null) years.push(r.start);
    if (r.end != null) years.push(r.end);
    for (const v of r.cited_vintages || []) years.push(v);
  }
  return years.length ? Math.min(...years) : null;
}

// Which row does a label sit in for one year?
// 'yes'   an owner is confirmed for the year
// 'maybe' the sources name owners of one kind and do not rule the year out
// 'open'  the sources name no owner, or owners of different kinds with no years to separate them
function ownerAt(owners, year, bandOf) {
  const isCompany = r => !r.from.startsWith('person:');
  const live = [];
  for (const r of owners) {
    const st = statusAt(r, year);
    if (st === 'no') continue;
    // A current owner with no start year is not placed before the last year documented for an earlier owner.
    if (st === 'maybe' && r.start == null && r.ongoing === true) {
      const earlier = owners
        .filter(o => o !== r && o.ongoing !== true)
        .flatMap(o => [o.start, o.end])
        .filter(v => v != null);
      if (earlier.length && year < Math.max(...earlier)) continue;
    }
    live.push({ r, st });
  }
  const uniq = list => [...new Set(list.map(r => r.from))];

  const yes = live.filter(c => c.st === 'yes').map(c => c.r);
  if (yes.length) {
    // A company confirmed for the year is shown ahead of a person. Then the latest start year wins.
    yes.sort((a, b) => Number(isCompany(b)) - Number(isCompany(a)) || (b.start ?? -Infinity) - (a.start ?? -Infinity));
    const band = bandOf(yes[0].from);
    return { band, state: 'yes', refs: uniq(yes.filter(r => bandOf(r.from) === band)) };
  }

  // When two possible owners both have a start year and no end year, the later one is used.
  let maybe = live.map(c => c.r);
  const latest = Math.max(...maybe.filter(r => r.start != null).map(r => r.start));
  maybe = maybe.filter(r => r.start == null || r.start >= latest);
  const seen = [...new Set(maybe.map(r => bandOf(r.from)))];
  if (seen.length === 1) return { band: seen[0], state: 'maybe', refs: uniq(maybe) };
  return { band: OPEN, state: 'open', refs: uniq(maybe) };
}

let cache = null;

// The data behind the chart. Built once, since the archive does not change while the page is open.
export function ownershipModel() {
  if (cache) return cache;
  const years = stepYears();

  const owned = new Map();
  for (const r of db.relationships) {
    if (r.type !== 'owns_label' || !r.from.startsWith('company:')) continue;
    if (!owned.has(r.from)) owned.set(r.from, new Set());
    owned.get(r.from).add(r.to);
  }
  const named = [...owned]
    .filter(([, set]) => set.size >= 2)
    .sort((a, b) => b[1].size - a[1].size || nameOf(a[0]).localeCompare(nameOf(b[0])))
    .map(([ref]) => ref);
  const namedSet = new Set(named);
  const bandOf = ref => (ref.startsWith('person:') ? FOUNDERS : namedSet.has(ref) ? ref : OTHER);

  const bands = [
    { id: FOUNDERS, name: 'Founders, families, and partners', color: COLORS[FOUNDERS] },
    // The unsettled row sits next to the founders, since most labels that enter it come from there.
    { id: OPEN, name: 'Owner not settled for the year', color: COLORS[OPEN] },
    { id: OTHER, name: 'Other companies', color: COLORS[OTHER] },
    ...named.map((ref, i) => ({ id: ref, name: nameOf(ref), href: hrefOf(ref), color: PALETTE[i % PALETTE.length] })),
  ];

  const rows = [];
  const undrawn = [];
  for (const label of [...db.labels].sort((a, b) => a.name.localeCompare(b.name))) {
    const ref = `label:${label.id}`;
    const owners = sortByTime(relsTo(ref, 'owns_label'));
    const first = firstYear(label, owners);
    if (first == null || first > years[years.length - 1]) {
      undrawn.push(label);
      continue;
    }
    rows.push({
      label,
      ref,
      owners,
      first,
      cells: years.map(y => (y < first ? null : ownerAt(owners, y, bandOf))),
      // Labels with more than one owner of record, or with a company owner.
      changed: owners.length >= 2 || owners.some(o => !o.from.startsWith('person:')),
      // Labels that a source ties to an Anderson Valley vineyard.
      focus: db.relationships.some(r => r.type === 'sources_from' && r.from === ref && db.byRef.get(r.to)?.obj.ava === 'anderson-valley'),
    });
  }
  cache = { years, bands, rows, undrawn };
  return cache;
}

// One sentence on where a label sits in one year. Used in the tooltip.
export function describeCell(cell, year) {
  if (!cell) return `${year}: not yet founded`;
  const names = cell.refs.map(nameOf);
  const list = names.length > 3 ? `${names.slice(0, 3).join(', ')}, and ${names.length - 3} more` : names.join(names.length === 2 ? ' and ' : ', ');
  if (cell.state === 'yes') return `${year}: ${list}`;
  if (cell.state === 'maybe') return `${year}: ${list}. The sources do not confirm this year.`;
  if (names.length) return `${year}: not settled. The sources name ${list} without the years that separate them.`;
  return `${year}: no owner named in the sources`;
}

// ---------- layout ----------

// Gives every ribbon a fixed lane inside each row, so a label that stays put is drawn as a straight line.
function layout(rows, years, bands, width, pitch) {
  const last = years.length - 1;
  const runs = [];
  rows.forEach((row, i) => {
    let cur = null;
    let n = 0;
    row.cells.forEach((c, s) => {
      if (c && cur && cur.band === c.band) {
        cur.to = s;
      } else if (c) {
        cur = { i, band: c.band, from: s, to: s, nth: n++ };
        runs.push(cur);
      } else {
        cur = null;
      }
    });
  });

  const laneOf = new Map();
  const lanes = new Map();
  const greedy = (list, offset) => {
    const ends = [];
    for (const run of list) {
      let lane = ends.findIndex(e => e < run.from);
      if (lane < 0) lane = ends.length;
      ends[lane] = run.to;
      laneOf.set(run, offset + lane);
    }
    return ends.length;
  };
  const byStart = (a, b) => a.from - b.from || rows[a.i].label.name.localeCompare(rows[b.i].label.name);

  for (const band of bands) {
    const mine = runs.filter(r => r.band === band.id);
    if (!mine.length) continue;
    let count;
    if (band.id === FOUNDERS) {
      // Labels that never leave this row sit at the top, newest first, so the row grows upward.
      // Labels that move sit at the bottom, next to the rows they move to.
      const stay = mine.filter(r => r.nth === 0 && r.to === last).sort((a, b) => byStart(b, a));
      stay.forEach((r, k) => laneOf.set(r, k));
      count = stay.length + greedy(mine.filter(r => !(r.nth === 0 && r.to === last)).sort(byStart), stay.length);
    } else {
      count = greedy(mine.sort(byStart), 0);
    }
    lanes.set(band.id, count);
  }

  const used = bands.filter(b => lanes.has(b.id));
  const top = new Map();
  let y = HEAD_H;
  for (const b of used) {
    top.set(b.id, y);
    y += lanes.get(b.id) * pitch + BAND_GAP;
  }
  const H = y - BAND_GAP + 10;

  const W = Math.max(MIN_W, Math.floor(width));
  const stepW = (W - X0 - NODE_W - LABEL_W - 14) / last;
  const X = years.map((_, s) => X0 + s * stepW);

  // y of each label at each step.
  const Y = rows.map(() => years.map(() => null));
  for (const run of runs) {
    const yy = top.get(run.band) + laneOf.get(run) * pitch;
    for (let s = run.from; s <= run.to; s++) Y[run.i][s] = yy;
  }
  return { W, H, X, Y, stepW, used, top, lanes };
}

// ---------- drawing ----------

function chart(rows, model, width, pitch) {
  const { years, bands } = model;
  const L = layout(rows, years, bands, width, pitch);
  const h = pitch - 2;
  const idx = id => bands.findIndex(b => b.id === id);
  const color = id => bands[idx(id)].color;
  const f = n => Number(n.toFixed(1));

  const grads = new Map();
  const shapes = rows.map((row, i) => {
    const parts = [];
    row.cells.forEach((c, s) => {
      if (!c) return;
      const y = L.Y[i][s];
      const next = row.cells[s + 1];
      if (next) {
        const y2 = L.Y[i][s + 1];
        const x1 = f(L.X[s] + NODE_W);
        const x2 = f(L.X[s + 1]);
        const mx = f((x1 + x2) / 2);
        if (c.band === next.band) {
          const fill = c.band === OPEN || (c.state === 'yes' && next.state === 'yes') ? color(c.band) : `url(#al-p-${idx(c.band)})`;
          parts.push(html`<path class="al__link" d="M${x1} ${y}H${x2}V${y + h}H${x1}Z" fill="${fill}" data-s="${s}" />`);
        } else {
          // A change of row is a stroked curve, so the ribbon keeps its thickness on the way down or up.
          const key = `${idx(c.band)}-${idx(next.band)}`;
          grads.set(key, [color(c.band), color(next.band)]);
          const a = y + h / 2;
          const b = y2 + h / 2;
          parts.push(
            html`<path class="al__link al__link--move" d="M${x1} ${a}C${mx} ${a} ${mx} ${b} ${x2} ${b}" stroke="url(#al-g-${key})" stroke-width="${h}" data-s="${s}" />`,
          );
        }
      }
      const nodeFill = c.state === 'maybe' ? `url(#al-p-${idx(c.band)})` : color(c.band);
      parts.push(html`<rect class="al__node" x="${f(L.X[s])}" y="${y}" width="${NODE_W}" height="${h}" fill="${nodeFill}" data-s="${s}" />`);
    });
    const bandsHit = [...new Set(row.cells.filter(Boolean).map(c => c.band))].join(' ');
    return html`<a class="al__rib" href="${hrefOf(row.ref)}" data-i="${i}" data-bands="${bandsHit}" tabindex="-1" aria-label="${row.label.name}">${parts}</a>`;
  });

  const counts = years.map((_, s) => rows.filter(r => r.cells[s]).length);
  const right = f(L.X[years.length - 1] + NODE_W);
  const summary = `Ownership chart for ${rows.length} labels from ${years[0]} to ${years[years.length - 1]}. The table below holds the same information.`;

  return html`<div class="al__scroll" tabindex="0" role="group" aria-label="Ownership chart. Scroll sideways if it is wider than the screen.">
    <div class="al__canvas" style="width:${L.W}px;height:${L.H}px">
      <svg class="al__svg" width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}" role="img" aria-label="${summary}">
        <defs>
          ${bands.map(
            (b, k) =>
              html`<pattern id="al-p-${k}" width="5" height="8" patternUnits="userSpaceOnUse"><rect width="3" height="8" fill="${b.color}" /></pattern>`,
          )}
          ${[...grads].map(
            ([key, [a, b]]) =>
              html`<linearGradient id="al-g-${key}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${a}" /><stop offset="1" stop-color="${b}" /></linearGradient>`,
          )}
        </defs>
        ${L.used.map(
          b => html`<rect class="al__row" x="0" y="${L.top.get(b.id) - 5}" width="${right + 6}" height="${L.lanes.get(b.id) * pitch + 8}" rx="6" />`,
        )}
        ${years.map(
          (yr, s) =>
            html`<text class="al__year" x="${f(L.X[s] + NODE_W / 2)}" y="16">${yr}</text>
              <text class="al__count" x="${f(L.X[s] + NODE_W / 2)}" y="32">${counts[s]}</text>`,
        )}
        ${shapes}
      </svg>
      ${L.used.map(b => {
        const style = `left:${right + 14}px;top:${L.top.get(b.id) - 5}px;width:${LABEL_W - 8}px;min-height:${L.lanes.get(b.id) * pitch + 8}px`;
        const inner = html`<i class="al__swatch" style="background:${b.color}"></i><span>${b.name}</span>`;
        return b.href
          ? html`<a class="al__band" href="${b.href}" data-band="${b.id}" style="${style}">${inner}</a>`
          : html`<span class="al__band" data-band="${b.id}" style="${style}">${inner}</span>`;
      })}
      <div class="al__tip" role="status" hidden></div>
    </div>
  </div>
  <ul class="al__key" role="list" aria-label="Rows from top to bottom">
    ${L.used.map(b => html`<li><i class="al__swatch" style="background:${b.color}"></i>${b.name}</li>`)}
  </ul>`;
}

// What the tooltip says for one label at one column.
function tipFor(row, s, years) {
  const shown = row.owners.slice(0, 6);
  return html`<strong>${row.label.name}</strong>
    <p>${describeCell(row.cells[s], years[s])}</p>
    ${shown.length
      ? html`<p class="al__tip-head">Owners named in the sources</p>
          <ul role="list">
            ${shown.map(o => html`<li>${nameOf(o.from)} <span>${spanShort(o)}</span></li>`)}
            ${row.owners.length > shown.length ? html`<li><span>and ${row.owners.length - shown.length} more on the label page</span></li>` : ''}
          </ul>`
      : ''}`;
}

// ---------- public ----------

// Draws the chart and wires up hover. Returns the rows drawn, in the order used by data-i.
// state.show is 'some' (labels that changed hands), 'av' (labels using Anderson Valley fruit), or 'all'. state.pick is 'label:<id>', a row id, or null.
export function renderOwnership(container, state) {
  const model = ownershipModel();
  const rows = state.show === 'all' ? model.rows : model.rows.filter(r => (state.show === 'av' ? r.focus : r.changed));
  const width = (container.clientWidth || MIN_W + PAD) - PAD;
  container.innerHTML = chart(rows, model, width, rows.length > 70 ? 7 : 9).toString();

  const ribs = [...container.querySelectorAll('.al__rib')];
  const tip = container.querySelector('.al__tip');
  const canvas = container.querySelector('.al__canvas');
  let hover = null;

  const matches = (sel, el) => {
    if (!sel) return false;
    if (sel.startsWith('label:')) return rows[Number(el.dataset.i)].ref === sel;
    return el.dataset.bands.split(' ').includes(sel);
  };
  const paint = () => {
    const sel = hover || state.pick;
    container.classList.toggle('has-on', Boolean(sel) && ribs.some(el => matches(sel, el)));
    for (const el of ribs) el.classList.toggle('is-on', matches(sel, el));
    container.querySelectorAll('.al__band').forEach(el => el.classList.toggle('is-on', Boolean(sel) && el.dataset.band === sel));
  };
  const setHover = sel => {
    if (sel === hover) return;
    hover = sel;
    paint();
  };

  let tipKey = '';
  canvas.addEventListener('pointermove', ev => {
    const rib = ev.target.closest('.al__rib');
    const band = ev.target.closest('.al__band');
    if (!rib) {
      tip.hidden = true;
      tipKey = '';
      setHover(band ? band.dataset.band : null);
      return;
    }
    const row = rows[Number(rib.dataset.i)];
    const box = canvas.getBoundingClientRect();
    const px = ev.clientX - box.left;
    const py = ev.clientY - box.top;
    // The column nearest the pointer decides which year the tooltip describes.
    const x0 = X0 + NODE_W / 2;
    const stepW = (canvas.offsetWidth - X0 - NODE_W - LABEL_W - 14) / (model.years.length - 1);
    let s = Math.max(0, Math.min(model.years.length - 1, Math.round((px - x0) / stepW)));
    if (!row.cells[s]) s = row.cells.findIndex(Boolean);
    const key = `${rib.dataset.i}:${s}`;
    if (key !== tipKey) {
      tipKey = key;
      tip.innerHTML = tipFor(row, s, model.years).toString();
    }
    tip.hidden = false;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    const left = px + 16 + tw > canvas.offsetWidth ? px - tw - 16 : px + 16;
    const topPx = Math.max(0, Math.min(canvas.offsetHeight - th, py + 14));
    tip.style.left = `${Math.max(0, left)}px`;
    tip.style.top = `${topPx}px`;
    setHover(row.ref);
  });
  canvas.addEventListener('pointerleave', () => {
    tip.hidden = true;
    tipKey = '';
    setHover(null);
  });

  paint();
  return {
    rows,
    model,
    // Lets the table below the chart light up a ribbon.
    hover: setHover,
    repaint: paint,
  };
}

export const ownershipLegend = raw(`
  <p class="legend">
    <span><i class="legend__rib"></i>owner confirmed for the year</span>
    <span><i class="legend__rib is-maybe"></i>owner named, year not confirmed</span>
    <span>Each ribbon is one label. Its width does not show volume or value. The number under each year is the count of labels drawn.</span>
  </p>`);
