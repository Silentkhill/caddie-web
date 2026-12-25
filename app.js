'use strict';
/* cAddIe app: course download, GPS, hole map, caddie, shots, scoring */
const E = window.CaddieEngine;
const YD = E.YD, M = E.M;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const yd = m => Math.round(m * YD);
/* icons: 24 px view box, 2.25 px stroke, drawn in CSS (svg.i) */
const ICON = {
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  green: '<circle cx="12" cy="12" r="9"/><path d="M10.5 17V7.5l5 2.25-5 2.25"/>',
  hole: '<circle cx="6.5" cy="18.5" r="1.5"/><circle cx="17" cy="5.5" r="2.5"/><path d="M7.7 17.2C13 14 8.5 9.5 15.2 7.2"/>',
  pin: '<path d="M7 21V4l8 3.5L7 11"/><path d="M17 14v7M13.5 17.5h7"/>',
  spot: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  gps: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>',
  home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v10h11V10"/><path d="M10 20v-5h4v5"/>'
};
const ic = (n, sz) => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"' + (sz ? ' style="width:' + sz + 'px;height:' + sz + 'px"' : '') + '>' + ICON[n] + '</svg>';
const CHEV = '<span class="chev">' + ic('right', 20) + '</span>';
const BACK = ic('left', 20);

/* ---------- storage ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('Phone storage is full. Remove a downloaded course in Settings.'); return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};
const DEFAULT_BAG = [['Driver', 255, 20], ['3 wood', 235, 15], ['Hybrid', 215, 8], ['4 iron', 200, 5], ['5 iron', 190, 5], ['6 iron', 178, 4], ['7 iron', 166, 3], ['8 iron', 154, 3], ['9 iron', 142, 2], ['PW', 130, 2], ['52°', 115, 1], ['56°', 100, 1], ['60°', 85, 1]]
  .map(([name, carry, roll]) => ({ name, carry, roll }));
const settings = Object.assign({
  hcp: 8, bag: DEFAULT_BAG, playsLike: true, autoShots: true, keepAwake: true,
  goal: 5, practiceMins: 120, sessions: 2, season: 'auto',
  whereOutdoor: ['range', 'short', 'green'], whereIndoor: ['sim', 'home'], focus: ['putt', 'approach', 'tee', 'short']
}, store.get('cad.settings', {}));
const A = window.CaddieAnalysis, D = window.CaddieDrills;
let practiceLog = store.get('cad.practice', []);
const saveSettings = () => store.set('cad.settings', settings);
let courseIndex = store.get('cad.courseIndex', []);
let round = store.get('cad.round', null);
let rounds = store.get('cad.rounds', []);
const saveRound = () => store.set('cad.round', round);

/* ---------- play state ---------- */
let C = null, holeIdx = 0, pos = null, simPos = null, target = null, mode = null, zoom = 'auto';
let planRes = null, planKey = '', planTimer = null, frame = null, vb = null;
const env = { wind: null, tempC: null, elev: {}, weatherAt: 0 };

/* ---------- UI helpers ---------- */
let toastTimer = null, toastPending = null;
const sheetOpen = () => $('#sheet').classList.contains('on');
function toastOff() { clearTimeout(toastTimer); toastPending = null; $('#toast').classList.remove('on'); }
/* the toast covers the club and advice row exactly: same top edge, same bottom edge */
function dockToast() {
  const t = $('#toast');
  if ($('#play').classList.contains('on')) {
    const r = ($('#cadMain').hidden ? $('#cadHint') : $('#cadMain')).getBoundingClientRect();
    t.style.bottom = Math.max(0, innerHeight - r.bottom) + 'px'; t.style.minHeight = Math.round(r.height) + 'px'; t.style.maxHeight = Math.round(r.height) + 'px'; t.style.paddingTop = t.style.paddingBottom = '0';
  } else { t.style.bottom = ''; t.style.minHeight = ''; t.style.maxHeight = ''; t.style.paddingTop = t.style.paddingBottom = ''; }
}
function toast(msg, action) {
  if (sheetOpen()) { toastPending = [msg, action]; return; } /* never above a sheet: shown when it closes */
  const t = $('#toast');
  t.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button>' + esc(action.label) + '</button>' : '');
  if (action) t.querySelector('button').onclick = () => { action.fn(); t.classList.remove('on'); };
  /* on the play screen the toast docks over the club and advice row, elsewhere it sits at the bottom */
  dockToast();
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), action ? 6000 : 3000);
}
function status(msg, err) { const s = $('#status'); s.textContent = msg || ''; s.classList.toggle('err', !!err); }
/* kind: 'half' for the caddie detail, 'course' for other play sheets, none for off-course sheets */
function openSheet(html, bind, kind) {
  const sh = $('#sheet');
  sh.className = 'sheet' + (kind ? ' ' + kind : '');
  $('#scrim').className = 'scrim' + (kind ? ' course' : '');
  $('#sheetBody').innerHTML = html;
  toastOff();
  $('#mapwrap').classList.toggle('mapwrap-sheet', !!kind);
  $('#scrim').classList.add('on'); sh.classList.add('on');
  if (bind) bind($('#sheetBody'));
}
function closeSheet() {
  $('#scrim').classList.remove('on'); $('#sheet').classList.remove('on'); $('#mapwrap').classList.remove('mapwrap-sheet');
  if (toastPending) { const p = toastPending; toastPending = null; toast(p[0], p[1]); }
}
$('#scrim').onclick = closeSheet;
function show(id) {
  toastOff();
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  if (id === 'home') renderHome();
  if (id === 'settings') renderSettings();
  if (id === 'history') renderHistory();
  if (id === 'game') renderGame();
  if (id === 'play') { startGPS(); wake(true); } else if (id === 'session') { stopGPS(); wake(true); } else { stopGPS(); wake(false); }
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) show(g.dataset.go); });

/* ---------- network ---------- */
/* public OpenStreetMap servers, tried in turn. A busy one answers 429 or 5xx,
   or 200 with a "timed out" remark, so a busy answer moves on to the next server. */
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const wait = ms => new Promise(r => setTimeout(r, ms));
async function overpass(q, note) {
  let busy = false, err = null;
  for (let pass = 0; pass < 2; pass++) {
    if (pass) { if (note) note('Map servers are busy. Trying again in 10 seconds'); await wait(10000); }
    for (const u of OVERPASS) {
      try {
        const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          signal: window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(120000) : undefined });
        if (r.status === 429 || r.status >= 500) { busy = true; continue; }
        if (!r.ok) { err = new Error('Map server returned ' + r.status); continue; }
        const j = await r.json();
        if (j.remark && /runtime error|timed out|out of memory/i.test(j.remark)) { busy = true; continue; }
        return j;
      } catch (e) { if (e.name === 'TimeoutError') busy = true; else err = err || e; }
    }
  }
  if (busy) throw new Error('The map servers are busy right now. Try again in a few minutes. Early morning or late evening is usually quicker.');
  throw err && err.message.startsWith('Map server') ? err : new Error('Could not reach the map servers. Check your connection.');
}
function getOnce() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('This browser has no location access.'));
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }),
      e => rej(new Error(e.code === 1 ? 'Location is blocked. Allow it in Settings, Privacy, Location Services.' : 'Could not get your location.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });
}
function km(a, b, c, d) {
  const R = 6371, t = x => x * Math.PI / 180;
  const h = Math.sin(t(c - a) / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(t(d - b) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* ---------- home ---------- */
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
function renderHome() {
  const r = $('#resume');
  if (round) {
    const played = Object.values(round.holes).filter(h => h.score).length;
    r.innerHTML = '<div class="resume"><p><b>' + esc(round.courseName) + '</b><br>' + plural(played, 'hole') + ' scored</p><button class="btn" id="resumeBtn">Continue round</button><button class="btn quiet" id="cancelBtn">Cancel round</button></div>';
    $('#resumeBtn').onclick = () => openPlay(round.courseId, round.holeIdx || 0);
    $('#cancelBtn').onclick = () => confirmCancel(closeSheet);
  } else r.innerHTML = '';
  const s = $('#saved');
  if (!courseIndex.length) { s.innerHTML = '<li><p class="status">Courses you download stay on your phone for rounds without signal.</p></li>'; return; }
  s.innerHTML = courseIndex.map((c, i) => '<li><button class="item" data-i="' + i + '"><span><b>' + esc(c.name) + '</b><small>' + plural(c.holes, 'hole') + ' mapped</small></span>' + CHEV + '</button></li>').join('');
  s.querySelectorAll('button').forEach(b => b.onclick = () => startRound(courseIndex[+b.dataset.i].id));
}
function renderResults(list) {
  const ul = $('#results');
  if (!list.length) { ul.innerHTML = ''; return; }
  ul.innerHTML = list.map((c, i) => '<li><button class="item" data-i="' + i + '"><span><b>' + esc(c.name) + '</b><small>' + esc(c.sub || '') + '</small></span>' + CHEV + '</button></li>').join('');
  ul.querySelectorAll('button').forEach(b => b.onclick = () => download(list[+b.dataset.i]));
}
$('#nearBtn').onclick = async () => {
  try {
    status('Finding your location');
    const p = await getOnce();
    status('Looking for courses within 25 km');
    const j = await overpass(`[out:json][timeout:25];(way["leisure"="golf_course"](around:25000,${p.lat},${p.lon});relation["leisure"="golf_course"](around:25000,${p.lat},${p.lon}););out center;`, status);
    const list = j.elements.filter(e => e.tags && e.tags.name && e.center).map(e => {
      const d = km(p.lat, p.lon, e.center.lat, e.center.lon);
      return { type: e.type, id: e.id, name: e.tags.name, sub: d.toFixed(1) + ' km away', d };
    }).sort((a, b) => a.d - b.d);
    status(list.length ? '' : 'No named courses found within 25 km. Try searching by name.');
    renderResults(list);
  } catch (e) { status(e.message, true); }
};
async function search() {
  const q = $('#q').value.trim();
  if (!q) return;
  try {
    status('Searching');
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=20&q=' + encodeURIComponent(q));
    const j = await r.json();
    const list = j.filter(x => (x.category || x.class) === 'leisure' && x.type === 'golf_course').map(x => ({
      type: x.osm_type, id: x.osm_id, name: x.name || x.display_name.split(',')[0], sub: x.display_name.split(',').slice(1, 4).join(',')
    }));
    status(list.length ? '' : 'No golf course by that name in OpenStreetMap. Try the town name too, or Find courses near me.');
    renderResults(list);
  } catch (e) { status('Search failed. Check your connection.', true); }
}
$('#searchBtn').onclick = search;
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') search(); });

async function download(item) {
  try {
    status('Downloading ' + item.name);
    const j1 = await overpass(`[out:json][timeout:30];${item.type}(${item.id});out geom;`, status);
    const bf = E.parseOverpass(j1).find(f => f.t === 'course');
    let s = 90, w = 180, n = -90, e = -180;
    if (bf) bf.outer.forEach(r => r.forEach(([la, lo]) => { s = Math.min(s, la); n = Math.max(n, la); w = Math.min(w, lo); e = Math.max(e, lo); }));
    else {
      const el = j1.elements[0] || {};
      const la = el.lat || (el.center && el.center.lat), lo = el.lon || (el.center && el.center.lon);
      if (la == null) throw new Error('No shape for this course in OpenStreetMap.');
      s = la - 0.01; n = la + 0.01; w = lo - 0.014; e = lo + 0.014;
    }
    const pad = 0.002, bb = [s - pad, w - pad, n + pad, e + pad].map(v => v.toFixed(6)).join(',');
    status('Downloading holes, greens and hazards');
    const j2 = await overpass(`[out:json][timeout:90];(way["golf"](${bb});relation["golf"](${bb});node["golf"="pin"](${bb});way["natural"~"^(water|wood|scrub|sand|wetland)$"](${bb});relation["natural"~"^(water|wood|scrub|wetland)$"](${bb});way["landuse"~"^(forest|reservoir|basin)$"](${bb});relation["landuse"="forest"](${bb});way["waterway"~"^(stream|river|ditch|drain|canal)$"](${bb});way["water"](${bb}););out geom;`, status);
    const feats = E.parseOverpass(j2).filter(f => f.t !== 'course');
    if (bf) feats.push(bf);
    const rec = { id: item.type[0] + item.id, name: item.name, center: [(s + n) / 2, (w + e) / 2], features: feats, fetchedAt: Date.now() };
    const prepared = E.prepareCourse(rec);
    const c = prepared.counts;
    if (!store.set('cad.course.' + rec.id, rec)) return;
    courseIndex = courseIndex.filter(x => x.id !== rec.id);
    courseIndex.unshift({ id: rec.id, name: rec.name, holes: prepared.holes.length, fetchedAt: rec.fetchedAt });
    store.set('cad.courseIndex', courseIndex);
    renderResults([]);
    if (!prepared.holes.length) {
      status(item.name + ' is downloaded but has no hole lines mapped in OpenStreetMap, so the caddie cannot read it. Greens: ' + (c.green || 0) + '. You can add holes at openstreetmap.org.', true);
      renderHome(); return;
    }
    status([plural(prepared.holes.length, 'hole'), plural(c.green || 0, 'green'), plural(c.bunker || 0, 'bunker'), plural((c.water || 0) + (c.stream || 0), 'water feature')].join(', ') + '.');
    renderHome();
    startRound(rec.id);
  } catch (err) { status(err.message || 'Download failed.', true); }
}

/* ---------- round lifecycle ---------- */
function startRound(courseId) {
  if (round && round.courseId !== courseId) {
    openSheet('<h3>Round in progress</h3><p>You have an unfinished round at ' + esc(round.courseName) + '.</p><button class="btn primary" id="sv">Finish it and start here</button><div style="height:8px"></div><button class="btn quiet" id="cn">Keep playing that round</button><div style="height:8px"></div><button class="btn danger" id="dl">Cancel that round and start here</button>', b => {
      b.querySelector('#sv').onclick = () => { finishRound(true); closeSheet(); startRound(courseId); };
      b.querySelector('#dl').onclick = () => confirmCancel(() => startRound(courseId), () => startRound(courseId));
      b.querySelector('#cn').onclick = () => { closeSheet(); openPlay(round.courseId, round.holeIdx || 0); };
    });
    return;
  }
  const rec = store.get('cad.course.' + courseId, null);
  if (!rec) { toast('Course data missing. Download it again.'); return; }
  if (!round) { round = { id: Date.now(), courseId, courseName: rec.name, started: Date.now(), holes: {}, holeIdx: 0 }; saveRound(); }
  openPlay(courseId, round.holeIdx || 0);
}
function openPlay(courseId, idx) {
  const rec = store.get('cad.course.' + courseId, null);
  if (!rec) { toast('Course data missing. Download it again.'); return; }
  C = E.prepareCourse(rec);
  holeIdx = Math.min(idx, C.holes.length - 1);
  target = null; simPos = null; mode = null; planRes = null; planKey = '';
  show('play');
  if (pos && !round.holes[holeIdx]) pickHoleByPosition();
  renderPlay();
  refreshWeather();
}
function finishRound(silent) {
  if (!round) return;
  round.finished = Date.now();
  rounds.unshift(round); store.set('cad.rounds', rounds);
  const done = round; round = null; store.del('cad.round');
  if (!silent) { show('history'); showRoundSummary(done); }
}
/* delete the round in progress without saving it, after a check; onKeep runs if the golfer keeps it */
function confirmCancel(onKeep, afterDelete) {
  if (!round) return;
  const n = Object.values(round.holes).filter(h => h.score).length, shots = Object.values(round.holes).reduce((a, h) => a + h.shots.length, 0);
  const what = n || shots ? 'The ' + (n ? n + (n === 1 ? ' hole' : ' holes') + ' you scored' : '') + (n && shots ? ' and ' : '') + (shots ? shots + (shots === 1 ? ' logged shot' : ' logged shots') : '') + ' will be deleted.' : 'Nothing has been scored yet.';
  openSheet('<h3>Cancel this round?</h3><p>' + esc(round.courseName) + '. ' + what + ' The round will not count in your stats. This cannot be undone.</p><div class="sheet-actions"><button class="btn quiet" id="keep">Keep round</button><button class="btn danger" id="del">Delete round</button></div>', b => {
    b.querySelector('#keep').onclick = () => { closeSheet(); if (onKeep) onKeep(); };
    b.querySelector('#del').onclick = () => {
      closeSheet(); round = null; store.del('cad.round');
      if (afterDelete) afterDelete(); else { show('home'); toast('Round deleted.'); }
    };
  });
}
const hole = () => C.holes[holeIdx];
function holeState(i) {
  const k = i == null ? holeIdx : i;
  if (!round.holes[k]) round.holes[k] = { shots: [], score: null };
  return round.holes[k];
}

/* ---------- GPS ---------- */
let watchId = null;
let gpsErr = null;
function startGPS() {
  if (!navigator.geolocation) { gpsErr = 'No GPS'; renderPlay(); return; }
  if (watchId != null) return;
  watchId = navigator.geolocation.watchPosition(onPos, e => { gpsErr = e.code === 1 ? 'Location blocked' : pos ? 'No GPS' : 'Waiting for GPS'; renderPlay(); },
    { enableHighAccuracy: true, maximumAge: 1000, timeout: 30000 });
}
function stopGPS() { if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; } }
function setGps(text, chip) { const g = $('#gps'); g.textContent = text; g.classList.toggle('chip', !!chip); }
function onPos(g) {
  pos = { lat: g.coords.latitude, lon: g.coords.longitude, acc: g.coords.accuracy, t: Date.now() };
  gpsErr = null;
  if (!C) return;
  autoShot();
  autoHole();
  renderPlay();
}
const gpsStale = () => !!pos && Date.now() - pos.t > 30000;
let lastStale = false;
setInterval(() => { const st = gpsStale(); if (st !== lastStale) { lastStale = st; renderPlay(); } }, 5000);
function originInfo() {
  const h = hole();
  if (simPos) return { p: simPos, mode: 'sim' };
  if (pos) {
    const p = C.proj.xy(pos.lat, pos.lon);
    if (E.lineDist(p, h.line) < 75 || E.dist(p, h.greenCentre) < 60) return { p, mode: 'gps', acc: pos.acc };
  }
  return { p: h.tee, mode: 'tee' };
}
function pickHoleByPosition() {
  const p = C.proj.xy(pos.lat, pos.lon);
  let best = -1, bd = 90;
  C.holes.forEach((h, i) => { const d = E.dist(p, h.tee); if (d < bd) { bd = d; best = i; } });
  if (best >= 0) holeIdx = best;
}
let autoHolePrompted = -1;
function ordinal(n) { const t = n % 100, u = n % 10; return n + (t >= 11 && t <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); }
function autoHole() {
  if (!round || simPos) return;
  const next = C.holes[holeIdx + 1];
  if (!next) return;
  const p = C.proj.xy(pos.lat, pos.lon);
  if (E.dist(p, next.tee) > 30) return;
  if (round.holes[holeIdx] && round.holes[holeIdx].score) { goHole(holeIdx + 1); toast('On to hole ' + (next.n || holeIdx + 2)); }
  else if (autoHolePrompted !== holeIdx) {
    autoHolePrompted = holeIdx;
    const here = holeIdx;
    toast('On the ' + ordinal(next.n || holeIdx + 2) + ' tee?', { label: 'Score hole ' + (hole().n || holeIdx + 1), fn: () => { if (holeIdx === here) openLog(false); } });
  }
}

/* auto shot spots: a stop of about 20 seconds away from the last spot */
const fixes = [];
let dwellLock = null;
function autoShot() {
  if (!settings.autoShots || !round || simPos || pos.acc > 20) return;
  const p = C.proj.xy(pos.lat, pos.lon), now = pos.t;
  fixes.push({ p, t: now });
  while (fixes.length && now - fixes[0].t > 60000) fixes.shift();
  if (dwellLock) { if (E.dist(p, dwellLock) > 14) dwellLock = null; else return; }
  const win = fixes.filter(f => now - f.t <= 22000);
  if (win.length < 4 || now - win[0].t < 18000) return;
  const c = [win.reduce((s, f) => s + f.p[0], 0) / win.length, win.reduce((s, f) => s + f.p[1], 0) / win.length];
  if (win.some(f => E.dist(f.p, c) > 7)) return;
  dwellLock = c;
  const h = hole();
  if (E.lineDist(c, h.line) > 120) return;
  if (h.green && E.featDist(c, h.green) < 3) return; /* on or at the edge of the green: putting */
  const hs = holeState(), placed = hs.shots.filter(s => s.lat != null), last = placed[placed.length - 1];
  if (last && E.dist(C.proj.xy(last.lat, last.lon), c) < 14) return;
  const ll = C.proj.ll(c[0], c[1]);
  hs.shots.push({ lat: ll[0], lon: ll[1], acc: Math.round(pos.acc), t: Date.now(), club: null, auto: true });
  saveRound();
  toast('Shot spot saved', { label: 'Undo', fn: () => { hs.shots.pop(); saveRound(); renderPlay(); } });
}

/* keep the screen awake during play */
let wakeLock = null;
async function wake(on) {
  try {
    if (on && settings.keepAwake && 'wakeLock' in navigator) { if (!wakeLock) wakeLock = await navigator.wakeLock.request('screen'); }
    else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && ($('#play').classList.contains('on') || $('#session').classList.contains('on'))) { wakeLock = null; wake(true); }
});

/* ---------- weather and elevation (Open-Meteo, no key needed) ---------- */
async function refreshWeather() {
  if (!settings.playsLike || Date.now() - env.weatherAt < 20 * 60000) return;
  try {
    const c = C.proj.ll(0, 0);
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c[0].toFixed(4)}&longitude=${c[1].toFixed(4)}&current=temperature_2m,wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh`);
    const j = await r.json();
    env.wind = { kmh: j.current.wind_speed_10m, dir: j.current.wind_direction_10m };
    env.tempC = j.current.temperature_2m;
    env.weatherAt = Date.now();
    planKey = ''; renderPlay();
  } catch (e) { /* plays-like falls back to raw yardage */ }
}
const ekey = p => { const ll = C.proj.ll(p[0], p[1]); return ll[0].toFixed(4) + ',' + ll[1].toFixed(4); };
let elevBusy = false;
async function needElev(points) {
  if (!settings.playsLike || elevBusy) return;
  const need = points.filter(p => !(ekey(p) in env.elev));
  if (!need.length) return;
  elevBusy = true;
  try {
    const lls = need.map(p => C.proj.ll(p[0], p[1]));
    const r = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lls.map(l => l[0].toFixed(5)).join(',')}&longitude=${lls.map(l => l[1].toFixed(5)).join(',')}`);
    const j = await r.json();
    (j.elevation || []).forEach((v, i) => { env.elev[ekey(need[i])] = v; });
    planKey = '';
  } catch (e) { need.forEach(p => { env.elev[ekey(p)] = null; }); }
  elevBusy = false;
  renderPlay();
}

