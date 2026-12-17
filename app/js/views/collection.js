// Overview, All Watches and a watch's page, with the forms that edit them.

import {
  esc, icon, money, signed, compact, rate, mm, dateShort, dateLong, dateFull, relative, startOfDay, firstWeekday,
  settings, saveSettings, formModal, confirmModal, popover, closePopover, stage, thumb, CONDITIONS, toast
} from '../ui.js';

const brandMark = (brand, size = 10) => `<span class="eyebrow" style="font-size:${size}px">${esc(brand || 'Unknown brand')}</span>`;
const watchHref = w => '#/watch/' + encodeURIComponent(w._rn);

// MARK: Overview

export function overviewView(ctx) {
  const { m } = ctx;
  const watches = m.watches;
  const cur = settings.currency;
  const valued = watches.filter(w => w.estimatedValue !== null);
  const total = valued.reduce((s, w) => s + w.estimatedValue, 0);
  const purchased = watches.filter(w => w.purchasePrice !== null && w.purchaseCurrency === cur);
  const cost = purchased.reduce((s, w) => s + w.purchasePrice, 0);
  const gainers = watches.filter(w => m.gain(w) !== null);
  const gain = gainers.reduce((s, w) => s + m.gain(w), 0);
  const boxes = m.boxes;
  const free = boxes.reduce((n, b) => n + Math.max(0, b.capacity - m.occupied(b)), 0);
  const top = valued.slice().sort((a, b) => b.estimatedValue - a.estimatedValue)[0];
  const favourites = watches.filter(w => w.isFavourite);
  const outOfSpec = watches.filter(w => m.isOutOfSpec(w));

  const stat = (title, value, note) => `<div class="stat stack gap-xxs"><span class="caption muted">${title}</span><span class="value">${value}</span><span class="caption faint">${note || '&nbsp;'}</span></div>`;
  const row = (title, items) => `<section class="stack gap-m"><h2 class="title">${title}</h2><div class="hscroll">${items.map(w => `
      <a class="mini-card card" href="${watchHref(w)}">${stage(m.coverSrc(w), { cls: 'r-m', label: m.name(w) })}
        <div style="padding-top:8px">${brandMark(w.brand)}</div><div class="lead" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.name(w))}</div></a>`).join('')}</div></section>`;

  return {
    html: `<div class="page stack gap-xxl">
      <div class="page-head">
        <div class="stack gap-xs"><h1 class="display">Overview</h1><p class="muted">${dateFull(new Date())}</p></div>
        <div class="toolbar">
          <button class="icon-btn" data-act="hide-values" aria-pressed="${settings.hideValues}" title="${settings.hideValues ? 'Show collection values' : 'Hide collection values'}" aria-label="${settings.hideValues ? 'Show values' : 'Hide values'}">${icon(settings.hideValues ? 'eyeOff' : 'eye', 18)}</button>
          <button class="btn primary" data-act="add-watch">${icon('plus', 14)} Add Watch</button>
        </div>
      </div>
      <div class="stats">
        ${stat('Watches', watches.length)}
        ${stat('Estimated value', valued.length ? money(total) : '—', valued.length && valued.length < watches.length ? `${valued.length} of ${watches.length} valued` : '')}
        ${stat('Purchase cost', purchased.length ? money(cost) : '—', purchased.length && purchased.length < watches.length ? `${purchased.length} of ${watches.length} recorded` : '')}
        ${stat('Unrealised gain / loss', gainers.length ? signed(gain) : '—', gainers.length ? `Across ${gainers.length} watch${gainers.length === 1 ? '' : 'es'}` : 'Needs purchase price and value')}
        ${stat('Watch boxes', boxes.length)}
        ${stat('Free slots', free)}
      </div>
      ${outOfSpec.length ? `<div class="notice"><p class="row gap-xs body">${icon('warn', 16)} ${outOfSpec.length === 1 ? '1 watch is running outside its accuracy tolerance' : `${outOfSpec.length} watches are running outside their accuracy tolerance`}</p>
        <div class="row gap-s wrap">${outOfSpec.slice(0, 6).map(w => `<a class="chip" href="${watchHref(w)}" style="text-decoration:none">${thumb(m.coverSrc(w), 28)}<span class="stack"><span class="caption">${esc(m.name(w))}</span><span class="caption muted num">${rate(m.latestReading(w).secondsPerDay)}</span></span></a>`).join('')}</div></div>` : ''}
      ${watches.length ? `
        <div class="split">
          ${top && !settings.hideValues ? `<a class="card stack gap-s" href="${watchHref(top)}"><span class="caption muted">Most valuable</span>${stage(m.coverSrc(top), { label: m.name(top) })}
            <div style="padding-top:4px">${brandMark(top.brand, 11)}</div>
            <div class="row base gap-s"><span class="title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.name(top))}</span><span class="spacer"></span><span class="figures">${money(top.estimatedValue)}</span></div></a>` : ''}
          <div class="stack gap-m"><span class="caption muted">Shortcuts</span>
            <button class="shortcut" data-act="add-watch"><span class="disc">${icon('plus', 16)}</span><span class="stack gap-xxs"><span class="lead">Add a watch</span><span class="caption muted">Enter the details and add your own photos.</span></span><span class="spacer"></span>${icon('chevronRight', 12, 'class="faint"')}</button>
            <a class="shortcut" href="#/watches" style="text-decoration:none"><span class="disc">${icon('grid', 16)}</span><span class="stack gap-xxs"><span class="lead">All watches</span><span class="caption muted">Search, sort and filter the whole collection.</span></span><span class="spacer"></span>${icon('chevronRight', 12, 'class="faint"')}</a>
            <a class="shortcut" href="#/wear" style="text-decoration:none"><span class="disc">${icon('calendar', 16)}</span><span class="stack gap-xxs"><span class="lead">Log today’s watch</span><span class="caption muted">Keep the wear diary up to date.</span></span><span class="spacer"></span>${icon('chevronRight', 12, 'class="faint"')}</a>
          </div>
        </div>
        ${row('Recently Added', watches.slice(0, 6))}
        ${favourites.length ? row('Favourites', favourites.slice(0, 6)) : ''}`
      : `<div class="stack gap-m"><h2 class="title">Start your collection</h2><p class="muted">Add your first watch with its details and photographs.</p><div><button class="btn primary" data-act="add-watch">Add Watch</button></div></div>`}
    </div>`,
    actions: {
      'hide-values': () => { saveSettings({ hideValues: !settings.hideValues }); ctx.render(); },
      'add-watch': () => editWatch(ctx, null)
    }
  };
}

// MARK: All Watches

const SORTS = {
  recent: 'Recently Added', brand: 'Brand A–Z', model: 'Model A–Z',
  valueHigh: 'Estimated Value: High to Low', valueLow: 'Estimated Value: Low to High', purchaseHigh: 'Purchase Price: High to Low'
};
const FILTER_KEYS = [['brand', 'Brand', 'brand'], ['model', 'Model', 'model'], ['reference', 'Reference', 'reference'], ['movement', 'Movement', 'movementType'], ['material', 'Case Material', 'caseMaterial'], ['dial', 'Dial Colour', 'dialColour'], ['condition', 'Condition', 'condition']];

