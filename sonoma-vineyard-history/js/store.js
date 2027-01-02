// store.js: loads the JSON data files and answers questions about them.
// Nothing here touches the page. Views call these functions and render the results.

const FILES = ['meta', 'avas', 'vineyards', 'labels', 'people', 'companies', 'relationships', 'sources'];

export const db = {
  meta: { start_year: 1970, end_year: 2026 },
  avas: [],
  vineyards: [],
  labels: [],
  people: [],
  companies: [],
  relationships: [],
  sources: [],
  byRef: new Map(),
  sourceById: new Map(),
  relsFrom: new Map(),
  relsTo: new Map(),
  groupsOf: new Map(),
};

const ROUTE = { vineyard: 'vineyard', label: 'label', person: 'person', company: 'company' };

export async function load() {
  const parts = await Promise.all(
    FILES.map(async name => {
      const res = await fetch(`./data/${name}.json`);
      if (!res.ok) throw new Error(`Could not load data/${name}.json`);
      return res.json();
    }),
  );
  FILES.forEach((name, i) => {
    db[name] = parts[i];
  });

  const add = (type, list) => {
    for (const obj of list) db.byRef.set(`${type}:${obj.id}`, { type, id: obj.id, obj, ref: `${type}:${obj.id}` });
  };
  add('vineyard', db.vineyards);
  add('label', db.labels);
  add('person', db.people);
  add('company', db.companies);

  for (const s of db.sources) db.sourceById.set(s.id, s);

  const push = (map, key, value) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  };
  for (const r of db.relationships) {
    push(db.relsFrom, r.from, r);
    push(db.relsTo, r.to, r);
  }
  for (const p of db.people) {
    for (const m of p.members || []) push(db.groupsOf, `person:${m}`, `person:${p.id}`);
  }
  return db;
}

// ---- entities ----

export function entity(ref) {
  return db.byRef.get(ref) || null;
}

export function nameOf(ref) {
  const e = entity(ref);
  return e ? e.obj.name : ref.split(':')[1];
}

export function hrefOf(ref) {
  const [type, id] = ref.split(':');
  return `#/${ROUTE[type]}/${encodeURIComponent(id)}`;
}

export function kindLabel(ref) {
  const e = entity(ref);
  if (!e) return '';
  if (e.type === 'person') return e.obj.kind === 'person' ? 'Person' : e.obj.kind === 'family' ? 'Family' : 'Partnership';
  if (e.type === 'label') return 'Label';
  if (e.type === 'company') return 'Company';
  return 'Vineyard';
}

export function avaName(id) {
  const a = db.avas.find(x => x.id === id);
  return a ? a.name : id;
}

// ---- relationships ----

export function relsFrom(ref, type) {
  const list = db.relsFrom.get(ref) || [];
  return type ? list.filter(r => r.type === type) : list;
}

export function relsTo(ref, type) {
  const list = db.relsTo.get(ref) || [];
  return type ? list.filter(r => r.type === type) : list;
}

// A relationship is "dated" when the sources give at least one year for it.
export function isDated(r) {
  return r.start != null || r.end != null || (r.cited_vintages && r.cited_vintages.length > 0);
}

// Human-readable span. Unknown years are stated, never guessed.
export function spanText(r) {
  const { start, end, ongoing } = r;
  if (start != null && end != null) return start === end ? String(start) : `${start} to ${end}`;
  if (start != null && ongoing === true) return `${start} to present`;
  if (start != null) return `from ${start}`;
  if (end != null) return `until ${end}`;
  if (ongoing === true) return 'current, start year not documented';
  return 'years not documented';
}

export function vintagesText(r) {
  if (!r.cited_vintages || !r.cited_vintages.length) return '';
  return `vintages documented: ${r.cited_vintages.join(', ')}`;
}

// Was the relationship in force in a given year?
// 'yes'   the sources support it for that year
// 'maybe' the sources do not rule it out (a missing start or end year)
// 'no'    the sources place it outside that year
export function statusAt(r, year) {
  const last = db.meta.end_year;
  const { start, end, ongoing } = r;
  if (r.cited_vintages && r.cited_vintages.includes(year)) return 'yes';
  if (start != null && year < start) return 'no';
  if (end != null && year > end) return 'no';
  if (start != null && end != null) return 'yes';
  if (start != null && ongoing === true) return 'yes';
  if (ongoing === true && year >= last) return 'yes';
  if (ongoing === false && year >= last) return 'no';
  return 'maybe';
}

