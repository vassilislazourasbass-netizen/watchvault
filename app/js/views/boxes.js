// Watch boxes: the box drawing (as in the app's BoxCanvas), the Cabinet and a single box.

import { esc, icon, popover, closePopover, formModal, confirmModal, thumb } from '../ui.js';
import { exterior, lining, table, boxStyle, liningColor, BOX_STYLES, TABLE_STYLES } from '../textures.js';
import { PRESET_CAPACITIES, gridFor } from '../model.js';

// MARK: Geometry (BoxGeometry)

function geometry(rows, columns, w) {
  const h = w * 1.62, gapX = w * 0.2, gapY = w * 0.34, rim = w * 0.36, cut = w * 0.34, overhang = w * 0.06;
  const baseWidth = columns * w + (columns - 1) * gapX + rim * 2;
  const baseHeight = rows * h + (rows - 1) * gapY + rim * 2;
  const lidHeight = w * 0.95 + baseWidth * 0.07;
  return { rows, columns, w, h, gapX, gapY, rim, cut, overhang, baseWidth, baseHeight, lidHeight, width: baseWidth + overhang * 2, height: lidHeight + baseHeight };
}
export function fitGeometry(rows, columns, availW, availH, maxW = 190) {
  const unit = geometry(rows, columns, 1);
  const w = Math.min(availW / unit.width, availH / unit.height, maxW);
  return geometry(rows, columns, Math.max(24, w));
}
export function cabinetGeometry(rows, columns) { return geometry(rows, columns, columns > 4 ? 52 : 64); }

const px = n => `${Math.round(n * 100) / 100}px`;
const poly = pts => `polygon(${pts.map(([x, y]) => `${px(x)} ${px(y)}`).join(',')})`;
function lidPoly(w, h, cut, overhang) {
  return poly([[overhang, h], [0, cut], [cut, 0], [w - cut, 0], [w, cut], [w - overhang, h]]);
}
function chamferPoly(w, h, cut, top = true) {
  const c = Math.max(0, Math.min(cut, w / 2, h / 2)), t = top ? c : 0;
  return poly([[t, 0], [w - t, 0], [w, t], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, t]]);
}

// MARK: Drawing

/**
 * The box as HTML. `opts.editing` adds the arranging controls; `opts.interactive` makes watches open on click.
 */
