// Shared pieces: settings, formatting, icons, modals and forms.

export const CURRENCIES = ['GBP', 'EUR', 'USD', 'CHF', 'JPY', 'AUD', 'CAD', 'HKD', 'SGD', 'AED'];
export const CONDITIONS = ['Unworn', 'Mint', 'Excellent', 'Very Good', 'Good', 'Fair', 'Poor'];
export const THEMES = {
  graphite: { label: 'Graphite', dark: ['#0E0E0F', '#161618', '#F2F2F3', '#B4B4B8'], light: ['#F5F5F6', '#FFFFFF', '#141416', '#3A3A3E'] },
  midnight: { label: 'Midnight Navy', dark: ['#0B0F17', '#121826', '#E8EBF0', '#B9C2D0'], light: ['#F2F4F8', '#FFFFFF', '#101828', '#3A4A66'] },
  racingGreen: { label: 'Racing Green', dark: ['#0A0F0C', '#111A15', '#EEEBE2', '#A8946A'], light: ['#F3F2EC', '#FFFFFF', '#13201A', '#7A6840'] },
  bordeaux: { label: 'Bordeaux', dark: ['#100B0C', '#1A1213', '#F1EAE6', '#C49A8A'], light: ['#F6F1EF', '#FFFFFF', '#2A1416', '#8E5A4C'] },
  darkBrown: { label: 'Dark Brown', dark: ['#120D0A', '#1A130F', '#F0E8DF', '#B89470'], light: ['#F6F0EA', '#FFFFFF', '#2A1C14', '#7A5634'] }
};

// MARK: Settings (kept in this browser, like the Mac app keeps them on the Mac)

const SETTINGS_KEY = 'watchvault.web.settings';
const DEFAULT_SETTINGS = { appearance: 'dark', theme: 'graphite', currency: 'GBP', hideValues: false, privateDisplay: false, galleryMode: 'grid', gallerySort: 'recent' };
export const settings = { ...DEFAULT_SETTINGS };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { /* storage unavailable */ }
export function saveSettings(changes) {
  Object.assign(settings, changes);
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* storage unavailable */ }
  applyTheme();
}
export function applyTheme() {
  document.documentElement.dataset.theme = THEMES[settings.theme] ? settings.theme : 'graphite';
  document.documentElement.dataset.appearance = settings.appearance === 'light' ? 'light' : 'dark';
  // Safari's toolbar and the iPhone status area take this colour, so keep it matching the theme.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0E0E0F';
}

// MARK: Formatting

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function money(value, currency = settings.currency) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (settings.hideValues) return '••••';
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'GBP', maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(value);
  } catch (e) {
    return `${currency} ${Math.round(value).toLocaleString()}`;
  }
}
export function signed(value, currency = settings.currency) {
  if (settings.hideValues) return '••••';
  return (value >= 0 ? '+' : '−') + money(Math.abs(value), currency);
}
export function compact(value, currency = settings.currency) {
  if (settings.hideValues) return '••';
  const symbol = money(0, currency).replace(/[\d\s.,]/g, '') || currency;
  const a = Math.abs(value);
  if (a >= 1e6) return `${symbol}${+(value / 1e6).toFixed(1)}m`;
  if (a >= 1e3) return `${symbol}${+(value / 1e3).toFixed(1)}k`;
  return `${symbol}${Math.round(value)}`;
}
export const percent = p => (p >= 0 ? '+' : '−') + Math.abs(p * 100).toLocaleString(undefined, { maximumFractionDigits: 1 }) + '%';
export const rate = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0) + ' s/day';
export const mm = v => (v === null || v === undefined ? '' : `${+Number(v).toFixed(1)} mm`);

