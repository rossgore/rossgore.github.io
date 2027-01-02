// util.js: small helpers for building HTML safely and for citing sources.

import { db } from './store.js';

class Safe {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}

export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function raw(s) {
  return new Safe(String(s));
}

function part(v) {
  if (v == null || v === false) return '';
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(part).join('');
  return esc(v);
}

// Tagged template. Plain strings are escaped. Values made by html`` pass through.
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => {
    out += part(v) + strings[i + 1];
  });
  return new Safe(out);
}

export function join(list, sep = ', ') {
  const out = [];
  list.forEach((item, i) => {
    if (i) out.push(sep);
    out.push(item);
  });
  return out;
}

export function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many || `${one}s`}`;
}

export function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

// Compact span for chart nodes and timeline labels.
export function spanShort(r) {
  const { start, end, ongoing } = r;
  if (start != null && end != null) return start === end ? String(start) : `${start}\u2013${end}`;
  if (start != null && ongoing === true) return `${start}\u2013now`;
  if (start != null) return `from ${start}`;
  if (end != null) return `until ${end}`;
  if (ongoing === true) return 'current';
  if (r.cited_vintages && r.cited_vintages.length) {
    const v = r.cited_vintages;
    return v.length <= 3 ? `vintage ${v.join(', ')}` : `vintages ${v[0]}\u2013${v[v.length - 1]}`;
  }
  return 'years not documented';
}

// Collects the sources used on a page and numbers them in order of first use.
export function makeCiter() {
  const order = [];
  const index = new Map();
  const number = id => {
    if (!index.has(id)) {
      index.set(id, order.length + 1);
      order.push(id);
    }
    return index.get(id);
  };
  return {
    cite(ids) {
      const known = (ids || []).filter(id => db.sourceById.has(id));
      if (!known.length) return '';
      const links = known.map(id => {
        const s = db.sourceById.get(id);
        const n = number(id);
        return html`<a href="${s.url}" target="_blank" rel="noopener noreferrer" title="${s.title} (${s.domain})" aria-label="Source ${n}: ${s.title}">${n}</a>`;
      });
      return html`<span class="cites">${links}</span>`;
    },
    touch(ids) {
      (ids || []).forEach(id => db.sourceById.has(id) && number(id));
    },
    list() {
      if (!order.length) return html`<p class="muted">No sources are recorded for this page.</p>`;
      return html`<ol class="sources">
        ${order.map(id => {
          const s = db.sourceById.get(id);
          return html`<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.title || s.url}</a> <span class="muted">${s.domain}</span></li>`;
        })}
      </ol>`;
    },
    count() {
      return order.length;
    },
  };
}

export function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}
