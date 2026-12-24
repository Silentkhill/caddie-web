/* Shared helpers for the logic tests: the fixture course, the default bag, and a
   small builder for made-up holes laid out in metres (x east, y north). */
const path = require('path');
const E = require('../engine.js');

const CENTER = [44.0, -79.45];
const proj = E.makeProjector(CENTER[0], CENTER[1]);
const ll = p => proj.ll(p[0], p[1]);

const BAG = [['Driver', 255, 20], ['3 wood', 235, 15], ['Hybrid', 215, 8], ['4 iron', 200, 5], ['5 iron', 190, 5], ['6 iron', 178, 4], ['7 iron', 166, 3], ['8 iron', 154, 3], ['9 iron', 142, 2], ['PW', 130, 2], ['52°', 115, 1], ['56°', 100, 1], ['60°', 85, 1]]
  .map(([name, carry, roll]) => ({ name, carry, roll }));

function loadFixture() {
  const rec = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'fixtures', 'course.json'), 'utf8'));
  return { rec, course: E.prepareCourse(rec) };
}

function circle(cx, cy, r, n) {
  n = n || 36;
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  pts.push(pts[0]);
  return pts;
}
function box(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]; }

/* builds a course record from shapes in metres and prepares it like the app does */
function build(shapes) {
  let id = 1;
  const features = shapes.map(s => {
    const f = { t: s.t, id: 'w' + id++, tags: s.tags || {} };
    if (s.line) f.line = s.line.map(ll);
    else if (s.pt) f.pt = ll(s.pt);
    else { f.outer = [s.ring.map(ll)]; f.inner = []; }
    return f;
  });
  const rec = { id: 'synthetic', name: 'Synthetic', center: CENTER, features };
  return E.prepareCourse(rec);
}

module.exports = { E, BAG, CENTER, proj, ll, loadFixture, circle, box, build };
