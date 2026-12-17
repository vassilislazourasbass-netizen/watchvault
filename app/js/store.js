// iCloud data layer.
// WatchVault for Mac keeps its SwiftData store in the user's private CloudKit database, mirrored by Core Data:
// every model is a record type "CD_<Entity>" in the zone "com.apple.coredata.cloudkit.zone", every property a
// field "CD_<name>", and every to-one relationship a "CD_<name>" field holding the related record's recordName.
// This file reads and writes those records directly with CloudKit JS, so the Mac app picks up every change.

const ZONE = { zoneName: 'com.apple.coredata.cloudkit.zone' };

// Field types: s string · n number (Double, optional) · i integer · b boolean · d date · u UUID ·
// r to-one relationship (recordName) · x binary data (inline bytes or _ckAsset)
const SCHEMA = {
  Watch: {
    id: 'u', createdAt: 'd',
    brand: 's', model: 's', collection: 's', reference: 's', year: 'i',
    caseDiameter: 'n', caseThickness: 'n', caseMaterial: 's', dialColour: 's', crystal: 's', bezelMaterial: 's',
    movementType: 's', calibre: 's', powerReserve: 's', waterResistance: 's', complications: 's',
    strapType: 's', strapMaterial: 's', retailPrice: 'n', summary: 's', history: 's',
    purchaseDate: 'd', purchasePrice: 'n', purchaseCurrency: 's', estimatedValue: 'n', valuationDate: 'd',
    condition: 's', seller: 's', warrantyExpiry: 'd', serialNumber: 's', notes: 's', ownershipHistory: 's', story: 's',
    isFavourite: 'b', coverImageID: 'u',
    valueLow: 'n', valueHigh: 'n', valuationSource: 's', valuationKind: 's',
    provenanceJSON: 's', editHistoryJSON: 's',
    statusRaw: 's', disposedDate: 'd', salePrice: 'n', saleCurrency: 's', disposedTo: 's', tradedFor: 's', disposalNotes: 's',
    accuracySpecLow: 'n', accuracySpecHigh: 'n', resaleEstimateJSON: 's',
    boxScale: 'n', boxOffsetX: 'n', boxOffsetY: 'n', boxRotation: 'n'
  },
  WatchImage: {
    id: 'u', createdAt: 'd', sortIndex: 'i', data: 'x', originalData: 'x', isCutout: 'b', editRecipeJSON: 's',
    editMask: 'x', source: 's', sourceURL: 's', attribution: 's', watch: 'r'
  },
  WatchBox: {
    id: 'u', createdAt: 'd', sortIndex: 'i', name: 's', capacity: 'i', customRows: 'i', customColumns: 'i',
    styleRaw: 's', tableStyleRaw: 's'
  },
  BoxSlot: { id: 'u', position: 'i', box: 'r', watch: 'r' },
  ValuationRecord: {
    id: 'u', date: 'd', value: 'n', low: 'n', high: 'n', currency: 's', source: 's', kind: 's', notes: 's', watch: 'r'
  },
  ServiceRecord: {
    id: 'u', date: 'd', provider: 's', work: 's', cost: 'n', currency: 's', nextServiceDate: 'd', notes: 's', watch: 'r'
  },
  WatchDocument: { id: 'u', addedAt: 'd', name: 's', kind: 's', fileName: 's', data: 'x', watch: 'r' },
  WishlistItem: {
    id: 'u', createdAt: 'd', brand: 's', model: 's', reference: 's', targetPrice: 'n', currency: 's', notes: 's',
    imageData: 'x', acquired: 'b', acquiredDate: 'd', priceCheckJSON: 's'
  },
  WearLog: { id: 'u', date: 'd', note: 's', watch: 'r' },
  AccuracyReading: { id: 'u', date: 'd', secondsPerDay: 'n', method: 's', notes: 's', watch: 'r' }
};

