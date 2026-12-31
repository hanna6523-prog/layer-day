import { signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  COZY_REST_MESSAGES, FLOOR_MAP, HOBBY_LIST, MICRO_WORKOUTS,
  SELF_REFLECTION_PROMPTS, STUDY_TOPIC_IDEAS, WEATHERS, assetUrl,
  detectLang, floorLabel, setLangPref
} from './config.js';
import { bindDecorDrag, handleDecorAction, hydratePlantSprites, playWarmthSound, playWaterSound, spawnStageFx } from './decor.js';
import { hasUnreadMail, renderMainView } from './floors_core.js';
import {
  connectGcal, deleteSyncedTodoEvent, fetchEventsForDate, hasGcalToken,
  syncTodoToGcal, updateSyncedTodoStatus
} from './gcal.js';
import {
  closeModal, openBookEditor, openBookQuoteEditor, openClearWorryModal,
  openFloorTutorial, openGiftModal, openGratitudeEditor, openGuideModal,
  openHomeTipsModal, openMailboxEditor, openMailboxList, openNoteEditor,
  openOnboardingModal, openPauseBreathModal, openPlannerHubModal,
  openQuoteEditor, openReportModal, openResourceGuideModal,
  openRoutineEditor, openSettingsModal, openSoloBuildModal, renderElevatorModal
} from './modals.js';
import {
  addCustomExpenseCat, addCustomHobby, addExpense, addGoalPlanner,
  addStudyCuriosity, addStudyPlan, addStudyTask, auth, bindStoreCallbacks,
  countOpenedDays, deleteBook, deleteCustomExpenseCat, deleteExpense,
  deleteNote, deleteStudyCuriosity, deleteStudyPlan, deleteStudyTask,
  displayFloorNum, genId, getDayRec, getHouseStage, getLocalDateStr,
  getStageInfo, getYM, hasAffordableShopItem, hasClaimableBox,
  initAuthListener, isFloorEnabled, playDing, provider, rewardHabitAction,
  saveBodyRecoverySignal, saveBook, saveConfig, saveDay, saveGratitudeLine,
  sendStudyToHobby, setCozyMode, setHouseStage, setStudyCompassField,
  setStudyFocusTopic, shiftDate, stepStudyRound, store, toggleBodyPart,
  toggleBodyRecoveryChip, toggleGoalStep, toggleStudyTask, waterSoloPot,
  wipeDustTile
} from './store.js';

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

const ctx = {
  lang: detectLang(), view: 'floor', floor: '1F', prevFloor: '1F', date: getLocalDateStr(),
  decorFloor: '1F', decorCat: 'all', bagExpanded: false, hobbyExpanded: false,
  selectedObjId: '', selectedRoofSlot: null, dragSeedId: 'tulip',
  expandedLists: {}, openZoneGuides: {}, openKidRooms: {},
  showDecorHelp: false, showPlantPanel: false,
  reflectCat: 'all', reflectId: '', showReflectList: false,
  lobbyHubOpen: false, lobbyTowerOpen: false, showTodoTime: false,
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
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2700);
}

