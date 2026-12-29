import { DECOR_ITEMS, FLOORINGS, FLOOR_ORDER_TOWER, PET_TYPES, PLANT_TYPES, WALLPAPERS, floorLabel, getPlantStage, itemObj, petTypeObj, plantTypeObj, weatherObj } from './config.js';
import { store, buyDecorItem, esc, getDayRec, saveConfig, waterPlant } from './store.js';

export const ASSET_BASE = './assets/items/';
const plantLayoutCache = {};

export function renderItemVisual(itemId, size = 44) {
  const it = itemObj(itemId);
  if (!it) return `<span style="font-size:${size * 0.7}px;">✨</span>`;
  return `<img src="${ASSET_BASE}${esc(it.file)}" alt="${esc(it.ko)}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><span style="display:none;font-size:${size * 0.72}px;">${it.icon}</span>`;
}

// 4단계 화분 시트 자동 비율 판별 (가로 1x4 스트립 & 2x2 격자 모두 정확히 1단계만 크롭)
function applyPlantSprite(el, plantTypeId, stageNum) {
  const pType = plantTypeObj(plantTypeId);
  const idx = Math.max(0, Math.min(3, (stageNum || 1) - 1));
  const tryLoad = (filename, fallback) => {
    const url = `${ASSET_BASE}${filename}`;
    if (plantLayoutCache[url]) {
      paint(url, plantLayoutCache[url]);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const mode = (img.naturalWidth / Math.max(1, img.naturalHeight)) > 1.8 ? 'row4' : 'grid2x2';
      plantLayoutCache[url] = mode;
      paint(url, mode);
    };
    img.onerror = () => { if (fallback) tryLoad(fallback, null); };
    img.src = url;
  };
  const paint = (url, mode) => {
    el.style.backgroundImage = `url("${url}")`;
    if (mode === 'row4') {
      el.style.backgroundSize = '400% 100%';
      el.style.backgroundPosition = `${idx * 33.333}% 50%`;
    } else {
      el.style.backgroundSize = '200% 200%';
      const col = idx % 2 === 0 ? '0%' : '100%';
      const row = idx < 2 ? '0%' : '100%';
      el.style.backgroundPosition = `${col} ${row}`;
    }
    el.textContent = '';
  };
  tryLoad(pType.file, pType.altFile || null);
}

