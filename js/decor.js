import {
  FLOOR_MAP, FLOOR_ORDER, ROOF_PLANTS, ROOF_PLOTS, assetUrl, floorLabel,
  getCurrentSeason, getPlantStage, makeDefaultRoofPlots, makeDefaultRoom,
  plantTypeObj, roofPlantObj
} from './config.js';
import {
  clearRoofPlot, displayFloorNum, esc, feedRoofBirds, getUnlockStats,
  harvestRoofPlot, isFloorEnabled, plantRoofPlot, playDing, saveConfig,
  store, waterPlant, waterRoofPlot
} from './store.js';

const STRIP_PLANTS = new Set(['monstera']);
const plantCropCache = new Map();

// 1층부터 차례대로 보기 좋은 실내 방 순서
const INDOOR_GALLERY_ORDER = ['1F', '2F', '3F', '4F', '5F', '7F', '8F', '9F', 'B1'];

// 계절별 옥상 정원 추천 작물
const SEASON_ROOF_REC = {
  spring: new Set(['tulip', 'strawberry']),
  summer: new Set(['sunflower', 'tomato', 'lemon']),
  autumn: new Set(['basil', 'hydrangea']),
  winter: new Set(['tulip', 'strawberry', 'lemon'])
};

const SEASON_LABELS = {
  spring: '🌸 봄 옥상 정원',
  summer: '☀️ 여름 옥상 정원',
  autumn: '🍁 가을 옥상 정원',
  winter: '❄️ 겨울 온실 옥상'
};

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
    .stage-fx-layer { position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:45; border-radius:inherit; }
    .stage-fx-glow { position:absolute; inset:0; animation: fxGlowFade 1.1s ease-out forwards; }
    .stage-fx-glow.water { background: radial-gradient(circle at 50% 50%, rgba(110,196,255,0.44), transparent 70%); }
    .stage-fx-glow.bird { background: radial-gradient(circle at 70% 28%, rgba(255,214,102,0.42), transparent 68%); }
    .stage-fx-glow.harvest { background: radial-gradient(circle at 50% 45%, rgba(255,222,120,0.48), transparent 68%); }
    .fx-part { position:absolute; font-size:1.75rem; will-change:transform,opacity; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.18)); }
    .fx-drop { animation: fxDropAnim 1.15s cubic-bezier(0.22,0.8,0.36,1) forwards; }
    .fx-rise { animation: fxRiseAnim 1.25s ease-out forwards; }
    .fx-bird { animation: fxBirdAnim 1.45s ease-out forwards; }
    .roof-season-pill {
      position:absolute; top:9px; left:10px; z-index:20;
      background:rgba(255,252,246,0.90); color:#3F362D;
      border:1px solid rgba(125,105,82,0.22); border-radius:999px;
      padding:3px 10px; font-size:0.74rem; font-weight:800;
      backdrop-filter:blur(4px); pointer-events:none;
    }
    .coin-exchange-bar {
      display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;
      margin-top:9px; padding:8px 10px; border-radius:12px;
      background:rgba(125,105,82,0.07); border:1px solid rgba(125,105,82,0.14);
    }
    .coin-exchange-btns { display:flex; gap:6px; flex-wrap:wrap; }
    .finished-room-stage {
      position:relative; width:100%; aspect-ratio: 16 / 10;
      border-radius:16px; overflow:hidden; background:#EFE8DC;
      border:1px solid rgba(125,105,82,0.18);
      box-shadow:inset 0 0 0 1px rgba(255,255,255,0.4);
    }
    .finished-room-stage img {
      width:100%; height:100%; object-fit:cover; display:block;
    }
    .finished-room-meta {
      margin-top:10px; display:flex; flex-direction:column; gap:6px;
    }
    .rec-mini-tag {
      font-size:0.68rem; font-weight:800; color:#4E6E52;
      background:rgba(94,122,97,0.14); padding:1px 5px; border-radius:999px; margin-left:3px;
    }
    @keyframes fxGlowFade { 0% { opacity:0; } 25% { opacity:1; } 100% { opacity:0; } }
    @keyframes fxDropAnim {
      0% { opacity:0; transform: translate(-50%, -32px) scale(0.6); }
      20% { opacity:1; transform: translate(-50%, 0) scale(1.15); }
      85% { opacity:1; transform: translate(-50%, 54px) scale(0.95); }
      100% { opacity:0; transform: translate(-50%, 72px) scale(0.5); }
    }
    @keyframes fxRiseAnim {
      0% { opacity:0; transform: translate(-50%, 14px) scale(0.5); }
      25% { opacity:1; transform: translate(-50%, -12px) scale(1.2); }
      100% { opacity:0; transform: translate(-50%, -66px) scale(0.85); }
    }
    @keyframes fxBirdAnim {
      0% { opacity:0; transform: translate(-44px, 24px) scale(0.7) rotate(-8deg); }
      30% { opacity:1; transform: translate(0, -6px) scale(1.2) rotate(4deg); }
      68% { opacity:1; transform: translate(34px, -24px) scale(1.1) rotate(-5deg); }
      100% { opacity:0; transform: translate(66px, -48px) scale(0.85) rotate(6deg); }
    }
  `;
  document.head.appendChild(st);
}

export function spawnStageFx(kind, targetPos = null) {
  ensureFxStyle();
  const stage = document.querySelector('.roof-living-stage') || document.querySelector('.finished-room-stage') || document.querySelector('#appMain');
  if (!stage) return;
  if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';

  const layer = document.createElement('div');
  layer.className = 'stage-fx-layer';
  const glow = document.createElement('div');
  glow.className = `stage-fx-glow ${kind}`;
  layer.appendChild(glow);

  const cx = targetPos?.x ?? 50;
  const cy = targetPos?.y ?? 42;

  const items = kind === 'water'
    ? (targetPos
      ? [
          { emo: '💧', cls: 'fx-drop', x: cx - 5, y: Math.max(8, cy - 18), d: 0 },
          { emo: '💧', cls: 'fx-drop', x: cx, y: Math.max(6, cy - 22), d: 0.08 },
          { emo: '💧', cls: 'fx-drop', x: cx + 5, y: Math.max(8, cy - 18), d: 0.14 },
          { emo: '✨', cls: 'fx-rise', x: cx, y: cy, d: 0.18 },
          { emo: '🌱', cls: 'fx-rise', x: cx + 4, y: cy + 2, d: 0.24 }
        ]
      : [
          { emo: '💧', cls: 'fx-drop', x: 14, y: 24, d: 0 },
          { emo: '💧', cls: 'fx-drop', x: 35, y: 18, d: 0.07 },
          { emo: '💧', cls: 'fx-drop', x: 50, y: 16, d: 0.13 },
          { emo: '💧', cls: 'fx-drop', x: 66, y: 18, d: 0.19 },
          { emo: '💧', cls: 'fx-drop', x: 86, y: 24, d: 0.25 },
          { emo: '✨', cls: 'fx-rise', x: 35, y: 46, d: 0.16 },
          { emo: '🌿', cls: 'fx-rise', x: 50, y: 46, d: 0.22 },
          { emo: '✨', cls: 'fx-rise', x: 66, y: 46, d: 0.28 }
        ])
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
  setTimeout(() => layer.remove(), 1700);
}

// 호환용 화분 스프라이트 헬퍼 유지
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
  return tmp.toDataURL('image/png');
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
    if (plantCropCache.has(key)) { setImg(plantCropCache.get(key)); return; }

    const loadSrc = (fname, isRetry) => {
      const probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = () => {
        try {
          const cropped = cropPlantStage(probe, idx, forceStrip);
          if (cropped) { plantCropCache.set(key, cropped); setImg(cropped); return; }
        } catch {}
        el.innerHTML = '<span style="font-size:2rem;">🪴</span>';
      };
      probe.onerror = () => {
        if (!isRetry && alt && alt !== fname) loadSrc(alt, true);
        else el.innerHTML = '<span style="font-size:2rem;">🪴</span>';
      };
      probe.src = assetUrl(fname);
    };
    loadSrc(file, false);
  });
}

function getRoom(floorId) {
  if (!store.decor.rooms[floorId]) {
    store.decor.rooms[floorId] = makeDefaultRoom(floorId);
  }
  return store.decor.rooms[floorId];
}

// 기존 상점 모달 호출 호환용 → 코인 교환소
export function openShopModal(ctx, mode, onRerender, toast) {
  const modal = document.getElementById('shopModal');
  const body = document.getElementById('shopBody');
  const titleEl = document.getElementById('shopModalTitle');
  if (!modal || !body) return;

  function draw() {
    const coins = store.decor.coins || 0;
    const water = store.decor.waterDrops || 0;
    const seeds = store.decor.seeds || 0;
    titleEl.textContent = `🌻 옥상 정원 교환소 (✦ ${coins})`;

    body.innerHTML = `
      <div class="row-sub" style="margin-bottom:10px;line-height:1.5;">
        습관 체크와 수확으로 모은 <b>✦ 코인</b>을 옥상 정원에 필요한 물방울·씨앗으로 바꿀 수 있어요.
      </div>
      <div class="list" style="gap:8px;">
        <div class="todo-row">
          <span style="font-size:1.6rem;">💧</span>
          <div class="row-main">
            <div class="row-title">물방울 2개 받기</div>
            <div class="row-sub">현재 보유 ${water}개 · 5칸 화분 물 주기용</div>
          </div>
          <button class="btn ${coins >= 15 ? 'btn-primary' : 'btn-soft'} btn-sm" data-modal-ex="water" type="button">✦ 15</button>
        </div>
        <div class="todo-row">
          <span style="font-size:1.6rem;">🌱</span>
          <div class="row-main">
            <div class="row-title">새 모이 씨앗 2개 받기</div>
            <div class="row-sub">현재 보유 ${seeds}개 · 옥상 새 친구 초대용</div>
          </div>
          <button class="btn ${coins >= 15 ? 'btn-primary' : 'btn-soft'} btn-sm" data-modal-ex="seed" type="button">✦ 15</button>
        </div>
      </div>`;

    body.querySelectorAll('[data-modal-ex]').forEach((btn) => {
      btn.onclick = () => {
        if ((store.decor.coins || 0) < 15) {
          if (toast) toast('✦ 코인이 15개 이상 필요해요!');
          return;
        }
        store.decor.coins -= 15;
        if (btn.dataset.modalEx === 'water') {
          store.decor.waterDrops = (store.decor.waterDrops || 0) + 2;
          if (toast) toast('💧 물방울 2개를 바꿨어요!');
        } else {
          store.decor.seeds = (store.decor.seeds || 0) + 2;
          if (toast) toast('🌱 씨앗 2개를 바꿨어요!');
        }
        playDing();
        saveConfig({ immediate: true });
        if (onRerender) onRerender();
        draw();
      };
    });
  }

  draw();
  modal.classList.add('open');
}

function renderLivingRooftopCard(ctx) {
  const rf = store.decor.rooftop || { water: 0, birdVisits: 0, plots: makeDefaultRoofPlots(), harvested: 0 };
  if (!Array.isArray(rf.plots) || rf.plots.length !== 5) rf.plots = makeDefaultRoofPlots();
  const coins = store.decor.coins || 0;
  const waterDrops = store.decor.waterDrops || 0;
  const seeds = store.decor.seeds || 0;
  const season = getCurrentSeason();
  const recSet = SEASON_ROOF_REC[season] || SEASON_ROOF_REC.spring;
  const anyFlower = rf.plots.some((p) => p && p.growth >= 2);
  const anyReady = rf.plots.some((p) => p && p.growth >= 3);
  const showBirdA = (rf.birdVisits || 0) > 0 || anyFlower;
  const showBirdB = (rf.birdVisits || 0) >= 2 || anyReady;
  const selSlot = typeof ctx.selectedRoofSlot === 'number' ? ctx.selectedRoofSlot : null;
  const selPlotData = selSlot !== null ? rf.plots[selSlot] : null;
  const selMeta = selSlot !== null ? ROOF_PLOTS[selSlot] : null;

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
    <section class="card" style="padding:11px 12px;">
      <div class="roof-living-stage" id="roofLivingStage">
        <img class="room-bg-img" src="${assetUrl('roof_bg.png')}" alt="옥상 정원"
             onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${assetUrl('room_rf_rooftop.png')}';}" />
        <span class="roof-season-pill">${SEASON_LABELS[season] || '🌻 옥상 정원'}</span>
        ${plotButtonsHtml}
        ${showBirdA ? `<span class="roof-bird-roam bird-a" aria-hidden="true">🐦</span>` : ''}
        ${showBirdB ? `<span class="roof-bird-roam bird-b" aria-hidden="true">🕊️</span>` : ''}
      </div>

      <div class="decor-action-bar" style="grid-template-columns:repeat(2,1fr);margin-top:9px;">
        <button class="btn btn-primary" data-water-plant="RF" type="button">💧 전체 물 주기 (${waterDrops})</button>
        <button class="btn btn-soft" data-feed-birds="1" type="button">🌱 새 모이 주기 (${seeds})</button>
      </div>

      <div class="row-sub" style="margin-top:7px;text-align:center;">
        💧 물 주기 <b>${rf.water || 0}회</b> · 🐦 새 방문 <b>${rf.birdVisits || 0}회</b> · 🧺 수확 <b>${rf.harvested || 0}회</b>
      </div>
      <div class="row-sub" style="margin-top:2px;text-align:center;font-size:0.75rem;">
        빈 화분(➕)을 톡 눌러 씨앗을 심고, 다 자란 화분은 눌러 수확(+20✦)해 보세요.
      </div>

      ${selMeta ? `
        <div class="decor-panel-box" style="margin-top:9px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:7px;flex-wrap:wrap;">
            <span style="font-size:0.85rem;font-weight:900;">🪴 ${esc(selMeta.label)} ${selPlotData ? `(${esc(roofPlantObj(selPlotData.plantId).ko)} · ${selPlotData.growth + 1}/4단계)` : '· 심을 씨앗 고르기'}</span>
            <div style="display:flex;gap:4px;">
              ${selPlotData && selPlotData.growth < 3 ? `<button class="btn btn-primary btn-sm" style="padding:3px 9px;" data-water-roof-slot="${selSlot}" type="button">💧 물 주기</button>` : ''}
              ${selPlotData ? `<button class="btn btn-danger btn-sm" style="padding:3px 8px;" data-clear-roof-slot="${selSlot}" type="button">비우기</button>` : ''}
              <button class="btn btn-soft btn-sm" style="padding:3px 8px;" data-close-roof-picker="1" type="button">닫기</button>
            </div>
          </div>
          <div class="tag-pick">
            ${ROOF_PLANTS.map((pl) => `
              <button class="tag-btn ${selPlotData?.plantId === pl.id ? 'selected' : ''}" data-plant-roof="${selSlot}:${pl.id}" type="button">
                ${pl.icon} ${esc(pl.ko)}${recSet.has(pl.id) ? '<span class="rec-mini-tag">추천</span>' : ''}
              </button>`).join('')}
          </div>
        </div>` : ''}

      <div class="coin-exchange-bar">
        <span style="font-size:0.8rem;font-weight:800;">✦ ${coins} 코인 교환</span>
        <div class="coin-exchange-btns">
          <button class="btn btn-soft btn-sm" style="padding:4px 9px;font-size:0.76rem;" data-exchange-coin="water" type="button">💧 물방울 +2 (✦15)</button>
          <button class="btn btn-soft btn-sm" style="padding:4px 9px;font-size:0.76rem;" data-exchange-coin="seed" type="button">🌱 씨앗 +2 (✦15)</button>
        </div>
      </div>
    </section>`;
}

