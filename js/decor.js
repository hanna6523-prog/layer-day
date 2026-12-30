import {
  ASSET_BASE, DECOR_CATS, DECOR_ITEMS, FLOOR_MAP, FLOOR_ORDER, HOUSE_MOODS, PET_TYPES,
  PLANT_TYPES, ROOF_ITEMS, SEASONS, floorLabel, getCurrentSeason, getPlantStage, itemObj,
  makeDefaultRoom, petTypeObj, plantTypeObj, roofItemObj
} from './config.js';
import {
  buyDecorItem, clearRoomDecor, displayFloorNum, esc, feedRoofBirds, genId, getUnlockStats,
  getUnlockStatus, hasAffordableShopItem, isFloorEnabled, playDing, saveConfig, store, waterPlant
} from './store.js';

const STRIP_PLANTS = new Set(['monstera']);
const plantCropCache = new Map();

// ===== 물 주기 / 새 모이 효과음 =====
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
    .stage-fx-layer { position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:40; }
    .stage-fx-glow { position:absolute; inset:0; animation: fxGlowFade 0.9s ease-out forwards; }
    .stage-fx-glow.water { background: radial-gradient(circle at 50% 55%, rgba(110,196,255,0.42), transparent 68%); }
    .stage-fx-glow.bird { background: radial-gradient(circle at 55% 45%, rgba(255,214,102,0.42), transparent 68%); }
    .fx-part { position:absolute; font-size:1.7rem; will-change:transform,opacity; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.18)); }
    .fx-drop { animation: fxDropAnim 1.15s cubic-bezier(0.22,0.8,0.36,1) forwards; }
    .fx-rise { animation: fxRiseAnim 1.25s ease-out forwards; }
    .fx-bird { animation: fxBirdAnim 1.45s ease-out forwards; }
    @keyframes fxGlowFade { 0% { opacity:0; } 25% { opacity:1; } 100% { opacity:0; } }
    @keyframes fxDropAnim {
      0% { opacity:0; transform: translate(-50%, -32px) scale(0.6); }
      20% { opacity:1; transform: translate(-50%, 0) scale(1.15); }
      85% { opacity:1; transform: translate(-50%, 66px) scale(0.95); }
      100% { opacity:0; transform: translate(-50%, 88px) scale(0.5); }
    }
    @keyframes fxRiseAnim {
      0% { opacity:0; transform: translate(-50%, 16px) scale(0.5); }
      25% { opacity:1; transform: translate(-50%, -12px) scale(1.2); }
      100% { opacity:0; transform: translate(-50%, -70px) scale(0.85); }
    }
    @keyframes fxBirdAnim {
      0% { opacity:0; transform: translate(-40px, 24px) scale(0.7) rotate(-8deg); }
      25% { opacity:1; transform: translate(0, -6px) scale(1.2) rotate(4deg); }
      65% { opacity:1; transform: translate(38px, -30px) scale(1.1) rotate(-6deg); }
      100% { opacity:0; transform: translate(78px, -62px) scale(0.85) rotate(6deg); }
    }
  `;
  document.head.appendChild(st);
}

export function spawnStageFx(kind) {
  ensureFxStyle();
  const stage = document.querySelector('.iso-stage') || document.querySelector('#appMain');
  if (!stage) return;
  const layer = document.createElement('div');
  layer.className = 'stage-fx-layer';
  const glow = document.createElement('div');
  glow.className = `stage-fx-glow ${kind}`;
  layer.appendChild(glow);

  const items = kind === 'water'
    ? [
        { emo: '💧', cls: 'fx-drop', x: 24, y: 18, d: 0 },
        { emo: '💧', cls: 'fx-drop', x: 42, y: 12, d: 0.08 },
        { emo: '💧', cls: 'fx-drop', x: 58, y: 16, d: 0.14 },
        { emo: '💧', cls: 'fx-drop', x: 74, y: 20, d: 0.2 },
        { emo: '✨', cls: 'fx-rise', x: 34, y: 58, d: 0.12 },
        { emo: '🌿', cls: 'fx-rise', x: 50, y: 62, d: 0.18 },
        { emo: '✨', cls: 'fx-rise', x: 66, y: 56, d: 0.24 }
      ]
    : [
        { emo: '🌱', cls: 'fx-drop', x: 38, y: 34, d: 0 },
        { emo: '🌱', cls: 'fx-drop', x: 56, y: 38, d: 0.08 },
        { emo: '🐦', cls: 'fx-bird', x: 26, y: 46, d: 0.05 },
        { emo: '🐦', cls: 'fx-bird', x: 52, y: 38, d: 0.16 },
        { emo: '🎵', cls: 'fx-rise', x: 44, y: 42, d: 0.22 },
        { emo: '✨', cls: 'fx-rise', x: 68, y: 36, d: 0.28 },
        { emo: '💛', cls: 'fx-rise', x: 60, y: 50, d: 0.34 }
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
  setTimeout(() => layer.remove(), 1700);
}

// ===== 화분 스프라이트 정밀 크롭 =====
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
        setFallbackCss(ASSET_BASE + fname);
      };
      probe.onerror = () => {
        if (!isRetry && alt && alt !== fname) loadSrc(alt, true);
        else el.innerHTML = '<span style="font-size:2.1rem;">🪴</span>';
      };
      probe.src = ASSET_BASE + fname;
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
  if (obj.kind === 'roof') {
    const r = roofItemObj(obj.itemId);
    return r
      ? { name: r.ko, baseW: r.baseW || 22, file: r.file, icon: r.icon, anim: 'breath' }
      : { name: '정원 아이템', baseW: 20, file: '', icon: '🌻', anim: '' };
  }
  const it = itemObj(obj.itemId);
  return it
    ? { name: it.ko, baseW: it.baseW || 18, file: it.file, icon: it.icon, anim: it.anim || '' }
    : { name: '꾸미기 아이템', baseW: 16, file: '', icon: '🛋️', anim: '' };
}

function decorTutorialHtml() {
  if (store.config.showDecorTut === false) {
    return `<div style="display:flex;justify-content:flex-end;margin-bottom:8px;">
      <button class="btn btn-soft btn-sm" data-toggle-decor-tut="1" type="button">💡 꾸미기 안내 보기</button>
    </div>`;
  }
  return `
    <div class="decor-tut-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b>💡 방·옥상 꾸미기 3단계 안내</b>
        <button class="btn btn-soft btn-sm" data-toggle-decor-tut="1" type="button" style="padding:3px 8px;">접기</button>
      </div>
      <div>1) 아래 <b>[내 아이템함]</b>에서 보유한 아이템을 눌러 방에 놓아보세요.</div>
      <div>2) 놓인 아이템을 <b>손가락으로 끌어 자유 이동</b>하고, 톡 누르면 <b>크기 · 기울기(↺/↻) · 반전 · 앞뒤</b>를 조절해요.</div>
      <div>3) 새 아이템은 아이템함 안의 <b>[🏪 상점 열기]</b>에서 별빛 코인으로 열 수 있어요!</div>
    </div>`;
}

function renderItemCard(it, kind, fid, owned, placedCount, stats, inShop) {
  const ul = getUnlockStatus(it, stats);
  const locked = !owned && !ul.unlocked;
  const canAfford = !owned && !locked && (store.decor.coins || 0) >= it.price;
  let btnHtml = '';

  if (owned) {
    if (kind === 'pet') {
      btnHtml = `<button class="btn ${placedCount ? 'btn-soft' : 'btn-primary'} btn-sm" data-toggle-pet="${fid}:${it.id}" type="button">${placedCount ? '쉬게 하기' : '방에 초대'}</button>`;
    } else if (kind === 'roof') {
      btnHtml = `<button class="btn btn-primary btn-sm" data-add-roof="${it.id}" type="button">${placedCount ? `하나 더 놓기 (${placedCount})` : '정원에 놓기'}</button>`;
    } else {
      btnHtml = `<button class="btn btn-primary btn-sm" data-add-item="${fid}:${it.id}" type="button">${placedCount ? `하나 더 놓기 (${placedCount})` : '방에 놓기'}</button>`;
    }
  } else if (locked) {
    btnHtml = `
      <div class="unlock-req">🔒 ${esc(ul.label)} (${ul.cur}/${ul.need})</div>
      <button class="btn btn-soft btn-sm" data-locked-info="${esc(ul.label)} (${ul.cur}/${ul.need})" type="button">해금 조건</button>`;
  } else {
    btnHtml = `<button class="btn ${canAfford ? 'btn-primary sparkle-btn' : 'btn-soft'} btn-sm" data-buy-item="${kind}:${it.id}" type="button">✦ ${it.price} 열기</button>`;
  }

  return `
    <div class="item-card ${owned ? 'owned' : ''} ${locked ? 'locked' : ''} ${inShop && canAfford ? 'buy-ready' : ''}">
      ${locked ? `<span class="lock-badge">🔒 잠김</span>` : ''}
      <div class="item-thumb"><img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.3rem>${it.icon}</span>';" /></div>
      <div class="row-title" style="font-size:0.86rem;">${esc(it.ko)}</div>
      ${btnHtml}
    </div>`;
}

// ===== 전용 상점 모달 (최소 표시 4개 + 더 보기 · 잠긴 아이템 접힘/펼침) =====
export function openShopModal(ctx, mode, onRerender, toast) {
  const modal = document.getElementById('shopModal');
  const body = document.getElementById('shopBody');
  const titleEl = document.getElementById('shopModalTitle');
  if (!modal || !body) return;

  let shopMode = mode || (ctx.decorFloor === 'RF' ? 'roof' : 'indoor');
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
        <button class="seg-btn ${shopMode === 'indoor' ? 'active' : ''}" data-smode="indoor" type="button">🛋️ 실내 아이템</button>
        <button class="seg-btn ${shopMode === 'pet' ? 'active' : ''}" data-smode="pet" type="button">🐾 반려동물</button>
        <button class="seg-btn ${shopMode === 'roof' ? 'active' : ''}" data-smode="roof" type="button">🌻 옥상 정원</button>
      </div>`;

    let openList = [];
    let lockedList = [];
    let kind = 'item';
    let filterHtml = '';

    if (shopMode === 'roof') {
      kind = 'roof';
      openList = ROOF_ITEMS.filter(it => !store.decor.unlockedRoof.includes(it.id) && getUnlockStatus(it, stats).unlocked);
      lockedList = ROOF_ITEMS.filter(it => !store.decor.unlockedRoof.includes(it.id) && !getUnlockStatus(it, stats).unlocked);
    } else if (shopMode === 'pet') {
      kind = 'pet';
      openList = PET_TYPES.filter(p => !store.decor.unlockedPets.includes(p.id) && getUnlockStatus(p, stats).unlocked);
      lockedList = PET_TYPES.filter(p => !store.decor.unlockedPets.includes(p.id) && !getUnlockStatus(p, stats).unlocked);
    } else {
      kind = 'item';
      const fFn = (it) => (cat === 'all' || it.zone === cat) && (season === 'all' || it.season === season || it.season === 'all');
      openList = DECOR_ITEMS.filter(it => !store.decor.unlockedItems.includes(it.id) && getUnlockStatus(it, stats).unlocked && fFn(it));
      lockedList = DECOR_ITEMS.filter(it => !store.decor.unlockedItems.includes(it.id) && !getUnlockStatus(it, stats).unlocked && fFn(it));
      filterHtml = `
        <div class="chip-bar">
          ${DECOR_CATS.map(c => `<button class="chip ${cat === c.id ? 'active' : ''}" data-scat="${c.id}" type="button">${esc(c.ko)}</button>`).join('')}
        </div>
        <div class="chip-bar">
          ${SEASONS.map(s => `<button class="chip ${season === s.id ? 'active' : ''}" data-sseason="${s.id}" type="button">${s.icon} ${s.ko}</button>`).join('')}
        </div>`;
    }

    const visibleOpen = showAllOpen ? openList : openList.slice(0, 4);
    const hiddenOpenCnt = Math.max(0, openList.length - visibleOpen.length);

    body.innerHTML = `
      ${modeTabs}
      ${filterHtml}
      <div class="shop-sec-head">
        <span>✨ 지금 열 수 있는 아이템</span>
        <span>${openList.length}종</span>
      </div>
      <div class="catalog-grid">
        ${visibleOpen.length
          ? visibleOpen.map(it => renderItemCard(it, kind, ctx.decorFloor || '2F', false, 0, stats, true)).join('')
          : `<div class="empty" style="grid-column:1/-1;">지금 열 수 있는 아이템을 모두 모았어요!</div>`}
      </div>
      ${openList.length > 4 ? `
        <button class="expand-toggle-btn" id="shopExpandOpenBtn" type="button">
          ${showAllOpen ? '▲ 간단히 보기 (4개만)' : `▼ 나머지 아이템 더 보기 (+${hiddenOpenCnt}종)`}
        </button>` : ''}

      <button class="lock-toggle-btn" id="shopToggleLockedBtn" type="button">
        <span>🔒 잠긴 아이템 (${lockedList.length}종) · 조건 채우면 열려요</span>
        <span>${showLocked ? '▲ 접기' : '▼ 보기'}</span>
      </button>
      ${showLocked ? `
        <div class="catalog-grid">
          ${lockedList.length
            ? lockedList.map(it => renderItemCard(it, kind, ctx.decorFloor || '2F', false, 0, stats, true)).join('')
            : `<div class="empty" style="grid-column:1/-1;">모든 아이템의 잠금이 풀렸어요!</div>`}
        </div>` : ''}
    `;

    body.querySelectorAll('[data-smode]').forEach(b => b.onclick = () => { shopMode = b.dataset.smode; showAllOpen = false; showLocked = false; draw(); });
    body.querySelectorAll('[data-scat]').forEach(b => b.onclick = () => { cat = b.dataset.scat; showAllOpen = false; draw(); });
    body.querySelectorAll('[data-sseason]').forEach(b => b.onclick = () => { season = b.dataset.sseason; showAllOpen = false; draw(); });
    body.querySelector('#shopExpandOpenBtn')?.addEventListener('click', () => { showAllOpen = !showAllOpen; draw(); });
    body.querySelector('#shopToggleLockedBtn')?.addEventListener('click', () => { showLocked = !showLocked; draw(); });
    body.querySelectorAll('[data-locked-info]').forEach(b => b.onclick = () => {
      toast(`🔒 ${b.dataset.lockedInfo} 달성(또는 1F 선물 상자)으로 열려요!`);
    });
    body.querySelectorAll('[data-buy-item]').forEach(b => b.onclick = () => {
      const [k, id] = b.dataset.buyItem.split(':');
      const res = buyDecorItem(k, id);
      if (res.ok) {
        toast('새 아이템을 열었어요! 아래 [내 아이템함]에 담겼어요 ✦');
        onRerender();
        draw();
      } else if (res.reason === 'locked') {
        toast(`🔒 ${res.req}을 먼저 달성해 주세요!`);
      } else {
        toast('별빛 코인이 조금 부족해요. 습관을 체크해 모아보세요!');
      }
    });
  }

  draw();
  modal.classList.add('open');
}

