import {
  DECOR_CATS, DECOR_ITEMS, FLOOR_MAP, FLOOR_ORDER, HOUSE_MOODS, PET_TYPES,
  PLANT_TYPES, ROOF_PLANTS, ROOF_PLOTS, SEASONS, assetUrl, floorLabel,
  getCurrentSeason, getPlantStage, itemObj, makeDefaultRoofPlots,
  makeDefaultRoom, petTypeObj, plantTypeObj, roofPlantObj
} from './config.js';
import {
  buyDecorItem, clearRoofPlot, clearRoomDecor, displayFloorNum, esc,
  feedRoofBirds, genId, getUnlockStats, getUnlockStatus, harvestRoofPlot,
  hasAffordableShopItem, isFloorEnabled, plantRoofPlot, playDing, saveConfig,
  store, waterPlant, waterRoofPlot
} from './store.js';

const STRIP_PLANTS = new Set(['monstera']);
const plantCropCache = new Map();

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function playWaterSound() {
  if (!store.config.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    [520, 680, 860, 1120].forEach((f, i) => {
      const t = ac.currentTime + i * 0.085;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.78, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.32, t + 0.09);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.15);
    });
  } catch {}
}

export function playWarmthSound() {
  if (!store.config.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    [392, 493.88, 587.33].forEach((f, i) => {
      const t = ac.currentTime + i * 0.1;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.45);
    });
  } catch {}
}