function renderFinishedRoomGallery(ctx) {
  const enabledIndoor = INDOOR_GALLERY_ORDER.filter((id) => FLOOR_MAP[id] && isFloorEnabled(id));
  const fallbackFid = enabledIndoor[0] || '1F';
  const fid = enabledIndoor.includes(ctx.decorFloor) ? ctx.decorFloor : fallbackFid;
  ctx.decorFloor = fid;

  const fMeta = FLOOR_MAP[fid] || FLOOR_MAP['1F'];
  const lbl = floorLabel(fid, ctx.lang, store.config.devotionOn);
  const dNum = displayFloorNum(fid);
  const room = getRoom(fid);
  const hasAlt = Boolean(fMeta.altRoomImg);
  const showingAlt = hasAlt && room.bgMode === 'alt';
  const imgSrc = showingAlt ? fMeta.altRoomImg : (fMeta.roomImg || 'room_1f_lobby.png');

  const floorChips = enabledIndoor.map((id) => {
    const fl = floorLabel(id, ctx.lang, store.config.devotionOn);
    return `<button class="chip ${id === fid ? 'active' : ''}" data-decor-floor="${id}" type="button">${displayFloorNum(id)} ${esc(fl.name)}</button>`;
  }).join('');

  return `
    <section class="card" style="padding:11px 12px;">
      <div class="chip-bar" style="margin-bottom:9px;">${floorChips}</div>

      <div class="finished-room-stage">
        <img src="${assetUrl(imgSrc)}" alt="${esc(lbl.name)}"
             onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${assetUrl('room_1f_lobby.png')}';}" />
      </div>

      <div class="finished-room-meta">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="font-size:0.96rem;font-weight:900;">${fMeta.icon} ${dNum} ${esc(lbl.name)}</div>
          ${hasAlt ? `<button class="btn btn-soft btn-sm" data-toggle-alt-room="${fid}" type="button">${showingAlt ? '📖 공부방 그림' : '💻 서재 그림'}</button>` : ''}
        </div>
        <div class="row-sub" style="margin:0;line-height:1.45;">${esc(fMeta.tipKo || lbl.desc)}</div>
        <button class="btn btn-primary" style="margin-top:4px;" data-go-floor="${fid}" type="button">🚪 ${dNum} ${esc(lbl.name)}으로 들어가기</button>
      </div>
    </section>`;
}

