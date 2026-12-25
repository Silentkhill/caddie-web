const test = require('node:test');
const assert = require('node:assert/strict');
const { E, BAG, loadFixture, circle, box, build } = require('./kit.js');

const YD = E.YD;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' expected ' + b + ' within ' + tol + ', got ' + a);

test('fixture course loads with three holes, pars and lengths', () => {
  const { course } = loadFixture();
  assert.equal(course.holes.length, 3);
  assert.deepEqual(course.holes.map(h => h.n), [1, 2, 3]);
  assert.deepEqual(course.holes.map(h => h.par), [4, 5, 3]);
  assert.deepEqual(course.holes.map(h => Math.round(h.length * YD)), [406, 499, 167]);
  course.holes.forEach(h => {
    assert.ok(h.green, 'hole ' + h.n + ' has a green');
    assert.ok(E.inFeature(h.pin, h.green), 'hole ' + h.n + ' pin sits on its green');
    assert.ok(h.teeBoxes.length >= 1, 'hole ' + h.n + ' has a tee box');
  });
});

test('hole lines run from the tee to the green', () => {
  const { course } = loadFixture();
  course.holes.forEach(h => {
    assert.ok(h.teeBoxes.some(t => E.featDist(h.tee, t) < 5), 'hole ' + h.n + ' starts at its tee');
    assert.ok(E.featDist(h.line[h.line.length - 1], h.green) < 1, 'hole ' + h.n + ' ends on its green');
    assert.ok(E.dist(h.tee, h.pin) > E.dist(h.line[h.line.length - 1], h.pin), 'hole ' + h.n + ' tee is the far end');
  });
});

test('hole lines drawn from green to tee are turned around', () => {
  const { rec, course } = loadFixture();
  const flipped = JSON.parse(JSON.stringify(rec));
  flipped.features.filter(f => f.t === 'hole').forEach(f => f.line.reverse());
  const c2 = E.prepareCourse(flipped);
  assert.equal(c2.holes.length, course.holes.length);
  c2.holes.forEach((h, i) => {
    const o = course.holes[i];
    near(E.dist(h.tee, o.tee), 0, 1e-6, 'hole ' + h.n + ' tee');
    near(h.length, o.length, 1e-6, 'hole ' + h.n + ' length');
    assert.equal(h.green.id, o.green.id, 'hole ' + h.n + ' keeps its own green');
    assert.equal(h.par, o.par);
  });
});

test('a reversed single hole on a made-up course keeps its tee and green', () => {
  const shapes = line => [
    { t: 'hole', line, tags: { ref: '7', par: '4' } },
    { t: 'tee', ring: box(-5, -8, 5, 8) },
    { t: 'green', ring: circle(40, 330, 14) }
  ];
  const fwd = build(shapes([[0, 0], [0, 220], [40, 330]])).holes[0];
  const rev = build(shapes([[40, 330], [0, 220], [0, 0]])).holes[0];
  assert.deepEqual(rev.tee.map(Math.round), [0, 0]);
  assert.deepEqual(rev.line.map(p => p.map(Math.round)), fwd.line.map(p => p.map(Math.round)));
  assert.ok(rev.green, 'green found'); assert.equal(rev.green.t, 'green');
  near(E.bearing(rev.tee, rev.line[1]), 0, 0.01, 'first leg heads north');
});

test('front, centre and back of a round green from straight in front', () => {
  const g = build([
    { t: 'hole', line: [[0, 0], [0, 100]], tags: { ref: '1', par: '3' } },
    { t: 'green', ring: circle(0, 100, 15) }
  ]).holes[0];
  const fb = E.frontBack([0, 0], g.greenCentre, g.green);
  near(fb.front, 85, 0.01, 'front');
  near(fb.back, 115, 0.01, 'back');
  near(E.dist([0, 0], g.greenCentre), 100, 0.5, 'centre');
});

