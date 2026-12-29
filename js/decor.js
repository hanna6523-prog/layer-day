import {
  ASSET_BASE, DECOR_CATS, DECOR_ITEMS, FLOOR_MAP, FLOOR_ORDER, HOUSE_MOODS, PET_TYPES,
  PLANT_TYPES, ROOF_ITEMS, SEASONS, floorLabel, getCurrentSeason, getPlantStage, itemObj,
  makeDefaultRoom, petTypeObj, plantTypeObj, roofItemObj
} from './config.js';
import {
  buyDecorItem, clearRoomDecor, esc, feedRoofBirds, genId, getUnlockStats, getUnlockStatus,
  isFloorEnabled, playDing, saveConfig, store, waterPlant
} from './store.js';

const STRIP_PLANTS = new Set(['monstera']);

// ===== 물 주기 / 새 모이 전용 효과음 (Web Audio 합성) =====
export function playWaterSound() {
  if (!store.config.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    const notes = [520, 680, 860, 1120];
    notes.forEach((f, i) => {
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
    const chirps = [
      { start: 0.02, f1: 2100, f2: 3300, f3: 2500, dur: 0.13 },
      { start: 0.19, f1: 2400, f2: 3650, f3: 2800, dur: 0.14 },
      { start: 0.37, f1: 2200, f2: 3400, f3: 3000, dur: 0.11 }
    ];
    chirps.forEach((c) => {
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

// ===== 물 주기 / 새 모이 시각 이펙트 =====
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
      85% { opacity:1; transform: translate(-50%, 72px) scale(0.95); }
      100% { opacity:0; transform: translate(-50%, 96px) scale(0.5); }
    }
    @keyframes fxRiseAnim {
      0% { opacity:0; transform: translate(-50%, 16px) scale(0.5); }
      25% { opacity:1; transform: translate(-50%, -12px) scale(1.2); }
      100% { opacity:0; transform: translate(-50%, -74px) scale(0.85); }
    }
    @keyframes fxBirdAnim {
      0% { opacity:0; transform: translate(-40px, 24px) scale(0.7) rotate(-8deg); }
      25% { opacity:1; transform: translate(0, -6px) scale(1.2) rotate(4deg); }
      65% { opacity:1; transform: translate(38px, -34px) scale(1.1) rotate(-6deg); }
      100% { opacity:0; transform: translate(78px, -68px) scale(0.85) rotate(6deg); }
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
  if (obj.kind === 'roof') {
    const r = roofItemObj(obj.itemId);
    return r
      ? { name: r.ko, baseW: r.baseW || 24, file: r.file, icon: r.icon, anim: 'breath' }
      : { name: '정원 소품', baseW: 22, file: '', icon: '🌻', anim: '' };
  }
  const it = itemObj(obj.itemId);
  return it
    ? { name: it.ko, baseW: it.baseW || 20, file: it.file, icon: it.icon, anim: it.anim || '' }
    : { name: '소품', baseW: 18, file: '', icon: '🛋️', anim: '' };
}

function decorTutorialHtml() {
  if (store.config.showDecorTut === false) {
    return `<div style="display:flex;justify-content:flex-end;margin-bottom:8px;">
      <button class="btn btn-soft btn-sm" data-toggle-decor-tut="1" type="button">💡 꾸미기 방법 보기</button>
    </div>`;
  }
  return `
    <div class="decor-tut-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b>💡 방·옥상 꾸미기 3단계 안내</b>
        <button class="btn btn-soft btn-sm" data-toggle-decor-tut="1" type="button" style="padding:3px 8px;">접기</button>
      </div>
      <div>1) 아래 상점에서 <b>[방에 놓기]</b>를 누르면 무대에 올라가요.</div>
      <div>2) 놓인 가구·화분·소품을 <b>손가락으로 끌어 자유 이동</b>하고, 톡 누르면 크기·반전·치우기가 나와요. <i>(빈 배경을 위아래로 밀면 화면 스크롤!)</i></div>
      <div>3) <b>🔒 잠긴 아이템</b>은 습관 체크·물 주기·불 켜진 날을 채우거나 <b>1F 선물 상자</b>에서 깜짝 해금돼요.</div>
    </div>`;
}

function renderCatalogCard(it, kind, fid, owned, placedCount, stats) {
  const ul = getUnlockStatus(it, stats);
  const locked = !owned && !ul.unlocked;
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
      <button class="btn btn-soft btn-sm" data-locked-info="${esc(ul.label)} (${ul.cur}/${ul.need})" type="button">조건 채우기</button>`;
  } else {
    btnHtml = `<button class="btn btn-soft btn-sm" data-buy-item="${kind}:${it.id}" type="button">✦ ${it.price} 열기</button>`;
  }

  return `
    <div class="item-card ${owned ? 'owned' : ''} ${locked ? 'locked' : ''}">
      ${locked ? `<span class="lock-badge">🔒 잠김</span>` : ''}
      <div class="item-thumb"><img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" loading="lazy" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.4rem>${it.icon}</span>';" /></div>
      <div class="row-title" style="font-size:0.84rem;">${esc(it.ko)}</div>
      ${btnHtml}
    </div>`;
}

export function renderDecorView(ctx, { isFloorMode = false } = {}) {
  const enabled = FLOOR_ORDER.filter(isFloorEnabled);
  const fid = isFloorMode ? 'RF' : (enabled.includes(ctx.decorFloor) ? ctx.decorFloor : '2F');
  if (!isFloorMode) ctx.decorFloor = fid;
  const isRoof = fid === 'RF';

  const floorChips = enabled.map(id => {
    const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
    const attr = isFloorMode ? `data-go-floor="${id}"` : `data-decor-floor="${id}"`;
    return `<button class="chip ${id === fid ? 'active' : ''}" ${attr} type="button">${id} ${esc(lbl.name)}</button>`;
  }).join('');

  const room = getRoom(fid);
  const stats = getUnlockStats();
  const selObj = room.placed.find(o => o.id === ctx.selectedObjId) || null;
  const selMeta = selObj ? getObjMeta(selObj, fid) : null;

  const placedHtml = room.placed.map(obj => {
    const meta = getObjMeta(obj, fid);
    const wPct = Math.max(9, Math.min(60, (meta.baseW || 20) * (obj.scale || 1)));
    const hPct = Math.round(wPct * 1.12);
    const animCls = meta.anim ? `anim-${meta.anim}` : '';
    const inner = obj.kind === 'plant'
      ? renderPlantSpriteHtml(meta.plant.type, meta.plant.water)
      : `<img src="${ASSET_BASE}${meta.file}" alt="${esc(meta.name)}" draggable="false" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.4rem>${meta.icon}</span>';" />`;
    return `
      <div class="free-obj ${ctx.selectedObjId === obj.id ? 'selected' : ''} ${obj.flip ? 'flipped' : ''} ${animCls}"
           data-obj-id="${obj.id}"
           style="left:${obj.x}%;bottom:${obj.y}%;width:${wPct}%;height:${hPct}%;z-index:${obj.z || 3};">
        <div class="obj-inner">${inner}</div>
      </div>`;
  }).join('');

  const toolbarHtml = selObj ? `
    <div class="obj-toolbar">
      <span class="obj-name">선택됨: ${esc(selMeta.name)}</span>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:smaller" type="button">작게</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:bigger" type="button">크게</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:flip" type="button">↔ 반전</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:back" type="button">뒤로</button>
      <button class="btn btn-soft btn-sm" data-obj-op="${fid}:${selObj.id}:front" type="button">앞으로</button>
      ${selObj.kind === 'plant' ? `<button class="btn btn-primary btn-sm" data-water-plant="${fid}" type="button">💧 물 주기</button>` : ''}
      <button class="btn btn-danger btn-sm" data-obj-op="${fid}:${selObj.id}:remove" type="button">치우기</button>
    </div>` : '';

  if (isRoof) {
    const rf = store.decor.rooftop || { water: 0, birdVisits: 0 };
    const useHeroBg = room.bgMode === 'hero';
    const bgFile = useHeroBg ? 'room_rf_rooftop.png' : 'roof_bg.png';
    return `
      <section class="card">
        <div class="card-head">
          <div class="card-title">🌻 RF 옥상 정원</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" data-water-plant="RF" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
            <button class="btn btn-soft btn-sm" data-feed-birds="1" type="button">🌱 새 모이 (${store.decor.seeds || 0})</button>
            <button class="btn btn-soft btn-sm" data-toggle-bgmode="RF" type="button">${useHeroBg ? '🪵 빈 덱 보기' : '🌿 완성 정원 보기'}</button>
          </div>
        </div>
        <div class="chip-bar" style="margin-bottom:8px;">${floorChips}</div>
        ${decorTutorialHtml()}

        <div class="iso-stage" data-stage-floor="RF" style="background:#E8F2E4;">
          <img class="room-bg-img" src="${ASSET_BASE}${bgFile}" alt="옥상 정원 배경" onerror="this.onerror=null;this.src='${ASSET_BASE}roof_bg.png';" />
          ${placedHtml}
        </div>
        ${toolbarHtml}

        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <span class="row-sub">💧 누적 물 주기 <b>${rf.water || 0}회</b> · 🐦 놀러 온 새 친구 <b>${rf.birdVisits || 0}회</b></span>
          <button class="btn btn-danger btn-sm" data-clear-room="RF" type="button">🧹 정원 비우기</button>
        </div>

        <div class="catalog-grid">
          ${ROOF_ITEMS.map(it => {
            const owned = store.decor.unlockedRoof.includes(it.id);
            const cnt = room.placed.filter(o => o.kind === 'roof' && o.itemId === it.id).length;
            return renderCatalogCard(it, 'roof', 'RF', owned, cnt, stats);
          }).join('')}
        </div>
      </section>`;
  }

  const moodId = room.mood || store.config.houseMood || 'french_wood';
  const mood = HOUSE_MOODS.find(m => m.id === moodId) || HOUSE_MOODS[0];
  const darkWall = mood.id === 'night_cottage' && room.bgMode !== 'hero';
  const fMeta = FLOOR_MAP[fid];
  const useHeroBg = room.bgMode === 'hero' && Boolean(fMeta?.roomImg);
  const stageBgSrc = useHeroBg ? fMeta.roomImg : mood.bgImg;
  const selCat = ctx.decorCat || 'all';
  const selSeason = ctx.decorSeason || getCurrentSeason();
  const plant = store.decor.plants[fid] || { type: 'monstera', water: 0 };
  const plantSt = getPlantStage(plant.water);
  const hasPlantInRoom = room.placed.some(o => o.kind === 'plant');

  const filteredItems = DECOR_ITEMS.filter(it => {
    const catOk = selCat === 'all' || it.zone === selCat;
    const seasonOk = selSeason === 'all' || it.season === selSeason || it.season === 'all';
    return catOk && seasonOk;
  });

  return `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🛋️ 방 꾸미기 · ${fid} ${esc(floorLabel(fid, ctx.lang, store.config.devotionOn).name)}</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${fMeta?.roomImg ? `<button class="btn btn-soft btn-sm" data-toggle-bgmode="${fid}" type="button">${useHeroBg ? '🪵 빈 방 꾸미기' : '🖼️ 완성 일러스트'}</button>` : ''}
          <button class="btn btn-soft btn-sm" data-auto-decor="${fid}" type="button">✨ 추천 배치</button>
          <button class="btn btn-soft btn-sm" data-season-preset="${fid}" type="button">${SEASONS.find(s => s.id === getCurrentSeason())?.icon || '✨'} 계절 맞춤</button>
          <button class="btn btn-danger btn-sm" data-clear-room="${fid}" type="button">🧹 비우기</button>
        </div>
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">${floorChips}</div>
      ${decorTutorialHtml()}

      <div class="iso-stage ${darkWall ? 'dark-wall' : ''}" data-stage-floor="${fid}" style="background:${mood.wall};">
        <img class="room-bg-img" src="${ASSET_BASE}${stageBgSrc}" alt="입체 방 배경" onerror="this.onerror=null;this.src='${ASSET_BASE}${mood.fallbackBg}';" />
        ${useHeroBg ? '' : `<div class="room-tint" style="background:${mood.tint};"></div>`}
        ${placedHtml}
      </div>
      ${toolbarHtml}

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
          return renderCatalogCard(it, 'item', fid, owned, cnt, stats);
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
          const placed = room.placed.some(o => o.kind === 'pet' && o.itemId === p.id) ? 1 : 0;
          return renderCatalogCard(p, 'pet', fid, owned, placed, stats);
        }).join('')}
      </div>
    </section>
  `;
}

// 터치/마우스 자유 드래그 (실내 방 + 옥상 정원 공통 · 배경 스크롤 방해 없음!)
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
  const t = e.target.closest('[data-decor-floor],[data-decor-cat],[data-decor-season],[data-add-item],[data-add-roof],[data-add-plant],[data-obj-op],[data-buy-item],[data-locked-info],[data-water-plant],[data-feed-birds],[data-toggle-pet],[data-auto-decor],[data-season-preset],[data-clear-room],[data-toggle-bgmode],[data-toggle-decor-tut]');
  if (!t) return false;

  if (t.dataset.decorFloor) { ctx.decorFloor = t.dataset.decorFloor; ctx.selectedObjId = ''; rerender(); return true; }
  if (t.dataset.decorCat) { ctx.decorCat = t.dataset.decorCat; rerender(); return true; }
  if (t.dataset.decorSeason) { ctx.decorSeason = t.dataset.decorSeason; rerender(); return true; }
  if (t.dataset.toggleDecorTut) { store.config.showDecorTut = store.config.showDecorTut === false; saveConfig(); rerender(); return true; }
  if (t.dataset.toggleBgmode) {
    const room = getRoom(t.dataset.toggleBgmode);
    room.bgMode = room.bgMode === 'hero' ? 'iso' : 'hero';
    saveConfig({ immediate: true }); rerender(); return true;
  }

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

  if (t.dataset.addRoof) {
    const rid = t.dataset.addRoof;
    const room = getRoom('RF');
    const newObj = { id: genId('rf'), kind: 'roof', itemId: rid, x: 26 + (room.placed.length % 4) * 16, y: 24 + (room.placed.length % 2) * 10, scale: 1.0, flip: false, z: 4 };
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
    if (confirm(`${fid} 공간에 놓인 소품을 모두 치울까요?`)) {
      clearRoomDecor(fid); ctx.selectedObjId = ''; toast('깨끗하게 비웠어요!'); rerender();
    }
    return true;
  }

  if (t.dataset.lockedInfo) {
    toast(`🔒 ${t.dataset.lockedInfo} 달성(또는 선물 상자)으로 열려요!`);
    return true;
  }

  if (t.dataset.buyItem) {
    const [kind, id] = t.dataset.buyItem.split(':');
    const res = buyDecorItem(kind, id);
    if (res.ok) { toast('새 아이템을 열었어요! ✦'); rerender(); }
    else if (res.reason === 'locked') toast(`🔒 ${res.req}을 먼저 달성해 주세요!`);
    else toast('별빛 코인이 조금 부족해요. 습관을 체크해 모아보세요!');
    return true;
  }

  if (t.dataset.waterPlant) {
    const res = waterPlant(t.dataset.waterPlant);
    if (!res) {
      toast('물방울이 없어요. 3F 건강방 습관을 체크하면 물방울을 받아요!');
    } else {
      playWaterSound();
      rerender();
      spawnStageFx('water');
    }
    return true;
  }

  if (t.dataset.feedBirds) {
    if (!feedRoofBirds()) {
      toast('씨앗이 없어요. 살림·공부·일터·가계부·취미·아이방 습관을 체크해 보세요!');
    } else {
      playBirdSound();
      rerender();
      spawnStageFx('bird');
    }
    return true;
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
