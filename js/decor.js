import {
  ASSET_BASE, DECOR_ITEMS, FLOOR_ORDER, HOUSE_MOODS, PET_TYPES, PLANT_STAGES, PLANT_TYPES,
  ROOF_ITEMS, ROOM_ZONES, SEASONS, ZONE_TIPS, floorLabel, getCurrentSeason, getPlantStage,
  itemObj, makeDefaultRoom, petTypeObj, plantTypeObj, roofItemObj
} from './config.js';
import {
  buyDecorItem, esc, feedRoofBirds, isFloorEnabled, playDing, saveConfig, store, waterPlant
} from './store.js';

const plantLayoutCache = {};

function detectPlantLayout(file, altFile, cb) {
  const key = file;
  if (plantLayoutCache[key]) { cb(plantLayoutCache[key]); return; }
  const img = new Image();
  img.onload = () => {
    const ratio = img.naturalWidth / (img.naturalHeight || 1);
    const mode = ratio > 1.8 ? 'strip' : 'grid';
    plantLayoutCache[key] = { src: ASSET_BASE + file, mode };
    cb(plantLayoutCache[key]);
  };
  img.onerror = () => {
    if (altFile && file !== altFile) detectPlantLayout(altFile, null, cb);
    else { plantLayoutCache[key] = { src: '', mode: 'fallback' }; cb(plantLayoutCache[key]); }
  };
  img.src = ASSET_BASE + file;
}

export function renderPlantSpriteHtml(plantObj, floorId) {
  const pt = plantTypeObj(plantObj?.type || 'monstera');
  const st = getPlantStage(plantObj?.water || 0);
  const idx = Math.max(0, Math.min(3, st.stage - 1));
  return `<div class="plant-sprite-box" data-plant-file="${pt.file}" data-plant-alt="${pt.altFile || ''}" data-plant-idx="${idx}" title="${esc(pt.ko)} (${st.ko})"></div>`;
}

export function hydratePlantSprites(root = document) {
  root.querySelectorAll('.plant-sprite-box[data-plant-file]').forEach((el) => {
    const file = el.dataset.plantFile;
    const alt = el.dataset.plantAlt;
    const idx = Number(el.dataset.plantIdx || 0);
    detectPlantLayout(file, alt, (info) => {
      if (!info.src) { el.innerHTML = `<span style="font-size:2rem;">🪴</span>`; return; }
      el.style.backgroundImage = `url("${info.src}")`;
      if (info.mode === 'strip') {
        el.style.backgroundSize = '400% 100%';
        el.style.backgroundPosition = `${idx * 33.333}% 50%`;
      } else {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        el.style.backgroundSize = '200% 200%';
        el.style.backgroundPosition = `${col * 100}% ${row * 100}%`;
      }
    });
  });
}

function getRoom(floorId) {
  if (!store.decor.rooms[floorId]?.slots) store.decor.rooms[floorId] = makeDefaultRoom(floorId);
  return store.decor.rooms[floorId];
}

