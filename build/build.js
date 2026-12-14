// Builds data.js for Atlas Run: cards with real borders, continents, stats and silhouettes.
const fs = require('fs');
const C = require('world-countries');
const topo = require('world-atlas/countries-10m.json');
const { feature } = require('topojson-client');
const d3 = require('d3-geo');
const POP = require('./pop.js');

const fc = feature(topo, topo.objects.countries);
const byNum = {};
for (const f of fc.features) { if (!f.id) continue; if (byNum[f.id]) { const a = polysOf(byNum[f.id].geometry), b = polysOf(f.geometry); byNum[f.id] = { ...byNum[f.id], geometry: { type: 'MultiPolygon', coordinates: a.concat(b) } }; } else byNum[f.id] = f; }

const EXTRA = ['UNK', 'TWN', 'PSE'];
const TERR = {
  REU: { cont: ['Africa', 'Europe'], parent: 'France', from: 'FRA', near: [55.5, -21.1], r: 1.5 },
  GUF: { cont: ['S. America', 'Europe'], parent: 'France', from: 'FRA', near: [-53, 4], r: 4, nb: ['BRA', 'SUR'] },
  GRL: { cont: ['N. America', 'Europe'], parent: 'Denmark' },
  GIB: { cont: ['Europe'], parent: 'United Kingdom', nb: ['ESP'] },
  HKG: { cont: ['Asia'], parent: 'China', nb: ['CHN'] },
  MAC: { cont: ['Asia'], parent: 'China', nb: ['CHN'] },
  FLK: { cont: ['S. America', 'Europe'], parent: 'United Kingdom' },
  FRO: { cont: ['Europe'], parent: 'Denmark' },
  PRI: { cont: ['N. America'], parent: 'United States' },
  NCL: { cont: ['Oceania', 'Europe'], parent: 'France' },
  PYF: { cont: ['Oceania', 'Europe'], parent: 'France' },
  BMU: { cont: ['N. America', 'Europe'], parent: 'United Kingdom' },
  PCN: { cont: ['Oceania', 'Europe'], parent: 'United Kingdom' },
};
// every remaining dependent territory: [continents, parent, (extract from parent geometry: from, near lon/lat, radius)]
const MORE = {
  ABW: [['N. America', 'Europe'], 'Netherlands'], AIA: [['N. America', 'Europe'], 'United Kingdom'], ALA: [['Europe'], 'Finland'], ASM: [['Oceania', 'N. America'], 'United States'],
  ATF: [['Africa', 'Europe'], 'France'], BLM: [['N. America', 'Europe'], 'France'], SHN: [['Africa', 'Europe'], 'United Kingdom'], BES: [['N. America', 'Europe'], 'Netherlands', 'NLD', [-68.3, 12.2], 1.2],
  BVT: [['Africa', 'Europe'], 'Norway'], CCK: [['Oceania', 'Asia'], 'Australia', 'AUS', [96.8, -12.1], 1], COK: [['Oceania'], 'New Zealand'], CUW: [['N. America', 'Europe'], 'Netherlands'],
  CXR: [['Oceania', 'Asia'], 'Australia', 'AUS', [105.6, -10.5], 1], CYM: [['N. America', 'Europe'], 'United Kingdom'], ESH: [['Africa'], 'Morocco (disputed)'], GGY: [['Europe'], 'United Kingdom'],
  GLP: [['N. America', 'Europe'], 'France', 'FRA', [-61.5, 16.2], 1.2], GUM: [['Oceania', 'N. America'], 'United States'], HMD: [['Oceania', 'Africa'], 'Australia'], IMN: [['Europe'], 'United Kingdom'],
  IOT: [['Asia', 'Europe'], 'United Kingdom'], JEY: [['Europe'], 'United Kingdom'], MAF: [['N. America', 'Europe'], 'France'], MNP: [['Oceania', 'N. America'], 'United States'],
  MSR: [['N. America', 'Europe'], 'United Kingdom'], MTQ: [['N. America', 'Europe'], 'France', 'FRA', [-61, 14.6], 1], MYT: [['Africa', 'Europe'], 'France', 'FRA', [45.15, -12.8], 1], NFK: [['Oceania'], 'Australia'],
  NIU: [['Oceania'], 'New Zealand'], SGS: [['S. America', 'Europe'], 'United Kingdom'], SJM: [['Europe'], 'Norway', 'NOR', [18, 78.5], 12], SPM: [['N. America', 'Europe'], 'France'],
  SXM: [['N. America', 'Europe'], 'Netherlands'], TCA: [['N. America', 'Europe'], 'United Kingdom'], TKL: [['Oceania'], 'New Zealand'], UMI: [['Oceania', 'N. America'], 'United States'],
  VGB: [['N. America', 'Europe'], 'United Kingdom'], VIR: [['N. America', 'Europe'], 'United States'], WLF: [['Oceania', 'Europe'], 'France'],
};
for (const [id, [cont, parent, from, near, r]] of Object.entries(MORE)) TERR[id] = Object.assign({ cont, parent }, from ? { from, near, r } : {});
const TRANS = { RUS: ['Europe', 'Asia'], TUR: ['Asia', 'Europe'], KAZ: ['Asia', 'Europe'], EGY: ['Africa', 'Asia'], AZE: ['Asia', 'Europe'], GEO: ['Asia', 'Europe'] };
const ISLANDS_WITH_BORDERS = ['GBR', 'IRL', 'HTI', 'DOM', 'IDN', 'TLS', 'PNG', 'MAF', 'SXM'];
const EQUATOR = ['ECU', 'COL', 'BRA', 'STP', 'GAB', 'COG', 'COD', 'UGA', 'KEN', 'SOM', 'MDV', 'IDN', 'KIR'];
const ENCLAVES = ['LSO', 'SMR', 'VAT'];
const NAMES = { UNK: 'Kosovo', PSE: 'Palestine', TWN: 'Taiwan', COD: 'DR Congo', COG: 'Congo', CIV: 'Ivory Coast', CZE: 'Czechia', MKD: 'North Macedonia', SWZ: 'Eswatini', TLS: 'Timor-Leste', VAT: 'Vatican City', FSM: 'Micronesia', KNA: 'St Kitts & Nevis', VCT: 'St Vincent', LCA: 'St Lucia', STP: 'São Tomé & Príncipe', BIH: 'Bosnia & Herzegovina', ATG: 'Antigua & Barbuda', TTO: 'Trinidad & Tobago', CAF: 'Central African Rep.', ARE: 'UAE', GBR: 'United Kingdom', USA: 'United States', KOR: 'South Korea', PRK: 'North Korea', PRI: 'Puerto Rico', FLK: 'Falkland Islands', PYF: 'French Polynesia', PCN: 'Pitcairn Islands', FRO: 'Faroe Islands', SHN: 'Saint Helena', ATF: 'French Southern Lands', BES: 'Caribbean Netherlands', HMD: 'Heard & McDonald Is.', IOT: 'Chagos Islands', SGS: 'South Georgia', SJM: 'Svalbard', SPM: 'St Pierre & Miquelon', UMI: 'US Minor Islands', VGB: 'British Virgin Is.', VIR: 'US Virgin Islands', MNP: 'Northern Marianas', CCK: 'Cocos Islands', TCA: 'Turks & Caicos', WLF: 'Wallis & Futuna', BLM: 'St Barthélemy', ESH: 'Western Sahara' };

