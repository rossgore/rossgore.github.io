// timeline.js: a Gantt-style chart built from plain HTML and CSS.
// Solid bars are documented spans. Hatched bars mark a start or end the sources do not give.
// Dots mark single vintages that a source names.

import { db } from './store.js';
import { html, spanShort } from './util.js';

function pct(year) {
  const S = db.meta.start_year;
  const E = db.meta.end_year + 1;
  return ((year - S) / (E - S)) * 100;
}

// Splits a relationship into documented and undocumented stretches inside the chart range.
export function segments(r) {
  const S = db.meta.start_year;
  const L = db.meta.end_year;
  const { start, end, ongoing } = r;
  const out = [];
  const seg = (a, b, unknown) => {
    const lo = Math.max(a, S);
    const hi = Math.min(b, L);
    if (hi >= lo) out.push({ lo, hi, unknown, clipped: a < S });
  };
  if (start != null && end != null) {
    seg(start, end, false);
  } else if (start != null && ongoing === true) {
    seg(start, L, false);
  } else if (start != null) {
    seg(start, start, false);
    if (ongoing !== false) seg(start + 1, L, true);
  } else if (end != null) {
    seg(S, end - 1, true);
    seg(end, end, false);
  } else if (ongoing === true) {
    seg(S, L - 1, true);
    seg(L, L, false);
  }
  return out;
}

export function place(lo, hi) {
  return `left:${pct(lo).toFixed(2)}%;width:${(pct(hi + 1) - pct(lo)).toFixed(2)}%`;
}

function bars(r) {
  const S = db.meta.start_year;
  const L = db.meta.end_year;
  const out = segments(r).map(
    s => html`<span class="tl__bar ${s.unknown ? 'is-unknown' : ''} ${s.clipped && !s.unknown ? 'is-clipped' : ''}" style="${place(s.lo, s.hi)}"></span>`,
  );
  for (const v of r.cited_vintages || []) {
    if (v < S || v > L) continue;
    out.push(html`<span class="tl__dot" style="left:${pct(v + 0.5).toFixed(2)}%" title="${v} vintage"></span>`);
  }
  return out;
}

// groups: [{ title, rows: [{ name, href, sub, rel }] }]
export function timeline(groups, { year = null } = {}) {
  const S = db.meta.start_year;
  const L = db.meta.end_year;
  const ticks = [];
  for (let y = Math.ceil(S / 10) * 10; y <= L; y += 10) ticks.push(y);
  const shown = groups.filter(g => g.rows.length);
  if (!shown.length) return html`<p class="muted">No dated relationships are recorded yet.</p>`;

  const marker = year != null ? `--marker:${pct(year + 0.5).toFixed(2)}%` : '';
  return html`<div class="tl ${year != null ? 'has-marker' : ''}" style="${marker}">
    <div class="tl__row tl__row--axis" aria-hidden="true">
      <div class="tl__label"></div>
      <div class="tl__track tl__track--axis">
        ${ticks.map(y => html`<span class="tl__tick" style="left:${pct(y).toFixed(2)}%">${y}</span>`)}
      </div>
    </div>
    ${shown.map(
      g => html`<div class="tl__group">
        <h3 class="tl__title">${g.title}</h3>
        ${g.rows.map(row => {
          const b = bars(row.rel);
          const text = spanShort(row.rel);
          return html`<div class="tl__row">
            <div class="tl__label">
              ${row.href ? html`<a href="${row.href}">${row.name}</a>` : html`<span>${row.name}</span>`}
              <span class="tl__sub">${row.sub ? `${row.sub}, ` : ''}${text}</span>
            </div>
            <div class="tl__track" role="img" aria-label="${row.name}: ${text}">
              ${b.length ? b : html`<span class="tl__none">years not documented</span>`}
            </div>
          </div>`;
        })}
      </div>`,
    )}
    <p class="tl__legend">
      <span><i class="tl__key"></i>documented years</span>
      <span><i class="tl__key is-unknown"></i>start or end not documented</span>
      <span><i class="tl__key tl__key--dot"></i>single documented vintage</span>
      <span>The chart covers ${S} to ${L}. Earlier start years appear in the text.</span>
    </p>
  </div>`;
}
