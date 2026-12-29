import {
  ASSET_BASE, DECOR_CATS, DECOR_ITEMS, FLOOR_ORDER, HOUSE_MOODS, PET_TYPES, PLANT_TYPES,
  ROOF_ITEMS, SEASONS, floorLabel, getCurrentSeason, getPlantStage, itemObj,
  makeDefaultRoom, petTypeObj, plantTypeObj, roofItemObj
} from './config.js';
import {
  buyDecorItem, clearRoomDecor, esc, feedRoofBirds, genId, isFloorEnabled, playDing,
  saveConfig, store, waterPlant
} from './store.js';

const STRIP_PLANTS = new Set(['monstera']);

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
    const mode = el.dataset.plantMode || 'grid';
    const apply = (src) => {
      el.style.backgroundImage = `url("${src}")`;
      if (mode === 'strip') {
        el.style.backgroundSize = '400% auto';
        el.style.backgroundPosition = `${idx * 33.333}% 52%`;
      } else {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        el.style.backgroundSize = '200% 200%';
        el.style.backgroundPosition = `${col * 100}% ${row * 100}%`;
      }
    };
    const probe = new Image();
    probe.onload = () => apply(ASSET_BASE + file);
    probe.onerror = () => {
      if (alt && alt !== file) apply(ASSET_BASE + alt);
      else el.innerHTML = '<span style="font-size:2.2rem;">🪴</span>';
    };
    probe.src = ASSET_BASE + file;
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
    return { name: `${pt.ko} (${st.ko})`, baseW: 18, anim: 'breath', plant: pl };
  }
  if (obj.kind === 'pet') {
    const p = petTypeObj(obj.itemId);
    return { name: p.ko, baseW: p.baseW || 16, file: p.file, icon: p.icon, anim: 'breath', pet: p };
  }
  const it = itemObj(obj.itemId);
  return it
    ? { name: it.ko, baseW: it.baseW || 20, file: it.file, icon: it.icon, anim: it.anim || '' }
    : { name: '소품', baseW: 18, file: '', icon: '🛋️', anim: '' };
}