test('front is short of the centre and back is past it on every fixture hole', () => {
  const { course } = loadFixture();
  course.holes.forEach(h => {
    const fb = E.frontBack(h.tee, h.greenCentre, h.green);
    const c = E.dist(h.tee, h.greenCentre);
    assert.ok(fb, 'hole ' + h.n + ' has front and back');
    assert.ok(fb.front < c && c < fb.back, 'hole ' + h.n + ' front < centre < back');
    const depth = (fb.back - fb.front) * YD;
    assert.ok(depth > 20 && depth < 45, 'hole ' + h.n + ' green depth ' + depth.toFixed(1) + ' yd is plausible');
  });
});

test('front and back are measured along the line to the green, also from off to the side', () => {
  const g = build([
    { t: 'hole', line: [[0, 0], [0, 100]], tags: { ref: '1', par: '3' } },
    { t: 'green', ring: circle(0, 100, 15) }
  ]).holes[0];
  const O = [60, 20];
  const fb = E.frontBack(O, g.greenCentre, g.green);
  const c = E.dist(O, g.greenCentre);
  near(fb.front, c - 15, 0.3, 'front');
  near(fb.back, c + 15, 0.3, 'back');
});

/* The yardage row shows Front and Back from frontBack. Standing on the green, the
   golfer is past the front edge, so "Front 0" was wrong, and Back was blank. With
   no front or back to give, the row shows a dash for both, like a hole with no green. */
test('on the green near the pin there is no front or back yardage (hole 3)', () => {
  const { course } = loadFixture();
  const h = course.holes[2];
  const O = E.add(h.pin, [2, 1]);
  assert.ok(E.inFeature(O, h.green), 'standing on the green');
  assert.equal(E.frontBack(O, h.greenCentre, h.green), null);
});

test('no green mapped gives no front or back', () => {
  assert.equal(E.frontBack([0, 0], [0, 100], null), null);
});

/* a par 3 with the pin tucked 9 m from the centre, towards water that starts just off the green */
function tuckedPar3(side) {
  const s = side === 'right' ? 1 : -1;
  const c = build([
    { t: 'hole', line: [[0, 0], [0, 140]], tags: { ref: '1', par: '3' } },
    { t: 'tee', ring: box(-5, -8, 5, 8) },
    { t: 'green', ring: circle(0, 140, 15) },
    { t: 'pin', pt: [9 * s, 140] },
    { t: 'water', ring: s > 0 ? box(17, 100, 60, 180) : box(-60, 100, -17, 180) }
  ]);
  const h = c.holes[0], ctx = E.holeContext(c, h, null, 8);
  return E.plan([0, 0], ctx, h, BAG, 8, null, null);
}

test('aim moves left of a pin tucked next to water on the right', () => {
  const r = tuckedPar3('right');
  assert.equal(r.kind, 'approach');
  assert.ok(r.best.la < 0, 'aim is left of the flag, got ' + r.best.la);
  assert.ok(r.best.pWet < r.flag.pWet, 'fewer balls wet than aiming at the flag');
  assert.ok(r.best.e < r.flag.e, 'scores better than aiming at the flag');
});

test('aim moves right of a pin tucked next to water on the left', () => {
  const r = tuckedPar3('left');
  assert.equal(r.kind, 'approach');
  assert.ok(r.best.la > 0, 'aim is right of the flag, got ' + r.best.la);
  assert.ok(r.best.pWet < r.flag.pWet);
  assert.ok(r.best.e < r.flag.e);
});

test('fixture hole 1: approach aims away from the pond right of the green', () => {
  const { course } = loadFixture();
  const h = course.holes[0], ctx = E.holeContext(course, h, null, 8);
  const O = E.pointAt(h.line, 220).p;
  const r = E.plan(O, ctx, h, BAG, 8, null, null);
  assert.equal(r.kind, 'approach');
  const d = E.unit(E.sub(h.pin, O)), right = E.right(d);
  const pond = E.centroid(ctx.water[0].outer[0]);
  assert.ok(E.dot(E.sub(pond, h.pin), right) > 0, 'pond is right of the line to the pin');
  assert.ok(r.best.la < 0, 'aim is left of the flag, got ' + r.best.la);
  assert.ok(r.best.pWet <= r.flag.pWet);
});

