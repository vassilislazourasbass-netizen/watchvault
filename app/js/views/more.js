// Wishlist, Sold & Traded, Wear Diary, Insights and Settings.

import {
  esc, icon, money, signed, percent, dateShort, dateFull, relative, startOfDay, sameDay, firstWeekday,
  settings, saveSettings, formModal, confirmModal, popover, closePopover, stage, thumb, CURRENCIES, THEMES
} from '../ui.js';

const watchHref = w => '#/watch/' + encodeURIComponent(w._rn);

// MARK: Wishlist

export function wishlistView(ctx) {
  const { m } = ctx;
  const items = m.wishlist;
  const wanted = items.filter(i => !i.acquired), acquired = items.filter(i => i.acquired);
  const name = i => [i.brand, i.model].filter(Boolean).join(' ') || 'Untitled';
  const card = i => {
    let check = null;
    try { check = i.priceCheckJSON ? JSON.parse(i.priceCheckJSON) : null; } catch (e) { check = null; }
    const atTarget = check && i.targetPrice !== null && check.lowest !== undefined && check.lowest !== null && check.currency === i.currency && check.lowest <= i.targetPrice;
    const checkDate = check && check.date ? new Date(typeof check.date === 'number' ? (check.date + 978307200) * 1000 : check.date) : null;
    const checkLine = check ? (check.lowest != null
      ? `Listed from ${money(check.lowest, check.currency)}${check.typical != null ? ` · typically ${money(check.typical, check.currency)}` : ''}${checkDate && !isNaN(checkDate) ? ' · ' + dateShort(checkDate) : ''}`
      : `No listings found${checkDate && !isNaN(checkDate) ? ' · ' + dateShort(checkDate) : ''}`) : '';
    return `<button class="card" data-act="edit" data-id="${esc(i._rn)}" title="Edit">
      <div style="position:relative;opacity:${i.acquired ? 0.75 : 1}">${stage(i.imageData, { label: name(i) })}
        ${atTarget && !i.acquired ? '<span class="badge left">AT OR BELOW TARGET</span>' : ''}${i.acquired ? '<span class="badge right">ACQUIRED</span>' : ''}</div>
      <div class="info" style="height:104px"><span class="eyebrow">${esc(i.brand || 'Unknown brand')}</span><div class="name" style="-webkit-line-clamp:1">${esc(name(i))}</div>
        <div class="refline"><span class="ref">${esc(i.reference) || '&nbsp;'}</span>${i.targetPrice !== null ? `<span class="figures">Target ${money(i.targetPrice, i.currency)}</span>` : ''}</div>
        <div class="spec ${atTarget ? 'up' : ''}" style="-webkit-line-clamp:1" ${check && check.basis ? `title="${esc(check.basis)}"` : ''}>${esc(checkLine) || '&nbsp;'}</div></div></button>`;
  };
  if (!items.length) {
    return {
      html: `<div class="page"><div class="empty">${icon('star', 30)}<h2>Your wishlist is empty</h2><p>Keep track of watches you’d like to own, with a target price and notes. Wishlist entries are kept separate from your collection.</p><button class="btn primary" data-act="add">Add to Wishlist</button></div></div>`,
      actions: { add: () => editWish(ctx, null) }
    };
  }
  return {
    html: `<div class="page stack gap-xxl">
      <div class="page-head"><div class="stack gap-xs"><h1 class="display">Wishlist</h1><p class="muted">${wanted.length} wanted · ${acquired.length} acquired</p></div>
        <div class="toolbar"><button class="btn primary" data-act="add">${icon('plus', 14)} Add to Wishlist</button></div></div>
      ${wanted.length ? `<div class="gallery">${wanted.map(card).join('')}</div>` : '<p class="muted">Nothing wanted right now.</p>'}
      ${acquired.length ? `<section class="stack gap-l" style="padding-top:24px;border-top:0.5px solid var(--hairline)"><h2 class="title">Acquired</h2><div class="gallery">${acquired.map(card).join('')}</div></section>` : ''}
    </div>`,
    actions: { add: () => editWish(ctx, null), edit: el => editWish(ctx, m.store.get('WishlistItem', el.dataset.id)) }
  };
}