// The defaults the Mac app's models declare. New records carry every non-optional value, because Core Data
// rejects a record that leaves one of them empty.
const DEFAULTS = {
  Watch: {
    brand: '', model: '', collection: '', reference: '', caseMaterial: '', dialColour: '', crystal: '', bezelMaterial: '',
    movementType: '', calibre: '', powerReserve: '', waterResistance: '', complications: '', strapType: '',
    strapMaterial: '', summary: '', history: '', purchaseCurrency: 'GBP', condition: '', seller: '', serialNumber: '',
    notes: '', ownershipHistory: '', story: '', isFavourite: false, valuationSource: '', valuationKind: 'user',
    provenanceJSON: '', editHistoryJSON: '', statusRaw: 'owned', saleCurrency: 'GBP', disposedTo: '', tradedFor: '',
    disposalNotes: '', resaleEstimateJSON: '', boxScale: 1, boxOffsetX: 0, boxOffsetY: 0, boxRotation: 0
  },
  WatchImage: { sortIndex: 0, isCutout: false, editRecipeJSON: '', source: 'user', sourceURL: '', attribution: '' },
  WatchBox: { sortIndex: 0, name: 'Watch Box', capacity: 6, customRows: 0, customColumns: 0, styleRaw: 'blackLeather', tableStyleRaw: 'noBackground' },
  BoxSlot: { position: 0 },
  ValuationRecord: { value: 0, currency: 'GBP', source: '', kind: 'user', notes: '' },
  ServiceRecord: { provider: '', work: '', currency: 'GBP', notes: '' },
  WatchDocument: { name: '', kind: 'other', fileName: '' },
  WishlistItem: { brand: '', model: '', reference: '', currency: 'GBP', notes: '', acquired: false, priceCheckJSON: '' },
  WearLog: { note: '' },
  AccuracyReading: { secondsPerDay: 0, method: 'comparison', notes: '' }
};
// Every model's own creation date property, set to "now" on new records.
const CREATED = { Watch: 'createdAt', WatchImage: 'createdAt', WatchBox: 'createdAt', WishlistItem: 'createdAt', WatchDocument: 'addedAt' };

const CK_TYPES = { s: 'STRING', u: 'STRING', r: 'STRING', n: 'DOUBLE', i: 'INT64', b: 'INT64', d: 'TIMESTAMP', x: 'BYTES' };

export function uuid() {
  return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
  })).toUpperCase();
}

function assetURL(value) {
  if (!value || !value.downloadURL) return null;
  return value.downloadURL.replace('${f}', 'file');
}

function bytesURL(base64) {
  if (!base64) return null;
  const head = atob(base64.slice(0, 24));
  const code = [...head].map(c => c.charCodeAt(0));
  let mime = 'application/octet-stream';
  if (code[0] === 0xFF && code[1] === 0xD8) mime = 'image/jpeg';
  else if (code[0] === 0x89 && code[1] === 0x50) mime = 'image/png';
  else if (head.startsWith('GIF')) mime = 'image/gif';
  else if (head.slice(8, 12) === 'WEBP') mime = 'image/webp';
  else if (head.slice(4, 8) === 'ftyp') mime = 'image/heic';
  else if (head.startsWith('%PDF')) mime = 'application/pdf';
  return `data:${mime};base64,${base64}`;
}

