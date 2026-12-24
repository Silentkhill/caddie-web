// Renders every cAddIe screen on an emulated iPhone in light and dark mode.
// Needs: npm i -D playwright && npx playwright install webkit, plus fixtures/course.json.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { webkit, chromium, devices } = require('playwright');
const E = require('../engine.js');

const root = path.join(__dirname, '..');
const PORT = +process.env.PORT || 4173; /* set PORT to run two copies at once */
const out = path.join(root, 'shots');
fs.mkdirSync(out, { recursive: true });
const course = JSON.parse(fs.readFileSync(path.join(root, 'fixtures', 'course.json'), 'utf8'));
const prepared = E.prepareCourse(course);
const holeAt = (i, frac) => { const h = prepared.holes[i]; const p = E.pointAt(h.line, h.length * frac).p; return prepared.proj.ll(p[0], p[1]); };

const types = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(f, (err, data) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); res.end(data); });
}).listen(PORT);

const seed = { 'cad.course.fx': JSON.stringify(course), 'cad.courseIndex': JSON.stringify([{ id: 'fx', name: course.name, holes: prepared.holes.length, fetchedAt: Date.now() }]) };
/* The golfer uses an iPhone 15 Pro size phone. Set SE=1 to add the small iPhone SE as well. */
const phones = [['iphone', devices['iPhone 15 Pro'] || devices['iPhone 14']]].concat(process.env.SE ? [['se', devices['iPhone SE']]] : []);

(async () => {
  /* WebKit matches Safari on the iPhone. Fall back to Chromium where WebKit is not installed. */
  let browser;
  try { browser = await webkit.launch(); }
  catch (e) { console.warn('WebKit not available, using Chromium. Fonts and form controls may differ slightly from Safari.'); browser = await chromium.launch(); }
  for (const [tag, device] of phones) {
    for (const scheme of ['light', 'dark']) {
      const [lat, lon] = holeAt(0, 0.62);
      const ctx = await browser.newContext({ ...device, colorScheme: scheme, geolocation: { latitude: lat, longitude: lon, accuracy: 4 }, permissions: ['geolocation'], serviceWorkers: 'block' });
      await ctx.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); }, seed);
      const page = await ctx.newPage();
      page.on('pageerror', e => console.error('Page error:', e.message));
      await page.goto('http://localhost:' + PORT + '/');
      await page.evaluate(() => document.fonts.ready);
      const shot = async name => { await page.waitForTimeout(700); await page.screenshot({ path: path.join(out, `${tag}-${scheme}-${name}.png`) }); };
      await shot('01-home');
      await page.evaluate(() => startRound('fx'));
      await shot('02-play-approach');
      await page.evaluate(() => { document.getElementById('zoomBtn').click(); });
      await shot('03-play-green');
      await page.evaluate(() => { document.getElementById('cadMain').click(); });
      await shot('04-caddie-detail');
      await page.evaluate(() => { closeSheet(); openLog(true); });
      await shot('05-shot-log');
      // Stand on the next hole's tee. prepared.holes[1] is the second hole; check goHole() uses the same 0-based index.
      { const [tl, tn] = holeAt(1, 0.02); await ctx.setGeolocation({ latitude: tl, longitude: tn, accuracy: 4 }); }
      await page.evaluate(() => { closeSheet(); goHole(1); });
      await shot('06-play-tee');
      await page.evaluate(() => { document.getElementById('cadMain').click(); });
      await shot('06t-tee-detail');
      await page.evaluate(() => closeSheet());
      /* walk onto the next tee while hole 2 is unscored: the app offers to score the hole */
      { const [tl, tn] = holeAt(2, 0.01); await ctx.setGeolocation({ latitude: tl, longitude: tn, accuracy: 4 }); }
      await shot('06a-toast');
      await page.evaluate(() => { document.getElementById('meBtn').click(); });
      await shot('06b-plan-hint');
      { const box = await page.locator('#map').boundingBox(); await page.mouse.click(box.x + box.width * 0.55, box.y + box.height * 0.45); }
      await shot('06c-plan-spot');
      await page.evaluate(() => { document.getElementById('meBtn').click(); goHole(2); });
      await shot('06d-par3-tee');
      /* tap the map with no tool on: a target point, distance to it and on to the pin */
      { const box = await page.locator('#map').boundingBox(); await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5); }
      await shot('06e-target');
      /* walk onto the hole 3 green: the caddie switches to putting */
      { const [gl, gn] = holeAt(2, 0.99); await ctx.setGeolocation({ latitude: gl, longitude: gn, accuracy: 4 }); }
      await page.evaluate(() => { target = null; renderPlay(); }); /* clear the target from 06e */
      await shot('06p-putt');
      await page.evaluate(() => { openCard(); });
      await shot('07-scorecard');
      await page.evaluate(() => { closeSheet(); show('game'); });
      await shot('08-my-game');
      await page.evaluate(() => startSession(weekPlan.sessions[0]));
      await shot('09-session');
      await page.evaluate(() => { sess = null; show('settings'); });
      await shot('10-settings');
      await ctx.close();
    }
  }
  await browser.close();
  server.close();
  console.log('Screenshots saved to shots/');
})().catch(e => { console.error(e); server.close(); process.exit(1); });