export function renderDecorView(ctx) {
  const enabled = FLOOR_ORDER.filter(isFloorEnabled);
  const fid = enabled.includes(ctx.decorFloor) ? ctx.decorFloor : '2F';
  ctx.decorFloor = fid;
  const isRoof = fid === 'RF';

  const floorChips = enabled.map(id => {
    const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
    return `<button class="chip ${id === fid ? 'active' : ''}" data-decor-floor="${id}" type="button">${id} ${esc(lbl.name)}</button>`;
  }).join('');

  if (isRoof) return renderRooftopDecor(ctx, floorChips);

  const room = getRoom(fid);
  const moodId = room.mood || store.config.houseMood || 'french_wood';
  const mood = HOUSE_MOODS.find(m => m.id === moodId) || HOUSE_MOODS[0];
  const darkWall = mood.id === 'night_cottage';
  const selZone = ctx.decorZone || 'large';
  const selSeason = ctx.decorSeason || getCurrentSeason();
  const plant = store.decor.plants[fid] || { type: 'monstera', water: 0 };
  const plantSt = getPlantStage(plant.water);
  const petId = store.decor.activePetByFloor[fid] || '';
  const pet = petId ? petTypeObj(petId) : null;

  const zoneSlotsHtml = ROOM_ZONES.map(z => {
    const placed = room.slots[z.id];
    const it = placed ? itemObj(placed.itemId) : null;
    const animCls = it?.anim ? `anim-${it.anim}` : '';
    const flipCls = placed?.flip ? 'flipped' : '';
    return `
      <div class="room-slot zone-${z.id} ${selZone === z.id ? 'selected' : ''} ${it ? 'filled' : ''} ${animCls} ${flipCls}" data-select-zone="${z.id}" title="${esc(z.ko)}">
        ${it ? `<img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2rem>${it.icon}</span>';" />` : `<span class="slot-plus">+</span>`}
      </div>`;
  }).join('');

  const plantHtml = `
    <div class="room-slot zone-plant filled anim-breath" data-water-plant="${fid}" title="${esc(plantSt.ko)} · 물 주기">
      ${renderPlantSpriteHtml(plant, fid)}
    </div>`;

  const petHtml = pet ? `
    <div class="room-slot zone-pet filled anim-breath ${pet.scaleSmall ? 'pet-scaled' : ''}" data-pet-talk="${pet.id}" title="${esc(pet.ko)}">
      <img src="${ASSET_BASE}${pet.file}" alt="${esc(pet.ko)}" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2rem>${pet.icon}</span>';" />
    </div>` : '';

  const curSlot = room.slots[selZone];
  const zoneItems = DECOR_ITEMS.filter(it => it.zone === selZone && (selSeason === 'all' || it.season === selSeason || it.season === 'all'));

  return `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🛋️ 방 꾸미기 · ${fid} ${esc(floorLabel(fid, ctx.lang, store.config.devotionOn).name)}</div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-soft btn-sm" data-auto-decor="${fid}" type="button">✨ 추천 배치</button>
          <button class="btn btn-soft btn-sm" data-season-preset="${fid}" type="button">${SEASONS.find(s => s.id === getCurrentSeason())?.icon || '✨'} 계절 맞춤</button>
        </div>
      </div>
      <div class="chip-bar" style="margin-bottom:10px;">${floorChips}</div>

      <div class="room-stage ${darkWall ? 'dark-wall' : ''}" style="background:${mood.wall};">
        <img class="room-bg-img" src="${ASSET_BASE}${mood.bgImg}" alt="방 배경" onerror="this.style.display='none';" />
        <div class="room-tint" style="background:${mood.tint};"></div>
        ${zoneSlotsHtml}
        ${plantHtml}
        ${petHtml}
      </div>

      <div class="chip-bar" style="margin-bottom:8px;">
        ${ROOM_ZONES.map(z => `<button class="chip ${selZone === z.id ? 'active' : ''}" data-select-zone="${z.id}" type="button">${esc(z.ko.split('(')[0])}</button>`).join('')}
      </div>
      <div class="row-sub" style="margin-bottom:8px;padding:7px 10px;border-radius:10px;background:var(--surface-soft);">
        💡 <b>${esc(ROOM_ZONES.find(z => z.id === selZone)?.ko || '')}:</b> ${esc(ZONE_TIPS[selZone] || '')}
      </div>
      ${curSlot ? `
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <button class="btn btn-soft btn-sm" data-flip-zone="${fid}:${selZone}" type="button">↔ 좌우 반전</button>
          <button class="btn btn-danger btn-sm" data-clear-zone="${fid}:${selZone}" type="button">치우기</button>
        </div>` : ''}

      <div class="chip-bar" style="margin-bottom:8px;">
        ${SEASONS.map(s => `<button class="chip ${selSeason === s.id ? 'active' : ''}" data-decor-season="${s.id}" type="button">${s.icon} ${s.ko}</button>`).join('')}
      </div>

      <div class="catalog-grid">
        ${zoneItems.map(it => {
          const owned = store.decor.unlockedItems.includes(it.id);
          const active = curSlot?.itemId === it.id;
          return `
            <div class="item-card ${owned ? 'owned' : ''}">
              <div class="item-thumb"><img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2rem>${it.icon}</span>';" /></div>
              <div class="row-title" style="font-size:0.82rem;">${esc(it.ko)}</div>
              ${owned
                ? `<button class="btn ${active ? 'btn-soft' : 'btn-primary'} btn-sm" data-place-item="${fid}:${selZone}:${it.id}" type="button">${active ? '배치됨 ✓' : '놓기'}</button>`
                : `<button class="btn btn-soft btn-sm" data-buy-item="item:${it.id}" type="button">✦ ${it.price} 열기</button>`}
            </div>`;
        }).join('')}
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <div class="card-title">🪴 성장 화분 & 반려동물 · 집 분위기</div>
        <button class="btn btn-primary btn-sm" data-water-plant="${fid}" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
      </div>
      <div class="grid-2" style="margin-bottom:10px;">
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
      <div class="catalog-grid">
        ${PET_TYPES.map(p => {
          const owned = store.decor.unlockedPets.includes(p.id);
          const placed = petId === p.id;
          return `
            <div class="item-card ${owned ? 'owned' : ''}">
              <div class="item-thumb"><img src="${ASSET_BASE}${p.file}" alt="${esc(p.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2rem>${p.icon}</span>';" /></div>
              <div class="row-title" style="font-size:0.82rem;">${esc(p.ko)}</div>
              ${owned
                ? `<button class="btn ${placed ? 'btn-soft' : 'btn-primary'} btn-sm" data-set-pet="${fid}:${placed ? '' : p.id}" type="button">${placed ? '쉬게 하기' : '함께 있기'}</button>`
                : `<button class="btn btn-soft btn-sm" data-buy-item="pet:${p.id}" type="button">✦ ${p.price} 초대</button>`}
            </div>`;
        }).join('')}
      </div>
    </section>
  `;
}

function renderRooftopDecor(ctx, floorChips) {
  const rf = store.decor.rooftop;
  const slots = [
    { id: 'left', style: 'bottom:34%;left:6%;width:28%;height:34%;z-index:3;' },
    { id: 'center', style: 'bottom:34%;left:36%;width:28%;height:34%;z-index:3;' },
    { id: 'right', style: 'bottom:34%;right:6%;width:28%;height:34%;z-index:3;' },
    { id: 'frontL', style: 'bottom:6%;left:8%;width:32%;height:32%;z-index:5;' },
    { id: 'frontR', style: 'bottom:6%;right:8%;width:32%;height:36%;z-index:5;' },
    { id: 'bird', style: 'bottom:42%;right:14%;width:24%;height:32%;z-index:4;' }
  ];

  return `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🌻 RF 옥상정원 가꾸기</div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-primary btn-sm" data-water-plant="RF" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
          <button class="btn btn-soft btn-sm" data-feed-birds="1" type="button">🌱 새 모이 (${store.decor.seeds || 0})</button>
        </div>
      </div>
      <div class="chip-bar" style="margin-bottom:10px;">${floorChips}</div>
      <div class="room-stage">
        <img class="room-bg-img" src="${ASSET_BASE}roof_bg.png" alt="옥상정원 배경" onerror="this.style.display='none';" />
        ${slots.map(s => {
          const it = rf.slots[s.id] ? roofItemObj(rf.slots[s.id]) : null;
          return `<div class="room-slot ${it ? 'filled anim-breath' : ''}" style="${s.style}">
            ${it ? `<img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2rem>${it.icon}</span>';" />` : `<span class="slot-plus">+</span>`}
          </div>`;
        }).join('')}
      </div>
      <div class="row-sub" style="margin-bottom:10px;">💧 누적 물 주기 <b>${rf.water || 0}회</b> · 🐦 놀러 온 새 친구 <b>${rf.birdVisits || 0}회</b></div>
      <div class="catalog-grid">
        ${ROOF_ITEMS.map(it => {
          const owned = store.decor.unlockedRoof.includes(it.id);
          const placed = rf.slots[it.slot] === it.id;
          return `
            <div class="item-card ${owned ? 'owned' : ''}">
              <div class="item-thumb"><img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2rem>${it.icon}</span>';" /></div>
              <div class="row-title" style="font-size:0.82rem;">${esc(it.ko)}</div>
              ${owned
                ? `<button class="btn ${placed ? 'btn-soft' : 'btn-primary'} btn-sm" data-place-roof="${it.slot}:${placed ? '' : it.id}" type="button">${placed ? '치우기' : '심기/놓기'}</button>`
                : `<button class="btn btn-soft btn-sm" data-buy-item="roof:${it.id}" type="button">✦ ${it.price} 열기</button>`}
            </div>`;
        }).join('')}
      </div>
    </section>
  `;
}

export function handleDecorAction(e, ctx, rerender, toast) {
  const t = e.target.closest('[data-decor-floor],[data-select-zone],[data-decor-season],[data-place-item],[data-buy-item],[data-flip-zone],[data-clear-zone],[data-water-plant],[data-feed-birds],[data-set-pet],[data-place-roof],[data-pet-talk],[data-auto-decor],[data-season-preset]');
  if (!t) return false;

  if (t.dataset.decorFloor) { ctx.decorFloor = t.dataset.decorFloor; rerender(); return true; }
  if (t.dataset.selectZone) { ctx.decorZone = t.dataset.selectZone; rerender(); return true; }
  if (t.dataset.decorSeason) { ctx.decorSeason = t.dataset.decorSeason; rerender(); return true; }
  if (t.dataset.placeItem) {
    const [fid, zone, itemId] = t.dataset.placeItem.split(':');
    getRoom(fid).slots[zone] = { itemId, flip: false };
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }
  if (t.dataset.flipZone) {
    const [fid, zone] = t.dataset.flipZone.split(':');
    const slot = getRoom(fid).slots[zone];
    if (slot) { slot.flip = !slot.flip; saveConfig({ immediate: true }); rerender(); }
    return true;
  }
  if (t.dataset.clearZone) {
    const [fid, zone] = t.dataset.clearZone.split(':');
    getRoom(fid).slots[zone] = null; saveConfig({ immediate: true }); rerender(); return true;
  }
  if (t.dataset.buyItem) {
    const [kind, id] = t.dataset.buyItem.split(':');
    if (buyDecorItem(kind, id)) { toast('새 아이템을 열었어요! ✦'); rerender(); }
    else toast('별빛 코인이 조금 부족해요. 습관을 체크해 모아보세요!');
    return true;
  }
  if (t.dataset.waterPlant) {
    if (!waterPlant(t.dataset.waterPlant)) toast('물방울이 없어요. 3F 건강방 습관을 체크하면 물방울을 받아요!');
    rerender(); return true;
  }
  if (t.dataset.feedBirds) {
    if (!feedRoofBirds()) toast('씨앗이 없어요. 취미·배움·일·살림 습관을 체크하면 씨앗을 받아요!');
    rerender(); return true;
  }
  if (t.dataset.setPet) {
    const [fid, pid] = t.dataset.setPet.split(':');
    store.decor.activePetByFloor[fid] = pid || '';
    saveConfig({ immediate: true }); rerender(); return true;
  }
  if (t.dataset.placeRoof) {
    const [slot, rid] = t.dataset.placeRoof.split(':');
    store.decor.rooftop.slots[slot] = rid || null;
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }
  if (t.dataset.petTalk) {
    const p = petTypeObj(t.dataset.petTalk);
    toast(`${p.icon} ${p.ko}: "${p.msg}"`); return true;
  }
  if (t.dataset.autoDecor || t.dataset.seasonPreset) {
    const fid = t.dataset.autoDecor || t.dataset.seasonPreset;
    const isSeason = Boolean(t.dataset.seasonPreset);
    const curS = getCurrentSeason();
    const room = getRoom(fid);
    ROOM_ZONES.forEach(z => {
      const owned = DECOR_ITEMS.filter(it => it.zone === z.id && store.decor.unlockedItems.includes(it.id));
      const pref = isSeason ? owned.filter(it => it.season === curS) : owned;
      const pick = (pref.length ? pref : owned)[0];
      if (pick) room.slots[z.id] = { itemId: pick.id, flip: false };
    });
    playDing(); saveConfig({ immediate: true });
    toast(isSeason ? '보유한 계절 소품으로 갈아입혔어요!' : '보유한 가구로 추천 배치를 적용했어요!');
    rerender(); return true;
  }
  return false;
}
