const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../simimport.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' expected ' + b + ' within ' + tol + ', got ' + a);

const GSPRO = [
  'Shot Key,Player,Club,BallSpeed,VLA,HLA,TotalSpin,SpinAxis,BackSpin,SideSpin,Carry,TotalDistance,Offline,PeakHeight,ClubSpeed',
  '1,Me,DR,148.2,12.1,-1.2,2650,4.1,2640,190,236.4,258.9,-8.2,32.1,101.5',
  '2,Me,DR,150.1,11.4,0.8,2480,-2.0,2470,-90,241.0,265.3,6.1,31.0,102.3',
  '3,Me,7I,118.0,17.5,0.3,6200,1.0,6190,110,164.2,170.0,2.4,29.4,84.0',
  '4,Me,PW,95.5,26.0,-0.5,8900,0,8900,0,128.8,131.0,-1.1,27.0,76.0',
  '5,Me,PT,6.0,2.0,0,0,0,0,0,9.0,9.0,0,0,5.0'
].join('\r\n');

test('GSPro export: columns, clubs and source', () => {
  const r = S.read(GSPRO);
  assert.equal(r.error, undefined);
  assert.equal(r.source, 'GSPro');
  assert.equal(r.unitHint, null, 'GSPro does not say which units it uses');
  assert.equal(r.shots.length, 4, 'putter row dropped');
  assert.deepEqual(r.shots.map(s => s.club), ['Driver', 'Driver', '7 iron', 'PW']);
  const d = r.shots[0];
  assert.equal(d.carry, 236.4); assert.equal(d.total, 258.9); assert.equal(d.offline, -8.2);
  assert.equal(d.ballSpeed, 148.2); assert.equal(d.clubSpeed, 101.5);
  assert.equal(d.launch, 12.1); assert.equal(d.hla, -1.2);
  assert.equal(d.spin, 2650, 'first spin column wins');
  assert.equal(d.peak, 32.1);
  near(d.smash, 148.2 / 101.5, 1e-9, 'smash worked out from speeds');
});

const FSX_UNITS_IN_HEADER = [
  'Foresight Sports FSX Pro export',
  'Session,Range,12/20/2026',
  '',
  'Club,Ball Speed (mph),Launch Angle (deg),Side Angle (deg),Spin Rate (rpm),Carry (yds),Total (yds),Offline (yds),Peak Height (yds),Club Speed (mph),Smash Factor,Angle of Attack (deg),Club Path (deg),Face to Target (deg)',
  'Driver,149.0,11.8,1.1,2550,238.0,260.0,7.5 R,31.0,101.0,1.48,2.1,1.5,0.8',
  'Driver,146.5,13.0,-2.0,2800,231.0,250.5,10.2 L,33.5,100.0,1.47,-0.8,-2.1,-1.6',
  '7 Iron,117.0,18.0,0.0,6400,163.0,169.0,1.0 R,29.0,83.5,1.40,-3.5,0.4,0.1',
  'Average,137.5,14.3,-0.3,3917,210.7,226.5,0.9 L,31.2,94.8,1.45,-0.7,-0.1,-0.2',
  'Std. Dev.,15.0,3.2,1.6,1000,40.0,45.0,9.0,2.0,9.0,0.04,2.8,1.8,1.2'
].join('\n');

test('FSX export with units in the headers: every column is read', () => {
  const r = S.read(FSX_UNITS_IN_HEADER);
  assert.equal(r.error, undefined);
  assert.equal(r.source, 'Launch monitor');
  assert.equal(r.unitHint, 'yd');
  assert.equal(r.shots.length, 3, 'average and spread rows skipped');
  assert.deepEqual(r.shots.map(s => s.club), ['Driver', 'Driver', '7 iron']);
  const [a, b] = r.shots;
  assert.equal(a.carry, 238); assert.equal(a.total, 260);
  assert.equal(a.offline, 7.5, 'R is right, positive'); assert.equal(b.offline, -10.2, 'L is left, negative');
  assert.equal(a.smash, 1.48); assert.equal(a.aoa, 2.1); assert.equal(b.aoa, -0.8);
  assert.equal(a.path, 1.5); assert.equal(a.face, 0.8); assert.equal(a.peak, 31);
});

