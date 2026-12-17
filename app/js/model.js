// The collection as the app sees it: relationships between records, the numbers the screens show, and the
// actions that change things (each mirrors the Mac app's own logic so both behave the same).

import { startOfDay, sameDay, settings } from './ui.js';

export class Model {
  constructor(store) {
    this.store = store;
    this.version = 0;
    store.onChange(() => { this.version++; this.idx = null; });
  }

  get i() {
    if (this.idx) return this.idx;
    const s = this.store;
    const group = entity => {
      const map = new Map();
      for (const r of s.all(entity)) {
        if (!r.watch) continue;
        if (!map.has(r.watch)) map.set(r.watch, []);
        map.get(r.watch).push(r);
      }
      return map;
    };
    const slotsByBox = new Map();
    const slotByWatch = new Map();
    for (const slot of s.all('BoxSlot')) {
      if (slot.box) { if (!slotsByBox.has(slot.box)) slotsByBox.set(slot.box, []); slotsByBox.get(slot.box).push(slot); }
      // A watch sits in one compartment; if records disagree, the first one found is used (as the app does).
      if (slot.watch && s.get('WatchBox', slot.box) && !slotByWatch.has(slot.watch)) slotByWatch.set(slot.watch, slot);
    }
    for (const list of slotsByBox.values()) list.sort((a, b) => a.position - b.position);
    const images = group('WatchImage');
    for (const list of images.values()) list.sort((a, b) => a.sortIndex - b.sortIndex);
    this.idx = {
      images, slotsByBox, slotByWatch,
      valuations: group('ValuationRecord'), services: group('ServiceRecord'), documents: group('WatchDocument'),
      wear: group('WearLog'), readings: group('AccuracyReading')
    };
    return this.idx;
  }

  // MARK: Queries