function playFxAfterModal(kind, targetPos = null, label = '') {
  setTimeout(() => {
    if (kind === 'water') playWaterSound();
    else if (kind === 'warmth' || kind === 'plane') playWarmthSound();
    spawnStageFx(kind, targetPos, label);
  }, 220);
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

function updateHeaderAndNav() {
  const mood = store.config.houseMood || 'french_wood';
  let font = store.config.fontFamily || 'dodum';
  if (font === 'gaegu') { font = 'poor'; store.config.fontFamily = font; }
  else if (font === 'default') { font = 'sunflower'; store.config.fontFamily = font; }

  document.documentElement.setAttribute('data-mood', mood);
  document.documentElement.setAttribute('data-font', font);
  document.documentElement.setAttribute('data-cozy', store.config.cozyMode ? '1' : '0');
  try {
    localStorage.setItem('layer_day_mood', mood);
    localStorage.setItem('layer_day_font', font);
    localStorage.setItem('layer_day_cozy', store.config.cozyMode ? '1' : '0');
  } catch {}

  const d = store.decor;
  const chip = document.getElementById('unifiedRewardChip');
  if (chip) {
    chip.innerHTML = `
      <span class="u-seg"><img src="${assetUrl('icon_coin.png')}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><em style="display:none;font-style:normal;">✦</em>${d.coins || 0}</span>
      <span class="u-dot">·</span>
      <span class="u-seg"><img src="${assetUrl('icon_water.png')}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" /><em style="display:none;font-style:normal;">💧</em>${d.waterDrops || 0}</span>
      <span class="u-dot">·</span>
      <span class="u-seg">🕯️${d.warmth || 0}</span>
      <span class="u-dot">·</span>
      <span class="u-seg">🌱${d.seeds || 0}</span>`;
  }

  const cozyBtn = document.getElementById('cozyToggleBtn');
  if (cozyBtn) {
    const on = Boolean(store.config.cozyMode);
    cozyBtn.classList.toggle('active', on);
    cozyBtn.textContent = on ? '🛋️ 쉬는 중' : '🛋️ 쉬기';
  }

  const litMini = document.getElementById('headerLitMini');
  if (litMini) {
    const opened = countOpenedDays(getYM(ctx.date));
    const stInfo = getStageInfo();
    litMini.textContent = `🏠 ${stInfo.short} · 이번 달 ${opened}일`;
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
    const activeFid = ctx.decorFloor || '1F';
    const f = FLOOR_MAP[activeFid] || FLOOR_MAP['1F'];
    const lbl = floorLabel(activeFid, ctx.lang, store.config.devotionOn);
    const dNum = displayFloorNum(activeFid);
    ind.innerHTML = `
      <div class="floor-badge">
        <span class="floor-num">꾸미기</span>
        <img src="${assetUrl(f.badge)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
        <span style="display:none;font-size:1.55rem;">${f.icon}</span>
        <span>${dNum} ${lbl.name}</span>
      </div>
      <div style="display:flex;gap:5px;align-items:center;">
        ${activeFid !== '1F' ? `<button class="btn btn-soft btn-sm" id="indBackRoomBtn" type="button">← ${dNum}로</button>` : ''}
        <button class="btn btn-primary btn-sm" id="indLobbyBtn" type="button">🏠 내 집</button>
        <button class="btn ${ctx.showDecorHelp ? 'btn-primary' : 'btn-soft'} help-big-btn" id="indHelpBtn" type="button" title="꾸미기 도움말">? 도움말</button>
      </div>`;
    document.getElementById('indBackRoomBtn')?.addEventListener('click', () => goFloor(activeFid));
    document.getElementById('indLobbyBtn')?.addEventListener('click', goLobbyInstant);
    document.getElementById('indHelpBtn')?.addEventListener('click', () => { ctx.showDecorHelp = !ctx.showDecorHelp; render(); });
  }

  document.querySelectorAll('.bnav-btn').forEach((b) => {
    const k = b.dataset.bnav;
    const act = (k === '1F' && ctx.view === 'floor' && ctx.floor === '1F')
      || (k === 'decor' && ctx.view === 'decor');
    b.classList.toggle('active', act);
  });

  const dotLobby = document.getElementById('dotLobby');
  const dotDecor = document.getElementById('dotDecor');
  const dotMail = document.getElementById('dotMail');
  const unreadMail = hasUnreadMail(ctx.date);
  if (dotLobby) dotLobby.style.display = hasClaimableBox(ctx.date) ? 'block' : 'none';
  if (dotDecor) dotDecor.style.display = (getHouseStage() >= 1 && (hasAffordableShopItem() || (d.waterDrops || 0) > 0 || (d.seeds || 0) > 0)) ? 'block' : 'none';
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
    if (!silent) toast('일정 연결 시간이 지나 [↻ 일정 다시 연결]을 한 번 눌러주세요.');
    render();
  }
}

