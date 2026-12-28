import { DECOR_ITEMS, FLOORINGS, PET_TYPES, PLANT_TYPES, ROOM_THEMES, WALLPAPERS, floorLabel, getPlantStage, itemObj, petTypeObj, plantTypeObj, weatherObj } from './config.js';
import { store, buyDecorItem, esc, getDayRec, saveConfig, waterPlant } from './store.js';

const ASSET_BASE = './assets/items/';

export function renderItemVisual(itemId, size = 32) {
  const it = itemObj(itemId);
  if (!it) return `<span style="font-size:${size * 0.7}px;">✨</span>`;
  return `<img src="${ASSET_BASE}${esc(it.file)}" alt="${esc(it.ko)}" style="width:100%;height:100%;object-fit:contain;" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><span style="display:none;font-size:${size * 0.75}px;">${it.icon}</span>`;
}

export function renderRoomStage(floorId, dateStr, opts = {}) {
  const rm = store.decor.rooms[floorId] || { theme: 'study', wallpaper: 'wall_cream', flooring: 'floor_wood', lighting: 'warm', slots: {} };
  const rec = getDayRec(dateStr);
  const wx = weatherObj(rec.weather);
  const wall = WALLPAPERS.find(w => w.id === rm.wallpaper) || WALLPAPERS[0];
  const fl = FLOORINGS.find(f => f.id === rm.flooring) || FLOORINGS[0];
  const lightTint = rm.lighting === 'night' ? 'rgba(20,28,55,0.28)' : rm.lighting === 'sunset' ? 'rgba(235,148,74,0.16)' : 'rgba(255,243,196,0.12)';
  const slots = ['wall', 'left', 'center', 'right', 'lamp', 'rug'];
  const pl = store.decor.plants[floorId];
  const st = pl ? getPlantStage(pl.water) : null;
  const pType = pl ? plantTypeObj(pl.type) : null;
  const petId = store.decor.activePetByFloor?.[floorId];
  const pet = petId ? petTypeObj(petId) : null;
  const selSlot = opts.selectedSlot || '';

  return `
    <div class="room-stage" style="height:${opts.compact ? 130 : 245}px;">
      <div class="room-wall" style="background:${wall.bg};"></div>
      <div class="room-floor" style="background:${fl.bg};"></div>
      <div class="room-window" style="background:${wx.sky};"><div style="position:absolute;top:10px;right:14px;font-size:1.1rem;">${wx.icon}</div></div>
      <div class="room-light-overlay" style="background:${lightTint};"></div>
      ${slots.map(s => {
        const placed = rm.slots?.[s];
        const isSel = selSlot === s;
        return `
          <div class="room-slot slot-${s} ${placed ? 'filled' : ''} ${placed?.flip ? 'flipped' : ''} ${isSel ? 'selected' : ''}" data-room-slot="${s}" title="${s}">
            ${placed ? renderItemVisual(placed.itemId, 48) : (opts.compact ? '' : `<span class="slot-label">+</span>`)}
          </div>
        `;
      }).join('')}
      ${pl ? `<div class="room-slot slot-plant filled" data-plant-tap="${floorId}" title="${pType.ko}">${st.icon}</div>` : ''}
      ${pet ? `<div class="room-slot slot-pet filled" data-pet-tap="${pet.id}" title="${pet.ko}">${pet.icon}</div>` : ''}
    </div>
  `;
}