function continentOf(c) {
  if (TRANS[c.cca3]) return TRANS[c.cca3];
  if (c.region === 'Americas') return [c.subregion === 'South America' ? 'S. America' : 'N. America'];
  if (c.region === 'Antarctic') return ['Antarctica'];
  return [c.region];
}

// ---------- silhouettes ----------
function polysOf(geom) {
  if (!geom) return [];
  if (geom.type === 'Polygon') return [geom.coordinates];
  if (geom.type === 'MultiPolygon') return geom.coordinates;
  return [];
}
function ringCentroid(r) { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; }
function silhouette(polys, opts = {}) { return silhouette1(polys, opts, 1.3) || silhouette1(polys, opts, 0.15); }
function silhouette1(polys, opts, thr) {
  if (!polys.length) return null;
  // rewind rings that d3 would read as "everything except this shape"
  let feats = polys.map(p => { const f = { type: 'Feature', geometry: { type: 'Polygon', coordinates: p } }; if (d3.geoArea(f) > 2 * Math.PI) f.geometry.coordinates = p.map(r => r.slice().reverse()); return f; });
  const areas = feats.map(f => d3.geoArea(f));
  const max = Math.max(...areas);
  feats = feats.filter((f, i) => areas[i] >= max * (opts.keep ?? 0.02));
  // spread-out archipelagos: if the main island would be a speck, show the main island (and its close neighbours) instead
  if (feats.length > 1 && !opts.polar && !opts.all) {
    const main = feats.reduce((a, b) => (d3.geoArea(a) >= d3.geoArea(b) ? a : b));
    const bb = d3.geoBounds({ type: 'FeatureCollection', features: feats }), mb = d3.geoBounds(main);
    const span = Math.max(bb[1][0] - bb[0][0], bb[1][1] - bb[0][1]), mspan = Math.max(mb[1][0] - mb[0][0], mb[1][1] - mb[0][1]);
    if (mspan < span * 0.35) {
      const cx = (mb[0][0] + mb[1][0]) / 2, cy = (mb[0][1] + mb[1][1]) / 2, r = Math.max(mspan * 1.6, 0.05);
      feats = feats.filter(f => { const b = d3.geoBounds(f); return Math.abs((b[0][0] + b[1][0]) / 2 - cx) < r && Math.abs((b[0][1] + b[1][1]) / 2 - cy) < r; });
    }
  }
  const fcol = { type: 'FeatureCollection', features: feats };
  const cen = d3.geoCentroid(fcol);
  const proj = opts.polar
    ? d3.geoAzimuthalEqualArea().rotate([0, 90])
    : d3.geoMercator().rotate([-cen[0], 0]);
  proj.fitExtent([[6, 6], [94, 94]], fcol);
  let out = '';
  const rings = [];
  for (const f of feats) {
    for (const ring of f.geometry.coordinates) {
      const pts = [];
      let last = null;
      for (const ll of ring) {
        const p = proj(ll);
        if (!p) continue;
        if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < thr) continue;
        pts.push(p); last = p;
      }
      if (pts.length < 3) continue;
      out += 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
      rings.push(pts);
    }
  }
  // very small places (Vatican, atolls) become readable dots
  const area = rings.reduce((s, r) => { let a = 0; for (let i = 0; i < r.length; i++) { const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % r.length]; a += x1 * y2 - x2 * y1; } return s + Math.abs(a / 2); }, 0);
  if (rings.length && area < 40) {
    const dot = (cx, cy, r) => `M${(cx - r).toFixed(1)} ${cy.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
    if (rings.length <= 2) { const all = rings.flat(); const cx = all.reduce((s, p) => s + p[0], 0) / all.length, cy = all.reduce((s, p) => s + p[1], 0) / all.length; out += dot(cx, cy, 20); }
    else for (const r of rings.slice(0, 40)) { const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cy = r.reduce((s, p) => s + p[1], 0) / r.length; out += dot(cx, cy, 4); }
  }
  return out.replace(/\.0(?=[ LZMa])/g, '');
}
function geomFor(num) { return byNum[num] && byNum[num].geometry; }
const kos = fc.features.find(f => f.properties.name === 'Kosovo');

const list = C.filter(c => (c.unMember || c.independent || EXTRA.includes(c.cca3) || TERR[c.cca3]) && c.cca3 !== 'BES');
const cards = [];
for (const c of list) {
  const id = c.cca3;
  let polys = polysOf(id === 'UNK' ? kos.geometry : geomFor(c.ccn3));
  const t = TERR[id];
  if (id === 'SHN') polys = polys.filter(p => { const [x, y] = ringCentroid(p[0]); return !(Math.abs(x + 12.3) < 1.5 && Math.abs(y + 37.2) < 1.5) && !(Math.abs(x + 14.36) < 1 && Math.abs(y + 7.95) < 1); });
  if (id === 'SJM') polys = polys.filter(p => ringCentroid(p[0])[0] > 0);
  if (id === 'ATF') polys = polys.filter(p => ringCentroid(p[0])[1] > -55);
  if (id === 'GNQ') polys = polys.filter(p => ringCentroid(p[0])[1] < 3);
  if (t && t.from) {
    const parent = C.find(x => x.cca3 === t.from);
    polys = polysOf(geomFor(parent.ccn3)).filter(p => {
      const [x, y] = ringCentroid(p[0]);
      return Math.abs(x - t.near[0]) < t.r && Math.abs(y - t.near[1]) < t.r;
    });
  }
  // strip far-flung parts so the shape is recognisable
  const clip = {
    FRA: ([x, y]) => x > -6 && x < 10 && y > 41 && y < 52,
    USA: ([x, y]) => x > -130 && y < 50 && y > 24,
    NOR: ([x, y]) => y < 72,
    NLD: ([x, y]) => y > 50,
    ESP: ([x, y]) => y > 35,
    PRT: ([x, y]) => x > -10,
  }[id];
  if (clip) polys = polys.filter(p => clip(ringCentroid(p[0])));
  const keep = { SJM: 0.15, CPV: 0.08, ATF: 0.05, UMI: 0.0001, VGB: 0.05, VIR: 0.05, TCA: 0.02, CYM: 0.1, COK: 0.0001, TKL: 0.0001, WLF: 0.05, MNP: 0.02, HMD: 0.05, SGS: 0.01, KIR: 0.0001, FSM: 0.0001, MHL: 0.0001, TUV: 0.0001, MDV: 0.0001, SYC: 0.001, PYF: 0.001, PCN: 0.0001, BHS: 0.01, FJI: 0.01, SLB: 0.01, VUT: 0.01, TON: 0.0001, CPV: 0.001, COM: 0.01, PHL: 0.005, IDN: 0.003, JPN: 0.003, GRC: 0.005, HRV: 0.01, MLT: 0.01 }[id];
  const cluster = { SYC: 0.25, KIR: 1.5, FSM: 1.5, MHL: 1.5, TUV: 1.5, PYF: 1.5, PCN: 0.5, CPV: 2.5, COM: 2, MDV: 1.5, TON: 1.5, BHS: 2.5 }[id];
  if (cluster && polys.length > 1) {
    const ar = polys.map(p => d3.geoArea({ type: 'Polygon', coordinates: p }));
    const big = ringCentroid(polys[ar.indexOf(Math.max(...ar))][0]);
    polys = polys.filter(p => { const c = ringCentroid(p[0]); return Math.abs(c[0] - big[0]) < cluster && Math.abs(c[1] - big[1]) < cluster; });
  }
  const path = silhouette(polys, { keep, all: ['SJM', 'FJI', 'VUT', 'SLB', 'PHL', 'IDN', 'JPN', 'GRC', 'BHS', 'NZL', 'GBR', 'DNK', 'MLT', 'NCL', 'HMD', 'CPV', 'COM', 'TTO', 'KNA', 'WSM', 'ALA', 'FRO', 'HKG'].includes(id) });
  const nb = new Set([...(c.borders || []), ...((t && t.nb) || [])]);
  cards.push({
    id, cc: c.cca2.toLowerCase(),
    name: NAMES[id] || c.name.common,
    cont: t ? t.cont : continentOf(c),
    sub: c.subregion || '',
    nb: [...nb],
    land: !!c.landlocked,
    isl: (!c.landlocked && nb.size === 0) || ISLANDS_WITH_BORDERS.includes(id),
    pop: POP[id] ?? null,
    area: Math.max(1, Math.round(c.area)),
    cap: (c.capital && c.capital[0]) || '',
    eq: EQUATOR.includes(id),
    encl: ENCLAVES.includes(id),
    terr: t ? t.parent : null,
    path,
  });
}

// constituent islands and exclaves with their own identity
const byName = {}; for (const f of fc.features) if (!f.id) byName[f.properties.name] = f;
const SUB = [
  ['BON', 'bq-bo', 'Bonaire', 'Netherlands', ['N. America', 'Europe'], '528', [-68.26, 12.18], 0.3, 0.024, 288, 'Kralendijk'],
  ['SAB', 'bq', 'Saba', 'Netherlands', ['N. America', 'Europe'], '528', [-63.23, 17.63], 0.15, 0.002, 13, 'The Bottom'],
  ['EUS', 'bq-se', 'Sint Eustatius', 'Netherlands', ['N. America', 'Europe'], '528', [-62.97, 17.49], 0.15, 0.0032, 21, 'Oranjestad'],
  ['JAN', 'no', 'Jan Mayen', 'Norway', ['Europe'], '578', [-8.3, 71], 1, 0.00002, 377, 'Olonkinbyen'],
  ['EAS', 'cl', 'Easter Island', 'Chile', ['Oceania', 'S. America'], '152', [-109.35, -27.1], 0.6, 0.0078, 164, 'Hanga Roa'],
  ['GAL', 'ec', 'Galápagos', 'Ecuador', ['S. America'], '218', [-90.5, -0.5], 1.6, 0.033, 8010, 'Puerto Baquerizo Moreno'],
  ['AZO', 'pt-20', 'Azores', 'Portugal', ['Europe', 'N. America'], '620', [-28, 38.5], 4, 0.24, 2351, 'Ponta Delgada'],
  ['MAD', 'pt-30', 'Madeira', 'Portugal', ['Europe', 'Africa'], '620', [-17, 32.7], 1, 0.25, 801, 'Funchal'],
  ['CNY', 'es', 'Canary Islands', 'Spain', ['Africa', 'Europe'], '724', [-16, 28.3], 3, 2.2, 7493, 'Las Palmas / Santa Cruz'],
  ['CEU', 'es', 'Ceuta', 'Spain', ['Africa', 'Europe'], '724', [-5.32, 35.89], 0.15, 0.084, 19, 'Ceuta'],
  ['MEL', 'es', 'Melilla', 'Spain', ['Africa', 'Europe'], '724', [-2.94, 35.29], 0.15, 0.086, 12, 'Melilla'],
  ['CLP', 'fr', 'Clipperton Island', 'France', ['N. America', 'Europe'], 'Clipperton I.', null, 0, 0.00001, 6, '—'],
  ['AKR', 'gb', 'Akrotiri & Dhekelia', 'United Kingdom', ['Asia', 'Europe'], ['Akrotiri', 'Dhekelia'], null, 0, 0.015, 254, 'Episkopi'],
  ['NAV', 'um', 'Navassa Island', 'United States', ['N. America'], null, null, 0, 0.00001, 5, '—'],
];
for (const [id, cc, name, parent, cont, src, near, r, pop, area, cap] of SUB) {
  let ps = [];
  if (Array.isArray(src)) ps = src.flatMap(n => polysOf(byName[n] && byName[n].geometry));
  else if (src && byName[src]) ps = polysOf(byName[src].geometry);
  else if (src) ps = polysOf(geomFor(src)).filter(p => { const [x, y] = ringCentroid(p[0]); return Math.abs(x - near[0]) < r && Math.abs(y - near[1]) < r; });
  const nb = id === 'CEU' || id === 'MEL' ? ['MAR'] : [];
  cards.push({ id, cc, name, cont, sub: parent, nb, land: false, isl: !nb.length, pop, area, cap, eq: id === 'GAL', encl: false, terr: parent, path: ps.length ? silhouette(ps, { keep: id === 'GAL' || id === 'AZO' || id === 'CNY' ? 0.02 : 0.5 }) : '' });
}
// Tristan da Cunha and Ascension (parts of SHN) and Antarctica
{
  const shn = C.find(x => x.cca3 === 'SHN');
  const asc = polysOf(geomFor(shn.ccn3)).filter(p => { const [x, y] = ringCentroid(p[0]); return Math.abs(x + 14.36) < 1 && Math.abs(y + 7.95) < 1; });
  cards.push({ id: 'ASC', cc: 'sh-ac', name: 'Ascension Island', cont: ['Africa', 'Europe'], sub: 'Southern Atlantic', nb: [], land: false, isl: true, pop: 0.0008, area: 88, cap: 'Georgetown', eq: false, encl: false, terr: 'United Kingdom', path: silhouette(asc, { keep: 0.5 }) });
  const polys = polysOf(geomFor(shn.ccn3)).filter(p => { const [x, y] = ringCentroid(p[0]); return Math.abs(x + 12.3) < 1.5 && Math.abs(y + 37.2) < 1.5; });
  cards.push({ id: 'TDC', cc: 'sh-ta', name: 'Tristan da Cunha', cont: ['Africa', 'Europe'], sub: 'Southern Atlantic', nb: [], land: false, isl: true, pop: POP.TDC, area: 207, cap: 'Edinburgh of the Seven Seas', eq: false, encl: false, terr: 'United Kingdom', path: silhouette(polys, { keep: 0.5 }) });
  const ata = byNum['010'];
  cards.push({ id: 'ATA', cc: 'aq', name: 'Antarctica', cont: ['Africa', 'Asia', 'Europe', 'N. America', 'S. America', 'Oceania'], sub: 'Antarctica', nb: [], land: false, isl: true, pop: POP.ATA, area: 14200000, cap: '—', eq: false, encl: false, terr: 'Antarctic Treaty', path: silhouette(polysOf(ata.geometry), { polar: true, keep: 0.05 }) });
}

// Morocco touches Ceuta and Melilla
cards.find(c => c.id === 'MAR').nb.push('CEU', 'MEL');
// symmetric borders, only among known cards
const ids = new Set(cards.map(c => c.id));
const adj = {};
for (const c of cards) adj[c.id] = new Set(c.nb.filter(x => ids.has(x)));
for (const c of cards) for (const n of adj[c.id]) adj[n].add(c.id);
for (const c of cards) c.nb = [...adj[c.id]].sort();

const HAND = {
  // real outlines, traced by hand where the map data is too coarse
  TDC: 'M50 12C60 10 70 16 76 24C82 32 86 42 84 52C82 62 76 72 68 78C62 82 56 86 48 86C40 86 32 82 26 74C20 66 16 56 18 46C20 36 24 26 32 18C38 13 44 13 50 12ZM68 76C72 80 78 84 84 82C82 78 76 74 70 72Z',
  BVT: 'M38 14C50 8 64 12 72 22C80 32 84 46 80 58C76 70 66 80 54 84C42 86 30 80 22 70C14 60 14 46 20 34C24 24 30 18 38 14ZM60 26C64 30 70 30 72 26C68 22 62 22 60 26Z',
  VAT: 'M18 50C20 40 26 34 34 30C40 27 46 22 52 20C58 18 66 20 72 24C78 28 82 34 82 42C82 50 78 56 72 60C68 62 66 68 60 72C54 76 46 78 38 76C30 74 24 70 20 62C18 58 17 54 18 50Z',
  MCO: 'M14 70C18 60 26 52 34 46C40 42 44 36 50 32C56 28 62 26 68 28C74 30 80 34 86 40C88 44 86 50 82 52C76 54 70 52 64 54C58 56 54 62 48 66C42 70 36 72 30 76C24 80 18 80 14 76Z',
  SMR: 'M48 10C56 12 62 20 66 28C70 36 78 40 80 50C82 60 76 68 70 76C64 84 56 90 48 88C40 86 34 78 30 70C26 62 18 58 18 48C18 38 26 32 32 24C38 16 42 10 48 10Z',
  VAT: 'M22 44L30 26L48 20L70 24L80 40L78 62L64 78L44 80L28 70L20 56Z',
  BVT: 'M24 46C26 30 42 20 56 22C72 24 80 38 78 54C76 70 60 80 44 78C30 76 22 62 24 46Z',
  CCK: 'M30 40C30 26 46 18 58 24C70 30 74 46 70 60C66 74 50 82 38 76C26 70 24 56 30 40ZM40 42C38 54 42 64 50 68C58 70 64 60 62 48C60 38 52 32 46 34C42 36 40 38 40 42Z',
  CXR: 'M20 52L30 38L44 30L60 28L78 36L82 50L74 62L58 72L42 72L28 66Z',
  TKL: 'M18 28C18 20 28 16 32 22C36 28 30 38 24 36C20 34 18 32 18 28ZM44 50C44 42 54 38 58 44C62 50 56 60 50 58C46 56 44 54 44 50ZM70 72C70 64 80 60 84 66C88 72 82 82 76 80C72 78 70 76 70 72Z',
  MDV: 'M44 10C52 8 58 14 56 22C54 30 44 32 40 26C36 20 38 12 44 10ZM52 34C60 32 66 40 62 48C58 56 48 56 46 48C44 40 46 36 52 34ZM40 58C48 56 54 62 52 70C50 78 40 80 36 72C32 66 34 60 40 58ZM50 80C56 78 60 84 58 90C56 96 48 96 46 90C44 84 46 82 50 80Z',
  MHL: 'M22 22C28 18 34 24 32 30C30 36 22 36 20 30C18 26 18 24 22 22ZM46 14C52 10 58 16 56 22C54 28 46 28 44 22C42 18 42 16 46 14ZM36 46C42 42 48 48 46 54C44 60 36 60 34 54C32 50 32 48 36 46ZM62 40C68 36 74 42 72 48C70 54 62 54 60 48C58 44 58 42 62 40ZM50 72C56 68 62 74 60 80C58 86 50 86 48 80C46 76 46 74 50 72ZM74 66C80 62 86 68 84 74C82 80 74 80 72 74C70 70 70 68 74 66Z',
  PLW: 'M44 10C52 8 56 16 54 26C52 36 60 40 58 52C56 64 48 68 46 80C44 90 36 92 34 84C32 74 40 68 40 58C40 48 32 44 34 32C36 20 38 12 44 10Z',
  NAV: 'M20 46C22 36 32 30 44 28C56 26 70 28 78 36C84 42 82 52 76 58C68 66 54 72 42 70C30 68 20 58 20 46Z',
  UMI: 'M24 44C22 30 40 22 54 26C70 30 80 44 76 58C72 72 54 80 40 74C28 70 26 56 24 44ZM38 44C36 54 42 62 50 62C58 62 62 54 60 46C58 40 50 36 44 38Z',
};
for (const c of cards) if (!c.path || HAND[c.id]) c.path = HAND[c.id] || 'M30 50a20 20 0 1 0 40 0a20 20 0 1 0 -40 0Z';
const missing = cards.filter(c => !c.path).map(c => c.id);
const nopop = cards.filter(c => c.pop == null).map(c => c.id);
console.log('cards', cards.length, 'no path:', missing.join(' '), 'no pop:', nopop.join(' '));
const js = 'window.ATLAS=' + JSON.stringify(cards) + ';';
fs.writeFileSync('../data.js', js);
console.log('bytes', js.length);