/** A CloudKit record → a plain object with the Mac app's property names. */
function decode(record) {
  const entity = record.recordType.replace(/^CD_/, '');
  const spec = SCHEMA[entity];
  if (!spec) return null;
  const f = record.fields || {};
  const obj = { _entity: entity, _rn: record.recordName, _tag: record.recordChangeTag };
  for (const [key, type] of Object.entries(spec)) {
    const field = f['CD_' + key];
    const v = field ? field.value : undefined;
    switch (type) {
      case 'x': {
        // Small values are stored in the field itself, large ones as an asset beside it.
        const inline = v && v.length ? bytesURL(v) : null;
        obj[key] = inline || assetURL(f['CD_' + key + '_ckAsset'] && f['CD_' + key + '_ckAsset'].value);
        break;
      }
      case 'b': obj[key] = v === undefined || v === null ? (DEFAULTS[entity][key] ?? false) : !!v; break;
      case 'd': obj[key] = v === undefined || v === null ? null : new Date(v); break;
      case 'n': case 'i': obj[key] = v === undefined || v === null ? (DEFAULTS[entity][key] ?? null) : Number(v); break;
      default: obj[key] = v === undefined || v === null ? (DEFAULTS[entity][key] ?? (type === 's' ? '' : null)) : v;
    }
  }
  return obj;
}