test('fixture hole 3: tee shot over the pond never aims short of the flag', () => {
  const { course } = loadFixture();
  const h = course.holes[2], ctx = E.holeContext(course, h, null, 8);
  const r = E.plan(h.tee, ctx, h, BAG, 8, null, null);
  assert.equal(r.kind, 'approach');
  assert.equal(r.onTee, true);
  assert.ok(r.best.al >= 0, 'aim is not short of the flag, got ' + r.best.al);
  assert.ok(['7 iron', '8 iron', '9 iron'].includes(r.club.name), 'club for 167 yd, got ' + r.club.name);
});

/* straight 437 yd par 4; optional water both sides from 222 to 290 m leaving a 14 m gap */
function teePlan(narrow) {
  const shapes = [
    { t: 'hole', line: [[0, 0], [0, 400]], tags: { ref: '1', par: '4' } },
    { t: 'tee', ring: box(-5, -8, 5, 8) },
    { t: 'fairway', ring: box(-20, 120, 20, 380) },
    { t: 'green', ring: circle(0, 400, 15) }
  ];
  if (narrow) shapes.push({ t: 'water', ring: box(-80, 222, -7, 290) }, { t: 'water', ring: box(7, 222, 80, 290) });
  const c = build(shapes);
  const h = c.holes[0], ctx = E.holeContext(c, h, null, 8);
  return E.plan(h.tee, ctx, h, BAG, 8, null, null);
}

test('tee club: driver on an open hole', () => {
  const r = teePlan(false);
  assert.equal(r.kind, 'positional');
  assert.equal(r.onTee, true);
  assert.equal(r.club.name, 'Driver');
  assert.equal(r.best.pWet, 0);
});

test('tee club: lays back short of a landing zone that narrows between water', () => {
  const r = teePlan(true);
  assert.equal(r.kind, 'positional');
  assert.notEqual(r.club.name, 'Driver');
  assert.notEqual(r.club.name, '3 wood');
  const drv = r.byClub.find(c => c.club.name === 'Driver');
  assert.ok(drv.pWet > 0.3, 'driver finds the water often, got ' + drv.pWet);
  assert.ok(r.best.pWet < 0.05, 'chosen club stays dry, got ' + r.best.pWet);
  assert.ok(r.best.e < drv.e);
});

test('driver is only offered from the tee', () => {
  const { course } = loadFixture();
  const h = course.holes[1], ctx = E.holeContext(course, h, null, 8);
  const r = E.plan(E.pointAt(h.line, 140).p, ctx, h, BAG, 8, null, null);
  assert.equal(r.onTee, false);
  assert.notEqual(r.club.name, 'Driver');
  (r.byClub || []).forEach(c => assert.notEqual(c.club.name, 'Driver'));
});

test('on the green the caddie says putt', () => {
  const { course } = loadFixture();
  const h = course.holes[2], ctx = E.holeContext(course, h, null, 8);
  const O = E.add(h.pin, [3, 0]);
  const r = E.plan(O, ctx, h, BAG, 8, null, null);
  assert.equal(r.kind, 'putt');
  near(r.dPin, 3 * YD, 1e-9);
});

test('plays-like: headwind plays longer, tailwind plays shorter', () => {
  const env = dir => ({ wind: { kmh: 20, dir } });
  const head = E.playsLike(150, 0, env(0));      /* shot north, wind from the north */
  const tail = E.playsLike(150, 0, env(180));    /* shot north, wind from the south */
  assert.ok(head.head > 0 && head.wind > 0 && head.plays > 150, 'headwind adds yards');
  assert.ok(tail.head < 0 && tail.wind < 0 && tail.plays < 150, 'tailwind takes yards off');
  assert.ok(Math.abs(head.wind) > Math.abs(tail.wind), 'headwind hurts more than tailwind helps');
  near(head.drift, 0, 1e-9); near(tail.drift, 0, 1e-9);
});

/* TrackMan University, wind impact on a 140 yd shot (carry change in yards), as reproduced by GolfLink:
   https://www.golflink.com/instruction/prepare-for-wind */
