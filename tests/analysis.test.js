const test = require('node:test');
const assert = require('node:assert/strict');
const { E, loadFixture } = require('./kit.js');
const A = require('../analysis.js');

const YD = E.YD;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' expected ' + b + ' within ' + tol + ', got ' + a);
const shots = list => list.map(([end, dir]) => ({ lat: null, lon: null, end, dir: dir || null }));

test('deriveScore: par with two putts', () => {
  const sc = A.deriveScore({ shots: shots([['fairway'], ['green']]), putt: { ft: 15, n: 2 } }, 4);
  assert.deepEqual(sc, { strokes: 4, putts: 2, fw: 'Fairway', pen: 0, gir: true, logged: true });
});

test('deriveScore: water off the tee adds a penalty stroke and costs the green in regulation', () => {
  const sc = A.deriveScore({ shots: shots([['water', 'R'], ['fairway'], ['green']]), putt: { ft: 8, n: 2 } }, 4);
  assert.equal(sc.strokes, 6);
  assert.equal(sc.pen, 1);
  assert.equal(sc.fw, 'Right');
  assert.equal(sc.gir, false, 'on in 4 with the penalty');
});

test('deriveScore: out of bounds is stroke and distance', () => {
  const sc = A.deriveScore({ shots: shots([['ob', 'L'], ['fairway'], ['green']]), putt: { ft: 4, n: 1 } }, 4);
  assert.equal(sc.strokes, 5, 'tee, penalty, re-tee, approach, one putt');
  assert.equal(sc.pen, 1);
  assert.equal(sc.fw, 'Left');
  assert.equal(sc.gir, false);
});

test('deriveScore: two penalties on a par 5 still allow regulation when on in 3 strokes total', () => {
  const sc = A.deriveScore({ shots: shots([['water', 'L'], ['green']]), putt: { ft: 30, n: 2 } }, 5);
  assert.equal(sc.strokes, 5);
  assert.equal(sc.gir, true, 'tee, penalty, then on the green in 3');
  const two = A.deriveScore({ shots: shots([['ob', 'R'], ['ob', 'R'], ['fairway'], ['green']]), putt: { ft: 10, n: 2 } }, 5);
  assert.equal(two.strokes, 8);
  assert.equal(two.pen, 2);
  assert.equal(two.gir, false);
});

test('deriveScore: holed shots count with no putts', () => {
  const eagle = A.deriveScore({ shots: shots([['fairway'], ['holed']]), putt: { ft: null, n: 0 } }, 4);
  assert.deepEqual(eagle, { strokes: 2, putts: 0, fw: 'Fairway', pen: 0, gir: true, logged: true });
  const chip = A.deriveScore({ shots: shots([['fairway'], ['rough', 'S'], ['holed']]), putt: { ft: null, n: 0 } }, 4);
  assert.equal(chip.strokes, 3); assert.equal(chip.putts, 0); assert.equal(chip.gir, false);
  const ace = A.deriveScore({ shots: shots([['holed']]), putt: { ft: null, n: 0 } }, 3);
  assert.equal(ace.strokes, 1); assert.equal(ace.fw, null, 'no fairway stat on a par 3'); assert.equal(ace.gir, true);
  const noPutt = A.deriveScore({ shots: shots([['holed']]) }, 3);
  assert.equal(noPutt.strokes, 1);
});

test('deriveScore: saved spots with no result yet are ignored', () => {
  const hs = { shots: shots([['fairway'], ['green']]).concat([{ lat: 44, lon: -79, end: null }]), putt: { ft: 4, n: 1 } };
  assert.equal(A.deriveScore(hs, 4).strokes, 3);
});

test('deriveScore: tee shot into the trees with no direction is just a miss', () => {
  assert.equal(A.deriveScore({ shots: shots([['trees'], ['green']]), putt: { ft: 4, n: 2 } }, 4).fw, 'Missed');
});

/* rounds on the fixture course */
const { course } = loadFixture();
const getCourse = id => (id === 'fx' ? course : null);
const spot = (P, end) => { const [lat, lon] = course.proj.ll(P[0], P[1]); return { lat, lon, end, dir: null }; };