/* ---------- hole navigation ---------- */
function goHole(i) {
  if (i < 0 || i >= C.holes.length) return;
  toastOff();
  holeIdx = i; target = null; simPos = null; mode = null; zoom = 'auto'; planRes = null; planKey = '';
  if (round) { round.holeIdx = i; saveRound(); }
  setModeButtons();
  renderPlay();
  refreshWeather();
}
$('#prevBtn').onclick = () => goHole(holeIdx - 1);
$('#nextBtn').onclick = () => goHole(holeIdx + 1);
function setModeButtons() {
  const sim = !!simPos;
  $('#pinBtn').setAttribute('aria-pressed', mode === 'pin');
  $('#meBtn').setAttribute('aria-pressed', mode === 'me' || sim);
  $('#zoomBtn').setAttribute('aria-pressed', zoom === 'green');
  const set = (id, label, icon) => { const b = $(id); b.setAttribute('aria-label', label); b.innerHTML = ic(icon); };
  set('#zoomBtn', zoom === 'green' ? 'Whole hole' : 'Green view', zoom === 'green' ? 'hole' : 'green');
  set('#pinBtn', 'Move pin', 'pin');
  set('#meBtn', sim ? 'Use GPS' : 'Plan from a spot', sim ? 'gps' : 'spot');
  $('#cadMain').hidden = !!mode;
  $('#cadHint').hidden = !mode;
  $('#hintText').textContent = mode === 'pin' ? 'Tap the green to move the pin' : mode === 'me' ? 'Tap where you will hit from' : '';
  if (mode) toastOff();
}
/* back to the main menu; the round stays in progress for Continue round */
$('#homeBtn').innerHTML = ic('home', 22) + 'Menu';
$('#homeBtn').onclick = () => { target = null; mode = null; show('home'); };
$('#zoomBtn').onclick = () => { zoom = zoom === 'green' ? 'auto' : 'green'; setModeButtons(); renderPlay(); };
$('#hintCancel').onclick = () => { mode = null; setModeButtons(); };
$('#pinBtn').onclick = () => { mode = mode === 'pin' ? null : 'pin'; setModeButtons(); };
$('#meBtn').onclick = () => {
  if (simPos) { simPos = null; mode = null; planKey = ''; setModeButtons(); renderPlay(); return; }
  mode = mode === 'me' ? null : 'me'; setModeButtons();
};
setModeButtons();

/* ---------- map ---------- */
function makeFrame(h) {
  const T = h.tee, dir = E.unit(E.sub(h.greenCentre, T)), perp = E.right(dir);
  return {
    to: p => { const v = E.sub(p, T); return [E.dot(v, perp), -E.dot(v, dir)]; },
    from: s => E.add(T, E.add(E.mul(perp, s[0]), E.mul(dir, -s[1])))
  };
}
const pinOf = () => { const hs = round && round.holes[holeIdx]; return hs && hs.pin ? C.proj.xy(hs.pin[0], hs.pin[1]) : hole().pin; };
/* Screen px kept clear round the map (DESIGN.md "Map", safe frame): 12 px inset, 48 px tool column and 12 px gap on the left.
   The bottom is 24, not 16, so a mark never lands under the 21 px OpenStreetMap credit. */
const MAP_SAFE = { t: 16, r: 16, b: 24, l: 72 };
/* The frame fits mark centres, so add room for the marks themselves: the pin flag stands 25 px above the cup, the golfer is 10 px across its ring. */
const MAP_MARK = { t: 26, r: 10, b: 10, l: 10 };
/* Zones that labels keep out of: the tool column (bottom left) and the OpenStreetMap credit (bottom right). */
const MAP_TOOLS = { w: 72, h: 184 }, MAP_CREDIT = { w: 184, h: 24 }, MAP_HOME = { w: 116, h: 64 };
/* The smallest strip above an open sheet worth refitting the hole into. */
const MAP_MIN_STRIP = 152;
const GREEN_GUESS_R = 14; /* metres: a typical green, drawn when none is mapped */
/* The map's real size, and how much of it shows above an open sheet (fixes R13). */
function mapView() {
  const svg = $('#map'), r = svg.getBoundingClientRect();
  const W = r.width || svg.clientWidth || 360, H = r.height || svg.clientHeight || 600;
  let visH = H;
  const sh = $('#sheet');
  if (sh && sh.classList.contains('on') && r.height) {
    const sr = sh.getBoundingClientRect();
    /* Take off the slide in transform, so the map refits once for where the sheet comes to rest. */
    let ty = 0;
    const tf = getComputedStyle(sh).transform;
    if (tf && tf !== 'none' && window.DOMMatrixReadOnly) ty = new DOMMatrixReadOnly(tf).m42;
    const top = sr.top - ty - r.top;
    if (top < H) visH = Math.max(0, top);
  }
  return { W, H, visH };
}
/* Outline of this hole's green, or a typical green round the hole end when OpenStreetMap has none. */
function greenRing(h) {
  if (h.green) return h.green.outer[0];
  const c = h.greenCentre, ring = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI; ring.push([c[0] + GREEN_GUESS_R * Math.cos(a), c[1] + GREEN_GUESS_R * Math.sin(a)]); }
  return ring;
}
/* The caddie's aim point and the edge of its shot pattern oval, in world metres. */
function aimMarks(O, n) {
  const r = planRes;
  if (!r || !r.best || !r.best.A || r.kind === 'putt' || r.kind === 'error') return null;
  const B = r.best, A = B.A, dir = E.unit(E.sub(A, O)), perp = E.right(dir), rx = 2 * B.sd.lat, ry = 2 * B.sd.dist, edge = [];
  /* the oval sits where the shots land: the aim point moved by wind drift and the golfer's lean */
  const shiftYd = ((B.pl && B.pl.drift) || 0) + (B.biasYd || 0), L = E.add(A, E.mul(perp, shiftYd * M));
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; edge.push(E.add(L, E.add(E.mul(perp, rx * Math.cos(a)), E.mul(dir, ry * Math.sin(a))))); }
  return { A, L, rx, ry, edge, shiftYd };
}
function computeViewBox(h, O, oMode) {
  const v = mapView(), W = v.W, H = v.H;
  /* Fit above the sheet when one covers the map and leaves a useful strip; otherwise use the whole map. */
  const fitH = v.visH < H && v.visH >= MAP_MIN_STRIP ? v.visH : H;
  const green = greenRing(h), pin = pinOf(), aim = aimMarks(O, 16);
  let pts, minSpan;
  if (zoom === 'green') {
    pts = green.concat([pin]);
    if (aim && E.dist(aim.A, h.greenCentre) < 60) pts = pts.concat(aim.edge, [aim.A]);
    minSpan = 50;
  } else {
    const near = oMode !== 'tee' && E.dist(O, h.greenCentre) * YD < 240;
    pts = near ? [O] : h.line.concat([O]);
    pts = pts.concat(green, [pin]);
    if (aim) pts = pts.concat(aim.edge, [aim.A]);
    minSpan = near ? 80 : 120;
  }
  const sp = pts.map(frame.to);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of sp) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  const L = MAP_SAFE.l + MAP_MARK.l, T = MAP_SAFE.t + MAP_MARK.t;
  const sw = Math.max(40, W - L - MAP_SAFE.r - MAP_MARK.r), sh = Math.max(40, fitH - T - MAP_SAFE.b - MAP_MARK.b);
  let pxm = Math.min(sw / Math.max(x1 - x0, 1), sh / Math.max(y1 - y0, 1));
  pxm = Math.min(pxm, Math.min(sw, sh) / minSpan);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const x = cx - (L + sw / 2) / pxm, y = cy - (T + sh / 2) / pxm;
  /* The view box keeps the SVG's own aspect, so screen px map to metres the same way on both axes. */
  return { x, y, w: W / pxm, h: H / pxm, pxm, W, H, fitH };
}
function ringPath(r) { return 'M' + r.map(p => { const s = frame.to(p); return s[0].toFixed(1) + ' ' + s[1].toFixed(1); }).join('L') + 'Z'; }
function featPath(f) { return f.outer.concat(f.inner).map(ringPath).join(''); }
function linePath(l) { return 'M' + l.map(p => { const s = frame.to(p); return s[0].toFixed(1) + ' ' + s[1].toFixed(1); }).join('L'); }

