// Builds map.js: a world map (Natural Earth projection) with one path per card country.
const fs = require('fs');
const C = require('world-countries');
const topo = JSON.parse(JSON.stringify(require('world-atlas/countries-10m.json')));
const { feature } = require('topojson-client');
const { presimplify, simplify, quantile } = require('topojson-simplify');
const d3 = require('d3-geo');
eval(fs.readFileSync('../data.js', 'utf8').replace('window.', 'global.'));
const CARD = new Set(ATLAS.map(c => c.id));

const Q = parseFloat(process.argv[2] || '0.1');
const pre = presimplify(topo, require('topojson-simplify').planarTriangleArea);
const WEIGHT = quantile(pre, Q);
const simp = simplify(pre, WEIGHT);
const fc = feature(simp, simp.objects.countries);

const numTo3 = {};
C.forEach(c => { if (c.ccn3) numTo3[c.ccn3] = c.cca3; });
const W = 2000;
const proj = d3.geoNaturalEarth1().rotate([-11, 0]);
// fit to the world without Antarctica
const noAnt = { type: 'FeatureCollection', features: fc.features.filter(f => f.id !== '010') };
proj.fitWidth(W, noAnt);
const path = d3.geoPath(proj);
const [[, y0], [, y1]] = path.bounds(noAnt);
const H = Math.ceil(y1 + 4);

const r1 = n => Math.round(n * 10) / 10;
function pathFor(geom) {
  const d = path(geom);
  if (!d) return '';
  // round numbers to 1 decimal
  return d.replace(/-?\d+\.\d+/g, m => String(r1(parseFloat(m))));
}
function polys(geom) {
  if (!geom) return [];
  if (geom.type === 'Polygon') return [geom.coordinates];
  if (geom.type === 'MultiPolygon') return geom.coordinates;
  return [];
}
const ringC = r => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };

const out = { w: W, h: H, land: [], c: {} };
function addCard(id, ps) {
  if (!ps.length) return;
  const geom = { type: 'MultiPolygon', coordinates: ps };
  const d = pathFor(geom);
  // main polygon = largest by spherical area
  const areas = ps.map(p => d3.geoArea({ type: 'Polygon', coordinates: p }));
  const main = { type: 'Polygon', coordinates: ps[areas.indexOf(Math.max(...areas))] };
  const [cx, cy] = path.centroid(main);
  const b = path.bounds(main);
  const all = path.bounds(geom);
  out.c[id] = { d, x: r1(cx), y: r1(cy), b: b.flat().map(r1), a: all.flat().map(r1) };
}
const kos = fc.features.find(f => f.properties.name === 'Kosovo');
const extract = (ps, lon, lat, r) => {
  const take = [], keep = [];
  for (const p of ps) { const [x, y] = ringC(p[0]); (Math.abs(x - lon) < r && Math.abs(y - lat) < r ? take : keep).push(p); }
  return [take, keep];
};
const groups = {};
for (const f of fc.features) {
  if (f.id === '010') continue; // Antarctica: off the board
  let id = f === kos ? 'UNK' : numTo3[f.id];
  let ps = polys(f.geometry);
  if (id === 'FRA') {
    let reu, guf;
    [reu, ps] = extract(ps, 55.5, -21.1, 1.5);
    [guf, ps] = extract(ps, -53, 4, 4);
    addCard('REU', reu); addCard('GUF', guf);
  }
  if (id === 'NLD') { let a; [a, ps] = extract(ps, -63.23, 17.63, 0.15); addCard('SAB', a); [a, ps] = extract(ps, -62.97, 17.49, 0.15); addCard('EUS', a); }
  if (id === 'NOR') { let a; [a, ps] = extract(ps, -8.3, 71, 1); addCard('JAN', a); }
  if (id === 'CHL') { let a; [a, ps] = extract(ps, -109.35, -27.1, 0.6); addCard('EAS', a); }
  if (id === 'ECU') { let a; [a, ps] = extract(ps, -90.5, -0.5, 1.6); addCard('GAL', a); }
  if (id === 'PRT') { let a; [a, ps] = extract(ps, -28, 38.5, 4); addCard('AZO', a); [a, ps] = extract(ps, -17, 32.7, 1); addCard('MAD', a); }
  if (id === 'ESP') { let a; [a, ps] = extract(ps, -16, 28.3, 3); addCard('CNY', a); [a, ps] = extract(ps, -5.32, 35.89, 0.15); addCard('CEU', a); [a, ps] = extract(ps, -2.94, 35.29, 0.15); addCard('MEL', a); }
  if (id === 'FRA') { let a; [a, ps] = extract(ps, -61.5, 16.2, 1.2); addCard('GLP', a); [a, ps] = extract(ps, -61, 14.6, 1); addCard('MTQ', a); [a, ps] = extract(ps, 45.15, -12.8, 1); addCard('MYT', a); }
  if (id === 'NLD') { let a; [a, ps] = extract(ps, -68.3, 12.2, 1.2); addCard('BON', a); }
  if (id === 'NOR') { let a; [a, ps] = extract(ps, 18, 78.5, 12); addCard('SJM', a); }
  if (id === 'AUS') { let a; [a, ps] = extract(ps, 96.8, -12.1, 1); addCard('CCK', a); [a, ps] = extract(ps, 105.6, -10.5, 1); addCard('CXR', a); }
  if (id === 'FRA' || id === 'NLD') {
    // overseas parts are drawn as plain land so a played France lights up France
    const keep = [], away = [];
    for (const p of ps) { const [x, y] = ringC(p[0]); (x > -10 && x < 20 && y > 40 && y < 56 ? keep : away).push(p); }
    ps = keep;
    const d = pathFor({ type: 'MultiPolygon', coordinates: away }); if (d) out.land.push(d);
  }
  if (id === 'SHN') { let tdc, asc; [tdc, ps] = extract(ps, -12.3, -37.2, 1.5); addCard('TDC', tdc); [asc, ps] = extract(ps, -14.36, -7.95, 1); addCard('ASC', asc); }
  const NAMED = { 'Clipperton I.': 'CLP', 'Akrotiri': 'AKR', 'Dhekelia': 'AKR' };
  if (!id && NAMED[f.properties.name]) id = NAMED[f.properties.name];
  if (id && CARD.has(id)) (groups[id] = groups[id] || []).push(...ps);
  else { const d = pathFor({ type: 'MultiPolygon', coordinates: ps }); if (d) out.land.push(d); }
}
for (const [id, ps] of Object.entries(groups)) addCard(id, ps);
// places with no polygon at this resolution get a point from their coordinates
for (const c of ATLAS) {
  if (out.c[c.id] || c.id === 'ATA') continue;
  const MANUAL = { NAV: [-75.01, 18.4] };
  const wc = C.find(x => x.cca3 === c.id); const ll = MANUAL[c.id] || (wc && wc.latlng && [wc.latlng[1], wc.latlng[0]]); if (!ll) continue;
  const [x, y] = proj(ll).map(r1);
  out.c[c.id] = { d: `M${x - 1.5} ${y}a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z`, x, y, b: [x, y, x, y], a: [x, y, x, y] };
}
const missing = ATLAS.filter(c => !out.c[c.id] && c.id !== 'ATA').map(c => c.id);
// tiny places get a marker so they can be seen and clicked
for (const [id, v] of Object.entries(out.c)) { const w = v.b[2] - v.b[0], h = v.b[3] - v.b[1]; v.t = (w < 4 && h < 4) ? 1 : 0; }
const js = 'window.WORLD=' + JSON.stringify(out) + ';';
fs.writeFileSync('../map.js', js);
console.log('weight', WEIGHT, 'bytes', js.length, 'H', H, 'missing', missing.join(' '), 'tiny', Object.entries(out.c).filter(([k, v]) => v.t).map(([k]) => k).join(' '));
