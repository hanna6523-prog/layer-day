import { signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  FLOOR_MAP, FLOOR_ORDER, HOBBY_LIST, MICRO_WORKOUTS, ROUTINE_EXAMPLES,
  SELF_REFLECTION_PROMPTS, STUDY_TOPIC_IDEAS, WEATHERS, assetUrl, detectLang,
  floorLabel, makeDefaultRoom, setLangPref
} from './config.js';
import { bindDecorDrag, handleDecorAction, hydratePlantSprites } from './decor.js';
import { hasUnreadMail, renderMainView } from './floors_core.js';
import {
  connectGcal, deleteSyncedTodoEvent, fetchEventsForDate, hasGcalToken,
  syncTodoToGcal, updateSyncedTodoStatus
} from './gcal.js';
import {
  closeModal, openBookEditor, openBookQuoteEditor, openFloorTutorial,
  openGiftModal, openGratitudeEditor, openGuideModal, openHomeTipsModal,
  openMailboxEditor, openMailboxList, openNoteEditor, openOnboardingModal,
  openPlannerHubModal, openQuoteEditor, openReportModal,
  openResourceGuideModal, openRoutineEditor, openSettingsModal,
  renderElevatorModal
} from './modals.js';
import {
  addCustomExpenseCat, addCustomHobby, addExpense, addGoalPlanner,
  addStudyCuriosity, addStudyPlan, addStudyTask, auth, bindStoreCallbacks,
  countOpenedDays, deleteBook, deleteCustomExpenseCat, deleteExpense,
  deleteNote, deleteStudyCuriosity, deleteStudyPlan, deleteStudyTask,
  displayFloorNum, esc, genId, getDayRec, getLocalDateStr, getUnlockStats,
  getYM, hasClaimableBox, initAuthListener, isFloorEnabled, markStageLitDay,
  playDing, provider, rewardHabitAction, saveBodyRecoverySignal, saveBook,
  saveConfig, saveDay, saveGratitudeLine, sendStudyToHobby,
  setStudyCompassField, setStudyFocusTopic, shiftDate, stepStudyRound, store,
  toggleBodyPart, toggleBodyRecoveryChip, toggleGoalStep, toggleStudyTask
} from './store.js';

const NOFILL_SEED = Date.now().toString(36);
const CHO_LIST = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

function getChoseong(str) {
  let out = '';
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    out += (code >= 0xAC00 && code <= 0xD7A3)
      ? CHO_LIST[Math.floor((code - 0xAC00) / 588)]
      : s[i].toLowerCase();
  }
  return out;
}

function loadMascotPos() {
  try {
    const raw = localStorage.getItem('layer_day_mascot_pos');
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p?.x === 'number' && typeof p?.y === 'number') return p;
    }
  } catch {}
  return null;
}

function injectAppPolishStyle() {
  if (document.getElementById('layerDayPolishV39')) return;
  const st = document.createElement('style');
  st.id = 'layerDayPolishV39';
  st.textContent = `
    #appMain { padding-bottom: calc(104px + env(safe-area-inset-bottom, 0px)) !important; }
    .simple-rep-row { display:flex !important; flex-direction:row !important; flex-wrap:nowrap !important; align-items:center !important; gap:10px !important; }
    .seg:has([data-home-subtab]) { display:none !important; }

    /* 올해 다짐 · 오늘 다짐 */
    .year-goal-card { padding:10px 12px !important; margin-bottom:8px !important; background:rgba(255,253,248,0.92) !important; }
    .year-motto-input { font-weight:700; font-size:0.88rem; }
    .year-goals-box { margin-top:8px; padding-top:8px; border-top:1px dashed rgba(125,105,82,0.22); }
    .hub-resolve-row { display:flex; align-items:center; gap:7px; margin-top:7px; }
    .hub-resolve-lbl { font-size:0.78rem; font-weight:900; white-space:nowrap; color:var(--primary, #4A5D4E); }
    .hub-resolve-input { flex:1; padding:6px 10px !important; font-size:0.84rem !important; }

    /* 타이핑 기반 루틴 추천 칩 */
    .typing-suggest-bar {
      display:flex; flex-wrap:wrap; gap:5px; margin:4px 0 6px; padding:6px 8px;
      border-radius:10px; background:rgba(94,122,97,0.08); border:1px dashed rgba(94,122,97,0.28);
    }
    .typing-suggest-lbl { width:100%; font-size:0.72rem; font-weight:800; color:var(--primary, #4A5D4E); margin-bottom:1px; }
    .typing-suggest-chip {
      border:1px solid rgba(94,122,97,0.28); background:var(--surface, #fff); color:var(--text, #2F2A24);
      border-radius:999px; padding:4px 10px; font-size:0.78rem; font-weight:700; cursor:pointer;
      max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    }

    /* 로비 미니 방 카드 (가로 스크롤 · 위 카드와 폭 통일) */
    .mini-room-section { padding: 10px 11px !important; margin-top: 6px !important; }
    .mini-room-strip {
      display: flex; gap: 8px; overflow-x: auto; padding: 2px 1px 6px;
      scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    .mini-room-strip::-webkit-scrollbar { display: none; }
    .mini-room-card {
      position: relative; flex: 0 0 116px; height: 88px;
      border-radius: 13px; overflow: hidden; padding: 0; cursor: pointer;
      border: 2px solid rgba(125,105,82,0.18); background: #EFE8DC;
      scroll-snap-align: start; text-align: left;
      box-shadow: 0 2px 6px rgba(40,30,20,0.08);
      transition: transform 0.15s ease, border-color 0.15s ease;
    }
    .mini-room-card:active { transform: scale(0.97); }
    .mini-room-card > img {
      width: 100%; height: 100%; object-fit: cover; object-position: center 45%;
      display: block; transition: filter 0.2s ease;
    }
    .mini-room-card.unlit > img { filter: brightness(0.84) saturate(0.88); }
    .mini-room-card.lit {
      border-color: #D6A33E;
      box-shadow: 0 3px 10px rgba(214,163,62,0.26);
    }
    .mini-room-card.is-roof { border-color: rgba(94,122,97,0.55); }
    .mini-room-card::after {
      content: ''; position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(180deg, rgba(0,0,0,0.04) 40%, rgba(24,18,12,0.62) 100%);
    }
    .mrc-badge {
      position: absolute; top: 5px; left: 5px; z-index: 2;
      font-size: 0.66rem; font-weight: 900; padding: 1px 6px; border-radius: 999px;
      background: rgba(255,252,246,0.92); color: #3F362D;
    }
    .mrc-lit {
      position: absolute; top: 5px; right: 5px; z-index: 2;
      font-size: 0.66rem; font-weight: 900; padding: 1px 5px; border-radius: 999px;
      background: rgba(255,252,246,0.92); color: #4E6E52;
    }
    .mrc-lit.on { background: rgba(255,242,190,0.96); color: #8A5A0A; }
    .mrc-label {
      position: absolute; left: 7px; right: 7px; bottom: 5px; z-index: 2;
      font-size: 0.76rem; font-weight: 900; color: #FFFDF8;
      text-shadow: 0 1px 3px rgba(0,0,0,0.45);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .mini-room-foot {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      margin-top: 4px; font-size: 0.73rem; color: var(--text-muted);
    }
  `;
  document.head.appendChild(st);
}

