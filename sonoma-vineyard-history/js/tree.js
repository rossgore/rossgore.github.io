// tree.js: draws one vineyard as a tree that grows through time.
// The trunk is the vineyard. It rises from the first year of the archive at the ground line to the last year at the top.
// Branches are labels, attached at the first year the sources document the label using the fruit.
// Roots are the owners on one side and the growers and managers on the other. Older roots sit deeper.
// Boxes are HTML so they stay readable and clickable. Connectors are SVG with right-angle turns.

import { db, entity, nameOf, hrefOf, lineage, statusAt } from './store.js';
import { html, raw, spanShort } from './util.js';
import { typeClass, wineSummary, list } from './lineage.js';

const PX_PER_YEAR = 12;
const BOX_H = 64;
const ROOT_H = 48;
const VINE_H = 48;
const VGAP = 10;
const ROW = 58;
const AXIS_W = 56;
const CHANNEL = 112;
const TRUNK = 8;
const MIN_WIDTH = 900;
const MAX_BOX_W = 300;
const PAD = 32;

// First year the sources tie the label to the vineyard. Null when they give none.
function firstYear(band) {
  const years = [];
  if (band.span.start != null) years.push(band.span.start);
  if (band.span.cited_vintages.length) years.push(band.span.cited_vintages[0]);
  return years.length ? Math.min(...years) : null;
}

function madeBy(band) {
  const names = band.winemakers.map(m => nameOf(m.ref));
  if (!names.length) {
    const label = entity(band.labelRef);
    return label && label.obj.researched ? 'Winemaker not documented' : 'Winemakers not yet researched';
  }
  const shown = names.slice(0, 2);
  const more = names.length - shown.length;
  return `Made by ${shown.join(', ')}${more ? ` +${more} more` : ''}`;
}

// How a branch is drawn for the chosen year. Null hides it.
// 'solid' documented, 'dashed' not ruled out, 'past' ended before the chosen year.
// A label with no first year is still held back until the year the label was founded.
function branchLook(band, first, cur, year) {
  const label = entity(band.labelRef);
  const earliest = first != null ? first : label && label.obj.founded_year;
  if (year != null && earliest && earliest > year) return null;
  const now = cur.bands.find(b => b.labelRef === band.labelRef);
  if (now) return { look: now.certainty === 'yes' ? 'solid' : 'dashed', band: now };
  if (year == null) return null;
  return band.wines.every(w => statusAt(w, year) === 'no') ? { look: 'past', band } : null;
}

function rootLook(party, current, year) {
  const now = current.find(p => p.rel.id === party.rel.id);
  if (now) return now.certainty === 'yes' ? 'solid' : 'dashed';
  if (year == null) return null;
  const r = party.rel;
  if (statusAt(r, year) !== 'no') return null;
  if (r.start != null && year < r.start) return null;
  return 'past';
}

// ---------- layout ----------
// Positions come from the all-years model, so nothing moves when the year changes.
// The chosen year only decides what is drawn, and how.

