/* cAddIe drills and practice planner
   where: range, short (short game area), green (putting green), sim (simulator
   with launch monitor), home (putting mat or net). Every drill has a score so
   sessions can be compared over time. */
(function (root) {
  'use strict';
  const DRILLS = [
    /* warm-ups */
    { id: 'w-ladder', cat: 'warm', name: 'Warm-up ladder', where: ['range', 'sim'], mins: 10,
      steps: ['10 half wedges, feet together.', '5 balls each: 9 iron, 7 iron, hybrid.', '5 drivers at 80% speed.'], score: null },
    { id: 'w-putt', cat: 'warm', name: 'Putting warm-up', where: ['green', 'home'], mins: 5,
      steps: ['10 putts at 3 ft, lead hand only.', '10 putts at 3 ft, both hands.', '5 long putts to the fringe for speed.'], score: null },

    /* putting */
    { id: 'p-gate', cat: 'putt', skill: 'short', name: 'Gate drill', where: ['green', 'home'], mins: 12,
      steps: ['Push two tees in the ground 1 ft in front of the ball, just wider than the ball.', '10 putts from 3 ft, 10 from 6 ft, all through the gate.', 'Count putts that pass through clean.'],
      score: { label: 'Clean through the gate, out of 20', target: 17, max: 20 } },
    { id: 'p-clock', cat: 'putt', skill: 'short', name: 'Clock drill', where: ['green', 'home'], mins: 12,
      steps: ['Six balls around the hole at 3 ft, then 4 ft, then 5 ft.', 'Miss one and that ring starts over.', 'Record your longest run of makes.'],
      score: { label: 'Longest run of makes', target: 18, max: 18 } },
    { id: 'p-50', cat: 'putt', skill: 'short', name: 'Make 25 at 4 ft', where: ['green', 'home'], mins: 10,
      steps: ['One ball, 4 ft, full routine every putt.', 'Count makes in a row. A miss resets to zero.', 'Stop at 25 or when time runs out.'],
      score: { label: 'Best run of makes', target: 25, max: 25 } },
    { id: 'p-lag', cat: 'putt', skill: 'lag', name: 'Lag ladder', where: ['green'], mins: 12,
      steps: ['Three balls each from 20, 30 and 40 ft.', 'A putt counts if it stops within a putter length of the hole.', 'Short putts do not count, even if close.'],
      score: { label: 'Inside a putter length, out of 9', target: 7, max: 9 } },
    { id: 'p-leap', cat: 'putt', skill: 'lag', name: 'Leapfrog', where: ['green'], mins: 10,
      steps: ['Putt the first ball just past a tee 15 ft away.', 'Each next ball must stop past the last one, short of the fringe.', 'Count balls until you go over.'],
      score: { label: 'Balls before going over', target: 6, max: 10 } },
    { id: 'p-backedge', cat: 'putt', skill: 'lag', name: 'Back edge speed', where: ['home', 'green'], mins: 10,
      steps: ['Pick a hole or coin 8 to 12 ft away.', '10 putts that must stop between the target and 18 in past it.', 'Speed only. Line does not matter.'],
      score: { label: 'Right speed, out of 10', target: 7, max: 10 } },
    { id: 'p-par18', cat: 'putt', skill: 'mixed', name: 'Par 18 putting', where: ['green'], mins: 15,
      steps: ['Nine holes on the putting green, mixed lengths from 5 to 40 ft.', 'Par is 2 on each. Hole out every one.', 'Record your total.'],
      score: { label: 'Total for 9 holes (par 18)', target: 18, max: 36, lower: true } },

    /* around the green */
    { id: 's-ud9', cat: 'short', skill: 'mixed', name: 'Up-and-down 9', where: ['short'], mins: 20,
      steps: ['Drop 9 balls in different lies within 25 yd: tight, rough, uphill, bunker.', 'Play each one until it is holed.', 'Count the ones done in 2 or fewer.'],
      score: { label: 'Up-and-downs, out of 9', target: 4, max: 9 } },
    { id: 's-towel', cat: 'short', skill: 'chip', name: 'Landing spot towel', where: ['short'], mins: 15,
      steps: ['Lay a towel 3 ft onto the green.', '10 chips each with 56°, PW and 8 iron, all landing on the towel.', 'Watch how far each club rolls out.'],
      score: { label: 'Landed on the towel, out of 30', target: 15, max: 30 } },
    { id: 's-pitch', cat: 'short', skill: 'pitch', name: 'Pitch ladder 20 to 40 yd', where: ['short', 'range', 'sim'], mins: 15,
      steps: ['5 balls each to 20, 30 and 40 yd.', 'Count balls finishing inside 10 ft (inside 3 yd on the sim).', 'Same swing speed, change only the length of the swing.'],
      score: { label: 'Inside 10 ft, out of 15', target: 7, max: 15 } },
    { id: 's-bunker', cat: 'short', skill: 'bunker', name: 'Bunker line drill', where: ['short'], mins: 15,
      steps: ['Draw a line in the sand. 20 swings that enter 2 in behind it.', 'Then 10 balls to a hole, ball 2 in ahead of a line.', 'Count balls out in one, inside 10 ft.'],
      score: { label: 'Out and inside 10 ft, out of 10', target: 5, max: 10 } },

    /* approach and wedges */
    { id: 'a-ladder', cat: 'approach', skill: 'wedge', name: 'Wedge ladder', where: ['range', 'sim'], mins: 15,
      steps: ['3 balls each to 50, 60, 70, 80, 90 and 100 yd.', 'Count balls within 5 yd of the number (carry within 3 yd on the sim).', 'Full routine on every ball.'],
      score: { label: 'Within the window, out of 18', target: 11, max: 18 } },
    { id: 'a-clock', cat: 'approach', skill: 'wedge', name: 'Wedge clock numbers', where: ['sim', 'range'], mins: 20,
      steps: ['Three swing lengths (hands to hip, chest, shoulder) with each wedge.', '5 balls per swing and club. Write down the average carry.', 'Enter the 9 numbers somewhere you can see them on the course.'],
      score: { label: 'Biggest carry spread on one swing (yd)', target: 6, max: 20, lower: true } },
    { id: 'a-green', cat: 'approach', skill: 'direction', name: 'Hit the green', where: ['range', 'sim'], mins: 15,
      steps: ['Pick a flag and picture a green 30 yd wide around it.', '15 balls rotating 9, 8 and 7 iron, new target each ball.', 'Count balls that land on your imaginary green.'],
      score: { label: 'Greens hit, out of 15', target: 9, max: 15 } },
    { id: 'a-combine', cat: 'approach', skill: 'distance', name: 'Random distance combine', where: ['sim', 'range'], mins: 15,
      steps: ['10 random distances between 80 and 180 yd. One ball each.', 'Full routine, pick the club from your real carries.', 'Within 10% of the distance is 1 point, within 5% is 2.'],
      score: { label: 'Points, out of 20', target: 11, max: 20 } },
    { id: 'a-carry', cat: 'approach', skill: 'distance', name: 'Carry check', where: ['sim', 'range'], mins: 15,
      steps: ['5 balls each with 9 iron, 7 iron and 5 iron at a flag.', 'Write down the average carry, not the best one.', 'Update your bag in cAddIe settings with the averages.'],
      score: { label: 'Clubs within 3 yd of your bag number, out of 3', target: 2, max: 3 } },
    { id: 'a-strike', cat: 'approach', skill: 'strike', name: 'Strike spray irons', where: ['range', 'sim'], mins: 12,
      steps: ['Spray foot powder on the face of a 7 iron.', '20 balls. Check the mark after each one.', 'Count strikes in the centre third of the face.'],
      score: { label: 'Centre strikes, out of 20', target: 14, max: 20 } },

    /* off the tee */
    { id: 't-corridor', cat: 'tee', skill: 'direction', name: 'Fairway corridor', where: ['range', 'sim'], mins: 15,
      steps: ['Pick two targets 35 yd apart at your driver distance.', '14 drives, full routine, a new target line every ball.', 'Count drives that finish between the targets.'],
      score: { label: 'In the corridor, out of 14', target: 8, max: 14 } },
    { id: 't-strike', cat: 'tee', skill: 'strike', name: 'Driver centre strike', where: ['range', 'sim'], mins: 12,
      steps: ['Foot powder spray on the driver face.', '15 drives. Check the mark after every ball.', 'Toe marks: stand a touch closer and feel the strike towards the heel.'],
      score: { label: 'Centre strikes, out of 15', target: 10, max: 15 } },
    { id: 't-aoa', cat: 'tee', skill: 'strike', name: 'Attack angle builder', where: ['sim'], mins: 12,
      steps: ['Tee it so half the ball sits above the crown, ball off the lead heel.', 'Lead shoulder lower than the trail shoulder at setup.', '15 drives. Count shots with an upward attack angle on the launch monitor.'],
      score: { label: 'Positive attack angle, out of 15', target: 11, max: 15 } },
    { id: 't-shape', cat: 'tee', skill: 'direction', name: 'One shape, one miss', where: ['range', 'sim'], mins: 12,
      steps: ['Hit only your stock shape for 10 drives.', 'Aim at the edge of your corridor so the curve brings it back.', 'Count drives that curve the way you planned.'],
      score: { label: 'Planned curve, out of 10', target: 7, max: 10 } },
    { id: 't-safe', cat: 'tee', skill: 'strategy', name: 'Tight hole club', where: ['range', 'sim'], mins: 10,
      steps: ['10 shots with your fairway wood or hybrid into a 25 yd corridor.', 'This is your club for holes with water or out of bounds close in.', 'Count shots in the corridor.'],
      score: { label: 'In the corridor, out of 10', target: 7, max: 10 } }
  ];
  const byId = Object.fromEntries(DRILLS.map(d => [d.id, d]));
  const PLACES = { range: 'Driving range', short: 'Short game area', green: 'Putting green', sim: 'Simulator', home: 'Putting mat at home' };

  function isWinter(date) { const m = date.getMonth(); return m >= 10 || m <= 2; }

  /* build sessions for the week from category weights and patterns */
  function buildPlan(weights, patterns, opts) {
    const where = new Set(opts.where);
    const sessions = Math.max(1, opts.sessions), per = Math.max(20, Math.round(opts.minutes / sessions));
    const prefSkill = {};
    (patterns || []).forEach(p => { if (p.skill && !prefSkill[p.cat]) prefSkill[p.cat] = p.skill; });
    const avail = c => DRILLS.filter(d => d.cat === c && d.where.some(w => where.has(w)));
    const cats = ['tee', 'approach', 'short', 'putt'].filter(c => avail(c).length);
    if (!cats.length) return { sessions: [], note: 'None of the drills fit the places you picked. Add a place in Practice setup.' };
    const tot = cats.reduce((s, c) => s + weights[c], 0);
    const share = Object.fromEntries(cats.map(c => [c, weights[c] / tot]));
    const ranked = c => {
      const list = avail(c), skill = prefSkill[c];
      return skill ? list.filter(d => d.skill === skill).concat(list.filter(d => d.skill !== skill)) : list;
    };
    const used = {};
    const out = [];
    for (let s = 0; s < sessions; s++) {
      const blocks = [];
      const longGame = cats.some(c => (c === 'tee' || c === 'approach')) && (where.has('range') || where.has('sim'));
      const warm = DRILLS.find(d => d.cat === 'warm' && d.where.some(w => where.has(w)) && (longGame ? d.id === 'w-ladder' : true)) || DRILLS.find(d => d.cat === 'warm' && d.where.some(w => where.has(w)));
      let left = per;
      if (warm) { blocks.push({ id: warm.id, mins: warm.mins }); left -= warm.mins; }
      /* rotate the lead category so each session has a different main focus when weights are close */
      const order = cats.slice().sort((a, b) => share[b] - share[a]);
      const lead = order[s % Math.min(order.length, share[order[0]] > 0.45 ? 1 : 2)];
      const plan = [lead].concat(order.filter(c => c !== lead));
      const budget = {};
      plan.forEach(c => { budget[c] = Math.round(share[c] * left / 5) * 5 + (c === lead ? 5 : 0); });
      for (const c of plan) {
        let b = budget[c];
        const list = ranked(c);
        while (b >= 10 && left >= 10 && list.length) {
          const k = (used[c] = (used[c] || 0)) % list.length;
          const d = list[k]; used[c]++;
          const mins = Math.min(left, Math.max(10, Math.round(Math.min(b, d.mins + 5) / 5) * 5));
          blocks.push({ id: d.id, mins });
          b -= mins; left -= mins;
          if (blocks.filter(x => byId[x.id].cat === c).length >= 2) break;
        }
      }
      if (left >= 5 && blocks.length > 1) blocks[blocks.length - 1].mins += left;
      out.push({ n: s + 1, mins: per, focus: lead, blocks });
    }
    return { sessions: out };
  }

  const api = { DRILLS, byId, PLACES, buildPlan, isWinter };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CaddieDrills = api;
})(typeof window !== 'undefined' ? window : globalThis);