// Do two relationships overlap in time? Unknown bounds are treated as open.
export function overlaps(a, b) {
  const lo = r => (r.start != null ? r.start : -Infinity);
  const hi = r => (r.end != null ? r.end : Infinity);
  return lo(a) <= hi(b) && lo(b) <= hi(a);
}

// The years a relationship is known to cover. Both ends known gives a range. One end known gives that single year.
// A role held now counts as reaching the last year of the chart. Each documented vintage counts as one year.
function knownYears(r) {
  const end = r.end != null ? r.end : r.ongoing === true ? db.meta.end_year : null;
  const spans = [];
  if (r.start != null && end != null) spans.push([r.start, end]);
  else if (r.start != null) spans.push([r.start, r.start]);
  else if (end != null) spans.push([end, end]);
  for (const v of r.cited_vintages || []) spans.push([v, v]);
  return spans;
}

// Did two relationships cover the same years?
// 'yes'   both are documented for at least one shared year
// 'maybe' the sources do not rule it out, because a start or end year is missing
// 'no'    the documented years do not meet
export function overlapStatus(a, b) {
  if (!overlaps(a, b)) return 'no';
  const A = knownYears(a);
  const B = knownYears(b);
  return A.some(x => B.some(y => x[0] <= y[1] && y[0] <= x[1])) ? 'yes' : 'maybe';
}

export function sortByTime(list) {
  return [...list].sort((a, b) => {
    const as = a.start != null ? a.start : a.end != null ? a.end - 0.5 : 9999;
    const bs = b.start != null ? b.start : b.end != null ? b.end - 0.5 : 9999;
    if (as !== bs) return as - bs;
    return nameOf(a.from).localeCompare(nameOf(b.from));
  });
}

// ---- lineage model for one vineyard ----
// year = null shows everything the sources document.
// year = a number keeps only what was in force, or may have been, in that year.

export function lineage(vineyardId, year, includeUndated) {
  const vref = `vineyard:${vineyardId}`;
  const keep = r => {
    if (year == null) return includeUndated || isDated(r) || r.ongoing === true;
    const st = statusAt(r, year);
    if (st === 'yes') return true;
    if (st === 'maybe') return includeUndated;
    return false;
  };
  const certainty = r => (year == null ? (isDated(r) || r.ongoing === true ? 'yes' : 'maybe') : statusAt(r, year));

  const party = r => ({ ref: r.from, rel: r, certainty: certainty(r) });
  const owners = sortByTime(relsTo(vref, 'owns_vineyard').filter(keep)).map(party);
  const farmers = sortByTime(relsTo(vref, 'farms_vineyard').filter(keep)).map(party);

  // One band per label. A label may make several wines from the vineyard.
  const byLabel = new Map();
  for (const r of relsTo(vref, 'sources_from')) {
    if (!keep(r)) continue;
    if (!byLabel.has(r.from)) byLabel.set(r.from, []);
    byLabel.get(r.from).push(r);
  }

  const bands = [];
  for (const [labelRef, wines] of byLabel) {
    const starts = wines.map(w => w.start).filter(v => v != null);
    const ends = wines.map(w => w.end).filter(v => v != null);
    const vint = wines.flatMap(w => w.cited_vintages || []);
    const anyOngoing = wines.some(w => w.ongoing === true);
    const span = {
      start: starts.length ? Math.min(...starts) : null,
      end: anyOngoing ? null : ends.length ? Math.max(...ends) : null,
      ongoing: anyOngoing ? true : wines.every(w => w.ongoing === false) ? false : null,
      cited_vintages: [...new Set(vint)].sort((a, b) => a - b),
    };
    const spanKnown = span.start != null || span.end != null;
    const spanDated = spanKnown || span.cited_vintages.length > 0;
    const labelCertainty = wines.some(w => certainty(w) === 'yes') ? 'yes' : 'maybe';

    // Winemakers named on the wine itself come first.
    const makers = new Map();
    for (const w of wines) {
      for (const p of w.winemakers || []) {
        if (!makers.has(p)) makers.set(p, { ref: p, rel: null, named: true, certainty: certainty(w), wineRel: w });
      }
    }
    // Then the label's winemakers whose tenure matches the year or the sourcing span.
    const tenures = relsTo(labelRef, 'winemaker_at');
    const anyNamed = makers.size > 0;
    for (const t of sortByTime(tenures)) {
      let include;
      let cert;
      if (year != null) {
        const st = statusAt(t, year);
        include = st === 'yes' || (st === 'maybe' && includeUndated);
        cert = st;
      } else if (spanDated) {
        // A match counts as documented only when the tenure and the wine share a documented year.
        const st = overlapStatus(t, span);
        include = (spanKnown || !anyNamed) && (st === 'yes' || (st === 'maybe' && includeUndated));
        cert = st;
      } else {
        include = !anyNamed && (isDated(t) || t.ongoing === true || includeUndated);
        cert = 'maybe';
      }
      const existing = makers.get(t.from);
      if (existing) {
        // A winemaker named on the wine also gets the years of the post at the label.
        existing.rel = existing.rel || t;
        if (include && cert === 'yes') existing.certainty = 'yes';
        continue;
      }
      if (!include) continue;
      {
        makers.set(t.from, { ref: t.from, rel: t, named: false, certainty: cert });
      }
    }

    const labelOwners = sortByTime(relsTo(labelRef, 'owns_label'))
      .filter(o => {
        if (year != null) {
          const st = statusAt(o, year);
          return st === 'yes' || (st === 'maybe' && includeUndated);
        }
        if (spanKnown) return overlaps(o, span) && (isDated(o) || o.ongoing === true || includeUndated);
        return isDated(o) || o.ongoing === true || includeUndated;
      })
      .map(o => ({
        ref: o.from,
        rel: o,
        certainty: year != null ? statusAt(o, year) : isDated(o) || o.ongoing === true ? 'yes' : 'maybe',
      }));

    bands.push({
      labelRef,
      wines: sortByTime(wines),
      span,
      certainty: labelCertainty,
      winemakers: [...makers.values()],
      owners: labelOwners,
    });
  }

  bands.sort((a, b) => {
    const as = a.span.start != null ? a.span.start : a.span.cited_vintages[0] != null ? a.span.cited_vintages[0] : 9999;
    const bs = b.span.start != null ? b.span.start : b.span.cited_vintages[0] != null ? b.span.cited_vintages[0] : 9999;
    if (as !== bs) return as - bs;
    return nameOf(a.labelRef).localeCompare(nameOf(b.labelRef));
  });

  return { vref, owners, farmers, bands };
}

