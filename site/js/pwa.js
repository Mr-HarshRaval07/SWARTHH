/** Offline use, updates and installing. Everything still works as a normal website where a browser lacks these. */
const HOUR = 3_600_000;
export const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** onChange runs whenever something on `app` changes. */
export function createApp(onChange) {
  const workers = isSecureContext ? navigator.serviceWorker : undefined;
  let registration = null, prompt = null, checked = Date.now(), reloading = false, hadVersion = !!workers?.controller;
  const app = {
    supported: !!workers, ready: hadVersion, online: navigator.onLine,
    /** 'ready' when a new version waits for a tap, 'reload' when another tab already switched to it. */
    update: null,
    installed: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    get canInstall() { return prompt !== null; },
    apple: isApple,
    async install() { const p = prompt; prompt = null; await p?.prompt(); onChange(); },
    applyUpdate() {
      reloading = true;
      if (!registration?.waiting) return location.reload();
      change({ update: 'working' });
      registration.waiting.postMessage('update');
      // A busy browser can take long to switch. The page must never seem to ignore the tap.
      setTimeout(() => location.reload(), 10_000);
    },
    /** Looks for a newer version now. True when one is downloaded and waiting. */
    async check() {
      if (!registration) return false;
      try { await registration.update(); } catch { return false; }
      const next = registration.installing;
      if (next) await new Promise((done) => { next.addEventListener('statechange', () => { if (next.state !== 'installing') done(); }); });
      return !!registration.waiting;
    },
  };
  const change = (values) => { Object.assign(app, values); onChange(); };
  addEventListener('online', () => change({ online: true }));
  addEventListener('offline', () => change({ online: false }));
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; onChange(); });
  addEventListener('appinstalled', () => { prompt = null; change({ installed: true }); });
  if (!workers) return app;

  workers.addEventListener('controllerchange', () => {
    if (reloading) location.reload();
    // The first version taking over is not an update: this page already runs it.
    else change(hadVersion ? { update: 'reload' } : { ready: true });
    hadVersion = true;
  });
  const look = () => { if (registration.waiting && workers.controller && app.update !== 'ready') change({ update: 'ready' }); };
  workers.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    registration = r; look();
    r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', look));
    // An installed app can stay open for days, so look again now and then.
    const again = () => { if (!document.hidden && Date.now() - checked > HOUR) { checked = Date.now(); r.update().catch(() => {}); } };
    document.addEventListener('visibilitychange', again); setInterval(again, HOUR / 4);
  }).catch(() => { /* private windows and blocked storage: the site just stays online-only */ });
  return app;
}