export function playBirdSound() {
  if (!store.config.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    [
      { start: 0.02, f1: 2100, f2: 3300, f3: 2500, dur: 0.13 },
      { start: 0.19, f1: 2400, f2: 3650, f3: 2800, dur: 0.14 },
      { start: 0.37, f1: 2200, f2: 3400, f3: 3000, dur: 0.11 }
    ].forEach((c) => {
      const t = ac.currentTime + c.start;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(c.f1, t);
      osc.frequency.exponentialRampToValueAtTime(c.f2, t + c.dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(c.f3, t + c.dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + c.dur);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(t); osc.stop(t + c.dur + 0.02);
    });
  } catch {}
}

function ensureFxStyle() {
  if (document.getElementById('layerDayFxStyle')) return;
  const st = document.createElement('style');
  st.id = 'layerDayFxStyle';
  st.textContent = `
    .stage-fx-layer { position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:60; border-radius:inherit; }
    .stage-fx-glow { position:absolute; inset:0; animation: fxGlowFade 1.45s ease-out forwards; }
    .stage-fx-glow.water { background: radial-gradient(circle at 50% 55%, rgba(108,196,255,0.48), transparent 70%); }
    .stage-fx-glow.warmth { background: radial-gradient(circle at 50% 45%, rgba(255,212,112,0.58), rgba(255,236,178,0.22) 55%, transparent 78%); }
    .stage-fx-glow.bird { background: radial-gradient(circle at 70% 28%, rgba(255,214,102,0.45), transparent 68%); }
    .stage-fx-glow.harvest { background: radial-gradient(circle at 50% 45%, rgba(255,222,120,0.54), transparent 70%); }
    .stage-fx-glow.plane { background: radial-gradient(circle at 55% 40%, rgba(182,226,255,0.42), transparent 72%); }
    .fx-part { position:absolute; font-size:1.85rem; will-change:transform,opacity; filter: drop-shadow(0 3px 5px rgba(0,0,0,0.2)); }
    .fx-drop { animation: fxDropAnim 1.1s cubic-bezier(0.22,0.8,0.36,1) forwards; }
    .fx-rise { animation: fxRiseAnim 1.35s ease-out forwards; }
    .fx-bird { animation: fxBirdAnim 1.45s ease-out forwards; }
    .fx-plane { animation: fxPlaneAnim 1.45s cubic-bezier(0.18,0.75,0.32,1) forwards; font-size:2.1rem; }
    .fx-banner-pill {
      position:absolute; left:50%; top:24%; transform:translateX(-50%);
      padding:7px 14px; border-radius:999px; font-size:0.86rem; font-weight:900;
      background: rgba(255,252,244,0.96); color:#3D322A; border:2px solid #C89B58;
      box-shadow: 0 6px 18px rgba(47,41,35,0.22); white-space:nowrap;
      animation: fxBannerPop 1.6s ease-out forwards;
    }
    .fx-banner-pill.water { border-color:#4A8AC4; color:#1E4E79; background:rgba(240,248,255,0.96); }
    .fx-banner-pill.warmth { border-color:#D8983E; color:#7E4B0C; background:rgba(255,248,230,0.97); }
    .fx-squish { animation: fxPotSquish 0.55s ease-out; }
    @keyframes fxPotSquish {
      0% { transform: scale(1, 1); }
      30% { transform: scale(1.16, 0.84); }
      65% { transform: scale(0.94, 1.08); }
      100% { transform: scale(1, 1); }
    }
    @keyframes fxGlowFade { 0% { opacity:0; } 22% { opacity:1; } 100% { opacity:0; } }
    @keyframes fxBannerPop {
      0% { opacity:0; transform:translate(-50%, 14px) scale(0.85); }
      18% { opacity:1; transform:translate(-50%, 0) scale(1.03); }
      78% { opacity:1; transform:translate(-50%, -6px) scale(1); }
      100% { opacity:0; transform:translate(-50%, -22px) scale(0.95); }
    }
    @keyframes fxDropAnim {
      0% { opacity:0; transform: translate(-50%, -44px) scale(0.65); }
      20% { opacity:1; transform: translate(-50%, -8px) scale(1.22); }
      82% { opacity:1; transform: translate(-50%, 56px) scale(1); }
      100% { opacity:0; transform: translate(-50%, 74px) scale(0.5); }
    }
    @keyframes fxRiseAnim {
      0% { opacity:0; transform: translate(-50%, 18px) scale(0.55); }
      25% { opacity:1; transform: translate(-50%, -14px) scale(1.22); }
      100% { opacity:0; transform: translate(-50%, -74px) scale(0.85); }
    }
    @keyframes fxBirdAnim {
      0% { opacity:0; transform: translate(-44px, 24px) scale(0.7) rotate(-8deg); }
      30% { opacity:1; transform: translate(0, -6px) scale(1.2) rotate(4deg); }
      68% { opacity:1; transform: translate(34px, -24px) scale(1.1) rotate(-5deg); }
      100% { opacity:0; transform: translate(66px, -48px) scale(0.85) rotate(6deg); }
    }
    @keyframes fxPlaneAnim {
      0% { opacity:0; transform: translate(-50%, 40px) scale(0.75) rotate(-18deg); }
      18% { opacity:1; transform: translate(-20%, 10px) scale(1.15) rotate(-12deg); }
      100% { opacity:0; transform: translate(140px, -110px) scale(0.85) rotate(12deg); }
    }
  `;
  document.head.appendChild(st);
}

export function spawnStageFx(kind, targetPos = null, customLabel = '') {
  ensureFxStyle();
  const stage = document.querySelector('#soloRoomStage')
    || document.querySelector('.roof-living-stage')
    || document.querySelector('.iso-stage')
    || document.querySelector('.room-atmos-hero')
    || document.querySelector('#appMain');
  if (!stage) return;

  const computedPos = getComputedStyle(stage).position;
  if (computedPos === 'static') stage.style.position = 'relative';

  if (kind === 'water') {
    const pot = stage.querySelector('.solo-pot-btn, .roof-plot-spot.planted');
    if (pot) {
      pot.classList.remove('fx-squish');
      void pot.offsetWidth;
      pot.classList.add('fx-squish');
    }
  }

  const layer = document.createElement('div');
  layer.className = 'stage-fx-layer';
  const glow = document.createElement('div');
  glow.className = `stage-fx-glow ${kind}`;
  layer.appendChild(glow);

  const cx = targetPos?.x ?? 50;
  const cy = targetPos?.y ?? 48;

  const bannerText = customLabel || (
    kind === 'water' ? '💧 물 톡! 화분이 쑥쑥 자라요'
      : kind === 'warmth' ? '🕯️ 온기 +1 · 집이 더 튼튼해졌어요'
        : kind === 'plane' ? '✈️ 걱정을 창밖으로 멀리 날렸어요'
          : kind === 'harvest' ? '✨ 꽃·열매 수확! 반짝반짝'
            : ''
  );
  if (bannerText) {
    const pill = document.createElement('div');
    pill.className = `fx-banner-pill ${kind}`;
    pill.textContent = bannerText;
    layer.appendChild(pill);
  }

  const items = kind === 'water'
    ? (targetPos
      ? [
          { emo: '💧', cls: 'fx-drop', x: cx - 7, y: Math.max(8, cy - 22), d: 0 },
          { emo: '💧', cls: 'fx-drop', x: cx, y: Math.max(6, cy - 26), d: 0.08 },
          { emo: '💧', cls: 'fx-drop', x: cx + 7, y: Math.max(8, cy - 22), d: 0.14 },
          { emo: '✨', cls: 'fx-rise', x: cx - 4, y: cy, d: 0.2 },
          { emo: '🌱', cls: 'fx-rise', x: cx + 4, y: cy + 2, d: 0.26 }
        ]
      : [
          { emo: '💧', cls: 'fx-drop', x: 22, y: 20, d: 0 },
          { emo: '💧', cls: 'fx-drop', x: 40, y: 16, d: 0.07 },
          { emo: '💧', cls: 'fx-drop', x: 54, y: 14, d: 0.13 },
          { emo: '💧', cls: 'fx-drop', x: 70, y: 18, d: 0.19 },
          { emo: '✨', cls: 'fx-rise', x: 44, y: 48, d: 0.2 },
          { emo: '🌿', cls: 'fx-rise', x: 58, y: 48, d: 0.26 }
        ])
    : kind === 'warmth'
      ? [
          { emo: '🕯️', cls: 'fx-rise', x: 26, y: 58, d: 0 },
          { emo: '✨', cls: 'fx-rise', x: 42, y: 50, d: 0.08 },
          { emo: '💛', cls: 'fx-rise', x: 54, y: 44, d: 0.15 },
          { emo: '✨', cls: 'fx-rise', x: 68, y: 52, d: 0.22 },
          { emo: '☀️', cls: 'fx-rise', x: 78, y: 40, d: 0.28 }
        ]
      : kind === 'plane'
        ? [
            { emo: '✈️', cls: 'fx-plane', x: 38, y: 56, d: 0 },
            { emo: '☁️', cls: 'fx-rise', x: 58, y: 42, d: 0.14 },
            { emo: '✨', cls: 'fx-rise', x: 70, y: 30, d: 0.24 }
          ]
        : kind === 'harvest'
          ? [
              { emo: '✨', cls: 'fx-rise', x: cx - 10, y: cy, d: 0 },
              { emo: '✦', cls: 'fx-rise', x: cx, y: cy - 6, d: 0.08 },
              { emo: '🌸', cls: 'fx-rise', x: cx + 10, y: cy, d: 0.14 },
              { emo: '💛', cls: 'fx-rise', x: cx, y: cy + 4, d: 0.2 }
            ]
          : [
              { emo: '🌱', cls: 'fx-drop', x: 68, y: 24, d: 0 },
              { emo: '🌱', cls: 'fx-drop', x: 76, y: 28, d: 0.08 },
              { emo: '🐦', cls: 'fx-bird', x: 46, y: 34, d: 0.05 },
              { emo: '🕊️', cls: 'fx-bird', x: 64, y: 28, d: 0.16 },
              { emo: '🎵', cls: 'fx-rise', x: 72, y: 24, d: 0.22 },
              { emo: '✨', cls: 'fx-rise', x: 78, y: 20, d: 0.28 }
            ];

  items.forEach((p) => {
    const sp = document.createElement('span');
    sp.className = `fx-part ${p.cls}`;
    sp.textContent = p.emo;
    sp.style.left = `${p.x}%`;
    sp.style.top = `${p.y}%`;
    sp.style.animationDelay = `${p.d}s`;
    layer.appendChild(sp);
  });

  stage.appendChild(layer);
  setTimeout(() => layer.remove(), 1750);
}

function cropPlantStage(img, idx, forceStrip) {
  const nw = img.naturalWidth || 0;
  const nh = img.naturalHeight || 0;
  if (!nw || !nh) return '';
  const ratio = nw / nh;
  const cols = (forceStrip || ratio >= 2.2) ? 4 : (ratio <= 0.45 ? 1 : 2);
  const rows = cols === 4 ? 1 : (cols === 1 ? 4 : 2);
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const cw = Math.floor(nw / cols);
  const ch = Math.floor(nh / rows);

  const tmp = document.createElement('canvas');
  tmp.width = cw; tmp.height = ch;
  const tctx = tmp.getContext('2d');
  tctx.drawImage(img, col * cw, row * ch, cw, ch, 0, 0, cw, ch);

  const imgData = tctx.getImageData(0, 0, cw, ch);
  const d = imgData.data;
  const padX = Math.max(2, Math.floor(cw * 0.025));
  const padY = Math.max(2, Math.floor(ch * 0.02));
  let minX = cw, minY = ch, maxX = -1, maxY = -1;

  for (let y = padY; y < ch - padY; y++) {
    for (let x = padX; x < cw - padX; x++) {
      const i = (y * cw + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a < 24 || (r > 246 && g > 246 && b > 246)) {
        d[i + 3] = 0;
      } else {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  tctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) return tmp.toDataURL('image/png');
  const margin = 4;
  const bx = Math.max(0, minX - margin);
  const by = Math.max(0, minY - margin);
  const bw = Math.min(cw - bx, maxX - minX + margin * 2);
  const bh = Math.min(ch - by, maxY - minY + margin * 2);

  const out = document.createElement('canvas');
  out.width = bw; out.height = bh;
  out.getContext('2d').drawImage(tmp, bx, by, bw, bh, 0, 0, bw, bh);
  return out.toDataURL('image/png');
}

export function renderPlantSpriteHtml(plantTypeId, water = 0) {
  const pt = plantTypeObj(plantTypeId || 'monstera');
  const st = getPlantStage(water);
  const idx = Math.max(0, Math.min(3, st.stage - 1));
  const mode = STRIP_PLANTS.has(pt.id) ? 'strip' : 'grid';
  return `<div class="plant-sprite-box" data-plant-file="${pt.file}" data-plant-alt="${pt.altFile || ''}" data-plant-idx="${idx}" data-plant-mode="${mode}" title="${esc(pt.ko)} (${st.ko})"></div>`;
}

export function hydratePlantSprites(root = document) {
  root.querySelectorAll('.plant-sprite-box[data-plant-file]').forEach((el) => {
    const file = el.dataset.plantFile;
    const alt = el.dataset.plantAlt;
    const idx = Number(el.dataset.plantIdx || 0);
    const forceStrip = el.dataset.plantMode === 'strip';
    const key = `${file}#${idx}`;

    const setImg = (url) => {
      el.style.backgroundImage = '';
      el.innerHTML = `<img class="plant-crop-img" src="${url}" alt="화분" draggable="false" />`;
    };
    const setFallbackCss = (src) => {
      el.innerHTML = '';
      el.style.backgroundImage = `url("${src}")`;
      if (forceStrip) {
        el.style.backgroundSize = '400% 100%';
        el.style.backgroundPosition = `${idx * 33.333}% 100%`;
      } else {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        el.style.backgroundSize = '200% 200%';
        el.style.backgroundPosition = `${col * 100}% ${row * 100}%`;
      }
    };

    if (plantCropCache.has(key)) { setImg(plantCropCache.get(key)); return; }

    const loadSrc = (fname, isRetry) => {
      const probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = () => {
        try {
          const cropped = cropPlantStage(probe, idx, forceStrip);
          if (cropped) { plantCropCache.set(key, cropped); setImg(cropped); return; }
        } catch {}
        setFallbackCss(assetUrl(fname));
      };
      probe.onerror = () => {
        if (!isRetry && alt && alt !== fname) loadSrc(alt, true);
        else el.innerHTML = '<span style="font-size:2.1rem;">🪴</span>';
      };
      probe.src = assetUrl(fname);
    };
    loadSrc(file, false);
  });
}

function getRoom(floorId) {
  if (!Array.isArray(store.decor.rooms[floorId]?.placed)) {
    store.decor.rooms[floorId] = makeDefaultRoom(floorId);
  }
  return store.decor.rooms[floorId];
}

function ensureObjSizeFields(obj) {
  const sc = clamp(Number(obj.scale || 1), 0.4, 2.2);
  obj.wScale = clamp(Number(obj.wScale ?? sc), 0.4, 2.2);
  obj.hScale = clamp(Number(obj.hScale ?? sc), 0.4, 2.2);
  obj.lockRatio = obj.lockRatio !== false;
  obj.x = clamp(Number(obj.x ?? 50), 5, 95);
  obj.y = clamp(Number(obj.y ?? 16), 0, 80);
  return obj;
}

function getObjMeta(obj, floorId) {
  if (obj.kind === 'plant') {
    const pl = store.decor.plants[floorId] || { type: obj.itemId || 'monstera', water: 0 };
    const pt = plantTypeObj(pl.type);
    const st = getPlantStage(pl.water);
    return { name: `${pt.ko} (${st.ko})`, baseW: 15, anim: 'breath', plant: pl };
  }
  if (obj.kind === 'pet') {
    const p = petTypeObj(obj.itemId);
    return { name: p.ko, baseW: p.baseW || 13, file: p.file, icon: p.icon, anim: 'breath', pet: p };
  }
  const it = itemObj(obj.itemId);
  return it
    ? { name: it.ko, baseW: it.baseW || 18, file: it.file, icon: it.icon, anim: it.anim || '' }
    : { name: '꾸미기 소품', baseW: 16, file: '', icon: '🛋️', anim: '' };
}

function computeObjBox(obj, meta) {
  ensureObjSizeFields(obj);
  const baseW = meta.baseW || 18;
  const wPct = Math.round(clamp(baseW * obj.wScale, 7, 68) * 10) / 10;
  const hPct = Math.round(clamp(baseW * 1.45 * obj.hScale, 10, 88) * 10) / 10;
  return { wPct, hPct };
}

function renderItemCard(it, kind, fid, owned, placedCount, stats, inShop) {
  const ul = getUnlockStatus(it, stats);
  const locked = !owned && !ul.unlocked;
  const canAfford = !owned && !locked && (store.decor.coins || 0) >= it.price;
  let btnHtml = '';

  if (owned) {
    if (kind === 'pet') {
      btnHtml = `<button class="btn ${placedCount ? 'btn-soft' : 'btn-primary'} btn-sm" data-toggle-pet="${fid}:${it.id}" type="button">${placedCount ? '쉬게 하기' : '방에 초대'}</button>`;
    } else {
      btnHtml = `<button class="btn btn-primary btn-sm" data-add-item="${fid}:${it.id}" type="button">${placedCount ? `하나 더 놓기 (${placedCount})` : '방에 놓기'}</button>`;
    }
  } else if (locked) {
    btnHtml = `
      <div class="unlock-req">🔒 ${esc(ul.label)} (${ul.cur}/${ul.need})</div>
      <button class="btn btn-soft btn-sm" data-locked-info="${esc(ul.label)} (${ul.cur}/${ul.need})" type="button">열리는 조건</button>`;
  } else {
    btnHtml = `<button class="btn ${canAfford ? 'btn-primary sparkle-btn' : 'btn-soft'} btn-sm" data-buy-item="${kind}:${it.id}" type="button">✦ ${it.price} 열기</button>`;
  }

  return `
    <div class="item-card ${owned ? 'owned' : ''} ${locked ? 'locked' : ''} ${inShop && canAfford ? 'buy-ready' : ''}">
      ${locked ? `<span class="lock-badge">🔒 잠김</span>` : ''}
      <div class="item-thumb"><img src="${assetUrl(it.file)}" alt="${esc(it.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.4rem>${it.icon}</span>';" /></div>
      <div class="row-title" style="font-size:0.86rem;">${esc(it.ko)}</div>
      ${btnHtml}
    </div>`;
}

export function openShopModal(ctx, mode, onRerender, toast) {
  const modal = document.getElementById('shopModal');
  const body = document.getElementById('shopBody');
  const titleEl = document.getElementById('shopModalTitle');
  if (!modal || !body) return;

  let shopMode = mode === 'pet' ? 'pet' : 'indoor';
  let cat = 'all';
  let season = getCurrentSeason();
  let showAllOpen = false;
  let showLocked = false;

  function draw() {
    const stats = getUnlockStats();
    const coins = store.decor.coins || 0;
    titleEl.textContent = `🏪 꾸미기 상점 (✦ ${coins})`;

    const modeTabs = `
      <div class="seg">
        <button class="seg-btn ${shopMode === 'indoor' ? 'active' : ''}" data-smode="indoor" type="button">🛋️ 실내 가구·소품</button>
        <button class="seg-btn ${shopMode === 'pet' ? 'active' : ''}" data-smode="pet" type="button">🐾 반려동물</button>
      </div>`;

    let openList = [];
    let lockedList = [];
    let kind = 'item';
    let filterHtml = '';

    if (shopMode === 'pet') {
      kind = 'pet';
      openList = PET_TYPES.filter((p) => !store.decor.unlockedPets.includes(p.id) && getUnlockStatus(p, stats).unlocked);
      lockedList = PET_TYPES.filter((p) => !store.decor.unlockedPets.includes(p.id) && !getUnlockStatus(p, stats).unlocked);
    } else {
      kind = 'item';
      const fFn = (it) => (cat === 'all' || it.zone === cat) && (season === 'all' || it.season === season || it.season === 'all');
      openList = DECOR_ITEMS.filter((it) => !store.decor.unlockedItems.includes(it.id) && getUnlockStatus(it, stats).unlocked && fFn(it));
      lockedList = DECOR_ITEMS.filter((it) => !store.decor.unlockedItems.includes(it.id) && !getUnlockStatus(it, stats).unlocked && fFn(it));
      filterHtml = `
        <div class="chip-bar">
          ${DECOR_CATS.map((c) => `<button class="chip ${cat === c.id ? 'active' : ''}" data-scat="${c.id}" type="button">${esc(c.ko)}</button>`).join('')}
        </div>
        <div class="chip-bar">
          ${SEASONS.map((s) => `<button class="chip ${season === s.id ? 'active' : ''}" data-sseason="${s.id}" type="button">${s.icon} ${s.ko}</button>`).join('')}
        </div>`;
    }

    const visibleOpen = showAllOpen ? openList : openList.slice(0, 4);
    const hiddenOpenCnt = Math.max(0, openList.length - visibleOpen.length);

    body.innerHTML = `
      ${modeTabs}
      ${filterHtml}
      <div class="shop-sec-head">
        <span>✨ 지금 열 수 있는 소품</span>
        <span>${openList.length}종</span>
      </div>
      <div class="catalog-grid">
        ${visibleOpen.length
          ? visibleOpen.map((it) => renderItemCard(it, kind, ctx.decorFloor || '1F', false, 0, stats, true)).join('')
          : `<div class="empty" style="grid-column:1/-1;">지금 열 수 있는 소품을 모두 모았어요!</div>`}
      </div>
      ${openList.length > 4 ? `
        <button class="expand-toggle-btn" id="shopExpandOpenBtn" type="button">
          ${showAllOpen ? '▲ 간단히 보기 (4개만)' : `▼ 나머지 더 보기 (+${hiddenOpenCnt}종)`}
        </button>` : ''}

      <button class="lock-toggle-btn" id="shopToggleLockedBtn" type="button">
        <span>🔒 잠긴 소품 (${lockedList.length}종) · 조건 채우면 열려요</span>
        <span>${showLocked ? '▲ 접기' : '▼ 보기'}</span>
      </button>
      ${showLocked ? `
        <div class="catalog-grid">
          ${lockedList.length
            ? lockedList.map((it) => renderItemCard(it, kind, ctx.decorFloor || '1F', false, 0, stats, true)).join('')
            : `<div class="empty" style="grid-column:1/-1;">모든 소품의 잠금이 풀렸어요!</div>`}
        </div>` : ''}
    `;

    body.querySelectorAll('[data-smode]').forEach((b) => { b.onclick = () => { shopMode = b.dataset.smode; showAllOpen = false; showLocked = false; draw(); }; });
    body.querySelectorAll('[data-scat]').forEach((b) => { b.onclick = () => { cat = b.dataset.scat; showAllOpen = false; draw(); }; });
    body.querySelectorAll('[data-sseason]').forEach((b) => { b.onclick = () => { season = b.dataset.sseason; showAllOpen = false; draw(); }; });
    body.querySelector('#shopExpandOpenBtn')?.addEventListener('click', () => { showAllOpen = !showAllOpen; draw(); });
    body.querySelector('#shopToggleLockedBtn')?.addEventListener('click', () => { showLocked = !showLocked; draw(); });
    body.querySelectorAll('[data-locked-info]').forEach((b) => {
      b.onclick = () => toast(`🔒 ${b.dataset.lockedInfo} 달성(또는 오늘의 선물)으로 열려요!`);
    });
    body.querySelectorAll('[data-buy-item]').forEach((b) => {
      b.onclick = () => {
        const [k, id] = b.dataset.buyItem.split(':');
        const res = buyDecorItem(k, id);
        if (res.ok) {
          toast('새 소품을 열었어요! [내 보관함]에 담겼어요 ✦');
          onRerender();
          draw();
        } else if (res.reason === 'locked') {
          toast(`🔒 ${res.req}을 먼저 채워 주세요!`);
        } else {
          toast('별빛 코인이 조금 부족해요. 하루 기록을 남겨 모아보세요!');
        }
      };
    });
  }

  draw();
  modal.classList.add('open');
}

function renderLivingRooftopCard(ctx) {
  const rf = store.decor.rooftop || { water: 0, birdVisits: 0, plots: makeDefaultRoofPlots(), harvested: 0 };
  if (!Array.isArray(rf.plots) || rf.plots.length !== 5) rf.plots = makeDefaultRoofPlots();
  const waterDrops = store.decor.waterDrops || 0;
  const seeds = store.decor.seeds || 0;
  const anyFlower = rf.plots.some((p) => p && p.growth >= 2);
  const anyReady = rf.plots.some((p) => p && p.growth >= 3);
  const showBirdA = (rf.birdVisits || 0) > 0 || anyFlower;
  const showBirdB = (rf.birdVisits || 0) >= 2 || anyReady;
  const selSlot = typeof ctx.selectedRoofSlot === 'number' ? ctx.selectedRoofSlot : null;
  const selPlotData = selSlot !== null ? rf.plots[selSlot] : null;
  const selMeta = selSlot !== null ? ROOF_PLOTS[selSlot] : null;
  const dragSeedObj = roofPlantObj(ctx.dragSeedId || 'tulip');

  const plotButtonsHtml = ROOF_PLOTS.map((p) => {
    const slot = rf.plots[p.idx];
    if (!slot) {
      return `
        <button class="roof-plot-spot" data-roof-slot="${p.idx}" style="left:${p.left}%;bottom:${p.bottom}%;" type="button" title="${esc(p.label)}에 심기">
          <span class="roof-plot-emo">➕</span>
          <span class="roof-plot-lbl">심기</span>
        </button>`;
    }
    const pl = roofPlantObj(slot.plantId);
    const g = Math.max(0, Math.min(3, Number(slot.growth || 0)));
    const ready = g >= 3;
    return `
      <button class="roof-plot-spot planted ${ready ? 'ready-harvest' : ''}"
              data-roof-slot="${p.idx}"
              style="left:${p.left}%;bottom:${p.bottom}%;"
              type="button"
              title="${esc(pl.ko)} · ${esc(pl.stageNames[g])}">
        <span class="roof-plot-emo">${pl.stages[g]}</span>
        <span class="roof-plot-lbl">${ready ? '✨ 수확!' : pl.stageNames[g]}</span>
      </button>`;
  }).join('');

  return `
    <section class="card" style="padding:10px 11px;">
      <div class="roof-living-stage" id="roofLivingStage">
        <img class="room-bg-img" src="${assetUrl('roof_bg.png')}" alt="옥상 텃밭"
             onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${assetUrl('room_rf_rooftop.png')}';}" />
        ${plotButtonsHtml}
        ${showBirdA ? `<span class="roof-bird-roam bird-a" aria-hidden="true">🐦</span>` : ''}
        ${showBirdB ? `<span class="roof-bird-roam bird-b" aria-hidden="true">🕊️</span>` : ''}
      </div>

      <div class="roof-drag-tray">
        <button class="roof-drag-pill" data-roof-drag="seed" data-seed-id="${dragSeedObj.id}" type="button" title="화분 안으로 끌어 심기">
          ${dragSeedObj.icon} ${esc(dragSeedObj.ko)} 끌어 심기
        </button>
        <button class="roof-drag-pill water-pill" data-roof-drag="water" type="button" title="화분 위로 끌어 물 주기">
          💧 물 끌어 주기 (${waterDrops})
        </button>
        <button class="btn btn-soft btn-sm" style="margin-left:auto;padding:3px 8px;font-size:0.74rem;" data-cycle-drag-seed="1" type="button">씨앗 바꾸기 ↻</button>
      </div>

      <div class="decor-action-bar" style="grid-template-columns:repeat(2,1fr);margin-top:7px;">
        <button class="btn btn-primary ${waterDrops > 0 ? 'sparkle-btn' : ''}" data-water-plant="RF" type="button">💧 전체 물 주기 (${waterDrops})</button>
        <button class="btn btn-soft ${seeds > 0 ? 'sparkle-btn' : ''}" data-feed-birds="1" type="button">🌱 새 모이 주기 (${seeds})</button>
      </div>

      <div class="row-sub" style="margin-top:6px;text-align:center;">
        💧 물 주기 <b>${rf.water || 0}회</b> · 🐦 새 방문 <b>${rf.birdVisits || 0}회</b> · 🧺 수확 <b>${rf.harvested || 0}회</b>
      </div>
      <div class="row-sub" style="margin-top:2px;text-align:center;font-size:0.74rem;">
        💡 위 씨앗·물을 화분으로 끌어 놓거나, 화분을 톡 눌러 골라 심고 키워보세요!
      </div>

      ${selMeta ? `
        <div class="decor-panel-box" style="margin-top:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
            <span style="font-size:0.84rem;font-weight:900;">🪴 ${esc(selMeta.label)} ${selPlotData ? `(${esc(roofPlantObj(selPlotData.plantId).ko)} · ${selPlotData.growth + 1}/4단계)` : '· 무엇을 심을까요?'}</span>
            <div style="display:flex;gap:4px;">
              ${selPlotData && selPlotData.growth < 3 ? `<button class="btn btn-primary btn-sm" style="padding:3px 8px;" data-water-roof-slot="${selSlot}" type="button">💧 물 주기</button>` : ''}
              ${selPlotData ? `<button class="btn btn-danger btn-sm" style="padding:3px 7px;" data-clear-roof-slot="${selSlot}" type="button">비우기</button>` : ''}
              <button class="btn btn-soft btn-sm" style="padding:3px 7px;" data-close-roof-picker="1" type="button">닫기</button>
            </div>
          </div>
          <div class="tag-pick">
            ${ROOF_PLANTS.map((pl) => `
              <button class="tag-btn ${selPlotData?.plantId === pl.id ? 'selected' : ''}" data-plant-roof="${selSlot}:${pl.id}" type="button">
                ${pl.icon} ${esc(pl.ko)}
              </button>`).join('')}
          </div>
        </div>` : ''}
    </section>`;
}

export function renderDecorView(ctx, { isFloorMode = false } = {}) {
  if (isFloorMode) return renderLivingRooftopCard(ctx);

  const enabledIndoor = FLOOR_ORDER.filter((id) => id !== 'RF' && isFloorEnabled(id));
  const fallbackFid = enabledIndoor.includes('2F') ? '2F' : (enabledIndoor[0] || '1F');
  const fid = enabledIndoor.includes(ctx.decorFloor) ? ctx.decorFloor : fallbackFid;
  ctx.decorFloor = fid;

  const floorChips = enabledIndoor.map((id) => {
    const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
    const dNum = displayFloorNum(id);
    return `<button class="chip ${id === fid ? 'active' : ''}" data-decor-floor="${id}" type="button">${dNum} ${esc(lbl.name)}</button>`;
  }).join('');

  const room = getRoom(fid);
  const stats = getUnlockStats();
  const selObj = room.placed.find((o) => o.id === ctx.selectedObjId) || null;
  if (selObj) ensureObjSizeFields(selObj);
  const selMeta = selObj ? getObjMeta(selObj, fid) : null;
  const shopReady = hasAffordableShopItem();

  const placedHtml = room.placed.map((obj) => {
    const meta = getObjMeta(obj, fid);
    const { wPct, hPct } = computeObjBox(obj, meta);
    const rot = Number(obj.rot || 0);
    const animCls = meta.anim ? `anim-${meta.anim}` : '';
    const stretched = Math.abs((obj.wScale || 1) - (obj.hScale || 1)) > 0.03;
    const inner = obj.kind === 'plant'
      ? renderPlantSpriteHtml(meta.plant.type, meta.plant.water)
      : `<img class="${stretched ? 'free-stretch' : ''}" src="${assetUrl(meta.file)}" alt="${esc(meta.name)}" draggable="false" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.3rem>${meta.icon}</span>';" />`;
    return `
      <div class="free-obj ${ctx.selectedObjId === obj.id ? 'selected' : ''} ${animCls}"
           data-obj-id="${obj.id}"
           style="left:${obj.x}%;bottom:${obj.y}%;width:${wPct}%;height:${hPct}%;z-index:${obj.z || 3};">
        <div class="obj-inner" style="transform:scaleX(${obj.flip ? -1 : 1}) rotate(${rot}deg);">${inner}</div>
      </div>`;
  }).join('');

  const emptyCueHtml = room.placed.length === 0
    ? `<div class="empty-room-cue">👇 아래 <b>[내 보관함]</b>에서 소품을 눌러 방에 놓아보세요!</div>`
    : '';

  const helpBoxHtml = ctx.showDecorHelp ? `
    <div class="decor-help-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b>💡 방 꾸미기 쉬운 사용법</b>
        <button class="btn btn-soft btn-sm" style="padding:2px 8px;" data-toggle-decor-help="1" type="button">닫기</button>
      </div>
      <div>• 아래 <b>[내 보관함]</b>에서 소품을 누르면 방에 놓여요.</div>
      <div>• 소품을 <b>손가락으로 끌어 옮기고</b>, 톡 누르면 가로·세로 크기와 방향을 바꿀 수 있어요.</div>
      <div>• 새 소품은 <b>[🏪 상점 열기]</b>에서 코인으로 열 수 있어요.</div>
    </div>` : '';

  const avgScale = selObj ? ((selObj.wScale + selObj.hScale) / 2).toFixed(2) : '1.00';
  const toolbarHtml = selObj ? `
    <div class="obj-toolbar v37-size-toolbar">
      <div class="obj-name-row">
        <span class="obj-name">선택됨: ${esc(selMeta.name)} <span class="rot-pill">${Number(selObj.rot || 0)}°</span></span>
        <label class="lock-ratio-lbl">
          <input type="checkbox" data-obj-lock="${fid}:${selObj.id}" ${selObj.lockRatio ? 'checked' : ''} />
          비율 고정 🔒
        </label>
      </div>

      <div class="deco-sliders-grid">
        <label class="deco-slider-row">
          <span>전체 크기</span>
          <input type="range" min="0.4" max="2.2" step="0.05" value="${avgScale}" data-obj-slider="${fid}:${selObj.id}:scale" />
          <em data-slider-val="scale">${Math.round(Number(avgScale) * 100)}%</em>
        </label>
        <label class="deco-slider-row">
          <span>가로 넓이</span>
          <input type="range" min="0.4" max="2.2" step="0.05" value="${selObj.wScale.toFixed(2)}" data-obj-slider="${fid}:${selObj.id}:w" />
          <em data-slider-val="w">${Math.round(selObj.wScale * 100)}%</em>
        </label>
        <label class="deco-slider-row">
          <span>세로 높이</span>
          <input type="range" min="0.4" max="2.2" step="0.05" value="${selObj.hScale.toFixed(2)}" data-obj-slider="${fid}:${selObj.id}:h" />
          <em data-slider-val="h">${Math.round(selObj.hScale * 100)}%</em>
        </label>
      </div>

      <div class="obj-btn-row">
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:left" type="button" title="왼쪽 조금 이동">←</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:up" type="button" title="위 조금 이동">↑</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:down" type="button" title="아래 조금 이동">↓</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:right" type="button" title="오른쪽 조금 이동">→</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:rotL" type="button">↺ -5°</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:rot0" type="button">0°</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:rotR" type="button">↻ +5°</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:flip" type="button">↔ 뒤집기</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:back" type="button">뒤로</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:front" type="button">앞으로</button>
        <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:resetSize" type="button">↺ 원래 크기</button>
        ${selObj.kind === 'plant' ? `<button class="btn btn-primary btn-sm" data-water-plant="${fid}" type="button">💧 물 주기</button>` : ''}
        <button class="btn btn-danger btn-sm" data-obj-op="${fid}:${selObj.id}:remove" type="button">치우기</button>
      </div>
    </div>` : '';

  const waterReady = (store.decor.waterDrops || 0) > 0;
  const moodId = room.mood || store.config.houseMood || 'french_wood';
  const mood = HOUSE_MOODS.find((m) => m.id === moodId) || HOUSE_MOODS[0];
  const fMeta = FLOOR_MAP[fid];
  const bgMode = room.bgMode || 'wide';
  const useHeroBg = (bgMode === 'hero' && Boolean(fMeta?.roomImg)) || (bgMode === 'alt' && Boolean(fMeta?.altRoomImg));
  const stageBgSrc = bgMode === 'alt' && fMeta?.altRoomImg
    ? fMeta.altRoomImg
    : (bgMode === 'hero' && fMeta?.roomImg ? fMeta.roomImg : 'room_bg_wide.png');
  const bgBtnLabel = bgMode === 'wide'
    ? '🖼️ 방 그림'
    : (bgMode === 'hero' && fMeta?.altRoomImg ? '💻 서재 그림' : '🪵 빈 방');
  const darkWall = mood.id === 'night_cottage' && !useHeroBg;

  const selCat = ctx.decorCat || 'all';
  const plant = store.decor.plants[fid] || { type: 'monstera', water: 0 };
  const plantSt = getPlantStage(plant.water);
  const hasPlantInRoom = room.placed.some((o) => o.kind === 'plant');

  const ownedPets = PET_TYPES.filter((p) => store.decor.unlockedPets.includes(p.id));
  const ownedItems = DECOR_ITEMS.filter((it) => store.decor.unlockedItems.includes(it.id) && (selCat === 'all' || it.zone === selCat));
  const visItems = ctx.bagExpanded ? ownedItems : ownedItems.slice(0, 4);
  const hideItemCnt = Math.max(0, ownedItems.length - visItems.length);
  const bagCats = [...DECOR_CATS, { id: 'pet', ko: `🐾 반려동물 (${ownedPets.length})` }];

  return `
    ${helpBoxHtml}
    <section class="card" style="padding:11px 12px;">
      <div class="chip-bar" style="margin-bottom:8px;">${floorChips}</div>

      <div class="iso-stage ${darkWall ? 'dark-wall' : ''}" data-stage-floor="${fid}" style="background:${mood.wall};margin-bottom:0;">
        <img class="room-bg-img" src="${assetUrl(stageBgSrc)}" alt="방 배경"
             onerror="const s=Number(this.dataset.fb||0);if(s===0){this.dataset.fb='1';this.src='${assetUrl('Room_bg_wide.png')}';}else if(s===1){this.dataset.fb='2';this.src='${assetUrl('room_bg_iso.png')}';}else if(s===2){this.dataset.fb='3';this.src='${assetUrl('room_bg_luxury.png')}';}" />
        ${useHeroBg ? '' : `<div class="room-tint" style="background:${mood.tint};"></div>`}
        ${placedHtml}
        ${emptyCueHtml}
      </div>
      ${toolbarHtml}

      <div class="decor-action-bar" style="grid-template-columns:repeat(3,1fr);">
        <button class="btn btn-soft" data-toggle-bgmode="${fid}" type="button">${bgBtnLabel}</button>
        <button class="btn ${ctx.showPlantPanel ? 'btn-primary' : 'btn-soft'} ${waterReady && !ctx.showPlantPanel ? 'sparkle-btn' : ''}" data-toggle-plant-panel="1" type="button">🪴 화분·분위기</button>
        <button class="btn btn-danger" data-clear-room="${fid}" type="button">🧹 다 치우기</button>
      </div>

      ${ctx.showPlantPanel ? `
        <div class="decor-panel-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
            <span style="font-size:0.86rem;font-weight:900;">🪴 자라는 화분 (${plantSt.icon} ${plantSt.ko} · ${plant.water}💧)</span>
            <div style="display:flex;gap:5px;">
              ${hasPlantInRoom ? '' : `<button class="btn btn-soft btn-sm" data-add-plant="${fid}" type="button">+ 방에 놓기</button>`}
              <button class="btn btn-primary btn-sm ${waterReady ? 'sparkle-btn' : ''}" data-water-plant="${fid}" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
            </div>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label>화분 종류</label>
              <select class="input" data-plant-type="${fid}">
                ${PLANT_TYPES.map((p) => `<option value="${p.id}" ${plant.type === p.id ? 'selected' : ''}>${esc(p.ko)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>이 방 분위기</label>
              <select class="input" data-room-mood="${fid}">
                ${HOUSE_MOODS.map((m) => `<option value="${m.id}" ${moodId === m.id ? 'selected' : ''}>${esc(m.ko)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>` : ''}
    </section>

    <section class="card">
      <div class="card-head" style="margin-bottom:8px;">
        <div class="card-title">
          <img class="title-ico" src="${assetUrl('icon_itembox.png')}" alt="" onerror="this.style.display='none';" />
          내 보관함 (${store.decor.unlockedItems.length + ownedPets.length})
        </div>
        <button class="shop-launch-btn ${shopReady ? 'sparkle-btn' : ''}" data-open-shop="${selCat === 'pet' ? 'pet' : 'indoor'}" type="button">
          <img src="${assetUrl('icon_shop.png')}" alt="" onerror="this.style.display='none';" />
          <span>상점 열기</span>
        </button>
      </div>

      <div class="chip-bar" style="margin-bottom:10px;">
        ${bagCats.map((c) => `<button class="chip ${selCat === c.id ? 'active' : ''}" data-decor-cat="${c.id}" type="button">${esc(c.ko)}</button>`).join('')}
      </div>

      ${selCat === 'pet' ? `
        <div class="catalog-grid">
          ${ownedPets.map((p) => {
            const placed = room.placed.some((o) => o.kind === 'pet' && o.itemId === p.id) ? 1 : 0;
            return renderItemCard(p, 'pet', fid, true, placed, stats, false);
          }).join('')}
        </div>` : `
        <div class="catalog-grid">
          ${visItems.length ? visItems.map((it) => {
            const cnt = room.placed.filter((o) => o.kind === 'item' && o.itemId === it.id).length;
            return renderItemCard(it, 'item', fid, true, cnt, stats, false);
          }).join('') : `<div class="empty" style="grid-column:1/-1;">이 분류에 가진 소품이 없어요. 위 [상점 열기]에서 골라보세요!</div>`}
        </div>
        ${ownedItems.length > 4 ? `
          <button class="expand-toggle-btn" data-toggle-bag-expand="1" type="button">
            ${ctx.bagExpanded ? '▲ 간단히 보기 (4개만)' : `▼ 내 소품 모두 보기 (+${hideItemCnt}개)`}
          </button>` : ''}`}
    </section>
  `;
}

export function bindDecorSliders(root, ctx, rerender) {
  root.querySelectorAll('[data-obj-lock]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const [fid, oid] = cb.dataset.objLock.split(':');
      const obj = getRoom(fid).placed.find((o) => o.id === oid);
      if (!obj) return;
      obj.lockRatio = cb.checked;
      saveConfig({ immediate: true });
    });
  });

  root.querySelectorAll('[data-obj-slider]').forEach((inp) => {
    const [fid, oid, kind] = inp.dataset.objSlider.split(':');
    const applyLive = () => {
      const room = getRoom(fid);
      const obj = room.placed.find((o) => o.id === oid);
      if (!obj) return;
      ensureObjSizeFields(obj);
      const val = clamp(parseFloat(inp.value) || 1, 0.4, 2.2);

      if (kind === 'scale') {
        obj.scale = val;
        obj.wScale = val;
        obj.hScale = val;
      } else if (kind === 'w') {
        obj.wScale = val;
        if (obj.lockRatio) { obj.hScale = val; obj.scale = val; }
      } else if (kind === 'h') {
        obj.hScale = val;
        if (obj.lockRatio) { obj.wScale = val; obj.scale = val; }
      }

      const avg = (obj.wScale + obj.hScale) / 2;
      const syncInput = (k, num) => {
        const el = root.querySelector(`[data-obj-slider="${fid}:${oid}:${k}"]`);
        if (el && el !== inp) el.value = num.toFixed(2);
        const lbl = root.querySelector(`[data-slider-val="${k}"]`);
        if (lbl) lbl.textContent = `${Math.round(num * 100)}%`;
      };
      syncInput('scale', avg);
      syncInput('w', obj.wScale);
      syncInput('h', obj.hScale);

      const domObj = root.querySelector(`.free-obj[data-obj-id="${oid}"]`);
      if (domObj) {
        const meta = getObjMeta(obj, fid);
        const { wPct, hPct } = computeObjBox(obj, meta);
        domObj.style.width = `${wPct}%`;
        domObj.style.height = `${hPct}%`;
        const img = domObj.querySelector('img');
        if (img) img.classList.toggle('free-stretch', Math.abs(obj.wScale - obj.hScale) > 0.03);
      }
    };

    inp.addEventListener('input', applyLive);
    inp.addEventListener('change', () => {
      applyLive();
      saveConfig({ immediate: true });
    });
  });
}

export function bindRoofDrag(root, ctx, rerender, toast) {
  const stage = root.querySelector('#roofLivingStage');
  if (!stage) return;
  const pills = root.querySelectorAll('.roof-drag-pill[data-roof-drag]');
  if (!pills.length) return;

  pills.forEach((pill) => {
    pill.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const dragKind = pill.dataset.roofDrag;
      const seedId = pill.dataset.seedId || ctx.dragSeedId || 'tulip';
      const plObj = roofPlantObj(seedId);
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;
      let hoveredEl = null;

      const ghost = document.createElement('div');
      ghost.className = 'roof-drag-ghost';
      ghost.textContent = dragKind === 'water' ? '💧' : plObj.icon;
      ghost.style.left = `${startX}px`;
      ghost.style.top = `${startY}px`;
      ghost.style.opacity = '0';
      document.body.appendChild(ghost);

      try { pill.setPointerCapture(e.pointerId); } catch {}

      const findPlotAt = (cx, cy) => {
        const spots = stage.querySelectorAll('.roof-plot-spot[data-roof-slot]');
        let best = null;
        let bestDist = 56;
        spots.forEach((sp) => {
          const r = sp.getBoundingClientRect();
          const mx = r.left + r.width / 2;
          const my = r.top + r.height / 2;
          const d = Math.hypot(cx - mx, cy - my);
          if (d < bestDist) { bestDist = d; best = sp; }
        });
        return best;
      };

      const onMove = (ev) => {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
          moved = true;
          ghost.style.opacity = '1';
        }
        if (!moved) return;
        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;
        const hit = findPlotAt(ev.clientX, ev.clientY);
        if (hoveredEl && hoveredEl !== hit) hoveredEl.classList.remove('drop-hover');
        hoveredEl = hit;
        if (hoveredEl) hoveredEl.classList.add('drop-hover');
      };

      const onEnd = (ev) => {
        pill.removeEventListener('pointermove', onMove);
        pill.removeEventListener('pointerup', onEnd);
        pill.removeEventListener('pointercancel', onEnd);
        try { pill.releasePointerCapture(ev.pointerId); } catch {}
        if (hoveredEl) hoveredEl.classList.remove('drop-hover');
        ghost.remove();

        if (!moved) {
          if (dragKind === 'seed') toast('👆 이 씨앗을 손가락으로 끌어 위 화분 안에 놓아보세요!');
          else toast('👆 물방울을 끌어 화분 위에 놓거나 아래 [전체 물 주기]를 눌러보세요!');
          return;
        }

        const hit = findPlotAt(ev.clientX, ev.clientY);
        if (!hit) { toast('나무 화분 흙 안으로 쏙 넣어주세요!'); return; }
        const slotIdx = Number(hit.dataset.roofSlot);
        const plotMeta = ROOF_PLOTS[slotIdx];
        const fxPos = plotMeta ? { x: plotMeta.left, y: 100 - plotMeta.bottom } : null;

        if (dragKind === 'seed') {
          const pl = plantRoofPlot(slotIdx, seedId);
          if (pl) {
            toast(`${pl.icon} ${plotMeta.label}에 ${pl.ko}을(를) 심었어요!`);
            ctx.selectedRoofSlot = null;
            rerender();
            spawnStageFx('harvest', fxPos, `🌱 ${pl.ko} 심기 완료!`);
          }
        } else if (dragKind === 'water') {
          const res = waterRoofPlot(slotIdx);
          if (res.ok) {
            playWaterSound();
            rerender();
            spawnStageFx('water', fxPos, `💧 ${res.plant.ko} 물 주기 (${res.growth + 1}/4단계)`);
          } else if (res.reason === 'no_water') {
            toast('물방울이 없어요. 오늘 1가지 기록이나 건강방 체크로 모아보세요!');
          } else if (res.reason === 'empty') {
            toast('빈 화분이에요! 먼저 씨앗을 끌어 심어보세요.');
          } else if (res.reason === 'max') {
            toast('이미 다 자랐어요! 화분을 톡 눌러 수확(+20✦)해 보세요!');
          }
        }
      };

      pill.addEventListener('pointermove', onMove);
      pill.addEventListener('pointerup', onEnd);
      pill.addEventListener('pointercancel', onEnd);
    });
  });
}