export function renderDecorView(ctx, { isFloorMode = false } = {}) {
  const enabled = FLOOR_ORDER.filter(isFloorEnabled);
  const fid = isFloorMode ? 'RF' : (enabled.includes(ctx.decorFloor) ? ctx.decorFloor : '2F');
  if (!isFloorMode) ctx.decorFloor = fid;
  const isRoof = fid === 'RF';

  const floorChips = enabled.map(id => {
    const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
    const dNum = displayFloorNum(id);
    const attr = isFloorMode ? `data-go-floor="${id}"` : `data-decor-floor="${id}"`;
    return `<button class="chip ${id === fid ? 'active' : ''}" ${attr} type="button">${dNum} ${esc(lbl.name)}</button>`;
  }).join('');

  const room = getRoom(fid);
  const stats = getUnlockStats();
  const selObj = room.placed.find(o => o.id === ctx.selectedObjId) || null;
  const selMeta = selObj ? getObjMeta(selObj, fid) : null;
  const shopReady = hasAffordableShopItem();

  const placedHtml = room.placed.map(obj => {
    const meta = getObjMeta(obj, fid);
    const wPct = Math.max(8, Math.min(54, (meta.baseW || 18) * (obj.scale || 1)));
    const hPct = Math.round(wPct * 1.45);
    const rot = Number(obj.rot || 0);
    const animCls = meta.anim ? `anim-${meta.anim}` : '';
    const inner = obj.kind === 'plant'
      ? renderPlantSpriteHtml(meta.plant.type, meta.plant.water)
      : `<img src="${ASSET_BASE}${meta.file}" alt="${esc(meta.name)}" draggable="false" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.2rem>${meta.icon}</span>';" />`;
    return `
      <div class="free-obj ${ctx.selectedObjId === obj.id ? 'selected' : ''} ${animCls}"
           data-obj-id="${obj.id}"
           style="left:${obj.x}%;bottom:${obj.y}%;width:${wPct}%;height:${hPct}%;z-index:${obj.z || 3};">
        <div class="obj-inner" style="transform:scaleX(${obj.flip ? -1 : 1}) rotate(${rot}deg);">${inner}</div>
      </div>`;
  }).join('');

  const emptyCueHtml = room.placed.length === 0
    ? `<div class="empty-room-cue"><span class="finger-cue">👇 아래</span> <b>[내 아이템함]</b>에서 아이템을 눌러 놓아보세요!</div>`
    : '';

  const toolbarHtml = selObj ? `
    <div class="obj-toolbar">
      <div class="obj-name">선택됨: ${esc(selMeta.name)} <span class="rot-pill">기울기 ${Number(selObj.rot || 0)}°</span></div>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:smaller" type="button">작게</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:bigger" type="button">크게</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:rotL" type="button">↺ -5°</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:rot0" type="button">0°</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:rotR" type="button">↻ +5°</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:flip" type="button">↔ 반전</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:back" type="button">뒤로</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:front" type="button">앞으로</button>
      ${selObj.kind === 'plant' ? `<button class="btn btn-primary btn-sm" data-water-plant="${fid}" type="button">💧 물 주기</button>` : ''}
      <button class="btn btn-danger btn-sm" data-obj-op="${fid}:${selObj.id}:remove" type="button">치우기</button>
    </div>` : '';

  const waterReady = (store.decor.waterDrops || 0) > 0;
  const seedReady = (store.decor.seeds || 0) > 0;

  const backBarHtml = isFloorMode ? '' : `
    <div class="decor-back-bar">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" data-back-lobby="1" type="button">🏠 로비 첫 화면으로</button>
        ${ctx.prevFloor && ctx.prevFloor !== '1F' && isFloorEnabled(ctx.prevFloor)
          ? `<button class="btn btn-soft btn-sm" data-go-floor="${ctx.prevFloor}" type="button">← ${displayFloorNum(ctx.prevFloor)} ${esc(floorLabel(ctx.prevFloor, ctx.lang, store.config.devotionOn).name)}으로</button>`
          : ''}
      </div>
      <span class="pill pill-accent">방 꾸미기 중</span>
    </div>`;

  // ===== RF 옥상 정원 =====
  if (isRoof) {
    const rf = store.decor.rooftop || { water: 0, birdVisits: 0 };
    const useHeroBg = room.bgMode === 'hero';
    const bgFile = useHeroBg ? 'room_rf_rooftop.png' : 'roof_bg.png';
    const ownedRoof = ROOF_ITEMS.filter(it => store.decor.unlockedRoof.includes(it.id));
    const visRoof = ctx.bagExpanded ? ownedRoof : ownedRoof.slice(0, 4);
    const hideRoofCnt = Math.max(0, ownedRoof.length - visRoof.length);

    return `
      ${backBarHtml}
      <section class="card">
        <div class="card-head">
          <div class="card-title">🌻 RF 옥상 정원</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm ${waterReady ? 'sparkle-btn' : ''}" data-water-plant="RF" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
            <button class="btn btn-soft btn-sm ${seedReady ? 'sparkle-btn' : ''}" data-feed-birds="1" type="button">🌱 새 모이 (${store.decor.seeds || 0})</button>
            <button class="btn btn-soft btn-sm" data-toggle-bgmode="RF" type="button">${useHeroBg ? '🪵 빈 덱 보기' : '🌿 완성 정원 보기'}</button>
          </div>
        </div>
        <div class="chip-bar" style="margin-bottom:8px;">${floorChips}</div>
        ${decorTutorialHtml()}

        <div class="iso-stage" data-stage-floor="RF" style="background:#E8F2E4;">
          <img class="room-bg-img" src="${ASSET_BASE}${bgFile}" alt="옥상 정원 배경" onerror="this.onerror=null;this.src='${ASSET_BASE}roof_bg.png';" />
          ${placedHtml}
          ${emptyCueHtml}
        </div>
        ${toolbarHtml}

        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="row-sub">💧 누적 물 주기 <b>${rf.water || 0}회</b> · 🐦 놀러 온 새 친구 <b>${rf.birdVisits || 0}회</b></span>
          <button class="btn btn-danger btn-sm" data-clear-room="RF" type="button">🧹 정원 비우기</button>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div class="card-title">
            <img class="title-ico" src="${ASSET_BASE}icon_itembox.png" alt="" onerror="this.style.display='none';" />
            내 정원 아이템함 (${ownedRoof.length})
          </div>
          <button class="shop-launch-btn ${shopReady ? 'sparkle-btn' : ''}" data-open-shop="roof" type="button">
            <img src="${ASSET_BASE}icon_shop.png" alt="" onerror="this.style.display='none';" />
            <span>상점 열기</span>
          </button>
        </div>
        <div class="catalog-grid">
          ${visRoof.length ? visRoof.map(it => {
            const cnt = room.placed.filter(o => o.kind === 'roof' && o.itemId === it.id).length;
            return renderItemCard(it, 'roof', 'RF', true, cnt, stats, false);
          }).join('') : `<div class="empty" style="grid-column:1/-1;">보유한 정원 아이템이 없어요. 상점에서 열어보세요!</div>`}
        </div>
        ${ownedRoof.length > 4 ? `
          <button class="expand-toggle-btn" data-toggle-bag-expand="1" type="button">
            ${ctx.bagExpanded ? '▲ 간단히 보기 (4개만)' : `▼ 내 정원 아이템 모두 보기 (+${hideRoofCnt}개)`}
          </button>` : ''}
        <button class="shop-launch-card" data-open-shop="roof" type="button">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${ASSET_BASE}icon_shop.png" alt="" onerror="this.style.display='none';" />
            <div>
              <div class="row-title">🏪 옥상 정원 상점 들어가기</div>
              <div class="row-sub">새 정원 아이템을 열거나 🔒 잠긴 아이템 조건을 확인해요</div>
            </div>
          </div>
          <span class="pill pill-amber">열기 →</span>
        </button>
      </section>`;
  }

  // ===== 실내 방 (와이드 16:9 풀 화면) =====
  const moodId = room.mood || store.config.houseMood || 'french_wood';
  const mood = HOUSE_MOODS.find(m => m.id === moodId) || HOUSE_MOODS[0];
  const fMeta = FLOOR_MAP[fid];
  const bgMode = room.bgMode || 'wide';
  const useHeroBg = (bgMode === 'hero' && Boolean(fMeta?.roomImg)) || (bgMode === 'alt' && Boolean(fMeta?.altRoomImg));
  const stageBgSrc = bgMode === 'alt' && fMeta?.altRoomImg
    ? fMeta.altRoomImg
    : (bgMode === 'hero' && fMeta?.roomImg ? fMeta.roomImg : 'room_bg_wide.png');
  const bgBtnLabel = bgMode === 'wide'
    ? '🖼️ 완성 방 보기'
    : (bgMode === 'hero' && fMeta?.altRoomImg ? '💻 서재 예시 보기' : '🪵 빈 방 꾸미기');
  const darkWall = mood.id === 'night_cottage' && !useHeroBg;

  const selCat = ctx.decorCat || 'all';
  const selSeason = ctx.decorSeason || 'all';
  const plant = store.decor.plants[fid] || { type: 'monstera', water: 0 };
  const plantSt = getPlantStage(plant.water);
  const hasPlantInRoom = room.placed.some(o => o.kind === 'plant');

  const filterFn = (it) => (selCat === 'all' || it.zone === selCat) && (selSeason === 'all' || it.season === selSeason || it.season === 'all');
  const ownedItems = DECOR_ITEMS.filter(it => store.decor.unlockedItems.includes(it.id) && filterFn(it));
  const visItems = ctx.bagExpanded ? ownedItems : ownedItems.slice(0, 4);
  const hideItemCnt = Math.max(0, ownedItems.length - visItems.length);
  const ownedPets = PET_TYPES.filter(p => store.decor.unlockedPets.includes(p.id));
  const dNum = displayFloorNum(fid);

  return `
    ${backBarHtml}
    <section class="card">
      <div class="card-head">
        <div class="card-title">🛋️ ${dNum} ${esc(floorLabel(fid, ctx.lang, store.config.devotionOn).name)} 꾸미기</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${fMeta?.roomImg ? `<button class="btn btn-soft btn-sm" data-toggle-bgmode="${fid}" type="button">${bgBtnLabel}</button>` : ''}
          <button class="btn btn-soft btn-sm" data-auto-decor="${fid}" type="button">✨ 추천 배치</button>
          <button class="btn btn-soft btn-sm" data-season-preset="${fid}" type="button">${SEASONS.find(s => s.id === getCurrentSeason())?.icon || '✨'} 계절 맞춤</button>
          <button class="btn btn-danger btn-sm" data-clear-room="${fid}" type="button">🧹 비우기</button>
        </div>
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">${floorChips}</div>
      ${decorTutorialHtml()}

      <div class="iso-stage ${darkWall ? 'dark-wall' : ''}" data-stage-floor="${fid}" style="background:${mood.wall};">
        <img class="room-bg-img" src="${ASSET_BASE}${stageBgSrc}" alt="와이드 방 배경"
             onerror="const s=Number(this.dataset.fb||0);if(s===0){this.dataset.fb='1';this.src='${ASSET_BASE}room_bg_iso.png';}else if(s===1){this.dataset.fb='2';this.src='${ASSET_BASE}room_bg_luxury.png';}" />
        ${useHeroBg ? '' : `<div class="room-tint" style="background:${mood.tint};"></div>`}
        ${placedHtml}
        ${emptyCueHtml}
      </div>
      ${toolbarHtml}
    </section>

    <section class="card">
      <div class="card-head">
        <div class="card-title">🪴 자라는 화분 & 방 분위기</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${hasPlantInRoom ? '' : `<button class="btn btn-soft btn-sm" data-add-plant="${fid}" type="button">+ 화분 놓기</button>`}
          <button class="btn btn-primary btn-sm ${waterReady ? 'sparkle-btn' : ''}" data-water-plant="${fid}" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label>화분 종류 (${plantSt.icon} ${plantSt.ko} · ${plant.water}💧)</label>
          <select class="input" data-plant-type="${fid}">
            ${PLANT_TYPES.map(p => `<option value="${p.id}" ${plant.type === p.id ? 'selected' : ''}>${esc(p.ko)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>방 분위기</label>
          <select class="input" data-room-mood="${fid}">
            ${HOUSE_MOODS.map(m => `<option value="${m.id}" ${moodId === m.id ? 'selected' : ''}>${esc(m.ko)}</option>`).join('')}
          </select>
        </div>
      </div>
    </section>

    <!-- 맨 아래: 내가 가진 아이템만 깔끔히 정리된 [내 아이템함] + 여기서 [상점] 들어가기 -->
    <section class="card">
      <div class="card-head">
        <div class="card-title">
          <img class="title-ico" src="${ASSET_BASE}icon_itembox.png" alt="" onerror="this.style.display='none';" />
          내 아이템함 (보유 ${store.decor.unlockedItems.length + ownedPets.length}개)
        </div>
        <button class="shop-launch-btn ${shopReady ? 'sparkle-btn' : ''}" data-open-shop="indoor" type="button">
          <img src="${ASSET_BASE}icon_shop.png" alt="" onerror="this.style.display='none';" />
          <span>상점 열기</span>
        </button>
      </div>

      <div class="chip-bar" style="margin-bottom:6px;">
        ${DECOR_CATS.map(c => `<button class="chip ${selCat === c.id ? 'active' : ''}" data-decor-cat="${c.id}" type="button">${esc(c.ko)}</button>`).join('')}
      </div>
      <div class="chip-bar" style="margin-bottom:10px;">
        ${SEASONS.map(s => `<button class="chip ${selSeason === s.id ? 'active' : ''}" data-decor-season="${s.id}" type="button">${s.icon} ${s.ko}</button>`).join('')}
      </div>

      <div class="catalog-grid">
        ${visItems.length ? visItems.map(it => {
          const cnt = room.placed.filter(o => o.kind === 'item' && o.itemId === it.id).length;
          return renderItemCard(it, 'item', fid, true, cnt, stats, false);
        }).join('') : `<div class="empty" style="grid-column:1/-1;">이 분류에 보유한 아이템이 없어요. 아래 [상점]에서 열어보세요!</div>`}
      </div>
      ${ownedItems.length > 4 ? `
        <button class="expand-toggle-btn" data-toggle-bag-expand="1" type="button">
          ${ctx.bagExpanded ? '▲ 간단히 보기 (4개만)' : `▼ 내 아이템 모두 보기 (+${hideItemCnt}개)`}
        </button>` : ''}

      <div class="shop-sec-head" style="margin-top:12px;">
        <span>🐾 내 반려동물 (${ownedPets.length})</span>
        <button class="btn btn-soft btn-sm" data-open-shop="pet" type="button">더 입양하기 →</button>
      </div>
      <div class="catalog-grid">
        ${ownedPets.map(p => {
          const placed = room.placed.some(o => o.kind === 'pet' && o.itemId === p.id) ? 1 : 0;
          return renderItemCard(p, 'pet', fid, true, placed, stats, false);
        }).join('')}
      </div>

      <button class="shop-launch-card" data-open-shop="indoor" type="button">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${ASSET_BASE}icon_shop.png" alt="" onerror="this.style.display='none';" />
          <div>
            <div class="row-title">🏪 꾸미기 상점 들어가기</div>
            <div class="row-sub">보유 코인 ✦ ${store.decor.coins || 0} · 새 아이템 열기 & 🔒 잠긴 아이템 보기</div>
          </div>
        </div>
        <span class="pill pill-amber">열기 →</span>
      </button>
    </section>
  `;
}

// 터치/마우스 자유 드래그 (빈 배경 스크롤 완전 허용)
export function bindDecorDrag(root, ctx, rerender, toast) {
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
    const obj = room.placed.find(o => o.id === el.dataset.objId);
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
      const nx = Math.max(6, Math.min(94, origX + (dx / rect.width) * 100));
      const ny = Math.max(0, Math.min(78, origY - (dy / rect.height) * 100));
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
  const t = e.target.closest('[data-decor-floor],[data-toggle-bag-expand],[data-open-shop],[data-decor-cat],[data-decor-season],[data-add-item],[data-add-roof],[data-add-plant],[data-obj-op],[data-water-plant],[data-feed-birds],[data-toggle-pet],[data-auto-decor],[data-season-preset],[data-clear-room],[data-toggle-bgmode],[data-toggle-decor-tut]');
  if (!t) return false;

  if (t.dataset.decorFloor) { ctx.decorFloor = t.dataset.decorFloor; ctx.selectedObjId = ''; ctx.bagExpanded = false; rerender(); return true; }
  if (t.dataset.toggleBagExpand) { ctx.bagExpanded = !ctx.bagExpanded; rerender(); return true; }
  if (t.dataset.openShop) { openShopModal(ctx, t.dataset.openShop, rerender, toast); return true; }
  if (t.dataset.decorCat) { ctx.decorCat = t.dataset.decorCat; ctx.bagExpanded = false; rerender(); return true; }
  if (t.dataset.decorSeason) { ctx.decorSeason = t.dataset.decorSeason; ctx.bagExpanded = false; rerender(); return true; }
  if (t.dataset.toggleDecorTut) { store.config.showDecorTut = store.config.showDecorTut === false; saveConfig(); rerender(); return true; }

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
    const newObj = { id: genId('ob'), kind: 'item', itemId, x: pos.x, y: pos.y, scale: 1.0, flip: false, rot: 0, z: pos.z };
    room.placed.push(newObj);
    ctx.selectedObjId = newObj.id;
    playDing(); saveConfig({ immediate: true }); rerender();
    toast(`${it.ko}을(를) 방에 놓았어요! 끌어 옮겨보세요.`);
    return true;
  }

  if (t.dataset.addRoof) {
    const rid = t.dataset.addRoof;
    const room = getRoom('RF');
    const it = roofItemObj(rid);
    const newObj = { id: genId('rf'), kind: 'roof', itemId: rid, x: 24 + (room.placed.length % 4) * 18, y: 20 + (room.placed.length % 2) * 8, scale: 1.0, flip: false, rot: 0, z: 4 };
    room.placed.push(newObj);
    ctx.selectedObjId = newObj.id;
    playDing(); saveConfig({ immediate: true }); rerender();
    toast(`${it?.ko || '정원 아이템'}을(를) 놓았어요!`);
    return true;
  }

  if (t.dataset.addPlant) {
    const fid = t.dataset.addPlant;
    const room = getRoom(fid);
    if (!store.decor.plants[fid]) store.decor.plants[fid] = { type: 'monstera', water: 0 };
    const plObj = { id: genId('pl'), kind: 'plant', itemId: store.decor.plants[fid].type, x: 16, y: 16, scale: 0.95, flip: false, rot: 0, z: 5 };
    room.placed.push(plObj);
    ctx.selectedObjId = plObj.id;
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.objOp) {
    const [fid, oid, op] = t.dataset.objOp.split(':');
    const room = getRoom(fid);
    const obj = room.placed.find(o => o.id === oid);
    if (!obj) return true;
    if (op === 'smaller') obj.scale = Math.max(0.55, Math.round(((obj.scale || 1) - 0.12) * 100) / 100);
    else if (op === 'bigger') obj.scale = Math.min(1.85, Math.round(((obj.scale || 1) + 0.12) * 100) / 100);
    else if (op === 'rotL') obj.rot = Math.max(-25, Number(obj.rot || 0) - 5);
    else if (op === 'rotR') obj.rot = Math.min(25, Number(obj.rot || 0) + 5);
    else if (op === 'rot0') obj.rot = 0;
    else if (op === 'flip') obj.flip = !obj.flip;
    else if (op === 'back') obj.z = Math.max(1, (obj.z || 3) - 1);
    else if (op === 'front') obj.z = Math.min(20, (obj.z || 3) + 1);
    else if (op === 'remove') { room.placed = room.placed.filter(o => o.id !== oid); ctx.selectedObjId = ''; }
    saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.togglePet) {
    const [fid, pid] = t.dataset.togglePet.split(':');
    const room = getRoom(fid);
    const exists = room.placed.find(o => o.kind === 'pet' && o.itemId === pid);
    if (exists) {
      room.placed = room.placed.filter(o => o.id !== exists.id);
      if (ctx.selectedObjId === exists.id) ctx.selectedObjId = '';
    } else {
      const po = { id: genId('pt'), kind: 'pet', itemId: pid, x: 62, y: 7, scale: 0.9, flip: false, rot: 0, z: 7 };
      room.placed.push(po);
      ctx.selectedObjId = po.id;
    }
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.clearRoom) {
    const fid = t.dataset.clearRoom;
    if (confirm(`${displayFloorNum(fid)} 공간에 놓인 아이템을 모두 치울까요?`)) {
      clearRoomDecor(fid); ctx.selectedObjId = ''; toast('깨끗하게 비웠어요!'); rerender();
    }
    return true;
  }

  if (t.dataset.waterPlant) {
    const res = waterPlant(t.dataset.waterPlant);
    if (!res) toast('물방울이 없어요. 3F 건강방 습관을 체크하면 물방울을 받아요!');
    else { playWaterSound(); rerender(); spawnStageFx('water'); }
    return true;
  }

  if (t.dataset.feedBirds) {
    if (!feedRoofBirds()) toast('씨앗이 없어요. 살림·아이·알뜰·공부·취미방 습관을 체크해 보세요!');
    else { playBirdSound(); rerender(); spawnStageFx('bird'); }
    return true;
  }

  if (t.dataset.autoDecor || t.dataset.seasonPreset) {
    const fid = t.dataset.autoDecor || t.dataset.seasonPreset;
    const isSeason = Boolean(t.dataset.seasonPreset);
    const curS = getCurrentSeason();
    const room = getRoom(fid);
    const presetCoords = [
      { zone: 'rug', x: 50, y: 4, scale: 1.0, z: 1 },
      { zone: 'large', x: 28, y: 19, scale: 1.0, z: 2 },
      { zone: 'sub', x: 73, y: 18, scale: 1.0, z: 3 },
      { zone: 'center', x: 50, y: 10, scale: 0.9, z: 4 },
      { zone: 'lamp', x: 42, y: 19, scale: 0.95, z: 5 },
      { zone: 'wall', x: 58, y: 50, scale: 0.9, z: 2 }
    ];
    const next = [];
    presetCoords.forEach(pc => {
      const owned = DECOR_ITEMS.filter(it => it.zone === pc.zone && store.decor.unlockedItems.includes(it.id));
      const pref = isSeason ? owned.filter(it => it.season === curS) : owned;
      const pick = (pref.length ? pref : owned)[0];
      if (pick) next.push({ id: genId('ob'), kind: 'item', itemId: pick.id, x: pc.x, y: pc.y, scale: pc.scale, flip: false, rot: 0, z: pc.z });
    });
    const oldPlant = room.placed.find(o => o.kind === 'plant');
    next.push(oldPlant || { id: genId('pl'), kind: 'plant', itemId: store.decor.plants[fid]?.type || 'monstera', x: 14, y: 16, scale: 0.95, flip: false, rot: 0, z: 5 });
    const oldPet = room.placed.find(o => o.kind === 'pet');
    if (oldPet) next.push(oldPet);
    room.placed = next;
    ctx.selectedObjId = '';
    playDing(); saveConfig({ immediate: true });
    toast(isSeason ? '보유한 계절 아이템으로 꾸며졌어요!' : '와이드 방 비율에 맞춰 배치했어요!');
    rerender(); return true;
  }
  return false;
}
// === END OF decor.js ===
