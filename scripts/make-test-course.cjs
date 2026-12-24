// Builds a made-up 3-hole course in fixtures/course.json, in the same format the
// app saves after an OpenStreetMap download. Use it until a real course is fetched
// with scripts/fetch-course.cjs.
//   Hole 1: par 4 dogleg right, pond right of the green, pin tucked on the water side.
//   Hole 2: par 5, fairway bunkers at driver distance, stream crossing, woods right.
//   Hole 3: par 3 over a pond.
// Usage: node scripts/make-test-course.cjs
const fs = require('fs');
const path = require('path');
const E = require('../engine.js');

const CENTER = [44.0, -79.45];
const proj = E.makeProjector(CENTER[0], CENTER[1]);
const ll = p => { const [la, lo] = proj.ll(p[0], p[1]); return [+la.toFixed(7), +lo.toFixed(7)]; };

/* deterministic wobble so shapes look drawn, not perfect */
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function blob(cx, cy, rx, ry, rot = 0, wobble = 0.08, n = 28) {
  const pts = [], c = Math.cos(rot), s = Math.sin(rot);
  const k = Array.from({ length: 4 }, () => rnd() * Math.PI * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = 1 + wobble * (Math.sin(2 * a + k[0]) + 0.6 * Math.sin(3 * a + k[1]) + 0.3 * Math.sin(5 * a + k[2]));
    const x = Math.cos(a) * rx * w, y = Math.sin(a) * ry * w;
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  pts.push(pts[0]);
  return pts;
}
function rect(cx, cy, w, h, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  pts.push(pts[0]);
  return pts;
}

/* polygon around a centreline between two distances along it, width in metres */
function corridor(line, from, to, width) {
  const L = E.lineLength(line), left = [], right = [], step = 8;
  for (let s = from; s <= Math.min(to, L); s += step) {
    const { p, dir } = E.pointAt(line, s), r = E.right(dir);
    const t = (s - from) / (to - from);
    const w = width(t) / 2 * (1 + 0.06 * Math.sin(s / 23));
    left.push(E.add(p, E.mul(r, -w))); right.push(E.add(p, E.mul(r, w)));
  }
  const ring = left.concat(right.reverse());
  ring.push(ring[0]);
  return ring;
}

let nid = 1;
const feats = [];
const poly = (t, ring, tags = {}) => feats.push({ t, id: 'w' + nid++, outer: [ring.map(ll)], inner: [], tags });
const way = (t, line, tags = {}) => feats.push({ t, id: 'w' + nid++, line: line.map(ll), tags });
const pin = p => feats.push({ t: 'pin', id: 'n' + nid++, pt: ll(p), tags: {} });

/* hole 1: par 4 dogleg right */
const h1 = [[0, 0], [0, 230], [95, 335]];
way('hole', h1, { ref: '1', par: '4', handicap: '5' });
poly('tee', rect(0, 4, 12, 26, 0));
poly('fairway', corridor(h1, 150, 330, t => 34 - 6 * t));
poly('green', blob(95, 335, 17, 13, 0.7, 0.05));
pin([104, 331]);
poly('water', blob(128, 304, 24, 17, 0.4, 0.12));
poly('bunker', blob(74, 318, 7, 4.5, 0.9));
poly('bunker', blob(30, 238, 9, 5, 0.3));
poly('woods', corridor([[-60, 40], [-62, 270]], 0, 230, () => 34));

/* hole 2: par 5 */
const h2 = [[140, 372], [128, 600], [160, 826]];
way('hole', h2, { ref: '2', par: '5', handicap: '1' });
poly('tee', rect(140, 376, 12, 24, -0.05));
poly('fairway', corridor(h2, 140, 440, t => 32 + 4 * Math.sin(t * Math.PI)));
poly('green', blob(160, 826, 17, 14, 0.2, 0.05));
pin([158, 830]);
poly('bunker', blob(108, 612, 8, 5, 1.4));
poly('bunker', blob(152, 632, 7, 5, 1.6));
poly('bunker', blob(139, 818, 5, 8, 0.2));
poly('bunker', blob(181, 836, 5, 7, 0.4));
way('stream', [[40, 690], [90, 682], [140, 694], [190, 686], [250, 698]], { waterway: 'stream' });
poly('woods', corridor([[215, 640], [222, 860]], 0, 220, () => 40));
way('path', [[110, 385], [92, 600], [118, 800], [175, 852]]);

/* hole 3: par 3 over water */
const h3 = [[222, 866], [362, 806]];
way('hole', h3, { ref: '3', par: '3', handicap: '9' });
poly('tee', rect(222, 866, 10, 18, 1.98));
poly('green', blob(362, 806, 15, 13, 0.3, 0.05));
pin([355, 812]);
poly('water', blob(295, 838, 36, 22, -0.4, 0.1));
poly('bunker', blob(386, 798, 5, 8, 0.3));
poly('bunker', blob(352, 788, 7, 4, 0.2));

/* course boundary, padded around everything */
const all = feats.flatMap(f => f.outer ? f.outer[0] : f.line ? f.line : [f.pt]).map(p => proj.xy(p[0], p[1]));
const bb = [Math.min(...all.map(p => p[0])) - 70, Math.min(...all.map(p => p[1])) - 70, Math.max(...all.map(p => p[0])) + 70, Math.max(...all.map(p => p[1])) + 70];
poly('course', [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]], [bb[0], bb[1]]], { name: 'Test course (made up)' });

const rec = { id: 'fx', name: 'Test course (made up)', center: CENTER, features: feats, fetchedAt: Date.now() };
const c = E.prepareCourse(rec);
fs.mkdirSync(path.join(__dirname, '..', 'fixtures'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'fixtures', 'course.json'), JSON.stringify(rec));
console.log(`Saved ${rec.name}: ${c.holes.length} holes`, c.counts);
c.holes.forEach(h => console.log(`  Hole ${h.n}: par ${h.par}, ${Math.round(h.length * E.YD)} yd, green ${h.green ? 'mapped' : 'missing'}, ${h.feats.length} nearby features`));