async function editWish(ctx, item) {
  const { m } = ctx;
  let file = null, removeImage = false;
  await formModal({
    title: item ? 'Edit Wishlist Entry' : 'Add to Wishlist',
    groups: [
      { fields: [{ key: 'image', type: 'custom', html: '<div data-image></div>' }] },
      { fields: [
        { key: 'brand', label: 'Brand', value: item?.brand, placeholder: 'e.g. Grand Seiko' },
        { key: 'model', label: 'Model', value: item?.model, placeholder: 'e.g. Snowflake' },
        { key: 'reference', label: 'Reference', value: item?.reference, placeholder: 'Optional' },
        { key: 'targetPrice', label: 'Target price', type: 'money', value: item?.targetPrice, placeholder: 'Optional', currencyKey: 'currency', currency: item?.currency || settings.currency },
        { key: 'notes', label: 'Notes', type: 'textarea', value: item?.notes },
        { key: 'acquired', label: 'Acquired', type: 'checkbox', value: item?.acquired }
      ] }
    ],
    extraButtons: item ? [{ label: 'Remove…', className: 'danger', onClick: async () => {
      if (!await confirmModal({ title: `Remove ${[item.brand, item.model].filter(Boolean).join(' ') || 'this entry'} from your wishlist?`, message: 'This can’t be undone.', confirmLabel: 'Remove' })) return false;
      await ctx.run(m.commit([{ remove: item }]));
    } }] : [],
    onRender(form) {
      const holder = form.querySelector('[data-image]');
      const draw = () => {
        const src = file ? URL.createObjectURL(file) : (!removeImage && item ? item.imageData : null);
        holder.innerHTML = `<div class="row gap-m"><div style="width:120px">${stage(src)}</div><div class="stack gap-xs"><label class="btn small">${icon('photo', 14)} ${src ? 'Replace Photo' : 'Add Photo'}<input type="file" accept="image/*" class="sr-only" data-file></label>${src ? '<button type="button" class="btn small" data-remove>Remove Photo</button>' : ''}</div></div>`;
        holder.querySelector('[data-file]').onchange = e => { file = e.target.files[0] || null; removeImage = false; draw(); };
        const rm = holder.querySelector('[data-remove]');
        if (rm) rm.onclick = () => { file = null; removeImage = true; draw(); };
      };
      draw();
    },
    async onSubmit(v) {
      const values = { brand: v.brand, model: v.model, reference: v.reference, targetPrice: v.targetPrice, currency: v.currency, notes: v.notes };
      if (file) values.imageData = file;
      else if (removeImage) values.imageData = null;
      if (!item || v.acquired !== item.acquired) { values.acquired = v.acquired; values.acquiredDate = v.acquired ? new Date() : null; }
      if (item) await m.commit([{ update: item, values }]);
      else await m.commit([{ create: 'WishlistItem', values }]);
    }
  });
}

// MARK: Sold & Traded