export function renderDecorView(ctx, { isFloorMode = false } = {}) {
  ensureFxStyle();
  if (isFloorMode) return renderLivingRooftopCard(ctx);

  const subTab = ctx.homeSubTab === 'rooms' ? 'rooms' : 'roof';
  const switcherHtml = `
    <div class="seg" style="margin-bottom:8px;">
      <button class="seg-btn ${subTab === 'roof' ? 'active' : ''}" data-home-subtab="roof" type="button">🌻 옥상 정원</button>
      <button class="seg-btn ${subTab === 'rooms' ? 'active' : ''}" data-home-subtab="rooms" type="button">🏠 완성 방 그림</button>
    </div>`;

  return `${switcherHtml}${subTab === 'rooms' ? renderFinishedRoomGallery(ctx) : renderLivingRooftopCard(ctx)}`;
}

// 기존 외부 호출 호환 유지
export function bindDecorSliders() {}
export function bindRoofDrag() {}
export function bindDecorDrag() {}

export function handleDecorAction(e, ctx, rerender, toast) {
  const t = e.target.closest('[data-home-subtab],[data-roof-slot],[data-plant-roof],[data-water-roof-slot],[data-clear-roof-slot],[data-close-roof-picker],[data-exchange-coin],[data-decor-floor],[data-toggle-alt-room],[data-open-shop],[data-water-plant],[data-feed-birds]');
  if (!t) return false;

  if (t.dataset.homeSubtab) {
    ctx.homeSubTab = t.dataset.homeSubtab;
    rerender();
    return true;
  }

  if (t.dataset.decorFloor) {
    ctx.decorFloor = t.dataset.decorFloor;
    rerender();
    return true;
  }

  if (t.dataset.toggleAltRoom) {
    const fid = t.dataset.toggleAltRoom;
    const room = getRoom(fid);
    room.bgMode = room.bgMode === 'alt' ? 'hero' : 'alt';
    saveConfig({ immediate: true });
    rerender();
    return true;
  }

  if (t.dataset.exchangeCoin) {
    const kind = t.dataset.exchangeCoin;
    if ((store.decor.coins || 0) < 15) {
      toast('✦ 코인이 15개 이상 필요해요! 습관 체크나 수확으로 모아보세요.');
      return true;
    }
    store.decor.coins -= 15;
    if (kind === 'water') {
      store.decor.waterDrops = (store.decor.waterDrops || 0) + 2;
      toast('💧 물방울 2개로 바꿨어요!');
    } else {
      store.decor.seeds = (store.decor.seeds || 0) + 2;
      toast('🌱 씨앗 2개로 바꿨어요!');
    }
    playDing();
    saveConfig({ immediate: true });
    rerender();
    return true;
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
    rerender();
    return true;
  }

  if (t.dataset.plantRoof) {
    const [sIdx, plantId] = t.dataset.plantRoof.split(':');
    const idx = Number(sIdx);
    const pMeta = ROOF_PLOTS[idx];
    const pl = plantRoofPlot(idx, plantId);
    if (pl) toast(`${pl.icon} ${pl.ko}을(를) 심었어요! 물을 주며 키워보세요.`);
    ctx.selectedRoofSlot = null;
    rerender();
    spawnStageFx('harvest', pMeta ? { x: pMeta.left, y: 100 - pMeta.bottom } : null);
    return true;
  }

  if (t.dataset.waterRoofSlot !== undefined) {
    const idx = Number(t.dataset.waterRoofSlot);
    const pMeta = ROOF_PLOTS[idx];
    const res = waterRoofPlot(idx);
    if (res.ok) {
      playWaterSound();
      rerender();
      spawnStageFx('water', pMeta ? { x: pMeta.left, y: 100 - pMeta.bottom } : null);
    } else if (res.reason === 'no_water') {
      toast('물방울이 부족해요. 아래 [✦15 물방울 +2] 교환이나 건강·마음방 체크로 모아보세요!');
    } else if (res.reason === 'max') {
      toast('이미 다 자랐어요! 화분을 톡 눌러 수확(+20✦)해 보세요!');
    }
    return true;
  }

  if (t.dataset.clearRoofSlot !== undefined) {
    clearRoofPlot(Number(t.dataset.clearRoofSlot));
    ctx.selectedRoofSlot = null;
    toast('화분을 비웠어요.');
    rerender();
    return true;
  }

  if (t.dataset.closeRoofPicker) {
    ctx.selectedRoofSlot = null;
    rerender();
    return true;
  }

  if (t.dataset.openShop) {
    openShopModal(ctx, t.dataset.openShop, rerender, toast);
    return true;
  }

  if (t.dataset.waterPlant) {
    const res = waterPlant(t.dataset.waterPlant);
    if (!res) toast('물방울이 부족해요. 아래 [✦15 물방울 +2] 교환이나 체크로 모아보세요!');
    else if (res !== 'empty' && res !== 'ready') {
      playWaterSound();
      rerender();
      spawnStageFx('water');
    }
    return true;
  }

  if (t.dataset.feedBirds) {
    if (!feedRoofBirds()) toast('씨앗이 부족해요. 아래 [✦15 씨앗 +2] 교환이나 체크로 모아보세요!');
    else { playBirdSound(); rerender(); spawnStageFx('bird'); }
    return true;
  }

  return false;
}