/* Points on the hole line at a straight distance from the pin, like sprinkler head markers. yds must be ascending. */
function markerPoints(h, pin, yds) {
  const line = h.line, L = h.length, step = 2, out = [];
  let k = 0, sPrev = L, dPrev = E.dist(E.pointAt(line, L).p, pin);
  while (k < yds.length && dPrev >= yds[k] * M) k++;
  for (let s = L - step; s > -step && k < yds.length; s -= step) {
    const sc = Math.max(0, s), dc = E.dist(E.pointAt(line, sc).p, pin);
    while (k < yds.length && dc >= yds[k] * M) {
      const want = yds[k] * M, sAt = sc + (sPrev - sc) * (dc - want) / ((dc - dPrev) || 1);
      out.push({ y: yds[k], s: sAt, at: E.pointAt(line, sAt) });
      k++;
    }
    sPrev = sc; dPrev = dc;
    if (sc === 0) break;
  }
  return out;
}
/* Box of a map label beside the point m (user units), on side 1 (right) or -1 (left). */
function labelBox(m, s, size, side, gap) {
  const w = String(s).length * 0.6 * size, pad = size / 8, x = m[0] + side * gap;
  return { x, y: m[1] + 0.36 * size, anchor: side > 0 ? 'start' : 'end',
    x0: (side > 0 ? x : x - w) - pad, x1: (side > 0 ? x + w : x) + pad, y0: m[1] - 0.36 * size - pad, y1: m[1] + 0.36 * size + pad };
}
function boxHits(b, ob) {
  if (ob.r != null) {
    const cx = Math.max(b.x0, Math.min(ob.x, b.x1)), cy = Math.max(b.y0, Math.min(ob.y, b.y1));
    return (cx - ob.x) * (cx - ob.x) + (cy - ob.y) * (cy - ob.y) < ob.r * ob.r;
  }
  if (ob.seg) return segHitsBox(ob.seg[0], ob.seg[1], { x0: b.x0 - ob.pad, y0: b.y0 - ob.pad, x1: b.x1 + ob.pad, y1: b.y1 + ob.pad });
  if (ob.pts) return ob.pts.some(p => p[0] > b.x0 - ob.pad && p[0] < b.x1 + ob.pad && p[1] > b.y0 - ob.pad && p[1] < b.y1 + ob.pad)
    || (ob.area && inPoly([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], ob.pts));
  return b.x0 < ob.x1 && b.x1 > ob.x0 && b.y0 < ob.y1 && b.y1 > ob.y0;
}
/* Does the segment a-b cross the box? Liang-Barsky clipping. */
function segHitsBox(a, c, r) {
  const dx = c[0] - a[0], dy = c[1] - a[1];
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, a[0] - r.x0], [dx, r.x1 - a[0]], [-dy, a[1] - r.y0], [dy, r.y1 - a[1]]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
function segsCross(p, q, a, c) {
  const cr = (o, x, y) => (x[0] - o[0]) * (y[1] - o[1]) - (x[1] - o[1]) * (y[0] - o[0]);
  return cr(p, q, a) * cr(p, q, c) < 0 && cr(a, c, p) * cr(a, c, q) < 0;
}
function inPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], c = poly[j];
    if ((a[1] > p[1]) !== (c[1] > p[1]) && p[0] < (c[0] - a[0]) * (p[1] - a[1]) / (c[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
/* Labels slide away from the shot pattern oval in 4 px steps, up to 24 px, before they try the other side (DESIGN.md V1-4). */
const LABEL_SLIDE = { step: 4, max: 24 };
/* Try the preferred side, then the other. While a label only touches obstacles it can move away from (the oval's edge, marked soft,
   or the aim marker, marked away, when the label is on the far side of it), it slides outward on the same side.
   Any other obstacle (pin, golfer, another mark or label) sends it straight to the other side, so a label never touches one.
   Returns null when both sides fail, and the label is dropped (DESIGN.md "Distance markers and labels", V1-4). u is metres per screen px. */
function placeLabel(m, s, size, side, gap, obstacles, inView, u) {
  for (const sd of [side, -side]) {
    const canSlide = ob => ob.soft || (ob.away && sd * (ob.x - m[0]) <= 2 * u);
    for (let i = 0; i * LABEL_SLIDE.step <= LABEL_SLIDE.max; i++) {
      const b = labelBox(m, s, size, sd, gap + i * LABEL_SLIDE.step * u);
      if (!inView(b)) break;
      const hits = obstacles.filter(ob => boxHits(b, ob));
      if (!hits.length) return b;
      if (!hits.every(canSlide)) break;
    }
  }
  return null;
}
/* Target point leg label (V2-5): beside the leg a-b, on the side away from the other leg's far end o.
   Any obstacle slides it away from the leg in 4 px steps, up to 24 px, before it tries the other side. It starts at the leg's
   midpoint; if both sides fail there it tries further along the same leg (a short leg can run almost wholly inside the oval),
   and only then is it dropped (the panel still shows both numbers). A label never slides across a line (the aim line, the other leg),
   so it always stays beside its own leg. obstacles must not hold the label's own leg. gap is the space from the leg to the label's box. */
function placeLegLabel(a, c, o, s, size, gap, obstacles, inView, u) {
  const d = E.unit(E.sub(c, a));
  let n = [-d[1], d[0]];
  if (n[0] * (o[0] - (a[0] + c[0]) / 2) + n[1] * (o[1] - (a[1] + c[1]) / 2) > 0) n = [-n[0], -n[1]];
  const w = String(s).length * 0.6 * size, pad = size / 8, hw = w / 2 + pad, hh = 0.36 * size + pad;
  for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    const at = [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f];
    for (const sd of [1, -1]) {
      const nx = n[0] * sd, ny = n[1] * sd, ext = Math.abs(nx) * hw + Math.abs(ny) * hh;
      for (let i = 0; i * LABEL_SLIDE.step <= LABEL_SLIDE.max; i++) {
        const r = gap + i * LABEL_SLIDE.step * u + ext, cx = at[0] + nx * r, cy = at[1] + ny * r;
        const b = { x: cx, y: cy + 0.36 * size, anchor: 'middle', x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh };
        if (!inView(b) || obstacles.some(ob => ob.seg && segsCross(at, [cx, cy], ob.seg[0], ob.seg[1]))) break;
        if (!obstacles.some(ob => boxHits(b, ob))) return b;
      }
    }
  }
  return null;
}

let lastMap = null, mapRaf = 0;
function drawMap(h, O, oMode) {
  lastMap = [h, O, oMode];
  frame = makeFrame(h);
  vb = computeViewBox(h, O, oMode);
  const u = 1 / vb.pxm; /* metres per screen pixel */
  const n1 = v => v.toFixed(1), n2 = v => v.toFixed(2), px = v => (v * u).toFixed(2);
  const svg = $('#map');
  svg.setAttribute('viewBox', [vb.x, vb.y, vb.w, vb.h].map(n1).join(' '));
  const byT = {}; h.feats.forEach(f => { (byT[f.t] = byT[f.t] || []).push(f); });
  const ACC = 'var(--accent)', INK = 'var(--map-ink)', HALO = 'var(--map-halo)';
  const circ = (c, r, attrs) => '<circle cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" r="' + n2(r) + '" ' + attrs + '/>';
  const seg = (a, b, attrs) => '<line x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '" ' + attrs + '/>';
  /* Patterns in screen px: mowing bands 42 px wide across the line of play, two tree dots per 9 px tile. */
  let out = '<defs><pattern id="mow" width="' + px(84) + '" height="' + px(84) + '" patternUnits="userSpaceOnUse"><rect width="100%" height="50%" fill="var(--map-mow)"/></pattern>'
    + '<pattern id="trees" width="' + px(9) + '" height="' + px(9) + '" patternUnits="userSpaceOnUse"><circle cx="' + px(3) + '" cy="' + px(3) + '" r="' + px(2.6) + '" fill="' + INK + '" fill-opacity=".18"/><circle cx="' + px(7.5) + '" cy="' + px(7.5) + '" r="' + px(2) + '" fill="' + INK + '" fill-opacity=".14"/></pattern></defs>';
  out += '<rect x="' + n1(vb.x - 500) + '" y="' + n1(vb.y - 500) + '" width="' + n1(vb.w + 1000) + '" height="' + n1(vb.h + 1000) + '" fill="var(--map-rough)"/>';
  const each = (t, fn) => (byT[t] || []).forEach(fn);
  each('woods', f => { const d = featPath(f); out += '<path d="' + d + '" fill="var(--map-woods)" fill-rule="evenodd"/><path d="' + d + '" fill="url(#trees)" fill-rule="evenodd"/>'; });
  each('fairway', f => { const d = featPath(f); out += '<path d="' + d + '" fill="var(--map-fairway)" fill-rule="evenodd"/><path d="' + d + '" fill="url(#mow)" fill-rule="evenodd"/>'; });
  /* Thin data: with no fairway mapped, a faint corridor along the hole line keeps the shape of the hole readable without claiming a real fairway. */
  if (!byT.fairway && h.par > 3 && h.length > 60) {
    const s0 = Math.min(h.length * 0.3, 140), s1 = Math.max(s0, h.length - 25), pts = [];
    for (let s = s0; s < s1; s += 10) pts.push(E.pointAt(h.line, s).p);
    pts.push(E.pointAt(h.line, s1).p);
    if (pts.length > 1) out += '<path d="' + linePath(pts) + '" fill="none" stroke="var(--map-fairway)" stroke-opacity=".35" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  each('tee', f => { out += '<path d="' + featPath(f) + '" fill="var(--map-tee)" fill-rule="evenodd" stroke="' + INK + '" stroke-opacity=".2" stroke-width="' + px(1) + '"/>'; });
  if (!h.teeBoxes || !h.teeBoxes.length) out += '<rect x="-5" y="-3" width="10" height="6" fill="var(--map-tee)" stroke="' + INK + '" stroke-opacity=".2" stroke-width="' + px(1) + '"/>';
  each('path', f => { out += '<path d="' + linePath(f.line) + '" fill="none" stroke="var(--map-path)" stroke-opacity=".8" stroke-width="' + px(2.5) + '" stroke-linecap="round" stroke-linejoin="round"/>'; });
  each('water', f => { out += '<path d="' + featPath(f) + '" fill="var(--map-water)" fill-rule="evenodd" stroke="var(--map-water-edge)" stroke-width="' + px(1.5) + '"/>'; });
  each('stream', f => { out += '<path d="' + linePath(f.line) + '" fill="none" stroke="var(--map-water)" stroke-width="' + n2(Math.max(f.w, 3 * u)) + '" stroke-linecap="round" stroke-linejoin="round"/>'; });
  each('bunker', f => { out += '<path d="' + featPath(f) + '" fill="var(--map-sand)" fill-rule="evenodd" stroke="var(--map-sand-edge)" stroke-width="' + px(1) + '"/>'; });
  each('green', f => { out += '<path d="' + featPath(f) + '" fill="' + (f === h.green ? 'var(--map-green)' : 'var(--map-fringe)') + '" fill-rule="evenodd" stroke="var(--map-fringe)" stroke-width="' + px(3) + '" stroke-linejoin="round"/>'; });
  /* Thin data: no green mapped, so draw a typical green at the hole end with a dashed ring to show it is a guess. */
  if (!h.green) out += circ(frame.to(h.greenCentre), GREEN_GUESS_R, 'fill="var(--map-green)" stroke="var(--map-fringe)" stroke-width="' + px(3) + '" stroke-dasharray="' + px(6) + ' ' + px(4) + '"');
  /* Out of bounds, like white stakes. */
  each('oob', f => {
    const d = f.outer ? featPath(f) : f.line ? linePath(f.line) : '';
    if (d) out += '<path d="' + d + '" fill="none" stroke="' + HALO + '" stroke-width="' + px(4) + '"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + px(2) + '" stroke-dasharray="' + px(2) + ' ' + px(6) + '"/>';
  });
  out += '<path d="' + linePath(h.line) + '" fill="none" stroke="var(--map-line)" stroke-width="' + px(1.5) + '" stroke-dasharray="' + px(6) + ' ' + px(5) + '"/>';

  const pin = pinOf(), pp = frame.to(pin), g = frame.to(O);
  const aim = aimMarks(O, 32), A = aim ? frame.to(aim.A) : null, t = target ? frame.to(target) : null;
  /* Small oval (V1-4): under 14 px short radius on screen, the aim marker is its centre dot only, so ring and dashes do not merge. */
  const aimDotOnly = aim && Math.min(aim.rx, aim.ry) * vb.pxm < 14;
  const inBox = (p, m) => p[0] > vb.x - m && p[0] < vb.x + vb.w + m && p[1] > vb.y - m && p[1] < vb.y + vb.h + m;

  /* Distance markers at 100, 150 and 200 yd from the pin in course colours, and a 250 tick. Not in green view, and not behind the golfer. */
  const marks = [];
  if (zoom !== 'green') {
    const dGolfer = E.dist(O, pin) * YD;
    markerPoints(h, pin, [100, 150, 200, 250]).forEach(mk => {
      if (mk.s < 20 || mk.y > dGolfer - 5) return; /* on the tee box, behind the golfer or a step ahead */
      const m = frame.to(mk.at.p);
      /* Skip a marker off the map, under the golfer or the target point, or hidden by the aim marker: within 9 px of the aim point
         with the ring, 4 px with the centre dot only, which is drawn over the disc (V2-2). */
      const near = (c, r) => c && Math.hypot(m[0] - c[0], m[1] - c[1]) < r * u;
      if (!inBox(m, 0) || near(g, 20) || near(A, aimDotOnly ? 4 : 9) || near(t, 16)) return;
      const q = frame.to(E.add(mk.at.p, mk.at.dir)), d = E.unit(E.sub(q, m));
      marks.push({ y: mk.y, m, d });
    });
  }
  /* Tracked shots and the oval's edge are obstacles for the labels, so work them out before placing labels. */
  const hs = round && round.holes[holeIdx];
  const placed = hs ? hs.shots.filter(s => s.lat != null) : [];
  const shotPts = placed.map(s => frame.to(C.proj.xy(s.lat, s.lon)));
  const ovalEdge = aim ? aim.edge.map(frame.to) : null;
  /* Marker labels: beside the marker, away from the aim point, sliding outward off the oval and the aim marker;
     the pin, golfer and other marks send a label to the other side. A mark whose label is dropped is not drawn (V1-4). */
  const obstacles = [{ x: pp[0], y: pp[1], r: 5 * u }, { x0: pp[0] - 3 * u, y0: pp[1] - 25 * u, x1: pp[0] + 15 * u, y1: pp[1] + 2 * u }, { x: g[0], y: g[1], r: 11.5 * u }];
  /* The aim marker: its ring with 2 px to spare, or its centre dot on a small oval. Sliding outward moves a label away from it. */
  if (A) obstacles.push({ x: A[0], y: A[1], r: (aimDotOnly ? 5 : 11.5) * u, away: true });
  if (ovalEdge) obstacles.push({ pts: ovalEdge, pad: 2 * u, soft: true });
  /* The target point and its legs: a leg sends a marker label to the other side, so a leg never runs through a number
     and never separates a number from its mark (V2-5). */
  if (t) obstacles.push({ x: t[0], y: t[1], r: 11 * u }, { seg: [g, t], pad: 2 * u, leg: 0 }, { seg: [t, pp], pad: 2 * u, leg: 1 });
  shotPts.forEach(s => obstacles.push({ x: s[0], y: s[1], r: 6 * u }));
  marks.forEach(k => { k.ob = { x: k.m[0], y: k.m[1], r: 7 * u }; obstacles.push(k.ob); });
  const visBottom = vb.y + vb.fitH * u;
  const inView = b => b.x0 > vb.x + 4 * u && b.x1 < vb.x + vb.w - 4 * u && b.y0 > vb.y + 4 * u && b.y1 < visBottom - 4 * u
    && !(b.x0 < vb.x + MAP_TOOLS.w * u && b.y1 > vb.y + vb.h - MAP_TOOLS.h * u)
    && !(b.x0 < vb.x + MAP_HOME.w * u && b.y0 < vb.y + MAP_HOME.h * u)
    && !(b.x1 > vb.x + vb.w - MAP_CREDIT.w * u && b.y1 > vb.y + vb.h - MAP_CREDIT.h * u);
  const fs = 15 * u;
  marks.forEach(k => {
    const side = A && Math.abs(A[0] - k.m[0]) > 2 * u ? (A[0] > k.m[0] ? -1 : 1) : 1;
    k.b = placeLabel(k.m, k.y, fs, side, 10 * u, obstacles, inView, u);
    if (k.b) obstacles.push(k.b);
    else obstacles.splice(obstacles.indexOf(k.ob), 1);
  });
  const drawMarks = () => marks.forEach(k => {
    if (!k.b) return;
    if (k.y === 250) {
      const n = [-k.d[1] * 6 * u, k.d[0] * 6 * u], a = [k.m[0] - n[0], k.m[1] - n[1]], b = [k.m[0] + n[0], k.m[1] + n[1]];
      out += seg(a, b, 'stroke="' + HALO + '" stroke-width="' + px(4) + '" stroke-linecap="round"') + seg(a, b, 'stroke="#fff" stroke-width="' + px(2) + '" stroke-linecap="round"');
    } else out += circ(k.m, 5 * u, 'fill="var(--marker-' + k.y + ')" stroke="' + INK + '" stroke-width="' + px(1.5) + '"');
  });

  /* widest landing area from the tee */
  if (planRes && planRes.window && !planRes.window.uniform) {
    const wdw = planRes.window;
    [wdw.from, wdw.to].forEach(sy => {
      const pt = E.pointAt(h.line, sy * M), c = E.add(pt.p, E.mul(E.right(pt.dir), (wdw.centre || 0) * M)), hw = wdw.w / 2 * M;
      const a = frame.to(E.add(c, E.mul(E.right(pt.dir), -hw))), b = frame.to(E.add(c, E.mul(E.right(pt.dir), hw)));
      out += seg(a, b, 'stroke="' + HALO + '" stroke-width="' + px(4) + '"') + seg(a, b, 'stroke="#fff" stroke-width="' + px(2) + '" stroke-dasharray="' + px(2) + ' ' + px(3) + '"');
    });
  }
  /* tracked shots */
  if (placed.length) {
    if (placed.length > 1) out += '<path d="' + linePath(placed.map(s => C.proj.xy(s.lat, s.lon))) + '" fill="none" stroke="#fff" stroke-width="' + px(1.5) + '"/>';
    shotPts.forEach(s => { out += circ(s, 4 * u, 'fill="#fff" stroke="' + INK + '" stroke-width="' + px(1.5) + '"'); });
  }
  /* caddie plan: aim line and shot pattern oval, then the discs, then the aim marker, each yellow mark over a dark halo */
  if (aim) {
    const dx = A[0] - g[0], dy = A[1] - g[1], dl = Math.hypot(dx, dy) || 1, ringR = aimDotOnly ? 3 : 7;
    if (dl > (ringR + 2) * u) {
      const end = [A[0] - dx / dl * ringR * u, A[1] - dy / dl * ringR * u];
      out += seg(g, end, 'stroke="' + HALO + '" stroke-width="' + px(4) + '"') + seg(g, end, 'stroke="' + ACC + '" stroke-width="' + px(2) + '"');
    }
    const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90, Lp = frame.to(aim.L);
    const ell = '<ellipse cx="' + n1(Lp[0]) + '" cy="' + n1(Lp[1]) + '" rx="' + n1(aim.rx) + '" ry="' + n1(aim.ry) + '" transform="rotate(' + n1(ang) + ' ' + n1(Lp[0]) + ' ' + n1(Lp[1]) + ')" ';
    out += ell + 'fill="var(--map-oval-fill)" stroke="' + HALO + '" stroke-width="' + px(4) + '"/>';
    out += ell + 'fill="none" stroke="' + ACC + '" stroke-width="' + px(2) + '" stroke-dasharray="' + px(5) + ' ' + px(4) + '"/>';
    const sl = Math.hypot(Lp[0] - A[0], Lp[1] - A[1]);
    if (Math.abs(aim.shiftYd) >= 3 && sl > 14 * u) {
      const ux = (Lp[0] - A[0]) / sl, uy = (Lp[1] - A[1]) / sl, a0 = [A[0] + ux * 9 * u, A[1] + uy * 9 * u], tip = [Lp[0] - ux * 3 * u, Lp[1] - uy * 3 * u];
      const w1 = [tip[0] - ux * 6 * u - uy * 4 * u, tip[1] - uy * 6 * u + ux * 4 * u], w2 = [tip[0] - ux * 6 * u + uy * 4 * u, tip[1] - uy * 6 * u - ux * 4 * u];
      const head = '<path d="M' + n1(w1[0]) + ' ' + n1(w1[1]) + 'L' + n1(tip[0]) + ' ' + n1(tip[1]) + 'L' + n1(w2[0]) + ' ' + n1(w2[1]) + '" fill="none" stroke-linecap="round" stroke-linejoin="round" ';
      out += seg(a0, tip, 'stroke="' + HALO + '" stroke-width="' + px(4) + '"') + head + 'stroke="' + HALO + '" stroke-width="' + px(4) + '"/>';
      out += seg(a0, tip, 'stroke="' + ACC + '" stroke-width="' + px(2) + '" stroke-dasharray="' + px(3) + ' ' + px(3) + '"') + head + 'stroke="' + ACC + '" stroke-width="' + px(2) + '"/>';
    }
  }
  /* distance discs and the 250 tick: over the oval, under the aim marker (V2-2) */
  drawMarks();
  if (aim) {
    if (!aimDotOnly) out += circ(A, 7 * u, 'fill="none" stroke="' + HALO + '" stroke-width="' + px(4.5) + '"') + circ(A, 7 * u, 'fill="none" stroke="' + ACC + '" stroke-width="' + px(2.5) + '"');
    out += circ(A, 3 * u, 'fill="' + HALO + '"') + circ(A, 2 * u, 'fill="' + ACC + '"');
  }
  /* marker labels, drawn after the oval so it never hides a number */
  marks.forEach(k => { if (k.b) out += txt(k.b.x, k.b.y, k.y, fs, k.b.anchor); });
  /* pin: white staff with a halo, red flag, white cup */
  const top = [pp[0], pp[1] - 22 * u];
  out += seg(pp, [top[0], top[1] - 0.5 * u], 'stroke="' + HALO + '" stroke-width="' + px(4) + '"') + seg(pp, top, 'stroke="#fff" stroke-width="' + px(2) + '"')
    + '<path d="M' + n1(top[0]) + ' ' + n1(top[1]) + 'l' + n2(13 * u) + ' ' + n2(4.5 * u) + 'l' + n2(-13 * u) + ' ' + n2(4.5 * u) + 'z" fill="var(--map-pin)" stroke="#fff" stroke-width="' + px(1) + '" stroke-linejoin="round"/>'
    + circ(pp, 2.5 * u, 'fill="#fff" stroke="' + INK + '" stroke-width="' + px(1) + '"');
  /* target point (tap with no tool on) */
  if (t) {
    const d1 = yd(E.dist(O, target)), d2 = yd(E.dist(target, pin));
    const legs = '<polyline points="' + [g, t, pp].map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '" fill="none" stroke-linejoin="round" ';
    out += legs + 'stroke="' + HALO + '" stroke-width="' + px(4) + '"/>' + legs + 'stroke="#fff" stroke-width="' + px(2) + '"/>';
    out += circ(t, 9 * u, 'fill="#fff" fill-opacity=".25" stroke="#fff" stroke-width="' + px(2) + '"');
    const fs2 = 17 * u;
    /* Leg labels avoid everything a marker label does (both legs included), plus the aim line and the inside of the oval (V2-5). */
    const legObs = obstacles.slice();
    if (aim) legObs.push({ seg: [g, A], pad: 2 * u }, { pts: ovalEdge, pad: 2 * u, area: true });
    [[g, t, pp, d1], [t, pp, g, d2]].forEach(([a, b, o, d], li) => {
      const lb = placeLegLabel(a, b, o, d, fs2, 6 * u, legObs.filter(ob => ob.leg !== li), inView, u);
      if (lb) { out += txt(lb.x, lb.y, d, fs2, lb.anchor); legObs.push(lb); }
    });
  }
  /* golfer, drawn last so it is always on top */
  if (oMode === 'gps' && pos) out += circ(g, Math.max(pos.acc, 3), 'fill="#fff" fill-opacity=".15" stroke="#fff" stroke-opacity=".4" stroke-width="' + px(1) + '"');
  out += circ(g, 8 * u, 'fill="' + (oMode === 'sim' ? ACC : '#fff') + '" stroke="' + INK + '" stroke-width="' + px(3) + '"');
  svg.innerHTML = out;
}
/* Map label: font-ui 700 with tabular numerals, white over a dark halo a quarter of the font size wide. */
function txt(x, y, s, size, anchor) {
  return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + size.toFixed(2) + '" text-anchor="' + anchor + '" fill="var(--map-label)" font-weight="700" style="font-family:var(--font-ui,var(--ui));font-variant-numeric:tabular-nums" paint-order="stroke" stroke="var(--map-halo)" stroke-width="' + (size / 4).toFixed(2) + '" stroke-linejoin="round">' + esc(s) + '</text>';
}
/* Redraw the map when its size changes or a sheet opens or closes over it, so the refit above the sheet (R13) follows. */
function redrawMap() {
  if (mapRaf) return;
  mapRaf = requestAnimationFrame(() => {
    mapRaf = 0;
    if (lastMap && C && lastMap[0] === hole() && $('#play').classList.contains('on')) drawMap(lastMap[0], lastMap[1], lastMap[2]);
  });
}
(function watchMapCover() {
  const sh = $('#sheet');
  if (sh) new MutationObserver(redrawMap).observe(sh, { attributes: true, attributeFilter: ['class'] });
  if (window.ResizeObserver) { const ro = new ResizeObserver(redrawMap); ro.observe($('#map')); if (sh) ro.observe(sh); }
})();
$('#map').addEventListener('click', e => {
  if (!vb || !frame) return;
  const r = $('#map').getBoundingClientRect();
  const sx = vb.x + (e.clientX - r.left) / r.width * vb.w, sy = vb.y + (e.clientY - r.top) / r.height * vb.h;
  const w = frame.from([sx, sy]);
  if (mode === 'pin') {
    const h = hole();
    if (h.green && E.featDist(w, h.green) > 6) { toast('Tap on the green to place the flag'); return; }
    const ll = C.proj.ll(w[0], w[1]); holeState().pin = ll; saveRound();
    mode = null; setModeButtons(); planKey = ''; renderPlay(); return;
  }
  if (mode === 'me') { simPos = w; mode = null; target = null; setModeButtons(); planKey = ''; renderPlay(); return; }
  target = target && E.dist(target, w) < 12 / vb.pxm * 3 ? null : w;
  renderPlay();
});

/* ---------- caddie ---------- */
function envFor(O, T) {
  if (!settings.playsLike) return null;
  const eo = env.elev[ekey(O)], et = env.elev[ekey(T)];
  return { wind: env.wind, tempC: env.tempC, elevO: eo == null ? null : eo, elevT: et == null ? null : et };
}
function schedulePlan(h, O, oMode) {
  const pin = pinOf();
  const key = [holeIdx, Math.round(O[0] / 3), Math.round(O[1] / 3), Math.round(pin[0]), Math.round(pin[1]), env.weatherAt, Object.keys(env.elev).length, settings.hcp, settings.useSim, simSessions.length].join('|');
  if (key === planKey) return;
  planKey = key;
  clearTimeout(planTimer);
  needElev([O, pin]);
  planTimer = setTimeout(() => {
    try {
      const ctx = E.holeContext(C, h, pin, settings.hcp);
      const r = E.plan(O, ctx, h, settings.bag, settings.hcp, envFor(O, pin), settings.useSim !== false && simSessions.length ? personalPattern : null);
      r.notes = E.greenNotes(h, ctx, O);
      if (r.kind === 'positional' && r.onTee) {
        const drv = settings.bag.reduce((m, c) => Math.max(m, c.carry + c.roll), 0);
        r.profile = E.fairwayProfile(h, ctx, 150, drv + 40);
        r.window = E.widestWindow(r.profile, drv);
      }
      r.ctx = ctx;
      r.O = O;
      planRes = r;
    } catch (err) { planRes = { kind: 'error', msg: err.message }; }
    drawMap(h, O, oMode);
    renderCaddie(O);
  }, 60);
}
/* where a tee shot finishes across the fairway: short for the panel, longer for the sheet */
function finWords(B, short) {
  if (B.fin != null) return Math.abs(B.fin) < 3 ? (short ? 'fairway middle' : 'in the middle of the fairway') : Math.abs(B.fin) + ' yd ' + (B.fin < 0 ? 'left' : 'right') + (short ? ' of middle' : ' of the fairway middle');
  return Math.abs(B.finLine) < 3 ? 'on the hole line' : Math.abs(B.finLine) + ' yd ' + (B.finLine < 0 ? 'left' : 'right') + ' of the hole line';
}
function shiftCause(B) {
  const w = (B.pl && B.pl.drift) || 0, b = B.biasYd || 0;
  return Math.abs(w) >= 2 && Math.abs(b) >= 2 ? 'Wind and lean' : Math.abs(w) >= Math.abs(b) ? 'The wind' : 'Your lean';
}
/* how far to aim off the finish spot for wind and lean, 3 yd or more: "Aim 33 yd right for the wind" */
function aimOffText(B) {
  const t = Math.round(B.shiftYd || 0);
  if (Math.abs(t) < 3) return '';
  return 'Aim ' + Math.abs(t) + ' yd ' + (t < 0 ? 'right' : 'left') + ' for ' + shiftCause(B).replace(/^The /, 'the ').replace(/^Your /, 'your ').replace(/^Wind and lean$/, 'wind and lean');
}
/* one sentence on why the better tee club scores better: the trouble the other finds more often, or distance */
function whyClub(top, other, leaves) {
  const pct = v => Math.round(v * 100) + '%';
  const cats = [['finds water or out of bounds', c => c.pWet], ['ends in the trees', c => c.pWoods || 0], ['ends in a bunker', c => c.pSand], ['misses the fairway', c => 1 - c.pFair]];
  let bestCat = null, gap = 0.05;
  cats.forEach(([verb, f]) => { const g = f(other) - f(top); if (g >= gap) { gap = g; bestCat = [verb, f]; } });
  if (bestCat) return other.club.name + ' ' + bestCat[0] + ' more often: ' + pct(bestCat[1](other)) + ' against ' + pct(bestCat[1](top)) + '.';
  const a = leaves(top), b = leaves(other);
  if (b - a >= 10) return other.club.name + ' leaves ' + b + ' yd in.';
  return '';
}
/* why the aim point is off the flag: wind drift or the golfer's lean, 5 yd or more */
function shiftNote(B) {
  const w = (B.pl && B.pl.drift) || 0, b = B.biasYd || 0, t = Math.round(w + b);
  if (Math.abs(t) < 5) return '';
  return (Math.abs(w) >= Math.abs(b) ? 'Wind: ' : 'Your lean: ') + Math.abs(t) + ' yd ' + (t > 0 ? 'right' : 'left');
}
function sideWords(la, al) {
  const parts = [];
  if (Math.abs(la) >= 3) parts.push(Math.abs(la) + ' yd ' + (la < 0 ? 'left' : 'right'));
  if (Math.abs(al) >= 3) parts.push(Math.abs(al) + ' yd ' + (al < 0 ? 'short' : 'long'));
  return parts;
}
/* one short note for the panel: kind and side, water first, one line at SE width (about 24 characters) */
function noteLine(notes) {
  if (!notes || !notes.length) return '';
  const kinds = [];
  for (const k of ['Water', 'Bunker']) {
    const list = notes.filter(n => n.label === k);
    if (!list.length) continue;
    const word = k.toLowerCase();
    let text;
    if (list.length === 1) text = word + ' ' + list[0].side;
    else {
      const toks = [];
      list.forEach(n => n.side.split(' ').forEach(t => { if (t !== 'beside' && !toks.includes(t)) toks.push(t); }));
      const both = toks.includes('left') && toks.includes('right');
      const rest = toks.filter(t => t !== 'left' && t !== 'right');
      text = word + 's ' + (both ? (rest.length ? rest.join(' ') + ' and both sides' : 'both sides') : toks.length ? toks.join(' and ') : 'around');
    }
    kinds.push(text);
  }
  let line = kinds.join(', ');
  if (line.length > 24) line = kinds[0];
  if (line.length > 24) { const n = notes[0]; line = n.label.toLowerCase() + ' ' + n.side; }
  return line.charAt(0).toUpperCase() + line.slice(1);
}
/* probability wording that stays true to the engine's numbers */
function tens(p) { return Math.round(p * 10); }
/* a difference in average strokes as "1 shot in N": 0.05 is 1 in 20 */
const oneIn = diff => { const nn = 1 / diff; return nn >= 10 ? Math.round(nn / 5) * 5 : Math.max(2, Math.round(nn)); };
/* from three quarters of a shot up, say it in shots (to the half), since "1 in 2" would hide anything worse */
const shotsText = d => { const n = Math.round(d * 2) / 2; return n + (n === 1 ? ' shot' : ' shots'); };
const savesText = d => (d >= 0.75 ? 'about ' + shotsText(d) : 'about 1 shot in ' + oneIn(d));
const extraText = d => (d >= 0.75 ? '+' + shotsText(d) : '+1 in ' + oneIn(d));
function whyText(B, flag) {
  let t = 'The yellow oval holds about 9 of your 10 shots from here' + (B.pl && Math.abs((B.pl.drift || 0) + (B.biasYd || 0)) >= 3 ? ', after the wind or your usual lean moves them from the aim point.' : '.');
  if (flag) {
    const diff = flag.e - B.e;
    if (diff >= 0.02) t += ' Aiming here saves ' + savesText(diff) + ' over aiming at the flag.';
    else t += ' Aiming here and at the flag score about the same; this aim keeps more balls on the green.';
  }
  const g = tens(B.pGreen);
  t += g >= 10 ? ' Nearly all finish on the green.' : g <= 0 ? ' Few finish on the green.' : ' About ' + g + ' in 10 finish on the green.';
  const bits = [];
  const bad = (p, name) => { if (p < 0.005) return; const n = tens(p); bits.push(n >= 1 ? 'about ' + n + ' in 10 in ' + name : 'fewer than 1 in 10 in ' + name); };
  bad(B.pSand, 'sand'); bad(B.pWet, 'water or out of bounds');
  if (!bits.length) t += ' No sand or water in range.';
  else t += ' ' + bits.join(', ').replace(/^./, c => c.toUpperCase()) + '.';
  return t;
}
function plData(pl, e) {
  const wind = !!(e && e.wind), temp = !!(e && e.tempC != null), elev = !!(e && e.elevO != null && e.elevT != null);
  return { wind, temp, elev, any: wind || temp || elev };
}
/* the wind for the panel: speed and how it blows on this shot, with an arrow where up is towards the target */
function windLine(O, T) {
  const w = env.wind;
  if (!w || w.kmh == null) return null;
  const kmh = Math.round(w.kmh);
  if (kmh < 5) return { html: 'Wind calm' };
  const rel = ((w.dir + 180 - E.bearing(O, T)) % 360 + 360) % 360, rad = rel * Math.PI / 180;
  const along = Math.cos(rad), cross = Math.sin(rad);
  const how = Math.abs(along) >= Math.abs(cross) ? (along > 0 ? 'helping' : 'into you') : (cross > 0 ? 'left to right' : 'right to left');
  const arrow = '<svg class="wxarrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><g transform="rotate(' + Math.round(rel) + ' 6 6)"><path d="M6 11V1.5M2.5 5 6 1.5 9.5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
  return { html: arrow + 'Wind ' + kmh + ' km/h ' + how };
}
function renderCaddie(O) {
  const clubEl = $('#cadClub'), textEl = $('#cadText');
  const two = (l1, l2) => { textEl.innerHTML = '<span class="ln">' + esc(l1) + '</span>' + (l2 ? '<span class="ln note">' + esc(l2) + '</span>' : ''); };
  const wxEl = $('#wx'), wl = O ? windLine(O, planRes && planRes.best && planRes.best.A ? planRes.best.A : pinOf()) : null;
  if (wl) { wxEl.innerHTML = wl.html; wxEl.hidden = false; }
  else { wxEl.textContent = 'No weather data'; wxEl.hidden = true; }
  const r = planRes;
  if (!r) { clubEl.textContent = '…'; two('Reading the hole'); return; }
  if (r.kind === 'error') { clubEl.textContent = '?'; two('Caddie error', r.msg); return; }
  if (r.kind === 'putt') { clubEl.innerHTML = 'Putter<small>' + Math.round(r.dPin * 3) + ' ft</small>'; two('Finish past the hole.'); dockToast(); return; }
  if (r.kind === 'none') { clubEl.textContent = '–'; two('No shot found from here.', 'Check your bag distances.'); return; }
  const B = r.best;
  if (r.kind === 'approach') {
    const name = (r.partial ? 'Soft ' : '') + r.club.name;
    const dat = plData(B.pl, envFor(O, pinOf()));
    const sub = dat.any && settings.playsLike ? 'plays ' + Math.round(B.pl.plays) : 'to ' + Math.round(B.pl.raw);
    clubEl.innerHTML = esc(name) + '<small>' + sub + '</small>';
    if (!wl) wxEl.hidden = !(settings.playsLike && !dat.any);
    const sw = sideWords(B.la, B.al);
    const line = !sw.length ? 'Go at the flag.' : sw.length === 1 ? sw[0] + ' of the flag.' : sw.join(', ') + '.';
    two(line, noteLine(r.notes) || shiftNote(B));
  } else {
    clubEl.innerHTML = esc(r.club.name) + '<small>to ' + Math.round(B.phys) + '</small>';
    const line = 'Finish: ' + finWords(B, true) + '.';
    let note = aimOffText(B);
    if (!note && r.window) note = r.window.uniform ? 'Fairway ' + Math.round(r.window.w) + ' yd wide' : 'Widest ' + r.window.from + ' to ' + r.window.to + ' yd';
    two(line, note);
  }
  dockToast();
}
$('#cadMain').onclick = () => {
  const r = planRes;
  if (!r || !r.best) return;
  const B = r.best, pl = B.pl;
  const sgn = v => (v >= 0 ? '+' : '') + Math.round(v);
  let html = '<h3>' + esc(r.kind === 'approach' ? (r.partial ? 'Soft ' : '') + r.club.name : r.club.name) + '</h3><dl class="detail">';
  if (r.kind === 'approach') {
    html += '<dt>Distance</dt><dd>' + Math.round(pl.raw) + ' to your aim point.';
    if (!settings.playsLike) html += ' Plays-like yardage is off in Settings.';
    else {
      const dat = plData(pl, envFor(originInfo().p, pinOf()));
      if (!dat.any) html += ' No weather or elevation data yet, so no plays-like change.';
      else {
        const parts = [];
        if (dat.wind) parts.push('wind ' + sgn(pl.wind) + ' (' + Math.round(env.wind.kmh) + ' km/h, ' + (pl.head > 1 ? 'into you' : pl.head < -1 ? 'behind you' : 'across') + ')');
        if (dat.temp) parts.push('temperature ' + sgn(pl.temp) + ' (' + Math.round(env.tempC) + '°C)');
        if (dat.elev) parts.push('elevation ' + sgn(pl.elev));
        const miss = [!dat.wind && 'wind', !dat.temp && 'temperature', !dat.elev && 'elevation'].filter(Boolean);
        html += ' Plays ' + Math.round(pl.plays) + ': ' + parts.join(', ') + '.' + (miss.length ? ' No ' + miss.join(' or ') + ' data.' : '');
      }
    }
    html += '</dd>';
    const sw = sideWords(B.la, B.al);
    html += '<dt>Aim</dt><dd>' + (sw.length ? sw.join(' and ') + ' of the flag' : 'At the flag') + (Math.abs(pl.drift) >= 2 ? '. Includes ' + Math.abs(Math.round(pl.drift)) + ' yd of wind drift to the ' + (pl.drift > 0 ? 'right' : 'left') : '') + '.</dd>';
    html += '<dt>Why</dt><dd>' + whyText(B, r.flag) + '</dd>';
  } else {
    /* tee-shot wording (DESIGN.md V3-1): no strokes to two decimals, only "1 shot in N" */
    /* the recommended club first (on a tie it can be the safer one, not the lowest score), then the rest by score */
    const top = B, ranked = [top].concat(r.byClub.filter(c => c !== top).sort((p, q) => p.e - q.e)), next = ranked[1];
    const pct = v => Math.round(v * 100) + '%';
    const leaves = c => Math.round(E.dist(c.F, pinOf()) * YD);
    let plan = 'Leaves about ' + leaves(B) + ' yd in.';
    if (r.safer) plan += ' ' + top.club.name + ' and ' + next.club.name + ' score about the same from here. ' + top.club.name + ' finds water or out of bounds less often: ' + pct(top.pWet) + ' against ' + pct(next.pWet) + '.';
    else if (next) {
      const d = next.e - top.e;
      plan += d < E.TIE ? ' ' + top.club.name + ' and ' + next.club.name + ' score about the same from here.' : ' ' + top.club.name + ' saves ' + savesText(d) + ' over ' + next.club.name + '. ' + whyClub(top, next, leaves);
    }
    html += '<dt>Plan</dt><dd>' + esc(plan.trim()) + '</dd>';
    const t = Math.round(B.shiftYd || 0);
    html += '<dt>Aim</dt><dd>The ball finishes ' + finWords(B, false) + ', where the ring is on the map. '
      + (Math.abs(t) >= 3 ? 'Aim ' + Math.abs(t) + ' yd ' + (t < 0 ? 'right' : 'left') + ' of that spot, because ' + shiftCause(B).replace(/^The /, 'the ').replace(/^Your /, 'your ').replace(/^Wind /, 'wind ') + ' ' + (/ and /.test(shiftCause(B)) ? 'move' : 'moves') + ' the ball about ' + Math.abs(t) + ' yd ' + (t < 0 ? 'left' : 'right') + '.' : 'Aim straight at it.') + '</dd>';
    const vsBest = (c, i) => (i === 0 ? 'Best' : c.e - top.e < E.TIE ? 'Same' : extraText(c.e - top.e));
    const finCell = c => { const v = c.fin != null ? c.fin : c.finLine; return Math.abs(v) < 3 ? (c.fin != null ? 'middle' : 'line') : Math.abs(v) + (v < 0 ? ' L' : ' R'); };
    html += '<dt>Club by club</dt><dd><table><tr><th>Club</th><th>Finish</th><th>Fairway</th><th>Penalty</th><th>Vs best</th></tr>' + ranked.map((c, i) => '<tr><td>' + esc(c.club.name) + '</td><td>' + finCell(c) + '</td><td>' + pct(c.pFair) + '</td><td>' + pct(c.pWet) + '</td><td>' + vsBest(c, i) + '</td></tr>').join('') + '</table>'
      + (ranked.length > 1 ? '<p style="font-size:var(--fs-small);color:var(--muted);margin:var(--space-2) 0 0">Finish is where the ball ends up on average, in yards left or right of the fairway middle (of the hole line where no fairway is mapped there). Aim off for wind and your lean as the caddie says. Fairway is the share of shots that finish on it. Penalty is the share in water or out of bounds. +1 in 20 means about one extra shot every 20 times you play that club from here, +1 shot means a whole shot more every time.</p>' : '') + '</dd>';
    if (r.profile) {
      const drv = settings.bag.reduce((m, c) => Math.max(m, c.carry + c.roll), 0);
      const at = r.profile.reduce((m, p) => (Math.abs(p.s - drv) < Math.abs(m.s - drv) ? p : m), r.profile[0]);
      if (at) html += '<dt>At your driver distance (' + at.s + ' yd)</dt><dd>Fairway ' + at.fw + ' yd wide. Gap between water, woods and out of bounds: ' + (at.safeCapped ? 'more than ' : '') + at.safe + ' yd.</dd>';
    }
  }
  if (B.personal) html += '<dt>Shot pattern</dt><dd>Uses your simulator spread for this club' + (Math.abs(B.biasYd) >= 2 ? ', including your ' + Math.round(Math.abs(B.biasYd)) + ' yd lean to the ' + (B.biasYd > 0 ? 'right' : 'left') + '. The aim point already allows for it' : '') + '.</dd>';
  if (r.notes && r.notes.length) html += '<dt>Around the green</dt><dd>' + r.notes.map(n => esc(n.label + ' ' + n.side)).join('<br>') + '</dd>';
  const h = hole(), c = r.ctx;
  html += '<dt>Map data for this hole</dt><dd>' + (h.green ? 'Green mapped' : 'No green mapped, using the hole end') + '. Fairways ' + c.fairways.length + ', bunkers ' + c.bunkers.length + ', water ' + c.water.length + ', woods ' + c.woods.length + '. The caddie only knows what OpenStreetMap shows.</dd></dl>';
  openSheet(html, null, 'half');
};

/* ---------- main render ---------- */
function renderPlay() {
  if (!C || !$('#play').classList.contains('on')) return;
  const h = hole(), info = originInfo(), O = info.p, pin = pinOf();
  $('#hNum').textContent = h.n || holeIdx + 1;
  const hs = round && round.holes[holeIdx];
  $('#hPar').textContent = 'Par ' + h.par + (hs && hs.score ? ' · Scored ' + hs.score.strokes : '');
  $('#hSub').textContent = yd(h.length) + ' yd' + (h.hcp ? ' · Hcp ' + h.hcp : '');
  /* yardage row */
  const fb = E.frontBack(O, h.green ? E.centroid(h.green.outer[0]) : pin, h.green);
  let centre = yd(E.dist(O, pin)), l1 = 'Back', v1 = fb && fb.back ? yd(fb.back) : '–', two = true, l2 = 'Front', v2 = fb ? yd(fb.front) : '–';
  if (target) { l1 = 'Target'; v1 = yd(E.dist(O, target)); two = true; l2 = 'To pin'; v2 = yd(E.dist(target, pin)); }
  $('#yC').textContent = centre; $('#yL1').textContent = l1; $('#yV1').textContent = v1; $('#yV2').textContent = v2; $('#yL2').textContent = l2;
  $('#yR2').hidden = !two;
  $('#yC').classList.toggle('stale', info.mode === 'gps' && (!!gpsErr || gpsStale()));
  if (info.mode === 'gps') {
    const a = Math.max(1, Math.round(info.acc * YD));
    if (gpsErr) setGps('No GPS', true);
    else if (a > 15) setGps('Weak GPS ±' + a + ' yd', true);
    else setGps('GPS ±' + a + ' yd', false);
  } else if (info.mode === 'sim') setGps('From a spot', true);
  else if (gpsErr) setGps(gpsErr, true);
  else setGps(pos ? 'Tee view, not on this hole' : 'Starting GPS', false);
  drawMap(h, O, info.mode);
  schedulePlan(h, O, info.mode);
}
window.addEventListener('resize', () => renderPlay());

/* ---------- shots ---------- */
$('#markBtn').onclick = () => openLog(true);
function shotRows(hs) {
  const pts = hs.shots.map(s => (s.lat != null ? C.proj.xy(s.lat, s.lon) : null));
  return hs.shots.map((s, i) => ({ s, i, d: i < pts.length - 1 && pts[i] && pts[i + 1] ? yd(E.dist(pts[i], pts[i + 1])) : null }));
}

/* ---------- scoring ---------- */
function openScoreOnly() {
  if (!round) return;
  const h = hole(), hs = holeState();
  const sc = hs.score || { strokes: h.par, putts: 2, fw: null, pen: 0 };
  const draw = b => {
    b.innerHTML = '<h3>Hole ' + (h.n || holeIdx + 1) + ', par ' + h.par + '</h3>'
      + step('Strokes', 'strokes', sc.strokes) + step('Putts', 'putts', sc.putts) + step('Penalties', 'pen', sc.pen)
      + (h.par > 3 ? '<div class="stepper"><span>Tee shot</span><div class="seg">' + ['Left', 'Fairway', 'Right'].map(v => '<button data-fw="' + v + '" aria-pressed="' + (sc.fw === v) + '">' + v + '</button>').join('') + '</div></div>' : '')
      + (hs.shots.length ? '<p class="lbl">Tracked shots. Distance runs to the next spot.</p><ul class="list shots">' + shotRows(hs).map(r => '<li><span class="d">' + (r.d != null ? r.d : '·') + '</span><select data-s="' + r.i + '"><option value="">Club</option>' + settings.bag.map(c => '<option' + (r.s.club === c.name ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select><span class="fine">' + (r.s.auto ? 'auto' : 'marked') + '</span><button class="btn small quiet" data-del="' + r.i + '">Remove</button></li>').join('') + '</ul>' : '')
      + '<div style="height:16px"></div><button class="btn primary" id="saveScore">Save and go to next hole</button>';
    b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { const k = x.dataset.k; sc[k] = Math.max(k === 'strokes' ? 1 : 0, sc[k] + (+x.dataset.d)); if (k === 'putts' && sc.putts >= sc.strokes) sc.strokes = sc.putts + 1; draw(b); });
    b.querySelectorAll('[data-fw]').forEach(x => x.onclick = () => { sc.fw = sc.fw === x.dataset.fw ? null : x.dataset.fw; draw(b); });
    b.querySelectorAll('[data-s]').forEach(x => x.onchange = () => { hs.shots[+x.dataset.s].club = x.value || null; saveRound(); });
    b.querySelectorAll('[data-del]').forEach(x => x.onclick = () => { hs.shots.splice(+x.dataset.del, 1); saveRound(); draw(b); renderPlay(); });
    b.querySelector('#saveScore').onclick = () => {
      hs.score = Object.assign({}, sc); saveRound(); closeSheet();
      if (holeIdx < C.holes.length - 1) goHole(holeIdx + 1); else openCard();
    };
  };
  openSheet('', draw, 'course');
}
function step(label, k, v) {
  return '<div class="stepper"><span>' + label + '</span><div class="ctl"><button data-k="' + k + '" data-d="-1" aria-label="Fewer ' + label.toLowerCase() + '">−</button><span class="val">' + v + '</span><button data-k="' + k + '" data-d="1" aria-label="More ' + label.toLowerCase() + '">+</button></div></div>';
}
$('#scoreBtn').onclick = () => openLog(false);
function cardHtml(r, course, cur) {
  const holes = course.holes;
  const rowsFor = (a, b) => {
    let html = '<table class="card-tbl"><tr><th>Hole</th><th>Par</th><th>Score</th><th>Putts</th></tr>', p = 0, s = 0, pu = 0, n = 0;
    for (let i = a; i < b && i < holes.length; i++) {
      const hs = r.holes[i], sc = hs && hs.score;
      p += holes[i].par; if (sc) { s += sc.strokes; pu += sc.putts; n++; }
      const diff = sc ? sc.strokes - holes[i].par : null;
      const cls = diff == null ? '' : diff <= -1 ? 'u b' : diff >= 2 ? 'u bo' : 'u';
      html += '<tr data-h="' + i + '" class="' + (i === cur ? 'cur' : '') + '"><td>' + (holes[i].n || i + 1) + '</td><td>' + holes[i].par + '</td><td><span class="' + cls + '">' + (sc ? sc.strokes : '') + '</span></td><td>' + (sc ? sc.putts : '') + '</td></tr>';
    }
    return html + '<tr><td>' + (a === 0 ? 'Out' : 'In') + '</td><td>' + p + '</td><td>' + (n ? s : '') + '</td><td>' + (n ? pu : '') + '</td></tr></table>';
  };
  return rowsFor(0, 9) + (holes.length > 9 ? '<div style="height:12px"></div>' + rowsFor(9, 18) : '');
}
function openCard() {
  if (!round) return;
  const t = roundTotals(round, C);
  openSheet('<h3>' + esc(round.courseName) + '</h3><p>' + (t.n ? t.strokes + ' through ' + t.n + ' (' + (t.toPar > 0 ? '+' : '') + t.toPar + ')' : 'No holes scored yet') + '</p>' + cardHtml(round, C, holeIdx) + '<div class="sheet-actions"><button class="btn quiet" id="leave">Leave round</button><button class="btn primary" id="fin">Finish round</button><button class="btn danger wide" id="cancel">Cancel round</button></div>', b => {
    b.querySelectorAll('tr[data-h]').forEach(x => x.onclick = () => { closeSheet(); goHole(+x.dataset.h); });
    b.querySelector('#cancel').onclick = () => confirmCancel(openCard);
    b.querySelector('#fin').onclick = () => { closeSheet(); finishRound(false); };
    b.querySelector('#leave').onclick = () => { closeSheet(); show('home'); }; /* the round stays in progress */
  }, 'course');
}
$('#cardBtn').onclick = openCard;
function roundTotals(r, course) {
  let strokes = 0, par = 0, putts = 0, n = 0, fwH = 0, fwN = 0, gir = 0, pen = 0;
  Object.entries(r.holes).forEach(([i, hs]) => {
    const sc = hs.score; if (!sc) return;
    const hp = course && course.holes[+i] ? course.holes[+i].par : 4;
    n++; strokes += sc.strokes; par += hp; putts += sc.putts; pen += sc.pen || 0;
    if (hp > 3 && sc.fw) { fwN++; if (sc.fw === 'Fairway') fwH++; }
    if (sc.strokes - sc.putts <= hp - 2) gir++;
  });
  return { strokes, par, toPar: strokes - par, putts, n, fwH, fwN, gir, pen };
}

/* ---------- history ---------- */
function renderHistory() {
  const b = $('#historyBody');
  let html = '<div class="backbar"><button class="btn small quiet" data-go="home">' + BACK + 'Back</button><h1>Past rounds</h1></div>';
  if (!rounds.length) html += '<p class="status">Finished rounds show up here.</p>';
  else html += '<ul class="list">' + rounds.map((r, i) => {
    const rec = store.get('cad.course.' + r.courseId, null), course = rec ? E.prepareCourse(rec) : null, t = roundTotals(r, course);
    return '<li><button class="item" data-r="' + i + '"><span><b>' + esc(r.courseName) + '</b><small>' + new Date(r.started).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }) + ', ' + plural(t.n, 'hole') + '</small></span><span class="go">' + (t.n ? t.strokes : '–') + '</span></button></li>';
  }).join('') + '</ul>';
  html += backupBlock();
  b.innerHTML = html;
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => showRoundSummary(rounds[+x.dataset.r]));
  bindBackup(b);
}

/* ---------- backup and restore ----------
   One file holds everything the app keeps on the phone: settings and bag, rounds (and one in progress),
   practice sessions, simulator imports and downloaded courses (old rounds need their course for stats). */
function backupBlock() {
  return '<div class="block" style="margin-top:var(--space-7)"><h2>Backup</h2><p class="note">Your rounds live only on this phone. Save a backup to Files or email it to yourself now and then, and after a new phone, restore it here.</p>'
    + '<button class="btn quiet" id="bkSave">Save a backup</button><div style="height:8px"></div><button class="btn quiet" id="bkLoad">Restore from a backup</button></div>';
}
function bindBackup(b) {
  const sv = b.querySelector('#bkSave'), ld = b.querySelector('#bkLoad');
  if (sv) sv.onclick = saveBackup;
  if (ld) ld.onclick = () => backupIn.click();
}
async function saveBackup() {
  const courses = {};
  courseIndex.forEach(c => { const rec = store.get('cad.course.' + c.id, null); if (rec) courses[c.id] = rec; });
  const data = { app: 'cAddIe', backup: 1, exported: new Date().toISOString(), settings, rounds, round, practice: practiceLog, sim: simSessions, courseIndex, courses };
  const name = 'caddie-backup-' + new Date().toLocaleDateString('en-CA') + '.json';
  const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
  /* on the iPhone the share sheet offers Save to Files and Mail; elsewhere the file downloads */
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'cAddIe backup' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const backupIn = document.createElement('input');
backupIn.type = 'file'; backupIn.accept = '.json,application/json';
backupIn.onchange = async () => {
  const f = backupIn.files[0]; backupIn.value = '';
  if (!f) return;
  let bk;
  try { bk = JSON.parse(await f.text()); } catch (e) { toast('That file is not a cAddIe backup.'); return; }
  if (!bk || !Array.isArray(bk.rounds)) { toast('That file is not a cAddIe backup.'); return; }
  const have = new Set(rounds.map(r => r.id)), newRounds = bk.rounds.filter(r => r && r.id != null && !have.has(r.id));
  const newCourses = Object.keys(bk.courses || {}).filter(id => !store.get('cad.course.' + id, null));
  const when = bk.exported ? new Date(bk.exported).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }) : 'an unknown date';
  const parts = [];
  if (newRounds.length) parts.push(plural(newRounds.length, 'round'));
  if (newCourses.length) parts.push(plural(newCourses.length, 'course'));
  if (bk.round && !round) parts.push('a round in progress');
  const adds = parts.length ? 'It has ' + parts.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' that ' + (parts.length === 1 && /^1 /.test(parts[0]) ? 'is' : 'are') + ' not on this phone yet.' : 'Every round and course in it is already on this phone.';
  openSheet('<h3>Restore this backup?</h3><p>Saved ' + esc(when) + '. ' + esc(adds) + ' Nothing on this phone is deleted.</p>'
    + (bk.settings ? '<label class="toggle"><span>Use the backup\'s bag and settings<small>Club distances, handicap, goal and practice choices</small></span><input type="checkbox" id="bkSet" checked></label>' : '')
    + '<div class="sheet-actions"><button class="btn quiet" id="bkNo">Cancel</button><button class="btn primary" id="bkYes">Restore</button></div>', sb => {
    sb.querySelector('#bkNo').onclick = closeSheet;
    sb.querySelector('#bkYes').onclick = () => {
      const useSet = !!(sb.querySelector('#bkSet') && sb.querySelector('#bkSet').checked);
      restoreBackup(bk, useSet, newRounds, newCourses);
      closeSheet();
    };
  });
};
function restoreBackup(bk, useSet, newRounds, newCourses) {
  rounds = rounds.concat(newRounds).sort((a, b) => (b.started || 0) - (a.started || 0));
  store.set('cad.rounds', rounds);
  if (bk.round && !round) { round = bk.round; saveRound(); }
  if (Array.isArray(bk.practice)) {
    const seen = new Set(practiceLog.map(p => p.date));
    practiceLog = practiceLog.concat(bk.practice.filter(p => p && !seen.has(p.date))).sort((a, b) => b.date - a.date);
    store.set('cad.practice', practiceLog);
  }
  if (Array.isArray(bk.sim)) {
    const seen = new Set(simSessions.map(x => x.imported));
    simSessions = simSessions.concat(bk.sim.filter(x => x && !seen.has(x.imported))).sort((a, b) => b.imported - a.imported);
    store.set('cad.sim', simSessions); simCache = null;
  }
  let added = 0;
  newCourses.forEach(id => {
    if (!store.set('cad.course.' + id, bk.courses[id])) return;
    const meta = (bk.courseIndex || []).find(c => c.id === id) || { id, name: bk.courses[id].name, holes: 0, fetchedAt: bk.courses[id].fetchedAt };
    courseIndex.push(meta); added++;
  });
  if (added) store.set('cad.courseIndex', courseIndex);
  if (useSet && bk.settings) { Object.assign(settings, bk.settings); saveSettings(); }
  planKey = '';
  const scr = document.querySelector('.screen.on');
  show(scr ? scr.id : 'home');
  toast('Backup restored: ' + plural(newRounds.length, 'round') + ' added.');
}
function showRoundSummary(r) {
  const rec = store.get('cad.course.' + r.courseId, null), course = rec ? E.prepareCourse(rec) : null, t = roundTotals(r, course);
  let html = '<h3>' + esc(r.courseName) + '</h3><table><tr><th>Score</th><th>To par</th><th>Putts</th><th>Fairways</th><th>GIR</th><th>Pen.</th></tr><tr><td>' + t.strokes + '</td><td>' + (t.toPar > 0 ? '+' : '') + t.toPar + '</td><td>' + t.putts + '</td><td>' + t.fwH + '/' + t.fwN + '</td><td>' + t.gir + '/' + t.n + '</td><td>' + t.pen + '</td></tr></table>';
  if (course) html += '<div style="height:14px"></div>' + cardHtml(r, course, -1);
  openSheet(html);
}

/* ---------- settings ---------- */
function trackedByClub() {
  const out = {};
  rounds.concat(round ? [round] : []).forEach(r => {
    const rec = store.get('cad.course.' + r.courseId, null); if (!rec) return;
    const P = E.makeProjector(rec.center[0], rec.center[1]);
    Object.values(r.holes).forEach(hs => {
      for (let i = 0; i < hs.shots.length - 1; i++) {
        const s = hs.shots[i]; if (!s.club || s.lat == null) continue;
        const n = hs.shots[i + 1]; if (n.lat == null || s.end === 'water' || s.end === 'ob') continue;
        const d = Math.round(E.dist(P.xy(s.lat, s.lon), P.xy(n.lat, n.lon)) * YD);
        (out[s.club] = out[s.club] || []).push(d);
      }
    });
  });
  return out;
}
const median = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
function renderSettings() {
  const b = $('#settingsBody'), tr = trackedByClub();
  b.innerHTML = '<div class="backbar"><button class="btn small quiet" data-go="home">' + BACK + 'Back</button><h1>Bag and settings</h1></div>'
    + '<div class="stepper"><span>Handicap index<small class="fine" style="display:block">Sets how wide your shot pattern is</small></span><input class="field" id="hcp" type="number" inputmode="decimal" step="0.1" style="max-width:90px;text-align:center" value="' + settings.hcp + '"></div>'
    + '<div class="block" style="margin-top:var(--space-6)"><h2>Club distances</h2><p class="note">Distances are in yards. Carry is in the air, roll is extra on the fairway.</p><table class="bag"><tr><th>Club</th><th>Carry</th><th>Roll</th><th>Tracked</th></tr>'
    + settings.bag.map((c, i) => { const t = tr[c.name]; const valid = t ? t.filter(d => d > (c.carry + c.roll) * 0.6) : []; return '<tr><td><input data-b="' + i + '" data-f="name" value="' + esc(c.name) + '"></td><td><input data-b="' + i + '" data-f="carry" type="number" inputmode="numeric" value="' + c.carry + '"></td><td><input data-b="' + i + '" data-f="roll" type="number" inputmode="numeric" value="' + c.roll + '"></td><td>' + (valid.length >= 3 ? median(valid) + ' (' + valid.length + ')' : '<span style="color:var(--muted)">' + valid.length + '</span>') + '</td></tr>'; }).join('')
    + '</table><p class="fine">Tracked is the median of your measured shots, spot to spot. That number is total distance, so compare it with carry plus roll.</p></div>'
    + tog('playsLike', 'Plays-like yardage', 'Adjusts for wind, temperature and elevation from Open-Meteo')
    + tog('autoShots', 'Save shot spots automatically', 'Saves a spot when you stop for about 20 seconds away from your last one. Needs the app open.')
    + tog('keepAwake', 'Keep screen on during play', 'GPS stops when the screen locks. Uses more battery.')
    + '<div class="block" style="margin-top:var(--space-7)"><h2>Downloaded courses</h2><ul class="list">' + (courseIndex.length ? courseIndex.map((c, i) => '<li><div class="row" style="padding:var(--space-2) 0;justify-content:space-between"><span><b>' + esc(c.name) + '</b><br><small class="fine">Downloaded ' + new Date(c.fetchedAt).toLocaleDateString('en-CA') + '</small></span><button class="btn small quiet" data-rm="' + i + '">Remove</button></div></li>').join('') : '<li class="status">None yet</li>') + '</ul></div>'
    + '<p class="fine">Course data © OpenStreetMap contributors (ODbL). Weather and elevation by Open-Meteo.</p><p class="fine" id="appVer">App version: checking</p>' + backupBlock();
  bindBackup(b);
  if (window.caches) caches.keys().then(ks => { const v = ks.find(k => /^caddie-v\d+$/.test(k)); const el = $('#appVer'); if (el) el.textContent = v ? 'App version ' + v.slice(8) : 'App version: not saved for offline yet'; }).catch(() => {});
  b.querySelector('#hcp').onchange = e => { const v = parseFloat(e.target.value); if (!isNaN(v)) { settings.hcp = Math.max(-5, Math.min(40, v)); saveSettings(); planKey = ''; } };
  b.querySelectorAll('[data-b]').forEach(x => x.onchange = () => {
    const c = settings.bag[+x.dataset.b], f = x.dataset.f;
    c[f] = f === 'name' ? x.value.trim() || c.name : Math.max(0, parseInt(x.value, 10) || 0);
    settings.bag.sort((p, q) => q.carry - p.carry); saveSettings(); planKey = ''; renderSettings();
  });
  b.querySelectorAll('[data-t]').forEach(x => x.onchange = () => { settings[x.dataset.t] = x.checked; saveSettings(); planKey = ''; });
  b.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => {
    const c = courseIndex[+x.dataset.rm];
    if (round && round.courseId === c.id) { toast('That course has a round in progress.'); return; }
    store.del('cad.course.' + c.id); courseIndex.splice(+x.dataset.rm, 1); store.set('cad.courseIndex', courseIndex); renderSettings();
  });
}
function tog(k, label, help) {
  return '<label class="toggle"><span>' + label + '<small>' + help + '</small></span><input type="checkbox" data-t="' + k + '"' + (settings[k] ? ' checked' : '') + '></label>';
}

/* ---------- quick shot log ---------- */
const RESULTS = [['fairway', 'Fairway'], ['rough', 'Rough'], ['sand', 'Sand'], ['green', 'Green'], ['trees', 'Trees'], ['water', 'Water'], ['ob', 'Out of bounds'], ['holed', 'Holed']];
const RES_NAME = Object.fromEntries(RESULTS);
const DIRS = [['L', 'Left'], ['R', 'Right'], ['S', 'Short'], ['Lg', 'Long']];
const DIR_NAME = Object.fromEntries(DIRS);
const FROM = { fairway: 'the fairway', rough: 'the rough', sand: 'the sand', trees: 'the trees', water: 'a drop', ob: 'the same spot again' };
let logClub;
/* The club the log offers first for the next shot, and the yards left to the pin: the caddie's club when the
   golfer is standing at that shot (on the tee for shot 1, or at their GPS spot for the shot after the last one
   logged when the sheet opened), otherwise worked out from the shots logged so far and the bag distances
   (E.nextShot). */
function logSuggest(h, hs, onCourse, openedAt) {
  const log = hs.shots.filter(s => s.end), pin = pinOf(), yd = p => E.dist(p, pin) * YD;
  const atBall = onCourse && originInfo().mode === 'gps';
  if (planRes && planRes.club && planRes.kind !== 'error' && (log.length === 0 ? !atBall || planRes.onTee : atBall && log.length === openedAt))
    return { club: planRes.club.name, yd: Math.round(planRes.dPin), est: false };
  const spot = s => (s.lat != null ? yd(C.proj.xy(s.lat, s.lon)) : null);
  const pending = hs.shots.find(s => !s.end && s.lat != null);
  return E.nextShot(h.length * YD, h.par, log.map(s => ({ end: s.end, club: s.club, fromYd: spot(s) })), settings.bag, pending ? spot(pending) : null);
}
function openLog(onCourse) {
  if (!round) return;
  const h = hole(), hs = holeState(), openedAt = hs.shots.filter(s => s.end).length;
  logClub = undefined; /* undefined: offer the suggestion; null: the golfer cleared it */
  const finish = () => {
    hs.score = A.deriveScore(hs, h.par); saveRound(); closeSheet();
    const d = hs.score.strokes - h.par;
    toast('Hole ' + (h.n || holeIdx + 1) + ': ' + hs.score.strokes + (d === 0 ? ', par' : d < 0 ? ', ' + (d === -1 ? 'birdie' : 'under par') : ', ' + (d === 1 ? 'bogey' : '+' + d)));
    if (holeIdx < C.holes.length - 1) goHole(holeIdx + 1); else { renderPlay(); openCard(); }
  };
  const draw = b => {
    const log = hs.shots.filter(s => s.end), last = log[log.length - 1];
    const pen = log.filter(s => s.end === 'water' || s.end === 'ob').length;
    const onGreen = last && last.end === 'green', holed = last && last.end === 'holed';
    const pending = hs.shots.some(s => !s.end && s.lat != null);
    let html = '<h3>Hole ' + (h.n || holeIdx + 1) + ', par ' + h.par + '</h3>';
    html += '<p class="sub">' + (log.length ? (log.length + pen) + ' so far' + (pen ? ', including ' + pen + ' penalty' : '') + (hs.putt && hs.putt.n ? ' plus ' + hs.putt.n + ' putts' : '') : 'Tap where each shot finished. Putts come last.') + '</p>';
    if (log.length) html += '<div class="chips">' + log.map((s, i) => '<span class="chip c-' + s.end + '">' + (i + 1) + '. ' + RES_NAME[s.end] + (s.dir ? ' ' + DIR_NAME[s.dir].toLowerCase() : '') + (s.club ? ', ' + esc(s.club) : '') + '</span>').join('') + '</div>';
    if (!onGreen && !holed) {
      const sug = logSuggest(h, hs, onCourse, openedAt);
      if (logClub === undefined) logClub = sug.club && settings.bag.some(c => c.name === sug.club) ? sug.club : null;
      const left = sug.yd == null ? '' : sug.est && sug.yd < 20 ? ', near the green' : sug.yd > 0 ? ', ' + (sug.est ? 'about ' : '') + sug.yd + ' yd to the pin' : '';
      html += '<div class="lbl">Shot ' + (log.length + 1) + ' from ' + (last ? FROM[last.end] : 'the tee') + left + (pending ? '. Spot already saved.' : '') + '</div>';
      html += '<div class="clubwrap"><div class="clubs">' + settings.bag.map(c => '<button data-club="' + esc(c.name) + '" aria-pressed="' + (logClub === c.name) + '">' + esc(c.name) + '</button>').join('') + '</div></div>';
      html += '<div class="res">' + RESULTS.map(([k, n]) => '<button class="c-' + k + '" data-res="' + k + '">' + n + '</button>').join('') + '</div>';
    }
    if (last && !['fairway', 'green', 'holed'].includes(last.end)) {
      html += '<div class="lbl">Shot ' + log.length + ' missed to the</div><div class="seg wide">' + DIRS.map(([k, n]) => '<button data-dir="' + k + '" aria-pressed="' + (last.dir === k) + '">' + n + '</button>').join('') + '</div>';
    }
    if (onGreen) {
      const ft = hs.putt ? hs.putt.ft : null;
      html += '<div class="lbl">First putt length</div><div class="seg wide">' + A.PUTT_BUCKETS.map(([n, v]) => '<button data-ft="' + v + '" aria-pressed="' + (ft === v) + '">' + n + '</button>').join('') + '</div>';
      html += '<div class="lbl">Putts. Tapping one saves the hole.</div><div class="res four">' + [1, 2, 3, 4].map(n => '<button class="c-green" data-putts="' + n + '">' + n + '</button>').join('') + '</div>';
    }
    html += '<div class="row" style="margin-top:var(--space-4)">' + (log.length ? '<button class="btn quiet small" id="undo">Undo last</button>' : '') + '<button class="btn quiet small" id="totalOnly">Enter total only</button></div>';
    b.innerHTML = html;
    const cl = b.querySelector('.clubs');
    if (cl) { /* scroll the chosen club into the middle, and fade the edge while more clubs follow */
      const on = cl.querySelector('[aria-pressed="true"]');
      if (on) cl.scrollLeft = on.offsetLeft - (cl.clientWidth - on.offsetWidth) / 2;
      const edge = () => cl.parentNode.classList.toggle('end', cl.scrollLeft + cl.clientWidth >= cl.scrollWidth - 4);
      cl.onscroll = edge; edge();
    }
    b.querySelectorAll('[data-club]').forEach(x => x.onclick = () => { logClub = logClub === x.dataset.club ? null : x.dataset.club; draw(b); });
    b.querySelectorAll('[data-res]').forEach(x => x.onclick = () => {
      const end = x.dataset.res;
      let shot = hs.shots.find(s => !s.end);
      if (!shot) {
        shot = { lat: null, lon: null, acc: null, t: Date.now(), club: null, auto: false };
        if (onCourse && pos && pos.acc <= 25 && originInfo().mode === 'gps') { shot.lat = pos.lat; shot.lon = pos.lon; shot.acc = Math.round(pos.acc); dwellLock = C.proj.xy(pos.lat, pos.lon); }
        hs.shots.push(shot);
      }
      shot.end = end; shot.dir = null; if (logClub) shot.club = logClub;
      logClub = undefined; hs.score = null;
      if (end === 'holed') { hs.putt = { ft: null, n: 0 }; finish(); return; }
      saveRound(); draw(b); renderPlay();
    });
    b.querySelectorAll('[data-dir]').forEach(x => x.onclick = () => { last.dir = last.dir === x.dataset.dir ? null : x.dataset.dir; saveRound(); draw(b); });
    b.querySelectorAll('[data-ft]').forEach(x => x.onclick = () => { hs.putt = Object.assign(hs.putt || {}, { ft: +x.dataset.ft }); saveRound(); draw(b); });
    b.querySelectorAll('[data-putts]').forEach(x => x.onclick = () => { hs.putt = Object.assign(hs.putt || { ft: null }, { n: +x.dataset.putts }); finish(); });
    const u = b.querySelector('#undo');
    if (u) u.onclick = () => {
      hs.score = null;
      if (hs.putt) { hs.putt = null; }
      else {
        const lastShot = log[log.length - 1];
        if (lastShot.lat != null && lastShot.auto) { lastShot.end = null; lastShot.dir = null; }
        else hs.shots.splice(hs.shots.indexOf(lastShot), 1);
      }
      logClub = undefined; saveRound(); draw(b); renderPlay();
    };
    b.querySelector('#totalOnly').onclick = () => { closeSheet(); setTimeout(openScoreOnly, 250); };
  };
  openSheet('', draw, 'course');
}

/* ---------- my game ---------- */
const courseCache = {};
function getCourse(id) {
  if (!(id in courseCache)) { const rec = store.get('cad.course.' + id, null); courseCache[id] = rec ? E.prepareCourse(rec) : null; }
  return courseCache[id];
}
let weekPlan = null;
const isIndoor = () => settings.season === 'indoor' || (settings.season === 'auto' && D.isWinter(new Date()));
const fmtSg = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);
function renderGame() {
  const all = (round ? [round] : []).concat(rounds);
  const an = A.analyze(all, getCourse, settings.goal, 10);
  const wts = A.weights(an, settings.focus);
  const indoor = isIndoor(), where = indoor ? settings.whereIndoor : settings.whereOutdoor;
  an.patterns = an.patterns.concat(simPatterns());
  weekPlan = D.buildPlan(wts.w, an.patterns, { minutes: settings.practiceMins, sessions: settings.sessions, where });
  const b = $('#gameBody');
  let html = '<div class="backbar"><button class="btn small quiet" data-go="home">' + BACK + 'Back</button><h1>My game</h1></div>';
  html += '<p class="brand-sub" style="margin-top:0">Measured against a ' + settings.goal + ' handicap, your goal. ' + (an.st.rounds ? 'From your last ' + an.st.rounds + ' round' + (an.st.rounds > 1 ? 's' : '') + ', ' + an.st.loggedHoles + (an.st.loggedHoles === 1 ? ' hole' : ' holes') + ' with shot logs.' : '') + '</p>';
  if (!an.you && an.patterns.length) html += '<div class="block"><h2>Patterns</h2><ul class="plist">' + an.patterns.map(p => '<li>' + esc(p.text) + '</li>').join('') + '</ul></div>';
  if (an.you) {
    html += '<div class="block"><h2>Strokes gained or lost per round</h2>';
    A.CATS.forEach(c => {
      const v = an.cats[c] ? an.cats[c].sg : 0, w = Math.min(50, Math.abs(v) / 4 * 50);
      html += '<div class="sgrow"><span>' + A.CAT_NAME[c] + (an.cats[c] && an.cats[c].source === 'estimated' ? '<small>estimate</small>' : '') + '</span><span class="track"><i class="' + (v < 0 ? 'neg' : 'pos') + '" style="width:' + w.toFixed(1) + '%"></i></span><b>' + fmtSg(v) + '</b></div>';
    });
    html += '<p class="fine">Measured numbers need shot logs with GPS spots and first-putt lengths. Estimates come from your scorecard stats.</p></div>';
    if (an.patterns.length) html += '<div class="block"><h2>Patterns</h2><ul class="plist">' + an.patterns.map(p => '<li>' + esc(p.text) + '</li>').join('') + '</ul></div>';
    const y = an.you, g = an.bench, f = (v, d) => (v == null ? '–' : v.toFixed(d));
    html += '<div class="block"><h2>You and your goal level</h2><table><tr><th></th><th>You</th><th>' + settings.goal + ' hcp</th></tr>'
      + '<tr><td>Fairways</td><td>' + f(y.fir, 0) + '%</td><td>' + f(g.fir, 0) + '%</td></tr>'
      + '<tr><td>Greens in regulation</td><td>' + f(y.gir, 0) + '%</td><td>' + f(g.gir, 0) + '%</td></tr>'
      + '<tr><td>Scrambling</td><td>' + f(y.scr, 0) + '%</td><td>' + f(g.scr, 0) + '%</td></tr>'
      + '<tr><td>Putts</td><td>' + f(y.putts, 1) + '</td><td>' + f(g.putts, 1) + '</td></tr>'
      + '<tr><td>Three-putts</td><td>' + f(y.three, 1) + '</td><td>' + f(g.three, 1) + '</td></tr>'
      + '<tr><td>Penalty strokes</td><td>' + f(y.pen, 1) + '</td><td>' + f(g.pen, 1) + '</td></tr>'
      + '<tr><td>Score to par</td><td>' + (y.toPar >= 0 ? '+' : '') + f(y.toPar, 1) + '</td><td></td></tr></table><p class="fine">Goal-level numbers are rough benchmarks from published Shot Scope and Arccos data.</p></div>';
  } else {
    html += '<div class="block"><p>Log a few rounds and this screen fills in with where you lose strokes. Until then, your practice follows your focus order in Practice setup.</p></div>';
  }
  html += '<div class="block"><h2>This week, ' + (indoor ? 'indoor season' : 'outdoor season') + ': ' + where.map(w => D.PLACES[w].toLowerCase()).join(', ') + '</h2>';
  if (wts.basis === 'focus') html += '<p class="fine" style="margin-top:0">Built from your focus order until you have 18 scored holes.</p>';
  if (weekPlan.note) html += '<p>' + esc(weekPlan.note) + '</p>';
  weekPlan.sessions.forEach((s, i) => {
    html += '<div class="sess"><div class="row" style="justify-content:space-between"><b>Session ' + s.n + ', ' + s.mins + ' min</b><span class="fine">Main focus: ' + A.CAT_NAME[s.focus].toLowerCase() + '</span></div><ul>' + s.blocks.map(x => '<li><span>' + esc(D.byId[x.id].name) + '</span><span>' + x.mins + ' min</span></li>').join('') + '</ul><button class="btn ' + (i === 0 ? 'primary' : 'quiet') + '" data-sess="' + i + '">Start session ' + s.n + '</button></div>';
  });
  html += '<button class="btn quiet" id="setupBtn">Practice setup</button></div>';
  html += simBlock();
  if (practiceLog.length) html += '<div class="block"><h2>Recent practice</h2><ul class="list">' + practiceLog.slice(0, 6).map(p => '<li class="row" style="justify-content:space-between;padding:var(--space-3) 0"><span>' + new Date(p.date).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) + ', ' + A.CAT_NAME[p.focus].toLowerCase() + '</span><span class="fine">' + p.mins + ' min, ' + p.blocks.filter(x => x.score != null).length + ' scored drills</span></li>').join('') + '</ul></div>';
  b.innerHTML = html;
  b.querySelectorAll('[data-sess]').forEach(x => x.onclick = () => startSession(weekPlan.sessions[+x.dataset.sess]));
  b.querySelector('#setupBtn').onclick = openSetup;
  bindSimBlock(b);
}
function openSetup() {
  const s = { goal: settings.goal, mins: settings.practiceMins, sessions: settings.sessions, season: settings.season, out: settings.whereOutdoor.slice(), ind: settings.whereIndoor.slice(), focus: settings.focus.slice() };
  const draw = b => {
    const places = (key) => Object.keys(D.PLACES).map(p => '<button data-pl="' + key + ':' + p + '" aria-pressed="' + s[key].includes(p) + '">' + D.PLACES[p] + '</button>').join('');
    b.innerHTML = '<h3>Practice setup</h3>'
      + '<div class="stepper"><span>Goal handicap</span><div class="ctl"><button data-st="goal:-1" aria-label="Less">−</button><span class="val">' + s.goal + '</span><button data-st="goal:1" aria-label="More">+</button></div></div>'
      + '<div class="stepper"><span>Minutes a week</span><div class="ctl"><button data-st="mins:-15" aria-label="Less">−</button><span class="val">' + s.mins + '</span><button data-st="mins:15" aria-label="More">+</button></div></div>'
      + '<div class="stepper"><span>Sessions a week</span><div class="ctl"><button data-st="sessions:-1" aria-label="Less">−</button><span class="val">' + s.sessions + '</span><button data-st="sessions:1" aria-label="More">+</button></div></div>'
      + '<div class="lbl">Season</div><div class="seg wide">' + [['auto', 'Auto'], ['outdoor', 'Outdoor'], ['indoor', 'Indoor']].map(([k, n]) => '<button data-season="' + k + '" aria-pressed="' + (s.season === k) + '">' + n + '</button>').join('') + '</div>'
      + '<p class="fine">Auto treats November to March as indoor season.</p>'
      + '<div class="lbl">Where you practise outdoors</div><div class="seg wrap">' + places('out') + '</div>'
      + '<div class="lbl">Where you practise indoors</div><div class="seg wrap">' + places('ind') + '</div>'
      + '<div class="lbl">Focus order, used until you have round data. Tap one to move it to the top.</div><ol class="focus">' + s.focus.map(c => '<li><button data-focus="' + c + '">' + A.CAT_NAME[c] + '</button></li>').join('') + '</ol>'
      + '<button class="btn primary" id="saveSetup">Save</button>';
    b.querySelectorAll('[data-st]').forEach(x => x.onclick = () => {
      const [k, d] = x.dataset.st.split(':'); const lim = { goal: [-5, 36], mins: [30, 900], sessions: [1, 7] }[k];
      s[k] = Math.max(lim[0], Math.min(lim[1], s[k] + +d)); draw(b);
    });
    b.querySelectorAll('[data-season]').forEach(x => x.onclick = () => { s.season = x.dataset.season; draw(b); });
    b.querySelectorAll('[data-pl]').forEach(x => x.onclick = () => {
      const [k, p] = x.dataset.pl.split(':'); const i = s[k].indexOf(p);
      if (i >= 0) s[k].splice(i, 1); else s[k].push(p); draw(b);
    });
    b.querySelectorAll('[data-focus]').forEach(x => x.onclick = () => { s.focus = [x.dataset.focus].concat(s.focus.filter(c => c !== x.dataset.focus)); draw(b); });
    b.querySelector('#saveSetup').onclick = () => {
      Object.assign(settings, { goal: s.goal, practiceMins: s.mins, sessions: s.sessions, season: s.season, whereOutdoor: s.out, whereIndoor: s.ind, focus: s.focus });
      saveSettings(); closeSheet(); renderGame();
    };
  };
  openSheet('', draw);
}