function matches(m, w, f) {
  for (const [key, , prop] of FILTER_KEYS) if (f[key] && w[prop] !== f[key]) return false;
  if (f.favouritesOnly && !w.isFavourite) return false;
  if (f.box) {
    const slot = m.slot(w);
    if (f.box === 'none') { if (slot) return false; } else if (!slot || slot.box !== f.box) return false;
  }
  if (f.minValue !== null && f.minValue !== undefined || f.maxValue !== null && f.maxValue !== undefined) {
    if (w.estimatedValue === null) return false;
    if (f.minValue !== null && f.minValue !== undefined && w.estimatedValue < f.minValue) return false;
    if (f.maxValue !== null && f.maxValue !== undefined && w.estimatedValue > f.maxValue) return false;
  }
  return true;
}
const filtersActive = f => Object.values(f).some(v => v !== null && v !== undefined && v !== '' && v !== false);

export function watchesView(ctx) {
  const { m, ui } = ctx;
  ui.filters = ui.filters || {};
  ui.search = ui.search || '';
  const all = m.watches;
  const sort = SORTS[settings.gallerySort] ? settings.gallerySort : 'recent';
  const term = ui.search.trim().toLowerCase();
  let visible = all.filter(w => matches(m, w, ui.filters) && (!term || [w.brand, w.model, w.reference, w.collection, settings.privateDisplay ? '' : w.notes].some(s => (s || '').toLowerCase().includes(term))));
  const cmp = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' });
  if (sort === 'brand') visible.sort((a, b) => cmp(a.brand, b.brand) || cmp(a.model, b.model));
  if (sort === 'model') visible.sort((a, b) => cmp(a.model, b.model));
  if (sort === 'valueHigh') visible.sort((a, b) => (b.estimatedValue ?? -1) - (a.estimatedValue ?? -1));
  if (sort === 'valueLow') visible.sort((a, b) => (a.estimatedValue ?? Infinity) - (b.estimatedValue ?? Infinity));
  if (sort === 'purchaseHigh') visible.sort((a, b) => (b.purchasePrice ?? -1) - (a.purchasePrice ?? -1));
  const count = `${visible.length === 1 ? '1 watch' : `${visible.length} watches`}${visible.length === all.length ? '' : ` of ${all.length}`}`;

  const card = w => {
    const spec = [w.caseDiameter !== null ? mm(w.caseDiameter) : '', w.caseMaterial, w.movementType, w.year ? String(w.year) : ''].filter(Boolean).join(' · ');
    const price = w.estimatedValue !== null ? money(w.estimatedValue) : (w.purchasePrice !== null ? money(w.purchasePrice, w.purchaseCurrency) : '');
    return `<a class="card" href="${watchHref(w)}"><div style="position:relative">${stage(m.coverSrc(w), { label: m.name(w) })}${w.isFavourite ? `<span class="fav">${icon('heartFill', 10)}</span>` : ''}</div>
      <div class="info">${brandMark(w.brand)}<div class="name">${esc(m.name(w))}</div>
        <div class="refline"><span class="ref">${w.reference ? 'Ref. ' + esc(w.reference) : '&nbsp;'}</span><span class="figures">${price}</span></div>
        <div class="spec">${esc(spec) || '&nbsp;'}</div></div></a>`;
  };
  const tableHTML = () => `<div class="table-wrap"><table class="watches"><thead><tr><th style="width:48px"><span class="sr-only">Photo</span></th><th>Brand</th><th>Model</th><th>Reference</th><th>Size</th><th>Movement</th><th>Case</th><th>Condition</th><th>Est. Value</th><th style="width:24px"><span class="sr-only">Favourite</span></th></tr></thead><tbody>
    ${visible.map(w => `<tr data-href="${watchHref(w)}" tabindex="0"><td>${thumb(m.coverSrc(w), 40)}</td><td class="eyebrow">${esc(w.brand)}</td><td style="font-family:var(--serif);font-size:14px"><a href="${watchHref(w)}" style="text-decoration:none">${esc(w.model)}</a></td><td class="mono">${esc(w.reference)}</td><td class="num">${mm(w.caseDiameter)}</td><td>${esc(w.movementType)}</td><td>${esc(w.caseMaterial)}</td><td>${esc(w.condition)}</td><td class="num">${w.estimatedValue === null ? '' : money(w.estimatedValue)}</td><td>${w.isFavourite ? icon('heartFill', 12, 'style="color:var(--accent)"') : ''}</td></tr>`).join('')}
  </tbody></table></div>`;

  let body;
  if (!all.length) {
    body = `<div class="empty">${icon('watch', 30)}<h2>Your vault is empty</h2><p>Add your first watch and its photographs to begin your collection.</p><button class="btn primary" data-act="add-watch">Add Watch</button></div>`;
  } else if (!visible.length) {
    body = `<div class="empty">${icon('search', 30)}<h2>No matches</h2><p>No watches match your search or filters.</p><button class="btn" data-act="clear">Clear Search and Filters</button></div>`;
  } else body = settings.galleryMode === 'list' ? tableHTML() : `<div class="gallery">${visible.map(card).join('')}</div>`;

  return {
    html: `<div class="page stack gap-xxl">
      <div class="page-head">
        <div class="stack gap-xs"><h1 class="display">All Watches</h1><p class="muted" data-count>${count}</p></div>
        <div class="toolbar">
          <div class="search-wrap">${icon('search', 14)}<input class="search" type="search" data-search placeholder="Brand, model, reference or notes" aria-label="Search" value="${esc(ui.search)}"></div>
          <div class="segmented" role="group" aria-label="View">
            <button data-act="mode" data-mode="grid" aria-pressed="${settings.galleryMode !== 'list'}" title="Grid" aria-label="Grid">${icon('grid', 14)}</button>
            <button data-act="mode" data-mode="list" aria-pressed="${settings.galleryMode === 'list'}" title="List" aria-label="List">${icon('list', 14)}</button>
          </div>
          <label class="sr-only" for="sort">Sort</label>
          <select id="sort" class="plain" data-sort title="Sort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${k === sort ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <button class="icon-btn" data-act="filters" aria-pressed="${filtersActive(ui.filters)}" title="Filter" aria-label="Filter">${icon('filter', 18)}</button>
          <button class="btn primary" data-act="add-watch">${icon('plus', 14)} Add Watch</button>
        </div>
      </div>
      ${body}
    </div>`,
    mount(root) {
      const search = root.querySelector('[data-search]');
      search.oninput = () => {
        ui.search = search.value;
        const pos = search.selectionStart;
        ctx.render();
        const again = document.querySelector('[data-search]');
        again.focus(); again.setSelectionRange(pos, pos);
      };
      root.querySelector('[data-sort]').onchange = e => { saveSettings({ gallerySort: e.target.value }); ctx.render(); };
      root.querySelectorAll('tr[data-href]').forEach(tr => {
        tr.onclick = () => ctx.go(tr.dataset.href);
        tr.onkeydown = e => { if (e.key === 'Enter') ctx.go(tr.dataset.href); };
      });
    },
    actions: {
      mode: el => { saveSettings({ galleryMode: el.dataset.mode }); ctx.render(); },
      'add-watch': () => editWatch(ctx, null),
      clear: () => { ui.search = ''; ui.filters = {}; ctx.render(); },
      filters: el => filterPanel(ctx, el, all)
    }
  };
}

