// lineage.js: draws the lineage of one vineyard.
// Columns read left to right: vineyard, owners and growers, winemakers, labels, label owners.
// Boxes are HTML so they stay readable and clickable. Connectors are SVG with right-angle turns.
// A dashed box or line means the sources do not give years for that link.

import { entity, nameOf, hrefOf, lineage } from './store.js';
import { html, raw, spanShort, capitalize } from './util.js';

const NODE_H = 48;
const ROW = 58;
const HEAD = 26;
const BAND_GAP = 14;
const GAP = 44;
const MIN_WIDTH = 940;
const MAX_MAKERS = 5;
const PAD = 32;
const FRACTIONS = [0.17, 0.215, 0.2, 0.215, 0.2];

const COLUMN_TITLES = ['Vineyard', 'Owners and growers', 'Winemakers', 'Labels', 'Label owners'];

export function typeClass(ref) {
  const e = entity(ref);
  return e ? `node--${e.type}` : '';
}

// Short description of what the label made from the vineyard.
export function wineSummary(band) {
  const kinds = [...new Set(band.wines.map(w => w.variety).filter(Boolean))];
  let what;
  if (kinds.length === 1 && kinds[0].length <= 22) what = kinds[0];
  else if (band.wines.length > 1) what = `${band.wines.length} wines`;
  else what = 'Wine';
  return `${what}, ${spanShort(band.span)}`;
}

export function makerSub(m) {
  if (m.rel) {
    const role = m.rel.role === 'consulting winemaker' ? 'consulting, ' : '';
    return `${role}${spanShort(m.rel)}`;
  }
  return 'named on the wine';
}

// ---------- chart ----------