export function bindDecorDrag(root, ctx, rerender, toast) {
  bindRoofDrag(root, ctx, rerender, toast);
  bindDecorSliders(root, ctx, rerender);

  const stage = root.querySelector('.iso-stage[data-stage-floor]');
  if (!stage) return;
  const fid = stage.dataset.stageFloor;
  const room = getRoom(fid);

  stage.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.free-obj[data-obj-id]');
    if (!el) {
      if (ctx.selectedObjId) { ctx.selectedObjId = ''; rerender(); }
      return;
    }
    const obj = room.placed.find((o) => o.id === el.dataset.objId);
    if (!obj) return;

    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = obj.x;
    const origY = obj.y;
    let moved = false;

    try { el.setPointerCapture(e.pointerId); } catch {}

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      const nx = clamp(origX + (dx / rect.width) * 100, 5, 95);
      const ny = clamp(origY - (dy / rect.height) * 100, 0, 80);
      obj.x = Math.round(nx * 10) / 10;
      obj.y = Math.round(ny * 10) / 10;
      el.style.left = `${obj.x}%`;
      el.style.bottom = `${obj.y}%`;
    };

    const onEnd = (ev) => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onEnd);
      el.removeEventListener('pointercancel', onEnd);
      try { el.releasePointerCapture(ev.pointerId); } catch {}
      ctx.selectedObjId = obj.id;
      if (moved) {
        saveConfig({ immediate: true });
      } else if (obj.kind === 'pet') {
        const p = petTypeObj(obj.itemId);
        toast(`${p.icon} ${p.ko}: "${p.msg}"`);
      }
      rerender();
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onEnd);
    el.addEventListener('pointercancel', onEnd);
  });
}