const TRACKMAN_140 = [[5, -5.4, 4.4], [10, -11.9, 7.7], [15, -19.6, 10.1], [20, -28.4, 11.7], [25, -38.4, 12.5]];
test('plays-like: straight head and tail winds match the TrackMan 140 yd table within 1.5 yd', () => {
  for (const [mph, lost, gained] of TRACKMAN_140) {
    const kmh = mph * 1.609;
    const head = E.playsLike(140, 0, { wind: { kmh, dir: 0 } }), tail = E.playsLike(140, 0, { wind: { kmh, dir: 180 } });
    near(head.wind, -lost, 1.5, mph + ' mph headwind:');
    near(tail.wind, -gained, 1.5, mph + ' mph tailwind:');
  }
});

test('plays-like: a stronger tailwind never takes fewer yards off', () => {
  let last = 0;
  for (let kmh = 0; kmh <= 70; kmh += 2) {
    const off = -E.playsLike(150, 0, { wind: { kmh, dir: 180 } }).wind;
    assert.ok(off >= last - 1e-9, kmh + ' km/h took ' + off + ' after ' + last);
    last = off;
  }
});

test('plays-like: 11 km/h on a 150 yd shot is about 6 yd behind and 8 yd into', () => {
  near(-E.playsLike(150, 0, { wind: { kmh: 11, dir: 180 } }).wind, 6, 0.6);
  near(E.playsLike(150, 0, { wind: { kmh: 11, dir: 0 } }).wind, 8.2, 0.6);
});

test('plays-like: wind sign follows the shot direction across north', () => {
  const a = E.playsLike(150, 350, { wind: { kmh: 15, dir: 10 } });  /* 20 degrees off a headwind */
  assert.ok(a.head > 0 && a.plays > 150);
  const b = E.playsLike(150, 10, { wind: { kmh: 15, dir: 190 } });  /* straight downwind */
  assert.ok(b.head < 0 && b.plays < 150);
  near(b.head, -15, 1e-9);
});

test('plays-like: crosswind from the left drifts the ball right', () => {
  const fromWest = E.playsLike(150, 0, { wind: { kmh: 20, dir: 270 } });
  assert.ok(fromWest.drift > 0, 'drift right');
  near(fromWest.plays, 150, 1e-6, 'pure crosswind does not change the yardage');
  const fromEast = E.playsLike(150, 0, { wind: { kmh: 20, dir: 90 } });
  assert.ok(fromEast.drift < 0, 'drift left');
});

test('plays-like: cold and uphill play longer, warm and downhill shorter', () => {
  assert.ok(E.playsLike(150, 0, { tempC: 5 }).plays > 150);
  assert.ok(E.playsLike(150, 0, { tempC: 30 }).plays < 150);
  near(E.playsLike(150, 0, { tempC: 21 }).plays, 150, 1e-9);
  near(E.playsLike(150, 0, { elevO: 100, elevT: 110 }).elev, 10 * YD, 1e-9);
  assert.ok(E.playsLike(150, 0, { elevO: 110, elevT: 100 }).plays < 150);
  near(E.playsLike(150, 0, null).plays, 150, 0);
});

test('plays-like headwind makes the caddie take more club', () => {
  const { course } = loadFixture();
  const h = course.holes[2], ctx = E.holeContext(course, h, null, 8);
  const brg = E.bearing(h.tee, h.pin);
  const calm = E.plan(h.tee, ctx, h, BAG, 8, null, null);
  /* 35 km/h so the downwind yardage is well clear of the halfway point between two clubs */
  const into = E.plan(h.tee, ctx, h, BAG, 8, { wind: { kmh: 35, dir: brg } }, null);
  const down = E.plan(h.tee, ctx, h, BAG, 8, { wind: { kmh: 35, dir: (brg + 180) % 360 } }, null);
  const carry = r => r.club.carry;
  assert.ok(carry(into) > carry(calm), 'into the wind: ' + into.club.name + ' vs ' + calm.club.name);
  assert.ok(carry(down) < carry(calm), 'downwind: ' + down.club.name + ' vs ' + calm.club.name);
});

