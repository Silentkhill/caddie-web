const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../drills.js');

const PLACES = Object.keys(D.PLACES);
const allSubsets = () => {
  const out = [];
  for (let m = 1; m < 1 << PLACES.length; m++) out.push(PLACES.filter((_, i) => m & (1 << i)));
  return out;
};
const WEIGHTS = [
  { tee: 1.6, approach: 1.1, short: 0.7, putt: 0.4 },
  { tee: 0.4, approach: 0.4, short: 0.4, putt: 1.6 },
  { tee: 0.25, approach: 0.25, short: 0.25, putt: 0.25 },
  { tee: 0.42, approach: 0.4, short: 0.1, putt: 0.08 },
  { tee: 3, approach: 0.25, short: 0.25, putt: 0.25 },
  { tee: 0.9, approach: 0.85, short: 0.3, putt: 0.25 }
];
const PATTERNS = [[], [{ cat: 'tee', skill: 'direction' }, { cat: 'putt', skill: 'lag' }, { cat: 'approach', skill: 'distance' }]];

test('every drill has steps, a valid place and a category', () => {
  const cats = new Set(['warm', 'tee', 'approach', 'short', 'putt']);
  D.DRILLS.forEach(d => {
    assert.ok(cats.has(d.cat), d.id);
    assert.ok(d.where.length && d.where.every(w => D.PLACES[w]), d.id + ' places');
    assert.ok(d.steps.length >= 2 && d.mins > 0, d.id);
    if (d.score) assert.ok(d.score.max >= d.score.target, d.id + ' target within max');
  });
  assert.equal(Object.keys(D.byId).length, D.DRILLS.length, 'ids are unique');
});

test('practice plan never returns an empty block or a session without a drill', () => {
  let checked = 0;
  for (const where of allSubsets()) for (const w of WEIGHTS) for (const pats of PATTERNS)
    for (const minutes of [20, 30, 40, 45, 60, 90, 120, 180, 300]) for (const sessions of [1, 2, 3, 5]) {
      const p = D.buildPlan(w, pats, { where, minutes, sessions });
      const label = JSON.stringify({ where, w, minutes, sessions });
      assert.equal(p.sessions.length, sessions, label);
      for (const s of p.sessions) {
        const drills = s.blocks.filter(b => D.byId[b.id].cat !== 'warm');
        assert.ok(drills.length >= 1, 'a drill in every session ' + label);
        const sum = s.blocks.reduce((a, b) => a + b.mins, 0);
        assert.ok(sum <= s.mins, 'fits the session ' + label);
        assert.ok(s.mins - sum < 10, 'uses the session ' + label);
        for (const b of s.blocks) {
          assert.ok(D.byId[b.id], 'known drill ' + b.id);
          assert.ok(Number.isFinite(b.mins) && b.mins >= 5, 'block has minutes ' + label);
          assert.ok(D.byId[b.id].where.some(x => where.includes(x)), b.id + ' fits the places ' + label);
        }
        checked++;
      }
    }
  assert.ok(checked > 10000);
});

test('practice plan with no matching places says so instead of returning sessions', () => {
  const p = D.buildPlan(WEIGHTS[0], [], { where: [], minutes: 60, sessions: 2 });
  assert.deepEqual(p.sessions, []);
  assert.match(p.note, /Practice setup/);
});

test('practice plan leads with the heaviest category and the skill from a pattern', () => {
  const p = D.buildPlan({ tee: 0.25, approach: 0.25, short: 0.25, putt: 3 }, [{ cat: 'putt', skill: 'lag' }], { where: ['green'], minutes: 60, sessions: 1 });
  const s = p.sessions[0];
  assert.equal(s.focus, 'putt');
  const firstDrill = s.blocks.find(b => D.byId[b.id].cat !== 'warm');
  assert.equal(D.byId[firstDrill.id].skill, 'lag');
});

test('winter runs November to March', () => {
  assert.equal(D.isWinter(new Date(2026, 10, 1)), true);
  assert.equal(D.isWinter(new Date(2026, 2, 31)), true);
  assert.equal(D.isWinter(new Date(2026, 3, 1)), false);
  assert.equal(D.isWinter(new Date(2026, 9, 31)), false);
});