test('strokes gained with GPS spots matches the expected-strokes tables shot by shot', () => {
  const goal = 5, h = course.holes[0];
  const P1 = h.tee, P2 = E.pointAt(h.line, 230).p;
  const mk = () => ({ courseId: 'fx', holes: { 0: { shots: [spot(P1, 'fairway'), spot(P2, 'green')], putt: { ft: 15, n: 2 } } } });
  const rounds = Array.from({ length: 12 }, mk);
  rounds.forEach(r => { r.holes[0].score = A.deriveScore(r.holes[0], h.par); });
  const an = A.analyze(rounds, getCourse, goal, 12);

  const d1 = E.dist(P1, h.pin) * YD, d2 = E.dist(P2, h.pin) * YD;
  const tee = E.baselineYd(d1, 'fairway', goal) - E.baselineYd(d2, 'fairway', goal) - 1;
  const app = E.baselineYd(d2, 'fairway', goal) - E.puttBaseline(15, goal) - 1;
  const putt = E.puttBaseline(15, goal) - 2;

  assert.equal(an.cats.tee.source, 'measured');
  assert.equal(an.cats.approach.source, 'measured');
  assert.equal(an.cats.putt.source, 'measured');
  assert.equal(an.cats.tee.n, 12);
  near(an.cats.tee.sg, tee * 18, 1e-9, 'tee per 18');
  near(an.cats.approach.sg, app * 18, 1e-9, 'approach per 18');
  near(an.cats.putt.sg, putt * 18, 1e-9, 'putting per 18');
  assert.equal(an.cats.short.source, 'estimated', 'no short game shots logged');
  /* the three categories add up to the score against the baseline from the tee */
  near(tee + app + putt, E.baselineYd(d1, 'fairway', goal) - 4, 1e-9);
});

test('strokes gained with GPS spots: out of bounds costs two strokes and the re-tee is still a tee shot', () => {
  const goal = 5, h = course.holes[0];
  const P2 = E.pointAt(h.line, 230).p;
  const mk = () => ({ courseId: 'fx', holes: { 0: { shots: [spot(h.tee, 'ob'), spot(h.tee, 'fairway'), spot(P2, 'green')], putt: { ft: 15, n: 2 } } } });
  const rounds = Array.from({ length: 10 }, mk);
  rounds.forEach(r => { r.holes[0].score = A.deriveScore(r.holes[0], h.par); });
  const an = A.analyze(rounds, getCourse, goal, 10);
  const d1 = E.dist(h.tee, h.pin) * YD, d2 = E.dist(P2, h.pin) * YD;
  const reTee = E.baselineYd(d1, 'fairway', goal) - E.baselineYd(d2, 'fairway', goal) - 1;
  const app = E.baselineYd(d2, 'fairway', goal) - E.puttBaseline(15, goal) - 1;
  assert.equal(an.cats.tee.source, 'measured');
  assert.equal(an.cats.tee.n, 20, 'both balls off the tee are tee shots');
  near(an.cats.tee.sg, (-2 + reTee) * 18, 1e-9);
  assert.equal(an.cats.approach.n, 10);
  near(an.cats.approach.sg, app * 18, 1e-9);
});

test('strokes gained: after two balls out of bounds the third is still played from the tee', () => {
  const goal = 5, h = course.holes[0];
  const P2 = E.pointAt(h.line, 230).p;
  const mk = () => ({ courseId: 'fx', holes: { 0: { shots: [spot(h.tee, 'ob'), spot(h.tee, 'ob'), spot(h.tee, 'fairway'), spot(P2, 'green')], putt: { ft: 15, n: 2 } } } });
  const rounds = Array.from({ length: 10 }, mk);
  rounds.forEach(r => { r.holes[0].score = A.deriveScore(r.holes[0], h.par); });
  const an = A.analyze(rounds, getCourse, goal, 10);
  const d1 = E.dist(h.tee, h.pin) * YD, d2 = E.dist(P2, h.pin) * YD;
  const third = E.baselineYd(d1, 'fairway', goal) - E.baselineYd(d2, 'fairway', goal) - 1;
  assert.equal(an.cats.tee.n, 30);
  near(an.cats.tee.sg, (-4 + third) * 18, 1e-9, 'third ball from a tee lie');
  assert.equal(rounds[0].holes[0].score.strokes, 8, 'four swings, two penalties, two putts');
});

/* Without spots only the tee is known. Shots that end out of bounds, holed or on
   the green need no next spot, so they were scored while every fairway or rough
   result was skipped. Ten out of bounds tee shots then read as about 18 strokes
   lost off the tee per round. */