test('FSX headers with units in brackets still map launch angle and spin rate', () => {
  const r = S.read(FSX_UNITS_IN_HEADER);
  assert.equal(r.shots[0].launch, 11.8);
  assert.equal(r.shots[0].spin, 2550);
  assert.equal(S.fieldOf('Launch Angle (deg)'), 'launch');
  assert.equal(S.fieldOf('Launch Angle (°)'), 'launch');
  assert.equal(S.fieldOf('Spin Rate [rpm]'), 'spin');
  assert.equal(S.fieldOf('Side (yds)'), 'offline');
  assert.equal(S.fieldOf('Carry (m)'), 'carry');
});

const FSX_UNITS_ROW = [
  'Club;Ball Speed;Launch Angle;Back Spin;Carry;Total;Offline;Club Speed;Angle of Attack',
  ';[km/h];[deg];[rpm];[m];[m];[m];[km/h];[deg]',
  'Driver;238,5;12,0;2600;214,2;235,0;-6,1;162,0;1,5',
  '9 Iron;180,0;22,1;7900;122,4;128,0;2,0;130,0;-4,2',
  'Pitching Wedge;160,2;26,0;8800;108,0;111,5;-1,5;120,0;-4,8'
].join('\n');

test('FSX export with a units row, semicolons and decimal commas', () => {
  const r = S.read(FSX_UNITS_ROW);
  assert.equal(r.error, undefined);
  assert.equal(r.unitHint, 'm');
  assert.equal(r.shots.length, 3, 'units row is not a shot');
  assert.deepEqual(r.shots.map(s => s.club), ['Driver', '9 iron', 'PW']);
  assert.equal(r.shots[0].carry, 214.2);
  assert.equal(r.shots[0].offline, -6.1);
  assert.equal(r.shots[0].launch, 12);
  assert.equal(r.shots[0].spin, 2600);
  assert.equal(r.shots[1].aoa, -4.2);
});

test('quoted cells, a byte order mark and thousands separators', () => {
  const csv = '\uFEFFClub,Carry,Total,Spin\n"7 Iron",165.5,"171.0","6,250"\n"Driver, stock",240,262,"2,450"\n';
  const r = S.read(csv);
  assert.equal(r.shots.length, 2);
  assert.equal(r.shots[0].club, '7 iron');
  assert.equal(r.shots[0].spin, 6250);
  assert.equal(r.shots[1].raw, 'Driver, stock');
  assert.equal(r.shots[1].spin, 2450);
});

test('a file without Club and Carry columns gives a clear error', () => {
  const r = S.read('Name,Speed\nA,1\n');
  assert.match(r.error, /Club and Carry/);
});

test('club names from different launch monitors', () => {
  const cases = { DR: 'Driver', '1W': 'Driver', '3W': '3 wood', 'Wood 5': '5 wood', '4H': 'Hybrid', Rescue: 'Hybrid', '7I': '7 iron', 'Iron 6': '6 iron', '7 Iron': '7 iron', PW: 'PW', 'Pitching Wedge': 'PW', GW: 'GW', 'Gap Wedge': 'GW', 'Sand Wedge': 'SW', 'Lob Wedge': 'LW', '56°': '56°', '52 deg': '52°', '60W': '60°', PT: 'Putter', Putter: 'Putter' };
  Object.entries(cases).forEach(([raw, want]) => assert.equal(S.normClub(raw), want, raw));
});

test('header meanings are matched before looser words', () => {
  assert.equal(S.fieldOf('Club'), 'club');
  assert.equal(S.fieldOf('Club Speed'), 'clubSpeed');
  assert.equal(S.fieldOf('Club Path'), 'path');
  assert.equal(S.fieldOf('Side Spin'), null);
  assert.equal(S.fieldOf('Carry Side'), 'offline');
  assert.equal(S.fieldOf('Total Spin'), 'spin');
  assert.equal(S.fieldOf('Total Distance'), 'total');
  assert.equal(S.fieldOf('Launch Direction'), 'hla');
});

test('club stats: median carry, mishits counted but not used, offline spread', () => {
  const mk = (carry, offline) => ({ club: '7 iron', carry, offline, aoa: -3, smash: 1.38 });
  const list = [mk(160, 2), mk(164, -4), mk(166, 6), mk(168, -2), mk(170, 0), mk(90, 25)];
  const st = S.clubStats(list)['7 iron'];
  assert.equal(st.n, 5);
  assert.equal(st.mishits, 1);
  assert.equal(st.carry, 166);
  near(st.offMean, 0.4, 1e-9);
  near(st.carrySd, Math.sqrt(((160 - 165.6) ** 2 + (164 - 165.6) ** 2 + (166 - 165.6) ** 2 + (168 - 165.6) ** 2 + (170 - 165.6) ** 2) / 4), 1e-9);
  assert.equal(st.aoaPos, 0);
});