function layout(model, vineyard, width) {
  const W = Math.max(MIN_WIDTH, Math.floor(width));
  const usable = W - 12 - GAP * 4;
  const colW = FRACTIONS.map(f => Math.floor(usable * f));
  const colX = [];
  let x = 0;
  colW.forEach((w, i) => {
    colX.push(x);
    x += w + (i < 4 ? GAP : 0);
  });

  const nodes = [];
  const heads = [];
  const lines = [];
  const bandsBg = [];
  const mid = y => y + NODE_H / 2;

  const node = (col, y, o) => {
    const n = { col, x: colX[col], y, w: colW[col], ...o };
    nodes.push(n);
    return n;
  };
  const hline = (x1, x2, y, dashed) => lines.push({ d: `M${x1} ${y}H${x2}`, dashed });
  const vline = (xx, y1, y2) => {
    if (y2 > y1) lines.push({ d: `M${xx} ${y1}V${y2}`, dashed: false });
  };

  // Column 0: the vineyard.
  const vNode = node(0, HEAD, {
    cls: 'node--vineyard node--anchor',
    name: vineyard.name,
    sub: vineyard.ava_text || '',
    href: null,
  });

  // Column 1: owners, then growers and managers.
  let y = 0;
  const col1 = [];
  const addGroup = (title, items, subOf) => {
    if (!items.length) return;
    heads.push({ x: colX[1], y, text: title });
    y += HEAD;
    for (const it of items) {
      col1.push(
        node(1, y, {
          cls: typeClass(it.ref),
          name: nameOf(it.ref),
          sub: subOf(it),
          href: hrefOf(it.ref),
          dashed: it.certainty !== 'yes',
          title: it.rel.note || '',
        }),
      );
      y += ROW;
    }
    y += 6;
  };
  addGroup('Owners', model.owners, it => spanShort(it.rel));
  addGroup('Growers and managers', model.farmers, it => `${it.rel.role || 'grower'}, ${spanShort(it.rel)}`);
  if (!col1.length) {
    col1.push(node(1, HEAD, { cls: 'node--empty', name: 'Not documented', sub: 'owner and grower', href: null, dashed: true }));
    y = HEAD + ROW;
  }
  const col1Bottom = y;

  // Columns 2 to 4: one band per label.
  let by = HEAD;
  const entries = [];
  for (const band of model.bands) {
    const label = entity(band.labelRef);
    const more = band.winemakers.length > MAX_MAKERS ? band.winemakers.length - (MAX_MAKERS - 1) : 0;
    const makers = more ? band.winemakers.slice(0, MAX_MAKERS - 1) : band.winemakers;
    const rows = Math.max(1, makers.length + (more ? 1 : 0), band.owners.length);
    const top = by;
    bandsBg.push({ x: colX[2] - 10, y: top - 8, w: colX[4] + colW[4] - colX[2] + 20, h: rows * ROW - (ROW - NODE_H) + 16 });

    const labelNode = node(3, top, {
      cls: 'node--label',
      name: nameOf(band.labelRef),
      sub: wineSummary(band),
      href: hrefOf(band.labelRef),
      dashed: band.certainty !== 'yes',
      title: band.wines.map(w => w.note).filter(Boolean).join(' '),
    });

    const makerNodes = [];
    if (makers.length) {
      makers.forEach((m, i) => {
        makerNodes.push(
          node(2, top + i * ROW, {
            cls: 'node--winemaker',
            name: nameOf(m.ref),
            sub: makerSub(m),
            href: hrefOf(m.ref),
            dashed: m.certainty !== 'yes',
            title: (m.rel && m.rel.note) || '',
          }),
        );
      });
      if (more) {
        makerNodes.push(
          node(2, top + makers.length * ROW, {
            cls: 'node--empty',
            name: `${more} more winemakers`,
            sub: 'see the label page',
            href: hrefOf(band.labelRef),
            dashed: true,
          }),
        );
      }
    } else {
      const researched = label && label.obj.researched;
      makerNodes.push(
        node(2, top, {
          cls: 'node--empty',
          name: researched ? 'Not documented' : 'Not yet researched',
          sub: researched ? 'winemaker for these years' : 'label winemakers',
          href: null,
          dashed: true,
        }),
      );
    }

    // Winemakers into the label.
    const laneC = colX[3] - GAP / 2;
    makerNodes.forEach(n => hline(n.x + n.w, laneC, mid(n.y), n.dashed));
    vline(laneC, mid(makerNodes[0].y), mid(makerNodes[makerNodes.length - 1].y));
    hline(laneC, labelNode.x, mid(labelNode.y), labelNode.dashed);

    // Label out to its owners.
    if (band.owners.length) {
      const laneD = colX[4] - GAP / 2;
      const ownerNodes = band.owners.map((o, i) =>
        node(4, top + i * ROW, {
          cls: typeClass(o.ref),
          name: nameOf(o.ref),
          sub: spanShort(o.rel),
          href: hrefOf(o.ref),
          dashed: o.certainty !== 'yes',
          title: o.rel.note || '',
        }),
      );
      hline(labelNode.x + labelNode.w, laneD, mid(labelNode.y), false);
      vline(laneD, mid(ownerNodes[0].y), mid(ownerNodes[ownerNodes.length - 1].y));
      ownerNodes.forEach(n => hline(laneD, n.x, mid(n.y), n.dashed));
    }

    entries.push({ y: mid(top), dashed: makerNodes[0].dashed });
    by += rows * ROW + BAND_GAP;
  }

  // Vineyard into column 1.
  const laneA = colX[1] - GAP / 2;
  hline(vNode.x + vNode.w, laneA, mid(vNode.y), false);
  const ys1 = col1.map(n => mid(n.y));
  vline(laneA, Math.min(mid(vNode.y), ...ys1), Math.max(mid(vNode.y), ...ys1));
  col1.forEach(n => hline(laneA, n.x, mid(n.y), n.dashed));

  // Column 1 into each label band.
  if (entries.length) {
    const laneB = colX[2] - GAP / 2;
    col1.forEach(n => hline(n.x + n.w, laneB, mid(n.y), n.dashed));
    const all = [...ys1, ...entries.map(e => e.y)];
    vline(laneB, Math.min(...all), Math.max(...all));
    entries.forEach(e => hline(laneB, colX[2], e.y, e.dashed));
  }

  const H = Math.max(col1Bottom, by - BAND_GAP, HEAD + ROW) + 8;
  return { W, H, colX, colW, nodes, heads, lines, bandsBg };
}