test('clubFor picks the nearest carry and flags soft shots under the shortest club', () => {
  assert.equal(E.clubFor(166, BAG, false, false).club.name, '7 iron');
  assert.equal(E.clubFor(250, BAG, false, false).club.name, '3 wood', 'no driver off the deck');
  assert.equal(E.clubFor(250, BAG, false, true).club.name, 'Driver');
  const soft = E.clubFor(60, BAG, false, false);
  assert.equal(soft.club.name, '60°'); assert.equal(soft.partial, true);
});

test('expected strokes rise with distance and with worse lies', () => {
  assert.ok(E.baselineYd(150, 'fairway', 8) < E.baselineYd(200, 'fairway', 8));
  assert.ok(E.baselineYd(150, 'fairway', 8) < E.baselineYd(150, 'rough', 8));
  assert.ok(E.baselineYd(150, 'rough', 8) < E.baselineYd(150, 'woods', 8));
  assert.ok(E.baselineYd(150, 'fairway', 5) < E.baselineYd(150, 'fairway', 15));
  assert.equal(E.puttBaseline(0.3, 8), 0);
  assert.ok(E.puttBaseline(3, 8) < E.puttBaseline(30, 8));
});

test('a strong crosswind moves the aim upwind far enough that the shots land around the flag', () => {
  /* open par 3, 200 m north, wind from the west at 40 km/h pushes the ball about 30 yd right */
  const c = build([
    { t: 'hole', line: [[0, 0], [0, 200]], tags: { ref: '1', par: '3' } },
    { t: 'tee', ring: box(-5, -8, 5, 8) },
    { t: 'green', ring: circle(0, 200, 15) },
    { t: 'pin', pt: [0, 200] }
  ]);
  const h = c.holes[0], ctx = E.holeContext(c, h, null, 8);
  const r = E.plan([0, 0], ctx, h, BAG, 8, { wind: { kmh: 40, dir: 270 } }, null);
  assert.equal(r.kind, 'approach');
  assert.ok(r.best.pl.drift > 25, 'drift should be over 25 yd right, got ' + r.best.pl.drift);
  assert.ok(r.best.la < -24, 'aim should go past the old 24 yd grid edge, got ' + r.best.la);
  near(r.best.la + r.best.pl.drift, 0, 4, 'shots should land around the flag:');
});

/* Broadie's tour baseline (Every Shot Counts), at the handicap where the scaling is neutral */
test('baseline matches the published tour table at a tour player handicap', () => {
  const tour = -2.5;
  near(E.baselineYd(100, 'fairway', tour), 2.80, 1e-9);
  near(E.baselineYd(100, 'rough', tour), 3.02, 1e-9);
  near(E.baselineYd(100, 'bunker', tour), 3.23, 1e-9);
  near(E.baselineYd(100, 'woods', tour), 3.80, 1e-9);
  near(E.baselineYd(20, 'bunker', tour), 2.53, 1e-9);
  near(E.puttBaseline(3, tour), 1.04, 1e-9);
  near(E.puttBaseline(10, tour), 1.61, 1e-9);
  near(E.puttBaseline(20, tour), 1.87, 1e-9);
});

test('baseline: rough is worse than fairway and recovery worse than rough at every distance', () => {
  for (let d = 20; d <= 500; d += 10) {
    assert.ok(E.baselineYd(d, 'rough', 8) > E.baselineYd(d, 'fairway', 8), d + ' yd rough');
    assert.ok(E.baselineYd(d, 'woods', 8) > E.baselineYd(d, 'rough', 8), d + ' yd recovery');
  }
});

test('baseline: a higher handicap needs more strokes, and scratch is about 2.5 a round behind tour', () => {
  assert.ok(E.baselineYd(150, 'fairway', 8) > E.baselineYd(150, 'fairway', 5));
  assert.ok(E.puttBaseline(10, 18) > E.puttBaseline(10, 8));
  /* a tour round: 18 tee shots worth 71.5 strokes in all */
  const perHole = 71.5 / 18, scaled = h => 18 * (1 + (perHole - 1) * (1 + (2.5 + h) / 53.5));
  near(scaled(0) - 71.5, 2.5, 1e-9);
  near(scaled(8) - scaled(0), 8, 1e-9);
  /* an 8 handicap from 150 yd in the fairway: about 3.35 */
  near(E.baselineYd(150, 'fairway', 8), 3.35, 0.05);
});