export function renderRoomStage(floorId, dateStr, opts = {}) {
  const rm = store.decor.rooms[floorId] || { theme: 'study', wallpaper: 'wall_cream', flooring: 'floor_wood', lighting: 'warm', slots: {} };
  const wx = weatherObj(getDayRec(dateStr).weather);
  const wall = WALLPAPERS.find(w => w.id === rm.wallpaper) || WALLPAPERS[0];
  const fl = FLOORINGS.find(f => f.id === rm.flooring) || FLOORINGS[0];
  const isDarkWall = rm.wallpaper === 'wall_navy';
  const lightTint = rm.lighting === 'night' ? 'rgba(20,28,55,0.25)' : rm.lighting === 'sunset' ? 'rgba(235,148,74,0.14)' : 'rgba(255,243,196,0.10)';
  const pl = store.decor.plants[floorId];
  const st = pl ? getPlantStage(pl.water) : null;
  const pType = pl ? plantTypeObj(pl.type) : null;
  const petId = store.decor.activePetByFloor?.[floorId];
  const pet = petId ? petTypeObj(petId) : null;

  return `
    <div class="room-stage ${isDarkWall ? 'dark-wall' : ''}">
      <div class="room-wall" style="background:${wall.bg};"></div>
      <div class="room-floor" style="background:${fl.bg};"></div>
      <div class="room-window" style="background:${wx.sky};"><div style="position:absolute;top:10px;right:14px;font-size:1.15rem;">${wx.icon}</div></div>
      <div class="room-light-overlay" style="background:${lightTint};"></div>
      ${['wall', 'left', 'center', 'right', 'lamp', 'rug'].map(s => {
        const placed = rm.slots?.[s];
        const it = placed ? itemObj(placed.itemId) : null;
        const animCls = it?.anim === 'glow' ? 'anim-glow' : it?.anim === 'sway' ? 'anim-sway' : '';
        const justCls = opts.justPlaced === s ? 'just-placed' : '';
        return `
          <div class="room-slot slot-${s} ${placed ? 'filled' : ''} ${placed?.flip ? 'flipped' : ''} ${opts.selectedSlot === s ? 'selected' : ''} ${animCls} ${justCls}" data-room-slot="${s}">
            ${placed ? `${renderItemVisual(placed.itemId, 52)}${it?.anim === 'steam' ? '<span class="steam-puff">♨</span>' : ''}` : '<span style="font-weight:900;color:var(--wood-dark);">+</span>'}
          </div>
        `;
      }).join('')}
      ${pl ? `<div class="room-slot slot-plant filled anim-breath" data-plant-tap="${floorId}" title="${esc(pType.ko)}"><div class="plant-sprite-box" data-plant-sprite="${esc(pl.type)}" data-plant-stage="${st.stage}" style="display:flex;align-items:center;justify-content:center;font-size:1.8rem;">${st.icon}</div></div>` : ''}
      ${pet ? `<div class="room-slot slot-pet filled anim-breath" data-pet-tap="${pet.id}" title="${esc(pet.ko)}"><img src="${ASSET_BASE}${esc(pet.file)}" alt="${esc(pet.ko)}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><span style="display:none;font-size:1.8rem;">${pet.icon}</span></div>` : ''}
    </div>
  `;
}

export function hydratePlantSprites(root) {
  root.querySelectorAll('[data-plant-sprite]').forEach(el => {
    applyPlantSprite(el, el.dataset.plantSprite, Number(el.dataset.plantStage || 1));
  });
}

export function renderDecorFloor(main, ctx) {
  const { state, T, lang } = ctx;
  const fid = state.decorFloor || '2F';
  const rm = store.decor.rooms[fid];
  const d = store.decor;
  const selSlot = state.decorSlot || 'left';
  const placed = rm.slots[selSlot];
  const pl = d.plants[fid];
  const plantStage = pl ? getPlantStage(pl.water) : null;
  const slotLabels = { wall: '벽면', left: '왼쪽', center: '가운데', right: '오른쪽', lamp: '조명', rug: '러그' };
  const slotItems = DECOR_ITEMS.filter(it => it.slot === selSlot || (selSlot === 'left' && it.slot === 'right') || (selSlot === 'right' && it.slot === 'left'));

  main.innerHTML = `
    <div class="card">
      <div class="card-head">
        <span class="card-title">${T('decorTitle')} · ${fid} ${esc(floorLabel(fid, lang).name)}</span>
        <span class="pill pill-amber">✦ ${d.coins} · 💧 ${d.waterDrops || 0}</span>
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">
        ${FLOOR_ORDER_TOWER.map(id => `<button class="chip ${fid === id ? 'active' : ''}" data-df="${id}" type="button">${id}</button>`).join('')}
      </div>
      ${renderRoomStage(fid, state.selectedDate, { selectedSlot: selSlot, justPlaced: state.justPlacedSlot })}
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:space-between;align-items:center;">
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${['wall', 'left', 'center', 'right', 'lamp', 'rug'].map(s => `<button class="chip ${selSlot === s ? 'active' : ''}" data-dslot="${s}" type="button">${lang === 'ko' ? slotLabels[s] : s}</button>`).join('')}
        </div>
        ${placed ? `<div style="display:flex;gap:4px;"><button class="btn btn-sm" id="flipSlotBtn" type="button">↔ ${T('flipSlot')}</button><button class="btn btn-sm btn-danger" id="clearSlotBtn" type="button">${T('clearSlot')}</button></div>` : ''}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">🌱 ${lang === 'ko' ? '성장 화분 & 반려동물' : 'Plant & Pets'}</span>
        <button class="btn btn-primary btn-sm" id="waterPlantBtn" type="button" ${(d.waterDrops || 0) <= 0 ? 'disabled' : ''}>${T('waterBtn')} (${d.waterDrops || 0})</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
        <span class="pill pill-accent">${plantStage ? `${plantStage.icon} ${lang === 'ko' ? plantStage.ko : plantStage.en} (${pl.water}💧)` : '🌱'}</span>
        <select class="input" id="plantTypeSel" style="width:auto;padding:6px 9px;">
          ${PLANT_TYPES.map(pt => `<option value="${pt.id}" ${pl?.type === pt.id ? 'selected' : ''}>${lang === 'ko' ? pt.ko : pt.en}</option>`).join('')}
        </select>
        <select class="input" id="petFloorSel" style="width:auto;padding:6px 9px;">
          <option value="">${lang === 'ko' ? '반려동물 없음' : 'No pet'}</option>
          ${PET_TYPES.filter(p => d.unlockedPets.includes(p.id)).map(p => `<option value="${p.id}" ${d.activePetByFloor[fid] === p.id ? 'selected' : ''}>${p.icon} ${lang === 'ko' ? p.ko : p.en}</option>`).join('')}
        </select>
      </div>
      <div class="catalog-grid">
        ${PET_TYPES.map(p => {
          const owned = d.unlockedPets.includes(p.id);
          const active = d.activePetByFloor[fid] === p.id;
          return `
            <div class="item-card ${owned ? 'owned' : 'locked'}">
              <div class="item-thumb"><img src="${ASSET_BASE}${esc(p.file)}" alt="${esc(p.ko)}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><span style="display:none;font-size:1.8rem;">${p.icon}</span></div>
              <strong style="font-size:0.84rem;">${esc(lang === 'ko' ? p.ko : p.en)}</strong>
              ${owned
                ? `<button class="btn btn-sm ${active ? 'btn-soft' : 'btn-primary'}" data-pick-pet="${p.id}" type="button">${active ? T('equippedBtn') : T('equipBtn')}</button>`
                : `<button class="btn btn-sm" data-buy-pet="${p.id}" type="button" ${d.coins < p.price ? 'disabled' : ''}>✦ ${p.price} ${T('buyBtn')}</button>`}
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">🪑 ${lang === 'ko' ? '올린 소품 보관함 · 상점' : 'Items & Shop'} (${lang === 'ko' ? slotLabels[selSlot] : selSlot})</span>
      </div>
      <div class="catalog-grid">
        ${slotItems.map(it => {
          const owned = d.unlockedItems.includes(it.id);
          const isPlaced = placed?.itemId === it.id;
          return `
            <div class="item-card ${owned ? 'owned' : 'locked'}">
              <div class="item-thumb">${renderItemVisual(it.id, 46)}</div>
              <strong style="font-size:0.84rem;">${esc(lang === 'ko' ? it.ko : it.en)}</strong>
              ${owned
                ? `<button class="btn btn-sm ${isPlaced ? 'btn-soft' : 'btn-primary'}" data-equip="${it.id}" type="button">${isPlaced ? T('equippedBtn') : T('equipBtn')}</button>`
                : `<button class="btn btn-sm" data-buy-item="${it.id}" type="button" ${d.coins < it.price ? 'disabled' : ''}>✦ ${it.price} ${T('buyBtn')}</button>`}
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-head"><span class="card-title">🎨 ${lang === 'ko' ? '벽지 · 바닥' : 'Wall & Floor'}</span></div>
      <div class="chip-bar" style="margin-bottom:6px;">
        ${WALLPAPERS.map(w => `<button class="chip ${rm.wallpaper === w.id ? 'active' : ''}" data-wall="${w.id}" type="button">${esc(lang === 'ko' ? w.ko : w.en)}</button>`).join('')}
      </div>
      <div class="chip-bar">
        ${FLOORINGS.map(f => `<button class="chip ${rm.flooring === f.id ? 'active' : ''}" data-flr="${f.id}" type="button">${esc(lang === 'ko' ? f.ko : f.en)}</button>`).join('')}
      </div>
    </div>
  `;

  hydratePlantSprites(main);
  state.justPlacedSlot = '';
  main.querySelectorAll('[data-df]').forEach(el => el.onclick = () => { state.decorFloor = el.dataset.df; ctx.render(); });
  main.querySelectorAll('[data-room-slot]').forEach(el => el.onclick = () => { state.decorSlot = el.dataset.roomSlot; ctx.render(); });
  main.querySelectorAll('[data-dslot]').forEach(el => el.onclick = () => { state.decorSlot = el.dataset.dslot; ctx.render(); });
  const fb = document.getElementById('flipSlotBtn'); if (fb) fb.onclick = () => { if (rm.slots[selSlot]) { rm.slots[selSlot].flip = !rm.slots[selSlot].flip; saveConfig(); ctx.render(); } };
  const cb = document.getElementById('clearSlotBtn'); if (cb) cb.onclick = () => { rm.slots[selSlot] = null; saveConfig(); ctx.render(); };
  document.getElementById('waterPlantBtn').onclick = () => { waterPlant(fid); ctx.render(); };
  document.getElementById('plantTypeSel').onchange = (e) => { d.plants[fid] = { ...(d.plants[fid] || { water: 0 }), type: e.target.value }; saveConfig(); ctx.render(); };
  document.getElementById('petFloorSel').onchange = (e) => { d.activePetByFloor[fid] = e.target.value; saveConfig(); ctx.render(); };
  main.querySelectorAll('[data-pick-pet]').forEach(el => el.onclick = () => { d.activePetByFloor[fid] = el.dataset.pickPet; saveConfig(); ctx.render(); });
  main.querySelectorAll('[data-buy-pet]').forEach(el => el.onclick = () => { if (buyDecorItem('pet', el.dataset.buyPet)) { d.activePetByFloor[fid] = el.dataset.buyPet; saveConfig(); ctx.render(); } });
  main.querySelectorAll('[data-equip]').forEach(el => el.onclick = () => { rm.slots[selSlot] = { itemId: el.dataset.equip, flip: false }; state.justPlacedSlot = selSlot; saveConfig(); ctx.render(); });
  main.querySelectorAll('[data-buy-item]').forEach(el => el.onclick = () => { if (buyDecorItem('item', el.dataset.buyItem)) { rm.slots[selSlot] = { itemId: el.dataset.buyItem, flip: false }; state.justPlacedSlot = selSlot; saveConfig(); ctx.render(); } });
  main.querySelectorAll('[data-wall]').forEach(el => el.onclick = () => { rm.wallpaper = el.dataset.wall; saveConfig(); ctx.render(); });
  main.querySelectorAll('[data-flr]').forEach(el => el.onclick = () => { rm.flooring = el.dataset.flr; saveConfig(); ctx.render(); });
  const pt = main.querySelector('[data-pet-tap]');
  if (pt) pt.onclick = () => { const p = petTypeObj(pt.dataset.petTap); ctx.toast(`${p.icon} ${lang === 'ko' ? p.msgKo : p.msgEn}`); };
}
