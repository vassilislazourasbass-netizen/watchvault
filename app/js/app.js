// WatchVault for the web: sign-in, the sidebar and moving between screens.

import { Store } from './store.js';
import { Model } from './model.js';
import { applyTheme, icon, esc, toast, closePopover } from './ui.js';
import { overviewView, watchesView, watchView } from './views/collection.js';
import { cabinetView, boxView, editBox } from './views/boxes.js';
import { wishlistView, archiveView, wearView, insightsView, settingsView } from './views/more.js';

applyTheme();

const config = window.WATCHVAULT_CONFIG || {};
const store = new Store();
const model = new Model(store);
const $ = id => document.getElementById(id);
let lastSync = null;
let current = null;      // the view on screen
let renderedRoute = null;
let ready = false;

const ctx = {
  store, m: model, ui: {},
  go(hash) { if (location.hash === hash) render(); else location.hash = hash; },
  render: () => render(),
  toast,
  /** Runs a change, reports a failure, and resolves with its result (or undefined after a failure). */
  async run(promise, success) {
    try {
      const result = await promise;
      if (success) toast(success);
      return result;
    } catch (err) {
      console.error(err);
      if (/AUTHENTICATION/i.test(String(err.code))) { showSignIn('Your iCloud session has ended. Please sign in again.'); return undefined; }
      toast(err.message || 'That didn’t save. Please try again.', true);
      return undefined;
    }
  }
};

// MARK: Routes