/* the mapped hole line runs down the left edge of the fairway, beside a pond (like the golfer's hole 1) */
function edgePlan(fwLeft, fwRight) {
  const c = build([
    { t: 'hole', line: [[0, 0], [0, 394]], tags: { ref: '1', par: '4' } },
    { t: 'tee', ring: box(-5, -8, 5, 8) },
    { t: 'fairway', ring: box(fwLeft, 110, fwRight, 375) },
    { t: 'water', ring: box(-45, 215, -8, 300) },
    { t: 'green', ring: circle(0, 394, 15) }
  ]);
  const h = c.holes[0], ctx = E.holeContext(c, h, null, 8);
  return E.plan(h.tee, ctx, h, BAG, 8, null, null);
}

test('tee finish is given from the middle of the fairway, not the hole line', () => {
  const r = edgePlan(-2, 34);
  assert.equal(r.kind, 'positional');
  assert.ok(r.best.la > 10, 'aims right of the hole line, got ' + r.best.la);
  assert.ok(Math.abs(r.best.fin) <= 6, 'finishes near the fairway middle, got ' + r.best.fin);
});

test('tee aim search reaches a fairway far from the hole line', () => {
  const r = edgePlan(50, 90); /* fairway middle about 77 yd right of the line, past the old 36 yd limit */
  const drv = r.byClub.find(c => c.club.name === 'Driver');
  assert.ok(drv.la > 60, 'driver aims at the fairway, got ' + drv.la);
  assert.ok(drv.pFair > 0.6, 'driver finds the fairway, got ' + drv.pFair);
});

test('on a tie, the caddie takes the club that finds trouble less often', () => {
  const D = { club: { name: 'Driver' }, e: 4.400, pWet: 0.11 }, W = { club: { name: '3 wood' }, e: 4.422, pWet: 0 }, H = { club: { name: 'Hybrid' }, e: 4.54, pWet: 0 };
  assert.equal(E.safestOfTie([D, W, H]), W, 'one shot in 45 apart is a tie');
  assert.equal(E.safestOfTie([D, { club: { name: '3 wood' }, e: 4.45, pWet: 0 }]), D, 'one shot in 20 apart is not a tie');
  const D2 = { club: { name: 'Driver' }, e: 4.4, pWet: 0.02 }, W2 = { club: { name: '3 wood' }, e: 4.41, pWet: 0.01 };
  assert.equal(E.safestOfTie([D2, W2]), D2, 'a one point penalty difference does not change the pick');
});

test('tee shots count how often they end in the trees', () => {
  const c = build([
    { t: 'hole', line: [[0, 0], [0, 457]], tags: { ref: '1', par: '5' } },
    { t: 'tee', ring: box(-5, -8, 5, 8) },
    { t: 'fairway', ring: box(-20, 110, 20, 236) },
    { t: 'fairway', ring: box(-20, 292, 20, 440) },
    { t: 'woods', ring: box(-80, 238, 80, 290) },
    { t: 'green', ring: circle(0, 457, 15) }
  ]);
  const h = c.holes[0], ctx = E.holeContext(c, h, null, 8);
  assert.equal(ctx.woods.length, 1);
  const r = E.plan(h.tee, ctx, h, BAG, 8, null, null);
  const drv = r.byClub.find(x => x.club.name === 'Driver');
  assert.ok(drv.pWoods > 0.3, 'driver reaches the trees, got ' + drv.pWoods);
  assert.notEqual(r.club.name, 'Driver');
  assert.ok(r.best.pWoods < drv.pWoods);
});