/* ---------- guided practice session ---------- */
let sess = null, sessTimer = null;
function startSession(plan) {
  sess = { plan, i: 0, left: plan.blocks[0].mins * 60, running: false, scores: {}, started: Date.now() };
  show('session'); renderSession();
}
function lastScore(id) {
  for (const p of practiceLog) { const b = p.blocks.find(x => x.id === id && x.score != null); if (b) return b.score; }
  return null;
}
function renderSession() {
  const blk = sess.plan.blocks[sess.i], d = D.byId[blk.id], n = sess.plan.blocks.length;
  const mm = Math.floor(sess.left / 60), ss = sess.left % 60;
  const sc = sess.scores[blk.id], prev = lastScore(blk.id);
  let html = '<div class="backbar"><button class="btn small quiet" id="sxit">' + BACK + 'End</button><span class="fine">Drill ' + (sess.i + 1) + ' of ' + n + '</span></div>';
  html += '<h1 class="dname">' + esc(d.name) + '</h1><p class="fine">' + (A.CAT_NAME[d.cat] || 'Warm-up') + ', ' + blk.mins + ' min</p>';
  html += '<div class="timer' + (sess.left === 0 ? ' up' : '') + '">' + mm + ':' + String(ss).padStart(2, '0') + '</div>';
  html += '<div class="row"><button class="btn ' + (sess.running ? 'quiet' : 'accent') + '" id="tgo">' + (sess.running ? 'Pause' : sess.left === blk.mins * 60 ? 'Start timer' : 'Resume') + '</button></div>';
  html += '<ol class="steps">' + d.steps.map(t => '<li>' + esc(t) + '</li>').join('') + '</ol>';
  if (d.score) {
    const v = sc == null ? (prev != null ? prev : Math.round(d.score.target)) : sc;
    html += '<div class="stepper"><span>' + esc(d.score.label) + '<small class="fine" style="display:block">Target ' + d.score.target + (prev != null ? ', last time ' + prev : '') + '</small></span><div class="ctl"><button data-sc="-1" aria-label="Lower score">−</button><span class="val">' + v + '</span><button data-sc="1" aria-label="Higher score">+</button></div></div>';
    if (sc == null) html += '<p class="fine">Adjust the number to record your score. It saves when you move on.</p>';
  }
  html += '<div class="row" style="margin-top:18px">' + (sess.i > 0 ? '<button class="btn quiet" id="sprev">Previous</button>' : '') + '<button class="btn ' + (sess.i === n - 1 ? 'primary' : 'quiet') + '" id="snext">' + (sess.i === n - 1 ? 'Finish session' : 'Next drill') + '</button></div>';
  const b = $('#sessionBody');
  b.innerHTML = html;
  b.querySelector('#tgo').onclick = () => { sess.running = !sess.running; tick(); renderSession(); };
  b.querySelectorAll('[data-sc]').forEach(x => x.onclick = () => {
    const cur = sess.scores[blk.id] == null ? (prev != null ? prev : Math.round(d.score.target)) : sess.scores[blk.id];
    sess.scores[blk.id] = Math.max(0, Math.min(d.score.max, cur + +x.dataset.sc)); renderSession();
  });
  const move = k => {
    if (d.score && sess.scores[blk.id] == null) sess.scores[blk.id] = prev != null ? prev : Math.round(d.score.target);
    sess.i += k; sess.running = false; sess.left = sess.plan.blocks[sess.i].mins * 60; tick(); renderSession();
  };
  const p = b.querySelector('#sprev'); if (p) p.onclick = () => move(-1);
  b.querySelector('#snext').onclick = () => { if (sess.i === n - 1) { if (d.score && sess.scores[blk.id] == null) sess.scores[blk.id] = prev != null ? prev : Math.round(d.score.target); endSession(true); } else move(1); };
  b.querySelector('#sxit').onclick = () => endSession(Object.keys(sess.scores).length > 0);
}
function tick() {
  clearInterval(sessTimer);
  if (!sess || !sess.running) return;
  sessTimer = setInterval(() => {
    if (!sess) return clearInterval(sessTimer);
    sess.left = Math.max(0, sess.left - 1);
    if (sess.left === 0) { sess.running = false; clearInterval(sessTimer); if (navigator.vibrate) navigator.vibrate(400); }
    const t = document.querySelector('.timer'); if (t) { t.textContent = Math.floor(sess.left / 60) + ':' + String(sess.left % 60).padStart(2, '0'); t.classList.toggle('up', sess.left === 0); }
    if (sess.left === 0) renderSession();
  }, 1000);
}
function endSession(save) {
  clearInterval(sessTimer);
  if (save) {
    practiceLog.unshift({
      date: Date.now(), focus: sess.plan.focus, mins: Math.round((Date.now() - sess.started) / 60000),
      blocks: sess.plan.blocks.map(x => ({ id: x.id, cat: D.byId[x.id].cat, mins: x.mins, score: sess.scores[x.id] == null ? null : sess.scores[x.id] }))
    });
    store.set('cad.practice', practiceLog);
  }
  sess = null; show('game');
  if (save) toast('Session saved');
}