function hardenNoAutofill(root = document) {
  let seq = 0;
  root.querySelectorAll('input, textarea').forEach((el) => {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (['date', 'time', 'checkbox', 'radio', 'file', 'range', 'hidden'].includes(type)) return;
    el.setAttribute('autocomplete', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('spellcheck', 'false');
    el.setAttribute('data-form-type', 'other');
    el.setAttribute('data-lpignore', 'true');
    if (!el.dataset.nofillNamed) {
      el.setAttribute('name', `ld_nf_${NOFILL_SEED}_${seq++}`);
      el.dataset.nofillNamed = '1';
    }
  });
}

function ensureYearGoal(dateStr = getLocalDateStr()) {
  const curYear = String(dateStr || getLocalDateStr()).slice(0, 4);
  if (!store.yearGoal && store.config?.yearGoal) {
    store.yearGoal = store.config.yearGoal;
  }
  if (!store.yearGoal || typeof store.yearGoal !== 'object') {
    store.yearGoal = { year: curYear, motto: '', goals: [] };
  }
  if (!Array.isArray(store.yearGoal.goals)) store.yearGoal.goals = [];
  if (!store.yearGoal.year) store.yearGoal.year = curYear;
  store.config.yearGoal = store.yearGoal;
  return store.yearGoal;
}

function normalizeRoomsToFinishedArt() {
  if (!store.decor) return;
  if (!store.decor.rooms) store.decor.rooms = {};
  let changed = false;
  FLOOR_ORDER.forEach((fid) => {
    const r = store.decor.rooms[fid] || makeDefaultRoom(fid);
    const targetMode = (fid === '5F' && r.bgMode === 'alt') ? 'alt' : 'hero';
    if (r.bgMode !== targetMode) { r.bgMode = targetMode; changed = true; }
    if (Array.isArray(r.placed) && r.placed.length > 0) { r.placed = []; changed = true; }
    else if (!Array.isArray(r.placed)) { r.placed = []; changed = true; }
    store.decor.rooms[fid] = r;
  });
  if (changed) saveConfig();
}

const ctx = {
  lang: detectLang(), view: 'floor', floor: '1F', prevFloor: '1F', date: getLocalDateStr(),
  decorFloor: '1F', homeSubTab: 'roof', decorCat: 'all', bagExpanded: false, hobbyExpanded: false,
  selectedObjId: '', selectedRoofSlot: null, dragSeedId: 'tulip',
  expandedLists: {}, openZoneGuides: {}, openKidRooms: {},
  showDecorHelp: false, showPlantPanel: false,
  reflectCat: 'all', reflectId: '', showReflectList: false,
  lobbyHubOpen: true, lobbyTowerOpen: true, yearGoalsOpen: false, showTodoTime: false,
  pickedMicro: null, mealRecId: '', choreCat: 'floor', rolledHobby: '',
  syncText: '이 기기에 저장', syncCls: '',
  mascotTipIdx: 0, mascotOpen: false, mascotPos: loadMascotPos(),
  quoteOffset: 0, calBlur: false, gcalEvents: null, gcalMeta: null,
  expCat: 'food', expMood: 'need', settingsTab: 'floors'
};

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toastPop'); if (!el) return;
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function setSyncBadge(state, cls = '') {
  const map = { localSave: '이 기기에 저장', syncing: '저장 중…', synced: '저장됨 ✓', loading: '불러오는 중…', syncErr: '오프라인 저장' };
  ctx.syncText = map[state] || state;
  ctx.syncCls = cls;
  const el = document.getElementById('settingsSyncBadge');
  if (el) {
    el.textContent = ctx.syncText;
    el.className = `sync-pill ${cls}`;
  }
}

const authControls = {
  onLogin: () => signInWithPopup(auth, provider).catch(() => toast('로그인을 취소했어요.')),
  onLogout: async () => { if (confirm('로그아웃할까요?')) await signOut(auth); },
  onToggleLang: () => { ctx.lang = setLangPref(ctx.lang === 'ko' ? 'en' : 'ko'); render(); }
};

function goLobbyInstant() {
  ctx.view = 'floor';
  ctx.floor = '1F';
  ctx.selectedObjId = '';
  ctx.selectedRoofSlot = null;
  ctx.mascotTipIdx = 0;
  ctx.mascotOpen = false;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openRooftopView() {
  if (ctx.view === 'floor') ctx.prevFloor = ctx.floor;
  ctx.view = 'decor';
  ctx.homeSubTab = 'roof';
  ctx.selectedRoofSlot = null;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function getRoutineSuggestions(rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return [];
  const qCompact = q.replace(/\s+/g, '');
  const qCho = getChoseong(qCompact);

  const pool = [];
  const seen = new Set();
  const pushUnique = (txt) => {
    const v = String(txt || '').trim();
    if (!v || seen.has(v)) return;
    seen.add(v);
    pool.push(v);
  };

  (store.routines || []).forEach((r) => pushUnique(r.label));
  Object.values(ROUTINE_EXAMPLES || {}).forEach((arr) => (arr || []).forEach(pushUnique));
  (store.customHobbies || []).forEach(pushUnique);

  const exact = [];
  const choHits = [];
  for (const item of pool) {
    const lower = item.toLowerCase();
    const compact = lower.replace(/\s+/g, '');
    if (lower.includes(q) || compact.includes(qCompact)) {
      exact.push(item);
    } else if (qCho.length >= 2 && getChoseong(compact).includes(qCho)) {
      choHits.push(item);
    }
  }
  return [...exact, ...choHits].slice(0, 3);
}

function updateHeaderAndNav() {
  const mood = store.config.houseMood || 'french_wood';
  let font = store.config.fontFamily || 'dodum';
  if (font === 'gaegu') { font = 'poor'; store.config.fontFamily = font; }
  else if (font === 'default') { font = 'sunflower'; store.config.fontFamily = font; }

  document.documentElement.setAttribute('data-mood', mood);
  document.documentElement.setAttribute('data-font', font);
  try {
    localStorage.setItem('layer_day_mood', mood);
    localStorage.setItem('layer_day_font', font);
  } catch {}

  const d = store.decor;
  const chip = document.getElementById('unifiedRewardChip');
  if (chip) {
    chip.innerHTML = `
      <span class="u-seg"><img src="${assetUrl('icon_coin.png')}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><em style="display:none;font-style:normal;">✦</em>${d.coins || 0}</span>
      <span class="u-dot">·</span>
      <span class="u-seg"><img src="${assetUrl('icon_water.png')}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><em style="display:none;font-style:normal;">💧</em>${d.waterDrops || 0}</span>
      <span class="u-dot">·</span>
      <span class="u-seg">🌱${d.seeds || 0}</span>`;
  }

  const litMini = document.getElementById('headerLitMini');
  if (litMini) {
    const opened = countOpenedDays(getYM(ctx.date));
    const totalDays = Number(getUnlockStats()?.days || 0);
    litMini.textContent = totalDays > opened
      ? `🪟 이번 달 ${opened}일 · 누적 ${totalDays}일`
      : `🪟 이번 달 ${opened}일 불 켜짐`;
  }

  const themeBtn = document.getElementById('themeToggleBtn');
  if (themeBtn) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    themeBtn.textContent = isDark ? '☀️' : '🌙';
  }

  const ind = document.getElementById('floorIndicator');
  if (ctx.view !== 'decor') {
    ind.style.display = 'none';
    ind.innerHTML = '';
  } else {
    ind.style.display = 'flex';
    const f = FLOOR_MAP['RF'];
    ind.innerHTML = `
      <div class="floor-badge">
        <span class="floor-num">옥상</span>
        <img src="${assetUrl(f.badge)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
        <span style="display:none;font-size:1.55rem;">${f.icon}</span>
        <span>옥상 정원</span>
      </div>
      <div style="display:flex;gap:5px;align-items:center;">
        <button class="btn btn-primary btn-sm" id="indLobbyBtn" type="button">🏠 로비</button>
      </div>`;
    document.getElementById('indLobbyBtn')?.addEventListener('click', goLobbyInstant);
  }

  const decorBtn = document.querySelector('.bnav-btn[data-bnav="decor"]');
  if (decorBtn) {
    const img = decorBtn.querySelector('img');
    if (img && !img.dataset.roofSwapped) {
      img.src = assetUrl('badge_sunflower.png');
      img.dataset.roofSwapped = '1';
    }
    decorBtn.childNodes.forEach((n) => {
      if (n.nodeType === 3 && (n.textContent.trim() === '꾸미기' || n.textContent.trim() === '우리 집')) {
        n.textContent = '옥상 정원';
      }
    });
    decorBtn.querySelectorAll('span').forEach((sp) => {
      if (sp.textContent.trim() === '꾸미기' || sp.textContent.trim() === '우리 집') {
        sp.textContent = '옥상 정원';
      }
    });
  }

  document.querySelectorAll('.bnav-btn').forEach((b) => {
    const k = b.dataset.bnav;
    const act = (k === '1F' && ctx.view === 'floor' && ctx.floor === '1F')
      || (k === 'decor' && (ctx.view === 'decor' || (ctx.view === 'floor' && ctx.floor === 'RF')));
    b.classList.toggle('active', act);
  });

  const dotLobby = document.getElementById('dotLobby');
  const dotDecor = document.getElementById('dotDecor');
  const dotMail = document.getElementById('dotMail');
  const unreadMail = hasUnreadMail(ctx.date);
  if (dotLobby) dotLobby.style.display = hasClaimableBox(ctx.date) ? 'block' : 'none';
  if (dotDecor) dotDecor.style.display = 'none';
  if (dotMail) {
    dotMail.style.display = unreadMail ? 'inline-flex' : 'none';
    dotMail.textContent = 'N';
  }
  const mailNavBtn = document.querySelector('.bnav-btn[data-bnav="report"]');
  if (mailNavBtn) mailNavBtn.classList.toggle('has-alert', unreadMail);
}

async function refreshGcal(silent = true) {
  if (!store.config.gcalEnabled || !hasGcalToken()) {
    ctx.gcalEvents = null; ctx.gcalMeta = null; return;
  }
  try {
    const res = await fetchEventsForDate(ctx.date, store.config.gcalCalendars || []);
    if (res.discoveredIds && !(store.config.gcalCalendars || []).length) {
      store.config.gcalCalendars = res.discoveredIds;
      saveConfig();
    }
    ctx.gcalEvents = res.events;
    ctx.gcalMeta = {
      count: res.calendarCount, error: res.error,
      syncedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    };
    render();
    if (!silent) toast(`달력 ${res.calendarCount}개에서 일정 ${res.events.length}건을 불러왔어요.`);
  } catch (err) {
    ctx.gcalMeta = { count: 0, error: err.code === 'TOKEN_EXPIRED' ? '인증 만료' : (err.message || '오류'), syncedAt: '' };
    if (!silent) toast('일정 연결 시간이 지나 [↻ 다시 연결]을 한 번 눌러주세요.');
    render();
  }
}

function goFloor(rawTarget) {
  let targetFloor = rawTarget === '4K' ? '9F' : rawTarget;
  if (targetFloor === 'RF') { openRooftopView(); return; }
  if (targetFloor === '6F' || !isFloorEnabled(targetFloor)) {
    toast('아직 열리지 않은 방이에요! 불 켜진 날이 쌓이면 자동으로 열려요.');
    targetFloor = '1F';
  }
  if (ctx.view === 'floor' && ctx.floor === targetFloor) return;
  if (ctx.view === 'decor' && targetFloor === '1F') { goLobbyInstant(); return; }

  const ov = document.getElementById('elevatorOverlay');
  document.getElementById('elevAnimFloor').textContent = displayFloorNum(targetFloor);
  document.getElementById('elevAnimSub').textContent = floorLabel(targetFloor, ctx.lang, store.config.devotionOn).name;
  ov.classList.add('open'); ov.classList.remove('open-doors');
  playDing();
  setTimeout(() => {
    ctx.view = 'floor'; ctx.floor = targetFloor; ctx.selectedObjId = ''; ctx.selectedRoofSlot = null;
    ctx.mascotTipIdx = 0; ctx.mascotOpen = false; ctx.hobbyExpanded = false;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    ov.classList.add('open-doors');
    setTimeout(() => { ov.classList.remove('open', 'open-doors'); openFloorTutorial(targetFloor); }, 240);
  }, 220);
}

function bindMascotDrag(main) {
  const widget = main.querySelector('#cheungFloatWidget');
  const btn = main.querySelector('#cheungDragBtn');
  if (!widget || !btn) return;

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const rect = widget.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = rect.left;
    const origY = rect.top;
    let moved = false;

    widget.classList.add('dragging');
    try { btn.setPointerCapture(e.pointerId); } catch {}

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      if (!moved) return;
      const maxX = Math.max(0, window.innerWidth - 122);
      const maxY = Math.max(64, window.innerHeight - 190);
      const nx = Math.max(0, Math.min(maxX, Math.round(origX + dx)));
      const ny = Math.max(64, Math.min(maxY, Math.round(origY + dy)));
      widget.style.left = `${nx}px`;
      widget.style.top = `${ny}px`;
      ctx.mascotPos = { x: nx, y: ny };
    };

    const onEnd = (ev) => {
      btn.removeEventListener('pointermove', onMove);
      btn.removeEventListener('pointerup', onEnd);
      btn.removeEventListener('pointercancel', onEnd);
      try { btn.releasePointerCapture(ev.pointerId); } catch {}
      widget.classList.remove('dragging');
      if (moved) {
        try { localStorage.setItem('layer_day_mascot_pos', JSON.stringify(ctx.mascotPos)); } catch {}
        render();
      } else {
        ctx.mascotOpen = !ctx.mascotOpen;
        render();
      }
    };

    btn.addEventListener('pointermove', onMove);
    btn.addEventListener('pointerup', onEnd);
    btn.addEventListener('pointercancel', onEnd);
  });
}