  get allWatches() { return this.store.all('Watch'); }
  get watches() { return this.allWatches.filter(w => w.statusRaw === 'owned').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); }
  get archived() { return this.allWatches.filter(w => w.statusRaw !== 'owned'); }
  get boxes() { return this.store.all('WatchBox').sort((a, b) => a.sortIndex - b.sortIndex || (a.createdAt || 0) - (b.createdAt || 0)); }
  get wishlist() { return this.store.all('WishlistItem').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); }
  get wearLogs() { return this.store.all('WearLog'); }

  watch(rn) { return this.store.get('Watch', rn); }
  box(rn) { return this.store.get('WatchBox', rn); }

  name(w) { const p = [w.brand, w.model].filter(Boolean); return p.length ? p.join(' ') : 'Untitled watch'; }
  images(w) { return this.i.images.get(w._rn) || []; }
  cover(w) {
    const all = this.images(w);
    return (w.coverImageID && all.find(i => i.id === w.coverImageID)) || all[0] || null;
  }
  coverSrc(w) { const c = this.cover(w); return c ? c.data : null; }
  slot(w) { return this.i.slotByWatch.get(w._rn) || null; }
  slots(box) { return this.i.slotsByBox.get(box._rn) || []; }
  occupied(box) { return this.slots(box).filter(s => s.watch && this.watch(s.watch)).length; }
  location(w) {
    const slot = this.slot(w);
    const box = slot && this.box(slot.box);
    return box ? `${box.name}, slot ${slot.position + 1}` : 'Not in a box';
  }
  valuations(w) { return (this.i.valuations.get(w._rn) || []).slice().sort((a, b) => a.date - b.date); }
  services(w) { return (this.i.services.get(w._rn) || []).slice().sort((a, b) => b.date - a.date); }
  documents(w) { return (this.i.documents.get(w._rn) || []).slice().sort((a, b) => b.addedAt - a.addedAt); }
  wear(w) { return (this.i.wear.get(w._rn) || []).slice().sort((a, b) => b.date - a.date); }
  readings(w) { return (this.i.readings.get(w._rn) || []).slice().sort((a, b) => a.date - b.date); }
  lastWorn(w) { const l = this.wear(w); return l.length ? l[0].date : null; }
  wornOn(w, day) { return this.wear(w).find(l => sameDay(l.date, day)) || null; }
  wearCount(w, since) { return this.wear(w).filter(l => l.date >= since).length; }
  latestReading(w) { const r = this.readings(w); return r[r.length - 1] || null; }
  isOutOfSpec(w) {
    const r = this.latestReading(w);
    if (!r || w.accuracySpecLow === null || w.accuracySpecHigh === null) return false;
    return r.secondsPerDay < w.accuracySpecLow || r.secondsPerDay > w.accuracySpecHigh;
  }
  gain(w, currency = settings.currency) {
    if (w.estimatedValue === null || w.purchasePrice === null || w.purchaseCurrency !== currency) return null;
    return w.estimatedValue - w.purchasePrice;
  }
  realisedGain(w) {
    if (w.statusRaw !== 'sold' || w.salePrice === null || w.purchasePrice === null || w.saleCurrency !== w.purchaseCurrency) return null;
    return w.salePrice - w.purchasePrice;
  }
  provenance(w) { try { return JSON.parse(w.provenanceJSON || '{}') || {}; } catch (e) { return {}; } }

  /** Rows × columns of a box, as in the app's BoxLayout. */
  grid(box) {
    if (box.customRows > 0 && box.customColumns > 0 && box.customRows * box.customColumns === box.capacity) {
      return { rows: box.customRows, columns: box.customColumns };
    }
    return gridFor(box.capacity);
  }

  // MARK: Actions

  commit(ops) { return this.store.commit(ops); }

  toggleFavourite(w) { return this.commit([{ update: w, values: { isFavourite: !w.isFavourite } }]); }

  /** Deletes a watch with its photos and records, and takes it out of any box. */
  deleteWatch(w) {
    const ops = [];
    for (const list of [this.images(w), this.valuations(w), this.services(w), this.documents(w), this.wear(w), this.readings(w)]) {
      for (const r of list) ops.push({ remove: r });
    }
    for (const slot of this.store.all('BoxSlot').filter(s => s.watch === w._rn)) ops.push({ update: slot, values: { watch: null } });
    ops.push({ remove: w });
    return this.commit(ops);
  }

  dispose(w, values) {
    const ops = [{ update: w, values }];
    for (const slot of this.store.all('BoxSlot').filter(s => s.watch === w._rn)) ops.push({ update: slot, values: { watch: null } });
    return this.commit(ops);
  }

  returnToCollection(w) {
    return this.commit([{ update: w, values: { statusRaw: 'owned', disposedDate: null, salePrice: null, disposedTo: '', tradedFor: '', disposalNotes: '' } }]);
  }

  /** Marks the watch as worn on that day, or removes the mark if it's already there. */
  toggleWear(w, day) {
    const existing = this.wornOn(w, day);
    if (existing) return this.commit([{ remove: existing }]);
    return this.commit([{ create: 'WearLog', values: { date: startOfDay(day), watch: w._rn } }]);
  }

  /**
   * Puts a watch into a compartment. If it came from another compartment, whatever was in the target swaps into
   * that one; if it wasn't in a box, the target's previous watch becomes unassigned.
   */
  place(w, target) {
    if (target.watch === w._rn) return Promise.resolve();
    const origin = this.slot(w);
    const ops = [];
    if (origin) ops.push({ update: origin, values: { watch: target.watch && this.watch(target.watch) ? target.watch : null } });
    ops.push({ update: target, values: { watch: w._rn } });
    return this.commit(ops);
  }
  removeFromSlot(slot) { return this.commit([{ update: slot, values: { watch: null } }]); }

  createBox({ name, capacity, styleRaw, custom }) {
    const ops = [{ create: 'WatchBox', values: { name, capacity, styleRaw, sortIndex: this.boxes.length, customRows: custom ? custom.rows : 0, customColumns: custom ? custom.columns : 0 } }];
    return this.commit(ops).then(async ([box]) => {
      const slots = [];
      for (let p = 0; p < capacity; p++) slots.push({ create: 'BoxSlot', values: { position: p, box: box._rn } });
      await this.commit(slots);
      return box;
    });
  }

  /** Renames, restyles or resizes a box. Shrinking only removes empty compartments; watches never move. */
  updateBox(box, { name, styleRaw, capacity, custom, tableStyleRaw }) {
    const ops = [];
    const values = {};
    if (name !== undefined) values.name = name;
    if (styleRaw !== undefined) values.styleRaw = styleRaw;
    if (tableStyleRaw !== undefined) values.tableStyleRaw = tableStyleRaw;
    if (capacity !== undefined) {
      const current = this.slots(box);
      if (capacity < current.length) {
        const highest = Math.max(-1, ...current.filter(s => s.watch && this.watch(s.watch)).map(s => s.position));
        if (highest >= capacity) throw new Error(`Slot ${highest + 1} still holds a watch. Move or remove the watches in slots above the new capacity first.`);
        for (const s of current) if (s.position >= capacity) ops.push({ remove: s });
      } else {
        const have = new Set(current.map(s => s.position));
        for (let p = 0; p < capacity; p++) if (!have.has(p)) ops.push({ create: 'BoxSlot', values: { position: p, box: box._rn } });
      }
      values.capacity = capacity;
      values.customRows = custom ? custom.rows : 0;
      values.customColumns = custom ? custom.columns : 0;
    }
    ops.unshift({ update: box, values });
    return this.commit(ops);
  }

  /** Deletes a box. Its watches stay in the collection and become unassigned. */
  deleteBox(box) {
    return this.commit([...this.slots(box).map(s => ({ remove: s })), { remove: box }]);
  }
}

/** Standard box sizes; every layout is completely filled. */
export const PRESET_CAPACITIES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15];
export function gridFor(capacity) {
  const fixed = { 1: [1, 1], 2: [1, 2], 3: [1, 3], 4: [1, 4], 5: [1, 5], 6: [1, 6], 8: [2, 4], 10: [2, 5], 12: [2, 6], 15: [3, 5] }[capacity];
  if (fixed) return { rows: fixed[0], columns: fixed[1] };
  const n = Math.max(1, capacity);
  let best = { rows: 1, columns: n }, bestScore = Infinity;
  for (let rows = 1; rows <= n; rows++) {
    if (n % rows) continue;
    const columns = n / rows;
    if (columns < rows) continue;
    const score = Math.abs(columns / rows - 2);
    if (score < bestScore) { bestScore = score; best = { rows, columns }; }
  }
  return best;
}