export const dateShort = d => (d ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const dateLong = d => (d ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '');
export const dateFull = d => d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export function relative(d) {
  if (!d) return '';
  const days = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) { const w = Math.round(days / 7); return w === 1 ? 'last week' : `${w} weeks ago`; }
  if (days < 365) { const m = Math.round(days / 30); return m === 1 ? 'last month' : `${m} months ago`; }
  const y = Math.round(days / 365); return y === 1 ? 'last year' : `${y} years ago`;
}
/** First day of the week for this browser's locale: 0 Sunday … 6 Saturday (Monday when unknown). */
export function firstWeekday() {
  try {
    const loc = new Intl.Locale(navigator.language);
    const info = loc.getWeekInfo ? loc.getWeekInfo() : loc.weekInfo;
    if (info && info.firstDay) return info.firstDay % 7;
  } catch (e) { /* not supported */ }
  return 1;
}
export function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
export const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const toInputDate = d => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '');
export const fromInputDate = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

// MARK: Icons (thin strokes in the spirit of the app's SF Symbols)

const PATHS = {
  overview: 'M4 5h16v6H4z M4 14h16v5H4z',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  list: 'M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01',
  cabinet: 'M3 8l9-4 9 4-9 4z M3 12l9 4 9-4 M3 16l9 4 9-4',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z',
  calendar: 'M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5',
  pie: 'M12 3v9h9 M20 15.5A9 9 0 1 1 8.5 3.7',
  tag: 'M3 12V4h8l9 9-8 8z M7.5 7.5h.01',
  box: 'M3 7h18v13H3z M3 7l2-3h14l2 3 M9 11h6',
  plus: 'M12 5v14 M5 12h14',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M20 20l-4.8-4.8',
  sort: 'M7 4v16 M3.5 16.5L7 20l3.5-3.5 M17 20V4 M13.5 7.5L17 4l3.5 3.5',
  filter: 'M4 6h16 M7 12h10 M10 18h4',
  heart: 'M12 20s-7-4.4-9-9.2C1.8 7.6 4 4.5 7.2 4.5c2 0 3.6 1.2 4.8 2.9 1.2-1.7 2.8-2.9 4.8-2.9 3.2 0 5.4 3.1 4.2 6.3C19 15.6 12 20 12 20z',
  pencil: 'M4 20h4L19 9l-4-4L4 16z M14 6l4 4',
  trash: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13',
  swap: 'M4 8h14l-3-3 M20 16H6l3 3',
  chevronLeft: 'M15 5l-7 7 7 7',
  chevronRight: 'M9 5l7 7-7 7',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  eyeOff: 'M3 3l18 18 M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.8 M6.2 7.6C3.6 9.4 2 12 2 12s3.5 6 10 6c1.6 0 3-.4 4.2-.9 M9.9 9.9a3 3 0 0 0 4.2 4.2',
  watch: 'M9 3h6l1 4 M8 21h8l-1-4 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 9.5V12l1.5 1.5',
  warn: 'M12 4l9 16H3z M12 10v4 M12 17h.01',
  x: 'M6 6l12 12 M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  refresh: 'M20 11a8 8 0 0 0-14.6-4.5 M4 4v4h4 M4 13a8 8 0 0 0 14.6 4.5 M20 20v-4h-4',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7 7 0 0 1-2.3 1.3L14.5 21h-4l-.3-2.3a7 7 0 0 1-2.3-1.3l-1.9.7-2-3.4 1.6-1.2a7 7 0 0 1 0-3l-1.6-1.2 2-3.4 1.9.7a7 7 0 0 1 2.3-1.3L10.5 3h4l.3 2.3a7 7 0 0 1 2.3 1.3l1.9-.7 2 3.4-1.6 1.2a7 7 0 0 1 0 3z',
  doc: 'M6 3h9l4 4v14H6z M14 3v5h5',
  photo: 'M4 6h16v13H4z M4 16l5-5 4 4 2-2 5 5 M15.5 9.5h.01',
  up: 'M12 19V5 M5 12l7-7 7 7',
  arrowLeft: 'M15 5l-7 7 7 7',
  lock: 'M6 11V8a6 6 0 0 1 12 0v3 M5 11h14v10H5z M12 15v2',
  cloud: 'M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z',
  expand: 'M14 4h6v6 M10 20H4v-6 M20 4l-7 7 M4 20l7-7'
};
export function icon(name, size = 16, extra = '') {
  const filled = name === 'heartFill';
  const d = PATHS[filled ? 'heart' : name] || '';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${d}"/></svg>`;
}