export function archiveView(ctx) {
  const { m } = ctx;
  const cur = settings.currency;
  const archived = m.archived.sort((a, b) => (b.disposedDate || 0) - (a.disposedDate || 0));
  const sold = archived.filter(w => w.statusRaw === 'sold');
  const proceeds = sold.filter(w => w.salePrice !== null && w.saleCurrency === cur);
  const gains = sold.filter(w => m.realisedGain(w) !== null && w.saleCurrency === cur);
  const stat = (t, v) => `<div class="stack gap-xxs"><span class="caption muted">${t}</span><span class="headline num">${v}</span></div>`;
  return {
    html: `<div class="page stack gap-xxl">
      <div class="stack gap-xs"><h1 class="display">Sold &amp; Traded</h1><p class="muted">Watches that have left the collection, with their full history.</p></div>
      ${!archived.length ? '<p class="muted">Nothing here yet. To record a sale or trade, open a watch and choose Sold or Traded.</p>' : `
        <div class="row gap-xxl wrap" style="padding:24px 0;border-top:0.5px solid var(--hairline);border-bottom:0.5px solid var(--hairline)">
          ${stat('Sold', sold.length)}${stat('Traded', archived.length - sold.length)}
          ${stat('Sale proceeds', proceeds.length ? money(proceeds.reduce((s, w) => s + w.salePrice, 0)) : '—')}
          ${stat('Realised gain / loss', gains.length ? signed(gains.reduce((s, w) => s + m.realisedGain(w), 0)) : '—')}
        </div>
        <div>${archived.map(w => {
          const g = m.realisedGain(w);
          const line = [w.statusRaw === 'sold' ? 'Sold' : 'Traded', dateShort(w.disposedDate), w.statusRaw === 'traded' && w.tradedFor ? 'for ' + w.tradedFor : ''].filter(Boolean).join(' · ');
          return `<a class="row gap-m" href="${watchHref(w)}" style="text-decoration:none;padding:16px 0;border-bottom:0.5px solid var(--hairline)">
            ${thumb(m.coverSrc(w), 52)}<div class="stack" style="gap:2px;min-width:0"><span class="eyebrow">${esc(w.brand)}</span><span class="title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.name(w))}</span><span class="caption muted">${esc(line)}</span></div>
            <span class="spacer"></span><div class="stack" style="align-items:flex-end;gap:2px">${w.salePrice !== null ? `<span class="figures">${money(w.salePrice, w.saleCurrency)}</span>` : ''}${g !== null ? `<span class="caption muted num">${signed(g, w.saleCurrency)}</span>` : ''}</div>${icon('chevronRight', 12, 'class="faint"')}</a>`;
        }).join('')}</div>`}
    </div>`
  };
}

// MARK: Wear Diary