function goFloor(rawTarget) {
  let targetFloor = rawTarget === '4K' ? '9F' : rawTarget;
  if (targetFloor === '6F' || !isFloorEnabled(targetFloor)) {
    toast('아직 열리지 않은 방이에요! 집이 한 단계 더 넓어지면 열려요.');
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
  if (ctx.view === 'floor' && !isFloorEnabled(ctx.floor)) ctx.floor = '1F';
  updateHeaderAndNav();
  const main = document.getElementById('appMain');
  main.innerHTML = renderMainView(ctx);
  hydratePlantSprites(main);
  bindDecorDrag(main, ctx, render, toast);
  bindMascotDrag(main);
  bindMainInputs(main);
}

function bindMainInputs(main) {
  main.querySelector('#datePickerInput')?.addEventListener('change', (e) => { ctx.date = e.target.value || getLocalDateStr(); ctx.gcalEvents = null; render(); refreshGcal(true); });
  main.querySelector('#wordOfDayInput')?.addEventListener('change', (e) => { getDayRec(ctx.date).wordOfDay = e.target.value; saveDay(ctx.date); render(); });

  const submitGratitude = () => {
    const val = main.querySelector('#gratitudeInput')?.value.trim() || '';
    saveGratitudeLine(ctx.date, val);
    if (val) {
      toast('오늘 감사한 일 1줄을 남겼어요! 💛');
      render();
      playFxAfterModal('water', null, '💧 물 +1 · 감사 기록 완료!');
    } else render();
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

  main.querySelectorAll('[data-plant-type]').forEach((sel) => sel.addEventListener('change', () => {
    const fid = sel.dataset.plantType;
    if (!store.decor.plants[fid]) store.decor.plants[fid] = { type: sel.value, water: 0 };
    else store.decor.plants[fid].type = sel.value;
    const plObj = (store.decor.rooms[fid]?.placed || []).find((o) => o.kind === 'plant');
    if (plObj) plObj.itemId = sel.value;
    saveConfig({ immediate: true }); render();
  }));
  main.querySelectorAll('[data-room-mood]').forEach((sel) => sel.addEventListener('change', () => {
    store.decor.rooms[sel.dataset.roomMood].mood = sel.value; saveConfig({ immediate: true }); render();
  }));

  const submitTodo = () => {
    const txt = main.querySelector('#newTodoText')?.value.trim(); if (!txt) return;
    const time = main.querySelector('#newTodoTime')?.value || '';
    getDayRec(ctx.date).todos.push({ id: genId('td'), text: txt, time, done: false });
    ctx.showTodoTime = false;
    saveDay(ctx.date); render();
  };
  main.querySelector('#addTodoBtn')?.addEventListener('click', submitTodo);
  main.querySelector('#newTodoText')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitTodo(); });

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

  const t = e.target.closest('[data-wipe-dust],[data-solo-pause],[data-solo-clear],[data-solo-build],[data-solo-water],[data-toggle-lobby-tower],[data-open-book-quote],[data-toggle-body-part],[data-toggle-body-chip],[data-set-stage],[data-toggle-cozy],[data-del-book],[data-toggle-kid-room],[data-open-gratitude],[data-open-home-tips],[data-pick-micro],[data-toggle-micro],[data-pick-meal-rec],[data-toggle-meal-tag],[data-del-meal],[data-chore-cat],[data-toggle-chore],[data-toggle-declutter-zone],[data-toggle-zone-guide],[data-pick-study-idea],[data-study-field],[data-study-to-hobby],[data-del-curiosity],[data-roll-hobby],[data-hobby-drink],[data-pick-kid-q],[data-toggle-kid-teach],[data-close-mascot],[data-mascot-next],[data-toggle-list],[data-open-gift-modal],[data-toggle-hobby-expand],[data-cycle-weather],[data-open-planner-hub],[data-add-study-plan],[data-step-study-round],[data-del-study-plan],[data-add-study-task],[data-toggle-study-task],[data-del-study-task],[data-quick-add-goal],[data-toggle-goal-step],[data-open-elev],[data-toggle-lobby-hub],[data-toggle-todo-time],[data-back-lobby],[data-shift-date],[data-go-today],[data-toggle-rest],[data-open-report],[data-open-resource-guide],[data-open-settings-floors],[data-next-quote],[data-open-quote-editor],[data-go-floor],[data-quick-decor],[data-open-guide],[data-set-weather],[data-pick-ticket],[data-gcal-connect],[data-gcal-refresh],[data-toggle-cal-blur],[data-reveal-blur],[data-toggle-todo],[data-push-todo-gcal],[data-del-todo],[data-toggle-routine],[data-pin-routine],[data-add-routine],[data-edit-routine],[data-open-mailbox],[data-open-mailbox-list],[data-reflect-cat],[data-reflect-next],[data-reflect-list],[data-reflect-pick],[data-del-thought],[data-toggle-ownpace],[data-add-prayer],[data-toggle-prayer],[data-del-prayer],[data-open-book-editor],[data-open-note-editor],[data-cycle-book],[data-del-note],[data-set-walk],[data-toggle-kid-pillar],[data-pick-slowq],[data-study-mood],[data-exp-cat],[data-exp-mood],[data-del-expense],[data-toggle-hobby],[data-set-bedtime],[data-toggle-alt]');
  if (!t) return;

  const rec = getDayRec(ctx.date);

  if (t.dataset.wipeDust !== undefined) {
    const res = wipeDustTile(Number(t.dataset.wipeDust));
    if (res.ok) {
      render();
      if (res.allDone) playFxAfterModal('harvest', null, '🎉 먼지를 다 닦았어요! 옥상 텃밭이 열렸어요!');
      else spawnStageFx('warmth', null, `✨ 반짝반짝 (${res.doneCnt}/9칸 닦음)`);
    }
    return;
  }

  if (t.dataset.soloPause) {
    openPauseBreathModal(ctx.date, () => {
      render();
      playFxAfterModal('warmth', null, '🕯️ 온기 +1 · 집이 더 튼튼해졌어요');
    }, toast);
    return;
  }

  if (t.dataset.soloClear) {
    openClearWorryModal(ctx.date, () => {
      render();
      playFxAfterModal('plane', null, '✈️ 걱정을 창밖으로 멀리 날렸어요');
    }, toast);
    return;
  }

  if (t.dataset.soloBuild) {
    openSoloBuildModal(ctx.date, () => {
      render();
      playFxAfterModal('water', null, '💧 물 +1 · 오늘의 1가지를 세웠어요!');
    }, toast);
    return;
  }

  if (t.dataset.soloWater) {
    const res = waterSoloPot(ctx.date);
    if (!res.ok) {
      toast('물방울이 없어요! [세움]에서 오늘 1가지를 적으면 물방울이 생겨요.');
      return;
    }
    render();
    if (res.harvested) {
      spawnStageFx('harvest', { x: 80, y: 74 }, '🌸 화분 꽃이 활짝 피었어요! (+20✦)');
    } else {
      playWaterSound();
      spawnStageFx('water', { x: 80, y: 74 }, `💧 물 톡! (${res.water}/3단계)`);
    }
    return;
  }

  if (t.dataset.toggleLobbyTower) {
    ctx.lobbyTowerOpen = !ctx.lobbyTowerOpen;
    render();
    return;
  }

  if (t.dataset.openBookQuote) {
    openBookQuoteEditor(ctx.date, () => {
      render();
      playFxAfterModal('water', null, '💧 물 +1 · 책 1문장을 남겼어요!');
    }, toast);
    return;
  }

  if (t.dataset.toggleBodyPart) {
    toggleBodyPart(ctx.date, t.dataset.toggleBodyPart);
    render();
    return;
  }

  if (t.dataset.toggleBodyChip) {
    const added = toggleBodyRecoveryChip(ctx.date, t.dataset.toggleBodyChip);
    render();
    if (added) playFxAfterModal('water', null, '💧 물 +2 · 몸 돌보기 완료!');
    return;
  }

  if (t.dataset.setStage !== undefined) {
    const next = setHouseStage(Number(t.dataset.setStage));
    toast(`🏠 우리 집이 [${getStageInfo(next).short}](으)로 바뀌었어요!`);
    render();
    return;
  }

  if (t.dataset.toggleCozy) {
    const res = setCozyMode(!store.config.cozyMode, ctx.date);
    render();
    if (res.cozyMode) {
      const m = COZY_REST_MESSAGES[Math.floor(Math.random() * COZY_REST_MESSAGES.length)];
      toast(m);
      playWarmthSound();
      spawnStageFx('warmth', null, res.grantedWarmth ? '🕯️ 온기 +1 · 오늘은 푹 쉬어가요' : '🛋️ 오늘은 편하게 쉬는 중이에요');
    } else {
      toast('다시 일상 화면으로 돌아왔어요.');
    }
    return;
  }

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

  if (t.dataset.openGratitude) {
    openGratitudeEditor(ctx.date, () => {
      render();
      playFxAfterModal('water', null, '💧 물 +1 · 감사 1줄 저장!');
    }, toast);
    return;
  }
  if (t.dataset.openHomeTips) { openHomeTipsModal(render, toast); return; }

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

  if (t.dataset.openPlannerHub) { openPlannerHubModal(t.dataset.openPlannerHub, render, toast); return; }

  if (t.dataset.addStudyPlan) {
    const ownerId = t.dataset.addStudyPlan;
    const sub = document.querySelector(`[data-sp-sub="${ownerId}"]`)?.value.trim();
    if (!sub) { toast('과목이나 교재 이름을 입력해 주세요.'); return; }
    const examDate = document.querySelector(`[data-sp-date="${ownerId}"]`)?.value || '';
    const targetRounds = document.querySelector(`[data-sp-rounds="${ownerId}"]`)?.value || 3;
    addStudyPlan({ ownerId, subject: sub, examDate, targetRounds });
    toast(`'${sub}' 학습 계획을 추가했어요!`);
    render(); return;
  }
  if (t.dataset.stepStudyRound) { stepStudyRound(t.dataset.stepStudyRound); render(); return; }
  if (t.dataset.delStudyPlan) { if (confirm('이 학습 과목을 삭제할까요?')) { deleteStudyPlan(t.dataset.delStudyPlan); render(); } return; }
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
    render();
    if (rec.restDay) { playWarmthSound(); spawnStageFx('warmth', null, '🕯️ 오늘은 쉬어가는 날이에요'); }
    return;
  }
  if (t.dataset.openReport) {
    const val = t.dataset.openReport;
    openReportModal(val === 'awards' || val === 'postcard' || val === 'qna' || val === 'analysis' ? val : 'postcard', render, toast, ctx.date);
    return;
  }
  if (t.dataset.openResourceGuide) { openResourceGuideModal(); return; }
  if (t.dataset.openSettingsFloors) { ctx.settingsTab = 'floors'; openSettingsModal(ctx, render, () => refreshGcal(false), toast, authControls); return; }
  if (t.dataset.nextQuote) { ctx.quoteOffset++; render(); return; }
  if (t.dataset.openQuoteEditor) { openQuoteEditor(render); return; }
  if (t.dataset.quickDecor) {
    e.stopPropagation();
    if (getHouseStage() < 1) {
      toast('0단계 방 안의 먼지 9칸을 먼저 닦으면 방 꾸미기가 열려요!');
      return;
    }
    if (ctx.view === 'floor') ctx.prevFloor = ctx.floor;
    ctx.view = 'decor'; ctx.decorFloor = t.dataset.quickDecor === 'RF' ? '1F' : t.dataset.quickDecor;
    ctx.selectedObjId = ''; ctx.bagExpanded = false; ctx.showDecorHelp = false; ctx.showPlantPanel = false;
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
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
  if (t.dataset.addRoutine) { const [floorId, roomId] = t.dataset.addRoutine.split(':'); openRoutineEditor({ floorId, roomId }, render); return; }
  if (t.dataset.editRoutine) { openRoutineEditor({ routineId: t.dataset.editRoutine }, render); return; }
  if (t.dataset.openMailbox) { openMailboxEditor(ctx.date, render); return; }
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
  if (t.dataset.openBookEditor) { openBookEditor(render); return; }
  if (t.dataset.openNoteEditor) { openNoteEditor(ctx.date, render); return; }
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
    if (rec.digitalLog.bedtimeOk === 'O') {
      rewardHabitAction({ floorId: 'B1', kind: 'bedtime', dateStr: ctx.date });
      render();
      playFxAfterModal('warmth', null, '🕯️ 온기 +1 · 오늘 밤도 푹 쉬어요');
      return;
    }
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
document.getElementById('cozyToggleBtn')?.addEventListener('click', () => {
  const res = setCozyMode(!store.config.cozyMode, ctx.date);
  render();
  if (res.cozyMode) {
    const m = COZY_REST_MESSAGES[Math.floor(Math.random() * COZY_REST_MESSAGES.length)];
    toast(m);
    playWarmthSound();
    spawnStageFx('warmth', null, res.grantedWarmth ? '🕯️ 온기 +1 · 오늘은 푹 쉬어가요' : '🛋️ 오늘은 편하게 쉬는 중이에요');
  } else {
    toast('다시 일상 화면으로 돌아왔어요.');
  }
});

document.querySelectorAll('.bnav-btn').forEach((btn) => btn.addEventListener('click', () => {
  const k = btn.dataset.bnav;
  if (k === '1F') goLobbyInstant();
  else if (k === 'elevator') renderElevatorModal(ctx, goFloor, render, toast);
  else if (k === 'decor') {
    if (getHouseStage() < 1) {
      toast('0단계 방 안 먼지 9칸을 먼저 닦으면 방 꾸미기가 열려요!');
      return;
    }
    if (ctx.view === 'floor') {
      ctx.prevFloor = ctx.floor;
      ctx.decorFloor = (ctx.floor !== 'RF' && isFloorEnabled(ctx.floor)) ? ctx.floor : '1F';
    }
    ctx.view = 'decor'; ctx.selectedObjId = ''; ctx.bagExpanded = false; ctx.showDecorHelp = false; ctx.showPlantPanel = false;
    render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  else if (k === 'report') openReportModal('postcard', render, toast, ctx.date);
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
  render();
  refreshGcal(true);
  if (!store.config.onboarded) openOnboardingModal(render);
});
render();