export function boxHTML(m, box, g, opts = {}) {
  const style = BOX_STYLES[box.styleRaw] ? box.styleRaw : 'blackLeather';
  const meta = boxStyle(style);
  const lin = lining(style);
  const { w, rim, cut } = g;
  const slots = new Map(m.slots(box).map(s => [s.position, s]));
  const pad = rim * 0.55;
  const lidPadW = g.width - 2 * (pad + g.overhang * 0.4);
  const lidPadH = g.lidHeight - pad - rim * 0.12;
  const trayW = g.baseWidth - rim * 1.4, trayH = g.baseHeight - rim * 1.4, trayCut = cut * 0.62;
  const leather = style === 'blackLeather' || style === 'brownLeather';
  const stitchColor = style === 'brownLeather' ? 'rgb(115,77,51)' : 'rgb(61,61,61)';
  const si = rim * 0.2;

  let compartments = '';
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.columns; c++) {
      const position = r * g.columns + c;
      const slot = slots.get(position);
      if (position >= box.capacity || !slot) continue;
      compartments += slotHTML(m, slot, {
        x: rim + c * (w + g.gapX), y: rim + r * (g.h + g.gapY), w, h: g.h, style, lin, light: meta.light, editing: opts.editing, interactive: opts.interactive
      });
    }
  }

  return `
  <div class="box" style="width:${px(g.width)};height:${px(g.height)};--w:${px(w)}" data-box="${esc(box._rn)}">
    <div class="lid" style="top:0;width:${px(g.width)};height:${px(g.lidHeight)};clip-path:${lidPoly(g.width, g.lidHeight, cut * 1.1, g.overhang)};background-image:url(${exterior(style, g.width, g.lidHeight)})">
      <div class="lid-pad" style="left:${px(pad + g.overhang * 0.4)};top:${px(pad)};width:${px(lidPadW)};height:${px(lidPadH)};clip-path:${lidPoly(lidPadW, lidPadH, cut * 0.8, g.overhang * 0.6)};background-image:radial-gradient(ellipse ${px(g.baseWidth * 0.5)} ${px(g.lidHeight * 0.35)} at 50% 40%, rgba(255,255,255,${meta.light ? 0.18 : 0.06}), transparent),linear-gradient(rgba(255,255,255,.07), transparent 50%, rgba(0,0,0,.55)),url(${lin})"></div>
      <div class="hinge" style="height:${px(rim * 0.5)}"></div>
      <div class="clasp" style="width:${px(w * 0.07)};height:${px(rim * 0.42)};bottom:${px(rim * 0.28)};border-radius:${px(w * 0.02)}"></div>
    </div>
    <div class="base" style="top:${px(g.lidHeight)};left:${px(g.overhang)};width:${px(g.baseWidth)};height:${px(g.baseHeight)}">
      <div style="position:absolute;inset:0;clip-path:${chamferPoly(g.baseWidth, g.baseHeight, cut, false)};background-image:url(${exterior(style, g.baseWidth, g.baseHeight)});background-size:100% 100%;box-shadow:inset 0 1px 1px rgba(255,255,255,.2)"></div>
      ${leather ? `<svg class="stitch" viewBox="0 0 ${g.baseWidth} ${g.baseHeight}" width="${px(g.baseWidth)}" height="${px(g.baseHeight)}" aria-hidden="true"><path d="M${si} ${si}H${g.baseWidth - si}V${g.baseHeight - si - cut * 0.9}L${g.baseWidth - si - cut * 0.9} ${g.baseHeight - si}H${si + cut * 0.9}L${si} ${g.baseHeight - si - cut * 0.9}Z" fill="none" stroke="${stitchColor}" stroke-width="${Math.max(0.6, w * 0.008)}" stroke-dasharray="${w * 0.03} ${w * 0.025}" stroke-linecap="round"/></svg>` : ''}
      <div class="tray" style="left:${px(rim * 0.7)};top:${px(rim * 0.7)};width:${px(trayW)};height:${px(trayH)};clip-path:${chamferPoly(trayW, trayH, trayCut)};background-color:${liningColor(style)};background-image:linear-gradient(rgba(0,0,0,${meta.light ? 0.08 : 0.25}),rgba(0,0,0,${meta.light ? 0.08 : 0.25})),url(${lin})">
        <div class="tray-shade" style="box-shadow:inset 0 ${px(w * 0.05)} ${px(w * 0.06)} rgba(0,0,0,.85), inset 0 ${px(-w * 0.02)} ${px(w * 0.03)} rgba(255,255,255,.1)"></div>
      </div>
      ${compartments}
      <div class="lock" style="--key:${px(rim * 0.16)};width:${px(w * 0.75)};height:${px(rim * 0.3)};bottom:${px(rim * 0.2)};border-radius:${px(w * 0.02)}"></div>
    </div>
  </div>`;
}

const FULL_WIDTH_DIAMETER = 46, TYPICAL_DIAMETER = 40;