function layout(all, cur, vineyard, width, year) {
  const S = db.meta.start_year;
  const L = db.meta.end_year;
  const W = Math.max(MIN_WIDTH, Math.floor(width));
  const cx = AXIS_W + Math.round((W - AXIS_W) / 2);
  const bw = Math.min(MAX_BOX_W, cx - AXIS_W - CHANNEL - 6);
  const xLeft = cx - CHANNEL - bw;
  const xRight = cx + CHANNEL;
  const yOf = yr => (L - Math.min(L, Math.max(S, yr))) * PX_PER_YEAR;
  const ground = yOf(S);

  const nodes = [];
  const lines = [];
  const heads = [];
  const byName = (a, b) => nameOf(a.band.labelRef).localeCompare(nameOf(b.band.labelRef));
  const items = all.bands.map(band => ({ band, first: firstYear(band) }));
  const dated = items.filter(i => i.first != null).sort((a, b) => a.first - b.first || byName(a, b));
  const founded = it => (entity(it.band.labelRef).obj.founded_year || 9999);
  const undated = items.filter(i => i.first == null).sort((a, b) => founded(a) - founded(b) || byName(a, b));

  const labelNode = (it, st, x, top) => {
    const wines = it.band.wines.map(w => w.note).filter(Boolean).join(' ');
    const makers = st.band.winemakers.map(m => nameOf(m.ref)).join(', ');
    return {
      x,
      y: top,
      w: bw,
      h: BOX_H,
      cls: 'node--label node--tall',
      name: nameOf(it.band.labelRef),
      sub: wineSummary(st.band),
      extra: st.look === 'past' ? `not documented for ${year}` : madeBy(st.band),
      href: hrefOf(it.band.labelRef),
      look: st.look,
      title: [makers ? `Winemakers: ${makers}` : '', wines].filter(Boolean).join('. '),
    };
  };

  // Branches alternate sides in order of first year. A box moves up when the one below is in the way.
  // Its connector then runs out from the trunk, up a riser, and into the box.
  let topMost = 0;
  ['right', 'left'].forEach((side, sideIndex) => {
    const dir = side === 'right' ? 1 : -1;
    const x = side === 'right' ? xRight : xLeft;
    const edge = side === 'right' ? xRight : xLeft + bw;
    const tx = cx + (dir * TRUNK) / 2;
    let limit = ground - BOX_H / 2 - 6;
    let risers = 0;
    dated
      .filter((_, i) => i % 2 === sideIndex)
      .forEach(it => {
        const ay = yOf(it.first);
        const cy = Math.min(ay, limit);
        limit = cy - BOX_H - VGAP;
        topMost = Math.min(topMost, cy - BOX_H / 2);
        // Higher branches take risers closer to the trunk, so connectors do not cross.
        const riser = cy < ay ? edge - dir * (14 + (risers++ % 9) * 10) : null;
        const st = branchLook(it.band, it.first, cur, year);
        if (!st) return;
        lines.push({ d: riser == null ? `M${tx} ${ay}H${edge}` : `M${tx} ${ay}H${riser}V${cy}H${edge}`, look: st.look });
        nodes.push(labelNode(it, st, x, cy - BOX_H / 2));
      });
  });

  // Labels with no first year sit in a crown above the last year, past a visible gap.
  let crownTop = null;
  let crownLine = null;
  if (undated.length) {
    crownLine = topMost - 26;
    let highest = null;
    undated.forEach((it, j) => {
      const right = j % 2 === 0;
      const cy = crownLine - 30 - BOX_H / 2 - Math.floor(j / 2) * (BOX_H + VGAP);
      crownTop = Math.min(crownTop == null ? cy : crownTop, cy - BOX_H / 2);
      const st = branchLook(it.band, null, cur, year);
      if (!st) return;
      highest = Math.min(highest == null ? cy : highest, cy);
      const tx = cx + ((right ? 1 : -1) * TRUNK) / 2;
      lines.push({ d: `M${tx} ${cy}H${right ? xRight : xLeft + bw}`, look: st.look });
      nodes.push(labelNode(it, st, right ? xRight : xLeft, cy - BOX_H / 2));
    });
    heads.push({ x: xLeft, y: crownLine - 22, text: 'First year not documented' });
    if (highest != null) lines.push({ d: `M${cx} 0V${highest}`, look: 'stem' });
  }

  // The vineyard sits just under the ground line. Roots hang below it.
  const vy = ground + 10;
  const vw = Math.min(300, 2 * CHANNEL + 2 * bw);
  nodes.push({
    x: cx - vw / 2,
    y: vy,
    w: vw,
    h: VINE_H,
    cls: 'node--vineyard node--anchor node--center',
    name: vineyard.name,
    sub: vineyard.planted_year ? `first planted ${vineyard.planted_year}` : vineyard.ava_text || '',
    href: null,
    look: 'solid',
  });
  const rootsTop = vy + VINE_H + 14;
  const rowTop = k => rootsTop + 24 + k * ROW;
  const roots = (parties, current, right, title, subOf, missing) => {
    const x = right ? xRight : xLeft;
    const edge = right ? xRight : xLeft + bw;
    heads.push({ x, y: rootsTop, text: title });
    if (!parties.length) {
      nodes.push({ x, y: rowTop(0), w: bw, h: ROOT_H, cls: 'node--empty', name: 'Not documented', sub: missing, href: null, look: 'dashed' });
      lines.push({ d: `M${cx} ${rowTop(0) + ROOT_H / 2}H${edge}`, look: 'dashed' });
      return 1;
    }
    parties.forEach((it, j) => {
      const look = rootLook(it, current, year);
      if (!look) return;
      // The model lists parties oldest first. The oldest takes the deepest row.
      const top = rowTop(parties.length - 1 - j);
      lines.push({ d: `M${cx} ${top + ROOT_H / 2}H${edge}`, look });
      nodes.push({
        x,
        y: top,
        w: bw,
        h: ROOT_H,
        cls: typeClass(it.ref),
        name: nameOf(it.ref),
        sub: subOf(it),
        href: hrefOf(it.ref),
        look,
        title: it.rel.note || '',
      });
    });
    return parties.length;
  };
  const rowsLeft = roots(all.owners, cur.owners, false, 'Owners', it => spanShort(it.rel), 'owner');
  const rowsRight = roots(all.farmers, cur.farmers, true, 'Growers and managers', it => `${it.rel.role || 'grower'}, ${spanShort(it.rel)}`, 'grower');
  const deepest = rowTop(Math.max(rowsLeft, rowsRight) - 1);

  const ticks = [];
  for (let yr = S; yr < L - 2; yr += 10) ticks.push(yr);
  ticks.push(L);

  const top = Math.min(topMost, crownTop == null ? 0 : crownTop, 0) - 30;
  const bottom = deepest + ROOT_H + 18;
  return {
    W,
    H: bottom - top,
    off: -top,
    cx,
    ground,
    vy,
    taproot: deepest + ROOT_H / 2,
    bottom,
    crownLine,
    yearY: year == null ? null : yOf(year),
    ticks: ticks.map(yr => ({ yr, y: yOf(yr), hide: year != null && Math.abs(yr - year) < 2 })),
    nodes,
    lines,
    heads,
  };
}

