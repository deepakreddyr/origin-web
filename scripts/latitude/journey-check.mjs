// End-to-end check of the subscription box flow in headless Chrome:
//   /subscriptionbox (listing) -> click a basket -> /subscriptionbox/build?basket=<id> (Plan) -> Latitude
//
// For each viewport width it asserts:
//   - the listing makes exactly 1 category call (categories/20/sub-categories/103)
//   - the plan page makes exactly 1 item-detail call (items/<id>), which also carries the continents
//   - no other Latitude endpoints are called (subscription/latitude, subscription/continents)
//   - moving Plan -> Latitude -> Back -> Latitude makes no further API calls
//   - globe.json is fetched once, only on the Latitude step
//   - no horizontal scroll on any screen, no uncaught page errors
// and saves a screenshot of every screen. Every backend API GET seen is printed at the end of each run.
//
// usage (needs Node 22+ for the built-in WebSocket, and Google Chrome):
//   BASE_URL=http://localhost:3001 node scripts/latitude/journey-check.mjs
// options (env):
//   BASE_URL   app origin                         (default http://localhost:3001)
//   WIDTHS     comma list of widths              (default 360,390,768,1024,1440)
//   CONTINENT  continent button to pick          (default Europe)
//   OUT_DIR    screenshot folder                 (default <system temp>/latitude-shots)
//   CHROME     path to the Chrome binary         (default macOS Google Chrome)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE_URL = (process.env.BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
const WIDTHS = (process.env.WIDTHS || '360,390,768,1024,1440').split(',').map(Number);
const CONTINENT = process.env.CONTINENT || 'Europe';
const OUT_DIR = process.env.OUT_DIR || join(tmpdir(), 'latitude-shots');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const HEIGHTS = { 360: 740, 390: 844, 768: 1024, 1024: 768 };

mkdirSync(OUT_DIR, { recursive: true });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failures = 0;
const check = (ok, label) => {
  console.log(`  ${ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m'} ${label}`);
  if (!ok) failures += 1;
};

const isApiCall = (url) => /\/api\/v\d+\//.test(url) && !url.startsWith(BASE_URL);
const isCategoryCall = (url) => url.includes('/categories/20/sub-categories/103');
const isItemCall = (url) => /\/items\/\d+(\?|$)/.test(url);