/** Plain values → CloudKit fields for the given entity. A File or Blob for binary data is uploaded as an asset. */
async function encodeFields(entity, values, isNew = false) {
  const spec = SCHEMA[entity];
  const fields = {};
  for (const [key, raw] of Object.entries(values)) {
    const type = spec[key];
    if (!type) continue;
    const name = 'CD_' + key;
    if (raw === null || raw === undefined || raw === '' && (type === 'u' || type === 'r')) {
      // Empty optional values are simply left out of a new record; on an existing one they clear the field.
      if (!isNew) fields[name] = { value: null };
      continue;
    }
    switch (type) {
      case 'x':
        // Up to about 900 KB goes in the record, like Core Data does; anything larger becomes an asset.
        if (raw.size <= 900 * 1024) {
          fields[name] = { value: await blobToBase64(raw), type: 'BYTES' };
          if (!isNew) fields[name + '_ckAsset'] = { value: null };
        } else {
          if (!isNew) fields[name] = { value: null };
          fields[name + '_ckAsset'] = { value: raw };
        }
        break;
      case 'b': fields[name] = { value: raw ? 1 : 0, type: 'INT64' }; break;
      case 'd': fields[name] = { value: raw instanceof Date ? raw.getTime() : Number(raw), type: 'TIMESTAMP' }; break;
      case 'i': fields[name] = { value: Math.round(Number(raw)), type: 'INT64' }; break;
      default: fields[name] = { value: raw, type: CK_TYPES[type] };
    }
  }
  return fields;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function ckError(response) {
  const e = (response && response.errors && response.errors[0]) || response;
  const err = new Error((e && (e.reason || e.message)) || 'iCloud request failed');
  err.code = e && (e.ckErrorCode || e.serverErrorCode);
  return err;
}

export class Store {
  constructor() {
    this.tables = {};
    for (const entity of Object.keys(SCHEMA)) this.tables[entity] = new Map();
    this.syncToken = null;
    this.listeners = new Set();
    this.user = null;
  }

  onChange(fn) { this.listeners.add(fn); }
  emit() { for (const fn of this.listeners) fn(); }

  all(entity) { return [...this.tables[entity].values()]; }
  get(entity, rn) { return rn ? this.tables[entity].get(rn) || null : null; }

  // MARK: Sign in

  /** Configures CloudKit JS and resolves with the signed-in user, or null when someone needs to sign in. */
  async start(config, buttons) {
    if (!window.CloudKit) throw new Error('CloudKit JS could not be loaded.');
    CloudKit.configure({
      containers: [{
        containerIdentifier: config.containerIdentifier,
        apiTokenAuth: {
          apiToken: config.apiToken,
          persist: true,
          signInButton: { id: buttons.signIn, theme: 'white' },
          signOutButton: { id: buttons.signOut, theme: 'white-with-outline' }
        },
        environment: config.environment
      }]
    });
    this.container = CloudKit.getDefaultContainer();
    this.db = this.container.privateCloudDatabase;
    this.user = await this.container.setUpAuth();
    return this.user;
  }

  whenSignedIn() { return this.container.whenUserSignsIn().then(user => (this.user = user)); }
  whenSignedOut() { return this.container.whenUserSignsOut().then(() => { this.user = null; this.reset(); }); }

  reset() {
    for (const table of Object.values(this.tables)) table.clear();
    this.syncToken = null;
  }

  // MARK: Reading

  /** Fetches every change since the last fetch (everything, the first time) and applies it. */
  async sync() {
    let more = true;
    while (more) {
      const response = await this.db.fetchRecordZoneChanges([{ zoneID: ZONE, syncToken: this.syncToken || undefined, resultsLimit: 200 }]);
      if (response.hasErrors) {
        const err = ckError(response);
        // An expired token means starting over.
        if (this.syncToken && /TOKEN|EXPIRED/i.test(String(err.code))) { this.reset(); continue; }
        if (/ZONE_NOT_FOUND/i.test(String(err.code))) { more = false; break; }
        throw err;
      }
      const zone = (response.zones || [])[0] || response;
      for (const record of zone.records || []) this.apply(record);
      this.syncToken = zone.syncToken || this.syncToken;
      more = !!zone.moreComing;
    }
    this.emit();
  }

  apply(record) {
    if (record.deleted) {
      for (const table of Object.values(this.tables)) table.delete(record.recordName);
      return;
    }
    const obj = decode(record);
    if (obj) this.tables[obj._entity].set(obj._rn, obj);
  }

  // MARK: Writing

  /**
   * Saves several changes in one atomic request. Each op is
   *   { create: entity, values }            → new record (defaults filled in)
   *   { update: object, values }             → changes only the given properties
   *   { remove: object }                     → deletes the record
   * Returns the created objects in order.
   */
  async commit(ops) {
    const saves = [];
    const deletes = [];
    const created = [];
    for (const op of ops) {
      if (op.create) {
        const entity = op.create;
        const values = { ...DEFAULTS[entity], id: uuid(), ...op.values };
        if (CREATED[entity] && !values[CREATED[entity]]) values[CREATED[entity]] = new Date();
        const fields = await encodeFields(entity, values, true);
        fields.CD_entityName = { value: entity, type: 'STRING' };
        const recordName = uuid();
        saves.push({ recordType: 'CD_' + entity, recordName, fields });
        created.push(recordName);
      } else if (op.update) {
        const fields = await encodeFields(op.update._entity, op.values);
        saves.push({ recordType: 'CD_' + op.update._entity, recordName: op.update._rn, recordChangeTag: op.update._tag, fields });
      } else if (op.remove) {
        deletes.push({ recordName: op.remove._rn, recordChangeTag: op.remove._tag });
      }
    }
    // Several updates to the same record merge into one.
    const merged = [];
    for (const s of saves) {
      const prior = merged.find(m => m.recordName === s.recordName);
      if (prior) Object.assign(prior.fields, s.fields); else merged.push(s);
    }
    const deleteNames = new Set(deletes.map(d => d.recordName));
    const finalSaves = merged.filter(s => !deleteNames.has(s.recordName));

    const batch = this.db.newRecordsBatch(ZONE);
    for (const s of finalSaves) {
      if (s.recordChangeTag) batch.update(s); else batch.create(s);
    }
    for (const d of deletes) batch.delete(d);
    const response = await batch.commit();
    if (response.hasErrors) {
      const err = ckError(response);
      // Someone changed the same record on another device: pick up the latest and let the person try again.
      if (/CONFLICT/i.test(String(err.code))) {
        await this.sync();
        err.message = 'This changed on another device a moment ago. The latest version is now shown — please try again.';
      }
      throw err;
    }
    for (const record of response.records || []) {
      if (record.deleted || deleteNames.has(record.recordName)) continue;
      this.apply(record);
    }
    for (const name of deleteNames) for (const table of Object.values(this.tables)) table.delete(name);
    this.emit();
    return created.map(rn => {
      for (const table of Object.values(this.tables)) if (table.has(rn)) return table.get(rn);
      return null;
    });
  }
}
