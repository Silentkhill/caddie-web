/* cAddIe engine
   Geometry, OpenStreetMap course parsing, expected-strokes model and the
   shot-pattern optimizer behind the caddie. Internal units are metres,
   anything shown to the golfer is converted to yards. */
(function (root) {
  'use strict';
  const YD = 1.09361, M = 1 / 1.09361;

  /* ---------- vector helpers ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  const len = a => Math.hypot(a[0], a[1]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
  const right = d => [d[1], -d[0]];
  const bearing = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 360) % 360;

  function makeProjector(lat0, lon0) {
    const kx = Math.cos(lat0 * Math.PI / 180) * 111320, ky = 110540;
    return {
      xy: (lat, lon) => [(lon - lon0) * kx, (lat - lat0) * ky],
      ll: (x, y) => [lat0 + y / ky, lon0 + x / kx]
    };
  }

  function bboxPts(pts, pad) {
    pad = pad || 0;
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const p of pts) { if (p[0] < a) a = p[0]; if (p[1] < b) b = p[1]; if (p[0] > c) c = p[0]; if (p[1] > d) d = p[1]; }
    return [a - pad, b - pad, c + pad, d + pad];
  }
  const bbHit = (p, bb) => p[0] >= bb[0] && p[0] <= bb[2] && p[1] >= bb[1] && p[1] <= bb[3];
  const bbOverlap = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
  /* bounding box grown by the 2.5 m fringe, kept on the feature after the first use */
  const padBox = f => f.bbFringe || (f.bbFringe = [f.bb[0] - 2.5, f.bb[1] - 2.5, f.bb[2] + 2.5, f.bb[3] + 2.5]);

  function pip(pt, ring) {
    const x = pt[0], y = pt[1]; let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function inFeature(pt, f) {
    if (!f || !f.outer || !bbHit(pt, f.bb)) return false;
    let inside = false;
    for (const r of f.outer) if (pip(pt, r)) { inside = true; break; }
    if (!inside) return false;
    for (const r of f.inner) if (pip(pt, r)) return false;
    return true;
  }
  function segDist(p, a, b) {
    const ab = sub(b, a);
    const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
    return dist(p, add(a, mul(ab, t)));
  }
  function lineDist(p, line) {
    let m = Infinity;
    for (let i = 1; i < line.length; i++) m = Math.min(m, segDist(p, line[i - 1], line[i]));
    return m;
  }
  function featDist(p, f) {
    if (f.line) return lineDist(p, f.line);
    if (inFeature(p, f)) return 0;
    let m = Infinity;
    for (const r of f.outer) m = Math.min(m, lineDist(p, r.concat([r[0]])));
    return m;
  }
  function centroid(ring) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
      a += f; cx += (ring[j][0] + ring[i][0]) * f; cy += (ring[j][1] + ring[i][1]) * f;
    }
    if (Math.abs(a) < 1e-9) {
      let sx = 0, sy = 0; ring.forEach(p => { sx += p[0]; sy += p[1]; });
      return [sx / ring.length, sy / ring.length];
    }
    a *= 0.5; return [cx / (6 * a), cy / (6 * a)];
  }
  function ringArea(r) {
    let a = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
    return Math.abs(a / 2);
  }

  /* ---------- polylines ---------- */
  function lineLength(line) { let s = 0; for (let i = 1; i < line.length; i++) s += dist(line[i - 1], line[i]); return s; }
  function pointAt(line, s) {
    if (s <= 0) return { p: line[0], dir: unit(sub(line[1], line[0])) };
    let acc = 0;
    for (let i = 1; i < line.length; i++) {
      const L = dist(line[i - 1], line[i]);
      if (acc + L >= s) {
        const d = unit(sub(line[i], line[i - 1]));
        return { p: add(line[i - 1], mul(d, s - acc)), dir: d };
      }
      acc += L;
    }
    const n = line.length;
    const d = unit(sub(line[n - 1], line[n - 2]));
    return { p: add(line[n - 1], mul(d, s - acc)), dir: d };
  }
  function projectOnLine(p, line) {
    let best = { s: 0, d: Infinity }, acc = 0;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], ab = sub(b, a), L = len(ab);
      const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (L * L || 1)));
      const q = add(a, mul(ab, t)), d = dist(p, q);
      if (d < best.d) best = { s: acc + t * L, d };
      acc += L;
    }
    return best;
  }

  /* front and back of green along the line from the golfer to the pin;
     null on the green, where the golfer is already past the front edge */
  function frontBack(O, C, green) {
    if (!green) return null;
    if (inFeature(O, green)) return null;
    const r = sub(C, O), L = len(r), ts = [];
    for (const ring of green.outer) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const q = ring[j], s = sub(ring[i], ring[j]);
        const rxs = r[0] * s[1] - r[1] * s[0];
        if (Math.abs(rxs) < 1e-12) continue;
        const qp = sub(q, O);
        const t = (qp[0] * s[1] - qp[1] * s[0]) / rxs;
        const u = (qp[0] * r[1] - qp[1] * r[0]) / rxs;
        if (u >= 0 && u <= 1 && t > 0) ts.push(t);
      }
    }
    if (!ts.length) return null;
    return { front: Math.min(...ts) * L, back: Math.max(...ts) * L };
  }

  /* ---------- OpenStreetMap parsing ---------- */
  function typeOf(tg) {
    const g = tg.golf;
    if (g) {
      if (g === 'green') return 'green';
      if (g === 'fairway') return 'fairway';
      if (g === 'bunker') return 'bunker';
      if (g === 'tee') return 'tee';
      if (g === 'hole') return 'hole';
      if (g === 'pin') return 'pin';
      if (/water_hazard|penalty_area/.test(g)) return 'water';
      if (g === 'rough') return 'rough';
      if (g === 'out_of_bounds') return 'oob';
      if (g === 'cartpath' || g === 'path') return 'path';
      return null;
    }
    if (tg.leisure === 'golf_course') return 'course';
    if (tg.natural === 'water' || tg.water || tg.natural === 'wetland' || tg.landuse === 'reservoir' || tg.landuse === 'basin') return 'water';
    if (tg.waterway && /^(stream|river|ditch|drain|canal)$/.test(tg.waterway)) return 'stream';
    if (tg.natural === 'wood' || tg.landuse === 'forest' || tg.natural === 'scrub') return 'woods';
    if (tg.natural === 'sand') return 'bunker';
    return null;
  }
  const KEEP = ['name', 'ref', 'par', 'handicap', 'dist', 'waterway', 'width'];
  function pickTags(tg) { const o = {}; KEEP.forEach(k => { if (tg[k] != null) o[k] = tg[k]; }); return o; }
  const geo = g => (g || []).filter(Boolean).map(p => [+p.lat.toFixed(7), +p.lon.toFixed(7)]);
  const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;

  function joinWays(ways) {
    const rings = [], pool = ways.map(w => w.slice());
    while (pool.length) {
      let cur = pool.shift(), changed = true;
      while (changed && !same(cur[0], cur[cur.length - 1])) {
        changed = false;
        for (let i = 0; i < pool.length; i++) {
          const w = pool[i], a = cur[cur.length - 1], b = cur[0];
          if (same(a, w[0])) cur = cur.concat(w.slice(1));
          else if (same(a, w[w.length - 1])) cur = cur.concat(w.slice(0, -1).reverse());
          else if (same(b, w[w.length - 1])) cur = w.slice(0, -1).concat(cur);
          else if (same(b, w[0])) cur = w.slice(1).reverse().concat(cur);
          else continue;
          pool.splice(i, 1); changed = true; break;
        }
      }
      rings.push(cur);
    }
    return rings;
  }

  function parseOverpass(json) {
    const out = [], seen = new Set();
    for (const el of (json.elements || [])) {
      const tg = el.tags || {}, t = typeOf(tg);
      if (!t) continue;
      const id = el.type[0] + el.id;
      if (seen.has(id)) continue; seen.add(id);
      if (el.type === 'node') {
        if (t === 'pin') out.push({ t, id, pt: [el.lat, el.lon], tags: pickTags(tg) });
      } else if (el.type === 'way') {
        const g = geo(el.geometry);
        if (g.length < 2) continue;
        if (t === 'hole' || t === 'stream' || t === 'path') out.push({ t, id, line: g, tags: pickTags(tg) });
        else if (g.length >= 4) out.push({ t, id, outer: [g], inner: [], tags: pickTags(tg) });
      } else if (el.type === 'relation') {
        const ow = [], iw = [];
        for (const m of (el.members || [])) {
          if (m.type !== 'way' || !m.geometry) continue;
          const g = geo(m.geometry);
          if (g.length >= 2) (m.role === 'inner' ? iw : ow).push(g);
        }
        const outer = joinWays(ow).filter(r => r.length >= 4);
        if (!outer.length) continue;
        out.push({ t, id, outer, inner: joinWays(iw).filter(r => r.length >= 4), tags: pickTags(tg) });
      }
    }
    return out;
  }

  /* ---------- course preparation ---------- */
  function prepareCourse(rec) {
    const proj = makeProjector(rec.center[0], rec.center[1]);
    const X = ll => proj.xy(ll[0], ll[1]);
    const feats = rec.features.map(f => {
      const g = { t: f.t, id: f.id, tags: f.tags || {} };
      if (f.line) {
        g.line = f.line.map(X);
        g.w = f.t === 'stream' ? (parseFloat(g.tags.width) || (g.tags.waterway === 'river' ? 8 : 2.5)) : 0;
        g.bb = bboxPts(g.line, g.w + 2);
      } else if (f.pt) {
        g.pt = X(f.pt);
      } else {
        g.outer = f.outer.map(r => r.map(X));
        g.inner = (f.inner || []).map(r => r.map(X));
        g.bb = bboxPts([].concat(...g.outer));
        g.area = g.outer.reduce((s, r) => s + ringArea(r), 0);
      }
      return g;
    });
    const boundary = feats.find(f => f.t === 'course' && f.outer) || null;
    const greens = feats.filter(f => f.t === 'green');
    const tees = feats.filter(f => f.t === 'tee');
    const pins = feats.filter(f => f.t === 'pin');
    const nearest = (p, list) => {
      let best = null, bd = Infinity;
      for (const f of list) { const d = featDist(p, f); if (d < bd) { bd = d; best = f; } }
      return { f: best, d: bd };
    };

    const holes = feats.filter(f => f.t === 'hole' && f.line && f.line.length >= 2).map(h => {
      let line = h.line.slice();
      const a = nearest(line[0], greens), b = nearest(line[line.length - 1], greens);
      if (a.f && b.f && a.d < b.d) line.reverse();
      const gN = nearest(line[line.length - 1], greens);
      const green = gN.f && gN.d < 45 ? gN.f : null;
      const gc = green ? centroid(green.outer[0]) : line[line.length - 1];
      const pinNode = green ? pins.find(p => inFeature(p.pt, green)) : null;
      const teeBoxes = tees.filter(t => featDist(line[0], t) < 70);
      const L = lineLength(line);
      const n = parseInt(h.tags.ref, 10);
      let par = parseInt(h.tags.par, 10);
      if (!par) par = L * YD < 250 ? 3 : L * YD < 480 ? 4 : 5;
      const corr = bboxPts(line.concat(green ? green.outer[0] : []), 150);
      const local = feats.filter(f => f !== h && f.bb && bbOverlap(f.bb, corr) && f.t !== 'course' && f.t !== 'hole');
      /* woods polygons that swallow the tee or green are mapping artefacts for our purposes */
      const sane = local.filter(f => !(f.t === 'woods' && (inFeature(line[0], f) || inFeature(gc, f))));
      return {
        id: h.id, n: isNaN(n) ? null : n, name: h.tags.name || '', par, hcp: parseInt(h.tags.handicap, 10) || null,
        line, length: L, tee: line[0], green, greenCentre: gc,
        pin: pinNode ? pinNode.pt : gc, teeBoxes, feats: sane,
        otherGreens: sane.filter(f => f.t === 'green' && f !== green)
      };
    }).sort((p, q) => (p.n || 99) - (q.n || 99));

    return { id: rec.id, name: rec.name, proj, feats, boundary, holes, greens, counts: countFeats(feats) };
  }
  function countFeats(feats) {
    const c = {};
    feats.forEach(f => { c[f.t] = (c[f.t] || 0) + 1; });
    return c;
  }

  /* ---------- lie classification ---------- */
  function holeContext(course, hole, pin, hcp) {
    const F = t => hole.feats.filter(f => f.t === t);
    return {
      pin: pin || hole.pin, green: hole.green, hcp: hcp == null ? 10 : hcp,
      water: F('water').concat(F('stream')), oob: F('oob'), bunkers: F('bunker'), fairways: F('fairway'),
      tees: F('tee'), woods: F('woods'), otherGreens: hole.otherGreens, boundary: course.boundary
    };
  }
  function classify(P, ctx) {
    for (const f of ctx.water) {
      if (f.line) { if (bbHit(P, f.bb) && lineDist(P, f.line) < f.w) return 'water'; }
      else if (inFeature(P, f)) return 'water';
    }
    for (const f of ctx.oob) if (inFeature(P, f)) return 'ob';
    if (ctx.boundary && !inFeature(P, ctx.boundary) && featDist(P, ctx.boundary) > 8) return 'ob';
    if (ctx.green && inFeature(P, ctx.green)) return 'green';
    for (const f of ctx.bunkers) if (inFeature(P, f)) return 'bunker';
    for (const f of ctx.fairways) if (inFeature(P, f)) return 'fairway';
    for (const f of ctx.tees) if (inFeature(P, f)) return 'fairway';
    for (const f of ctx.otherGreens) if (inFeature(P, f)) return 'rough';
    for (const f of ctx.woods) if (inFeature(P, f)) return 'woods';
    return 'rough';
  }

  /* ---------- expected strokes ----------
     PGA Tour baseline: average strokes to hole out by distance and lie, from Mark Broadie,
     Every Shot Counts (Gotham Books, 2014), built on ShotLink data. The book was not available here;
     the values were checked against tables that reproduce it, which agree at 100 yd (fairway 2.80,
     rough 3.02, sand 3.23, recovery 3.80), sand 20 yd 2.53, and putts at 2, 3, 4, 5, 6, 8, 10, 20,
     30 and 60 ft: https://github.com/shottogolf/strokes-gained , https://whygolf.com/pages/strokes-gained-calculator ,
     https://gscaddie.com/guides/strokes-gained-simulator-golf , https://strokesgain.com/strokes-gained-putting-calculator
     Distances in yards, green in feet. Shorter than the first row uses the first row. */
  const FW = [[20, 2.40], [40, 2.60], [60, 2.70], [80, 2.75], [100, 2.80], [120, 2.85], [140, 2.91], [160, 2.98], [180, 3.08], [200, 3.19],
    [220, 3.32], [240, 3.45], [260, 3.58], [280, 3.69], [300, 3.78], [320, 3.84], [340, 3.88], [360, 3.95], [380, 4.03], [400, 4.11],
    [420, 4.15], [440, 4.20], [460, 4.29], [480, 4.40], [500, 4.53]];
  const ROUGH = [[20, 2.59], [40, 2.78], [60, 2.91], [80, 2.96], [100, 3.02], [120, 3.08], [140, 3.15], [160, 3.23], [180, 3.31], [200, 3.42],
    [220, 3.53], [240, 3.64], [260, 3.74], [280, 3.83], [300, 3.90], [320, 3.95], [340, 4.02], [360, 4.11], [380, 4.21], [400, 4.30],
    [420, 4.34], [440, 4.39], [460, 4.48], [480, 4.59], [500, 4.72]];
  const SAND = [[20, 2.53], [40, 2.82], [60, 3.15], [80, 3.24], [100, 3.23], [120, 3.21], [140, 3.22], [160, 3.28], [180, 3.40], [200, 3.55],
    [220, 3.70], [240, 3.84], [260, 3.93], [280, 4.00], [300, 4.04]];
  const RECOVERY = [[100, 3.80], [120, 3.78], [140, 3.80], [160, 3.81], [180, 3.82], [200, 3.87], [220, 3.92], [240, 3.97], [260, 4.03],
    [280, 4.10], [300, 4.20], [320, 4.31], [340, 4.44], [360, 4.56], [380, 4.66], [400, 4.75]];
  const GREEN = [[1, 1.0], [2, 1.01], [3, 1.04], [4, 1.13], [5, 1.23], [6, 1.34], [7, 1.42], [8, 1.50], [9, 1.56], [10, 1.61], [15, 1.78],
    [20, 1.87], [30, 1.98], [40, 2.06], [50, 2.14], [60, 2.21], [90, 2.40]];
  function interp(t, x) {
    if (x <= t[0][0]) return t[0][1];
    for (let i = 1; i < t.length; i++) {
      if (x <= t[i][0]) { const [x0, y0] = t[i - 1], [x1, y1] = t[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
    }
    const n = t.length, [x0, y0] = t[n - 2], [x1, y1] = t[n - 1];
    return y1 + (y1 - y0) * (x - x1) / (x1 - x0);
  }
  function rawBaseline(d, lie) {
    switch (lie) {
      case 'green': return d * 3 < 0.6 ? 0 : interp(GREEN, d * 3);
      case 'bunker': return d <= 300 ? interp(SAND, d) : interp(ROUGH, d) + 0.14; /* past the table: the gap at 300 yd */
      case 'woods': return d >= 100 ? interp(RECOVERY, d) : interp(ROUGH, d) + 0.78; /* the gap at 100 yd */
      case 'rough': return interp(ROUGH, d);
      default: return interp(FW, d);
    }
  }
  /* From the tour baseline to a golfer's handicap: every shot's worth past holing out grows by the same share.
     A scratch golfer averages about 2.5 strokes a round more than a tour player (2.25 in GolfWRX's analysis,
     about 2.6 in MyGolfSpy's: https://www.golfwrx.com/386250/the-statistical-differences-between-a-scratch-golfer-and-pga-tour-player/ ,
     https://mygolfspy.com/news-opinion/pro-vs-scratch-golfer-suprising-stats-that-highlight-the-skill-gap/ ),
     and a handicap index adds about one stroke a round per point. A tour round is about 53.5 strokes past
     holing out on every hole (71.5 minus 18). */
  const TOUR_ROUND = 53.5, SCRATCH_GAP = 2.5;
  const scaleH = (e, hcp) => (e < 1 ? e : 1 + (e - 1) * (1 + (SCRATCH_GAP + hcp) / TOUR_ROUND));
  /* expected strokes to hole out from a distance in yards and a lie, for a given handicap */
  function baselineYd(d, lie, hcp) { return scaleH(rawBaseline(d, lie), hcp); }
  function puttBaseline(ft, hcp) { return scaleH(ft < 0.6 ? 0 : interp(GREEN, ft), hcp); }
  function expected(P, lie, ctx) {
    const d = dist(P, ctx.pin) * YD;
    let e = rawBaseline(d, lie);
    /* the box test skips the slower edge distance for spots well clear of the green */
    if ((lie === 'fairway' || lie === 'rough') && ctx.green && d < 40 && bbHit(P, padBox(ctx.green)) && featDist(P, ctx.green) < 2.5) {
      e = Math.min(e, interp(GREEN, d * 3) + 0.12); /* fringe: can putt */
    }
    return scaleH(e, ctx.hcp);
  }

  /* ---------- shot pattern ---------- */
  function dispersion(yards, hcp, isWood, partial) {
    const kl = (0.032 + 0.0022 * hcp) * (isWood ? 1.2 : 1);
    const kd = (0.035 + 0.0018 * hcp) * (partial ? 1.5 : 1);
    return { lat: Math.max(3, kl * yards) * M, dist: Math.max(3, kd * yards) * M };
  }
  /* blend the handicap model with a golfer's measured pattern for one club */
  function personalSd(base, yards, pp) {
    if (!pp || !(pp.w > 0)) return { sd: base, bias: 0, used: false };
    const w = Math.min(0.75, pp.w);
    const lat = Math.max(3, pp.latPct * yards) * M, dd = Math.max(3, pp.distPct * yards) * M;
    return { sd: { lat: (1 - w) * base.lat + w * lat, dist: (1 - w) * base.dist + w * dd }, bias: w * (pp.biasPct || 0) * yards * M, used: true };
  }
  function makeNormals(n, seed) {
    let s = seed >>> 0;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
    const a = new Float64Array(n), b = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const u = rnd(), v = rnd(), R = Math.sqrt(-2 * Math.log(u));
      a[i] = R * Math.cos(2 * Math.PI * v); b[i] = R * Math.sin(2 * Math.PI * v);
    }
    return [a, b];
  }
  const Z = makeNormals(260, 20260424);

  function evalShot(O, A, ctx, o) {
    const v = sub(A, O), D = len(v), d = unit(v), r = right(d);
    const N = Z[0].length;
    let sum = 0, wet = 0, sandy = 0, onGreen = 0, fair = 0, trees = 0;
    for (let i = 0; i < N; i++) {
      const along = D + Z[0][i] * o.sdDist, lat = Z[1][i] * o.sdLat + o.drift;
      const P = add(O, add(mul(d, along), mul(r, lat)));
      let lie = classify(P, ctx);
      if (o.carryFrac < 1 && lie !== 'water') {
        const C = add(O, add(mul(d, along * o.carryFrac), mul(r, lat * o.carryFrac)));
        if (classify(C, ctx) === 'water') lie = 'water';
      }
      let e;
      if (lie === 'water') { e = 1 + expected(P, 'rough', ctx) + 0.05; wet++; }
      else if (lie === 'ob') { e = 1 + o.eOrigin; wet++; }
      else { e = expected(P, lie, ctx); if (lie === 'bunker') sandy++; if (lie === 'green') onGreen++; if (lie === 'fairway') fair++; if (lie === 'woods') trees++; }
      sum += e;
    }
    return { e: 1 + sum / N, pWet: wet / N, pSand: sandy / N, pGreen: onGreen / N, pFair: fair / N, pWoods: trees / N };
  }

  /* Share of the yardage a straight head or tail wind adds (+) or takes off (-), by the wind
     along the shot in km/h (positive is behind the golfer). Curves fitted to TrackMan University's
     wind table for a 140 yd shot, as reproduced by GolfLink
     (https://www.golflink.com/instruction/prepare-for-wind): 10 mph into costs 11.9 yd, 10 mph behind
     adds 7.7 yd, 25 mph into costs 38.4 yd, 25 mph behind adds 12.5 yd. Headwind losses grow faster
     than the wind; tailwind gains level off, so the tailwind curve is held at its peak past 42 km/h. */
  function windFrac(along) {
    const v = Math.min(Math.abs(along), 70);
    if (along < 0) return 0.004268 * v + 0.0000634 * v * v;
    const t = Math.min(v, 42.4);
    return -(0.004204 * t - 0.0000496 * t * t);
  }

  /* plays-like: wind (fitted to TrackMan data, above), temperature and elevation (rules of thumb) */
  function playsLike(rawYd, shotBearing, env) {
    const out = { raw: rawYd, wind: 0, temp: 0, elev: 0, drift: 0, plays: rawYd, head: 0, cross: 0 };
    if (!env) return out;
    if (env.wind && env.wind.kmh > 0) {
      const toward = (env.wind.dir + 180) % 360;
      const diff = (toward - shotBearing) * Math.PI / 180;
      const along = Math.cos(diff) * env.wind.kmh, cross = Math.sin(diff) * env.wind.kmh;
      out.head = -along; out.cross = cross;
      out.wind = rawYd * windFrac(along);
      out.drift = cross * 0.0035 * rawYd;
    }
    if (env.tempC != null) out.temp = rawYd * (21 - env.tempC) * 0.0015;
    if (env.elevO != null && env.elevT != null) out.elev = (env.elevT - env.elevO) * YD;
    out.plays = rawYd + out.wind + out.temp + out.elev;
    return out;
  }

  function clubFor(yds, bag, useTotal, allowDriver) {
    const clubs = bag.filter(c => allowDriver || !/driver/i.test(c.name));
    let best = null, bd = Infinity;
    for (const c of clubs) {
      const v = useTotal ? c.carry + c.roll : c.carry;
      const d = Math.abs(v - yds);
      if (d < bd) { bd = d; best = c; }
    }
    const shortest = clubs.reduce((m, c) => (c.carry < m.carry ? c : m), clubs[0]);
    const partial = !useTotal && yds < shortest.carry - 8;
    return { club: partial ? shortest : best, partial };
  }

  /* ---------- the caddie ---------- */
  function plan(O, ctx, hole, bag, hcp, env, personal) {
    const lieO = classify(O, ctx);
    const onTee = dist(O, hole.tee) < 25 || lieO === 'fairway' && hole.teeBoxes.some(t => inFeature(O, t));
    const eOrigin = expected(O, lieO === 'water' ? 'rough' : lieO, ctx);
    const usable = bag.filter(c => onTee || !/driver/i.test(c.name));
    const maxCarry = Math.max(...usable.map(c => c.carry));
    const dPin = dist(O, ctx.pin) * YD;
    const base = { lieO, onTee, eOrigin, dPin };
    if (lieO === 'green') return Object.assign(base, { kind: 'putt' });
    if (dPin <= maxCarry + 12) return Object.assign(base, planApproach(O, ctx, usable, hcp, env, eOrigin, onTee, personal));
    return Object.assign(base, planPositional(O, ctx, hole, usable, hcp, env, eOrigin, personal));
  }

  function planApproach(O, ctx, bag, hcp, env, eOrigin, onTee, personal) {
    const pin = ctx.pin, d = unit(sub(pin, O)), r = right(d);
    const maxCarry = Math.max(...bag.map(c => c.carry));
    const shortest = Math.min(...bag.map(c => c.carry));
    let best = null, flag = null;
    const run = (al, la) => {
      const A = add(pin, add(mul(d, al * M), mul(r, la * M)));
      const raw = dist(O, A) * YD;
      if (raw < 4) return null;
      const pl = playsLike(raw, bearing(O, A), env);
      if (pl.plays > maxCarry + 6) return null;
      const partial = pl.plays < shortest - 8;
      const yds = Math.max(pl.plays, 15);
      const cl = clubFor(pl.plays, bag, false, onTee).club;
      const ps = personalSd(dispersion(yds, hcp, false, partial), yds, partial || !personal ? null : personal(cl.name));
      const sd = ps.sd;
      const res = evalShot(O, A, ctx, { sdLat: sd.lat, sdDist: sd.dist, drift: pl.drift * M + ps.bias, carryFrac: 1, eOrigin });
      return Object.assign(res, { A, al, la, pl, sd, personal: ps.used, biasYd: ps.bias * YD });
    };
    /* search around the aim that cancels wind drift and the golfer's lean, so a strong crosswind
       does not push the best aim past the edge of the grid */
    flag = run(0, 0);
    const off = flag ? -3 * Math.round((flag.pl.drift + flag.biasYd) / 3) : 0;
    const cands = [];
    for (let al = -18; al <= 18; al += 3) for (let la = off - 24; la <= off + 24; la += 3) cands.push([al, la]);
    const all = cands.map(([al, la]) => run(al, la)).filter(Boolean);
    if (all.length) {
      const min = Math.min(...all.map(x => x.e));
      best = all.filter(x => x.e <= min + 0.006).sort((p, q) => Math.hypot(p.al, p.la - off) - Math.hypot(q.al, q.la - off))[0];
    }
    if (!best) best = flag;
    if (!best) return { kind: 'none' };
    const pick = clubFor(best.pl.plays, bag, false, onTee);
    return { kind: 'approach', best, flag, club: pick.club, partial: pick.partial };
  }

  function planPositional(O, ctx, hole, bag, hcp, env, eOrigin, personal) {
    env = env ? Object.assign({}, env, { elevO: null, elevT: null }) : null; /* pin elevation does not apply to a layup */
    const pr = projectOnLine(O, hole.line);
    const remain = (hole.length - pr.s) * YD;
    let clubs = bag.filter(c => c.carry >= 100 && c.carry + c.roll <= remain - 15);
    if (!clubs.length) clubs = [bag.reduce((m, c) => (c.carry > m.carry ? c : m), bag[0])];
    const results = [];
    for (const c of clubs) {
      const total = c.carry + c.roll;
      const probe = pointAt(hole.line, pr.s + total * M);
      const pl = playsLike(total, bearing(O, probe.p), env);
      const phys = total * total / Math.max(60, pl.plays); /* plays longer means the ball goes shorter */
      const basePt = pointAt(hole.line, pr.s + phys * M);
      const rr = right(unit(sub(basePt.p, O))); /* across the shot, not across the hole line, which can bend here */
      const ps = personalSd(dispersion(total, hcp, /driver|wood|hybrid/i.test(c.name), false), total, personal ? personal(c.name) : null);
      const sd = ps.sd;
      /* Aims are searched so the ball finishes around the middle of the fairway, since the mapped hole line can run
         along one edge; wind drift and the golfer's lean move the finish off the aim. The search widens while the
         best aim sits at its edge. */
      const shiftYd = pl.drift + ps.bias * YD;
      const mid = fairwayMid(basePt.p, rr, ctx, 30), c0 = 4 * Math.round(((mid == null ? 0 : mid) - shiftYd) / 4);
      const seen = new Map();
      const at = la => {
        if (!seen.has(la)) {
          const A = add(basePt.p, mul(rr, la * M));
          const res = evalShot(O, A, ctx, { sdLat: sd.lat, sdDist: sd.dist, drift: pl.drift * M + ps.bias, carryFrac: c.carry / total, eOrigin });
          seen.set(la, Object.assign(res, { A, la, pl, sd, club: c, phys, centre: basePt.p, personal: ps.used, biasYd: ps.bias * YD, shiftYd }));
        }
        return seen.get(la);
      };
      let lo = c0 - 40, hi = c0 + 40, pick;
      for (;;) {
        for (let la = lo; la <= hi; la += 4) at(la);
        const all = [...seen.values()], min = Math.min(...all.map(x => x.e));
        pick = all.filter(x => x.e <= min + 0.006).sort((p, q) => Math.abs(p.la - c0) - Math.abs(q.la - c0))[0];
        if (pick.la <= lo && lo > -AIM_MAX) lo -= 20;
        else if (pick.la >= hi && hi < AIM_MAX) hi += 20;
        else break;
      }
      /* Where the ball finishes on average, and where that is across the fairway, measured square to the shot
         (not to the hole line, which can bend there). fin is yards right (+) or left (-) of the fairway middle,
         null when no fairway is mapped across the finish; finLine is the same from the hole line. */
      const sDir = unit(sub(pick.A, O)), F = add(pick.A, mul(right(sDir), shiftYd * M));
      const fd = unit(sub(F, O)), fm = fairwayMid(F, right(fd), ctx, 15); /* only a fairway under or beside the finish */
      pick.F = F;
      pick.fin = fm == null ? null : Math.round(-fm);
      pick.finLine = Math.round(pick.la + shiftYd);
      results.push(pick);
    }
    results.sort((a, b) => a.e - b.e);
    const best = safestOfTie(results);
    return { kind: 'positional', best, byClub: results, club: best.club, safer: best !== results[0] };
  }

  /* Clubs that score within TIE strokes of each other are a tie: the model and the map are not that exact.
     On a tie, take the club that finds water or out of bounds clearly less often. */
  const TIE = 0.035, AIM_MAX = 100;
  function safestOfTie(results) {
    const top = results[0];
    const safer = results.filter(x => x.e - top.e < TIE && x.pWet <= top.pWet - 0.03).sort((p, q) => p.pWet - q.pWet || p.e - q.e);
    return safer[0] || top;
  }

  /* Yards from point p, along unit vector r (positive right), to the middle of the fairway there: the fairway
     under p, else the nearest one within 70 yd (or maxGap yd). Null when none is mapped across that line. */
  function fairwayMid(p, r, ctx, maxGap) {
    const offs = [], lies = [];
    for (let o = -70; o <= 70; o += 2) { offs.push(o); lies.push(classify(add(p, mul(r, o * M)), ctx) === 'fairway'); }
    const runs = []; let st = -1;
    for (let i = 0; i <= lies.length; i++) {
      if (i < lies.length && lies[i]) { if (st < 0) st = i; }
      else if (st >= 0) { runs.push([offs[st], offs[i - 1]]); st = -1; }
    }
    if (!runs.length) return null;
    const gap = rn => (rn[0] <= 0 && rn[1] >= 0 ? 0 : Math.min(Math.abs(rn[0]), Math.abs(rn[1])));
    const rn = runs.sort((a, b) => gap(a) - gap(b))[0];
    if (maxGap != null && gap(rn) > maxGap) return null;
    return (rn[0] + rn[1]) / 2;
  }

  /* Shot log: yards left to the pin before the next shot, and the club that suits it.
     lenYd: tee to pin along the hole. shots: logged shots in order, each { end, club, fromYd } where fromYd is
     the yards to the pin from the GPS spot it was hit from, or null. nowYd: yards to the pin from a spot saved
     for the next shot, or null. Each shot without a spot is taken to go its club's full distance (carry plus
     roll) along the hole; out of bounds replays from the same spot; the green or the hole ends the estimate.
     Returns { yd, est, club }: est is true when the yards come from bag distances, not a GPS spot. */
  function nextShot(lenYd, par, shots, bag, nowYd) {
    let yd = lenYd, est = false, fromTee = true;
    for (const s of shots) {
      if (s.fromYd != null) { yd = s.fromYd; est = false; }
      if (s.end === 'green' || s.end === 'holed') return { yd: null, est: false, club: null };
      if (s.end === 'ob') continue;
      fromTee = false;
      const c = s.club && bag.find(b => b.name === s.club);
      if (!c) { yd = null; break; }
      yd = Math.abs(yd - (c.carry + c.roll)); est = true;
    }
    if (nowYd != null) { yd = nowYd; est = false; fromTee = false; }
    if (yd == null) return { yd: null, est: false, club: null };
    yd = Math.round(yd);
    const first = fromTee;
    const noDriver = bag.filter(c => !/driver/i.test(c.name));
    const reach = Math.max(...noDriver.map(c => c.carry));
    let club;
    if (first && par > 3) club = clubFor(yd, bag, true, true).club;            /* tee shot on a par 4 or 5: by total distance */
    else if (!first && yd > reach + 12) club = clubFor(yd, noDriver, true, false).club; /* out of reach: the longest useful club */
    else club = clubFor(yd, bag, false, first).club;                           /* to the green: by carry */
    return { yd, est, club: club ? club.name : null };
  }

  /* fairway width and gap between trouble, sampled across the hole */
  function fairwayProfile(hole, ctx, fromYd, toYd) {
    const out = [];
    const end = Math.min(toYd, hole.length * YD - 40);
    for (let s = fromYd; s <= end; s += 10) {
      const { p, dir } = pointAt(hole.line, s * M), r = right(dir);
      const offs = [], lies = [];
      for (let o = -70; o <= 70; o += 2) { offs.push(o); lies.push(classify(add(p, mul(r, o * M)), ctx)); }
      const runs = (ok) => {
        const rs = []; let st = -1;
        for (let i = 0; i <= lies.length; i++) {
          const good = i < lies.length && ok(lies[i]);
          if (good && st < 0) st = i;
          if (!good && st >= 0) { rs.push([st, i - 1]); st = -1; }
        }
        return rs;
      };
      const fw = runs(l => l === 'fairway').sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
      const mid = offs.indexOf(0);
      const safeRuns = runs(l => l !== 'water' && l !== 'ob' && l !== 'woods');
      let safe = safeRuns.find(rn => rn[0] <= mid && rn[1] >= mid) || safeRuns.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
      out.push({
        s, fw: fw ? (fw[1] - fw[0] + 1) * 2 : 0, fwCentre: fw ? (offs[fw[0]] + offs[fw[1]]) / 2 : null,
        safe: safe ? (safe[1] - safe[0] + 1) * 2 : 0, safeCapped: safe ? (safe[0] === 0 || safe[1] === lies.length - 1) : false
      });
    }
    return out;
  }
  function widestWindow(profile, maxYd) {
    let best = null, lo = Infinity, hi = 0;
    for (let i = 1; i < profile.length - 1; i++) {
      if (profile[i].s > maxYd + 10) break;
      if (profile[i].s < maxYd - 70) continue;
      const w = (profile[i - 1].fw + profile[i].fw + profile[i + 1].fw) / 3;
      lo = Math.min(lo, w); hi = Math.max(hi, w);
      if (!best || w > best.w) best = { w, s: profile[i].s, from: profile[i - 1].s, to: profile[i + 1].s, centre: profile[i].fwCentre };
    }
    if (!best || best.w <= 0) return null;
    best.uniform = hi - lo < 6;
    return best;
  }

  /* where the trouble sits around the green, relative to the line of play */
  function greenNotes(hole, ctx, fromPt) {
    if (!hole.green) return [];
    const gc = hole.greenCentre, d = unit(sub(gc, fromPt)), r = right(d);
    const notes = [];
    const scan = (list, label) => {
      for (const f of list) {
        const edge = f.line ? f.line : f.outer[0].concat([f.outer[0][0]]);
        let best = null, bd = Infinity;
        for (const g of hole.green.outer[0]) {
          for (let i = 1; i < edge.length; i++) {
            const a = edge[i - 1], ab = sub(edge[i], a);
            const t = Math.max(0, Math.min(1, dot(sub(g, a), ab) / (dot(ab, ab) || 1)));
            const q = add(a, mul(ab, t)), dd = dist(g, q);
            if (dd < bd) { bd = dd; best = q; }
          }
        }
        if (bd > 16) continue;
        const v = sub(best, gc), a = dot(v, d), l = dot(v, r);
        const side = [];
        if (a < -8) side.push('short'); else if (a > 8) side.push('long');
        if (l < -6) side.push('left'); else if (l > 6) side.push('right');
        notes.push({ label, side: side.join(' ') || 'beside', near: bd });
      }
    };
    scan(ctx.water, 'Water');
    scan(ctx.bunkers, 'Bunker');
    const merged = {};
    notes.forEach(n => { const k = n.label + '|' + n.side; if (!merged[k]) merged[k] = n; });
    return Object.values(merged).sort((a, b) => (a.label === 'Water' ? -1 : 1) - (b.label === 'Water' ? -1 : 1));
  }

  const api = {
    YD, M, sub, add, mul, dist, unit, right, dot, bearing, makeProjector, parseOverpass, prepareCourse,
    holeContext, classify, expected, baselineYd, puttBaseline, plan, playsLike, clubFor, frontBack, pointAt, projectOnLine,
    lineLength, lineDist, featDist, inFeature, centroid, fairwayProfile, widestWindow, greenNotes, dispersion, safestOfTie, fairwayMid, TIE, nextShot
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CaddieEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
