/** Drives the Edge or Chrome already on this computer over its debugging protocol, so no test packages are needed. */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PLACES = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge'];
export const browserPath = PLACES.find((p) => p && existsSync(p));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** A browser that stops answering fails with the name of the step, instead of hanging until the whole test runs out of time. */
const within = (ms, what, promise) => { let t; return Promise.race([promise, new Promise((_, no) => { t = setTimeout(() => no(new Error(`The browser gave no answer in ${ms / 1000} s: ${what}`)), ms); })]).finally(() => clearTimeout(t)); };

/** A new browser with its own empty profile in the temp folder. It never touches a real one. */
export async function launch() {
  if (!browserPath) throw new Error('No Edge or Chrome found. Set BROWSER_PATH.');
  const profile = await mkdtemp(join(tmpdir(), 'swarthh-test-'));
  const child = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-extensions', '--lang=en-US', 'about:blank'], { stdio: 'ignore' });
  let port;
  for (let i = 0; i < 150 && !port; i++) { await sleep(100); port = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => null); }
  if (!port) { child.kill(); throw new Error('The browser did not start.'); }
  const [number, path] = port.trim().split('\n'), socket = new WebSocket(`ws://127.0.0.1:${number}${path}`);
  await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = no; });
  let id = 0;
  const waiting = new Map(), pages = new Map();
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w.no(new Error(`${w.method}: ${m.error.message}`)); else w.ok(m.result); } else pages.get(m.sessionId)?.(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting.set(++id, { ok, no, method }); socket.send(JSON.stringify({ id, method, params, sessionId })); });

  /** Each user is a separate browser context: own storage, own service workers. */
  async function user() {
    const { browserContextId } = await send('Target.createBrowserContext');
    const tabs = [];
    async function open(url, { width = 390, height = 844, dark = false, before = '' } = {}) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
      tabs.push(targetId);
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const call = (method, params) => send(method, params, sessionId), errors = [];
      let loaded;
      pages.set(sessionId, (m) => {
        if (m.method === 'Page.loadEventFired') loaded?.();
        if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
        if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
      });
      for (const d of ['Page', 'Runtime', 'Log', 'Network']) await call(`${d}.enable`);
      await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 700 });
      await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] });
      if (before) await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol.startsWith('http')) {${before}}` });
      const go = async (action) => { const done = new Promise((r) => { loaded = r; }); await action(); await Promise.race([done, sleep(25_000).then(() => { throw new Error('Page did not load'); })]); };
      const page = {
        call, errors,
        goto: async (to) => { await go(() => call('Page.navigate', { url: to })); await page.ready(); },
        reload: async () => { await go(() => call('Page.reload')); await page.ready(); },
        ready: () => page.wait(() => document.querySelector('#main')?.children.length > 0),
        /** Runs a function inside the page. Arguments must be plain JSON. */
        run: async (fn, ...args) => {
          const r = await within(25_000, String(fn).slice(0, 160), call('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true }));
          if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
          return r.result.value;
        },
        wait: async (fn, ...args) => {
          // While a page reloads there is briefly no document, so "of null" means "not yet". It is reported if it never clears.
          let last = '';
          for (const end = Date.now() + 20_000; Date.now() < end;) { try { const v = await page.run(fn, ...args); last = ''; if (v) return v; } catch (e) { if (!/context|navigat|of null/i.test(e.message)) throw e; last = e.message; } await sleep(50); }
          throw new Error(`Waited too long for ${fn}\n${last}\nPage errors: ${errors.join(' | ')}\nPage says: ${(await page.text().catch(() => '?')).slice(0, 600)}`);
        },
        click: async (selector) => { await page.wait((s) => { const el = document.querySelector(s); if (!el || el.disabled) return false; el.click(); return true; }, selector); },
        /** Clicks a button or link by its words. */
        press: async (words) => { await page.wait((w) => { const el = [...document.querySelectorAll('dialog[open] button, main button, main a, #toast button, #tabs a, label.btn')].filter((b) => !b.disabled && b.offsetParent).find((b) => b.innerText.trim() === w); el?.click(); return !!el; }, words); },
        fill: async (fields) => { await page.wait(() => document.querySelector('dialog[open] form')); await page.run((f) => { const form = document.querySelector('dialog[open] form'); for (const [k, v] of Object.entries(f)) { const el = form.querySelector(`[name="${k}"]:not([type=radio]):not([type=checkbox])`); if (el) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } else for (const box of form.querySelectorAll(`[name="${k}"]`)) { const on = v === true || [v].flat().map(String).includes(box.value); if (box.checked !== on) box.click(); } } }, fields); },
        submit: () => page.run(() => document.querySelector('dialog[open] form').requestSubmit()),
        tab: async (name) => { await page.run((n) => { location.hash = n; }, name); await page.wait((n) => document.querySelector('#main').dataset.tab === n, name); },
        text: () => page.run(() => document.body.innerText),
        saved: (key = 'kept') => page.run((k) => JSON.parse(localStorage.getItem(k)), key),
        shot: async (full = false) => Buffer.from((await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full })).data, 'base64'),
        close: () => send('Target.closeTarget', { targetId }),
      };
      if (url) await page.goto(url);
      return page;
    }
    return { open, /** Pages first: Edge freezes completely when a profile is thrown away while one of its pages still has a database open. */
      close: () => within(8000, 'closing a test user', Promise.all(tabs.map((t) => send('Target.closeTarget', { targetId: t }))).then(() => sleep(300)).then(() => send('Target.disposeBrowserContext', { browserContextId }))).catch((e) => { console.warn(e.message); }) };
  }
  async function close() {
    const gone = new Promise((r) => { child.once('exit', r); });
    await within(5000, 'closing', send('Browser.close')).catch(() => {});
    await Promise.race([gone, sleep(3000).then(() => { child.kill(); })]);
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  }
  return { user, close };
}
