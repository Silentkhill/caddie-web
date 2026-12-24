// Downloads one golf course from OpenStreetMap into fixtures/course.json.
// Usage: node scripts/fetch-course.cjs way 123456 "My Course"
const fs = require('fs');
const path = require('path');
const E = require('../engine.js');
const [type, id, name] = process.argv.slice(2);
if (!type || !id) { console.error('Usage: node scripts/fetch-course.cjs <way|relation> <osm id> "<name>"'); process.exit(1); }
const OP = 'https://overpass-api.de/api/interpreter';
const q = async (data) => {
  const r = await fetch(OP, { method: 'POST', body: 'data=' + encodeURIComponent(data), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  if (!r.ok) throw new Error('Overpass ' + r.status);
  return r.json();
};
(async () => {
  const j1 = await q(`[out:json][timeout:30];${type}(${id});out geom;`);
  const bf = E.parseOverpass(j1).find(f => f.t === 'course');
  if (!bf) throw new Error('No course outline found for that id.');
  let s = 90, w = 180, n = -90, e = -180;
  bf.outer.forEach(r => r.forEach(([la, lo]) => { s = Math.min(s, la); n = Math.max(n, la); w = Math.min(w, lo); e = Math.max(e, lo); }));
  const p = 0.002, bb = [s - p, w - p, n + p, e + p].map(v => v.toFixed(6)).join(',');
  const j2 = await q(`[out:json][timeout:90];(way["golf"](${bb});relation["golf"](${bb});node["golf"="pin"](${bb});way["natural"~"^(water|wood|scrub|sand|wetland)$"](${bb});relation["natural"~"^(water|wood|scrub|wetland)$"](${bb});way["landuse"~"^(forest|reservoir|basin)$"](${bb});relation["landuse"="forest"](${bb});way["waterway"~"^(stream|river|ditch|drain|canal)$"](${bb});way["water"](${bb}););out geom;`);
  const feats = E.parseOverpass(j2).filter(f => f.t !== 'course');
  feats.push(bf);
  const rec = { id: 'fx', name: name || 'Fixture course', center: [(s + n) / 2, (w + e) / 2], features: feats, fetchedAt: Date.now() };
  const c = E.prepareCourse(rec);
  fs.mkdirSync(path.join(__dirname, '..', 'fixtures'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'fixtures', 'course.json'), JSON.stringify(rec));
  console.log(`Saved ${rec.name}: ${c.holes.length} holes`, c.counts);
})().catch(err => { console.error(err.message); process.exit(1); });
