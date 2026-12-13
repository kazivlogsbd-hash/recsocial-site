// REC phone install help (plain script, loaded by index.html and messenger.html).
// - Registers sw.js (so Android and Samsung phones treat the site as an installable app, and it still opens on a weak network).
// - Shows a small bar: "Install app" on Android/desktop Chrome, "Share > Add to Home Screen" steps on iPhone,
//   and "Open in Chrome / Safari" inside Facebook, Messenger, Instagram and other in-app browsers, where installing is impossible.
// The bar never shows inside the installed app, and "Not now" hides it for 7 days.
function setupInstall({ app = 'customer', bottom = 12 } = {}) {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) return;
  const KEY = 'rec-install-hide-' + app;
  if (+localStorage.getItem(KEY) > Date.now()) return;

  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|MicroMessenger|; wv\)|TikTok|Snapchat/i.test(ua);
  const iosOther = ios && /CriOS|FxiOS|EdgiOS/.test(ua); // Chrome/Firefox/Edge on iPhone: Add to Home Screen is in the Share menu (iOS 16.4+)
  const bn = () => (localStorage.getItem('rec-lang') || 'en') === 'bn';
  const t = (en, b) => (bn() ? b : en);

  const bar = document.createElement('div');
  bar.id = 'installBar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Install app');
  bar.style.cssText = `position:fixed;left:10px;right:10px;bottom:calc(${bottom}px + env(safe-area-inset-bottom,0px));z-index:90;max-width:520px;margin:0 auto;` +
    'background:#0b1f4b;color:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.28);font:15px/1.45 system-ui,-apple-system,sans-serif;display:none';
  const btn = 'border:0;border-radius:10px;padding:9px 14px;font:600 14px system-ui,-apple-system,sans-serif;cursor:pointer';
  const show = (html, buttons) => {
    bar.innerHTML = `<div style="display:flex;gap:12px;align-items:center"><img src="icons/icon-192.png" alt="" width="40" height="40" style="border-radius:9px;flex:none">` +
      `<div style="flex:1;min-width:0">${html}</div></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px">${buttons}` +
      `<button type="button" data-x style="${btn};background:transparent;color:#cdd6ea">${t('Not now', 'এখন না')}</button></div>`;
    bar.style.display = 'block';
    if (!bar.isConnected && document.body) document.body.appendChild(bar);
    room();
    bar.querySelector('[data-x]').onclick = () => { localStorage.setItem(KEY, Date.now() + 7 * 864e5); close(); };
  };
  // Keep page buttons reachable: while the bar shows, the page gets extra space at the bottom so it can scroll above the bar.
  let pad0 = null, base = 0;
  const room = () => requestAnimationFrame(() => { if (!document.body) return; if (pad0 === null) { pad0 = document.body.style.paddingBottom; base = parseFloat(getComputedStyle(document.body).paddingBottom) || 0; } document.body.style.paddingBottom = base + bar.offsetHeight + 16 + 'px'; });
  const close = () => { bar.remove(); if (pad0 !== null) document.body.style.paddingBottom = pad0; pad0 = null; };
  const mount = () => document.body.appendChild(bar);
  document.body ? mount() : addEventListener('DOMContentLoaded', mount);

  if (inApp) {
    const url = location.href.replace(/^https?:\/\//, '');
    const chrome = android ? `<a href="intent://${url}#Intent;scheme=https;package=com.android.chrome;end" style="${btn};background:#1d4ed8;color:#fff;text-decoration:none;display:inline-block">${t('Open in Chrome', 'Chrome-এ খুলুন')}</a>` : '';
    show(`<b>${t('Open in your browser to install', 'ইনস্টল করতে ব্রাউজারে খুলুন')}</b><br>` +
      (ios ? t('Tap ••• (or the compass icon) and choose “Open in Safari”. Then Share → Add to Home Screen.', '••• (বা কম্পাস আইকন) চাপুন, “Open in Safari” বেছে নিন। তারপর Share → Add to Home Screen।')
           : t('This page is open inside Facebook/Messenger. Tap ⋮ and choose “Open in Chrome”.', 'পেজটি Facebook/Messenger-এর ভেতরে খোলা। ⋮ চাপুন, “Open in Chrome” বেছে নিন।')), chrome);
    return;
  }
  if (ios) {
    show(`<b>${t('Install this app on your iPhone', 'iPhone-এ অ্যাপটি ইনস্টল করুন')}</b><br>` +
      (iosOther ? t('Tap Share (□↑), then “Add to Home Screen”. If you don’t see it, open this page in Safari.', 'Share (□↑) চাপুন, তারপর “Add to Home Screen”। না পেলে Safari-তে খুলুন।')
                : t('Tap Share (□↑) at the bottom, then “Add to Home Screen”, then Add.', 'নিচের Share (□↑) চাপুন, তারপর “Add to Home Screen”, তারপর Add।')), '');
    return;
  }
  // Android / desktop Chrome, Edge, Samsung Internet: wait for the browser to say the app can be installed.
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    show(`<b>${t('Install the app', 'অ্যাপটি ইনস্টল করুন')}</b><br>${t('Opens from your home screen like a normal app.', 'হোম স্ক্রিন থেকে সাধারণ অ্যাপের মতো খুলবে।')}`,
      `<button type="button" data-i style="${btn};background:#1d4ed8;color:#fff">${t('Install', 'ইনস্টল')}</button>`);
    bar.querySelector('[data-i]').onclick = async () => { close(); e.prompt(); try { await e.userChoice; } catch { /* ignore */ } };
  });
  addEventListener('appinstalled', () => close());
}

setupInstall({ app: document.querySelector('link[rel=manifest]')?.getAttribute('href')?.startsWith('messenger') ? 'messenger' : 'rec', bottom: 72 });