test('tee shot in a crosswind: finishes in the middle, aims off by the drift', () => {
  const c = build([
    { t: 'hole', line: [[0, 0], [0, 457]], tags: { ref: '1', par: '5' } },
    { t: 'tee', ring: box(-5, -8, 5, 8) },
    { t: 'fairway', ring: box(-18, 110, 18, 440) },
    { t: 'green', ring: circle(0, 457, 15) }
  ]);
  const h = c.holes[0], ctx = E.holeContext(c, h, null, 8);
  const r = E.plan(h.tee, ctx, h, BAG, 8, { wind: { kmh: 33, dir: E.bearing(h.tee, h.line[h.line.length - 1]) + 90 }, tempC: 21 }, null);
  const B = r.best;
  assert.ok(B.shiftYd < -20, 'wind from the right moves the ball left, got ' + B.shiftYd);
  assert.ok(Math.abs(B.fin) <= 4, 'finishes in the middle, got ' + B.fin);
  near(B.la, -B.shiftYd + B.fin, 4, 'aim is the finish plus the drift');
});

test('tee finish is measured square to the shot where the hole line bends', () => {
  /* the hole line kinks 30 m left and back across the landing zone; the fairway runs straight */
  const c = build([
    { t: 'hole', line: [[0, 0], [0, 215], [-30, 250], [0, 285], [0, 457]], tags: { ref: '1', par: '5' } },
    { t: 'tee', ring: box(-5, -8, 5, 8) },
    { t: 'fairway', ring: box(-18, 110, 18, 440) },
    { t: 'green', ring: circle(0, 457, 15) }
  ]);
  const h = c.holes[0], ctx = E.holeContext(c, h, null, 8);
  const r = E.plan(h.tee, ctx, h, BAG, 8, null, null);
  const B = r.best;
  const trueOff = E.sub(B.F, h.tee)[0] * YD; /* the fairway middle is x = 0 */
  near(B.fin, Math.round(trueOff), 3, 'finish against the true fairway middle');
  assert.ok(Math.abs(B.fin) <= 6, 'finishes near the middle, got ' + B.fin);
});

const bagOf = b => b.map(c => Object.assign({}, c));

test('shot log: after the drive, picks the club for the distance left', () => {
  const bag = bagOf(BAG);
  /* the golfer's example: a 300 yd drive leaves 150, which is a 9 iron for a 150 yd 9 iron */
  const mine = bag.map(c => c.name === 'Driver' ? { name: 'Driver', carry: 280, roll: 20 } : c.name === '9 iron' ? { name: '9 iron', carry: 150, roll: 2 } : c.name === '8 iron' ? { name: '8 iron', carry: 162, roll: 3 } : c);
  const r = E.nextShot(450, 4, [{ end: 'fairway', club: 'Driver', fromYd: null }], mine, null);
  assert.equal(r.yd, 150); assert.equal(r.est, true); assert.equal(r.club, '9 iron');
});

test('shot log: tee club, layups, penalties, GPS spots and unknown clubs', () => {
  const bag = bagOf(BAG);
  assert.equal(E.nextShot(431, 4, [], bag, null).club, 'Driver');
  assert.equal(E.nextShot(165, 3, [], bag, null).club, '7 iron');
  /* par 5: the drive leaves 245, out of reach, so the longest club that is not the driver */
  assert.equal(E.nextShot(520, 5, [{ end: 'fairway', club: 'Driver', fromYd: null }], bag, null).club, '3 wood');
  /* out of bounds replays from the tee */
  const ob = E.nextShot(431, 4, [{ end: 'ob', club: 'Driver', fromYd: null }], bag, null);
  assert.equal(ob.yd, 431); assert.equal(ob.club, 'Driver');
  /* a GPS spot wins over bag distances */
  const g = E.nextShot(431, 4, [{ end: 'rough', club: 'Driver', fromYd: 431 }], bag, 120);
  assert.equal(g.yd, 120); assert.equal(g.est, false); assert.equal(g.club, '52°');
  /* a shot with no club leaves the distance unknown */
  assert.equal(E.nextShot(431, 4, [{ end: 'fairway', club: null, fromYd: null }], bag, null).club, null);
  /* on the green, no club */
  assert.equal(E.nextShot(431, 4, [{ end: 'green', club: '8 iron', fromYd: null }], bag, null).club, null);
  /* a long wedge past the pin still counts the distance back */
  assert.equal(E.nextShot(100, 4, [{ end: 'rough', club: '9 iron', fromYd: null }], bag, null).yd, 44);
});