// ---- people ----

// A person's own relationships plus those of any family or partnership they belong to.
export function personRelationships(ref) {
  const own = relsFrom(ref).map(r => ({ rel: r, via: null }));
  const named = db.relationships
    .filter(r => r.type === 'sources_from' && (r.winemakers || []).includes(ref))
    .map(r => ({ rel: r, via: null, namedOnWine: true }));
  const viaGroups = (db.groupsOf.get(ref) || []).flatMap(g => relsFrom(g).map(r => ({ rel: r, via: g })));
  return [...own, ...named, ...viaGroups];
}

export function rolesOf(ref) {
  const roles = new Set();
  for (const { rel } of personRelationships(ref)) {
    if (rel.type === 'owns_vineyard') roles.add('vineyard owner');
    else if (rel.type === 'farms_vineyard') roles.add('grower');
    else if (rel.type === 'winemaker_at' || rel.type === 'sources_from') roles.add('winemaker');
    else if (rel.type === 'owns_label') roles.add('label owner');
  }
  return [...roles];
}

// ---- search ----

let searchIndex = null;

function fold(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function search(query, limit = 12) {
  if (!searchIndex) {
    searchIndex = [];
    for (const e of db.byRef.values()) {
      const names = [e.obj.name, ...(e.obj.aka || [])];
      searchIndex.push({ ref: e.ref, type: e.type, name: e.obj.name, keys: names.map(fold) });
    }
  }
  const q = fold(query);
  if (!q) return [];
  const order = { vineyard: 0, label: 1, person: 2, company: 3 };
  const hits = [];
  for (const item of searchIndex) {
    let best = Infinity;
    for (const k of item.keys) {
      if (k === q) best = Math.min(best, 0);
      else if (k.startsWith(q)) best = Math.min(best, 1);
      else if (k.includes(` ${q}`)) best = Math.min(best, 2);
      else if (k.includes(q)) best = Math.min(best, 3);
    }
    if (best < Infinity) hits.push({ ...item, score: best });
  }
  hits.sort((a, b) => a.score - b.score || order[a.type] - order[b.type] || a.name.localeCompare(b.name));
  return hits.slice(0, limit);
}
