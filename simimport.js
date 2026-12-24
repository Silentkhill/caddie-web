/* cAddIe simulator import
   Reads CSV exports from GSPro (Practice Range or On Course Practice) and
   Foresight FSX (Pro, Play, FSX Live). Column names differ between tools, so
   headers are matched by meaning, and the golfer confirms the club mapping. */
(function (root) {
  'use strict';

  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/).find(l => l.trim()) || '';
    const counts = { ',': (first.match(/,/g) || []).length, ';': (first.match(/;/g) || []).length, '\t': (first.match(/\t/g) || []).length };
    const d = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === d) { row.push(cell.trim()); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell.trim()); cell = '';
        if (row.some(c => c !== '')) rows.push(row);
        row = [];
      } else cell += ch;
    }
    row.push(cell.trim());
    if (row.some(c => c !== '')) rows.push(row);
    return rows;
  }

  /* what a header means, checked in order so "Club Speed" is not read as the club */
  function fieldOf(h) {
    const s = h.toLowerCase()
      .replace(/[\[(]\s*(yds?|yards?|m|meters?|metres?|ft|feet|mph|km\/h|kph|m\/s|deg|degrees?|°|rpm|%|s)\s*[\])]/g, ' ') /* units like (yds) or [rpm] */
      .replace(/[\[\]()]/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^club( name| type)?$|^club ?[-:]?$/.test(s) || s === 'clubname') return 'club';
    if (/(club|head) ?speed/.test(s)) return 'clubSpeed';
    if (/ball ?speed/.test(s)) return 'ballSpeed';
    if (/smash/.test(s)) return 'smash';
    if (/attack|aoa/.test(s)) return 'aoa';
    if (/club ?path|^path/.test(s)) return 'path';
    if (/face/.test(s)) return 'face';
    if (/(offline|lateral|side ?(dist|carry)|deviation|carry ?side|carry ?lat|^side$|^off ?line)/.test(s) && !/spin|angle/.test(s)) return 'offline';
    if (/spin/.test(s)) return /back ?spin|^spin( rate)?$|total ?spin/.test(s) ? 'spin' : null;
    if (/^carry|carry ?(dist|distance)?$/.test(s)) return 'carry';
    if (/^total|total ?(dist|distance)$|^distance$/.test(s)) return 'total';
    if (/^vla$|^launch( angle)?$|^v\.? ?launch|vertical launch/.test(s)) return 'launch';
    if (/^hla$|horiz.*launch|launch ?dir/.test(s)) return 'hla';
    if (/peak ?height|apex|height/.test(s)) return 'peak';
    return null;
  }
  function num(v) {
    if (v == null) return null;
    const s = String(v).trim();
    if (!s || s === '-' || /n\/?a/i.test(s)) return null;
    const n = parseFloat(s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/(\d),(\d{1,2})(?!\d)/, '$1.$2').replace(/[^\d.\-]/g, ''));
    if (isNaN(n)) return null;
    if (/[lL]/.test(s) && !/[rR]/.test(s)) return -Math.abs(n);
    if (/[rR]/.test(s) && !/[lL]/.test(s)) return Math.abs(n);
    return n;
  }
  function normClub(raw) {
    const s = String(raw).toLowerCase().replace(/[\s_-]+/g, '');
    if (/^(dr|drv|driver|1w|d)$/.test(s)) return 'Driver';
    let m = s.match(/^(\d)(w|wd|wood)$/) || s.match(/^(?:wood|w)(\d)$/); if (m) return m[1] + ' wood';
    m = s.match(/^(\d)(h|hy|hyb|hybrid)$/) || s.match(/^(?:hybrid|hy|h)(\d)$/); if (m) return 'Hybrid';
    if (/^(hybrid|hy|rescue)$/.test(s)) return 'Hybrid';
    m = s.match(/^(\d)(i|ir|iron)$/) || s.match(/^(?:iron|i)(\d)$/); if (m) return m[1] + ' iron';
    if (/^(pw|p|pitching|pitchingwedge)$/.test(s)) return 'PW';
    m = s.match(/(\d{2})(°|deg)?(w|wedge)?$/); if (m && +m[1] >= 46 && +m[1] <= 64) return m[1] + '°';
    if (/^(gw|aw|uw|gap|approach)/.test(s)) return 'GW';
    if (/^(sw|sand)/.test(s)) return 'SW';
    if (/^(lw|lob)/.test(s)) return 'LW';
    if (/^(pt|putter)$/.test(s)) return 'Putter';
    return String(raw).trim();
  }

  function read(text) {
    const rows = parseCSV(text);
    let hi = rows.findIndex(r => r.some(c => fieldOf(c) === 'club') && r.some(c => fieldOf(c) === 'carry'));
    if (hi < 0) return { error: 'Could not find a header row with Club and Carry columns.' };
    const head = rows[hi], map = {};
    head.forEach((h, i) => { const f = fieldOf(h); if (f && map[f] == null) map[f] = i; });
    const unitsRow = rows[hi + 1] && rows[hi + 1].every(c => !c || /^[\[(]?[a-z°%\/ ]+[\])]?$/i.test(c)) ? rows[hi + 1] : null;
    const shots = [];
    for (let r = hi + (unitsRow ? 2 : 1); r < rows.length; r++) {
      const row = rows[r], club = row[map.club];
      if (!club || /avg|average|mean|std|dev|median|total|consist/i.test(club)) continue;
      const carry = num(row[map.carry]);
      if (carry == null || carry <= 0) continue;
      const s = { raw: club, club: normClub(club), carry };
      ['total', 'offline', 'ballSpeed', 'clubSpeed', 'launch', 'spin', 'aoa', 'smash', 'path', 'face', 'peak', 'hla'].forEach(f => { if (map[f] != null) s[f] = num(row[map[f]]); });
      if (s.club === 'Putter') continue;
      if (s.smash == null && s.ballSpeed && s.clubSpeed) s.smash = s.ballSpeed / s.clubSpeed;
      shots.push(s);
    }
    const headerText = head.join(' ').toLowerCase() + ' ' + (unitsRow || []).join(' ').toLowerCase();
    const unitHint = /\bm\b|\[m\]|meter|metre/.test(headerText) && !/yd|yard/.test(headerText) ? 'm' : /yd|yard/.test(headerText) ? 'yd' : null;
    const source = /ballspeed|ball speed/.test(headerText) && /vla|hla/.test(headerText) ? 'GSPro' : 'Launch monitor';
    return { shots, columns: Object.keys(map), unitHint, source };
  }

  const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
  const mean = a => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : null);
  const sd = a => { if (a.length < 3) return null; const m = mean(a); return Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1)); };

  /* per-club summary; topped and fat shots (under 70% of median carry) are counted, not used */
  function clubStats(shots) {
    const by = {};
    shots.forEach(s => { (by[s.club] = by[s.club] || []).push(s); });
    const out = {};
    Object.entries(by).forEach(([club, list]) => {
      const m0 = med(list.map(s => s.carry));
      const good = list.filter(s => s.carry >= m0 * 0.7);
      const carries = good.map(s => s.carry), off = good.map(s => s.offline).filter(v => v != null);
      const aoa = good.map(s => s.aoa).filter(v => v != null), sm = good.map(s => s.smash).filter(v => v != null);
      const tot = good.map(s => s.total).filter(v => v != null);
      out[club] = {
        n: good.length, mishits: list.length - good.length, carry: med(carries), carrySd: sd(carries),
        total: tot.length ? med(tot) : null, offMean: off.length ? mean(off) : null, offSd: sd(off),
        aoa: aoa.length ? mean(aoa) : null, aoaPos: aoa.length ? aoa.filter(v => v > 0).length / aoa.length : null,
        smash: sm.length ? mean(sm) : null
      };
    });
    return out;
  }

  const api = { read, clubStats, normClub, parseCSV, fieldOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CaddieSim = api;
})(typeof window !== 'undefined' ? window : globalThis);