function slotHTML(m, slot, o) {
  const watch = slot.watch ? m.watch(slot.watch) : null;
  const cover = watch ? m.cover(watch) : null;
  const radius = o.w * 0.06;
  const vars = `--w:${px(o.w)};--bw:${px(Math.max(1, o.w * 0.025))};--cbw:${px(Math.max(0.5, o.w * 0.012))};--hi:rgba(255,255,255,${o.light ? 0.3 : 0.1})`;
  let watchLayer = '';
  if (watch) {
    const t = `transform:translate(${px(watch.boxOffsetX * o.w)},${px(watch.boxOffsetY * o.w)}) rotate(${watch.boxRotation}deg) scale(${watch.boxScale || 1})`;
    if (cover && cover.data && cover.isCutout) {
      // True to size: the case is scaled by its diameter, so watches compare correctly with their neighbours.
      const diameter = Math.min(Math.max(watch.caseDiameter || TYPICAL_DIAMETER, 20), 55);
      const imageWidth = (o.w * diameter / FULL_WIDTH_DIAMETER) / 0.93;
      watchLayer = `<div class="watch"><div class="cut" style="width:${px(imageWidth)};max-height:${px(o.h * 0.97)};${t}"><img src="${esc(cover.data)}" alt="" draggable="false"><img class="ends" src="${esc(cover.data)}" alt="" draggable="false"></div></div>`;
    } else if (cover && cover.data) {
      // Without a cut-out, the photo sits framed on the cushion, as in the app.
      watchLayer = `<div class="watch"><img class="photo" src="${esc(cover.data)}" alt="" draggable="false" style="border-radius:${px(o.w * 0.2)};${t}"></div>`;
    } else {
      watchLayer = `<div class="watch" style="color:${o.light ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.6)'}">${icon('watch', Math.round(o.w * 0.4))}</div>`;
    }
  }
  const label = watch ? `${m.name(watch)}${watch.reference ? ' · ' + watch.reference : ''}` : `Slot ${slot.position + 1}`;
  const hit = o.editing
    ? `<button class="slot-hit" data-act="slot" data-slot="${esc(slot._rn)}" aria-label="${esc(watch ? 'Move ' + label : 'Add a watch to slot ' + (slot.position + 1))}" title="${esc(label)}" ${watch ? `draggable="true" data-drag="${esc(watch._rn)}"` : ''}></button>`
    : (o.interactive ? `<button class="slot-hit" data-act="${watch ? 'open-watch' : 'slot'}" data-slot="${esc(slot._rn)}" ${watch ? `data-watch="${esc(watch._rn)}"` : ''} aria-label="${esc(watch ? 'Open ' + label : 'Add a watch to slot ' + (slot.position + 1))}" title="${esc(label)}"></button>` : '');
  return `
    <div class="slot${o.editing && !watch ? ' empty-edit' : ''}" data-drop="${esc(slot._rn)}" style="left:${px(o.x)};top:${px(o.y)};width:${px(o.w)};height:${px(o.h)};${vars}">
      <div class="well" style="border-radius:${px(radius)};background-image:url(${o.lin})"></div>
      <div class="cushion" style="border-radius:${px(o.w * 0.2)};background-image:linear-gradient(transparent, rgba(0,0,0,.12)),url(${o.lin});box-shadow:0 ${px(o.w * 0.02)} ${px(o.w * 0.03)} rgba(0,0,0,.6)"></div>
      ${o.editing && !watch ? `<span class="num" style="color:${o.light ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.45)'}">${slot.position + 1}</span>` : ''}
      ${watchLayer}
      ${hit}
      ${o.editing && watch ? `<button class="x" data-act="take-out" data-slot="${esc(slot._rn)}" aria-label="Take ${esc(m.name(watch))} out of the box" title="Take out of box">${icon('x', 12)}</button>` : ''}
    </div>`;
}

// MARK: Cabinet

export function cabinetView(ctx) {
  const { m } = ctx;
  const boxes = m.boxes;
  if (!boxes.length) {
    return {
      html: `<div class="page"><div class="empty">${icon('cabinet', 30)}<h2>Your cabinet is empty</h2><p>Create a watch box and it will appear here alongside all your others.</p><button class="btn primary" data-act="new-box">New Box</button></div></div>`,
      actions: { 'new-box': () => editBox(ctx, null) }
    };
  }
  const occupied = boxes.reduce((n, b) => n + m.occupied(b), 0);
  const free = boxes.reduce((n, b) => n + Math.max(0, b.capacity - m.occupied(b)), 0);
  return {
    html: `<div class="page stack gap-xxl">
      <div class="stack gap-xs"><h1 class="display">Cabinet</h1><p class="muted">${boxes.length} box${boxes.length === 1 ? '' : 'es'} · ${occupied} watches displayed · ${free} free slots</p></div>
      <div class="stack gap-xxl" data-shelves></div>
    </div>`,
    mount(root) {
      const holder = root.querySelector('[data-shelves]');
      const limit = Math.max(holder.clientWidth - 48, 200);
      const rows = [];
      let current = [], used = 0;
      for (const box of boxes) {
        const grid = m.grid(box);
        let g = cabinetGeometry(grid.rows, grid.columns);
        if (g.width > limit) g = geometry(grid.rows, grid.columns, g.w * limit / g.width);
        const needed = current.length ? used + 48 + g.width : g.width;
        if (needed > limit && current.length) { rows.push(current); current = [[box, g]]; used = g.width; }
        else { current.push([box, g]); used = needed; }
      }
      if (current.length) rows.push(current);
      holder.innerHTML = rows.map(row => `<div class="shelf"><div class="boxes">${row.map(([box, g]) => `
        <a class="shelf-box" href="#/box/${encodeURIComponent(box._rn)}" title="Open ${esc(box.name)}">
          <span style="pointer-events:none">${boxHTML(m, box, g)}</span>
          <span class="stack" style="align-items:center;gap:2px"><span class="lead">${esc(box.name)}</span><span class="caption muted">${m.occupied(box)} of ${box.capacity} · ${esc(boxStyle(box.styleRaw).label)}</span></span>
        </a>`).join('')}</div><div class="plank"></div></div>`).join('');
    },
    onResize: true
  };
}