const routes = [
  [/^#\/overview$/, () => overviewView(ctx), 'overview'],
  [/^#\/watches$/, () => watchesView(ctx), 'watches'],
  [/^#\/watch\/(.+)$/, rn => watchView(ctx, decodeURIComponent(rn)), null],
  [/^#\/cabinet$/, () => cabinetView(ctx), 'cabinet'],
  [/^#\/box\/(.+)$/, rn => boxView(ctx, decodeURIComponent(rn)), 'box'],
  [/^#\/wishlist$/, () => wishlistView(ctx), 'wishlist'],
  [/^#\/wear$/, () => wearView(ctx), 'wear'],
  [/^#\/insights$/, () => insightsView(ctx), 'insights'],
  [/^#\/archive$/, () => archiveView(ctx), 'archive'],
  [/^#\/settings$/, () => settingsView(ctx), 'settings']
];

function render() {
  if (!ready) return;
  const hash = location.hash || '#/overview';
  let view = null;
  for (const [re, make] of routes) {
    const match = hash.match(re);
    if (match) { view = make(match[1]); break; }
  }
  if (!view) { location.replace('#/overview'); return; }
  const sameRoute = hash === renderedRoute;
  const scroll = window.scrollY;
  const root = $('view');
  root.innerHTML = view.html;
  current = { view, redraw: view.mount ? view.mount(root) : null };
  renderedRoute = hash;
  renderNav(hash);
  if (sameRoute) window.scrollTo(0, scroll); else window.scrollTo(0, 0);
}

$('view').addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || !current || !current.view.actions) return;
  const fn = current.view.actions[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(el, e, $('view'));
});

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!current || !current.view.onResize) return;
    if (typeof current.redraw === 'function') current.redraw(); else render();
  }, 120);
});
window.addEventListener('hashchange', () => { closePopover(); $('shell').classList.remove('menu-open'); render(); });

// Changes from iCloud (after a save or a refresh) redraw the screen once.
let pending = false;
store.onChange(() => {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; render(); });
});

// MARK: Sidebar

function renderNav(hash) {
  const m = model;
  const watches = m.watches;
  const wanted = m.wishlist.filter(i => !i.acquired).length;
  const archived = m.archived.length;
  const row = (href, title, ico, count = '') => `<a class="side-row" href="${href}" ${hash === href ? 'aria-current="page"' : ''}>${icon(ico, 14)}<span class="name">${esc(title)}</span><span class="count">${count}</span></a>`;
  $('nav').innerHTML = `
    <div class="side-section"><div class="eyebrow">Collection</div>
      ${row('#/overview', 'Overview', 'overview')}
      ${row('#/watches', 'All Watches', 'grid', watches.length)}
      ${row('#/cabinet', 'Cabinet', 'cabinet')}
      ${row('#/wishlist', 'Wishlist', 'star', wanted || '')}
      ${row('#/wear', 'Wear Diary', 'calendar')}
      ${row('#/insights', 'Insights', 'pie')}
      ${row('#/archive', 'Sold & Traded', 'tag', archived || '')}
    </div>
    <div class="side-section"><div class="eyebrow">Watch Boxes</div>
      ${m.boxes.map(b => row('#/box/' + encodeURIComponent(b._rn), b.name, 'box', `${m.occupied(b)}/${b.capacity}`)).join('')}
      <button class="side-row add" data-nav="new-box">${icon('plus', 12)}<span>New Box</span></button>
    </div>`;
  const settingsLink = $('settings-link');
  if (hash === '#/settings') settingsLink.setAttribute('aria-current', 'page'); else settingsLink.removeAttribute('aria-current');
  $('sync-line').textContent = lastSync ? `Updated ${lastSync.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : '';
}

$('nav').addEventListener('click', e => {
  if (e.target.closest('[data-nav="new-box"]')) editBox(ctx, null);
});
$('refresh').onclick = async () => {
  const btn = $('refresh');
  btn.disabled = true;
  try { await store.sync(); lastSync = new Date(); renderNav(location.hash || '#/overview'); toast('Up to date with iCloud'); }
  catch (err) { toast(err.message || 'Couldn’t reach iCloud.', true); }
  btn.disabled = false;
};
$('menu').onclick = () => $('shell').classList.toggle('menu-open');
document.addEventListener('click', e => {
  const shell = $('shell');
  if (shell.classList.contains('menu-open') && !e.target.closest('.sidebar') && !e.target.closest('#menu')) shell.classList.remove('menu-open');
});

// MARK: Sign-in and loading

function showSignIn(message = '') {
  ready = false;
  $('shell').hidden = true;
  $('signin').hidden = false;
  $('signin-status').textContent = message;
}

async function open() {
  $('signin').hidden = true;
  $('shell').hidden = false;
  $('view').innerHTML = '<div class="loading"><span class="spinner"></span> Opening your collection…</div>';
  ready = false;
  try {
    await store.sync();
    lastSync = new Date();
    ready = true;
    render();
  } catch (err) {
    console.error(err);
    if (/AUTHENTICATION/i.test(String(err.code))) return showSignIn('Please sign in again.');
    $('view').innerHTML = `<div class="page"><div class="empty">${icon('cloud', 30)}<h2>Couldn’t open your collection</h2><p>${esc(err.message || 'iCloud didn’t respond.')}</p><button class="btn" onclick="location.reload()">Try Again</button></div></div>`;
  }
  store.whenSignedOut().then(() => { showSignIn('You’ve signed out.'); waitForSignIn(); });
}

function waitForSignIn() {
  store.whenSignedIn().then(() => open()).catch(err => showSignIn(err.message || 'Sign-in didn’t complete.'));
}

function loadCloudKit() {
  return new Promise((resolve, reject) => {
    if (window.CloudKit) return resolve();
    window.addEventListener('cloudkitloaded', () => resolve(), { once: true });
    const s = document.createElement('script');
    s.src = 'https://cdn.apple-cloudkit.com/ck/2/cloudkit.js';
    s.async = true;
    s.onload = () => { if (window.CloudKit) resolve(); };
    s.onerror = () => reject(new Error('Couldn’t load Apple’s iCloud script. Check your connection and try again.'));
    document.head.appendChild(s);
  });
}

async function boot() {
  if (!config.apiToken || /PASTE_YOUR/.test(config.apiToken)) {
    showSignIn('This website isn’t connected to iCloud yet: add the CloudKit API token in config.js.');
    return;
  }
  showSignIn('');
  try {
    await loadCloudKit();
    const user = await store.start(config, { signIn: 'apple-sign-in-button', signOut: 'apple-sign-out-button' });
    if (user) open(); else waitForSignIn();
  } catch (err) {
    console.error(err);
    showSignIn(err.message || 'Couldn’t connect to iCloud.');
  }
}

boot();