// MARK: Feedback

let toastTimer;
export function toast(message, isError = false) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.className = 'toast' + (isError ? ' error' : '');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, isError ? 7000 : 3000);
}

// MARK: Popovers

let openPopover = null;
export function closePopover() {
  if (openPopover) { openPopover.remove(); openPopover = null; }
}
/** Opens a small panel under (or above) the anchor. Returns the panel element. */
export function popover(anchor, html) {
  closePopover();
  const el = document.createElement('div');
  el.className = 'popover';
  el.innerHTML = html;
  document.body.appendChild(el);
  const r = anchor.getBoundingClientRect();
  const w = el.offsetWidth, h = el.offsetHeight;
  let left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
  let top = r.bottom + 6;
  if (top + h > window.innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6;
  el.style.left = left + 'px';
  el.style.top = Math.max(8, Math.min(top, window.innerHeight - h - 8)) + 'px';
  openPopover = el;
  setTimeout(() => {
    const away = e => {
      if (!el.isConnected) { document.removeEventListener('mousedown', away); return; }
      if (!el.contains(e.target) && !anchor.contains(e.target)) { closePopover(); document.removeEventListener('mousedown', away); }
    };
    document.addEventListener('mousedown', away);
  });
  return el;
}

// MARK: Modals and forms

/**
 * Shows a modal with a form built from field specs, and resolves with the values (or null when cancelled).
 * Field: { key, label, type: text|number|date|textarea|select|checkbox|money|custom, value, options, placeholder, hint, html }
 * Groups: [{ title, fields }]. onSubmit(values) may throw to show an error and keep the modal open.
 */
export function formModal({ title, subtitle, groups, submitLabel = 'Save', note, wide, onSubmit, extraButtons = [], onRender }) {
  return new Promise(resolve => {
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    const field = f => {
      const id = 'f_' + f.key;
      const v = f.value;
      const hint = f.hint ? `<div class="hint">${f.hint}</div>` : '';
      switch (f.type) {
        case 'custom': return `<div class="field stacked">${f.label ? `<span>${esc(f.label)}</span>` : ''}${f.html}</div>`;
        case 'checkbox': return `<label class="field"><span>${esc(f.label)}</span><span class="check"><input type="checkbox" id="${id}" name="${f.key}" ${v ? 'checked' : ''}></span>${hint}</label>`;
        case 'textarea': return `<label class="field stacked"><span>${esc(f.label)}</span><textarea id="${id}" name="${f.key}" placeholder="${esc(f.placeholder || '')}">${esc(v || '')}</textarea>${hint}</label>`;
        case 'select': return `<label class="field"><span>${esc(f.label)}</span><select id="${id}" name="${f.key}">${f.options.map(o => {
          const [val, lab] = Array.isArray(o) ? o : [o, o];
          return `<option value="${esc(val)}" ${String(val) === String(v ?? '') ? 'selected' : ''}>${esc(lab)}</option>`;
        }).join('')}</select>${hint}</label>`;
        case 'money': return `<label class="field"><span>${esc(f.label)}</span><span class="inline"><input type="number" step="any" id="${id}" name="${f.key}" value="${v ?? ''}" placeholder="${esc(f.placeholder || '0')}"><select name="${f.currencyKey}" aria-label="Currency">${CURRENCIES.concat(CURRENCIES.includes(f.currency) ? [] : [f.currency]).filter(Boolean).map(c => `<option ${c === f.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></span>${hint}</label>`;
        case 'date': return `<label class="field"><span>${esc(f.label)}</span><input type="date" id="${id}" name="${f.key}" value="${toInputDate(v)}" ${f.max ? `max="${toInputDate(f.max)}"` : ''}>${hint}</label>`;
        case 'number': return `<label class="field"><span>${esc(f.label)}</span><input type="number" step="any" id="${id}" name="${f.key}" value="${v ?? ''}" placeholder="${esc(f.placeholder || '')}">${hint}</label>`;
        default: return `<label class="field"><span>${esc(f.label)}</span><input type="text" id="${id}" name="${f.key}" value="${esc(v ?? '')}" placeholder="${esc(f.placeholder || '')}">${hint}</label>`;
      }
    };
    back.innerHTML = `
      <form class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title" novalidate>
        <header><h2 id="modal-title">${esc(title)}</h2>${subtitle ? `<p class="muted body" style="margin-top:4px">${esc(subtitle)}</p>` : ''}</header>
        <div class="content">
          ${groups.map(g => `${g.title ? `<div class="form-group-title">${esc(g.title)}</div>` : ''}<div class="form-group">${g.fields.map(field).join('')}</div>`).join('')}
          ${note ? `<p class="form-note">${note}</p>` : ''}
          <p class="error" role="alert" hidden></p>
        </div>
        <footer>
          ${extraButtons.map((b, i) => `<button type="button" class="btn ${b.className || ''} ${i === 0 ? 'left' : ''}" data-extra="${i}">${esc(b.label)}</button>`).join('')}
          <button type="button" class="btn" data-cancel>Cancel</button>
          <button type="submit" class="btn primary">${esc(submitLabel)}</button>
        </footer>
      </form>`;
    document.body.appendChild(back);
    const form = back.querySelector('form');
    const errorEl = back.querySelector('.error');
    const close = result => { back.remove(); document.removeEventListener('keydown', onKey); resolve(result); };
    const onKey = e => { if (e.key === 'Escape') close(null); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('mousedown', e => { if (e.target === back) close(null); });
    back.querySelector('[data-cancel]').onclick = () => close(null);
    extraButtons.forEach((b, i) => { back.querySelector(`[data-extra="${i}"]`).onclick = async () => { const r = await b.onClick(); if (r !== false) close(null); }; });
    const all = groups.flatMap(g => g.fields);
    const read = () => {
      const values = {};
      for (const f of all) {
        if (f.type === 'custom') continue;
        const el = form.elements[f.key];
        if (!el) continue;
        if (f.type === 'checkbox') values[f.key] = el.checked;
        else if (f.type === 'number' || f.type === 'money') values[f.key] = el.value.trim() === '' ? null : Number(el.value);
        else if (f.type === 'date') values[f.key] = fromInputDate(el.value);
        else values[f.key] = f.type === 'textarea' ? el.value : el.value.trim();
        if (f.type === 'money') values[f.currencyKey] = form.elements[f.currencyKey].value;
      }
      return values;
    };
    form.onsubmit = async e => {
      e.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      errorEl.hidden = true;
      try {
        const values = read();
        const result = onSubmit ? await onSubmit(values, form) : values;
        close(result === undefined ? values : result);
      } catch (err) {
        errorEl.textContent = err.message || String(err);
        errorEl.hidden = false;
        submit.disabled = false;
      }
    };
    if (onRender) onRender(form);
    const first = form.querySelector('input:not([type=checkbox]):not([type=file]), textarea, select');
    if (first) first.focus();
  });
}

export function confirmModal({ title, message, confirmLabel, danger = true }) {
  return formModal({
    title, groups: [], note: esc(message), submitLabel: confirmLabel,
    onRender: form => { if (danger) form.querySelector('[type=submit]').classList.add('danger'); }
  }).then(v => v !== null);
}

/** A photo on its backdrop, with the soft contact shadow, or a quiet watch placeholder. */
export function stage(src, { cls = '', size = 34, label = '' } = {}) {
  return `<div class="stage ${cls}">${src
    ? `<div class="shadow"></div><img src="${esc(src)}" alt="${esc(label)}" loading="lazy" draggable="false">`
    : `<span class="placeholder">${icon('watch', size)}</span>`}</div>`;
}
export function thumb(src, size = 32, label = '') {
  return `<span class="thumb" style="width:${size}px;height:${size}px;border-radius:${Math.max(4, size * 0.18)}px" title="${esc(label)}">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : icon('watch', Math.round(size * 0.45))}</span>`;
}
