/* cAddIe analysis
   Turns logged rounds into stats, strokes gained by category against your
   goal handicap, miss patterns, and the weights that drive the practice plan. */
(function (root) {
  'use strict';
  const E = root.CaddieEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const YD = E.YD;

  /* Rough benchmarks by handicap, blended from Shot Scope and Arccos figures
     published by Golf Monthly. Scrambling and penalties are estimates. */
  const BENCH = [
    [0, { fir: 51, gir: 55, putts: 30.0, three: 1.1, scr: 45, pen: 0.5 }],
    [5, { fir: 50, gir: 43, putts: 31.5, three: 1.7, scr: 32, pen: 0.9 }],
    [10, { fir: 45, gir: 32, putts: 32.5, three: 2.3, scr: 22, pen: 1.4 }],
    [15, { fir: 42, gir: 24, putts: 33.5, three: 3.0, scr: 15, pen: 2.0 }],
    [20, { fir: 38, gir: 17, putts: 34.5, three: 3.7, scr: 10, pen: 2.6 }],
    [30, { fir: 33, gir: 8, putts: 36.5, three: 5.0, scr: 5, pen: 3.8 }]
  ];
  function bench(h) {
    h = Math.max(0, Math.min(30, h));
    for (let i = 1; i < BENCH.length; i++) {
      if (h <= BENCH[i][0]) {
        const [h0, a] = BENCH[i - 1], [h1, b] = BENCH[i], t = (h - h0) / (h1 - h0), o = {};
        Object.keys(a).forEach(k => { o[k] = a[k] + (b[k] - a[k]) * t; });
        return o;
      }
    }
    return BENCH[BENCH.length - 1][1];
  }

  const PUTT_BUCKETS = [['<3 ft', 2], ['3-6 ft', 4.5], ['6-10', 8], ['10-20', 15], ['20-35', 27], ['35+', 45]];
  const LIE = { tee: 'fairway', fairway: 'fairway', rough: 'rough', sand: 'bunker', trees: 'woods', water: 'rough' };
  const CATS = ['tee', 'approach', 'short', 'putt'];
  const CAT_NAME = { tee: 'Off the tee', approach: 'Approach', short: 'Around the green', putt: 'Putting' };

  /* score and summary stats from a hole's shot log */
  function deriveScore(hs, par) {
    const log = (hs.shots || []).filter(s => s.end);
    const pen = log.filter(s => s.end === 'water' || s.end === 'ob').length;
    const putts = hs.putt ? hs.putt.n : 0;
    const strokes = log.length + pen + putts;
    let fw = null;
    if (par > 3 && log[0]) {
      const a = log[0];
      if (a.end === 'fairway' || a.end === 'green' || a.end === 'holed') fw = 'Fairway';
      else fw = a.dir === 'L' ? 'Left' : a.dir === 'R' ? 'Right' : 'Missed';
    }
    let reach = null, pens = 0;
    for (let i = 0; i < log.length; i++) {
      if (log[i].end === 'water' || log[i].end === 'ob') pens++;
      if (log[i].end === 'green' || log[i].end === 'holed') { reach = i + 1 + pens; break; }
    }
    const gir = reach != null && reach <= par - 2;
    return { strokes, putts, fw, pen, gir, logged: true };
  }

  /* category of a logged shot: by distance when known, by shot number otherwise */
  function catOf(i, par, startYd) {
    if (i === 0 && par > 3) return 'tee';
    if (startYd != null) return startYd >= 50 ? 'approach' : 'short';
    const appIdx = par === 3 ? 0 : par === 4 ? 1 : 2;
    if (i <= appIdx) return 'approach';
    return 'short';
  }

  function analyze(rounds, getCourse, goal, last) {
    const recent = rounds.slice(0, last || 10);
    const st = {
      rounds: 0, holes: 0, strokes: 0, par: 0, putts: 0, three: 0, one: 0, pen: 0,
      firN: 0, firH: 0, firL: 0, firR: 0, gir: 0, scrN: 0, scrH: 0,
      byPar: { 3: [0, 0], 4: [0, 0], 5: [0, 0] },
      app: { n: 0, S: 0, Lg: 0, L: 0, R: 0 }, short: { n: 0, made: 0 }, lag: { n: 0, three: 0 },
      loggedHoles: 0, penTee: 0
    };
    const sg = { tee: 0, approach: 0, short: 0, putt: 0 }, sgN = { tee: 0, approach: 0, short: 0, putt: 0 };
    let sgHoles = 0;
    for (const r of recent) {
      const course = getCourse(r.courseId);
      let any = false;
      for (const k of Object.keys(r.holes)) {
        const hs = r.holes[k], sc = hs.score;
        if (!sc) continue;
        any = true;
        const h = course ? course.holes[+k] : null, par = h ? h.par : 4;
        st.holes++; st.strokes += sc.strokes; st.par += par; st.putts += sc.putts; st.pen += sc.pen || 0;
        if (sc.putts >= 3) st.three++;
        if (sc.putts === 1) st.one++;
        if (st.byPar[par]) { st.byPar[par][0] += sc.strokes; st.byPar[par][1]++; }
        if (par > 3 && sc.fw) { st.firN++; if (sc.fw === 'Fairway') st.firH++; else if (sc.fw === 'Left') st.firL++; else if (sc.fw === 'Right') st.firR++; }
        const gir = sc.gir != null ? sc.gir : sc.strokes - sc.putts <= par - 2;
        if (gir) st.gir++; else { st.scrN++; if (sc.strokes <= par) st.scrH++; }
        if (hs.putt && hs.putt.ft != null) {
          if (hs.putt.ft <= 6) { st.short.n++; if (sc.putts <= 1) st.short.made++; }
          if (hs.putt.ft >= 20) { st.lag.n++; if (sc.putts >= 3) st.lag.three++; }
          const e = E.puttBaseline(hs.putt.ft, goal) - hs.putt.n;
          sg.putt += e; sgN.putt++;
        }
        /* shot log */
        const log = (hs.shots || []).filter(s => s.end);
        if (!log.length) continue;
        st.loggedHoles++;
        if (log[0] && (log[0].end === 'water' || log[0].end === 'ob') && par > 3) st.penTee++;
        const pin = h ? (hs.pin && course ? course.proj.xy(hs.pin[0], hs.pin[1]) : h.pin) : null;
        /* shot strokes gained only on holes with a spot for every shot (the tee can stand in for
           the first one). Otherwise only shots that need no next spot (out of bounds, holed, on
           the green) get scored, and the stats lean towards those results. */
        const tracked = log.every((s, i) => s.lat != null || (i === 0 && log.length > 1));
        const posOf = (s, i) => {
          if (!course || !h || !tracked) return null;
          if (s.lat != null) return course.proj.xy(s.lat, s.lon);
          return i === 0 ? h.tee : null;
        };
        let sgThisHole = false;
        log.forEach((s, i) => {
          const P = posOf(s, i), dStart = P && pin ? E.dist(P, pin) * YD : null;
          let j = i - 1; while (j >= 0 && log[j].end === 'ob') j--; /* out of bounds replays from the same spot */
          const cat = catOf(j < 0 ? 0 : i, par, dStart);
          if (cat === 'approach' && s.end !== 'green' && s.end !== 'holed' && s.dir) { st.app.n++; st.app[s.dir]++; }
          if (dStart == null) return;
          const lieStart = j < 0 ? 'fairway' : LIE[log[j].end] || 'rough';
          const eStart = E.baselineYd(dStart, lieStart, goal);
          let eEnd = null, cost = 1;
          if (s.end === 'holed') eEnd = 0;
          else if (s.end === 'ob') { eEnd = eStart; cost = 2; }
          else if (s.end === 'green') { if (hs.putt && hs.putt.ft != null) eEnd = E.puttBaseline(hs.putt.ft, goal); }
          else {
            const nP = log[i + 1] ? posOf(log[i + 1], i + 1) : null;
            if (nP) eEnd = E.baselineYd(E.dist(nP, pin) * YD, LIE[s.end] || 'rough', goal);
            if (s.end === 'water') cost = 2;
          }
          if (eEnd == null) return;
          sg[cat] += eStart - eEnd - cost; sgN[cat]++; sgThisHole = true;
        });
        if (sgThisHole) sgHoles++;
      }
      if (any) st.rounds++;
    }
    const per18 = st.holes ? 18 / st.holes : 0;
    const b = bench(goal);
    const you = st.holes ? {
      fir: st.firN ? 100 * st.firH / st.firN : null,
      gir: 100 * st.gir / st.holes,
      scr: st.scrN ? 100 * st.scrH / st.scrN : null,
      putts: st.putts * per18, three: st.three * per18, pen: st.pen * per18,
      score: st.strokes * per18, toPar: (st.strokes - st.par) * per18
    } : null;

    /* strokes per 18 by category: measured where there is enough data, estimated from stats otherwise */
    const cats = {};
    CATS.forEach(c => {
      const enough = c === 'putt' ? sgN.putt >= 12 : sgN[c] >= 10;
      if (enough) {
        const holesFor = c === 'putt' ? sgN.putt : Math.max(sgHoles, 1);
        cats[c] = { sg: sg[c] * 18 / holesFor, source: 'measured', n: sgN[c] };
      } else if (you) {
        let est = 0;
        if (c === 'tee') est = -((b.fir - (you.fir == null ? b.fir : you.fir)) / 100 * 14 * 0.3) - Math.max(0, you.pen - b.pen) * 0.5;
        if (c === 'approach') est = -((b.gir - you.gir) / 100 * 18 * 0.45) - Math.max(0, you.pen - b.pen) * 0.3;
        if (c === 'short') est = -(((b.scr - (you.scr == null ? b.scr : you.scr)) / 100) * (18 - you.gir * 0.18) * 0.9);
        if (c === 'putt') est = -(you.putts - b.putts) * 0.8;
        cats[c] = { sg: est, source: 'estimated', n: 0 };
      }
    });
    return { st, you, bench: b, cats, goal, patterns: patterns(st, you, b) };
  }

  function patterns(st, you, b) {
    const out = [];
    if (!you) return out;
    const miss = st.firL + st.firR;
    if (miss >= 6) {
      const r = st.firR / miss;
      if (r >= 0.65) out.push({ cat: 'tee', skill: 'direction', text: 'Your tee shot misses go right ' + Math.round(r * 100) + '% of the time.' });
      else if (r <= 0.35) out.push({ cat: 'tee', skill: 'direction', text: 'Your tee shot misses go left ' + Math.round((1 - r) * 100) + '% of the time.' });
    }
    if (st.app.n >= 6) {
      const s = st.app.S / st.app.n, l = st.app.Lg / st.app.n;
      if (s >= 0.45) out.push({ cat: 'approach', skill: 'distance', text: Math.round(s * 100) + '% of your missed greens finish short. Your real carries are likely shorter than your bag numbers.' });
      else if (l >= 0.4) out.push({ cat: 'approach', skill: 'distance', text: Math.round(l * 100) + '% of your missed greens finish long.' });
      const side = st.app.L + st.app.R;
      if (side >= 6 && Math.max(st.app.L, st.app.R) / side >= 0.7) out.push({ cat: 'approach', skill: 'direction', text: 'Approach misses lean ' + (st.app.R > st.app.L ? 'right' : 'left') + ' (' + Math.round(Math.max(st.app.L, st.app.R) / side * 100) + '%).' });
    }
    if (you.three - b.three >= 0.5) out.push({ cat: 'putt', skill: 'lag', text: 'You three-putt ' + you.three.toFixed(1) + ' times a round. Your target level is about ' + b.three.toFixed(1) + '.' });
    if (st.lag.n >= 6 && st.lag.three / st.lag.n >= 0.18) out.push({ cat: 'putt', skill: 'lag', text: 'From 20 ft and longer you three-putt ' + Math.round(st.lag.three / st.lag.n * 100) + '% of the time.' });
    if (st.short.n >= 6 && st.short.made / st.short.n < 0.75) out.push({ cat: 'putt', skill: 'short', text: 'You make ' + Math.round(st.short.made / st.short.n * 100) + '% of first putts inside 6 ft.' });
    if (you.pen - b.pen >= 0.6) out.push({ cat: st.penTee * 2 >= st.pen ? 'tee' : 'approach', skill: 'strategy', text: you.pen.toFixed(1) + ' penalty strokes a round' + (st.penTee * 2 >= st.pen && st.penTee ? ', mostly off the tee.' : '.') });
    [3, 4, 5].forEach(p => {
      const [s, n] = st.byPar[p];
      if (n >= 6) { const avg = s / n; if (avg - p >= (p === 3 ? 0.55 : p === 4 ? 0.6 : 0.5)) out.push({ cat: p === 3 ? 'approach' : p === 5 ? 'approach' : 'tee', skill: null, text: 'Par ' + p + 's average ' + avg.toFixed(2) + '.' }); }
    });
    return out;
  }

  /* weights for the practice plan: strokes lost per category, never zero */
  function weights(an, focus) {
    const w = {};
    const measured = Object.keys(an.cats).length && an.st.holes >= 18;
    if (measured) CATS.forEach(c => { w[c] = Math.max(0.25, -(an.cats[c] ? an.cats[c].sg : 0) + 0.6); });
    else {
      const rank = focus && focus.length ? focus : CATS;
      [1.6, 1.1, 0.7, 0.4].forEach((v, i) => { if (rank[i]) w[rank[i]] = v; });
      CATS.forEach(c => { if (w[c] == null) w[c] = 0.4; });
    }
    return { w, basis: measured ? 'rounds' : 'focus' };
  }

  const api = { bench, analyze, deriveScore, weights, PUTT_BUCKETS, CATS, CAT_NAME };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CaddieAnalysis = api;
})(typeof window !== 'undefined' ? window : globalThis);