const runWidth = async (width) => {
  const height = HEIGHTS[width] || 1000;
  const port = 9400 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--hide-scrollbars',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), 'latitude-'))}`,
    'about:blank'
  ]);

  try {
    let target;
    for (let i = 0; i < 60 && !target; i++) {
      await wait(250);
      try {
        target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
      } catch {}
    }
    if (!target) throw new Error('Chrome did not start (check CHROME path)');

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener('open', resolve));
    let id = 0;
    const pending = new Map();
    const requests = [];
    const pageErrors = [];
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) pending.get(msg.id)(msg.result);
      if (msg.method === 'Network.requestWillBeSent' && msg.params.request.method === 'GET') {
        requests.push(msg.params.request.url);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        pageErrors.push(msg.params.exceptionDetails?.exception?.description?.split('\n')[0]);
      }
    });
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        pending.set(++id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    const evaluate = async (expression) =>
      (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }))?.result?.value;
    const click = async (selectorJs) =>
      evaluate(`(() => { const el = ${selectorJs}; if (!el) return false; el.click(); return true; })()`);
    const buttonByText = (text) =>
      `[...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(${JSON.stringify(text)}))`;
    const radios = (group) => `[...document.querySelectorAll('[aria-label="${group}"] [role=radio]')]`;
    const waitFor = async (expression, timeout = 20000) => {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        if (await evaluate(expression)) return true;
        await wait(250);
      }
      return false;
    };
    const screen = async (name) => {
      const overflow = await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
      check(overflow <= 0, `${name}: no horizontal scroll${overflow > 0 ? ` (${overflow}px)` : ''}`);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT_DIR, `${width}-${name}.png`), Buffer.from(data, 'base64'));
    };
    const count = (predicate) => requests.filter(predicate).length;

    const mobile = width < 768;
    await send('Network.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
    if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });

    console.log(`\n${width}x${height}`);

    // 1. Listing
    await send('Page.navigate', { url: `${BASE_URL}/subscriptionbox` });
    check(await waitFor(`!!${buttonByText('Subscribe')}`, 30000), 'listing shows baskets');
    await wait(1000);
    check(count(isCategoryCall) === 1, `listing: exactly 1 category call (got ${count(isCategoryCall)})`);
    await screen('0-listing');

    // 2. Plan page
    check(await click(buttonByText('Subscribe')), 'click a basket');
    check(await waitFor(`location.pathname === '/subscriptionbox/build'`, 10000), 'opens the plan page');
    check(await waitFor(`${radios('Portion size')}.length > 0`), 'plan step renders');
    check(!(await evaluate(`!!document.querySelector('[aria-label="Basket"]')`)), 'no basket-selection step');
    check(count(isItemCall) === 1, `plan page: exactly 1 item-detail call (got ${count(isItemCall)})`);
    await click(`${radios('Portion size')}[1] || ${radios('Portion size')}[0]`);
    await wait(400);
    await screen('1-plan');

    // 3. Latitude
    check(count((url) => url.includes('/data/globe.json')) === 0, 'globe.json not loaded before the Latitude step');
    check(await click(buttonByText('Continue')), 'continue to latitude');
    check(await waitFor(`${radios('Continent')}.length > 0`), 'latitude step renders (continents from the item call)');
    check(
      await waitFor(`!!document.querySelector('[aria-label^="Interactive globe"] canvas')`, 25000),
      'globe renders'
    );
    // home point: Bengaluru without a saved location, then the location from the skip-login popup
    const home = () => evaluate(`document.querySelector('[data-home]')?.dataset.home`);
    check((await home()) === '12.97,77.59', 'home point falls back to Bengaluru without a location');
    await evaluate(
      `localStorage.setItem('selected_address', JSON.stringify({ latitude: '13.0827', longitude: '80.2707', store_id: 1 })), window.dispatchEvent(new StorageEvent('storage')), true`
    );
    check(
      await waitFor(`document.querySelector('[data-home]')?.dataset.home === '13.0827,80.2707'`, 3000),
      'home point follows the saved location'
    );
    check(
      await click(`${radios('Continent')}.find((b) => b.textContent.includes(${JSON.stringify(CONTINENT)}))`),
      `pick ${CONTINENT}`
    );
    await wait(3000);
    check(
      await evaluate(
        `document.body.innerText.includes('Unlock a hidden harvest') && !document.body.innerText.includes('latitude')`
      ),
      'step 2 is titled Hidden harvest (no "latitude" copy left)'
    );
    check(
      await evaluate(`[...document.querySelectorAll('[aria-label="Peek at this surprise"]')].length > 0`),
      'surprises start sealed with a peek button'
    );
    check(await click(`document.querySelector('[aria-label="Peek at this surprise"]')`), 'peek at a surprise');
    check(await evaluate(`!!document.querySelector('[aria-label^="Hide "]')`), 'peek reveals the surprise');
    check(await evaluate(`!${buttonByText('Subscribe')}?.disabled`), 'Subscribe is enabled');
    await screen('2-latitude');

    // 4. Back and forward again must not refetch
    const apiBefore = count(isApiCall);
    check(await click(buttonByText('Back')), 'in-page Back');
    check(await waitFor(`location.search.includes('step=1')`, 5000), 'Back goes to Plan');
    check(await click(buttonByText('Continue')), 'Continue again');
    check(await waitFor(`location.search.includes('step=2')`, 5000), 'Continue goes to Latitude');
    await wait(1500);
    check(count(isApiCall) === apiBefore, 'no API calls when moving between steps');

    check(
      count((url) => url.includes('/subscription/latitude') || url.includes('/subscription/continents')) === 0,
      'no separate latitude / continents calls'
    );
    check(count((url) => url.includes('/data/globe.json')) === 1, 'globe.json fetched once');
    check(pageErrors.length === 0, `no page errors${pageErrors.length ? `: ${pageErrors.join(' | ')}` : ''}`);

    const apiCalls = requests.filter(isApiCall).map((url) => new URL(url).pathname);
    console.log(`  backend API GETs (${apiCalls.length}): ${apiCalls.join(', ') || 'none'}`);
    ws.close();
  } catch (error) {
    check(false, `${width}px run crashed: ${error.message}`);
  } finally {
    chrome.kill();
  }
};

console.log(`Subscription box flow check against ${BASE_URL}`);
for (const width of WIDTHS) {
  await runWidth(width);
}
console.log(`\nScreenshots in ${OUT_DIR}/`);
if (failures) {
  console.log(`${failures} check(s) failed.`);
  process.exit(1);
}
console.log('All checks passed.');