test('strokes gained without GPS spots falls back to estimates instead of scoring only the bad shots', () => {
  const goal = 5;
  const mk = () => ({ courseId: 'fx', holes: {
    0: { shots: shots([['ob', 'R'], ['fairway'], ['green']]), putt: { ft: 15, n: 2 } },
    1: { shots: shots([['fairway'], ['fairway'], ['green']]), putt: { ft: 8, n: 2 } },
    2: { shots: shots([['green']]), putt: { ft: 20, n: 2 } }
  } });
  const rounds = Array.from({ length: 10 }, mk);
  rounds.forEach(r => Object.keys(r.holes).forEach(k => { r.holes[k].score = A.deriveScore(r.holes[k], course.holes[+k].par); }));
  const an = A.analyze(rounds, getCourse, goal, 10);
  assert.equal(an.cats.tee.source, 'estimated');
  assert.equal(an.cats.approach.source, 'estimated');
  assert.ok(an.cats.tee.sg > -3, 'one penalty in three tee shots is not 18 strokes a round, got ' + an.cats.tee.sg);
  assert.equal(an.cats.putt.source, 'measured', 'putting still uses the putt lengths');
});

test('strokes gained skips a hole whose spots have a gap, but uses the tee for the first shot', () => {
  const goal = 5, h = course.holes[0];
  const P2 = E.pointAt(h.line, 230).p;
  const full = { shots: [{ lat: null, lon: null, end: 'fairway' }, spot(P2, 'green')], putt: { ft: 15, n: 2 } };
  const gap = { shots: [{ lat: null, lon: null, end: 'ob' }, { lat: null, lon: null, end: 'fairway' }, spot(P2, 'green')], putt: { ft: 15, n: 2 } };
  const rounds = Array.from({ length: 10 }, () => ({ courseId: 'fx', holes: { 0: JSON.parse(JSON.stringify(full)), 1: JSON.parse(JSON.stringify(gap)) } }));
  rounds.forEach(r => { r.holes[0].score = A.deriveScore(r.holes[0], 4); r.holes[1].score = A.deriveScore(r.holes[1], 5); });
  const an = A.analyze(rounds, getCourse, goal, 10);
  const d1 = E.dist(h.tee, h.pin) * YD, d2 = E.dist(P2, h.pin) * YD;
  assert.equal(an.cats.tee.n, 10, 'only the hole with every spot counts');
  near(an.cats.tee.sg, (E.baselineYd(d1, 'fairway', goal) - E.baselineYd(d2, 'fairway', goal) - 1) * 18, 1e-9);
});

test('putting strokes gained needs no GPS spots', () => {
  const goal = 5;
  const rounds = Array.from({ length: 12 }, () => ({ courseId: 'fx', holes: { 2: { shots: shots([['green']]), putt: { ft: 8, n: 1 } } } }));
  rounds.forEach(r => { r.holes[2].score = A.deriveScore(r.holes[2], 3); });
  const an = A.analyze(rounds, getCourse, goal, 12);
  assert.equal(an.cats.putt.source, 'measured');
  near(an.cats.putt.sg, (E.puttBaseline(8, goal) - 1) * 18, 1e-9);
});

test('analyze: basic stats per 18 from scores only', () => {
  const r = { courseId: 'fx', holes: {
    0: { shots: [], score: { strokes: 5, putts: 2, fw: 'Left', pen: 0, gir: false } },
    1: { shots: [], score: { strokes: 5, putts: 2, fw: 'Fairway', pen: 0, gir: true } },
    2: { shots: [], score: { strokes: 3, putts: 1, fw: null, pen: 0, gir: false } }
  } };
  const an = A.analyze([r], getCourse, 5, 10);
  assert.equal(an.st.holes, 3); assert.equal(an.st.rounds, 1); assert.equal(an.st.par, 12);
  near(an.you.score, 13 * 6, 1e-9); near(an.you.toPar, 1 * 6, 1e-9);
  near(an.you.fir, 50, 1e-9); near(an.you.gir, 100 / 3, 1e-9); near(an.you.scr, 50, 1e-9);
});

test('bench interpolates between handicap rows', () => {
  const b = A.bench(7.5);
  near(b.gir, (43 + 32) / 2, 1e-9);
  near(A.bench(-3).putts, 30, 1e-9);
  near(A.bench(40).gir, 8, 1e-9);
});

test('practice weights are never zero', () => {
  const an = { cats: { tee: { sg: 3 }, approach: { sg: -4 }, short: { sg: 0 }, putt: { sg: 1 } }, st: { holes: 36 } };
  const w = A.weights(an, null);
  assert.equal(w.basis, 'rounds');
  A.CATS.forEach(c => assert.ok(w.w[c] >= 0.25, c));
  assert.ok(w.w.approach > w.w.tee);
  const f = A.weights({ cats: {}, st: { holes: 0 } }, ['short']);
  assert.equal(f.basis, 'focus');
  assert.equal(f.w.short, 1.6);
  A.CATS.forEach(c => assert.ok(f.w[c] > 0, c));
});