export function wearView(ctx) {
  const { m, ui } = ctx;
  const watches = m.watches.slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const owned = new Set(watches.map(w => w._rn));
  const logs = m.wearLogs.filter(l => owned.has(l.watch));
  const today = new Date();
  const on = day => logs.filter(l => sameDay(l.date, day)).map(l => m.watch(l.watch)).filter(Boolean);
  if (!ui.month) ui.month = new Date(today.getFullYear(), today.getMonth(), 1);
  const month = ui.month;
  const since90 = new Date(Date.now() - 90 * 86400000);
  const mostWorn = watches.map(w => [w, m.wearCount(w, since90)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const cutoff = new Date(Date.now() - 30 * 86400000);
  const waiting = watches.filter(w => (m.lastWorn(w) || 0) < cutoff).sort((a, b) => (m.lastWorn(a) || 0) - (m.lastWorn(b) || 0));
  const wornToday = on(today);

  const first = firstWeekday();
  const leading = (month.getDay() - first + 7) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const dow = [...Array(7)].map((_, i) => new Date(2024, 0, 7 + ((first + i) % 7)).toLocaleDateString(undefined, { weekday: 'short' }));
  let cells = dow.map(d => `<span class="dow">${esc(d)}</span>`).join('') + '<span></span>'.repeat(leading);
  for (let d = 1; d <= days; d++) {
    const date = new Date(month.getFullYear(), month.getMonth(), d);
    const worn = on(date);
    const isToday = sameDay(date, today), future = date > today;
    cells += `<button class="day${isToday ? ' today' : ''}" data-act="day" data-day="${date.getTime()}" ${future ? 'disabled' : ''} aria-label="${esc(dateFull(date))}${worn.length ? ': ' + esc(worn.map(w => m.name(w)).join(', ')) : ''}">
      <span class="n">${d}</span><span class="row" style="gap:3px">${worn.slice(0, 2).map(w => thumb(m.coverSrc(w), 30, m.name(w))).join('')}${worn.length > 2 ? `<span class="caption muted">+${worn.length - 2}</span>` : ''}</span></button>`;
  }
  const max = mostWorn.length ? mostWorn[0][1] : 1;

  return {
    html: `<div class="page stack gap-xxl">
      <div class="stack gap-xs"><h1 class="display">Wear Diary</h1><p class="muted">Which watch you wore, day by day.</p></div>
      ${!watches.length ? '<p class="muted">Add a watch to start your wear diary.</p>' : `
      <div class="today"><div class="stack" style="gap:2px;min-width:0;flex:1"><span class="caption muted">Today</span><span class="title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${wornToday.length ? esc(wornToday.map(w => m.name(w)).join(', ')) : 'Nothing logged yet'}</span></div>
        ${wornToday.map(w => thumb(m.coverSrc(w), 44, m.name(w))).join('')}
        <button class="btn" data-act="day" data-day="${startOfDay(today).getTime()}">Log Today’s Watch</button></div>
      <section class="stack gap-m">
        <div class="row gap-s"><h2 class="title">${month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><span class="spacer"></span>
          <button class="icon-btn" data-act="month" data-step="-1" aria-label="Previous month">${icon('chevronLeft', 14)}</button>
          <button class="btn small" data-act="month" data-step="0">This Month</button>
          <button class="icon-btn" data-act="month" data-step="1" aria-label="Next month">${icon('chevronRight', 14)}</button></div>
        <div class="cal">${cells}</div>
      </section>
      <div class="split even">
        <div class="stack gap-s"><span class="caption muted">Most worn · last 90 days</span>
          ${mostWorn.length ? mostWorn.map(([w, n]) => `<a class="row gap-s" href="${watchHref(w)}" style="text-decoration:none">${thumb(m.coverSrc(w), 34)}<span class="stack gap-xxs" style="flex:1;min-width:0"><span class="body" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.name(w))}</span><span class="bar-fill" style="width:${Math.max(4, 100 * n / max)}%"></span></span><span class="figures muted">${n}</span></a>`).join('') : '<p class="faint">Nothing logged in the last 90 days.</p>'}</div>
        <div class="stack gap-s"><span class="caption muted">Waiting for wrist time · 30+ days</span>
          ${waiting.length ? waiting.slice(0, 6).map(w => `<a class="row gap-s" href="${watchHref(w)}" style="text-decoration:none">${thumb(m.coverSrc(w), 34)}<span class="body" style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.name(w))}</span><span class="caption muted">${m.lastWorn(w) ? relative(m.lastWorn(w)) : 'Never worn'}</span></a>`).join('') : '<p class="faint">Every watch has been worn in the last month.</p>'}</div>
      </div>`}
    </div>`,
    actions: {
      month: el => {
        const step = Number(el.dataset.step);
        ui.month = step === 0 ? new Date(today.getFullYear(), today.getMonth(), 1) : new Date(month.getFullYear(), month.getMonth() + step, 1);
        ctx.render();
      },
      day: el => {
        const day = new Date(Number(el.dataset.day));
        const panel = popover(el, `<div class="pick-list"><div class="group">${esc(dateFull(day))}</div>
          ${watches.map(w => `<label class="drag-item" style="cursor:pointer"><input type="checkbox" data-w="${esc(w._rn)}" ${m.wornOn(w, day) ? 'checked' : ''}>${thumb(m.coverSrc(w), 22)}<span class="body" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.name(w))}</span></label>`).join('')}</div>`);
        panel.onchange = e => {
          const box = e.target.closest('[data-w]');
          if (box) ctx.run(m.toggleWear(m.watch(box.dataset.w), day), null, { keepPopover: true });
        };
      }
    }
  };
}

// MARK: Insights

export function insightsView(ctx) {
  const { m } = ctx;
  const cur = settings.currency;
  const watches = m.watches;
  const value = w => w.estimatedValue ?? (w.purchaseCurrency === cur ? w.purchasePrice : null);
  const paid = w => (w.purchaseCurrency === cur ? w.purchasePrice : null);
  const groups = new Map();
  for (const w of watches.filter(w => value(w) !== null)) {
    const b = w.brand || 'Unknown';
    groups.set(b, (groups.get(b) || 0) + value(w));
  }
  const byBrand = [...groups.entries()].sort((a, b) => b[1] - a[1]);
  const perf = watches.filter(w => paid(w) > 0 && w.estimatedValue !== null).map(w => ({ w, paid: paid(w), value: w.estimatedValue, change: w.estimatedValue - paid(w), pct: (w.estimatedValue - paid(w)) / paid(w) })).sort((a, b) => b.pct - a.pct);
  const wear = watches.filter(w => paid(w) > 0).map(w => ({ w, paid: paid(w), wears: m.wear(w).length }));
  const worn = wear.filter(x => x.wears > 0).sort((a, b) => a.paid / a.wears - b.paid / b.wears);
  const unworn = wear.filter(x => x.wears === 0);
  const total = watches.reduce((s, w) => s + (value(w) || 0), 0);
  const paidTotal = perf.reduce((s, p) => s + p.paid, 0), valueTotal = perf.reduce((s, p) => s + p.value, 0);
  const other = watches.filter(w => w.purchasePrice !== null && w.purchaseCurrency !== cur).length;
  const figure = (l, v, note) => `<div class="figure stack" style="gap:4px"><span class="label">${l}</span><span class="v">${v}</span>${note ? `<span class="caption muted">${note}</span>` : ''}</div>`;
  const section = (title, inner) => `<section class="section"><h2>${title}</h2><div class="stack gap-s" style="min-width:0">${inner}</div></section>`;
  const row = (w, detail, trailing) => `<a class="row gap-m" href="${watchHref(w)}" style="text-decoration:none;padding:8px 0;border-bottom:0.5px solid var(--hairline)">${thumb(m.coverSrc(w), 32)}<span class="stack" style="gap:2px;min-width:0"><span class="lead" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.name(w))}</span><span class="caption muted">${detail}</span></span><span class="spacer"></span>${trailing}</a>`;
  const max = byBrand.length ? byBrand[0][1] : 1;
  return {
    html: `<div class="page stack gap-xxl" style="max-width:1100px">
      <div class="stack gap-xs"><h1 class="display">Insights</h1><p class="muted">${watches.length} watch${watches.length === 1 ? '' : 'es'} in the collection</p></div>
      <div class="stack gap-s"><div class="row top gap-xxl wrap">
        ${figure('Collection value', money(total))}
        ${figure('Paid for valued watches', perf.length ? money(paidTotal) : '—')}
        ${figure('Gain / loss', perf.length ? signed(valueTotal - paidTotal) : '—', perf.length ? percent(paidTotal ? (valueTotal - paidTotal) / paidTotal : 0) : 'Needs a purchase price and a value')}
      </div>${other ? `<p class="caption faint">${other} watch${other === 1 ? ' was' : 'es were'} bought in another currency and ${other === 1 ? 'isn’t' : 'aren’t'} included in what was paid.</p>` : ''}</div>
      ${section('Value by Brand', byBrand.length ? `<div class="brand-bars">${byBrand.map(([b, v]) => `<span class="body">${esc(b)}</span><span class="bar-cell"><span class="bar" style="width:${Math.max(1, 80 * v / max)}%"></span><span class="caption muted num">${money(v)}</span></span>`).join('')}</div><p class="caption faint">Estimated value, or the price paid where a watch has no estimate.</p>` : '<p class="muted">Add values or purchase prices to see how the collection divides by brand.</p>')}
      ${section('Best &amp; Worst Performers', perf.length ? `<div>${perf.map(p => row(p.w, `Paid ${money(p.paid)} · now ${money(p.value)}`, `<span class="stack" style="align-items:flex-end;gap:2px"><span class="figures ${p.change >= 0 ? 'up' : 'down'}">${signed(p.change)}</span><span class="caption muted">${percent(p.pct)}</span></span>`)).join('')}</div>` : '<p class="muted">Watches need both a purchase price and an estimated value to compare.</p>')}
      ${section('Cost per Wear', wear.length ? `<div>${worn.map(x => row(x.w, `Worn ${x.wears} time${x.wears === 1 ? '' : 's'} · paid ${money(x.paid)}`, `<span class="figures">${money(x.paid / x.wears)} a wear</span>`)).join('')}</div>${unworn.length ? `<p class="caption muted">Not worn yet: ${esc(unworn.map(x => m.name(x.w)).join(', '))}</p>` : ''}` : '<p class="muted">Add purchase prices and log wears in the Wear Diary to see what each watch costs per wear.</p>')}
    </div>`
  };
}

// MARK: Settings

export function settingsView(ctx) {
  const swatch = (key, t) => {
    const colors = t[settings.appearance === 'light' ? 'light' : 'dark'];
    return `<button class="swatch" data-act="theme" data-theme="${key}" aria-pressed="${settings.theme === key}"><span class="chips">${colors.map(c => `<span style="background:${c}"></span>`).join('')}</span>${esc(t.label)}</button>`;
  };
  return {
    html: `<div class="page stack gap-xxl" style="max-width:820px">
      <div class="stack gap-xs"><h1 class="display">Settings</h1><p class="muted">These apply to this browser. Your collection itself is in iCloud.</p></div>
      <section class="section"><h2>Appearance</h2><div class="stack gap-m">
        <div class="segmented" role="group" aria-label="Appearance"><button data-act="appearance" data-v="dark" aria-pressed="${settings.appearance !== 'light'}">Dark</button><button data-act="appearance" data-v="light" aria-pressed="${settings.appearance === 'light'}">Light</button></div>
        <div class="swatches">${Object.entries(THEMES).map(([k, t]) => swatch(k, t)).join('')}</div></div></section>
      <section class="section"><h2>Currency</h2><div class="stack gap-s"><select class="plain" data-currency style="width:120px" aria-label="Currency">${CURRENCIES.map(c => `<option ${c === settings.currency ? 'selected' : ''}>${c}</option>`).join('')}</select>
        <p class="caption muted">Totals and estimated values are shown in this currency.</p></div></section>
      <section class="section"><h2>Privacy</h2><div class="stack gap-s">
        <label class="check"><input type="checkbox" data-pref="hideValues" ${settings.hideValues ? 'checked' : ''}> Hide collection values</label>
        <label class="check"><input type="checkbox" data-pref="privateDisplay" ${settings.privateDisplay ? 'checked' : ''}> Private display</label>
        <p class="caption muted">Private display hides serial numbers, private notes, purchase records and documents on screen.</p></div></section>
      <section class="section"><h2>iCloud</h2><div class="stack gap-s"><p class="body">Signed in${ctx.store.user && ctx.store.user.nameComponents ? ' as ' + esc([ctx.store.user.nameComponents.givenName, ctx.store.user.nameComponents.familyName].filter(Boolean).join(' ')) : ''}. Changes you make here appear in WatchVault on your Mac.</p>
        <p class="caption muted">To sign out, use the button at the bottom of the sidebar.</p></div></section>
    </div>`,
    mount(root) {
      root.querySelector('[data-currency]').onchange = e => { saveSettings({ currency: e.target.value }); ctx.render(); };
      root.querySelectorAll('[data-pref]').forEach(el => el.onchange = () => { saveSettings({ [el.dataset.pref]: el.checked }); ctx.render(); });
    },
    actions: {
      appearance: el => { saveSettings({ appearance: el.dataset.v }); ctx.render(); },
      theme: el => { saveSettings({ theme: el.dataset.theme }); ctx.render(); }
    }
  };
}