export function renderDecorView(ctx, { isFloorMode = false } = {}) {
  const enabled = FLOOR_ORDER.filter(isFloorEnabled);
  const fid = isFloorMode ? 'RF' : (enabled.includes(ctx.decorFloor) ? ctx.decorFloor : '2F');
  if (!isFloorMode) ctx.decorFloor = fid;
  const isRoof = fid === 'RF';

  // 옥상 정원 층 화면에서는 실제 층 이동(data-go-floor), 꾸미기 탭에서는 꾸밀 층 전환(data-decor-floor)
  const floorChips = enabled.map(id => {
    const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
    const attr = isFloorMode ? `data-go-floor="${id}"` : `data-decor-floor="${id}"`;
    return `<button class="chip ${id === fid ? 'active' : ''}" ${attr} type="button">${id} ${esc(lbl.name)}</button>`;
  }).join('');

  if (isRoof) return renderRooftopDecor(ctx, floorChips);

  const room = getRoom(fid);
  const moodId = room.mood || store.config.houseMood || 'french_wood';
  const mood = HOUSE_MOODS.find(m => m.id === moodId) || HOUSE_MOODS[0];
  const darkWall = mood.id === 'night_cottage';
  const selCat = ctx.decorCat || 'all';
  const selSeason = ctx.decorSeason || getCurrentSeason();
  const plant = store.decor.plants[fid] || { type: 'monstera', water: 0 };
  const plantSt = getPlantStage(plant.water);
  const selObj = room.placed.find(o => o.id === ctx.selectedObjId) || null;
  const selMeta = selObj ? getObjMeta(selObj, fid) : null;

  const placedHtml = room.placed.map(obj => {
    const meta = getObjMeta(obj, fid);
    const wPct = Math.max(9, Math.min(58, (meta.baseW || 20) * (obj.scale || 1)));
    const hPct = Math.round(wPct * 1.12);
    const animCls = meta.anim ? `anim-${meta.anim}` : '';
    const inner = obj.kind === 'plant'
      ? renderPlantSpriteHtml(meta.plant.type, meta.plant.water)
      : `<img src="${ASSET_BASE}${meta.file}" alt="${esc(meta.name)}" draggable="false" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.2rem>${meta.icon}</span>';" />`;
    return `
      <div class="free-obj ${ctx.selectedObjId === obj.id ? 'selected' : ''} ${obj.flip ? 'flipped' : ''} ${animCls}"
           data-obj-id="${obj.id}"
           style="left:${obj.x}%;bottom:${obj.y}%;width:${wPct}%;height:${hPct}%;z-index:${obj.z || 3};">
        <div class="obj-inner">${inner}</div>
      </div>`;
  }).join('');

  const filteredItems = DECOR_ITEMS.filter(it => {
    const catOk = selCat === 'all' || it.zone === selCat;
    const seasonOk = selSeason === 'all' || it.season === selSeason || it.season === 'all';
    return catOk && seasonOk;
  });

  const hasPlantInRoom = room.placed.some(o => o.kind === 'plant');

  return `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🛋️ 방 꾸미기 · ${fid} ${esc(floorLabel(fid, ctx.lang, store.config.devotionOn).name)}</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" data-auto-decor="${fid}" type="button">✨ 추천 배치</button>
          <button class="btn btn-soft btn-sm" data-season-preset="${fid}" type="button">${SEASONS.find(s => s.id === getCurrentSeason())?.icon || '✨'} 계절 맞춤</button>
          <button class="btn btn-danger btn-sm" data-clear-room="${fid}" type="button">🧹 비우기</button>
        </div>
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">${floorChips}</div>
      <div class="drag-hint">👆 가구·화분·반려동물을 손가락으로 끌어 원하는 자리에 자유롭게 놓아보세요!</div>

      <div class="iso-stage ${darkWall ? 'dark-wall' : ''}" data-stage-floor="${fid}" style="background:${mood.wall};">
        <img class="room-bg-img" src="${ASSET_BASE}${mood.bgImg}" alt="입체 방 배경" onerror="this.onerror=null;this.src='${ASSET_BASE}${mood.fallbackBg}';" />
        <div class="room-tint" style="background:${mood.tint};"></div>
        ${placedHtml}
      </div>

      ${selObj ? `
        <div class="obj-toolbar">
          <span class="obj-name">선택됨: ${esc(selMeta.name)}</span>
          <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:smaller" type="button">작게</button>
          <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:bigger" type="button">크게</button>
          <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:flip" type="button">↔ 반전</button>
          <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:back" type="button">뒤로</button>
          <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:front" type="button">앞으로</button>
          ${selObj.kind === 'plant' ? `<button class="btn btn-primary btn-sm" data-water-plant="${fid}" type="button">💧 물 주기</button>` : ''}
          <button class="btn btn-danger btn-sm" data-obj-op="${fid}:${selObj.id}:remove" type="button">치우기</button>
        </div>` : ''}

      <div class="chip-bar" style="margin-bottom:6px;">
        ${DECOR_CATS.map(c => `<button class="chip ${selCat === c.id ? 'active' : ''}" data-decor-cat="${c.id}" type="button">${esc(c.ko)}</button>`).join('')}
      </div>
      <div class="chip-bar" style="margin-bottom:10px;">
        ${SEASONS.map(s => `<button class="chip ${selSeason === s.id ? 'active' : ''}" data-decor-season="${s.id}" type="button">${s.icon} ${s.ko}</button>`).join('')}
      </div>

      <div class="catalog-grid">
        ${filteredItems.map(it => {
          const owned = store.decor.unlockedItems.includes(it.id);
          const cnt = room.placed.filter(o => o.kind === 'item' && o.itemId === it.id).length;
          return `
            <div class="item-card ${owned ? 'owned' : ''}">
              <div class="item-thumb"><img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.4rem>${it.icon}</span>';" /></div>
              <div class="row-title" style="font-size:0.84rem;">${esc(it.ko)}</div>
              ${owned
                ? `<button class="btn btn-primary btn-sm" data-add-item="${fid}:${it.id}" type="button">${cnt ? `하나 더 놓기 (${cnt})` : '방에 놓기'}</button>`
                : `<button class="btn btn-soft btn-sm" data-buy-item="item:${it.id}" type="button">✦ ${it.price} 열기</button>`}
            </div>`;
        }).join('')}
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <div class="card-title">🪴 자라는 화분 & 반려동물 · 방 분위기</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${hasPlantInRoom ? '' : `<button class="btn btn-soft btn-sm" data-add-plant="${fid}" type="button">+ 화분 놓기</button>`}
          <button class="btn btn-primary btn-sm" data-water-plant="${fid}" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
        </div>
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
          const placed = room.placed.some(o => o.kind === 'pet' && o.itemId === p.id);
          return `
            <div class="item-card ${owned ? 'owned' : ''}">
              <div class="item-thumb"><img src="${ASSET_BASE}${p.file}" alt="${esc(p.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.4rem>${p.icon}</span>';" /></div>
              <div class="row-title" style="font-size:0.84rem;">${esc(p.ko)}</div>
              ${owned
                ? `<button class="btn ${placed ? 'btn-soft' : 'btn-primary'} btn-sm" data-toggle-pet="${fid}:${p.id}" type="button">${placed ? '쉬게 하기' : '방에 초대'}</button>`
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
        <div class="card-title">🌻 RF 옥상 정원</div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-primary btn-sm" data-water-plant="RF" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
          <button class="btn btn-soft btn-sm" data-feed-birds="1" type="button">🌱 새 모이 (${store.decor.seeds || 0})</button>
        </div>
      </div>
      <div class="chip-bar" style="margin-bottom:10px;">${floorChips}</div>
      <div class="room-stage">
        <img class="room-bg-img" src="${ASSET_BASE}roof_bg.png" alt="옥상 정원 배경" onerror="this.style.display='none';" />
        ${slots.map(s => {
          const it = rf.slots[s.id] ? roofItemObj(rf.slots[s.id]) : null;
          return `<div class="free-obj ${it ? 'anim-breath' : ''}" style="transform:none;${s.style}">
            <div class="obj-inner">${it ? `<img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.2rem>${it.icon}</span>';" />` : ''}</div>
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
              <div class="item-thumb"><img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.4rem>${it.icon}</span>';" /></div>
              <div class="row-title" style="font-size:0.84rem;">${esc(it.ko)}</div>
              ${owned
                ? `<button class="btn ${placed ? 'btn-soft' : 'btn-primary'} btn-sm" data-place-roof="${it.slot}:${placed ? '' : it.id}" type="button">${placed ? '치우기' : '심기/놓기'}</button>`
                : `<button class="btn btn-soft btn-sm" data-buy-item="roof:${it.id}" type="button">✦ ${it.price} 열기</button>`}
            </div>`;
        }).join('')}
      </div>
    </section>
  `;
}

// 터치/마우스 자유 드래그 바인딩 (기존 배치 가구 · 어린잎 화분 · 반려동물 모두 이동!)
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
      const nx = Math.max(8, Math.min(92, origX + (dx / rect.width) * 100));
      const ny = Math.max(2, Math.min(82, origY - (dy / rect.height) * 100));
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
  const t = e.target.closest('[data-decor-floor],[data-decor-cat],[data-decor-season],[data-add-item],[data-add-plant],[data-obj-op],[data-buy-item],[data-water-plant],[data-feed-birds],[data-toggle-pet],[data-place-roof],[data-auto-decor],[data-season-preset],[data-clear-room]');
  if (!t) return false;

  if (t.dataset.decorFloor) { ctx.decorFloor = t.dataset.decorFloor; ctx.selectedObjId = ''; rerender(); return true; }
  if (t.dataset.decorCat) { ctx.decorCat = t.dataset.decorCat; rerender(); return true; }
  if (t.dataset.decorSeason) { ctx.decorSeason = t.dataset.decorSeason; rerender(); return true; }

  if (t.dataset.addItem) {
    const [fid, itemId] = t.dataset.addItem.split(':');
    const it = itemObj(itemId); if (!it) return true;
    const room = getRoom(fid);
    const pos = it.zone === 'wall' ? { x: 68, y: 54, z: 2 }
      : it.zone === 'rug' ? { x: 50, y: 14, z: 1 }
      : it.zone === 'lamp' ? { x: 74, y: 28, z: 5 }
      : { x: 46 + (room.placed.length % 3) * 8, y: 22 + (room.placed.length % 2) * 8, z: 4 };
    const newObj = { id: genId('ob'), kind: 'item', itemId, x: pos.x, y: pos.y, scale: 1.0, flip: false, z: pos.z };
    room.placed.push(newObj);
    ctx.selectedObjId = newObj.id;
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.addPlant) {
    const fid = t.dataset.addPlant;
    const room = getRoom(fid);
    if (!store.decor.plants[fid]) store.decor.plants[fid] = { type: 'monstera', water: 0 };
    const plObj = { id: genId('pl'), kind: 'plant', itemId: store.decor.plants[fid].type, x: 32, y: 26, scale: 1.0, flip: false, z: 5 };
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
      const po = { id: genId('pt'), kind: 'pet', itemId: pid, x: 58, y: 15, scale: 1.0, flip: false, z: 7 };
      room.placed.push(po);
      ctx.selectedObjId = po.id;
    }
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.clearRoom) {
    const fid = t.dataset.clearRoom;
    if (confirm(`${fid} 방에 놓인 가구와 소품을 모두 치울까요?`)) {
      clearRoomDecor(fid); ctx.selectedObjId = ''; toast('방을 깨끗하게 비웠어요!'); rerender();
    }
    return true;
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
  if (t.dataset.placeRoof) {
    const [slot, rid] = t.dataset.placeRoof.split(':');
    store.decor.rooftop.slots[slot] = rid || null;
    playDing(); saveConfig({ immediate: true }); rerender(); return true;
  }
  if (t.dataset.autoDecor || t.dataset.seasonPreset) {
    const fid = t.dataset.autoDecor || t.dataset.seasonPreset;
    const isSeason = Boolean(t.dataset.seasonPreset);
    const curS = getCurrentSeason();
    const room = getRoom(fid);
    const presetCoords = [
      { zone: 'rug', x: 50, y: 14, z: 1 },
      { zone: 'large', x: 64, y: 34, z: 2 },
      { zone: 'sub', x: 35, y: 32, z: 3 },
      { zone: 'center', x: 50, y: 21, z: 4 },
      { zone: 'lamp', x: 76, y: 28, z: 5 },
      { zone: 'wall', x: 72, y: 55, z: 2 }
    ];
    const next = [];
    presetCoords.forEach(pc => {
      const owned = DECOR_ITEMS.filter(it => it.zone === pc.zone && store.decor.unlockedItems.includes(it.id));
      const pref = isSeason ? owned.filter(it => it.season === curS) : owned;
      const pick = (pref.length ? pref : owned)[0];
      if (pick) next.push({ id: genId('ob'), kind: 'item', itemId: pick.id, x: pc.x, y: pc.y, scale: 1.0, flip: false, z: pc.z });
    });
    const oldPlant = room.placed.find(o => o.kind === 'plant');
    if (oldPlant) next.push(oldPlant);
    const oldPet = room.placed.find(o => o.kind === 'pet');
    if (oldPet) next.push(oldPet);
    room.placed = next;
    ctx.selectedObjId = '';
    playDing(); saveConfig({ immediate: true });
    toast(isSeason ? '보유한 계절 소품으로 갈아입혔어요!' : '추천 배치로 정리했어요!');
    rerender(); return true;
  }
  return false;
}