function render() {
  injectAppPolishStyle();
  ensureYearGoal(ctx.date);
  if (ctx.view === 'decor') ctx.homeSubTab = 'roof';
  if (ctx.view === 'floor' && !isFloorEnabled(ctx.floor)) ctx.floor = '1F';
  updateHeaderAndNav();
  const main = document.getElementById('appMain');
  main.innerHTML = renderMainView(ctx);

  if (ctx.view === 'decor') {
    main.querySelectorAll('[data-home-subtab]').forEach((btn) => btn.closest('.seg')?.remove());
  }

  hydratePlantSprites(main);
  bindDecorDrag(main, ctx, render, toast);
  bindMascotDrag(main);
  bindMainInputs(main);
  hardenNoAutofill(main);
}

function bindMainInputs(main) {
  main.querySelector('#datePickerInput')?.addEventListener('change', (e) => { ctx.date = e.target.value || getLocalDateStr(); ctx.gcalEvents = null; render(); refreshGcal(true); });
  main.querySelector('#wordOfDayInput')?.addEventListener('change', (e) => { getDayRec(ctx.date).wordOfDay = e.target.value; saveDay(ctx.date); render(); });

  main.querySelector('#yearMottoInput')?.addEventListener('change', (e) => {
    const yg = ensureYearGoal(ctx.date);
    yg.motto = e.target.value.trim();
    store.config.yearGoal = yg;
    saveConfig({ immediate: true });
    if (yg.motto) toast('🌟 올해의 다짐을 저장했어요!');
  });

  const submitYearGoal = () => {
    const inp = main.querySelector('#newYearGoalInput');
    const txt = inp?.value.trim();
    if (!txt) return;
    const yg = ensureYearGoal(ctx.date);
    yg.goals.push({ id: genId('yg'), text: txt, done: false });
    store.config.yearGoal = yg;
    saveConfig({ immediate: true });
    toast('🌟 올해 핵심 목표를 추가했어요!');
    render();
  };
  main.querySelector('#addYearGoalBtn')?.addEventListener('click', submitYearGoal);
  main.querySelector('#newYearGoalInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitYearGoal(); });

  main.querySelector('#todayResolveInput')?.addEventListener('change', (e) => {
    const val = e.target.value.trim();
    getDayRec(ctx.date).todayResolve = val;
    if (val) markStageLitDay(ctx.date);
    saveDay(ctx.date);
    render();
  });

  const submitGratitude = () => {
    const val = main.querySelector('#gratitudeInput')?.value.trim() || '';
    saveGratitudeLine(ctx.date, val);
    if (val) toast('오늘 감사한 일 1줄을 남겼어요! 💛');
    render();
  };
  main.querySelector('#saveGratitudeBtn')?.addEventListener('click', submitGratitude);
  main.querySelector('#gratitudeInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitGratitude(); });

  const submitMeal = () => {
    const inp = main.querySelector('#newMealInput');
    const txt = inp?.value.trim(); if (!txt) return;
    getDayRec(ctx.date).meals.unshift({ id: genId('mlm'), text: txt });
    saveDay(ctx.date);
    rewardHabitAction({ floorId: '3F', kind: 'meal', dateStr: ctx.date });
    render();
  };
  main.querySelector('#addMealBtn')?.addEventListener('click', submitMeal);
  main.querySelector('#newMealInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitMeal(); });

  main.querySelector('#bodyRecoverySignalInput')?.addEventListener('change', (e) => {
    saveBodyRecoverySignal(ctx.date, e.target.value);
    updateHeaderAndNav();
  });

  main.querySelector('#declutterLogInput')?.addEventListener('change', (e) => {
    const v = e.target.value.trim();
    getDayRec(ctx.date).declutterLog = v;
    saveDay(ctx.date);
    if (v) rewardHabitAction({ floorId: '4F', kind: 'declutter_log', dateStr: ctx.date });
    updateHeaderAndNav();
  });

  main.querySelector('#studyFocusInput')?.addEventListener('change', (e) => { setStudyFocusTopic(e.target.value); render(); });
  const submitCuriosity = () => {
    const txt = main.querySelector('#newCuriosityInput')?.value.trim(); if (!txt) return;
    addStudyCuriosity(txt, store.studyCompass?.activeField);
    toast('궁금증 보관함에 담았어요! 💡');
    render();
  };
  main.querySelector('#addCuriosityBtn')?.addEventListener('click', submitCuriosity);
  main.querySelector('#newCuriosityInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitCuriosity(); });

  main.querySelector('#studyQInput')?.addEventListener('change', (e) => { getDayRec(ctx.date).studyQuestion = e.target.value; saveDay(ctx.date); updateHeaderAndNav(); });
  main.querySelector('#recallNoteInput')?.addEventListener('change', (e) => { getDayRec(ctx.date).recallNote = e.target.value; saveDay(ctx.date); rewardHabitAction({ floorId: '5F', kind: 'recall', dateStr: ctx.date }); updateHeaderAndNav(); });
  main.querySelector('#studyVocabInput')?.addEventListener('change', (e) => { getDayRec(ctx.date).studyVocab = e.target.value; saveDay(ctx.date); if (e.target.value.trim()) rewardHabitAction({ floorId: '5F', kind: 'vocab', dateStr: ctx.date }); updateHeaderAndNav(); });

  main.querySelector('#hobbyMemoInput')?.addEventListener('change', (e) => {
    const rec = getDayRec(ctx.date);
    rec.hobbyLog = { ...(rec.hobbyLog || {}), memo: e.target.value };
    saveDay(ctx.date); updateHeaderAndNav();
  });

  main.querySelector('#dreamTicketInput')?.addEventListener('change', (e) => { getDayRec(ctx.date).dreamTicket = e.target.value; saveDay(ctx.date); rewardHabitAction({ floorId: 'B1', kind: 'dream', dateStr: ctx.date }); updateHeaderAndNav(); });
  main.querySelector('#bedtimeStdSelect')?.addEventListener('change', (e) => { store.config.bedtimeStandard = e.target.value; saveConfig(); render(); });

  main.querySelectorAll('[data-kid-q]').forEach((inp) => inp.addEventListener('change', () => {
    getDayRec(ctx.date).kidQuestions[inp.dataset.kidQ] = inp.value; saveDay(ctx.date); updateHeaderAndNav();
  }));
  main.querySelectorAll('[data-kid-log]').forEach((inp) => inp.addEventListener('change', () => {
    const [kidId, field] = inp.dataset.kidLog.split(':');
    const rec = getDayRec(ctx.date);
    if (!rec.kidStudyLog[kidId]) rec.kidStudyLog[kidId] = { book: '', taught: false, praise: '' };
    rec.kidStudyLog[kidId][field] = inp.value;
    saveDay(ctx.date);
    if (field === 'book' && inp.value.trim()) rewardHabitAction({ floorId: '9F', kind: `kbook_${kidId}`, dateStr: ctx.date });
    updateHeaderAndNav();
  }));

  const todoInput = main.querySelector('#newTodoText');
  const suggestBox = main.querySelector('#todoSuggestBox');
  const submitTodo = () => {
    const txt = todoInput?.value.trim(); if (!txt) return;
    const time = main.querySelector('#newTodoTime')?.value || '';
    getDayRec(ctx.date).todos.push({ id: genId('td'), text: txt, time, done: false });
    ctx.showTodoTime = false;
    saveDay(ctx.date); render();
  };
  main.querySelector('#addTodoBtn')?.addEventListener('click', submitTodo);
  todoInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitTodo(); });
  todoInput?.addEventListener('input', () => {
    if (!suggestBox) return;
    const q = todoInput.value.trim();
    if (!q) {
      suggestBox.style.display = 'none';
      suggestBox.innerHTML = '';
      return;
    }
    const hits = getRoutineSuggestions(q);
    if (!hits.length) {
      suggestBox.style.display = 'none';
      suggestBox.innerHTML = '';
      return;
    }
    suggestBox.style.display = 'flex';
    suggestBox.innerHTML = `<span class="typing-suggest-lbl">✨ 루틴 추천 (톡 눌러 넣기)</span>`
      + hits.map((item) => `<button class="typing-suggest-chip" data-pick-todo-suggest="${esc(item)}" type="button">+ ${esc(item)}</button>`).join('');
  });

  main.querySelector('#saveReflectBtn')?.addEventListener('click', () => {
    const inp = main.querySelector('#reflectAnswerInput');
    const ans = inp?.value.trim();
    if (!ans) { toast('떠오른 생각을 한 줄만 적어보세요.'); return; }
    const p = SELF_REFLECTION_PROMPTS.find((x) => x.id === ctx.reflectId) || SELF_REFLECTION_PROMPTS[0];
    getDayRec(ctx.date).thoughtAnswers.unshift({ id: genId('th'), q: p.q, a: ans });
    saveDay(ctx.date);
    rewardHabitAction({ floorId: '2F', kind: 'thought', dateStr: ctx.date });
    render();
  });

  main.querySelector('#addExpCatBtn')?.addEventListener('click', () => {
    const name = main.querySelector('#newExpCatInput')?.value.trim();
    if (!name) { toast('추가할 분류 이름을 입력해 주세요.'); return; }
    const added = addCustomExpenseCat(name);
    if (added) { ctx.expCat = added.id; toast(`'${added.ko}' 분류를 추가했어요!`); render(); }
  });
  main.querySelector('#addExpenseBtn')?.addEventListener('click', () => {
    const amt = Number(main.querySelector('#expAmountInput').value); if (!amt) { toast('금액을 입력해 주세요.'); return; }
    addExpense({ date: ctx.date, catId: ctx.expCat, amount: amt, memo: main.querySelector('#expMemoInput').value, mood: ctx.expMood });
    render();
  });

  const submitHobby = () => {
    const v = main.querySelector('#newHobbyInput')?.value.trim(); if (!v) return;
    addCustomHobby(v); toast(`'${v}' 취미를 추가했어요!`); render();
  };
  main.querySelector('#addCustomHobbyBtn')?.addEventListener('click', submitHobby);
  main.querySelector('#newHobbyInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitHobby(); });
}

document.getElementById('appMain').addEventListener('click', async (e) => {
  if (handleDecorAction(e, ctx, render, toast)) return;

  const delCatBtn = e.target.closest('[data-del-exp-cat]');
  if (delCatBtn) {
    e.stopPropagation();
    const cid = delCatBtn.dataset.delExpCat;
    if (confirm('이 사용자 분류를 삭제할까요?')) {
      deleteCustomExpenseCat(cid);
      if (ctx.expCat === cid) ctx.expCat = 'food';
      render();
    }
    return;
  }

  const t = e.target.closest('[data-open-rooftop-tab],[data-toggle-year-goals],[data-toggle-ygoal],[data-del-ygoal],[data-pick-todo-suggest],[data-toggle-lobby-tower],[data-open-book-quote],[data-toggle-body-part],[data-toggle-body-chip],[data-del-book],[data-toggle-kid-room],[data-open-gratitude],[data-open-home-tips],[data-pick-micro],[data-toggle-micro],[data-pick-meal-rec],[data-toggle-meal-tag],[data-del-meal],[data-chore-cat],[data-toggle-chore],[data-toggle-declutter-zone],[data-toggle-zone-guide],[data-pick-study-idea],[data-study-field],[data-study-to-hobby],[data-del-curiosity],[data-roll-hobby],[data-hobby-drink],[data-pick-kid-q],[data-toggle-kid-teach],[data-close-mascot],[data-mascot-next],[data-toggle-list],[data-open-gift-modal],[data-toggle-hobby-expand],[data-cycle-weather],[data-open-planner-hub],[data-add-study-plan],[data-step-study-round],[data-del-study-plan],[data-add-study-task],[data-toggle-study-task],[data-del-study-task],[data-quick-add-goal],[data-toggle-goal-step],[data-open-elev],[data-toggle-lobby-hub],[data-toggle-todo-time],[data-back-lobby],[data-shift-date],[data-go-today],[data-toggle-rest],[data-open-report],[data-open-resource-guide],[data-open-settings-floors],[data-next-quote],[data-open-quote-editor],[data-go-floor],[data-quick-decor],[data-open-guide],[data-set-weather],[data-pick-ticket],[data-gcal-connect],[data-gcal-refresh],[data-toggle-cal-blur],[data-reveal-blur],[data-toggle-todo],[data-push-todo-gcal],[data-del-todo],[data-toggle-routine],[data-pin-routine],[data-add-routine],[data-edit-routine],[data-open-mailbox],[data-open-mailbox-list],[data-reflect-cat],[data-reflect-next],[data-reflect-list],[data-reflect-pick],[data-del-thought],[data-toggle-ownpace],[data-add-prayer],[data-toggle-prayer],[data-del-prayer],[data-open-book-editor],[data-open-note-editor],[data-cycle-book],[data-del-note],[data-set-walk],[data-toggle-kid-pillar],[data-pick-slowq],[data-study-mood],[data-exp-cat],[data-exp-mood],[data-del-expense],[data-toggle-hobby],[data-set-bedtime],[data-toggle-alt]');
  if (!t) return;

  const rec = getDayRec(ctx.date);

  if (t.dataset.openRooftopTab) { openRooftopView(); return; }
  if (t.dataset.toggleYearGoals) { ctx.yearGoalsOpen = !ctx.yearGoalsOpen; render(); return; }
  if (t.dataset.toggleYgoal) {
    const yg = ensureYearGoal(ctx.date);
    const item = yg.goals.find((g) => g.id === t.dataset.toggleYgoal);
    if (item) {
      item.done = !item.done;
      store.config.yearGoal = yg;
      saveConfig({ immediate: true });
      render();
    }
    return;
  }
  if (t.dataset.delYgoal) {
    const yg = ensureYearGoal(ctx.date);
    yg.goals = yg.goals.filter((g) => g.id !== t.dataset.delYgoal);
    store.config.yearGoal = yg;
    saveConfig({ immediate: true });
    render();
    return;
  }
  if (t.dataset.pickTodoSuggest) {
    const inp = document.getElementById('newTodoText');
    const box = document.getElementById('todoSuggestBox');
    if (inp) { inp.value = t.dataset.pickTodoSuggest; inp.focus(); }
    if (box) { box.style.display = 'none'; box.innerHTML = ''; }
    return;
  }

  if (t.dataset.toggleLobbyTower) { ctx.lobbyTowerOpen = !ctx.lobbyTowerOpen; render(); return; }
  if (t.dataset.openBookQuote) { openBookQuoteEditor(ctx.date, render, toast); setTimeout(() => hardenNoAutofill(document), 60); return; }
  if (t.dataset.toggleBodyPart) { toggleBodyPart(ctx.date, t.dataset.toggleBodyPart); render(); return; }
  if (t.dataset.toggleBodyChip) { toggleBodyRecoveryChip(ctx.date, t.dataset.toggleBodyChip); render(); return; }

  if (t.dataset.delBook) {
    const bid = t.dataset.delBook;
    if (confirm('이 책을 책장에서 뺄까요?')) {
      await deleteBook(bid);
      toast('책장에서 뺐어요.');
      render();
    }
    return;
  }

  if (t.dataset.toggleKidRoom) {
    const kidId = t.dataset.toggleKidRoom;
    const firstId = (store.config.children?.[0]?.id) || 'k1';
    const curOpen = ctx.openKidRooms[kidId] !== undefined ? Boolean(ctx.openKidRooms[kidId]) : (kidId === firstId);
    ctx.openKidRooms[kidId] = !curOpen;
    render(); return;
  }

  if (t.dataset.openGratitude) { openGratitudeEditor(ctx.date, render, toast); setTimeout(() => hardenNoAutofill(document), 60); return; }
  if (t.dataset.openHomeTips) { openHomeTipsModal(render, toast); setTimeout(() => hardenNoAutofill(document), 60); return; }

  if (t.dataset.pickMicro) { ctx.pickedMicro = MICRO_WORKOUTS[Math.floor(Math.random() * MICRO_WORKOUTS.length)]; render(); return; }
  if (t.dataset.toggleMicro) {
    const id = t.dataset.toggleMicro;
    const on = rec.microWorkouts.includes(id);
    rec.microWorkouts = on ? rec.microWorkouts.filter((x) => x !== id) : [...rec.microWorkouts, id];
    saveDay(ctx.date);
    if (!on) rewardHabitAction({ floorId: '3F', kind: `micro_${id}`, dateStr: ctx.date });
    render(); return;
  }
  if (t.dataset.pickMealRec) { const id = t.dataset.pickMealRec; ctx.mealRecId = ctx.mealRecId === id ? '' : id; render(); return; }
  if (t.dataset.toggleMealTag) {
    const id = t.dataset.toggleMealTag;
    const on = rec.mealTags.includes(id);
    rec.mealTags = on ? rec.mealTags.filter((x) => x !== id) : [...rec.mealTags, id];
    saveDay(ctx.date);
    if (!on) rewardHabitAction({ floorId: '3F', kind: 'meal_tag', dateStr: ctx.date });
    render(); return;
  }
  if (t.dataset.delMeal) { rec.meals = rec.meals.filter((m) => m.id !== t.dataset.delMeal); saveDay(ctx.date); render(); return; }

  if (t.dataset.choreCat) { ctx.choreCat = t.dataset.choreCat; render(); return; }
  if (t.dataset.toggleChore) {
    const item = t.dataset.toggleChore;
    const on = rec.choresDone.includes(item);
    rec.choresDone = on ? rec.choresDone.filter((x) => x !== item) : [...rec.choresDone, item];
    saveDay(ctx.date);
    if (!on) rewardHabitAction({ floorId: '4F', kind: `chore_${item}`, dateStr: ctx.date });
    render(); return;
  }
  if (t.dataset.toggleDeclutterZone) {
    const zid = t.dataset.toggleDeclutterZone;
    const on = rec.declutterZones.includes(zid);
    rec.declutterZones = on ? rec.declutterZones.filter((x) => x !== zid) : [...rec.declutterZones, zid];
    saveDay(ctx.date);
    if (!on) rewardHabitAction({ floorId: '4F', kind: `declutter_${zid}`, dateStr: ctx.date });
    render(); return;
  }
  if (t.dataset.toggleZoneGuide) { const zid = t.dataset.toggleZoneGuide; ctx.openZoneGuides[zid] = !ctx.openZoneGuides[zid]; render(); return; }

  if (t.dataset.pickStudyIdea) {
    const idea = STUDY_TOPIC_IDEAS[Math.floor(Math.random() * STUDY_TOPIC_IDEAS.length)];
    setStudyFocusTopic(idea);
    toast('✨ 오늘의 배움 주제를 뽑았어요!');
    render(); return;
  }
  if (t.dataset.studyField) { setStudyCompassField(t.dataset.studyField); render(); return; }
  if (t.dataset.studyToHobby) {
    const name = t.dataset.studyToHobby;
    if (sendStudyToHobby(name)) toast(`'${name}'을(를) 취미방에 담았어요! 🎈`);
    render(); return;
  }
  if (t.dataset.delCuriosity) { deleteStudyCuriosity(t.dataset.delCuriosity); render(); return; }

  if (t.dataset.rollHobby) {
    const pool = Array.from(new Set([...(store.customHobbies || []), ...(store.config.hobbies || []), ...HOBBY_LIST]));
    ctx.rolledHobby = pool[Math.floor(Math.random() * pool.length)] || '카페 가서 책 읽기';
    render(); return;
  }
  if (t.dataset.hobbyDrink) {
    const dr = t.dataset.hobbyDrink;
    rec.hobbyLog = { ...(rec.hobbyLog || {}), drink: rec.hobbyLog?.drink === dr ? '' : dr };
    saveDay(ctx.date); render(); return;
  }

  if (t.dataset.pickKidQ) { const [kidId, q] = t.dataset.pickKidQ.split('||'); rec.kidQuestions[kidId] = q; saveDay(ctx.date); render(); return; }
  if (t.dataset.toggleKidTeach) {
    const kidId = t.dataset.toggleKidTeach;
    if (!rec.kidStudyLog[kidId]) rec.kidStudyLog[kidId] = { book: '', taught: false, praise: '' };
    rec.kidStudyLog[kidId].taught = !rec.kidStudyLog[kidId].taught;
    saveDay(ctx.date);
    if (rec.kidStudyLog[kidId].taught) rewardHabitAction({ floorId: '9F', kind: `kteach_${kidId}`, dateStr: ctx.date });
    render(); return;
  }

  if (t.dataset.closeMascot) { ctx.mascotOpen = false; render(); return; }
  if (t.dataset.mascotNext) { ctx.mascotTipIdx = (ctx.mascotTipIdx || 0) + 1; render(); return; }

  if (t.dataset.toggleList) { const k = t.dataset.toggleList; ctx.expandedLists[k] = !ctx.expandedLists[k]; render(); return; }
  if (t.dataset.openGiftModal) { openGiftModal(ctx.date, render, toast); return; }
  if (t.dataset.toggleHobbyExpand) { ctx.hobbyExpanded = !ctx.hobbyExpanded; render(); return; }

  if (t.dataset.cycleWeather) {
    const idx = WEATHERS.findIndex((w) => w.id === rec.weather);
    const next = WEATHERS[(idx + 1) % WEATHERS.length];
    rec.weather = next.id;
    saveDay(ctx.date);
    toast(`오늘 날씨: ${next.icon} ${next.ko}`);
    render(); return;
  }

  if (t.dataset.openPlannerHub) { openPlannerHubModal(t.dataset.openPlannerHub, render, toast); setTimeout(() => hardenNoAutofill(document), 60); return; }

  if (t.dataset.addStudyPlan) {
    const ownerId = t.dataset.addStudyPlan;
    const sub = document.querySelector(`[data-sp-sub="${ownerId}"]`)?.value.trim();
    if (!sub) { toast('과목이나 교재 이름을 입력해 주세요.'); return; }
    const examDate = document.querySelector(`[data-sp-date="${ownerId}"]`)?.value || '';
    const targetRounds = document.querySelector(`[data-sp-rounds="${ownerId}"]`)?.value || 3;
    addStudyPlan({ ownerId, subject: sub, examDate, targetRounds });
    toast(`'${sub}' 공부 계획을 추가했어요!`);
    render(); return;
  }
  if (t.dataset.stepStudyRound) { stepStudyRound(t.dataset.stepStudyRound); render(); return; }
  if (t.dataset.delStudyPlan) { if (confirm('이 과목을 삭제할까요?')) { deleteStudyPlan(t.dataset.delStudyPlan); render(); } return; }
  if (t.dataset.addStudyTask) {
    const pid = t.dataset.addStudyTask;
    const val = document.querySelector(`[data-st-in="${pid}"]`)?.value || '';
    if (!val.trim()) return;
    addStudyTask(pid, val); render(); return;
  }
  if (t.dataset.toggleStudyTask) { const [pid, tid] = t.dataset.toggleStudyTask.split(':'); toggleStudyTask(pid, tid); render(); return; }
  if (t.dataset.delStudyTask) { const [pid, tid] = t.dataset.delStudyTask.split(':'); deleteStudyTask(pid, tid); render(); return; }

  if (t.dataset.quickAddGoal) { addGoalPlanner({ title: t.dataset.quickAddGoal }); toast('목표 계획을 시작했어요!'); render(); return; }
  if (t.dataset.toggleGoalStep) { const [gid, sid] = t.dataset.toggleGoalStep.split(':'); toggleGoalStep(gid, sid); render(); return; }

  if (t.dataset.openElev) { renderElevatorModal(ctx, goFloor, render, toast); return; }
  if (t.dataset.toggleLobbyHub) { ctx.lobbyHubOpen = !ctx.lobbyHubOpen; render(); return; }
  if (t.dataset.toggleTodoTime) { ctx.showTodoTime = !ctx.showTodoTime; render(); return; }
  if (t.dataset.backLobby) { goLobbyInstant(); return; }
  if (t.dataset.shiftDate) { ctx.date = shiftDate(ctx.date, Number(t.dataset.shiftDate)); ctx.gcalEvents = null; render(); refreshGcal(true); return; }
  if (t.dataset.goToday) { ctx.date = getLocalDateStr(); ctx.gcalEvents = null; render(); refreshGcal(true); return; }
  if (t.dataset.toggleRest) {
    rec.restDay = !rec.restDay;
    saveDay(ctx.date);
    if (rec.restDay) toast('🌿 오늘은 쉬어가도 괜찮아요. 이 하루도 소중하게 불이 켜졌어요.');
    render(); return;
  }
  if (t.dataset.openReport) { openReportModal(Number(t.dataset.openReport) || 7, render); return; }
  if (t.dataset.openResourceGuide) { openResourceGuideModal(); return; }
  if (t.dataset.openSettingsFloors) { ctx.settingsTab = 'floors'; openSettingsModal(ctx, render, () => refreshGcal(false), toast, authControls); return; }
  if (t.dataset.nextQuote) { ctx.quoteOffset++; render(); return; }
  if (t.dataset.openQuoteEditor) { openQuoteEditor(render); setTimeout(() => hardenNoAutofill(document), 60); return; }
  if (t.dataset.quickDecor) { e.stopPropagation(); openRooftopView(); return; }
  if (t.dataset.openGuide) { e.stopPropagation(); openGuideModal(ctx, goFloor, (tab) => openPlannerHubModal(tab, render, toast)); return; }
  if (t.dataset.goFloor) { goFloor(t.dataset.goFloor); return; }
  if (t.dataset.setWeather) { rec.weather = t.dataset.setWeather; saveDay(ctx.date); render(); return; }
  if (t.dataset.pickTicket) { rec.wordOfDay = t.dataset.pickTicket; saveDay(ctx.date); render(); return; }
  if (t.dataset.gcalConnect) {
    try {
      await connectGcal(false);
      store.config.gcalEnabled = true;
      saveConfig({ immediate: true }); await refreshGcal(false);
    } catch { toast('구글 캘린더 연결이 취소되었어요.'); }
    return;
  }
  if (t.dataset.gcalRefresh) {
    if (!hasGcalToken()) {
      try { await connectGcal(false); } catch { toast('캘린더 다시 연결을 취소했어요.'); return; }
    }
    await refreshGcal(false);
    return;
  }
  if (t.dataset.toggleCalBlur) { ctx.calBlur = !ctx.calBlur; render(); return; }
  if (t.dataset.revealBlur) { t.classList.toggle('revealed'); return; }
  if (t.dataset.toggleTodo) {
    const td = rec.todos.find((x) => x.id === t.dataset.toggleTodo);
    if (td) { td.done = !td.done; saveDay(ctx.date); updateSyncedTodoStatus(td).catch(() => {}); render(); }
    return;
  }
  if (t.dataset.pushTodoGcal) {
    const td = rec.todos.find((x) => x.id === t.dataset.pushTodoGcal); if (!td) return;
    try {
      if (!hasGcalToken()) await connectGcal(false);
      const synced = await syncTodoToGcal(td, ctx.date, store.config.gcalWriteCalendar || 'primary');
      Object.assign(td, synced); store.config.gcalEnabled = true;
      saveDay(ctx.date); toast('구글 캘린더에 등록했어요! 📅'); await refreshGcal(true); render();
    } catch { toast('캘린더 등록을 위해 다시 연결해 주세요.'); }
    return;
  }
  if (t.dataset.delTodo) {
    const td = rec.todos.find((x) => x.id === t.dataset.delTodo);
    if (td?.gcalEventId) deleteSyncedTodoEvent(td).catch(() => {});
    rec.todos = rec.todos.filter((x) => x.id !== t.dataset.delTodo); saveDay(ctx.date); render(); return;
  }
  if (t.dataset.toggleRoutine) {
    const rid = t.dataset.toggleRoutine;
    const cur = rec.checks[rid] || '';
    const next = cur === '' ? 'O' : cur === 'O' ? 'T' : '';
    rec.checks[rid] = next; saveDay(ctx.date);
    if (next === 'O') {
      const rt = store.routines.find((r) => r.id === rid);
      rewardHabitAction({ floorId: rt?.floorId || '1F', kind: `rt_${rid}`, dateStr: ctx.date });
    }
    render(); return;
  }
  if (t.dataset.pinRoutine) { const rt = store.routines.find((r) => r.id === t.dataset.pinRoutine); if (rt) { rt.pinned = !rt.pinned; saveConfig(); render(); } return; }
  if (t.dataset.addRoutine) { const [floorId, roomId] = t.dataset.addRoutine.split(':'); openRoutineEditor({ floorId, roomId }, render); setTimeout(() => hardenNoAutofill(document), 60); return; }
  if (t.dataset.editRoutine) { openRoutineEditor({ routineId: t.dataset.editRoutine }, render); setTimeout(() => hardenNoAutofill(document), 60); return; }
  if (t.dataset.openMailbox) { openMailboxEditor(ctx.date, render); setTimeout(() => hardenNoAutofill(document), 60); return; }
  if (t.dataset.openMailboxList) { openMailboxList(); return; }

  if (t.dataset.reflectCat) { ctx.reflectCat = t.dataset.reflectCat; ctx.reflectId = ''; render(); return; }
  if (t.dataset.reflectList) { ctx.showReflectList = !ctx.showReflectList; render(); return; }
  if (t.dataset.reflectPick) { ctx.reflectId = t.dataset.reflectPick; ctx.showReflectList = false; render(); return; }
  if (t.dataset.reflectNext) {
    const pool = ctx.reflectCat === 'all' ? SELF_REFLECTION_PROMPTS : SELF_REFLECTION_PROMPTS.filter((p) => p.cat === ctx.reflectCat);
    const curIdx = pool.findIndex((p) => p.id === ctx.reflectId);
    const next = pool[(curIdx + 1) % pool.length] || pool[0];
    ctx.reflectId = next.id; render(); return;
  }
  if (t.dataset.delThought) { rec.thoughtAnswers = (rec.thoughtAnswers || []).filter((x) => x.id !== t.dataset.delThought); saveDay(ctx.date); render(); return; }

  if (t.dataset.toggleOwnpace) { rec.ownPace = !rec.ownPace; saveDay(ctx.date); if (rec.ownPace) rewardHabitAction({ floorId: '2F', kind: 'ownpace', dateStr: ctx.date }); render(); return; }
  if (t.dataset.addPrayer) { const txt = prompt('기도 제목을 적어보세요'); if (txt?.trim()) { store.prayers.unshift({ id: genId('pr'), text: txt.trim(), date: ctx.date, answered: false }); saveConfig({ immediate: true }); render(); } return; }
  if (t.dataset.togglePrayer) { const p = store.prayers.find((x) => x.id === t.dataset.togglePrayer); if (p) { p.answered = !p.answered; saveConfig({ immediate: true }); render(); } return; }
  if (t.dataset.delPrayer) { store.prayers = store.prayers.filter((x) => x.id !== t.dataset.delPrayer); saveConfig({ immediate: true }); render(); return; }
  if (t.dataset.openBookEditor) { openBookEditor(render); setTimeout(() => hardenNoAutofill(document), 60); return; }
  if (t.dataset.openNoteEditor) { openNoteEditor(ctx.date, render); setTimeout(() => hardenNoAutofill(document), 60); return; }
  if (t.dataset.cycleBook) { const b = store.books[t.dataset.cycleBook]; if (b) { b.status = b.status === 'done' ? 'reading' : 'done'; saveBook(b); render(); } return; }
  if (t.dataset.delNote) { const [nid, ds] = t.dataset.delNote.split(':'); await deleteNote(nid, ds); render(); return; }
  if (t.dataset.setWalk) { const w = Number(t.dataset.setWalk); rec.walkTier = rec.walkTier === w ? 0 : w; saveDay(ctx.date); if (rec.walkTier > 0) rewardHabitAction({ floorId: '3F', kind: 'walk', dateStr: ctx.date }); render(); return; }
  if (t.dataset.toggleKidPillar) { const k = t.dataset.toggleKidPillar; rec.kidPillars[k] = !rec.kidPillars[k]; saveDay(ctx.date); if (rec.kidPillars[k]) rewardHabitAction({ floorId: '9F', kind: `kp_${k}`, dateStr: ctx.date }); render(); return; }
  if (t.dataset.pickSlowq) { rec.studyQuestion = t.dataset.pickSlowq; saveDay(ctx.date); render(); return; }
  if (t.dataset.studyMood) { rec.studyMood = t.dataset.studyMood; saveDay(ctx.date); render(); return; }
  if (t.dataset.expCat) { ctx.expCat = t.dataset.expCat; render(); return; }
  if (t.dataset.expMood) { ctx.expMood = t.dataset.expMood; render(); return; }
  if (t.dataset.delExpense) { deleteExpense(ctx.date, t.dataset.delExpense); render(); return; }
  if (t.dataset.toggleHobby) {
    const h = t.dataset.toggleHobby;
    rec.hobbiesDone = rec.hobbiesDone.includes(h) ? rec.hobbiesDone.filter((x) => x !== h) : [...rec.hobbiesDone, h];
    saveDay(ctx.date); if (rec.hobbiesDone.includes(h)) rewardHabitAction({ floorId: '8F', kind: 'hobby', dateStr: ctx.date }); render(); return;
  }
  if (t.dataset.setBedtime) {
    rec.digitalLog.bedtimeOk = t.dataset.setBedtime; saveDay(ctx.date);
    if (rec.digitalLog.bedtimeOk === 'O') rewardHabitAction({ floorId: 'B1', kind: 'bedtime', dateStr: ctx.date });
    render(); return;
  }
  if (t.dataset.toggleAlt) {
    const a = t.dataset.toggleAlt; const arr = rec.digitalLog.altDone || [];
    rec.digitalLog.altDone = arr.includes(a) ? arr.filter((x) => x !== a) : [...arr, a];
    saveDay(ctx.date); render(); return;
  }
});

document.getElementById('brandHomeBtn')?.addEventListener('click', goLobbyInstant);
document.getElementById('unifiedRewardChip')?.addEventListener('click', () => openResourceGuideModal());

document.querySelectorAll('.bnav-btn').forEach((btn) => btn.addEventListener('click', () => {
  const k = btn.dataset.bnav;
  if (k === '1F') goLobbyInstant();
  else if (k === 'elevator') renderElevatorModal(ctx, goFloor, render, toast);
  else if (k === 'decor') openRooftopView();
  else if (k === 'report') openReportModal(7, render);
  else if (k === 'settings') openSettingsModal(ctx, render, () => refreshGcal(false), toast, authControls);
}));

document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', cur);
  try { localStorage.setItem('layer_day_theme', cur); } catch {}
  updateHeaderAndNav();
});

['Elevator', 'Shop', 'Settings', 'Editor', 'Reward', 'Guide'].forEach((name) => {
  document.getElementById(`close${name}Btn`)?.addEventListener('click', () => closeModal(`${name.toLowerCase()}Modal`));
  document.getElementById(`${name.toLowerCase()}Modal`)?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal(`${name.toLowerCase()}Modal`);
  });
});

bindStoreCallbacks({ syncBadge: setSyncBadge, toast });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

initAuthListener(() => {
  normalizeRoomsToFinishedArt();
  ensureYearGoal(ctx.date);
  render();
  refreshGcal(true);
  if (!store.config.onboarded) openOnboardingModal(render);
});
normalizeRoomsToFinishedArt();
ensureYearGoal(ctx.date);
render();