export function handleDecorAction(e, ctx, rerender, toast) {
  const t = e.target.closest('[data-roof-slot],[data-plant-roof],[data-water-roof-slot],[data-clear-roof-slot],[data-close-roof-picker],[data-cycle-drag-seed],[data-decor-floor],[data-toggle-decor-help],[data-toggle-plant-panel],[data-toggle-bag-expand],[data-open-shop],[data-decor-cat],[data-add-item],[data-add-plant],[data-obj-op],[data-water-plant],[data-feed-birds],[data-toggle-pet],[data-clear-room],[data-toggle-bgmode]');
  if (!t) return false;

  if (t.dataset.cycleDragSeed) {
    const idx = ROOF_PLANTS.findIndex((p) => p.id === (ctx.dragSeedId || 'tulip'));
    const next = ROOF_PLANTS[(idx + 1) % ROOF_PLANTS.length];
    ctx.dragSeedId = next.id;
    toast(`${next.icon} ${next.ko} 씨앗을 들었어요! 화분으로 끌어 심어보세요.`);
    rerender(); return true;
  }

  if (t.dataset.roofSlot !== undefined) {
    const idx = Number(t.dataset.roofSlot);
    const rf = store.decor.rooftop || {};
    const slot = rf.plots?.[idx];
    if (slot && slot.growth >= 3) {
      const pMeta = ROOF_PLOTS[idx];
      harvestRoofPlot(idx);
      ctx.selectedRoofSlot = null;
      rerender();
      spawnStageFx('harvest', pMeta ? { x: pMeta.left, y: 100 - pMeta.bottom } : null);
      return true;
    }
    ctx.selectedRoofSlot = ctx.selectedRoofSlot === idx ? null : idx;
    rerender(); return true;
  }
  if (t.dataset.plantRoof) {
    const [sIdx, plantId] = t.dataset.plantRoof.split(':');
    const idx = Number(sIdx);
    const pMeta = ROOF_PLOTS[idx];
    const pl = plantRoofPlot(idx, plantId);
    ctx.dragSeedId = plantId;
    if (pl) toast(`${pl.icon} ${pl.ko}을(를) 심었어요! 물을 주며 키워보세요.`);
    ctx.selectedRoofSlot = null;
    rerender();
    spawnStageFx('harvest', pMeta ? { x: pMeta.left, y: 100 - pMeta.bottom } : null, `🌱 ${pl.ko} 심기!`);
    return true;
  }
  if (t.dataset.waterRoofSlot !== undefined) {
    const idx = Number(t.dataset.waterRoofSlot);
    const pMeta = ROOF_PLOTS[idx];
    const res = waterRoofPlot(idx);
    if (res.ok) {
      playWaterSound();
      rerender();
      spawnStageFx('water', pMeta ? { x: pMeta.left, y: 100 - pMeta.bottom } : null, `💧 ${res.plant.ko} 물 톡! (${res.growth + 1}/4단계)`);
    } else if (res.reason === 'no_water') {
      toast('물방울이 없어요. 오늘 1가지 기록이나 건강방 체크로 모아보세요!');
    } else if (res.reason === 'max') {
      toast('이미 다 자랐어요! 화분을 톡 눌러 수확해 보세요!');
    }
    return true;
  }
  if (t.dataset.clearRoofSlot !== undefined) {
    clearRoofPlot(Number(t.dataset.clearRoofSlot));
    ctx.selectedRoofSlot = null;
    toast('화분을 비웠어요.');
    rerender(); return true;
  }
  if (t.dataset.closeRoofPicker) { ctx.selectedRoofSlot = null; rerender(); return true; }

  if (t.dataset.decorFloor) { ctx.decorFloor = t.dataset.decorFloor; ctx.selectedObjId = ''; ctx.bagExpanded = false; rerender(); return true; }
  if (t.dataset.toggleDecorHelp) { ctx.showDecorHelp = !ctx.showDecorHelp; rerender(); return true; }
  if (t.dataset.togglePlantPanel) { ctx.showPlantPanel = !ctx.showPlantPanel; rerender(); return true; }
  if (t.dataset.toggleBagExpand) { ctx.bagExpanded = !ctx.bagExpanded; rerender(); return true; }
  if (t.dataset.openShop) { openShopModal(ctx, t.dataset.openShop, rerender, toast); return true; }
  if (t.dataset.decorCat) { ctx.decorCat = t.dataset.decorCat; ctx.bagExpanded = false; rerender(); return true; }

  if (t.dataset.toggleBgmode) {
    const fid = t.dataset.toggleBgmode;
    const room = getRoom(fid);
    const hasAlt = Boolean(FLOOR_MAP[fid]?.altRoomImg);
    if (room.bgMode === 'wide' || !room.bgMode) room.bgMode = 'hero';
    else if (room.bgMode === 'hero' && hasAlt) room.bgMode = 'alt';
    else room.bgMode = 'wide';
    saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.addItem) {
    const [fid, itemId] = t.dataset.addItem.split(':');
    const it = itemObj(itemId); if (!it) return true;
    const room = getRoom(fid);
    const pos = it.zone === 'wall' ? { x: 58, y: 50, z: 2 }
      : it.zone === 'rug' ? { x: 50, y: 4, z: 1 }
      : it.zone === 'lamp' ? { x: 42, y: 18, z: 5 }
      : it.zone === 'large' ? { x: 26, y: 18, z: 2 }
      : it.zone === 'sub' ? { x: 74, y: 17, z: 3 }
      : { x: 48 + (room.placed.length % 3) * 6, y: 10 + (room.placed.length % 2) * 5, z: 4 };
    const newObj = { id: genId('ob'), kind: 'item', itemId, x: pos.x, y: pos.y, scale: 1.0, wScale: 1.0, hScale: 1.0, lockRatio: true, flip: false, rot: 0, z: pos.z };
    room.placed.push(newObj);
    ctx.selectedObjId = newObj.id;
    playDing(); saveConfig({ immediate: true }); rerender();
    toast(`${it.ko}을(를) 방에 놓았어요! 끌어 옮겨보세요.`);
    return true;
  }

  if (t.dataset.addPlant) {
    const fid = t.dataset.addPlant;
    const room = getRoom(fid);
    if (!store.decor.plants[fid]) store.decor.plants[fid] = { type: 'monstera', water: 0 };
    const plObj = { id: genId('pl'), kind: 'plant', itemId: store.decor.plants[fid].type, x: 16, y: 16, scale: 0.95, wScale: 0.95, hScale: 0.95, lockRatio: true, flip: false, rot: 0, z: 5 };
    room.placed.push(plObj);
    ctx.selectedObjId = plObj.id;
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.objOp) {
    const [fid, oid, op] = t.dataset.objOp.split(':');
    const room = getRoom(fid);
    const obj = room.placed.find((o) => o.id === oid);
    if (!obj) return true;
    ensureObjSizeFields(obj);
    if (op === 'left') obj.x = clamp(obj.x - 2, 5, 95);
    else if (op === 'right') obj.x = clamp(obj.x + 2, 5, 95);
    else if (op === 'up') obj.y = clamp(obj.y + 2, 0, 80);
    else if (op === 'down') obj.y = clamp(obj.y - 2, 0, 80);
    else if (op === 'resetSize') { obj.scale = 1; obj.wScale = 1; obj.hScale = 1; obj.lockRatio = true; }
    else if (op === 'rotL') obj.rot = Math.max(-25, Number(obj.rot || 0) - 5);
    else if (op === 'rotR') obj.rot = Math.min(25, Number(obj.rot || 0) + 5);
    else if (op === 'rot0') obj.rot = 0;
    else if (op === 'flip') obj.flip = !obj.flip;
    else if (op === 'back') obj.z = Math.max(1, (obj.z || 3) - 1);
    else if (op === 'front') obj.z = Math.min(20, (obj.z || 3) + 1);
    else if (op === 'remove') { room.placed = room.placed.filter((o) => o.id !== oid); ctx.selectedObjId = ''; }
    saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.togglePet) {
    const [fid, pid] = t.dataset.togglePet.split(':');
    const room = getRoom(fid);
    const exists = room.placed.find((o) => o.kind === 'pet' && o.itemId === pid);
    if (exists) {
      room.placed = room.placed.filter((o) => o.id !== exists.id);
      if (ctx.selectedObjId === exists.id) ctx.selectedObjId = '';
    } else {
      const po = { id: genId('pt'), kind: 'pet', itemId: pid, x: 62, y: 7, scale: 0.9, wScale: 0.9, hScale: 0.9, lockRatio: true, flip: false, rot: 0, z: 7 };
      room.placed.push(po);
      ctx.selectedObjId = po.id;
    }
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.clearRoom) {
    const fid = t.dataset.clearRoom;
    if (confirm(`${displayFloorNum(fid)} 공간에 놓인 소품을 모두 치울까요?`)) {
      clearRoomDecor(fid); ctx.selectedObjId = ''; toast('깨끗하게 비웠어요!'); rerender();
    }
    return true;
  }

  if (t.dataset.waterPlant) {
    const res = waterPlant(t.dataset.waterPlant);
    if (!res) toast('물방울이 없어요. 오늘 1가지 기록이나 건강방 체크로 모아보세요!');
    else if (res !== 'empty' && res !== 'ready') {
      playWaterSound();
      rerender();
      spawnStageFx('water');
    }
    return true;
  }

  if (t.dataset.feedBirds) {
    if (!feedRoofBirds()) toast('씨앗이 없어요. 살림·아이·알뜰·공부·취미방 습관을 체크해 보세요!');
    else { playBirdSound(); rerender(); spawnStageFx('bird'); }
    return true;
  }

  return false;
}