function chart(model, vineyard, width) {
  const L = layout(model, vineyard, width);
  const box = n => {
    const inner = html`<span class="node__name">${n.name}</span><span class="node__sub">${n.sub}</span>`;
    const style = `left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${NODE_H}px`;
    const cls = `node ${n.cls || ''} ${n.dashed ? 'is-maybe' : ''}`;
    const tip = [n.name, n.sub, n.title].filter(Boolean).join('. ');
    return n.href
      ? html`<a class="${cls}" style="${style}" href="${n.href}" title="${tip}">${inner}</a>`
      : html`<div class="${cls}" style="${style}" title="${tip}">${inner}</div>`;
  };
  return html`<div class="lineage__scroll" tabindex="0" role="group" aria-label="Lineage chart. Scroll sideways if it is wider than the screen.">
    <div class="lineage__canvas" style="width:${L.W}px">
      <div class="lineage__cols" aria-hidden="true">
        ${COLUMN_TITLES.map((t, i) => html`<span style="left:${L.colX[i]}px;width:${L.colW[i]}px">${t}</span>`)}
      </div>
      <div class="lineage__stage" style="height:${L.H}px">
        <svg class="lineage__svg" width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}" aria-hidden="true">
          ${L.bandsBg.map(b => html`<rect class="lineage__band" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" />`)}
          ${L.lines.filter(l => !l.dashed).map(l => html`<path class="lineage__line" d="${l.d}" />`)}
          ${L.lines.filter(l => l.dashed).map(l => html`<path class="lineage__line is-maybe" d="${l.d}" />`)}
        </svg>
        ${L.heads.map(h => html`<span class="lineage__head" style="left:${h.x}px;top:${h.y}px">${h.text}</span>`)}
        ${L.nodes.map(box)}
      </div>
    </div>
  </div>`;
}

// ---------- stacked list for narrow screens ----------

function chip(ref, sub, maybe) {
  return html`<li class="${maybe ? 'is-maybe' : ''}"><a href="${hrefOf(ref)}">${nameOf(ref)}</a> <span class="muted">${sub}</span></li>`;
}

export function list(model) {
  const group = (title, items, subOf) =>
    items.length
      ? html`<div class="stack__group">
          <h3>${title}</h3>
          <ul role="list">
            ${items.map(it => chip(it.ref, subOf(it), it.certainty !== 'yes'))}
          </ul>
        </div>`
      : '';
  return html`<div class="stack">
    ${group('Owners', model.owners, it => spanShort(it.rel))}
    ${group('Growers and managers', model.farmers, it => `${it.rel.role || 'grower'}, ${spanShort(it.rel)}`)}
    ${!model.owners.length && !model.farmers.length ? html`<p class="muted">No owner or grower is documented for this selection.</p>` : ''}
    <div class="stack__group">
      <h3>Labels, winemakers, and label owners</h3>
      ${model.bands.length
        ? model.bands.map(band => {
            const label = entity(band.labelRef);
            return html`<article class="stack__card ${band.certainty !== 'yes' ? 'is-maybe' : ''}">
              <h4><a href="${hrefOf(band.labelRef)}">${nameOf(band.labelRef)}</a></h4>
              <p class="muted">${wineSummary(band)}</p>
              <dl>
                <dt>Winemakers</dt>
                <dd>
                  ${band.winemakers.length
                    ? html`<ul role="list">
                        ${band.winemakers.map(m => chip(m.ref, makerSub(m), m.certainty !== 'yes'))}
                      </ul>`
                    : html`<span class="muted">${label && label.obj.researched ? 'Not documented for these years' : 'Label not yet researched'}</span>`}
                </dd>
                <dt>Label owners</dt>
                <dd>
                  ${band.owners.length
                    ? html`<ul role="list">
                        ${band.owners.map(o => chip(o.ref, spanShort(o.rel), o.certainty !== 'yes'))}
                      </ul>`
                    : html`<span class="muted">Not documented</span>`}
                </dd>
              </dl>
            </article>`;
          })
        : html`<p class="muted">No label is documented for this selection.</p>`}
    </div>
  </div>`;
}

// ---------- public ----------

export function renderLineage(container, vineyard, { year, includeUndated }) {
  const model = lineage(vineyard.id, year, includeUndated);
  const width = (container.clientWidth || MIN_WIDTH + PAD) - PAD;
  const empty = !model.owners.length && !model.farmers.length && !model.bands.length;
  const when = year == null ? 'in the sources read so far' : `for ${year}`;
  container.innerHTML = html`
    ${empty
      ? html`<div class="empty">
          <p><strong>Nothing is documented ${when}.</strong></p>
          <p class="muted">${year == null ? 'Turn on links without documented years to see what the sources mention.' : 'Try another year, or show all years.'}</p>
        </div>`
      : html`<div class="lineage__wide">${chart(model, vineyard, width)}</div>
          <div class="lineage__narrow">${list(model)}</div>`}
  `.toString();
  return model;
}

export const lineageLegend = raw(`
  <p class="legend">
    <span><i class="legend__box"></i>years documented</span>
    <span><i class="legend__box is-maybe"></i>years not documented, or overlap not confirmed</span>
    <span>Lines follow the grapes from the vineyard to the people who grew them, the winemakers, the labels, and the label owners. They do not show contracts between specific people.</span>
  </p>`);

export { capitalize };