/* ---------- simulator data ---------- */
const SIM = window.CaddieSim;
let simSessions = store.get('cad.sim', []);
let simCache = null;
function simStats() {
  if (simCache) return simCache;
  const cutoff = Date.now() - 200 * 86400000;
  const shots = [].concat(...simSessions.filter(s => s.date >= cutoff).map(s => s.shots));
  simCache = SIM.clubStats(shots);
  return simCache;
}
function personalPattern(name) {
  const s = simStats()[name];
  if (!s || s.n < 10 || !s.carry || s.offSd == null || s.carrySd == null) return null;
  return { latPct: s.offSd / s.carry, distPct: s.carrySd / s.carry, biasPct: (s.offMean || 0) / s.carry, w: Math.min(1, s.n / 30) };
}
function simPatterns() {
  const st = simStats(), out = [];
  const drv = Object.entries(st).find(([k]) => /driver/i.test(k));
  if (drv && drv[1].aoa != null && drv[1].n >= 10 && drv[1].aoa < 1) out.push({ cat: 'tee', skill: 'strike', text: 'On the sim your driver attack angle averages ' + (drv[1].aoa >= 0 ? '+' : '−') + Math.abs(drv[1].aoa).toFixed(1) + '°, upward on ' + Math.round(drv[1].aoaPos * 100) + '% of swings.' });
  const diffs = settings.bag.filter(c => st[c.name] && st[c.name].n >= 8 && Math.abs(st[c.name].carry - c.carry) >= 5);
  if (diffs.length >= 2) out.push({ cat: 'approach', skill: 'distance', text: diffs.length + ' clubs carry 5 yd or more away from your bag numbers on the sim. Check them in the Simulator section.' });
  const wedges = settings.bag.filter(c => c.carry <= 135 && st[c.name] && st[c.name].n >= 8 && st[c.name].carrySd != null);
  if (wedges.length) {
    const avg = wedges.reduce((s, c) => s + st[c.name].carrySd, 0) / wedges.length;
    if (avg >= 4.5) out.push({ cat: 'approach', skill: 'wedge', text: 'Wedge carries vary by about ±' + Math.round(avg * 2) + ' yd on the sim.' });
  }
  return out;
}
const fileIn = document.createElement('input');
fileIn.type = 'file'; fileIn.accept = '.csv,text/csv,text/plain'; fileIn.style.display = 'none';
document.body.appendChild(fileIn);
fileIn.onchange = () => {
  const f = fileIn.files && fileIn.files[0]; fileIn.value = '';
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => previewImport(String(rd.result), f);
  rd.readAsText(f);
};
function guessBag(club) {
  const bag = settings.bag, low = club.toLowerCase();
  const exact = bag.find(c => c.name.toLowerCase() === low);
  if (exact) return exact.name;
  const loft = c => { const m = c.name.match(/(\d{2})°/); return m ? +m[1] : null; };
  const byLoft = (a, b) => (bag.find(c => loft(c) >= a && loft(c) <= b) || {}).name || '';
  if (club === 'GW') return byLoft(48, 54);
  if (club === 'SW') return byLoft(54, 57);
  if (club === 'LW') return byLoft(58, 64);
  if (/wood/i.test(club)) return (bag.find(c => /wood/i.test(c.name)) || {}).name || '';
  return '';
}
function previewImport(text, file) {
  const r = SIM.read(text);
  if (r.error || !r.shots.length) { toast(r.error || 'No shots found in that file.'); return; }
  const clubs = {};
  r.shots.forEach(s => { (clubs[s.club] = clubs[s.club] || []).push(s); });
  const map = {}; Object.keys(clubs).forEach(c => { map[c] = guessBag(c); });
  let units = r.unitHint || settings.simUnits || 'yd';
  const draw = b => {
    const k = units === 'm' ? YD : 1;
    b.innerHTML = '<h3>Import ' + r.shots.length + ' shots</h3><p class="sub">' + esc(file.name) + '. ' + esc(r.source) + ' export, ' + new Date(file.lastModified || Date.now()).toLocaleDateString('en-CA') + '.</p>'
      + '<div class="lbl">Distances in this file are in</div><div class="seg wide">' + [['yd', 'Yards'], ['m', 'Metres']].map(([u, n]) => '<button data-u="' + u + '" aria-pressed="' + (units === u) + '">' + n + '</button>').join('') + '</div>'
      + '<p class="fine">GSPro files do not say which units they use. Pick what your sim shows.</p>'
      + '<table><tr><th>In file</th><th>Shots</th><th>Carry</th><th>Your club</th></tr>' + Object.entries(clubs).map(([c, list]) => {
        const carry = list.map(s => s.carry).sort((a, b) => a - b)[Math.floor(list.length / 2)] * k;
        return '<tr><td>' + esc(list[0].raw) + '</td><td>' + list.length + '</td><td>' + Math.round(carry) + '</td><td><select data-m="' + esc(c) + '"><option value="">Skip</option>' + settings.bag.map(x => '<option' + (map[c] === x.name ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></td></tr>';
      }).join('') + '</table><div style="height:16px"></div><button class="btn primary" id="doImport">Save session</button>';
    b.querySelectorAll('[data-u]').forEach(x => x.onclick = () => { units = x.dataset.u; draw(b); });
    b.querySelectorAll('[data-m]').forEach(x => x.onchange = () => { map[x.dataset.m] = x.value; });
    b.querySelector('#doImport').onclick = () => {
      const kk = units === 'm' ? YD : 1, cv = v => (v == null ? null : Math.round(v * kk * 10) / 10);
      const shots = r.shots.filter(s => map[s.club]).map(s => ({
        club: map[s.club], carry: cv(s.carry), total: cv(s.total), offline: cv(s.offline),
        aoa: s.aoa, smash: s.smash ? Math.round(s.smash * 100) / 100 : null, spin: s.spin, launch: s.launch, ballSpeed: s.ballSpeed, clubSpeed: s.clubSpeed
      }));
      if (!shots.length) { toast('Pick a club for at least one row.'); return; }
      settings.simUnits = units; saveSettings();
      simSessions.unshift({ date: file.lastModified || Date.now(), imported: Date.now(), source: r.source, name: file.name, shots });
      store.set('cad.sim', simSessions); simCache = null; planKey = '';
      closeSheet(); setTimeout(bagCheck, 250);
    };
  };
  openSheet('', draw);
}
function bagCheck() {
  const st = simStats();
  const rows = settings.bag.filter(c => st[c.name] && st[c.name].n >= 5 && Math.abs(st[c.name].carry - c.carry) >= 3);
  if (!rows.length) { toast('Session saved. Your bag numbers already match the sim.'); if ($('#game').classList.contains('on')) renderGame(); return; }
  const pick = Object.fromEntries(rows.map(c => [c.name, true]));
  const draw = b => {
    b.innerHTML = '<h3>Bag check</h3><p class="sub">Median carry from your sim sessions in the last 200 days. Indoor numbers can run a little long or short of the course, so update the ones that look right.</p><table><tr><th>Club</th><th>Bag</th><th>Sim</th><th>Shots</th><th>Update</th></tr>'
      + rows.map(c => '<tr><td>' + esc(c.name) + '</td><td>' + c.carry + '</td><td>' + Math.round(st[c.name].carry) + '</td><td>' + st[c.name].n + '</td><td><label class="cb"><input type="checkbox" data-c="' + esc(c.name) + '"' + (pick[c.name] ? ' checked' : '') + ' aria-label="Update ' + esc(c.name) + '"></label></td></tr>').join('')
      + '</table><div style="height:16px"></div><button class="btn primary" id="upd">Update selected clubs</button><div style="height:8px"></div><button class="btn quiet" id="skip">Keep my numbers</button>';
    b.querySelectorAll('[data-c]').forEach(x => x.onchange = () => { pick[x.dataset.c] = x.checked; });
    b.querySelector('#upd').onclick = () => {
      settings.bag.forEach(c => { if (pick[c.name] && st[c.name]) c.carry = Math.round(st[c.name].carry); });
      settings.bag.sort((p, q) => q.carry - p.carry); saveSettings(); planKey = ''; closeSheet(); toast('Bag updated');
      if ($('#game').classList.contains('on')) renderGame();
    };
    b.querySelector('#skip').onclick = () => { closeSheet(); if ($('#game').classList.contains('on')) renderGame(); };
  };
  openSheet('', draw);
}
function simBlock() {
  const st = simStats(), names = settings.bag.map(c => c.name).filter(n => st[n]);
  let html = '<div class="block"><h2>Simulator</h2>';
  if (!simSessions.length) {
    html += '<p>Import CSV exports from GSPro or FSX. Your sim carries can update your bag, and your measured left-right spread replaces the handicap guess in the caddie.</p>';
  } else {
    html += '<p class="fine" style="margin-top:0">' + simSessions.length + ' session' + (simSessions.length > 1 ? 's' : '') + ', last on ' + new Date(simSessions[0].date).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) + '. Spread is the range that holds about 95% of your shots.</p>';
    html += '<table><tr><th>Club</th><th>Shots</th><th>Carry</th><th>Spread</th><th>Lean</th></tr>' + names.map(n => {
      const s = st[n];
      const spread = s.offSd != null ? '±' + Math.round(2 * s.offSd) : '–';
      const lean = s.offMean == null || Math.abs(s.offMean) < 2 ? 'none' : Math.round(Math.abs(s.offMean)) + (s.offMean < 0 ? ' L' : ' R');
      return '<tr><td>' + esc(n) + '</td><td>' + s.n + '</td><td>' + Math.round(s.carry) + (s.carrySd != null ? '<small class="fine"> ±' + Math.round(2 * s.carrySd) + '</small>' : '') + '</td><td>' + spread + '</td><td>' + lean + '</td></tr>';
    }).join('') + '</table>';
    const drv = st[settings.bag.find(c => /driver/i.test(c.name)) ? settings.bag.find(c => /driver/i.test(c.name)).name : 'Driver'];
    if (drv && drv.aoa != null) html += '<p>Driver attack angle ' + (drv.aoa >= 0 ? '+' : '−') + Math.abs(drv.aoa).toFixed(1) + '°, upward on ' + Math.round(drv.aoaPos * 100) + '% of swings' + (drv.smash ? '. Smash factor ' + drv.smash.toFixed(2) : '') + '.</p>';
    html += '<label class="toggle"><span>Use sim patterns in the caddie<small>Clubs with 10 or more sim shots. Blended with your handicap model, at most 75% sim, since indoor swings tend to be tighter than on the course.</small></span><input type="checkbox" id="useSim"' + (settings.useSim !== false ? ' checked' : '') + '></label>';
  }
  html += '<div style="height:10px"></div><button class="btn quiet" id="simImport">Import a sim session (CSV)</button>' + (simSessions.length ? '<div style="height:8px"></div><button class="btn quiet" id="simBag">Compare with my bag</button>' : '') + '</div>';
  return html;
}
function bindSimBlock(b) {
  const i = b.querySelector('#simImport'); if (i) i.onclick = () => fileIn.click();
  const g = b.querySelector('#simBag'); if (g) g.onclick = bagCheck;
  const u = b.querySelector('#useSim'); if (u) u.onchange = () => { settings.useSim = u.checked; saveSettings(); planKey = ''; };
}

/* ---------- boot ---------- */
renderHome();
if ('serviceWorker' in navigator) {
  const hadWorker = !!navigator.serviceWorker.controller;
  let updated = false;
  /* reload into a new version only off the course screens, with no sheet open and nothing being typed */
  const calm = () => ['home', 'settings', 'history'].some(id => { const el = document.getElementById(id); return el && el.classList.contains('on'); })
    && !$('#sheet').classList.contains('on') && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadWorker) return; /* first install: this page is already the newest */
    updated = true;
    if (calm()) location.reload();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (updated && calm()) { location.reload(); return; }
    navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
  });
}