// MARK: A single box

export function boxView(ctx, rn) {
  const { m } = ctx;
  const box = m.box(rn);
  if (!box) return { html: `<div class="page"><div class="empty">${icon('box', 30)}<h2>Box not found</h2><p>It may have been deleted on another device.</p><a class="btn" href="#/cabinet">Open Cabinet</a></div></div>` };
  const editing = ctx.ui.editingBox === rn;
  const occupied = m.occupied(box);
  const unassigned = m.watches.filter(w => !m.slot(w));
  const full = occupied >= box.capacity;

  return {
    html: `<div class="box-screen${editing ? ' editing' : ''}">
      <div class="stack" style="min-width:0">
        <div class="page wide stack gap-l" style="padding-bottom:0">
          <div class="page-head">
            <div class="stack gap-xs"><h1 class="display">${esc(box.name)}</h1>
              <p class="muted">${occupied} of ${box.capacity} · ${esc(boxStyle(box.styleRaw).label)}${full ? ' · Full' : ''}</p></div>
            <div class="toolbar">
              ${editing ? `<label class="row gap-xs caption muted">Table <select class="plain" data-table>${Object.entries(TABLE_STYLES).map(([k, v]) => `<option value="${k}" ${k === (box.tableStyleRaw || 'noBackground') ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
              <button class="btn" data-act="add-watches" ${full ? 'disabled title="This box is full"' : ''}>${icon('plus', 14)} Add Watches</button>
              <button class="btn" data-act="edit-box">Edit Box…</button>
              <button class="btn" data-act="delete-box">Delete…</button>
              <button class="btn ${editing ? 'primary' : ''}" data-act="toggle-edit">${editing ? 'Done' : 'Arrange'}</button>
            </div>
          </div>
          ${editing ? `<p class="caption muted">Drag watches between compartments, or click a compartment to choose a watch. Changes save to iCloud as you make them.</p>` : ''}
        </div>
        <div class="box-stage"><div class="box-wrap" data-canvas style="height:calc(100vh - 220px);min-height:360px"></div></div>
      </div>
      ${editing ? `<aside class="unassigned stack gap-s" data-drop="unassign">
        <div class="eyebrow">Not in a box · ${unassigned.length}</div>
        ${unassigned.length ? unassigned.map(w => `<button class="drag-item" draggable="true" data-drag="${esc(w._rn)}" data-act="quick-place" data-watch="${esc(w._rn)}" title="Click to put in the first empty compartment, or drag into one">
          ${thumb(m.coverSrc(w), 40)}<span class="stack" style="min-width:0"><span class="eyebrow" style="font-size:9px">${esc(w.brand)}</span><span class="body" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(w.model || m.name(w))}</span></span></button>`).join('')
          : `<p class="caption faint">Every watch is in a box.</p>`}
        <p class="caption faint" style="margin-top:8px">Drop a watch here to take it out of the box.</p>
      </aside>` : ''}
    </div>`,
    mount(root) {
      const canvas = root.querySelector('[data-canvas]');
      const draw = () => {
        const grid = m.grid(box);
        const margin = box.tableStyleRaw && box.tableStyleRaw !== 'noBackground' ? 36 : 0;
        const g = fitGeometry(grid.rows, grid.columns, canvas.clientWidth - margin * 2, canvas.clientHeight - margin * 2);
        const tableURL = table(box.tableStyleRaw, canvas.clientWidth, canvas.clientHeight);
        canvas.innerHTML = `${tableURL ? `<div class="box-table" style="background-image:url(${tableURL})"></div>` : ''}${boxHTML(m, box, g, { editing, interactive: true })}`;
      };
      draw();
      const sel = root.querySelector('[data-table]');
      if (sel) sel.onchange = () => ctx.run(m.updateBox(box, { tableStyleRaw: sel.value }));
      // Drag and drop between compartments and the side panel
      root.addEventListener('dragstart', e => {
        const el = e.target.closest('[data-drag]');
        if (!el) return;
        e.dataTransfer.setData('text/plain', 'watchvault.watch:' + el.dataset.drag);
        e.dataTransfer.effectAllowed = 'move';
      });
      root.addEventListener('dragover', e => {
        const target = e.target.closest('[data-drop]');
        if (!target || !editing) return;
        e.preventDefault();
        root.querySelectorAll('.slot.target').forEach(s => s !== target && s.classList.remove('target'));
        if (target.classList.contains('slot')) target.classList.add('target');
      });
      root.addEventListener('dragleave', e => { const t = e.target.closest('.slot'); if (t && !t.contains(e.relatedTarget)) t.classList.remove('target'); });
      root.addEventListener('drop', e => {
        const target = e.target.closest('[data-drop]');
        const raw = e.dataTransfer.getData('text/plain');
        if (!target || !raw.startsWith('watchvault.watch:')) return;
        e.preventDefault();
        const watch = m.watch(raw.slice('watchvault.watch:'.length));
        if (!watch) return;
        if (target.dataset.drop === 'unassign') {
          const slot = m.slot(watch);
          if (slot) ctx.run(m.removeFromSlot(slot));
        } else {
          const slot = m.store.get('BoxSlot', target.dataset.drop);
          if (slot) ctx.run(m.place(watch, slot));
        }
      });
      return draw;
    },
    onResize: true,
    actions: {
      'toggle-edit': () => { ctx.ui.editingBox = editing ? null : rn; ctx.render(); },
      'open-watch': el => ctx.go('#/watch/' + encodeURIComponent(el.dataset.watch)),
      'take-out': el => { const slot = m.store.get('BoxSlot', el.dataset.slot); if (slot) ctx.run(m.removeFromSlot(slot)); },
      slot: el => pickForSlot(ctx, el, m.store.get('BoxSlot', el.dataset.slot)),
      'quick-place': el => {
        const watch = m.watch(el.dataset.watch);
        const empty = m.slots(box).find(s => !s.watch || !m.watch(s.watch));
        if (!empty) return ctx.toast('This box is full.');
        ctx.run(m.place(watch, empty));
      },
      'add-watches': el => addWatches(ctx, el, box),
      'edit-box': () => editBox(ctx, box),
      'delete-box': async () => {
        const ok = await confirmModal({ title: `Delete “${box.name}”?`, message: 'The watches in this box stay in your collection and become unassigned.', confirmLabel: 'Delete Box' });
        if (ok) { await ctx.run(m.deleteBox(box)); ctx.go('#/cabinet'); }
      }
    }
  };
}

/** Choose which watch goes into a compartment (or take the current one out). */
function pickForSlot(ctx, anchor, slot) {
  const { m } = ctx;
  if (!slot) return;
  const current = slot.watch ? m.watch(slot.watch) : null;
  const loose = m.watches.filter(w => !m.slot(w));
  const elsewhere = m.watches.filter(w => m.slot(w) && w._rn !== slot.watch);
  const item = w => `<button class="drag-item" data-pick="${esc(w._rn)}">${thumb(m.coverSrc(w), 32)}<span class="stack" style="min-width:0"><span class="body">${esc(m.name(w))}</span>${m.slot(w) ? `<span class="caption muted">${esc(m.location(w))}</span>` : ''}</span></button>`;
  const panel = popover(anchor, `<div class="pick-list">
    <div class="group">Slot ${slot.position + 1}${current ? ` · ${esc(m.name(current))}` : ' · empty'}</div>
    ${current ? `<button class="drag-item" data-open="${esc(current._rn)}">${icon('expand', 14)} Open ${esc(m.name(current))}</button><button class="drag-item" data-out>${icon('x', 14)} Take out of the box</button>` : ''}
    ${loose.length ? `<div class="group">Not in a box</div>${loose.map(item).join('')}` : ''}
    ${elsewhere.length ? `<div class="group">${current ? 'Swap with' : 'Move from another compartment'}</div>${elsewhere.map(item).join('')}` : ''}
    ${!loose.length && !elsewhere.length && !current ? '<p class="caption muted" style="padding:6px">No watches to add. Add a watch to your collection first.</p>' : ''}
  </div>`);
  panel.onclick = e => {
    const pick = e.target.closest('[data-pick]');
    if (pick) { closePopover(); ctx.run(m.place(m.watch(pick.dataset.pick), slot)); }
    if (e.target.closest('[data-out]')) { closePopover(); ctx.run(m.removeFromSlot(slot)); }
    const open = e.target.closest('[data-open]');
    if (open) { closePopover(); ctx.go('#/watch/' + encodeURIComponent(open.dataset.open)); }
  };
}

/** Pick several watches to put into the box's empty compartments, in order. */
async function addWatches(ctx, anchor, box) {
  const { m } = ctx;
  const candidates = m.watches.filter(w => !m.slot(w) || m.store.get('WatchBox', m.slot(w).box) !== box);
  const empty = m.slots(box).filter(s => !s.watch || !m.watch(s.watch));
  const html = `<div class="stack" style="gap:2px">${candidates.map(w => `<label class="drag-item" style="cursor:pointer"><input type="checkbox" value="${esc(w._rn)}">${thumb(m.coverSrc(w), 32)}<span class="stack" style="min-width:0"><span class="body">${esc(m.name(w))}</span><span class="caption muted">${esc(m.location(w))}</span></span></label>`).join('') || '<p class="muted">Every watch is already in this box.</p>'}</div>`;
  await formModal({
    title: `Add to ${box.name}`, subtitle: `${empty.length} empty compartment${empty.length === 1 ? '' : 's'}. Watches from another box move here.`,
    groups: [{ fields: [{ key: 'list', type: 'custom', html }] }], submitLabel: 'Add',
    onSubmit: async (values, form) => {
      const chosen = [...form.querySelectorAll('input[type=checkbox]:checked')].map(i => m.watch(i.value));
      if (chosen.length > empty.length) throw new Error(`Only ${empty.length} compartment${empty.length === 1 ? ' is' : 's are'} free.`);
      for (let i = 0; i < chosen.length; i++) {
        const slot = m.store.get('BoxSlot', empty[i]._rn);
        await m.place(chosen[i], slot);
      }
    }
  });
}

/** New Box / Edit Box. */
export async function editBox(ctx, box) {
  const { m } = ctx;
  const grid = box ? m.grid(box) : null;
  const isCustom = box && (box.customRows > 0 || !PRESET_CAPACITIES.includes(box.capacity));
  const sizeOptions = PRESET_CAPACITIES.map(n => { const g = gridFor(n); return [String(n), `${n} watch${n === 1 ? '' : 'es'} (${g.rows} × ${g.columns})`]; });
  sizeOptions.push(['custom', 'Custom rows and columns']);
  const styles = Object.entries(BOX_STYLES).map(([k, v]) => `<button type="button" class="swatch" data-style="${k}" aria-pressed="${(box ? box.styleRaw : 'blackLeather') === k}"><span class="style-swatch" style="background-image:url(${exterior(k, 120, 60)});--lining:${liningColor(k)}"></span>${esc(v.label)}</button>`).join('');
  let chosenStyle = box ? (BOX_STYLES[box.styleRaw] ? box.styleRaw : 'blackLeather') : 'blackLeather';
  await formModal({
    title: box ? 'Edit Box' : 'New Box',
    groups: [
      { fields: [
        { key: 'name', label: 'Name', value: box ? box.name : 'Watch Box', placeholder: 'e.g. Daily Rotation' },
        { key: 'size', label: 'Size', type: 'select', value: isCustom ? 'custom' : String(box ? box.capacity : 6), options: sizeOptions },
        { key: 'rows', label: 'Rows', type: 'number', value: grid ? grid.rows : 2, hint: '1–10' },
        { key: 'columns', label: 'Columns', type: 'number', value: grid ? grid.columns : 4, hint: '1–12' }
      ] },
      { title: 'Style', fields: [{ key: 'style', type: 'custom', html: `<div class="swatches">${styles}</div>` }] }
    ],
    submitLabel: box ? 'Save' : 'Create Box',
    note: box ? 'Making a box smaller only removes empty compartments; watches never move.' : '',
    onRender(form) {
      const sync = () => {
        const custom = form.elements.size.value === 'custom';
        form.elements.rows.closest('.field').hidden = !custom;
        form.elements.columns.closest('.field').hidden = !custom;
      };
      form.elements.size.onchange = sync;
      sync();
      form.querySelectorAll('[data-style]').forEach(b => b.onclick = () => {
        chosenStyle = b.dataset.style;
        form.querySelectorAll('[data-style]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      });
    },
    async onSubmit(v) {
      const name = (v.name || '').trim() || 'Watch Box';
      let capacity, custom = null;
      if (v.size === 'custom') {
        const rows = Math.round(v.rows || 0), columns = Math.round(v.columns || 0);
        if (rows < 1 || rows > 10 || columns < 1 || columns > 12) throw new Error('Choose 1–10 rows and 1–12 columns.');
        capacity = rows * columns; custom = { rows, columns };
      } else capacity = Number(v.size);
      if (box) await m.updateBox(box, { name, styleRaw: chosenStyle, capacity, custom });
      else {
        const created = await m.createBox({ name, capacity, styleRaw: chosenStyle, custom });
        ctx.go('#/box/' + encodeURIComponent(created._rn));
      }
    }
  });
}