// ---------- drawing ----------

function chart(all, cur, vineyard, width, year) {
  const T = layout(all, cur, vineyard, width, year);
  const S = db.meta.start_year;
  const box = n => {
    const inner = html`<span class="node__name">${n.name}</span><span class="node__sub">${n.sub}</span>${n.extra
        ? html`<span class="node__sub">${n.extra}</span>`
        : ''}`;
    const style = `left:${n.x}px;top:${n.y + T.off}px;width:${n.w}px;height:${n.h}px`;
    const cls = `node ${n.cls || ''} ${n.look === 'dashed' ? 'is-maybe' : ''} ${n.look === 'past' ? 'is-past' : ''}`;
    const tip = [n.name, n.sub, n.extra, n.title].filter(Boolean).join('. ');
    return n.href
      ? html`<a class="${cls}" style="${style}" href="${n.href}" title="${tip}">${inner}</a>`
      : html`<div class="${cls}" style="${style}" title="${tip}">${inner}</div>`;
  };
  const lineClass = look => `tree__line ${look === 'dashed' ? 'is-maybe' : ''} ${look === 'past' ? 'is-past' : ''} ${look === 'stem' ? 'tree__stem' : ''}`;
  const grown = T.yearY == null ? 0 : T.yearY;
  const label = `Tree for ${vineyard.name}. Scroll sideways if it is wider than the screen.`;

  return html`<div class="lineage__scroll" tabindex="0" role="group" aria-label="${label}">
    <div class="lineage__canvas" style="width:${T.W}px">
      <div class="lineage__stage" style="height:${T.H}px">
        <svg class="lineage__svg" width="${T.W}" height="${T.H}" viewBox="0 0 ${T.W} ${T.H}" aria-hidden="true">
          <g transform="translate(0 ${T.off})">
            <rect class="tree__soil" x="${AXIS_W}" y="${T.ground}" width="${T.W - AXIS_W}" height="${T.bottom - T.ground}" />
            ${T.ticks.map(t => html`<path class="tree__grid" d="M${AXIS_W} ${t.y}H${T.W}" />`)}
            ${T.ticks.filter(t => !t.hide).map(t => html`<text class="tree__tick" x="${AXIS_W - 10}" y="${t.y + 4}">${t.yr}</text>`)}
            ${T.crownLine != null ? html`<path class="tree__gap" d="M${AXIS_W} ${T.crownLine}H${T.W}" />` : ''}
            <path class="tree__ground" d="M${AXIS_W} ${T.ground}H${T.W}" />
            ${T.lines.filter(l => l.look !== 'solid').map(l => html`<path class="${lineClass(l.look)}" d="${l.d}" />`)}
            ${T.lines.filter(l => l.look === 'solid').map(l => html`<path class="${lineClass(l.look)}" d="${l.d}" />`)}
            <path class="tree__taproot" d="M${T.cx} ${T.vy + VINE_H}V${T.taproot}" />
            ${grown > 0 ? html`<rect class="tree__trunk is-ahead" x="${T.cx - TRUNK / 2}" y="0" width="${TRUNK}" height="${grown}" />` : ''}
            <rect class="tree__trunk" x="${T.cx - TRUNK / 2}" y="${grown}" width="${TRUNK}" height="${T.vy - grown}" />
            ${T.yearY != null
              ? html`<path class="tree__now" d="M${AXIS_W} ${T.yearY}H${T.W}" />
                  <text class="tree__tick tree__tick--now" x="${AXIS_W - 10}" y="${T.yearY + 4}">${year}</text>`
              : ''}
          </g>
        </svg>
        ${T.heads.map(h => html`<span class="lineage__head tree__head" style="left:${h.x}px;top:${h.y + T.off}px">${h.text}</span>`)}
        ${T.nodes.map(box)}
      </div>
    </div>
  </div>`;
}

// ---------- public ----------

export function renderTree(container, vineyard, { year, includeUndated }) {
  const all = lineage(vineyard.id, null, true);
  const cur = lineage(vineyard.id, year, includeUndated);
  const width = (container.clientWidth || MIN_WIDTH + PAD) - PAD;
  const empty = !all.owners.length && !all.farmers.length && !all.bands.length;
  container.innerHTML = html`
    ${empty
      ? html`<div class="empty">
          <p><strong>Nothing is documented in the sources read so far.</strong></p>
        </div>`
      : html`<div class="lineage__wide">${chart(all, cur, vineyard, width, year)}</div>
          <div class="lineage__narrow">${list(cur)}</div>`}
  `.toString();
  return cur;
}

export const treeLegend = raw(`
  <p class="legend">
    <span><i class="legend__box"></i>years documented</span>
    <span><i class="legend__box is-maybe"></i>years not documented, or overlap not confirmed</span>
    <span><i class="legend__box is-past"></i>ended before the chosen year</span>
    <span>A branch joins the trunk at the first year the sources tie the label to the vineyard. Roots are ordered by time with the oldest deepest. Their depth is not a scale of years.</span>
  </p>`);