function filterPanel(ctx, anchor, watches) {
  const { m, ui } = ctx;
  const f = ui.filters;
  const values = prop => [...new Set(watches.map(w => w[prop]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const select = (key, label, options) => `<label class="field"><span>${label}</span><select name="${key}"><option value="">Any</option>${options.map(([v, l]) => `<option value="${esc(v)}" ${f[key] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const panel = popover(anchor, `<form class="form-grid" novalidate>
    <div class="form-group" style="margin:0">
      ${FILTER_KEYS.map(([key, label, prop]) => select(key, label, values(prop).map(v => [v, v]))).join('')}
      ${select('box', 'Box', [['none', 'Not in a box'], ...m.boxes.map(b => [b._rn, b.name])])}
      <label class="field"><span>Favourites only</span><span class="check"><input type="checkbox" name="favouritesOnly" ${f.favouritesOnly ? 'checked' : ''}></span></label>
      <div class="field"><span>Estimated value</span><span class="inline"><input type="number" name="minValue" placeholder="Min" value="${f.minValue ?? ''}" aria-label="Minimum value"><input type="number" name="maxValue" placeholder="Max" value="${f.maxValue ?? ''}" aria-label="Maximum value"></span></div>
    </div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn small" data-reset>Reset</button></div>
  </form>`);
  const form = panel.querySelector('form');
  const update = () => {
    const next = {};
    for (const [key] of FILTER_KEYS) next[key] = form.elements[key].value || null;
    next.box = form.elements.box.value || null;
    next.favouritesOnly = form.elements.favouritesOnly.checked;
    next.minValue = form.elements.minValue.value === '' ? null : Number(form.elements.minValue.value);
    next.maxValue = form.elements.maxValue.value === '' ? null : Number(form.elements.maxValue.value);
    ui.filters = next;
    ctx.render({ keepPopover: true });
  };
  form.onchange = update;
  form.querySelector('[data-reset]').onclick = () => { ui.filters = {}; closePopover(); ctx.render(); };
}

// MARK: A watch's page

export function watchView(ctx, rn) {
  const { m, ui } = ctx;
  const w = m.watch(rn);
  if (!w) return { html: `<div class="page"><div class="empty">${icon('watch', 30)}<h2>Watch not found</h2><p>It may have been deleted on another device.</p><a class="btn" href="#/watches">All Watches</a></div></div>` };
  const images = m.images(w);
  const cover = m.cover(w);
  if (!ui.photo || ui.photo.watch !== rn) ui.photo = { watch: rn, id: cover ? cover._rn : null };
  const selected = images.find(i => i._rn === ui.photo.id) || cover;
  const priv = settings.privateDisplay;
  const owned = w.statusRaw === 'owned';
  const cur = settings.currency;
  const slot = m.slot(w);
  const prov = m.provenance(w);

  const specRow = (label, value, tag) => `<div class="spec-row"><span class="k">${label}</span><span class="v ${value ? '' : 'none'}">${tag && value && tag !== 'user' ? `<span class="tag" style="margin-right:8px">${tag === 'verified' ? 'Verified' : 'AI'}</span>` : ''}${value ? esc(value) : '—'}</span></div>`;
  const section = (title, inner, extra = '') => `<section class="section"><h2>${title}</h2><div class="stack gap-m" style="min-width:0">${inner}</div>${extra}</section>`;
  const text = (title, value) => (value || '').trim() ? section(title, `<p class="prose">${esc(value.trim())}</p>`) : '';
  const twoCol = (rows) => {
    const half = Math.ceil(rows.length / 2);
    return `<div class="two"><div>${rows.slice(0, half).map(r => specRow(...r)).join('')}</div><div>${rows.slice(half).map(r => specRow(...r)).join('')}</div></div>`;
  };

  const subtitle = [w.reference ? `Ref. ${w.reference}` : '', w.collection, w.year ? String(w.year) : ''].filter(Boolean).join('  ·  ');
  const kindLabel = { user: 'Your estimate', ai: 'AI estimate', source: 'Source-backed' };

  // Disposal banner
  let banner = '';
  if (!owned) {
    const date = dateLong(w.disposedDate);
    const head = w.statusRaw === 'sold' ? `Sold ${date}${w.salePrice !== null ? ' for ' + money(w.salePrice, w.saleCurrency) : ''}` : `Traded ${date}${w.tradedFor ? ' for ' + w.tradedFor : ''}`;
    const rg = m.realisedGain(w);
    const detail = [w.disposedTo ? (w.statusRaw === 'sold' ? 'To ' : 'With ') + w.disposedTo : '', rg !== null ? (rg >= 0 ? 'Gain ' : 'Loss ') + signed(rg, w.saleCurrency) : '', w.disposalNotes].filter(Boolean).join(' · ');
    banner = `<div class="banner">${icon(w.statusRaw === 'sold' ? 'tag' : 'swap', 18, 'class="muted"')}<div class="stack gap-xxs"><span class="title">${esc(head)}</span>${detail ? `<span class="caption muted">${esc(detail)}</span>` : ''}</div><span class="spacer"></span><button class="btn" data-act="return">Return to Collection</button></div>`;
  }

  // Valuation
  const vals = m.valuations(w);
  let chart = '';
  if (vals.length >= 2 && !settings.hideValues) chart = lineChart(vals.map(v => ({ x: v.date.getTime(), y: v.value, lo: v.low, hi: v.high })), v => compact(v), x => new Date(x).toLocaleDateString(undefined, { month: 'short', year: '2-digit' }));
  const valuation = section('Valuation', `
    <div class="row base gap-s wrap"><span class="title num ${w.estimatedValue === null ? 'faint' : ''}">${money(w.estimatedValue)}</span>${w.estimatedValue !== null ? `<span class="tag">${kindLabel[w.valuationKind] || 'Your estimate'}</span>` : ''}<span class="spacer"></span><button class="btn" data-act="valuation">Record Valuation…</button></div>
    ${w.valueLow !== null && w.valueHigh !== null ? `<p class="caption muted">Range ${money(w.valueLow)} – ${money(w.valueHigh)}</p>` : ''}
    ${w.valuationSource ? `<p class="caption muted">${esc(w.valuationSource)}</p>` : ''}
    ${w.valuationKind !== 'user' && w.estimatedValue !== null ? '<p class="caption faint">Estimates are not verified live market prices.</p>' : ''}
    ${chart || (vals.length < 2 ? '<p class="caption faint">A history chart appears once at least two valuations have been recorded.</p>' : '')}
    ${vals.length ? `<div>${vals.slice().reverse().map(v => `<div class="list-row"><span class="muted" style="width:110px;flex:none">${dateShort(v.date)}</span><span class="tag">${kindLabel[v.kind] || 'Your estimate'}</span><span class="caption muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(v.source)}</span><span class="spacer"></span><span class="figures">${money(v.value, v.currency)}</span><button class="icon-btn" data-act="delete-valuation" data-id="${esc(v._rn)}" aria-label="Delete this valuation" title="Delete record">${icon('trash', 14)}</button></div>`).join('')}</div>` : ''}`);

  // Service
  const services = m.services(w);
  const service = section('Service History', `
    ${services.length ? services.map(s => `<div class="list-row" style="align-items:flex-start"><div class="stack gap-xxs" style="min-width:0"><span class="lead">${esc(s.work || 'Service')}</span><span class="caption muted">${[dateShort(s.date), s.provider, s.cost !== null ? money(s.cost, s.currency) : ''].filter(Boolean).map(esc).join(' · ')}</span>${s.nextServiceDate ? `<span class="caption muted">Next recommended service: ${dateShort(s.nextServiceDate)}</span>` : ''}${s.notes ? `<span class="caption muted">${esc(s.notes)}</span>` : ''}</div><span class="spacer"></span><button class="btn small" data-act="edit-service" data-id="${esc(s._rn)}">Edit</button><button class="icon-btn" data-act="delete-service" data-id="${esc(s._rn)}" aria-label="Delete service record" title="Delete">${icon('trash', 14)}</button></div>`).join('') : '<p class="muted">No services recorded.</p>'}
    <div><button class="btn" data-act="add-service">Add Service Record…</button></div>`);

  // Accuracy
  const readings = m.readings(w);
  const latest = readings[readings.length - 1];
  const hasSpec = w.accuracySpecLow !== null && w.accuracySpecHigh !== null;
  const accChart = readings.length >= 2 ? lineChart(readings.map(r => ({ x: r.date.getTime(), y: r.secondsPerDay })), v => (v > 0 ? '+' : '') + (+v.toFixed(1)), x => new Date(x).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), hasSpec ? [w.accuracySpecLow, w.accuracySpecHigh] : null, true) : '';
  const methods = { timegrapher: 'Timegrapher', app: 'Phone app', comparison: 'Compared with atomic time' };
  const accuracy = section('Accuracy', `
    <div class="row base gap-s wrap">${latest ? `<span class="title num">${rate(latest.secondsPerDay)}</span><span class="caption muted">${dateShort(latest.date)}</span>` : '<span class="title faint">No readings yet</span>'}<span class="spacer"></span><button class="btn" data-act="tolerance">Tolerance…</button><button class="btn" data-act="add-reading">Add Reading…</button></div>
    ${m.isOutOfSpec(w) ? `<div class="warn body">${icon('warn', 16)}<span>Outside your tolerance of ${rate(w.accuracySpecLow)} to ${rate(w.accuracySpecHigh)}. It may be worth having it regulated or serviced.</span></div>` : hasSpec ? `<p class="caption muted">Tolerance ${rate(w.accuracySpecLow)} to ${rate(w.accuracySpecHigh)}</p>` : '<p class="caption faint">Set a tolerance to be told when the watch drifts outside it.</p>'}
    ${accChart}
    ${readings.length ? `<div>${readings.slice().reverse().map(r => `<div class="list-row"><span class="muted" style="width:110px;flex:none">${dateShort(r.date)}</span><span class="caption muted">${esc(methods[r.method] || r.method)}${r.notes ? ' · ' + esc(r.notes) : ''}</span><span class="spacer"></span><span class="figures">${rate(r.secondsPerDay)}</span><button class="icon-btn" data-act="delete-reading" data-id="${esc(r._rn)}" aria-label="Delete reading" title="Delete">${icon('trash', 14)}</button></div>`).join('')}</div>` : ''}`);

  // Wear
  const today = new Date();
  const wornToday = !!m.wornOn(w, today);
  const last30 = m.wearCount(w, new Date(Date.now() - 30 * 86400000));
  const thisYear = m.wearCount(w, new Date(today.getFullYear(), 0, 1));
  const lastWorn = m.lastWorn(w);
  const figure = (v, l) => `<div class="stack" style="gap:2px"><span class="title num">${v}</span><span class="caption muted">${l}</span></div>`;
  const wear = section('Wear', `
    <div class="row base gap-xl wrap">${figure(last30, 'days in the last 30')}${figure(thisYear, 'days this year')}${figure(lastWorn ? relative(lastWorn) : 'Never', 'last worn')}</div>
    ${heatmap(new Set(m.wear(w).map(l => startOfDay(l.date).getTime())))}
    <div class="row gap-s wrap"><button class="btn" data-act="wear-today">${wornToday ? `Worn Today ${icon('check', 14)}` : 'Wearing It Today'}</button><button class="btn" data-act="wear-day">Log Another Day…</button></div>`);

  // Documents
  const docs = m.documents(w);
  const docKinds = { receipt: 'Receipt', invoice: 'Invoice', warranty: 'Warranty Card', certificate: 'Certificate', other: 'Other' };
  const documents = section('Documents', docs.length
    ? docs.map(d => `<div class="list-row">${icon('doc', 16, 'class="muted"')}<div class="stack gap-xxs" style="min-width:0"><span class="body">${esc(d.name || d.fileName || 'Document')}</span><span class="caption muted">${docKinds[d.kind] || 'Document'} · ${dateShort(d.addedAt)}</span></div><span class="spacer"></span>${d.data ? `<a class="btn small" href="${esc(d.data)}" download="${esc(d.fileName || d.name || 'document')}" target="_blank" rel="noopener">Open</a>` : ''}</div>`).join('')
    : '<p class="muted">No receipts, invoices, warranty cards or certificates yet. Add them in WatchVault on your Mac.</p>');

  const locationRows = owned && m.boxes.length ? `<div class="row gap-xs wrap" style="justify-content:flex-end;padding:8px 0"><button class="btn small" data-act="to-box">${slot ? 'Move to Another Box' : 'Add to Box'}</button>${slot ? '<button class="btn small" data-act="take-out">Take Out of Box</button>' : ''}</div>` : '';

  return {
    html: `<div class="page stack gap-xxxl">
      <div class="stack gap-l">
        <div class="row wrap gap-xs">
          <button class="back" data-act="back">${icon('chevronLeft', 14)} Back</button><span class="spacer"></span>
          <button class="icon-btn" data-act="favourite" aria-pressed="${w.isFavourite}" title="${w.isFavourite ? 'Remove from favourites' : 'Add to favourites'}" aria-label="Favourite">${icon(w.isFavourite ? 'heartFill' : 'heart', 18)}</button>
          <button class="btn" data-act="edit">${icon('pencil', 14)} Edit</button>
          ${owned ? `<button class="btn" data-act="dispose">${icon('swap', 14)} Sold or Traded</button>` : ''}
          <button class="icon-btn" data-act="delete" title="Delete from collection" aria-label="Delete watch">${icon('trash', 18)}</button>
        </div>
        ${banner}
        <div class="detail-top">
          <div class="viewer">
            <div style="position:relative">
              ${stage(selected ? selected.data : null, { label: m.name(w), size: 48 })}
              ${images.length > 1 ? `<button class="arrow prev" data-act="photo-step" data-step="-1" aria-label="Previous photo">${icon('chevronLeft', 14)}</button><button class="arrow next" data-act="photo-step" data-step="1" aria-label="Next photo">${icon('chevronRight', 14)}</button>` : ''}
              ${selected && selected.data ? `<a class="corner pill" href="${esc(selected.data)}" target="_blank" rel="noopener" title="Open full size">${icon('expand', 12)} Full size</a>` : ''}
            </div>
            ${images.length > 1 ? `<div class="thumbs">${images.map(i => `<button data-act="photo" data-id="${esc(i._rn)}" aria-current="${selected && i._rn === selected._rn}" aria-label="Show photo">${stage(i.data)}${cover && i._rn === cover._rn ? `<span style="position:absolute;left:5px;bottom:3px;z-index:2" class="muted">${icon('star', 8)}</span>` : ''}</button>`).join('')}</div>` : ''}
            ${selected && selected.source === 'web' && selected.sourceURL ? `<p class="caption muted" style="margin-top:8px">Image source: <a href="${esc(selected.sourceURL)}" target="_blank" rel="noopener">${esc(selected.attribution || new URL(selected.sourceURL).host)}</a></p>` : ''}
          </div>
          <div class="stack" style="padding-top:8px">
            ${brandMark(w.brand, 12)}
            <h1 class="display" style="margin-top:8px">${esc(m.name(w))}</h1>
            ${subtitle ? `<p class="muted" style="margin-top:8px">${esc(subtitle)}</p>` : ''}
            <div class="stack gap-xxs" style="margin-top:32px">
              <span class="row gap-xs caption muted">Estimated value ${w.estimatedValue !== null && w.valuationKind !== 'user' ? `<span class="tag">${kindLabel[w.valuationKind] || 'AI estimate'}</span>` : ''}</span>
              <span class="headline num ${w.estimatedValue === null ? 'faint' : ''}">${money(w.estimatedValue)}</span>
              ${w.valuationDate ? `<span class="caption muted">As of ${dateShort(w.valuationDate)}</span>` : ''}
            </div>
            <div style="margin-top:24px;border-top:0.5px solid var(--hairline)">
              ${!priv ? specRow('Purchase price', w.purchasePrice !== null ? money(w.purchasePrice, w.purchaseCurrency) : '') : ''}
              ${!priv && m.gain(w) !== null ? specRow('Unrealised gain / loss', signed(m.gain(w))) : ''}
              ${specRow('Original retail', w.retailPrice !== null ? money(w.retailPrice) : '')}
              ${specRow('Location', m.location(w))}
              ${locationRows}
              ${w.warrantyExpiry ? specRow('Warranty', w.warrantyExpiry < new Date() ? `Expired ${dateShort(w.warrantyExpiry)}` : `Until ${dateShort(w.warrantyExpiry)}`) : ''}
            </div>
          </div>
        </div>
      </div>
      <div class="stack gap-xxl">
        ${text('Description', w.summary)}
        ${section('Specifications', twoCol([
          ['Brand', w.brand, prov.brand], ['Model', w.model, prov.model], ['Collection', w.collection, prov.collection], ['Reference', w.reference, prov.reference],
          ['Year', w.year ? String(w.year) : '', prov.year], ['Case diameter', mm(w.caseDiameter), prov.caseDiameter], ['Case thickness', mm(w.caseThickness), prov.caseThickness],
          ['Case material', w.caseMaterial, prov.caseMaterial], ['Dial', w.dialColour, prov.dialColour], ['Crystal', w.crystal, prov.crystal],
          ['Bezel', w.bezelMaterial, prov.bezelMaterial], ['Movement', w.movementType, prov.movementType], ['Calibre', w.calibre, prov.calibre],
          ['Power reserve', w.powerReserve, prov.powerReserve], ['Water resistance', w.waterResistance, prov.waterResistance],
          ['Complications', w.complications, prov.complications], ['Bracelet / strap', w.strapType, prov.strapType], ['Strap material', w.strapMaterial, prov.strapMaterial]
        ]))}
        ${valuation}
        ${!priv ? section('Ownership', twoCol([
          ['Purchase date', dateShort(w.purchaseDate)], ['Seller / retailer', w.seller], ['Condition', w.condition],
          ['Serial number', w.serialNumber], ['Warranty expiry', dateShort(w.warrantyExpiry)], ['Added', dateShort(w.createdAt)]
        ])) : ''}
        ${service}
        ${accuracy}
        ${wear}
        ${!priv ? documents : ''}
        ${!priv ? text('Notes', w.notes) : ''}
        ${!priv ? text('Ownership History', w.ownershipHistory) : ''}
        ${text('Personal Story', w.story)}
        ${text('Historical Background', w.history)}
      </div>
    </div>`,
    mount(root) {
      root.tabIndex = -1;
      root.onkeydown = e => {
        if (e.target.closest('input, textarea, select')) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') stepPhoto(e.key === 'ArrowLeft' ? -1 : 1);
      };
      function stepPhoto(step) {
        if (images.length < 2) return;
        const i = Math.max(0, images.findIndex(x => selected && x._rn === selected._rn));
        ui.photo.id = images[(i + step + images.length) % images.length]._rn;
        ctx.render();
      }
      root._step = stepPhoto;
    },
    actions: {
      back: () => (history.length > 1 ? history.back() : ctx.go('#/watches')),
      favourite: () => ctx.run(m.toggleFavourite(w)),
      edit: () => editWatch(ctx, w),
      dispose: () => disposeWatch(ctx, w),
      return: () => ctx.run(m.returnToCollection(w), 'Returned to the collection'),
      delete: async () => {
        const ok = await confirmModal({ title: `Delete ${m.name(w)} from your collection?`, message: 'This permanently deletes the watch and its photos and removes it from any box — here and on your Mac.', confirmLabel: 'Delete Watch' });
        if (ok) { await ctx.run(m.deleteWatch(w)); ctx.go('#/watches'); }
      },
      photo: el => { ui.photo.id = el.dataset.id; ctx.render(); },
      'photo-step': (el, e, root) => root._step(Number(el.dataset.step)),
      'to-box': el => toBoxMenu(ctx, el, w),
      'take-out': () => ctx.run(m.removeFromSlot(slot)),
      valuation: () => recordValuation(ctx, w),
      'delete-valuation': async el => {
        const v = m.store.get('ValuationRecord', el.dataset.id);
        if (v && await confirmModal({ title: 'Delete this valuation?', message: `${money(v.value, v.currency)} on ${dateShort(v.date)}.`, confirmLabel: 'Delete Record' })) ctx.run(m.commit([{ remove: v }]));
      },
      'add-service': () => editService(ctx, w, null),
      'edit-service': el => editService(ctx, w, m.store.get('ServiceRecord', el.dataset.id)),
      'delete-service': async el => {
        const s = m.store.get('ServiceRecord', el.dataset.id);
        if (s && await confirmModal({ title: 'Delete this service record?', message: `${s.work || 'Service'} on ${dateShort(s.date)}.`, confirmLabel: 'Delete' })) ctx.run(m.commit([{ remove: s }]));
      },
      tolerance: () => editTolerance(ctx, w),
      'add-reading': () => addReading(ctx, w),
      'delete-reading': async el => {
        const r = m.store.get('AccuracyReading', el.dataset.id);
        if (r && await confirmModal({ title: 'Delete this reading?', message: `${rate(r.secondsPerDay)} on ${dateShort(r.date)}.`, confirmLabel: 'Delete' })) ctx.run(m.commit([{ remove: r }]));
      },
      'wear-today': () => ctx.run(m.toggleWear(w, new Date())),
      'wear-day': () => logDay(ctx, w)
    }
  };
}

function toBoxMenu(ctx, anchor, w) {
  const { m } = ctx;
  const html = `<div class="pick-list">${m.boxes.map(b => {
    const empty = m.slots(b).filter(s => !s.watch || !m.watch(s.watch)).length;
    return `<button class="drag-item" data-box="${esc(b._rn)}" ${empty ? '' : 'disabled'}>${icon('box', 16)}<span class="stack"><span class="body">${esc(b.name)}</span><span class="caption muted">${empty ? `${empty} free` : 'Full'}</span></span></button>`;
  }).join('')}</div>`;
  const panel = popover(anchor, html);
  panel.onclick = e => {
    const b = e.target.closest('[data-box]');
    if (!b || b.disabled) return;
    closePopover();
    const box = m.box(b.dataset.box);
    const slot = m.slots(box).find(s => !s.watch || !m.watch(s.watch));
    if (slot) ctx.run(m.place(w, slot), `Now in ${box.name}`);
  };
}

/** Weeks as columns, days as rows; filled squares are days worn. */
function heatmap(days, weeks = 26) {
  const today = startOfDay(new Date());
  const weekday = (today.getDay() - (firstWeekday() % 7) + 7) % 7;
  const start = new Date(today); start.setDate(start.getDate() - (weeks - 1) * 7 - weekday);
  let html = '<div class="heatmap" role="img" aria-label="' + days.size + ' days worn">';
  for (let w = 0; w < weeks; w++) {
    html += '<div class="col">';
    for (let d = 0; d < 7; d++) {
      const date = new Date(start); date.setDate(start.getDate() + w * 7 + d);
      const future = date > today, on = days.has(date.getTime());
      html += `<i class="${future ? 'future' : on ? 'on' : ''}" title="${future ? '' : dateShort(date) + (on ? ' · worn' : '')}"></i>`;
    }
    html += '</div>';
  }
  return html + '</div>';
}

/** A small line chart in the app's style, with an optional tolerance band. */
function lineChart(points, yLabel, xLabel, band = null, zeroLine = false) {
  const W = 600, H = 180, L = 52, B = 22, T = 8, R = 8;
  const xs = points.map(p => p.x), ys = points.flatMap(p => [p.y, p.lo ?? p.y, p.hi ?? p.y]).concat(band || [], zeroLine ? [0] : []);
  const x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1;
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y0 === y1) { y0 -= 1; y1 += 1; }
  const pad = (y1 - y0) * 0.1; y0 -= pad; y1 += pad;
  const X = x => L + (x - x0) / ((x1 - x0) || 1) * (W - L - R);
  const Y = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const ticks = [0, 1, 2, 3].map(i => y0 + (y1 - y0) * i / 3);
  const xt = [x0, x0 + (x1 - x0) / 2, x1];
  const area = points.some(p => p.lo !== null && p.lo !== undefined) ? `<path d="M${points.filter(p => p.lo != null).map(p => `${X(p.x)},${Y(p.hi)}`).join('L')}L${points.filter(p => p.lo != null).reverse().map(p => `${X(p.x)},${Y(p.lo)}`).join('L')}Z" fill="rgba(var(--ink-rgb),0.08)"/>` : '';
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="History chart">
    ${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--hairline)"/><text x="${L - 6}" y="${Y(t) + 3}" text-anchor="end" font-size="10" fill="var(--muted)">${esc(yLabel(t))}</text>`).join('')}
    ${xt.map(x => `<text x="${X(x)}" y="${H - 4}" text-anchor="middle" font-size="10" fill="var(--muted)">${esc(xLabel(x))}</text>`).join('')}
    ${band ? `<rect x="${L}" width="${W - L - R}" y="${Y(band[1])}" height="${Y(band[0]) - Y(band[1])}" fill="rgba(var(--ink-rgb),0.06)"/>` : ''}
    ${zeroLine ? `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--gold-hairline)"/>` : ''}
    ${area}
    <polyline fill="none" stroke="rgba(var(--ink-rgb),0.7)" stroke-width="1.5" vector-effect="non-scaling-stroke" points="${points.map(p => `${X(p.x)},${Y(p.y)}`).join(' ')}"/>
    ${points.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3" fill="var(--ink)"/>`).join('')}
  </svg></div>`;
}

// MARK: Forms

/** Add Watch / Edit Watch — the same sections as the app's editor. */
export async function editWatch(ctx, w) {
  const { m } = ctx;
  const cur = settings.currency;
  const isNew = !w;
  // Photos: existing ones (with their order and cover) plus new files, edited in place before saving.
  let photos = isNew ? [] : m.images(w).map(i => ({ existing: i, src: i.data }));
  let coverKey = isNew ? null : (m.cover(w) ? m.cover(w)._rn : null);
  const keyOf = p => p.existing ? p.existing._rn : p.key;
  const conditionOptions = [['', 'Not set'], ...(w && w.condition && !CONDITIONS.includes(w.condition) ? [w.condition] : []), ...CONDITIONS];

  const result = await formModal({
    title: isNew ? 'Add Watch' : 'Edit Watch', wide: true,
    groups: [
      { title: 'Photos', fields: [{ key: 'photos', type: 'custom', html: '<div data-photos></div>' }] },
      { title: 'Watch', fields: [
        { key: 'brand', label: 'Brand', value: w?.brand, placeholder: 'e.g. Omega' },
        { key: 'model', label: 'Model', value: w?.model, placeholder: 'e.g. Speedmaster Professional' },
        { key: 'collection', label: 'Collection', value: w?.collection, placeholder: 'e.g. Moonwatch' },
        { key: 'reference', label: 'Reference Number', value: w?.reference, placeholder: 'e.g. 310.30.42.50.01.001' },
        { key: 'year', label: 'Production / Release Year', type: 'number', value: w?.year, placeholder: 'e.g. 2021' },
        { key: 'isFavourite', label: 'Favourite', type: 'checkbox', value: w?.isFavourite }
      ] },
      { title: 'Case & Dial', fields: [
        { key: 'caseDiameter', label: 'Case Diameter (mm)', type: 'number', value: w?.caseDiameter, placeholder: '0.0' },
        { key: 'caseThickness', label: 'Case Thickness (mm)', type: 'number', value: w?.caseThickness, placeholder: '0.0' },
        { key: 'caseMaterial', label: 'Case Material', value: w?.caseMaterial, placeholder: 'e.g. Stainless steel' },
        { key: 'dialColour', label: 'Dial Colour', value: w?.dialColour, placeholder: 'e.g. Black' },
        { key: 'crystal', label: 'Crystal', value: w?.crystal, placeholder: 'e.g. Sapphire' },
        { key: 'bezelMaterial', label: 'Bezel Material', value: w?.bezelMaterial, placeholder: 'e.g. Ceramic' }
      ] },
      { title: 'Movement', fields: [
        { key: 'movementType', label: 'Movement Type', value: w?.movementType, placeholder: 'e.g. Automatic, Manual, Quartz' },
        { key: 'calibre', label: 'Calibre', value: w?.calibre, placeholder: 'e.g. 3861' },
        { key: 'powerReserve', label: 'Power Reserve', value: w?.powerReserve, placeholder: 'e.g. 70 hours' },
        { key: 'waterResistance', label: 'Water Resistance', value: w?.waterResistance, placeholder: 'e.g. 300 m' },
        { key: 'complications', label: 'Complications', value: w?.complications, placeholder: 'e.g. Date, Chronograph, GMT' }
      ] },
      { title: 'Bracelet / Strap', fields: [
        { key: 'strapType', label: 'Type', value: w?.strapType, placeholder: 'e.g. Oyster bracelet, NATO, Rubber' },
        { key: 'strapMaterial', label: 'Material', value: w?.strapMaterial, placeholder: 'e.g. Steel' }
      ] },
      { title: 'Purchase & Value', fields: [
        { key: 'purchaseDate', label: 'Purchase Date', type: 'date', value: w?.purchaseDate },
        { key: 'purchasePrice', label: 'Purchase Price', type: 'money', value: w?.purchasePrice, currencyKey: 'purchaseCurrency', currency: w?.purchaseCurrency || cur },
        { key: 'estimatedValue', label: `Current Estimated Value (${cur})`, type: 'number', value: w?.estimatedValue, placeholder: '0' },
        { key: 'valuationDate', label: 'Valuation Date', type: 'date', value: w?.valuationDate },
        { key: 'retailPrice', label: `Original Retail Price (${cur})`, type: 'number', value: w?.retailPrice, placeholder: '0' }
      ] },
      { title: 'Ownership', fields: [
        { key: 'condition', label: 'Condition', type: 'select', value: w?.condition || '', options: conditionOptions },
        { key: 'seller', label: 'Seller / Retailer', value: w?.seller, placeholder: 'e.g. Authorised dealer' },
        { key: 'warrantyExpiry', label: 'Warranty Expiry', type: 'date', value: w?.warrantyExpiry },
        { key: 'serialNumber', label: 'Serial Number', value: w?.serialNumber, placeholder: 'Private' }
      ] },
      { title: 'Notes & Story', fields: [
        { key: 'notes', label: 'Notes', type: 'textarea', value: w?.notes },
        { key: 'ownershipHistory', label: 'Ownership History', type: 'textarea', value: w?.ownershipHistory },
        { key: 'story', label: 'Personal Story', type: 'textarea', value: w?.story }
      ] },
      { title: 'About This Watch', fields: [
        { key: 'summary', label: 'Description', type: 'textarea', value: w?.summary },
        { key: 'history', label: 'Historical Background', type: 'textarea', value: w?.history }
      ] }
    ],
    submitLabel: isNew ? 'Add Watch' : 'Save Watch',
    onRender(form) {
      const holder = form.querySelector('[data-photos]');
      const draw = () => {
        holder.innerHTML = `<div class="photo-strip">${photos.map((p, i) => `
          <div class="ph ${keyOf(p) === coverKey ? 'cover' : ''}">${stage(p.src)}
            <div class="tools">
              <button type="button" data-i="${i}" data-do="left" aria-label="Move left" title="Move left" ${i === 0 ? 'disabled' : ''}>${icon('chevronLeft', 12)}</button>
              <button type="button" data-i="${i}" data-do="cover" aria-label="Set as cover" title="${keyOf(p) === coverKey ? 'Cover photo' : 'Set as cover'}">${icon('star', 12, keyOf(p) === coverKey ? 'fill="currentColor"' : '')}</button>
              <button type="button" data-i="${i}" data-do="remove" aria-label="Remove photo" title="Remove photo">${icon('trash', 12)}</button>
              <button type="button" data-i="${i}" data-do="right" aria-label="Move right" title="Move right" ${i === photos.length - 1 ? 'disabled' : ''}>${icon('chevronRight', 12)}</button>
            </div></div>`).join('')}
          <label class="photo-add">${icon('photo', 18)}Add Photos<input type="file" accept="image/*" multiple class="sr-only" data-file></label></div>`;
        holder.querySelector('[data-file]').onchange = e => {
          for (const file of e.target.files) {
            const key = 'new-' + Math.random().toString(36).slice(2);
            photos.push({ file, key, src: URL.createObjectURL(file) });
            if (!coverKey) coverKey = key;
          }
          draw();
        };
        holder.querySelectorAll('[data-do]').forEach(b => b.onclick = () => {
          const i = Number(b.dataset.i);
          if (b.dataset.do === 'cover') coverKey = keyOf(photos[i]);
          if (b.dataset.do === 'remove') {
            const [gone] = photos.splice(i, 1);
            if (keyOf(gone) === coverKey) coverKey = photos[0] ? keyOf(photos[0]) : null;
          }
          if (b.dataset.do === 'left' && i > 0) [photos[i - 1], photos[i]] = [photos[i], photos[i - 1]];
          if (b.dataset.do === 'right' && i < photos.length - 1) [photos[i + 1], photos[i]] = [photos[i], photos[i + 1]];
          draw();
        });
      };
      draw();
    },
    async onSubmit(v) {
      if (v.year !== null && (!Number.isInteger(v.year) || v.year < 1000 || v.year > 2999)) throw new Error('Enter the year as four digits, e.g. 2021.');
      const values = { ...v };
      // A new estimate entered by hand is your own estimate, as in the app.
      if (!isNew && v.estimatedValue !== w.estimatedValue) { values.valuationKind = 'user'; values.valueLow = null; values.valueHigh = null; values.valuationSource = ''; }
      let target = w;
      if (isNew) [target] = await m.commit([{ create: 'Watch', values }]);
      const ops = [];
      if (!isNew) {
        const changed = {};
        for (const [k, val] of Object.entries(values)) {
          const old = w[k];
          const same = old instanceof Date || val instanceof Date ? (old && val && old.getTime() === val.getTime()) || (!old && !val) : old === val || ((old ?? '') === '' && (val ?? '') === '');
          if (!same) changed[k] = val;
        }
        if (Object.keys(changed).length) ops.push({ update: w, values: changed });
      }
      // Photos: removed, reordered and new.
      const keep = new Set(photos.filter(p => p.existing).map(p => p.existing._rn));
      if (!isNew) for (const img of m.images(w)) if (!keep.has(img._rn)) ops.push({ remove: img });
      photos.forEach((p, i) => {
        if (p.existing && p.existing.sortIndex !== i) ops.push({ update: p.existing, values: { sortIndex: i } });
      });
      const fresh = photos.map((p, i) => ({ p, i })).filter(x => x.p.file);
      for (const { p, i } of fresh) ops.push({ create: 'WatchImage', values: { data: p.file, sortIndex: i, watch: target._rn, source: 'user' } });
      const created = ops.length ? await m.commit(ops) : [];
      // The cover is stored by the photo's own id.
      const createdImages = created.filter(r => r && r._entity === 'WatchImage');
      let coverID = null;
      const coverPhoto = photos.find(p => keyOf(p) === coverKey);
      if (coverPhoto && coverPhoto.existing) coverID = coverPhoto.existing.id;
      else if (coverPhoto) { const idx = fresh.findIndex(x => x.p === coverPhoto); coverID = createdImages[idx] ? createdImages[idx].id : null; }
      const latest = m.watch(target._rn);
      if (latest && (latest.coverImageID || null) !== coverID) await m.commit([{ update: latest, values: { coverImageID: coverID } }]);
      photos.forEach(p => p.file && URL.revokeObjectURL(p.src));
      return target;
    }
  });
  if (result && isNew) { toast('Watch added'); ctx.go(watchHref(result)); }
  else if (result) toast('Saved');
}

async function disposeWatch(ctx, w) {
  const { m } = ctx;
  await formModal({
    title: 'Sold or Traded', subtitle: m.name(w),
    groups: [{ fields: [
      { key: 'status', label: 'What happened', type: 'select', value: 'sold', options: [['sold', 'Sold'], ['traded', 'Traded']] },
      { key: 'date', label: 'Date', type: 'date', value: new Date(), max: new Date() },
      { key: 'price', label: 'Sale price', type: 'money', value: null, placeholder: 'Optional', currencyKey: 'currency', currency: w.purchaseCurrency || settings.currency },
      { key: 'tradedFor', label: 'Traded for', placeholder: 'e.g. the watch you received' },
      { key: 'to', label: 'Sold to / traded with', placeholder: 'Optional, e.g. dealer or private buyer' },
      { key: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Optional' }
    ] }],
    note: 'The watch leaves your collection and any box, and keeps all its photos and records in Sold &amp; Traded. You can return it to the collection at any time.',
    submitLabel: 'Save',
    onRender(form) {
      const sync = () => {
        const sold = form.elements.status.value === 'sold';
        form.elements.price.closest('.field').hidden = !sold;
        form.elements.tradedFor.closest('.field').hidden = sold;
        form.querySelector('[type=submit]').textContent = sold ? 'Mark as Sold' : 'Mark as Traded';
      };
      form.elements.status.onchange = sync; sync();
    },
    async onSubmit(v) {
      const sold = v.status === 'sold';
      await m.dispose(w, {
        statusRaw: v.status, disposedDate: v.date || new Date(), salePrice: sold ? v.price : null, saleCurrency: v.currency,
        disposedTo: v.to, tradedFor: sold ? '' : v.tradedFor, disposalNotes: (v.notes || '').trim()
      });
    }
  });
}

async function recordValuation(ctx, w) {
  const { m } = ctx;
  const cur = settings.currency;
  await formModal({
    title: 'Record Valuation',
    groups: [{ fields: [
      { key: 'date', label: 'Valuation date', type: 'date', value: new Date() },
      { key: 'value', label: `Value (${cur})`, type: 'number', placeholder: '0' },
      { key: 'low', label: 'Low estimate', type: 'number', placeholder: 'Optional' },
      { key: 'high', label: 'High estimate', type: 'number', placeholder: 'Optional' },
      { key: 'kind', label: 'Type', type: 'select', value: 'user', options: [['user', 'Your estimate'], ['source', 'Source-backed']] },
      { key: 'source', label: 'Source', placeholder: 'e.g. Insurance valuation, auction result, dealer quote' },
      { key: 'makeCurrent', label: 'Use as current estimated value', type: 'checkbox', value: true }
    ] }],
    async onSubmit(v) {
      if (v.value === null) throw new Error('Enter the value.');
      const date = v.date || new Date();
      const ops = [{ create: 'ValuationRecord', values: { date, value: v.value, low: v.low, high: v.high, currency: cur, kind: v.kind, source: v.source, watch: w._rn } }];
      if (v.makeCurrent) ops.push({ update: w, values: { estimatedValue: v.value, valueLow: v.low, valueHigh: v.high, valuationDate: date, valuationSource: v.source, valuationKind: v.kind } });
      await m.commit(ops);
    }
  });
}

async function editService(ctx, w, record) {
  const { m } = ctx;
  const cur = record ? record.currency : settings.currency;
  await formModal({
    title: record ? 'Edit Service Record' : 'Add Service Record',
    groups: [{ fields: [
      { key: 'date', label: 'Service date', type: 'date', value: record ? record.date : new Date() },
      { key: 'provider', label: 'Service provider', value: record?.provider, placeholder: 'e.g. Brand service centre' },
      { key: 'work', label: 'Work completed', type: 'textarea', value: record?.work, placeholder: 'e.g. Full service, new gaskets' },
      { key: 'cost', label: `Cost (${cur})`, type: 'number', value: record?.cost, placeholder: 'Optional' },
      { key: 'nextServiceDate', label: 'Next recommended service', type: 'date', value: record?.nextServiceDate },
      { key: 'notes', label: 'Notes', type: 'textarea', value: record?.notes, placeholder: 'Optional' }
    ] }],
    async onSubmit(v) {
      const values = { date: v.date || new Date(), provider: v.provider, work: (v.work || '').trim(), cost: v.cost, nextServiceDate: v.nextServiceDate, notes: v.notes };
      if (record) await m.commit([{ update: record, values }]);
      else await m.commit([{ create: 'ServiceRecord', values: { ...values, currency: cur, watch: w._rn } }]);
    }
  });
}

async function editTolerance(ctx, w) {
  const { m } = ctx;
  const standards = { cosc: ['COSC chronometer (−4 to +6 s/day)', -4, 6], metas: ['METAS Master Chronometer (0 to +5 s/day)', 0, 5], rolex: ['Rolex Superlative (−2 to +2 s/day)', -2, 2], quartz: ['Quartz (−0.5 to +0.5 s/day)', -0.5, 0.5] };
  await formModal({
    title: 'Accuracy Tolerance',
    groups: [{ fields: [
      { key: 'standard', label: 'Standard', type: 'select', value: '', options: [['', 'Custom'], ...Object.entries(standards).map(([k, v]) => [k, v[0]])] },
      { key: 'low', label: 'Slowest (s/day)', type: 'number', value: w.accuracySpecLow, placeholder: 'e.g. -4' },
      { key: 'high', label: 'Fastest (s/day)', type: 'number', value: w.accuracySpecHigh, placeholder: 'e.g. 6' }
    ] }],
    extraButtons: w.accuracySpecLow !== null ? [{ label: 'Remove Tolerance', onClick: () => ctx.run(m.commit([{ update: w, values: { accuracySpecLow: null, accuracySpecHigh: null } }])) }] : [],
    onRender(form) {
      form.elements.standard.onchange = () => {
        const s = standards[form.elements.standard.value];
        if (s) { form.elements.low.value = s[1]; form.elements.high.value = s[2]; }
      };
    },
    async onSubmit(v) {
      if (v.low === null || v.high === null) throw new Error('Enter both limits.');
      if (v.low > v.high) throw new Error('The slowest rate must be below the fastest.');
      await m.commit([{ update: w, values: { accuracySpecLow: v.low, accuracySpecHigh: v.high } }]);
    }
  });
}

async function addReading(ctx, w) {
  const { m } = ctx;
  await formModal({
    title: 'Add Reading',
    groups: [{ fields: [
      { key: 'date', label: 'Date', type: 'date', value: new Date(), max: new Date() },
      { key: 'rate', label: 'Seconds per day', type: 'number', placeholder: 'e.g. +2.5 or -1', hint: 'Gained (+) or lost (−) per day.' },
      { key: 'method', label: 'Measured with', type: 'select', value: 'comparison', options: [['timegrapher', 'Timegrapher'], ['app', 'Phone app'], ['comparison', 'Compared with atomic time']] },
      { key: 'notes', label: 'Notes', placeholder: 'Optional' }
    ] }],
    async onSubmit(v) {
      if (v.rate === null) throw new Error('Enter the rate in seconds per day.');
      await m.commit([{ create: 'AccuracyReading', values: { date: v.date || new Date(), secondsPerDay: v.rate, method: v.method, notes: (v.notes || '').trim(), watch: w._rn } }]);
    }
  });
}

async function logDay(ctx, w) {
  const { m } = ctx;
  await formModal({
    title: 'Log a Day', subtitle: m.name(w),
    groups: [{ fields: [{ key: 'day', label: 'Day worn', type: 'date', value: new Date(), max: new Date() }] }],
    submitLabel: 'Log Day',
    onRender(form) {
      const sync = () => {
        const day = form.elements.day.value ? new Date(form.elements.day.value + 'T00:00') : null;
        form.querySelector('[type=submit]').textContent = day && m.wornOn(w, day) ? 'Remove Day' : 'Log Day';
      };
      form.elements.day.oninput = sync; sync();
    },
    async onSubmit(v) {
      if (!v.day) throw new Error('Choose a day.');
      await m.toggleWear(w, v.day);
    }
  });
}
