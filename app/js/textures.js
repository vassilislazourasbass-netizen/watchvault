// Box and table materials, drawn the same way as the Mac app's BoxMaterials and TableSurface.

const cache = new Map();

function seeded(seed) {
  let s = seed >>> 0 || 1;
  const next = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, range: (lo, hi) => lo + (hi - lo) * next() };
}
const hash = str => [...str].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const rgb = (r, g, b, a = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
const white = a => `rgba(255,255,255,${a})`;
const black = a => `rgba(0,0,0,${a})`;

export const BOX_STYLES = {
  blackLeather: { label: 'Black Leather', exterior: [0.08, 0.08, 0.085], lining: [0.12, 0.115, 0.11], light: false },
  brownLeather: { label: 'Brown Leather', exterior: [0.29, 0.17, 0.10], lining: [0.86, 0.80, 0.70], light: true },
  walnut: { label: 'Walnut Wood', exterior: [0.24, 0.15, 0.09], lining: [0.15, 0.13, 0.12], light: false },
  oak: { label: 'Oak Wood', exterior: [0.69, 0.52, 0.32], lining: [0.90, 0.86, 0.78], light: true },
  carbonFibre: { label: 'Carbon Fibre', exterior: [0.09, 0.09, 0.10], lining: [0.13, 0.13, 0.14], light: false },
  blackAluminium: { label: 'Black Aluminium', exterior: [0.12, 0.12, 0.13], lining: [0.14, 0.14, 0.15], light: false },
  winder: { label: 'Luxury Watch Winder', exterior: [0.035, 0.035, 0.04], lining: [0.16, 0.12, 0.10], light: false }
};
export const boxStyle = raw => BOX_STYLES[raw] || BOX_STYLES.blackLeather;
export const liningColor = raw => rgb(...boxStyle(raw).lining);

export const TABLE_STYLES = {
  oak: 'Oak', walnut: 'Walnut', ebony: 'Ebony', whiteMarble: 'White Marble', blackMarble: 'Black Marble',
  slate: 'Slate', greenFelt: 'Green Felt', linen: 'Linen', black: 'Black', noBackground: 'No Background'
};

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function bucket(n) { return Math.max(64, Math.ceil(n / 64) * 64); }

/** The outside of a box as an image URL. */
export function exterior(styleRaw, width, height) {
  const w = bucket(width), h = bucket(height);
  const key = `ext:${styleRaw}:${w}x${h}`;
  if (cache.has(key)) return cache.get(key);
  const style = BOX_STYLES[styleRaw] ? styleRaw : 'blackLeather';
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = rgb(...BOX_STYLES[style].exterior);
  ctx.fillRect(0, 0, w, h);
  const rng = seeded(hash(style));
  if (style === 'blackLeather' || style === 'brownLeather') {
    const light = style === 'brownLeather' ? 0.05 : 0.035;
    const count = Math.min(Math.floor(w * h / 28), 40000);
    for (let i = 0; i < count; i++) {
      const x = rng.range(0, w), y = rng.range(0, h), r = rng.range(0.4, 1.4);
      ctx.fillStyle = rng.next() > 0.5 ? white(light) : black(light * 2.4);
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r / 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (style === 'walnut' || style === 'oak') {
    const dark = style === 'oak' ? 0.16 : 0.22;
    let y = 0;
    while (y < h + 6) {
      const amp = rng.range(0.6, 2.6), freq = rng.range(0.004, 0.015), phase = rng.range(0, 6.28);
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 6) ctx.lineTo(x, y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3.1) * amp * 0.3);
      ctx.strokeStyle = black(rng.range(0.02, dark)); ctx.lineWidth = rng.range(0.5, 2.2); ctx.stroke();
      y += rng.range(1.5, 4.5);
    }
    const satin = ctx.createLinearGradient(0, 0, w, h);
    satin.addColorStop(0, white(0.06)); satin.addColorStop(0.5, white(0)); satin.addColorStop(1, white(0.03));
    ctx.fillStyle = satin; ctx.fillRect(0, 0, w, h);
  } else if (style === 'carbonFibre') {
    const cell = 6;
    for (let row = 0, y = 0; y < h; y += cell, row++) {
      for (let col = 0, x = 0; x < w; x += cell, col++) {
        const horizontal = (row + col) % 2 === 0;
        const g = horizontal ? ctx.createLinearGradient(x, y, x, y + cell) : ctx.createLinearGradient(x, y, x + cell, y);
        g.addColorStop(0, white(0.07)); g.addColorStop(1, black(0.25));
        ctx.fillStyle = g; ctx.fillRect(x, y, cell, cell);
      }
    }
  } else if (style === 'blackAluminium') {
    let y = 0;
    while (y < h) {
      const start = rng.range(-40, w * 0.6), length = rng.range(w * 0.3, w);
      ctx.strokeStyle = white(rng.range(0.01, 0.05)); ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(start, y); ctx.lineTo(start + length, y); ctx.stroke();
      y += rng.range(0.6, 1.6);
    }
  } else if (style === 'winder') {
    const g = ctx.createLinearGradient(0, 0, w * 0.4, 0);
    g.addColorStop(0, white(0)); g.addColorStop(0.5, white(0.07)); g.addColorStop(1, white(0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(w * 0.15, 0); ctx.lineTo(w * 0.42, 0); ctx.lineTo(w * 0.12, h); ctx.lineTo(-w * 0.15, h); ctx.closePath(); ctx.fill();
  }
  const depth = ctx.createLinearGradient(0, 0, 0, h);
  depth.addColorStop(0, white(style === 'winder' ? 0.10 : 0.06)); depth.addColorStop(0.5, white(0)); depth.addColorStop(1, black(0.28));
  ctx.fillStyle = depth; ctx.fillRect(0, 0, w, h);
  const url = c.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

/** Velvet lining, as a repeating tile. */
export function lining(styleRaw) {
  const key = `lin:${styleRaw}`;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = canvas(192, 192);
  ctx.fillStyle = liningColor(styleRaw);
  ctx.fillRect(0, 0, 192, 192);
  const rng = seeded(42);
  for (let i = 0; i < 192 * 192 / 18; i++) {
    ctx.fillStyle = rng.next() > 0.5 ? white(0.025) : black(0.05);
    ctx.fillRect(rng.range(0, 192), rng.range(0, 192), 1, 1);
  }
  const url = c.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

/** The surface a box stands on. */
export function table(styleRaw, width, height) {
  if (!styleRaw || styleRaw === 'noBackground' || !TABLE_STYLES[styleRaw]) return null;
  const w = bucket(width), h = bucket(height);
  const key = `tab:${styleRaw}:${w}x${h}`;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = canvas(w, h);
  const rng = seeded(hash(styleRaw));
  const fill = color => { ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); };
  const speckle = (light, dark, count) => {
    for (let i = 0; i < Math.min(count, 60000); i++) {
      ctx.fillStyle = rng.next() > 0.5 ? white(light) : black(dark);
      ctx.fillRect(rng.range(0, w), rng.range(0, h), 1.2, 1.2);
    }
  };
  const wood = base => {
    fill(base);
    for (let x0 = 0; x0 < w; x0 += 170) {
      ctx.fillStyle = black(rng.range(0, 0.08)); ctx.fillRect(x0, 0, 170, h);
      for (let x = x0; x < x0 + 170; x += rng.range(1.5, 4.5)) {
        const amp = rng.range(1, 5), freq = rng.range(0.004, 0.012), phase = rng.range(0, 6.28);
        ctx.beginPath(); ctx.moveTo(x, 0);
        for (let y = 0; y <= h; y += 8) ctx.lineTo(x + Math.sin(y * freq + phase) * amp, y);
        ctx.strokeStyle = rng.next() > 0.85 ? white(rng.range(0.03, 0.08)) : black(rng.range(0.05, 0.2));
        ctx.lineWidth = rng.range(0.5, 2.2); ctx.stroke();
      }
      ctx.fillStyle = black(0.22); ctx.fillRect(x0, 0, 1, h);
    }
  };
  const marble = (base, vein) => {
    fill(base);
    for (let i = 0; i < 14; i++) {
      const r = rng.range(80, 260), cx = rng.range(0, w), cy = rng.range(0, h);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, vein(0.06)); g.addColorStop(1, vein(0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 22; i++) {
      let x = rng.range(-40, w), y = rng.range(-40, h * 0.3);
      const angle = rng.range(0.6, 1.3), strong = i < 4;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 40; k++) {
        x += Math.cos(angle) * rng.range(10, 30) + rng.range(-8, 8);
        y += Math.sin(angle) * rng.range(10, 30) + rng.range(-8, 8);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = vein(strong ? rng.range(0.25, 0.45) : rng.range(0.06, 0.15));
      ctx.lineWidth = strong ? rng.range(1, 2.4) : rng.range(0.4, 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }
  };
  switch (styleRaw) {
    case 'oak': wood(rgb(0.70, 0.52, 0.35)); break;
    case 'walnut': wood(rgb(0.33, 0.21, 0.13)); break;
    case 'ebony': wood(rgb(0.12, 0.085, 0.065)); break;
    case 'whiteMarble': marble(rgb(0.93, 0.92, 0.90), a => `rgba(115,115,115,${a})`); break;
    case 'blackMarble': marble(rgb(0.09, 0.09, 0.09), a => `rgba(191,191,191,${a})`); break;
    case 'slate':
      fill(rgb(0.20, 0.21, 0.23));
      speckle(0.05, 0.12, w * h / 30);
      for (let i = 0; i < h / 14; i++) { ctx.fillStyle = white(rng.range(0.01, 0.035)); ctx.fillRect(0, rng.range(0, h), w, rng.range(1, 4)); }
      break;
    case 'greenFelt': fill(rgb(0.09, 0.27, 0.17)); speckle(0.04, 0.08, w * h / 10); break;
    case 'linen':
      fill(rgb(0.86, 0.81, 0.72));
      for (let x = 0; x < w; x += rng.range(2, 3.5)) { ctx.fillStyle = black(rng.range(0.02, 0.06)); ctx.fillRect(x, 0, 1, h); }
      for (let y = 0; y < h; y += rng.range(2, 3.5)) { ctx.fillStyle = white(rng.range(0.03, 0.08)); ctx.fillRect(0, y, w, 1); }
      break;
    case 'black': {
      fill('#000');
      const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.7);
      g.addColorStop(0, rgb(0.16, 0.16, 0.16)); g.addColorStop(0.5, rgb(0.06, 0.06, 0.06)); g.addColorStop(1, '#000');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      break;
    }
  }
  if (styleRaw !== 'black') {
    const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.75);
    g.addColorStop(0, white(0.08)); g.addColorStop(1, black(0.3));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  const url = c.toDataURL('image/jpeg', 0.9);
  cache.set(key, url);
  return url;
}