export function renderDecorFloor(main, ctx) {
  const { state, T, lang } = ctx;
  const fid = state.decorFloor || '2F';
  const rm = store.decor.rooms[fid] || (store.decor.rooms[fid] = { theme: 'study', wallpaper: 'wall_cream', flooring: 'floor_wood', lighting: 'warm', slots: {}, presets: [] });
  const d = store.decor;
  const selSlot = state.decorSlot || 'left';
  const placed = rm.slots[selSlot];
  const pl = d.plants[fid];
  const plantStage = pl ? getPlantStage(pl.water) : null;

  const slotItems = DECOR_ITEMS.filter(it => it.slot === selSlot || (selSlot === 'left' && it.slot === 'right') || (selSlot === 'right' && it.slot === 'left'));

  main.innerHTML = `
    <div class="card">
      <div class="card-head">
        <span class="card-title">${T('decorTitle')} · ${fid} ${esc(floorLabel(fid, lang).name)}</span>
        <span class="pill pill-amber">✦ ${d.coins} · 💧 ${d.waterDrops || 0}</span>
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">
        ${['1F', '2F', 'B1', '3F', '4F', '5F'].map(id => `<button class="chip ${fid === id ? 'active' : ''}" data-df="${id}" type="button">${id}</button>`).join('')}
      </div>
      ${renderRoomStage(fid, state.selectedDate, { selectedSlot: selSlot })}
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${['wall', 'left', 'center', 'right', 'lamp', 'rug'].map(s => `<button class="chip ${selSlot === s ? 'active' : ''}" data-dslot="${s}" type="button">${s}</button>`).join('')}
        </div>
        ${placed ? `
          <div style="display:flex;gap:4px;">
            <button class="btn btn-sm" id="flipSlotBtn" type="button">↔ ${T('flipSlot')}</button>
            <button class="btn btn-sm btn-danger" id="clearSlotBtn" type="button">${T('clearSlot')}</button>
          </div>
        ` : ''}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">🌱 ${lang === 'ko' ? '자라는 화분 & 반려동물' : 'Plant & Pets'}</span>
        <button class="btn btn-primary btn-sm" id="waterPlantBtn" type="button" ${(d.waterDrops || 0) <= 0 ? 'disabled' : ''}>${T('waterBtn')} (${d.waterDrops || 0})</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
        <span class="pill pill-accent">${plantStage ? `${plantStage.icon} ${lang === 'ko' ? plantStage.ko : plantStage.en} (${pl.water})` : '🌱'}</span>
        <select class="input" id="plantTypeSel" style="width:auto;padding:5px 8px;">
          ${PLANT_TYPES.map(pt => `<option value="${pt.id}" ${pl?.type === pt.id ? 'selected' : ''}>${lang === 'ko' ? pt.ko : pt.en}</option>`).join('')}
        </select>
        <select class="input" id="petFloorSel" style="width:auto;padding:5px 8px;">
          <option value="">${lang === 'ko' ? '이 층 반려동물 없음' : 'No pet here'}</option>
          ${PET_TYPES.filter(p => d.unlockedPets.includes(p.id)).map(p => `<option value="${p.id}" ${d.activePetByFloor[fid] === p.id ? 'selected' : ''}>${p.icon} ${lang === 'ko' ? p.ko : p.en}</option>`).join('')}
        </select>
      </div>
      <label class="todo-row" style="cursor:pointer;">
        <span class="row-main row-title">${T('petFollowLbl')}</span>
        <input type="checkbox" id="petFollowCk" ${d.petFollowLit ? 'checked' : ''} style="width:18px;height:18px;" />
      </label>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">🎨 ${T('roomThemeLbl')} · ${T('wallLbl')} · ${T('floorLbl')}</span>
        <button class="btn btn-sm" id="savePresetBtn" type="button">${T('presetSaveBtn')}</button>
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">
        ${Object.entries(ROOM_THEMES).map(([k, v]) => `<button class="chip ${rm.theme === k ? 'active' : ''}" data-rtheme="${k}" type="button">${v.icon} ${lang === 'ko' ? v.ko : v.en}</button>`).join('')}
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">
        ${WALLPAPERS.map(w => {
          const owned = d.unlockedWalls.includes(w.id);
          const active = rm.wallpaper === w.id;
          return `<button class="chip ${active ? 'active' : ''}" data-wall="${w.id}" type="button">${lang === 'ko' ? w.ko : w.en} ${owned ? '' : `· ✦${w.price}`}</button>`;
        }).join('')}
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">
        ${FLOORINGS.map(f => {
          const owned = d.unlockedFloors.includes(f.id);
          const active = rm.flooring === f.id;
          return `<button class="chip ${active ? 'active' : ''}" data-flooring="${f.id}" type="button">${lang === 'ko' ? f.ko : f.en} ${owned ? '' : `· ✦${f.price}`}</button>`;
        }).join('')}
      </div>
      <div class="seg">
        ${['morning', 'warm', 'sunset', 'night'].map(l => `<button class="seg-btn ${rm.lighting === l ? 'active' : ''}" data-light="${l}" type="button">${l}</button>`).join('')}
      </div>
      ${(rm.presets || []).length ? `
        <div class="tag-pick" style="margin-top:8px;">
          ${rm.presets.map((pr, i) => `<button class="tag-btn" data-load-preset="${i}" type="button">★ ${esc(pr.name)}</button>`).join('')}
        </div>
      ` : ''}
    </div>

    <div class="card">
      <div class="card-head"><span class="card-title">🪑 ${slotItems.length} ${lang === 'ko' ? '소품 보관함 · 상점' : 'Items & Shop'}</span></div>
      <div class="catalog-grid">
        ${slotItems.map(it => {
          const owned = d.unlockedItems.includes(it.id);
          const isPlaced = placed?.itemId === it.id;
          return `
            <div class="item-card ${owned ? 'owned' : ''}">
              <div style="font-size:1.3rem;">${it.icon} <strong>${esc(lang === 'ko' ? it.ko : it.en)}</strong></div>
              <div class="row-sub">${it.slot}</div>
              ${owned
                ? `<button class="btn btn-sm ${isPlaced ? 'btn-soft' : 'btn-primary'}" data-equip="${it.id}" type="button">${isPlaced ? T('equippedBtn') : T('equipBtn')}</button>`
                : `<button class="btn btn-sm" data-buy-item="${it.id}" type="button" ${d.coins < it.price ? 'disabled' : ''}>✦ ${it.price} ${T('buyBtn')}</button>`}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  main.querySelectorAll('[data-df]').forEach(el => el.onclick = () => { state.decorFloor = el.dataset.df; ctx.render(); });
  main.querySelectorAll('[data-room-slot]').forEach(el => el.onclick = () => { state.decorSlot = el.dataset.roomSlot; ctx.render(); });
  main.querySelectorAll('[data-dslot]').forEach(el => el.onclick = () => { state.decorSlot = el.dataset.dslot; ctx.render(); });
  const flipB = document.getElementById('flipSlotBtn');
  if (flipB) flipB.onclick = () => { if (rm.slots[selSlot]) { rm.slots[selSlot].flip = !rm.slots[selSlot].flip; saveConfig(); ctx.render(); } };
  const clrB = document.getElementById('clearSlotBtn');
  if (clrB) clrB.onclick = () => { rm.slots[selSlot] = null; saveConfig(); ctx.render(); };
  document.getElementById('waterPlantBtn').onclick = () => { waterPlant(fid, state.selectedDate); ctx.render(); };
  document.getElementById('plantTypeSel').onchange = (e) => { d.plants[fid] = { ...(d.plants[fid] || { water: 0 }), type: e.target.value }; saveConfig(); ctx.render(); };
  document.getElementById('petFloorSel').onchange = (e) => { d.activePetByFloor[fid] = e.target.value; saveConfig(); ctx.render(); };
  document.getElementById('petFollowCk').onchange = (e) => { d.petFollowLit = e.target.checked; saveConfig(); };
  main.querySelectorAll('[data-rtheme]').forEach(el => el.onclick = () => { rm.theme = el.dataset.rtheme; saveConfig(); ctx.render(); });
  main.querySelectorAll('[data-wall]').forEach(el => el.onclick = () => {
    const id = el.dataset.wall;
    if (d.unlockedWalls.includes(id) || buyDecorItem('wall', id)) { rm.wallpaper = id; saveConfig(); ctx.render(); }
  });
  main.querySelectorAll('[data-flooring]').forEach(el => el.onclick = () => {
    const id = el.dataset.flooring;
    if (d.unlockedFloors.includes(id) || buyDecorItem('floor', id)) { rm.flooring = id; saveConfig(); ctx.render(); }
  });
  main.querySelectorAll('[data-light]').forEach(el => el.onclick = () => { rm.lighting = el.dataset.light; saveConfig(); ctx.render(); });
  document.getElementById('savePresetBtn').onclick = () => {
    const name = prompt(lang === 'ko' ? '조합 이름' : 'Preset name') || `${fid} #${(rm.presets?.length || 0) + 1}`;
    rm.presets = rm.presets || [];
    rm.presets.push({ name, snapshot: JSON.parse(JSON.stringify({ wallpaper: rm.wallpaper, flooring: rm.flooring, lighting: rm.lighting, slots: rm.slots })) });
    saveConfig(); ctx.render();
  };
  main.querySelectorAll('[data-load-preset]').forEach(el => el.onclick = () => {
    const snap = rm.presets[Number(el.dataset.loadPreset)]?.snapshot;
    if (snap) { Object.assign(rm, JSON.parse(JSON.stringify(snap))); saveConfig(); ctx.render(); }
  });
  main.querySelectorAll('[data-equip]').forEach(el => el.onclick = () => {
    rm.slots[selSlot] = { itemId: el.dataset.equip, flip: false };
    saveConfig(); ctx.render();
  });
  main.querySelectorAll('[data-buy-item]').forEach(el => el.onclick = () => {
    const id = el.dataset.buyItem;
    if (buyDecorItem('item', id)) { rm.slots[selSlot] = { itemId: id, flip: false }; saveConfig(); ctx.render(); }
  });
  const petTap = main.querySelector('[data-pet-tap]');
  if (petTap) petTap.onclick = () => {
    const p = petTypeObj(petTap.dataset.petTap);
    ctx.toast(`${p.icon} ${lang === 'ko' ? p.msgKo : p.msgEn}`);
  };
}
