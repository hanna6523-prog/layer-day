import {
  BEDTIME_STANDARDS, BODY_FATIGUE_PARTS, BODY_RECOVERY_CHIPS, CHORE_CATS,
  COZY_REST_MESSAGES, DECLUTTER_ZONES, EXPENSE_MOODS, FLOOR_MAP, FLOOR_ORDER,
  HOBBY_CAFE_DRINKS, HOBBY_LIST, HOUSE_STAGES, KID_HAVRUTA_CHIPS, KID_PILLARS,
  MEAL_RECOMMENDATIONS, MEAL_TAGS, MICRO_WORKOUTS, READING_GENRES,
  REFLECTION_CATS, SELF_REFLECTION_PROMPTS, SLOW_THINKING_CHIPS, STUDY_FIELDS,
  TICKET_SUGGESTIONS, WISDOM_QUOTES, assetUrl, floorLabel, itemObj, weatherObj
} from './config.js';
import { getCachedEvents, hasGcalToken } from './gcal.js';
import {
  analyzeDailyMeals, calcDDay, displayFloorNum, displayRoomCode,
  ensureDefaultRoutines, ensureDevotionRoutines, esc, getAllExpenseCats,
  getDayRec, getHealthAxesStatus, getHouseStage, getLocalDateStr, getStageInfo,
  getYM, isFloorEnabled, store
} from './store.js';
import { renderDecorView } from './decor.js';

const MASCOTS_4 = [
  'mascot_cheung_wink.png',
  'mascot_cheung_cheer.png',
  'mascot_cheung_elev.png',
  'mascot_cheung_letter.png'
];

const LOBBY_GUIDES = [
  { file: 'mascot_cheung_wink.png', msg: '잠깐 쉬고, 걱정을 비우고, 오늘 1가지만 세워도 충분해요!' },
  { file: 'mascot_cheung_cheer.png', msg: '바닥 화분을 톡 누르면 물방울이 날아가며 쑥쑥 자라요!' },
  { file: 'mascot_cheung_elev.png', msg: '기록이 쌓이면 옥상 텃밭부터 새 방들이 하나씩 열려요!' },
  { file: 'mascot_cheung_letter.png', msg: '우편함에서 오늘의 4줄 엽서와 나만의 시상식을 볼 수 있어요!' }
];

const roomTagHtml = (fid, suffix) => `<span class="room-code-pill">${displayRoomCode(fid, suffix)}</span>`;
const isListOpen = (ctx, key) => Boolean(ctx.expandedLists?.[key]);

function moreBtnHtml(ctx, key, total, limit, unit = '개') {
  if (total <= limit) return '';
  const open = isListOpen(ctx, key);
  return `
    <button class="expand-toggle-btn" data-toggle-list="${key}" type="button">
      ${open ? `▲ ${limit}${unit}만 간단히 보기` : `▼ 더 보기 (+${total - limit}${unit})`}
    </button>`;
}

export function hasUnreadMail(today = getLocalDateStr()) {
  const seenAt = store.config.lastMailSeenAt || 0;
  if (!seenAt) return true;

  const latestMailAt = (store.mailbox || []).reduce((mx, m) => Math.max(mx, m.createdAt || 0), 0);
  if (latestMailAt > seenAt) return true;

  const ym = getYM(today);
  const latestDayAt = Object.values(store.daysByMonth?.[ym] || {}).reduce((mx, d) => Math.max(mx, d?.updatedAt || 0), 0);
  if (latestDayAt > seenAt) return true;

  const latestNoteAt = Object.values(store.notesByMonth?.[ym] || {}).reduce((mx, n) => Math.max(mx, n?.updatedAt || 0), 0);
  if (latestNoteAt > seenAt) return true;

  const latestExpAt = (store.expensesByMonth?.[ym] || []).reduce((mx, e) => {
    const ts = parseInt(String(e?.id || '').split('_')[1] || '0', 36);
    return Number.isFinite(ts) ? Math.max(mx, ts) : mx;
  }, 0);
  if (latestExpAt > seenAt) return true;

  const isWeeklyDay = new Date(today + 'T00:00:00').getDay() === 0 || today.endsWith('-01');
  if (isWeeklyDay && store.config.lastMailSeenDate !== today) return true;
  return false;
}

function floatingCheungHtml(ctx, floorId) {
  const f = FLOOR_MAP[floorId] || FLOOR_MAP['1F'];
  const dNum = displayFloorNum(floorId);
  const slides = floorId === '1F'
    ? LOBBY_GUIDES
    : [
        { file: f.mascot || MASCOTS_4[0], msg: f.mascotMsg || f.tipKo },
        { file: MASCOTS_4[1], msg: `오늘 딱 한 가지: ${f.actKo}` },
        { file: MASCOTS_4[2], msg: `체크하면 받는 선물: ${f.rewKo}` },
        { file: MASCOTS_4[3], msg: floorId === 'RF' ? '씨앗이나 물을 끌어 화분 안에 쏙 넣어 키워봐!' : '위 [🛋️ 꾸미기]로 내 방을 자유롭게 꾸며봐!' }
      ];
  const idx = (ctx.mascotTipIdx || 0) % slides.length;
  const cur = slides[idx];

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const defaultX = Math.max(8, vw - 130);
  const defaultY = Math.max(140, vh - 235);
  const rawX = typeof ctx.mascotPos?.x === 'number' ? ctx.mascotPos.x : defaultX;
  const rawY = typeof ctx.mascotPos?.y === 'number' ? ctx.mascotPos.y : defaultY;
  const px = Math.max(0, Math.min(vw - 122, rawX));
  const py = Math.max(64, Math.min(vh - 190, rawY));
  const openSide = px < vw * 0.48 ? 'open-right' : 'open-left';

  return `
    <div class="cheung-float-widget" id="cheungFloatWidget" style="left:${px}px;top:${py}px;">
      <button class="cheung-drag-btn" id="cheungDragBtn" type="button" title="끌어서 이동 · 톡 눌러 안내 보기">
        <img src="${assetUrl(cur.file)}" alt="층층이" draggable="false"
             onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='./assets/${cur.file}';}else{this.style.display='none';this.nextElementSibling.style.display='inline';}" />
        <span class="mascot-fb">${f.icon}</span>
        ${ctx.mascotOpen ? '' : `<span class="cheung-tip-dot">💬 팁</span>`}
      </button>
      ${ctx.mascotOpen ? `
        <div class="cheung-pop-bubble ${openSide}">
          <div class="cheung-pop-head">
            <span>✨ ${floorId === '1F' ? '내 집 안내' : `${dNum} 안내`} (${idx + 1}/${slides.length})</span>
            <button class="cheung-pop-close" data-close-mascot="1" type="button" aria-label="안내 닫기">✕</button>
          </div>
          <div class="cheung-pop-msg" data-mascot-next="1">${esc(cur.msg)}</div>
          <div class="cheung-pop-foot" data-mascot-next="1">
            <span>끌어 위치 이동</span>
            <span>다음 팁 ›</span>
          </div>
        </div>` : ''}
    </div>`;
}

function dateStripHtml(dateStr, isLobby = false) {
  const d = new Date(dateStr + 'T00:00:00');
  const wk = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  const mm = d.getMonth() + 1;
  const dd = d.getDate();
  const isToday = dateStr === getLocalDateStr();
  const rec = getDayRec(dateStr);
  const wx = weatherObj(rec.weather);

  return `
    <div class="date-strip">
      <div class="date-strip-left">
        <button class="date-arrow-btn" data-shift-date="-1" type="button" aria-label="이전 날">‹</button>
        <label class="date-label-btn" title="날짜 선택">
          <span>${mm}. ${dd} (${wk})</span>
          <input class="date-native-overlay" id="datePickerInput" type="date" value="${dateStr}" />
        </label>
        <button class="date-arrow-btn" data-shift-date="1" type="button" aria-label="다음 날">›</button>
        ${!isToday ? `<button class="soft-pill-btn" style="padding:3px 8px;font-size:0.74rem;" data-go-today="1" type="button">오늘</button>` : ''}
        <button class="date-wx-pill" data-cycle-weather="1" type="button" title="톡 눌러 오늘 날씨 바꾸기">
          <img src="${assetUrl(wx.file)}" alt="${wx.ko}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
          <span style="display:none;">${wx.icon}</span>
          <span>${wx.ko}</span>
          <span class="wx-caret">▾</span>
        </button>
      </div>

      <div class="date-strip-right">
        <button class="soft-pill-btn ${rec.restDay ? 'active' : ''}" data-toggle-rest="1" type="button">🌿 쉬어가기</button>
        ${isLobby ? `<button class="soft-pill-btn warm" data-open-guide="1" type="button">🗺️ 안내도</button>` : ''}
      </div>
    </div>`;
}

function roomFloorBarHtml(ctx, floorId) {
  const f = FLOOR_MAP[floorId] || FLOOR_MAP['1F'];
  const lbl = floorLabel(floorId, ctx.lang, store.config.devotionOn);
  const dNum = displayFloorNum(floorId);
  const canDecor = floorId !== 'RF' && getHouseStage() >= 1;
  return `
    <div class="room-floor-bar">
      <div class="floor-badge">
        <span class="floor-num">${dNum}</span>
        <img src="${assetUrl(f.badge)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
        <span style="display:none;font-size:1.55rem;">${f.icon}</span>
        <span>${esc(lbl.name)}</span>
      </div>
      <div style="display:flex;gap:5px;align-items:center;">
        ${canDecor ? `<button class="btn btn-primary btn-sm" data-quick-decor="${floorId}" type="button">🛋️ 꾸미기</button>` : ''}
        <button class="btn btn-soft btn-sm" data-back-lobby="1" type="button">🏠 내 집</button>
        <button class="btn btn-soft btn-sm elev-nav-btn" data-open-elev="1" type="button" title="층 이동 엘리베이터">
          <img src="${assetUrl('nav_elev.png')}" alt="층 이동" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
          <span style="display:none;font-size:1.35rem;">🛗</span>
        </button>
      </div>
    </div>`;
}

function wisdomCardHtml(ctx, floorId) {
  const loc = store.config.wisdomLocation || 'B1';
  if (loc !== floorId) return '';
  const pool = [
    ...(store.customQuotes || []),
    ...(store.config.devotionOn ? WISDOM_QUOTES.devotion : []),
    ...WISDOM_QUOTES.common
  ];
  const daySeed = Number(ctx.date.replace(/-/g, '')) || 0;
  const q = pool[(daySeed + (ctx.quoteOffset || 0)) % pool.length];
  return `
    <div class="wisdom-card">
      <div style="flex:1;min-width:0;">
        <div style="font-size:0.8rem;font-weight:800;color:var(--amber-text);margin-bottom:2px;">✨ 오늘의 한 줄</div>
        <div class="wisdom-text">“${esc(q.ko)}”</div>
        <div class="wisdom-src">— ${esc(q.src)}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;">
        <button class="btn btn-soft btn-sm" data-next-quote="1" type="button" title="다른 문구 보기">🎲</button>
        <button class="btn btn-soft btn-sm" data-open-quote-editor="1" type="button" title="내 문구 추가">+문구</button>
      </div>
    </div>`;
}

function roomBgLayerHtml(floorId, useAltBg = false) {
  const f = FLOOR_MAP[floorId];
  const primaryImg = (useAltBg && f?.altRoomImg) ? f.altRoomImg : (f?.roomImg || 'room_bg_wide.png');
  const fbSrc = floorId === 'B1' ? 'room_b1_night.png' : 'room_bg_wide.png';
  return `
    <div class="room-atmos-bg">
      <img src="${assetUrl(primaryImg)}" alt="${esc(f?.ko || '')}"
           onerror="const s=Number(this.dataset.fb||0);if(s===0){this.dataset.fb='1';this.src='${assetUrl(fbSrc)}';}else if(s===1){this.dataset.fb='2';this.src='${assetUrl('Room_bg_wide.png')}';}else{this.parentElement.style.display='none';}" />
    </div>`;
}

function roomAtmosHeroHtml(ctx, floorId, firstCardHtml = '') {
  return `
    <section class="room-atmos-hero">
      ${roomBgLayerHtml(floorId, false)}
      <div class="room-atmos-content">
        ${roomFloorBarHtml(ctx, floorId)}
        ${wisdomCardHtml(ctx, floorId)}
        ${firstCardHtml}
      </div>
    </section>`;
}

function roomUnitHtml(floorId, innerCardHtml, useAltBg = false) {
  return `
    <section class="room-unit-card">
      ${roomBgLayerHtml(floorId, useAltBg)}
      <div class="room-atmos-content">
        ${innerCardHtml}
      </div>
    </section>`;
}

function routineRowsHtml(ctx, floorId, roomId, dateStr, title, hideAdd = false) {
  ensureDefaultRoutines(floorId);
  if (floorId === '2F') ensureDevotionRoutines();
  const rec = getDayRec(dateStr);
  const list = store.routines.filter((r) => {
    if (r.floorId !== floorId) return false;
    if (floorId === '2F' && !store.config.devotionOn && (r.roomId === '202_dev' || r.roomId === '203')) return false;
    if (roomId && r.roomId !== roomId) return false;
    return true;
  });
  const listKey = `rt_${floorId}_${roomId || 'all'}`;
  const vis = isListOpen(ctx, listKey) ? list : list.slice(0, 3);

  return `
    <section class="card">
      <div class="card-head">
        <div class="card-title">${title}</div>
        ${hideAdd ? '' : `<button class="btn btn-soft btn-sm" data-add-routine="${floorId}:${roomId || ''}" type="button">+ 추가 / 예시 담기</button>`}
      </div>
      <div class="list">
        ${vis.length ? vis.map((r) => {
          const st = rec.checks[r.id] || '';
          const isGrat = (r.label || '').includes('감사');
          const isBook15 = r.roomId === '202_book' || (r.label || '').includes('책 15분') || (r.label || '').includes('1문장');
          const clickAttr = isGrat ? 'data-open-gratitude="1" style="cursor:pointer;"' : (isBook15 ? 'data-open-book-quote="1" style="cursor:pointer;"' : '');
          return `
            <div class="routine-row ${st ? 'status-' + st : ''}">
              <button class="status-box" data-toggle-routine="${r.id}" type="button">${st === 'O' ? '✓' : st === 'T' ? '△' : ''}</button>
              <div class="row-main" ${clickAttr}>
                <div class="row-title">${esc(r.label)}</div>
                ${isGrat && rec.gratitude ? `<div class="row-sub" style="color:var(--primary);font-weight:700;">💛 ${esc(rec.gratitude)}</div>` : ''}
                ${isBook15 && rec.bookQuote ? `<div class="row-sub" style="color:var(--primary);font-weight:700;">📖 “${esc(rec.bookQuote)}”${rec.bookQuoteTitle ? ` — ${esc(rec.bookQuoteTitle)}` : ''}</div>` : ''}
              </div>
              ${isGrat ? `<button class="btn btn-soft btn-sm" data-open-gratitude="1" type="button" title="감사 1줄 적기">✍️</button>` : ''}
              ${isBook15 ? `<button class="btn btn-soft btn-sm" data-open-book-quote="1" type="button" title="책 1문장 남기기">📖</button>` : ''}
              <button class="btn btn-soft btn-sm" data-pin-routine="${r.id}" type="button">${r.pinned ? '★' : '☆'}</button>
              <button class="btn btn-soft btn-sm" data-edit-routine="${r.id}" type="button">수정</button>
            </div>`;
        }).join('') : `<div class="empty">아직 항목이 없어요. 위 버튼에서 예시를 담아보세요.</div>`}
      </div>
      ${moreBtnHtml(ctx, listKey, list.length, 3)}
    </section>`;
}

function renderStudyPlannerBlock(ctx, ownerId, title, placeholderSub, showPlannerLink = false) {
  const plans = (store.studyPlans || []).filter((p) => p.ownerId === ownerId);
  const listKey = `sp_${ownerId}`;
  const visPlans = isListOpen(ctx, listKey) ? plans : plans.slice(0, 2);

  return `
    <div style="margin-top:8px;">
      <div class="card-head">
        <div class="card-title">${title} <span class="pill pill-blue">${plans.length}과목</span></div>
        ${showPlannerLink ? `<button class="btn btn-soft btn-sm" style="padding:4px 9px;font-size:0.78rem;" data-open-planner-hub="goal" type="button">🧭 전체 계획</button>` : ''}
      </div>
      <div class="sp-form">
        <input class="input" data-sp-sub="${ownerId}" placeholder="${esc(placeholderSub)}" />
        <div class="sp-form-row">
          <label class="sp-mini-field">
            <span>📅 목표일</span>
            <input data-sp-date="${ownerId}" type="date" />
          </label>
          <label class="sp-mini-field">
            <span>🔁 목표 횟수</span>
            <input data-sp-rounds="${ownerId}" type="number" min="1" max="20" value="3" />
            <span>회</span>
          </label>
          <button class="btn btn-primary btn-sm" style="margin-left:auto;" data-add-study-plan="${ownerId}" type="button">+ 과목 추가</button>
        </div>
      </div>
      <div class="list">
        ${visPlans.length ? visPlans.map((p) => {
          const dd = calcDDay(p.examDate);
          const pct = Math.round(((p.doneRounds || 0) / Math.max(1, p.targetRounds || 1)) * 100);
          return `
            <div class="study-plan-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:6px;font-weight:900;">
                  <span>📘 ${esc(p.subject)}</span>
                  ${dd ? `<span class="dday-badge">${dd}</span>` : ''}
                </div>
                <div style="display:flex;gap:5px;align-items:center;">
                  <button class="btn btn-primary btn-sm" style="padding:4px 9px;" data-step-study-round="${p.id}" type="button">${p.doneRounds}/${p.targetRounds}회 +1</button>
                  <button class="btn btn-soft btn-sm" style="padding:4px 8px;" data-del-study-plan="${p.id}" type="button">×</button>
                </div>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
              <div class="list" style="gap:4px;">
                ${(p.tasks || []).map((t) => `
                  <div class="milestone-row ${t.done ? 'done' : ''}">
                    <button class="status-box" style="width:26px;height:26px;border-radius:7px;font-size:0.82rem;${t.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-toggle-study-task="${p.id}:${t.id}" type="button">${t.done ? '✓' : ''}</button>
                    <div class="row-main"><div class="row-title" style="font-size:0.86rem;">${esc(t.text)}</div></div>
                    <button class="btn btn-soft btn-sm" style="padding:2px 6px;" data-del-study-task="${p.id}:${t.id}" type="button">×</button>
                  </div>`).join('')}
              </div>
              <div class="inline-add">
                <input class="input" data-st-in="${p.id}" style="padding:6px 9px;font-size:0.84rem;" placeholder="오늘 공부할 단원·쪽수 추가" />
                <button class="btn btn-soft btn-sm" data-add-study-task="${p.id}" type="button">+ 할 일</button>
              </div>
            </div>`;
        }).join('') : `<div class="empty">시험·교재 과목을 추가하면 목표일과 진행 상황을 체크할 수 있어요.</div>`}
      </div>
      ${moreBtnHtml(ctx, listKey, plans.length, 2, '과목')}
    </div>`;
}

function fullTowerHtml(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const enabled = FLOOR_ORDER.filter((id) => id !== 'RF' && isFloorEnabled(id));
  const rf = store.decor.rooftop || { water: 0, birdVisits: 0, plots: [] };
  const plantedCnt = (rf.plots || []).filter(Boolean).length;

  const isLit = (fid) => Object.entries(rec.checks).some(([rid, v]) => (v === 'O' || v === 'T') && store.routines.find((r) => r.id === rid)?.floorId === fid)
    || (fid === '1F' && (Boolean(rec.wordOfDay) || (rec.pauseCount || 0) > 0 || (rec.clearedWorries || []).length > 0 || (rec.todos || []).some((t) => t.done)))
    || (fid === '2F' && (Boolean(rec.gratitude) || Boolean(rec.bookQuote) || (rec.thoughtAnswers || []).length > 0))
    || (fid === '3F' && ((rec.walkTier || 0) > 0 || (rec.microWorkouts || []).length > 0 || (rec.meals || []).length > 0 || (rec.bodyRecovery?.actions || []).length > 0))
    || (fid === '4F' && ((rec.choresDone || []).length > 0 || (rec.declutterZones || []).length > 0))
    || (fid === '5F' && (Boolean(rec.studyQuestion) || Boolean(rec.recallNote)))
    || (fid === 'B1' && (rec.restDay || rec.digitalLog.bedtimeOk === 'O'));

  const rowsHtml = enabled.map((fid) => {
    const f = FLOOR_MAP[fid];
    const dNum = displayFloorNum(fid);
    const lbl = floorLabel(fid, ctx.lang, store.config.devotionOn);
    const room = store.decor.rooms[fid] || { placed: [] };
    const miniItems = (room.placed || []).filter((o) => o.kind === 'item').slice(0, 4).map((o) => itemObj(o.itemId)).filter(Boolean);
    const lit = isLit(fid);

    const sliceFile = fid === '1F' ? 'tower_slice_lobby.png'
      : fid === 'B1' ? 'tower_slice_b1.png'
      : 'tower_slice_floor.png';
    const fbFile = fid === 'B1' ? 'room_b1_night.png' : 'room_bg_wide.png';
    const bgStyle = `background-image:url('${assetUrl(sliceFile)}'), url('${assetUrl(fbFile)}'), url('${assetUrl('room_bg_luxury.png')}');`;

    return `
      <div class="ft-row ${fid === 'B1' ? 'b1-row' : ''} ${lit ? 'lit' : ''} ${ctx.floor === fid ? 'active-row' : ''}" style="${bgStyle}" data-go-floor="${fid}">
        <span class="ft-pill">
          <img src="${assetUrl(f.badge)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
          <span class="ft-emo" style="display:none;">${f.icon}</span>
          <span>${dNum} ${esc(lbl.name)}</span>
          <span class="mt-lit-dot ${lit ? 'lit' : ''}"></span>
        </span>
        <div class="ft-mini-props">
          ${miniItems.map((it) => `<img src="${assetUrl(it.file)}" alt="" loading="lazy" onerror="this.style.display='none';" />`).join('')}
        </div>
        <button class="mt-plus-btn" data-quick-decor="${fid}" type="button" title="이 층 꾸미기">+</button>
      </div>`;
  }).join('');

  const railBtns = enabled.map((fid) => {
    const dNum = displayFloorNum(fid);
    if (ctx.floor === fid) {
      return `
        <button class="elev-rail-btn active-cab" data-go-floor="${fid}" type="button" title="현재 층 ${dNum}">
          <img src="${assetUrl('elevator_cab.png')}" alt="${dNum}" onerror="this.style.display='none';" />
          <span class="elev-cab-tag">${dNum}</span>
        </button>`;
    }
    return `<button class="elev-rail-btn" data-go-floor="${fid}" type="button">${dNum}</button>`;
  }).join('');

  return `
    <section class="card tower-card">
      <div class="tower-outer-frame">
        <div class="tower-house-wrap">
          <div class="tower-roof-cap" data-go-floor="RF">
            <img src="${assetUrl('tower_slice_roof.png')}" alt="옥상 텃밭"
                 onerror="const s=Number(this.dataset.fb||0);if(s===0){this.dataset.fb='1';this.src='${assetUrl('room_rf_rooftop.png')}';}else if(s===1){this.dataset.fb='2';this.src='${assetUrl('roof_bg.png')}';}" />
            <span class="tower-roof-cap-label">
              <img src="${assetUrl('badge_sunflower.png')}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
              <span style="display:none;">🌻</span>
              <span>RF 옥상 텃밭 · 화분 ${plantedCnt}/5 · 새 ${rf.birdVisits || 0}</span>
            </span>
          </div>

          <div class="full-tower-body">
            <div class="full-tower-floors">${rowsHtml}</div>
            <div class="ft-shaft">${railBtns}</div>
          </div>
        </div>

        <div class="tower-off-hint">
          <span>💡 안 쓰는 방을 끄면 켜진 층만 1F부터 자동으로 이어져요.</span>
          <button class="btn btn-soft btn-sm" data-open-settings-floors="1" type="button">층·방 관리</button>
        </div>
      </div>
    </section>`;
}

function renderSoloHouseStage(ctx, dateStr, stageNum) {
  const rec = getDayRec(dateStr);
  const d = store.decor;
  const stInfo = getStageInfo(stageNum);
  const dust = Array.isArray(d.dustTiles) && d.dustTiles.length === 9
    ? d.dustTiles
    : [false, false, false, false, false, false, false, false, false];
  const wipedCnt = dust.filter(Boolean).length;
  const potW = Math.max(0, Math.min(3, Number(d.soloPot?.water || 0)));
  const potEmo = potW === 0 ? '🌱' : potW === 1 ? '🌿' : potW === 2 ? '🪴' : '🌸';
  const potPct = Math.round((potW / 3) * 100);
  const mailUnread = hasUnreadMail(dateStr);

  const nextStage = HOUSE_STAGES[Math.min(4, stageNum + 1)];
  let progPct = 100;
  let progTxt = '모든 방 완성!';
  if (stageNum === 0) {
    progPct = Math.round((wipedCnt / 9) * 100);
    progTxt = `먼지 닦기 ${wipedCnt}/9칸`;
  } else if (stageNum < 4) {
    const need = nextStage.needActions || 10;
    const cur = Math.min(need, d.stageActions || 0);
    progPct = Math.round((cur / need) * 100);
    progTxt = `다음 방 열기 ${cur}/${need}회`;
  }

  const unlockedRooms = FLOOR_ORDER.filter((fid) => fid !== '1F' && isFloorEnabled(fid));

  return `
    <section class="card solo-house-card">
      <div class="solo-stage-head">
        <div>
          <span class="pill pill-accent" style="font-size:0.74rem;">🏠 ${esc(stInfo.short)}</span>
          <div class="row-sub" style="margin-top:3px;font-size:0.78rem;">${esc(stInfo.nextTip)}</div>
        </div>
        <span class="pill pill-amber" style="font-size:0.74rem;">${esc(progTxt)}</span>
      </div>
      <div class="bar-track" style="margin:5px 0 9px;height:8px;"><div class="bar-fill" style="width:${progPct}%;"></div></div>

      <div class="solo-room-stage" id="soloRoomStage">
        <img class="solo-stage-bg" src="${assetUrl('room_1f_lobby.png')}" alt="우리 집 작은 방"
             onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${assetUrl('room_bg_wide.png')}';}" />
        <div class="solo-stage-scrim"></div>

        <button class="solo-mailbox-btn ${mailUnread ? 'has-mail' : ''}" data-open-report="postcard" type="button" title="우편함·4줄 엽서·시상식 열기">
          <svg viewBox="0 0 44 44" width="32" height="32" fill="none" aria-hidden="true">
            <rect x="4" y="10" width="36" height="24" rx="6" fill="#FFF8EA" stroke="#4A403A" stroke-width="2.6"/>
            <path d="M6 13L22 24L38 13" stroke="#4A403A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="22" cy="24" r="4.5" fill="#D95D67" stroke="#4A403A" stroke-width="1.6"/>
          </svg>
          <span>우편함${mailUnread ? ' N' : ''}</span>
        </button>

        <div class="solo-warmth-badge" title="멈춤·비움으로 쌓인 집의 온기">
          <span>🕯️ 집 온기 <b>${d.warmth || 0}</b></span>
        </div>

        <button class="solo-pot-btn ${potW >= 3 ? 'ready' : ''}" data-solo-water="1" type="button" title="톡 눌러 물 주기 또는 꽃 수확하기">
          <span class="solo-pot-emo">${potEmo}</span>
          <span class="solo-pot-bar"><span style="width:${potPct}%;"></span></span>
          <span class="solo-pot-lbl">${potW >= 3 ? '✨ 꽃 수확!' : `💧 물 ${potW}/3`}</span>
        </button>
      </div>

      <div class="solo-trio-grid">
        <button class="solo-action-btn pause" data-solo-pause="1" type="button">
          <span class="sa-ico">🕯️</span>
          <b>멈춤</b>
          <em>10초 숨 고르기</em>
        </button>
        <button class="solo-action-btn clear" data-solo-clear="1" type="button">
          <span class="sa-ico">✈️</span>
          <b>비움</b>
          <em>걱정 날려 보내기</em>
        </button>
        <button class="solo-action-btn build" data-solo-build="1" type="button">
          <span class="sa-ico">✏️</span>
          <b>세움</b>
          <em>오늘 1가지 · 1문장</em>
        </button>
      </div>

      ${(rec.wordOfDay || rec.bookQuote || rec.clearedWorries?.length || rec.pauseCount > 0) ? `
        <div class="solo-today-strip">
          ${rec.pauseCount > 0 ? `<span class="pill pill-amber">🕯️ 쉬기 ${rec.pauseCount}회</span>` : ''}
          ${rec.clearedWorries?.length ? `<span class="pill pill-blue">✈️ 비움 ${rec.clearedWorries.length}건</span>` : ''}
          ${rec.wordOfDay ? `<span class="pill pill-accent">✨ ${esc(rec.wordOfDay)}</span>` : ''}
          ${rec.bookQuote ? `<span class="pill">📖 “${esc(rec.bookQuote.slice(0, 18))}${rec.bookQuote.length > 18 ? '…' : ''}”</span>` : ''}
        </div>` : ''}

      ${stageNum === 0 ? `
        <div class="dust-box">
          <div class="dust-box-head">
            <span>🧹 방 안 먼지 닦고 마당 열기 (<b>${wipedCnt}/9</b>)</span>
            <span class="row-sub" style="margin:0;font-size:0.74rem;">톡톡 눌러 닦아보세요!</span>
          </div>
          <div class="dust-grid">
            ${dust.map((done, idx) => `
              <button class="dust-tile ${done ? 'wiped' : ''}" data-wipe-dust="${idx}" type="button" ${done ? 'disabled' : ''}>
                ${done ? '✨' : '☁️'}
              </button>`).join('')}
          </div>
        </div>` : ''}

      ${unlockedRooms.length ? `
        <div class="unlocked-rooms-bar">
          <span class="ur-lbl">🚪 열린 방 바로 가기</span>
          <div class="chip-bar" style="padding-bottom:0;">
            ${unlockedRooms.map((fid) => {
              const f = FLOOR_MAP[fid];
              const lbl = floorLabel(fid, ctx.lang, store.config.devotionOn);
              return `<button class="chip" data-go-floor="${fid}" type="button">${f.icon} ${displayFloorNum(fid)} ${esc(lbl.name)}</button>`;
            }).join('')}
          </div>
        </div>` : ''}
    </section>`;
}

// ===== 1F 내 집 로비 =====
function renderLobby(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const axes = getHealthAxesStatus(dateStr);
  const d = store.decor;
  const stageNum = getHouseStage();
  const gcalEvents = ctx.gcalEvents !== null ? ctx.gcalEvents : getCachedEvents(dateStr);
  const gcalConnected = store.config.gcalEnabled && hasGcalToken();
  const gcalNeedReconnect = store.config.gcalEnabled && !hasGcalToken();
  const pinned = store.routines.filter((r) => r.pinned && isFloorEnabled(r.floorId));
  const mailUnread = hasUnreadMail(dateStr);
  const hubOpen = Boolean(ctx.lobbyHubOpen);
  const hasWord = Boolean((rec.wordOfDay || '').trim());

  if (store.config.cozyMode) {
    const msgIdx = (Number(dateStr.replace(/-/g, '')) || 0) % COZY_REST_MESSAGES.length;
    return `
      ${dateStripHtml(dateStr, true)}
      <section class="card cozy-rest-card">
        <div style="font-size:2.3rem;margin-bottom:4px;">🛋️🕯️</div>
        <h2 style="margin:0 0 6px;font-size:1.12rem;">오늘은 편하게 쉬어가는 날이에요</h2>
        <p class="row-sub" style="margin:0 0 12px;font-size:0.88rem;line-height:1.5;">${esc(COZY_REST_MESSAGES[msgIdx])}</p>
        <div style="display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-bottom:10px;">
          <button class="btn btn-primary btn-sm" data-solo-pause="1" type="button">🕯️ 10초 숨 고르기</button>
          <button class="btn btn-soft btn-sm" data-solo-clear="1" type="button">✈️ 걱정 비우기</button>
          <button class="btn btn-soft btn-sm" data-open-report="postcard" type="button">💌 오늘 엽서 보기</button>
        </div>
        <button class="btn btn-soft btn-sm" data-toggle-cozy="1" type="button">일상 화면으로 돌아가기</button>
      </section>
      ${wisdomCardHtml(ctx, '1F')}`;
  }

  const boxes = [
    { tier: 1, ok: hasWord || axes.count >= 1 },
    { tier: 2, ok: axes.count >= 2 },
    { tier: 3, ok: axes.count >= 3 }
  ];
  const claimedCnt = boxes.filter((b) => d.claimedBoxes[`${dateStr}:box${b.tier}`]).length;
  const readyBoxCnt = boxes.filter((b) => b.ok && !d.claimedBoxes[`${dateStr}:box${b.tier}`]).length;
  const pinDoneCnt = pinned.filter((r) => rec.checks[r.id] === 'O' || rec.checks[r.id] === 'T').length;
  const totalPlanners = (store.goalPlanners || []).length + (store.studyPlans || []).length;

  const visTodos = isListOpen(ctx, 'lobby_todos') ? rec.todos : rec.todos.slice(0, 3);
  const visPinned = isListOpen(ctx, 'lobby_pinned') ? pinned : pinned.slice(0, 3);

  const giftPillLabel = readyBoxCnt > 0
    ? `🎁 선물 받기 (${readyBoxCnt})`
    : `🎁 선물 ${claimedCnt}/3`;

  const lobbyHubCard = stageNum >= 1 ? `
    <section class="card lobby-hub-card">
      <div class="card-head" style="margin-bottom:${hubOpen ? '7px' : '0'};">
        <div class="card-title">
          오늘의 하루
          <button class="gift-pill-btn ${readyBoxCnt > 0 ? 'sparkle-btn' : (claimedCnt === 3 ? 'all-done' : '')}" data-open-gift-modal="1" type="button" title="오늘의 1·2·3단계 선물 확인 및 받기">
            ${giftPillLabel}
          </button>
        </div>
        <div style="display:flex;gap:4px;align-items:center;">
          <button class="btn btn-soft btn-sm" style="padding:4px 9px;font-size:0.78rem;" data-open-planner-hub="goal" type="button">🧭 계획${totalPlanners ? ` (${totalPlanners})` : ''}</button>
          <button class="btn btn-soft btn-sm" style="padding:4px 8px;font-size:0.78rem;" data-toggle-lobby-hub="1" type="button">${hubOpen ? '▲ 접기' : '▼ 펼치기'}</button>
        </div>
      </div>

      ${hubOpen ? `
        <div class="hub-sec">
          <div class="hub-ticket-row">
            <span style="font-size:0.86rem;font-weight:900;white-space:nowrap;">오늘은</span>
            <input class="ticket-input" id="wordOfDayInput" value="${esc(rec.wordOfDay)}" placeholder="예: 내 속도대로 가는" />
            <span style="font-size:0.86rem;font-weight:900;white-space:nowrap;">날</span>
          </div>
          ${!hasWord ? `
            <div class="chip-bar" style="margin-top:5px;padding:0;">
              ${TICKET_SUGGESTIONS.ko.map((w) => `<button class="chip" style="padding:3px 8px;font-size:0.75rem;" data-pick-ticket="${esc(w)}" type="button">#${esc(w)}</button>`).join('')}
            </div>` : ''}
        </div>

        <div class="hub-sec">
          <div class="hub-sub-head">
            <span>📅 일정 · 할 일${gcalEvents.length ? ` (${gcalEvents.length})` : ''}</span>
            <div style="display:flex;gap:4px;">
              ${gcalConnected
                ? `<button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.75rem;" data-gcal-refresh="1" type="button">↻ 일정 새로고침</button>`
                : (gcalNeedReconnect
                  ? `<button class="btn btn-primary btn-sm" style="padding:3px 8px;font-size:0.75rem;" data-gcal-refresh="1" type="button">↻ 일정 다시 연결</button>`
                  : `<button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.75rem;" data-gcal-connect="1" type="button">📅 캘린더 연결</button>`)}
              ${gcalEvents.length ? `<button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.75rem;" data-toggle-cal-blur="1" type="button">${ctx.calBlur ? '보이기' : '가리기'}</button>` : ''}
            </div>
          </div>

          ${gcalEvents.length ? `
            <div class="list" style="gap:4px;margin-bottom:5px;">
              ${gcalEvents.slice(0, isListOpen(ctx, 'lobby_gcal') ? gcalEvents.length : 3).map((ev) => `
                <div class="compact-cal-row ${ev.allDay ? 'allday' : ''}">
                  <b style="font-size:0.75rem;white-space:nowrap;color:${ev.allDay ? 'var(--primary)' : 'var(--blue-text)'};">${ev.allDay ? '종일' : ev.startTime}</b>
                  <span class="row-main ${ctx.calBlur ? 'blur-privacy' : ''}" style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" data-reveal-blur="1">${esc(ev.title)}</span>
                </div>`).join('')}
            </div>
            ${moreBtnHtml(ctx, 'lobby_gcal', gcalEvents.length, 3, '건')}` : ''}

          <div class="inline-add" style="margin-bottom:${rec.todos.length ? '5px' : '0'};">
            <input class="input" id="newTodoText" placeholder="오늘 할 일 적기" />
            ${ctx.showTodoTime ? `<input class="input" id="newTodoTime" type="time" style="width:108px;flex-shrink:0;" />` : ''}
            <button class="btn ${ctx.showTodoTime ? 'btn-primary' : 'btn-soft'} btn-sm" data-toggle-todo-time="1" type="button" title="시간 추가">🕒</button>
            <button class="btn btn-primary btn-sm" id="addTodoBtn" type="button">+ 추가</button>
          </div>

          ${visTodos.length ? `
            <div class="list" style="gap:4px;">
              ${visTodos.map((td) => `
                <div class="compact-row ${td.done ? 'done' : ''}">
                  <button class="status-box" style="${td.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-toggle-todo="${td.id}" type="button">${td.done ? '✓' : ''}</button>
                  <div class="row-main">
                    <div class="row-title">${td.time ? `<span class="pill pill-blue" style="padding:1px 6px;font-size:0.72rem;margin-right:4px;">${esc(td.time)}</span>` : ''}${esc(td.text)}</div>
                  </div>
                  ${!td.gcalEventId && gcalConnected ? `<button class="btn btn-soft btn-sm" style="padding:2px 6px;font-size:0.74rem;" data-push-todo-gcal="${td.id}" type="button" title="캘린더 등록">📅+</button>` : ''}
                  <button class="btn btn-soft btn-sm" style="padding:2px 7px;" data-del-todo="${td.id}" type="button">×</button>
                </div>`).join('')}
            </div>
            ${moreBtnHtml(ctx, 'lobby_todos', rec.todos.length, 3)}` : ''}
        </div>

        <div class="hub-sec">
          <div class="hub-sub-head" style="margin-bottom:4px;">
            <span>★ 자주 하는 고정 습관 <span style="color:var(--text-muted);font-weight:700;">${pinDoneCnt}/${pinned.length}</span></span>
          </div>
          <div class="list" style="gap:4px;">
            ${visPinned.length ? visPinned.map((r) => {
              const st = rec.checks[r.id] || '';
              const isGrat = (r.label || '').includes('감사');
              const isBook15 = r.roomId === '202_book' || (r.label || '').includes('책 15분') || (r.label || '').includes('1문장');
              const clickAttr = isGrat ? 'data-open-gratitude="1" style="cursor:pointer;"' : (isBook15 ? 'data-open-book-quote="1" style="cursor:pointer;"' : '');
              return `
                <div class="compact-row ${st ? 'status-' + st : ''}">
                  <button class="status-box" data-toggle-routine="${r.id}" type="button">${st === 'O' ? '✓' : st === 'T' ? '△' : ''}</button>
                  <div class="row-main" ${clickAttr}>
                    <div class="row-title">${esc(r.label)}</div>
                    ${isGrat && rec.gratitude ? `<div class="row-sub" style="color:var(--primary);font-weight:700;font-size:0.76rem;">💛 ${esc(rec.gratitude)}</div>` : ''}
                    ${isBook15 && rec.bookQuote ? `<div class="row-sub" style="color:var(--primary);font-weight:700;font-size:0.76rem;">📖 “${esc(rec.bookQuote)}”</div>` : ''}
                  </div>
                  ${isGrat ? `<button class="btn btn-soft btn-sm" style="padding:2px 6px;font-size:0.74rem;" data-open-gratitude="1" type="button" title="감사 1줄 적기">✍️</button>` : ''}
                  ${isBook15 ? `<button class="btn btn-soft btn-sm" style="padding:2px 6px;font-size:0.74rem;" data-open-book-quote="1" type="button" title="책 1문장 적기">📖</button>` : ''}
                  <button class="hub-floor-tag clickable-floor" data-go-floor="${r.floorId}" type="button" title="${displayFloorNum(r.floorId)}로 이동">${displayFloorNum(r.floorId)}</button>
                  <button class="btn btn-soft btn-sm" style="padding:2px 7px;" data-pin-routine="${r.id}" type="button" title="고정 해제">★</button>
                </div>`;
            }).join('') : `<div class="row-sub" style="text-align:center;padding:3px 0;">각 방 습관 옆 ☆를 누르면 여기에 모여요.</div>`}
          </div>
          ${moreBtnHtml(ctx, 'lobby_pinned', pinned.length, 3)}
        </div>
      ` : ''}
    </section>` : '';

  const towerSection = stageNum >= 3 ? `
    <div class="tower-collapse-wrap">
      <button class="tower-toggle-bar" data-toggle-lobby-tower="1" type="button">
        <span>🏠 우리 집 전체 층 한눈에 보기</span>
        <span style="font-size:0.8rem;color:var(--primary);font-weight:900;">${ctx.lobbyTowerOpen ? '▲ 접기' : '▼ 펼치기'}</span>
      </button>
      ${ctx.lobbyTowerOpen ? fullTowerHtml(ctx, dateStr) : ''}
    </div>` : '';

  return `
    ${dateStripHtml(dateStr, true)}
    ${mailUnread ? `
      <div class="mail-alert-bar">
        <span>💌 우편함에 오늘 엽서와 나만의 시상식이 기다려요!</span>
        <button class="btn btn-primary btn-sm sparkle-btn" data-open-report="postcard" type="button">열어보기</button>
      </div>` : ''}

    ${renderSoloHouseStage(ctx, dateStr, stageNum)}
    ${lobbyHubCard}
    ${towerSection}
    ${wisdomCardHtml(ctx, '1F')}
  `;
}

// ===== 2F 마음방 (201호 마음 기록 → 바로 아래 마음·독서 습관 → 말씀·기도 → 독서 서재) =====
function renderMindFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const ym = getYM(dateStr);
  const devOn = Boolean(store.config.devotionOn);
  const todayMail = (store.mailbox || []).filter((m) => m.date === dateStr);
  const books = Object.values(store.books || {}).filter((b) => b && (b.title || '').trim());
  const notes = Object.values(store.notesByMonth[ym] || {}).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const recGenres = (store.config.readingGenres || []).map((id) => READING_GENRES.find((g) => g.id === id)).filter(Boolean);

  const rCat = ctx.reflectCat || 'all';
  const pool = rCat === 'all' ? SELF_REFLECTION_PROMPTS : SELF_REFLECTION_PROMPTS.filter((p) => p.cat === rCat);
  const daySeed = Number(dateStr.replace(/-/g, '')) || 0;
  let curPrompt = pool.find((p) => p.id === ctx.reflectId) || pool[daySeed % pool.length] || SELF_REFLECTION_PROMPTS[0];
  ctx.reflectId = curPrompt.id;
  const curCatMeta = REFLECTION_CATS.find((c) => c.id === curPrompt.cat) || REFLECTION_CATS[1];
  const visNotes = isListOpen(ctx, 'mind_notes') ? notes : notes.slice(0, 3);
  const visThoughts = isListOpen(ctx, 'mind_thoughts') ? (rec.thoughtAnswers || []) : (rec.thoughtAnswers || []).slice(0, 2);
  const bookRoomSuffix = devOn ? '03' : '02';

  const mindRecordCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🩷 마음 기록 · 감사 ${roomTagHtml('2F', '01')}</div>
        <button class="btn btn-soft btn-sm" data-open-mailbox-list="1" type="button">보관함 (${(store.mailbox || []).length})</button>
      </div>

      <div class="inline-add" style="margin-bottom:8px;">
        <input class="input" id="gratitudeInput" value="${esc(rec.gratitude)}" placeholder="💛 오늘 감사한 일 1줄 남기기" />
        <button class="btn btn-primary btn-sm" id="saveGratitudeBtn" type="button">저장</button>
      </div>

      <div class="mailbox-card" style="padding:8px 10px;">
        <img class="mailbox-img" src="${assetUrl(todayMail.length ? 'mailbox_open.png' : 'mailbox_closed.png')}" alt="마음 편지함" onerror="this.style.display='none';" />
        <div class="row-main">
          <div style="font-weight:900;font-size:0.9rem;">💌 마음 편지함</div>
          <div class="row-sub" style="margin:2px 0 6px;">기분 스티커 하나 붙여 마음을 가볍게 넣어두세요.</div>
          <button class="btn btn-primary btn-sm" data-open-mailbox="1" type="button">✉️ 편지 넣기</button>
        </div>
      </div>

      <div class="mind-sub-sec">
        <div class="card-head">
          <div class="card-title">😊 가벼운 일상 질문</div>
          <button class="btn btn-soft btn-sm" data-reflect-next="1" type="button">🎲 다른 질문</button>
        </div>
        <div class="chip-bar" style="margin-bottom:6px;">
          ${REFLECTION_CATS.map((c) => `<button class="chip ${rCat === c.id ? 'active' : ''}" data-reflect-cat="${c.id}" type="button">${esc(c.ko)}</button>`).join('')}
        </div>
        <div class="reflect-box" style="padding:8px 10px;">
          <span class="pill pill-rose">${esc(curCatMeta.ko)}</span>
          <div class="reflect-q-txt" style="margin:4px 0 6px;">“${esc(curPrompt.q)}”</div>
          <textarea class="input" id="reflectAnswerInput" placeholder="가볍게 한 줄만 적어보세요."></textarea>
          <div style="display:flex;justify-content:flex-end;margin-top:6px;">
            <button class="btn btn-primary btn-sm" id="saveReflectBtn" type="button">🩷 남기기</button>
          </div>
        </div>
        ${visThoughts.length ? `
          <div class="list" style="margin-top:6px;">
            ${visThoughts.map((th) => `
              <div class="note-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                  <div class="row-sub" style="margin:0;font-weight:800;color:var(--rose-text);">Q. ${esc(th.q)}</div>
                  <button class="btn btn-soft btn-sm" data-del-thought="${th.id}" type="button">×</button>
                </div>
                <div style="font-size:0.88rem;white-space:pre-wrap;">${esc(th.a)}</div>
              </div>`).join('')}
          </div>
          ${moreBtnHtml(ctx, 'mind_thoughts', (rec.thoughtAnswers || []).length, 2)}` : ''}
        <div class="routine-row ${rec.ownPace ? 'status-O' : ''}" style="margin-top:6px;">
          <button class="status-box" data-toggle-ownpace="1" type="button">${rec.ownPace ? '✓' : ''}</button>
          <div class="row-main"><div class="row-title">오늘 내 속도에 맞춰 하루를 보냈나요?</div></div>
        </div>
      </div>
    </section>`;

  const devotionCard = devOn ? roomUnitHtml('2F', `
    <section class="card soft-green">
      <div class="card-head">
        <div class="card-title">🙏 말씀 · 순간 기도 ${roomTagHtml('2F', '02')}</div>
        <button class="btn btn-soft btn-sm" data-add-prayer="1" type="button">+ 기도 제목</button>
      </div>
      <div class="list">
        ${(store.prayers || []).length ? (isListOpen(ctx, 'mind_prayers') ? store.prayers : store.prayers.slice(0, 3)).map((p) => `
          <div class="todo-row ${p.answered ? 'done' : ''}">
            <button class="status-box" style="${p.answered ? 'background:var(--primary-btn);color:#fff;' : ''}" data-toggle-prayer="${p.id}" type="button">${p.answered ? '✓' : ''}</button>
            <div class="row-main"><div class="row-title">${esc(p.text)}</div></div>
            <button class="btn btn-soft btn-sm" data-del-prayer="${p.id}" type="button">×</button>
          </div>`).join('') : `<div class="empty">오늘 마음에 품은 말씀이나 순간 기도 제목을 적어보세요.</div>`}
      </div>
      ${moreBtnHtml(ctx, 'mind_prayers', (store.prayers || []).length, 3)}
    </section>`) : '';

  const libraryCard = roomUnitHtml('2F', `
    <section class="card">
      <div class="card-head">
        <div class="card-title">
          📚 내 책장
          <span class="pill pill-accent" style="margin-left:3px;">${books.length}권</span>
          ${roomTagHtml('2F', bookRoomSuffix)}
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" data-open-book-quote="1" type="button">📖 1문장</button>
          <button class="btn btn-soft btn-sm" data-open-note-editor="1" type="button">+ 3줄 기록</button>
          <button class="btn btn-primary btn-sm" data-open-book-editor="1" type="button">+ 책 찾기</button>
        </div>
      </div>
      ${rec.bookQuote ? `
        <div class="zone-guide-box" style="margin-bottom:7px;cursor:pointer;" data-open-book-quote="1">
          <b>📖 오늘 남긴 책 1문장${rec.bookQuoteTitle ? ` (${esc(rec.bookQuoteTitle)})` : ''}:</b><br/>
          “${esc(rec.bookQuote)}”
        </div>` : ''}
      ${recGenres.length ? `<div class="row-sub" style="margin-bottom:6px;">✨ 맞춤 추천: ${recGenres.flatMap((g) => g.rec).slice(0, 3).join(' · ')}</div>` : ''}
      <div class="shelf">
        ${books.length ? books.map((b) => `
          <div class="book-mini">
            <button class="book-del-x" data-del-book="${esc(b.id)}" type="button" title="책장에서 빼기">×</button>
            ${b.cover
              ? `<img class="book-cover-thumb" src="${esc(b.cover)}" alt="${esc(b.title)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="book-cover-ph" style="display:none;">📖</div>`
              : `<div class="book-cover-ph">📖</div>`}
            <div class="row-title" style="font-size:0.8rem;">${esc(b.title)}</div>
            <div class="row-sub" style="font-size:0.72rem;">${esc(b.author || '')}</div>
            <button class="btn btn-soft btn-sm" style="padding:3px 7px;font-size:0.74rem;" data-cycle-book="${b.id}" type="button">${b.status === 'done' ? '다 읽음 ✓' : '읽는 중'}</button>
          </div>`).join('') : `<div class="empty" style="width:100%;">[+ 책 찾기]에서 제목이나 작가 이름으로 책을 찾아 꽂아보세요.</div>`}
      </div>
      ${visNotes.length ? `
        <div class="list adv-only" style="margin-top:8px;">
          ${visNotes.map((n) => `
            <div class="note-card">
              <div style="display:flex;justify-content:space-between;"><span class="pill">${n.date} ${esc(n.bookTitle || '')}</span><button class="btn btn-soft btn-sm" data-del-note="${n.id}:${n.date}" type="button">삭제</button></div>
              ${n.verseOrQuote ? `<div class="note-quote">“${esc(n.verseOrQuote)}”</div>` : ''}
              ${n.question ? `<div class="note-q">❓ ${esc(n.question)}</div>` : ''}
              ${n.apply ? `<div class="note-apply">🌱 ${esc(n.apply)}</div>` : ''}
            </div>`).join('')}
        </div>
        ${moreBtnHtml(ctx, 'mind_notes', notes.length, 3)}` : ''}
    </section>`);

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '2F', mindRecordCard)}
    ${roomUnitHtml('2F', routineRowsHtml(ctx, '2F', '', dateStr, '📝 마음 · 독서 습관'))}
    ${devotionCard}
    ${libraryCard}
  `;
}

// ===== 3F 건강방 (301호 움직임 / 302호 식단 / 303호 몸 돌보기·컨디션) =====
function renderHealthFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const doneMicros = new Set(rec.microWorkouts || []);
  const baseMicros = MICRO_WORKOUTS.slice(0, 3);
  const extraMicros = MICRO_WORKOUTS.slice(3).filter((m) => doneMicros.has(m.id));
  const visMicros = isListOpen(ctx, 'health_micro') ? MICRO_WORKOUTS : [...baseMicros, ...extraMicros];

  const doneMealTags = new Set(rec.mealTags || []);
  const baseTags = MEAL_TAGS.slice(0, 3);
  const extraTags = MEAL_TAGS.slice(3).filter((t) => doneMealTags.has(t.id));
  const visMealTags = isListOpen(ctx, 'health_meal_tags') ? MEAL_TAGS : [...baseTags, ...extraTags];

  const activeRec = MEAL_RECOMMENDATIONS.find((r) => r.id === ctx.mealRecId) || null;
  const visMeals = isListOpen(ctx, 'health_meals') ? (rec.meals || []) : (rec.meals || []).slice(0, 3);
  const mealAnalysis = analyzeDailyMeals(rec.meals, rec.mealTags);

  const br = rec.bodyRecovery || { parts: [], actions: [], signal: '' };
  const brParts = new Set(br.parts || []);
  const brActs = new Set(br.actions || []);

  const moveCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🚶 걷기 · 1분 틈새 운동 ${roomTagHtml('3F', '01')}</div>
        <span class="pill pill-blue">💧 +2</span>
      </div>
      <div class="choice-grid-3 walk-choice-grid" style="margin-bottom:8px;">
        ${[{ t: 1, l: '3천보' }, { t: 2, l: '6천보' }, { t: 3, l: '만보!' }].map((w) => `
          <button class="choice-card compact ${rec.walkTier === w.t ? 'selected' : ''}" data-set-walk="${w.t}" type="button"><b>${w.l}</b></button>`).join('')}
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
        <span style="font-size:0.82rem;font-weight:900;">⚡ 생활 속 틈새 운동 (${doneMicros.size}개)</span>
        <button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.75rem;" data-pick-micro="1" type="button">🎲 1분 뽑기</button>
      </div>
      ${ctx.pickedMicro ? `
        <div class="row-sub" style="margin-bottom:6px;padding:5px 8px;border-radius:9px;background:var(--amber-soft);color:var(--amber-text);font-weight:800;">
          ✨ 지금 1분만: ${ctx.pickedMicro.icon} ${esc(ctx.pickedMicro.ko)}
        </div>` : ''}
      <div class="tag-pick">
        ${visMicros.map((m) => {
          const on = doneMicros.has(m.id);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-micro="${m.id}" type="button">${m.icon} ${esc(m.ko)} ${on ? '✓' : ''}</button>`;
        }).join('')}
      </div>
      ${moreBtnHtml(ctx, 'health_micro', MICRO_WORKOUTS.length, 3)}
    </section>`;

  const mealCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🥗 먹고 마시기 · 식단 분석 ${roomTagHtml('3F', '02')}</div>
        ${!mealAnalysis.empty ? `<span class="pill pill-accent">균형 ${mealAnalysis.score}점</span>` : ''}
      </div>

      <div style="font-size:0.78rem;font-weight:800;color:var(--text-muted);margin-bottom:4px;">💡 오늘 식단 추천 (톡 눌러 펼치기)</div>
      <div class="chip-bar" style="margin-bottom:6px;">
        ${MEAL_RECOMMENDATIONS.map((r) => `
          <button class="chip ${ctx.mealRecId === r.id ? 'active' : ''}" data-pick-meal-rec="${r.id}" type="button">${r.icon} ${esc(r.ko)}</button>`).join('')}
      </div>
      ${activeRec ? `
        <div class="zone-guide-box" style="margin-bottom:8px;">
          ${activeRec.meals.map((line) => `<div>• ${esc(line)}</div>`).join('')}
        </div>` : ''}

      <div class="inline-add" style="margin-bottom:6px;">
        <input class="input" id="newMealInput" placeholder="먹은 음식 적기 (예: 달걀·사과, 된장찌개, 허브차)" />
        <button class="btn btn-primary btn-sm" id="addMealBtn" type="button">+ 기록</button>
      </div>

      <div class="tag-pick" style="margin-bottom:4px;">
        ${visMealTags.map((tg) => {
          const on = doneMealTags.has(tg.id);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-meal-tag="${tg.id}" type="button">${tg.icon} ${esc(tg.ko)} ${on ? '✓' : ''}</button>`;
        }).join('')}
      </div>
      ${moreBtnHtml(ctx, 'health_meal_tags', MEAL_TAGS.length, 3)}

      ${visMeals.length ? `
        <div class="list" style="margin-top:6px;gap:4px;">
          ${visMeals.map((m) => `
            <div class="todo-row">
              <div class="row-main"><div class="row-title">🍽️ ${esc(m.text)}</div></div>
              <button class="btn btn-soft btn-sm" data-del-meal="${m.id}" type="button">×</button>
            </div>`).join('')}
        </div>
        ${moreBtnHtml(ctx, 'health_meals', (rec.meals || []).length, 3, '건')}` : ''}

      <div class="meal-analysis-box">
        ${!mealAnalysis.empty ? `
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:4px;font-size:0.75rem;font-weight:800;">
            <span class="pill ${mealAnalysis.veg ? 'pill-accent' : ''}">🥦 채소${mealAnalysis.veg ? '✓' : ''}</span>
            <span class="pill ${mealAnalysis.protein ? 'pill-accent' : ''}">🥚 단백질${mealAnalysis.protein ? '✓' : ''}</span>
            <span class="pill ${mealAnalysis.grain ? 'pill-accent' : ''}">🍚 곡물${mealAnalysis.grain ? '✓' : ''}</span>
            <span class="pill ${mealAnalysis.water ? 'pill-blue' : ''}">🍵 수분${mealAnalysis.water ? '✓' : ''}</span>
          </div>` : ''}
        <div><b>🩺 식단 한마디:</b> ${esc(mealAnalysis.msg)}</div>
      </div>
    </section>`;

  const recoveryCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">♨️ 몸 돌보기 · 뻐근함 풀기 ${roomTagHtml('3F', '03')}</div>
        <span class="pill pill-blue">💧 +2</span>
      </div>
      <div style="font-size:0.78rem;font-weight:800;color:var(--text-muted);margin-bottom:4px;">오늘 뻐근하거나 피곤한 곳</div>
      <div class="tag-pick" style="margin-bottom:8px;">
        ${BODY_FATIGUE_PARTS.map((pt) => {
          const on = brParts.has(pt);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-body-part="${esc(pt)}" type="button">${esc(pt)}${on ? ' ✓' : ''}</button>`;
        }).join('')}
      </div>
      <div style="font-size:0.78rem;font-weight:800;color:var(--text-muted);margin-bottom:4px;">오늘 해 준 몸 풀기 (누르면 물방울이 쌓여요)</div>
      <div class="tag-pick" style="margin-bottom:8px;">
        ${BODY_RECOVERY_CHIPS.map((ch) => {
          const on = brActs.has(ch.id);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-body-chip="${ch.id}" type="button">${ch.icon} ${esc(ch.ko)}${on ? ' ✓' : ''}</button>`;
        }).join('')}
      </div>
      <input class="input" id="bodyRecoverySignalInput" value="${esc(br.signal || '')}" placeholder="오늘 내 몸 상태 1줄 메모 (예: 오후에 어깨 뻐근해서 온찜질)" />
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '3F', moveCard)}
    ${roomUnitHtml('3F', mealCard)}
    ${roomUnitHtml('3F', recoveryCard)}
    ${roomUnitHtml('3F', routineRowsHtml(ctx, '3F', '', dateStr, '🏃 건강 · 식습관'))}
    ${isFloorEnabled('B1') ? `
      <button class="roof-sleep-link" data-go-floor="B1" type="button">
        <span>🌙 꿀잠 · 잠들기 전 휴식은 <b>B1 밤 쉼터</b>에서 챙겨요</span>
        <span>이동 ›</span>
      </button>` : ''}
  `;
}

// ===== 4F 살림방 =====
function renderHomeFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const choreCat = ctx.choreCat || 'floor';
  const curChoreObj = CHORE_CATS.find((c) => c.id === choreCat) || CHORE_CATS[0];
  const choresDone = new Set(rec.choresDone || []);
  const declutterSet = new Set(rec.declutterZones || []);
  const visZones = isListOpen(ctx, 'home_zones') ? DECLUTTER_ZONES : DECLUTTER_ZONES.slice(0, 3);

  const choresCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🧹 오늘의 집안일 ${roomTagHtml('4F', '01')} <span class="pill pill-accent">${choresDone.size}건</span></div>
        <button class="btn btn-soft btn-sm" data-open-home-tips="1" type="button">💡 살림 팁</button>
      </div>
      <div class="chip-bar" style="margin-bottom:7px;">
        ${CHORE_CATS.map((c) => `<button class="chip ${choreCat === c.id ? 'active' : ''}" data-chore-cat="${c.id}" type="button">${c.icon} ${esc(c.ko)}</button>`).join('')}
      </div>
      <div class="list" style="gap:5px;">
        ${curChoreObj.items.map((item) => {
          const on = choresDone.has(item);
          return `
            <div class="routine-row ${on ? 'status-O' : ''}">
              <button class="status-box" data-toggle-chore="${esc(item)}" type="button">${on ? '✓' : ''}</button>
              <div class="row-main"><div class="row-title">${esc(item)}</div></div>
            </div>`;
        }).join('')}
      </div>
    </section>`;

  const declutterCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">📦 구역별 정리 · 비우기 ${roomTagHtml('4F', '02')}</div>
        <span class="pill pill-amber">${declutterSet.size}구역</span>
      </div>
      <div class="list" style="gap:6px;margin-bottom:8px;">
        ${visZones.map((z) => {
          const on = declutterSet.has(z.id);
          const gOpen = Boolean(ctx.openZoneGuides?.[z.id]);
          return `
            <div>
              <div class="routine-row ${on ? 'status-O' : ''}">
                <button class="status-box" data-toggle-declutter-zone="${z.id}" type="button">${on ? '✓' : ''}</button>
                <div class="row-main"><div class="row-title">${z.icon} ${esc(z.ko)}</div></div>
                <button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.74rem;" data-toggle-zone-guide="${z.id}" type="button">${gOpen ? '▲ 접기' : '📖 방법·도구'}</button>
              </div>
              ${gOpen ? `
                <div class="zone-guide-box">
                  <div><b>📌 정리 순서:</b> ${esc(z.method)}</div>
                  <div style="margin-top:3px;"><b>🧰 참고 도구:</b> ${esc(z.tools)}</div>
                </div>` : ''}
            </div>`;
        }).join('')}
      </div>
      ${moreBtnHtml(ctx, 'home_zones', DECLUTTER_ZONES.length, 3, '구역')}
      <input class="input" style="margin-top:7px;" id="declutterLogInput" value="${esc(rec.declutterLog)}" placeholder="🗑️ 오늘 비우거나 정리한 물건 1줄 기록" />
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '4F', choresCard)}
    ${roomUnitHtml('4F', declutterCard)}
    ${roomUnitHtml('4F', routineRowsHtml(ctx, '4F', '', dateStr, '🏠 매일 살림 습관'))}
  `;
}

// ===== 5F 공부·배움방 =====
function renderStudyFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const comp = store.studyCompass || { activeField: 'human', focusTopic: '', curiosities: [] };
  const activeFieldObj = STUDY_FIELDS.find((f) => f.id === comp.activeField) || STUDY_FIELDS[0];
  const baseFields = STUDY_FIELDS.slice(0, 3);
  const visFields = isListOpen(ctx, 'study_fields')
    ? STUDY_FIELDS
    : (baseFields.some((f) => f.id === activeFieldObj.id) ? baseFields : [...baseFields, activeFieldObj]);
  const curios = comp.curiosities || [];
  const visCurios = isListOpen(ctx, 'study_curios') ? curios : curios.slice(0, 2);
  const selfPlans = (store.studyPlans || []).filter((p) => p.ownerId === 'self');
  const plannerOpen = isListOpen(ctx, 'study_planner_box');

  const compassCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🧭 무엇을 배울까 ${roomTagHtml('5F', '01')}</div>
        <button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.74rem;" data-pick-study-idea="1" type="button">🎲 주제 뽑기</button>
      </div>

      <div class="chip-bar" style="margin-bottom:4px;">
        ${visFields.map((f) => `<button class="chip ${comp.activeField === f.id ? 'active' : ''}" data-study-field="${f.id}" type="button">${f.icon} ${esc(f.ko)}</button>`).join('')}
      </div>
      ${moreBtnHtml(ctx, 'study_fields', STUDY_FIELDS.length, 3, '분야')}

      <div class="inline-add" style="margin:6px 0;">
        <input class="input" id="studyFocusInput" value="${esc(comp.focusTopic)}" placeholder="이번 달 파고들 나만의 주제 1개" />
        ${comp.focusTopic ? `<button class="btn btn-soft btn-sm" data-study-to-hobby="${esc(comp.focusTopic)}" type="button" title="취미방으로 보내기">🎈 취미로</button>` : ''}
      </div>

      <div class="zone-guide-box" style="margin-bottom:7px;">
        <div style="font-weight:800;margin-bottom:4px;color:var(--primary);">🎈 이 배움을 취미방으로 이어볼까? (${esc(activeFieldObj.ko)})</div>
        <div class="tag-pick">
          ${activeFieldObj.hobbies.map((h) => `<button class="tag-btn" data-study-to-hobby="${esc(h)}" type="button">+ ${esc(h)} 담기</button>`).join('')}
          ${isFloorEnabled('8F') ? `<button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.74rem;" data-go-floor="8F" type="button">취미방 가기 →</button>` : ''}
        </div>
      </div>

      <div class="inline-add" style="margin-bottom:5px;">
        <input class="input" id="newCuriosityInput" placeholder="어? 이거 뭐지? 궁금한 것 1줄 적어두기" />
        <button class="btn btn-primary btn-sm" id="addCuriosityBtn" type="button">+ 담기</button>
      </div>
      ${visCurios.length ? `
        <div class="list" style="gap:4px;">
          ${visCurios.map((c) => `
            <div class="todo-row">
              <div class="row-main"><div class="row-title">💡 ${esc(c.text)}</div></div>
              <button class="btn btn-soft btn-sm" style="padding:2px 6px;font-size:0.74rem;" data-study-to-hobby="${esc(c.text)}" type="button" title="취미로 보내기">🎈</button>
              <button class="btn btn-soft btn-sm" style="padding:2px 6px;" data-del-curiosity="${c.id}" type="button">×</button>
            </div>`).join('')}
        </div>
        ${moreBtnHtml(ctx, 'study_curios', curios.length, 2)}` : ''}
    </section>`;

  const deepStudyCard = `
    <section class="card">
      <div class="card-head"><div class="card-title">💡 진짜 내 지식 만들기 3단계 ${roomTagHtml('5F', '02')}</div></div>
      <div class="form-group" style="margin-bottom:6px;">
        <label>① 5분 먼저 생각하기 (찾아보기 전 내 질문)</label>
        <input class="input" id="studyQInput" value="${esc(rec.studyQuestion)}" placeholder="오늘 스스로 고민해 볼 질문 1개" />
      </div>
      <div class="chip-bar" style="margin-bottom:7px;">
        ${SLOW_THINKING_CHIPS.slice(0, 3).map((c) => `<button class="chip" data-pick-slowq="${esc(c.text)}" type="button">[${c.tag}] ${esc(c.text.slice(0, 12))}…</button>`).join('')}
      </div>
      <div class="form-group adv-only" style="margin-bottom:6px;">
        <label>② 책 덮고 내 말로 3줄 쓰기</label>
        <textarea class="input" id="recallNoteInput" placeholder="오늘 배운 내용을 보지 않고 내 말로 3줄만 적어보세요.">${esc(rec.recallNote)}</textarea>
      </div>
      <div class="form-group adv-only" style="margin-bottom:6px;">
        <label>③ 헷갈린 말 · 낯선 낱말 1개 정리</label>
        <input class="input" id="studyVocabInput" value="${esc(rec.studyVocab)}" placeholder="오늘 헷갈렸던 내용이나 낯선 단어 1개 정리" />
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        ${['편안', '답답', '즐거움'].map((m) => `<button class="chip ${rec.studyMood === m ? 'active' : ''}" data-study-mood="${m}" type="button">배움 기분: ${m}</button>`).join('')}
      </div>
    </section>`;

  const studyPlannerCard = `
    <section class="card" style="padding:8px 10px;">
      <button class="collapse-section-btn" data-toggle-list="study_planner_box" type="button">
        <span>📚 시험 · 공부 계획표 (${selfPlans.length}과목)</span>
        <span style="font-size:0.78rem;color:var(--text-muted);">${plannerOpen ? '▲ 접기' : '▼ 펼치기'}</span>
      </button>
      ${plannerOpen ? renderStudyPlannerBlock(ctx, 'self', '과목별 진행 관리', '과목·교재 (예: 영어, 자격증, 수학)', true) : ''}
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '5F', compassCard)}
    ${roomUnitHtml('5F', deepStudyCard, true)}
    ${roomUnitHtml('5F', routineRowsHtml(ctx, '5F', '', dateStr, '📖 공부 · 배움 습관'))}
    ${roomUnitHtml('5F', studyPlannerCard, true)}
  `;
}

// ===== 7F 알뜰방 =====
function renderMoneyFloor(ctx, dateStr) {
  const ym = getYM(dateStr);
  const allMonth = store.expensesByMonth[ym] || [];
  const todayList = allMonth.filter((e) => e.date === dateStr);
  const monthSum = allMonth.reduce((s, e) => s + (e.amount || 0), 0);
  const allCats = getAllExpenseCats();
  const selCat = allCats.some((c) => c.id === ctx.expCat) ? ctx.expCat : (allCats[0]?.id || 'food');
  ctx.expCat = selCat;
  const selMood = ctx.expMood || 'need';

  const baseCats = allCats.slice(0, 3);
  const selCatObj = allCats.find((c) => c.id === selCat);
  const visCats = isListOpen(ctx, 'exp_cats')
    ? allCats
    : (selCatObj && !baseCats.some((c) => c.id === selCat) ? [...baseCats, selCatObj] : baseCats);
  const visToday = isListOpen(ctx, 'exp_today') ? todayList : todayList.slice(0, 3);

  const byCat = {};
  allMonth.forEach((e) => { byCat[e.catId] = (byCat[e.catId] || 0) + (e.amount || 0); });
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const moneyCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🪐 3초 가계부 ${roomTagHtml('7F', '01')}</div>
        <span class="pill pill-blue">${monthSum.toLocaleString()}원</span>
      </div>
      <div class="tag-pick" style="margin-bottom:5px;">
        ${visCats.map((c) => `
          <button class="tag-btn ${selCat === c.id ? 'selected' : ''}" data-exp-cat="${c.id}" type="button">
            ${c.icon} ${esc(c.ko)}${c.custom ? ` <span class="custom-cat-del" data-del-exp-cat="${c.id}" title="삭제">×</span>` : ''}
          </button>`).join('')}
      </div>
      ${moreBtnHtml(ctx, 'exp_cats', allCats.length, 3, '개 분류')}
      <div class="inline-add" style="margin:5px 0 6px;">
        <input class="input" id="newExpCatInput" placeholder="새 분류 추가 (예: 반려동물)" />
        <button class="btn btn-soft btn-sm" id="addExpCatBtn" type="button">+ 분류</button>
      </div>
      <div class="grid-2" style="margin-bottom:6px;">
        <input class="input" id="expAmountInput" type="number" inputmode="numeric" placeholder="금액 (원)" />
        <input class="input" id="expMemoInput" placeholder="메모 (선택)" />
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;">
        <div style="display:flex;gap:4px;">
          ${EXPENSE_MOODS.map((m) => `<button class="chip ${selMood === m.id ? 'active' : ''}" data-exp-mood="${m.id}" type="button">${m.icon} ${m.ko}</button>`).join('')}
        </div>
        <button class="btn btn-primary btn-sm" id="addExpenseBtn" type="button">기록</button>
      </div>
    </section>`;

  const flowCard = `
    <section class="card">
      <div class="card-head"><div class="card-title">📊 오늘 기록 (${todayList.length}건) ${roomTagHtml('7F', '02')}</div></div>
      <div class="list" style="margin-bottom:8px;">
        ${visToday.length ? visToday.map((e) => {
          const c = allCats.find((x) => x.id === e.catId) || { icon: '💳', ko: '기타' };
          const m = EXPENSE_MOODS.find((x) => x.id === e.mood) || EXPENSE_MOODS[1];
          return `
            <div class="todo-row">
              <div class="row-main"><div class="row-title">${c.icon} ${esc(c.ko)} · <b>${(e.amount || 0).toLocaleString()}원</b> <span class="pill">${m.icon}</span></div>${e.memo ? `<div class="row-sub">${esc(e.memo)}</div>` : ''}</div>
              <button class="btn btn-soft btn-sm" data-del-expense="${e.id}" type="button">×</button>
            </div>`;
        }).join('') : `<div class="empty">오늘 적은 지출이 없어요.</div>`}
      </div>
      ${moreBtnHtml(ctx, 'exp_today', todayList.length, 3, '건')}
      ${topCats.length ? topCats.map(([cid, amt]) => {
        const c = allCats.find((x) => x.id === cid) || { icon: '💳', ko: cid };
        const pct = monthSum ? Math.round((amt / monthSum) * 100) : 0;
        return `<div style="margin-top:5px;"><div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:700;"><span>${c.icon} ${esc(c.ko)}</span><span>${amt.toLocaleString()}원 (${pct}%)</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div></div>`;
      }).join('') : ''}
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '7F', moneyCard)}
    ${roomUnitHtml('7F', flowCard)}
    ${roomUnitHtml('7F', routineRowsHtml(ctx, '7F', '', dateStr, '💰 알뜰 습관'))}
  `;
}

// ===== 8F 취미방 =====
function renderHobbyFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const fromStudySet = new Set(store.hobbyFromStudy || []);
  const allHobbies = Array.from(new Set([...(store.customHobbies || []), ...(store.config.hobbies || []), ...HOBBY_LIST]));
  const doneSet = new Set(rec.hobbiesDone || []);
  const base3 = allHobbies.slice(0, 3);
  const extraDone = allHobbies.slice(3).filter((h) => doneSet.has(h));
  const visHobbies = ctx.hobbyExpanded ? allHobbies : [...base3, ...extraDone];
  const hiddenCnt = Math.max(0, allHobbies.length - visHobbies.length);

  const curDrink = rec.hobbyLog?.drink || '';
  const baseDrinks = HOBBY_CAFE_DRINKS.slice(0, 3);
  const visDrinks = isListOpen(ctx, 'hobby_drinks')
    ? HOBBY_CAFE_DRINKS
    : (curDrink && !baseDrinks.includes(curDrink) ? [...baseDrinks, curDrink] : baseDrinks);

  const hobbyCard = `
    <section class="card">
      <div class="cafe-menu-banner">
        <div>
          <div style="font-size:0.9rem;font-weight:900;">☕ 오늘의 취미 카페 ${roomTagHtml('8F', '01')}</div>
          <div class="row-sub" style="margin:1px 0 0;font-size:0.75rem;">잘하려 애쓰지 않고, 음료 한 잔처럼 가볍게 즐겨요</div>
        </div>
        <button class="btn btn-primary btn-sm" data-roll-hobby="1" type="button">🎲 뭐 하지?</button>
      </div>

      ${ctx.rolledHobby ? `
        <div class="zone-guide-box" style="margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <span>✨ 오늘의 추천: <b>${esc(ctx.rolledHobby)}</b></span>
          <button class="btn btn-soft btn-sm" style="padding:2px 8px;font-size:0.74rem;" data-toggle-hobby="${esc(ctx.rolledHobby)}" type="button">체크 ✓</button>
        </div>` : ''}

      <div class="inline-add" style="margin-bottom:8px;">
        <input class="input" id="newHobbyInput" placeholder="취미 추가 (예: 카페 나들이, 배드민턴)" />
        <button class="btn btn-soft btn-sm" id="addCustomHobbyBtn" type="button">+ 추가</button>
      </div>

      <div class="tag-pick">
        ${visHobbies.map((h) => {
          const on = doneSet.has(h);
          const isStudy = fromStudySet.has(h);
          const isCustom = !isStudy && (store.customHobbies || []).includes(h);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-hobby="${esc(h)}" type="button">${isStudy ? '📘 ' : ''}${esc(h)} ${on ? '✓' : ''}${isCustom ? ' ✨' : ''}</button>`;
        }).join('')}
      </div>
      ${(ctx.hobbyExpanded || hiddenCnt > 0) ? `
        <button class="expand-toggle-btn" data-toggle-hobby-expand="1" type="button">
          ${ctx.hobbyExpanded ? '▲ 3개만 보기' : `▼ 취미 더 보기 (+${hiddenCnt}개)`}
        </button>` : ''}
    </section>`;

  const drinkCard = `
    <section class="card">
      <div class="card-head"><div class="card-title">🍵 오늘의 취미 한 잔 ${roomTagHtml('8F', '02')}</div></div>
      <div class="chip-bar" style="margin-bottom:4px;">
        ${visDrinks.map((dr) => `<button class="chip ${curDrink === dr ? 'active' : ''}" data-hobby-drink="${esc(dr)}" type="button">${esc(dr)}</button>`).join('')}
      </div>
      ${moreBtnHtml(ctx, 'hobby_drinks', HOBBY_CAFE_DRINKS.length, 3, '종')}
      <input class="input" style="margin-top:6px;" id="hobbyMemoInput" value="${esc(rec.hobbyLog?.memo || '')}" placeholder="🎵 함께 들은 노래나 오늘 즐긴 기분 1줄 기록" />
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '8F', hobbyCard)}
    ${roomUnitHtml('8F', drinkCard)}
    ${roomUnitHtml('8F', routineRowsHtml(ctx, '8F', '', dateStr, '🎨 즐거움 습관'))}
  `;
}

// ===== 9F 아이방 =====
function renderKidsFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const kids = store.config.children?.length ? store.config.children : [{ id: 'k1', name: '첫째' }];

  const kidCards = kids.map((k, idx) => {
    const log = rec.kidStudyLog?.[k.id] || { book: '', taught: false, praise: '' };
    const kPlans = (store.studyPlans || []).filter((p) => p.ownerId === k.id);
    const spKey = `kid_sp_${k.id}`;
    const spOpen = isListOpen(ctx, spKey);
    const roomOpen = ctx.openKidRooms?.[k.id] !== undefined ? Boolean(ctx.openKidRooms[k.id]) : (idx === 0);
    const donePillars = KID_PILLARS.filter((p) => Boolean(rec.kidPillars[`${k.id}:${p.id}`])).length;
    const suffix = String(idx + 1).padStart(2, '0');

    return `
      <section class="card">
        <button class="kid-room-toggle" data-toggle-kid-room="${k.id}" type="button">
          <span class="kid-room-toggle-title">
            <span>🧒 ${esc(k.name)}의 방</span>
            ${roomTagHtml('9F', suffix)}
            <span class="pill ${donePillars ? 'pill-accent' : ''}" style="font-size:0.72rem;">도장 ${donePillars}/4</span>
          </span>
          <span style="font-size:0.78rem;font-weight:800;color:var(--text-muted);">${roomOpen ? '▲ 접기' : '▼ 펼치기'}</span>
        </button>

        ${roomOpen ? `
          <div style="margin-top:8px;">
            <div class="choice-grid" style="margin-bottom:8px;">
              ${KID_PILLARS.map((p) => {
                const key = `${k.id}:${p.id}`;
                const on = Boolean(rec.kidPillars[key]);
                return `
                  <button class="choice-card ${on ? 'selected' : ''}" data-toggle-kid-pillar="${key}" type="button">
                    <div style="font-weight:800;font-size:0.86rem;">${p.icon} ${p.ko} ${on ? '✓' : ''}</div>
                    <div class="row-sub" style="font-size:0.74rem;">${p.ex}</div>
                  </button>`;
              }).join('')}
            </div>

            <div class="mind-sub-sec" style="margin-top:6px;padding-top:7px;">
              <div style="font-size:0.82rem;font-weight:900;margin-bottom:5px;">📖 책 읽기 · 생각 질문 나누기 · 아이가 선생님</div>
              <input class="input" style="margin-bottom:6px;" data-kid-log="${k.id}:book" value="${esc(log.book || '')}" placeholder="📚 오늘 읽은 책 · 함께 나눈 새 낱말 1개" />
              <input class="input" style="margin-bottom:5px;" data-kid-q="${k.id}" value="${esc(rec.kidQuestions[k.id] || '')}" placeholder="💬 ${esc(k.name)}와 나눈 '왜?' 질문 한마디" />
              <div class="chip-bar" style="margin-bottom:6px;">
                ${KID_HAVRUTA_CHIPS.slice(0, 2).map((q) => `<button class="chip" style="font-size:0.74rem;" data-pick-kid-q="${k.id}||${esc(q)}" type="button">💬 ${esc(q)}</button>`).join('')}
              </div>
              <div class="routine-row ${log.taught ? 'status-O' : ''}" style="margin-bottom:6px;">
                <button class="status-box" data-toggle-kid-teach="${k.id}" type="button">${log.taught ? '✓' : ''}</button>
                <div class="row-main"><div class="row-title">🗣️ 아이가 선생님 (읽은 내용 자기 말로 설명!)</div></div>
              </div>
              <input class="input" style="margin-bottom:8px;" data-kid-log="${k.id}:praise" value="${esc(log.praise || '')}" placeholder="🌟 오늘 스스로 해낸 작은 성취 칭찬 1줄" />
            </div>

            <button class="collapse-section-btn" data-toggle-list="${spKey}" type="button">
              <span>📖 ${esc(k.name)} 학습 계획 (${kPlans.length}과목)</span>
              <span style="font-size:0.78rem;color:var(--text-muted);">${spOpen ? '▲ 접기' : '▼ 펼치기'}</span>
            </button>
            ${spOpen ? renderStudyPlannerBlock(ctx, k.id, `${esc(k.name)} 과목 관리`, '예: 영어 읽기, 연산 문제집, 피아노') : ''}
          </div>` : ''}
      </section>`;
  });

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '9F', kidCards[0] || '')}
    ${kidCards.slice(1).map((card) => roomUnitHtml('9F', card)).join('')}
    ${roomUnitHtml('9F', routineRowsHtml(ctx, '9F', '', dateStr, '💛 아이와 함께 습관'))}
  `;
}

// ===== B1 밤 쉼터 =====
function renderNightFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const std = BEDTIME_STANDARDS.find((s) => s.id === store.config.bedtimeStandard) || BEDTIME_STANDARDS[0];
  const nightFirstCard = routineRowsHtml(ctx, 'B1', '', dateStr, `📵 밤 쉼 · 꿀잠 습관 ${roomTagHtml('B1', '01')}`);

  const bedtimeCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🌙 폰 내려놓기 · 꿀잠 ${roomTagHtml('B1', '02')}</div>
        <select class="input" id="bedtimeStdSelect" style="width:auto;padding:5px 8px;font-size:0.8rem;">
          ${BEDTIME_STANDARDS.map((s) => `<option value="${s.id}" ${s.id === std.id ? 'selected' : ''}>${esc(s.ko)}</option>`).join('')}
        </select>
      </div>
      <div class="choice-grid-3 bedtime-choice-grid" style="margin-bottom:8px;">
        ${[{ v: 'O', l: '지킴 ✓' }, { v: 'T', l: '조금 늦음' }, { v: 'X', l: '놓침' }].map((b) => `
          <button class="choice-card compact ${rec.digitalLog.bedtimeOk === b.v ? 'selected' : ''}" data-set-bedtime="${b.v}" type="button"><b>${b.l}</b></button>`).join('')}
      </div>
      <input class="input" style="margin-bottom:8px;" id="dreamTicketInput" value="${esc(rec.dreamTicket)}" placeholder="✨ 오늘의 꿈 티켓 (따뜻한 장면 1줄)" />
      <div class="tag-pick">
        ${(store.digitalRules.altActions || []).map((a) => {
          const on = (rec.digitalLog.altDone || []).includes(a);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-alt="${esc(a)}" type="button">${esc(a)} ${on ? '✓' : ''}</button>`;
        }).join('')}
      </div>
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, 'B1', nightFirstCard)}
    ${roomUnitHtml('B1', bedtimeCard)}
  `;
}

export function renderMainView(ctx) {
  if (ctx.view === 'decor') return renderDecorView(ctx, { isFloorMode: false });

  let bodyHtml = '';
  if (ctx.floor === 'RF') {
    bodyHtml = dateStripHtml(ctx.date)
      + roomFloorBarHtml(ctx, 'RF')
      + renderDecorView(ctx, { isFloorMode: true })
      + wisdomCardHtml(ctx, 'RF')
      + roomUnitHtml('RF', routineRowsHtml(ctx, 'RF', '', ctx.date, '🌻 옥상 텃밭 습관'));
  } else if (ctx.floor === '1F') bodyHtml = renderLobby(ctx, ctx.date);
  else if (ctx.floor === '2F') bodyHtml = renderMindFloor(ctx, ctx.date);
  else if (ctx.floor === '3F') bodyHtml = renderHealthFloor(ctx, ctx.date);
  else if (ctx.floor === '4F') bodyHtml = renderHomeFloor(ctx, ctx.date);
  else if (ctx.floor === '5F') bodyHtml = renderStudyFloor(ctx, ctx.date);
  else if (ctx.floor === '7F') bodyHtml = renderMoneyFloor(ctx, ctx.date);
  else if (ctx.floor === '8F') bodyHtml = renderHobbyFloor(ctx, ctx.date);
  else if (ctx.floor === '9F') bodyHtml = renderKidsFloor(ctx, ctx.date);
  else if (ctx.floor === 'B1') bodyHtml = renderNightFloor(ctx, ctx.date);
  else bodyHtml = renderLobby(ctx, ctx.date);

  return bodyHtml + floatingCheungHtml(ctx, ctx.floor);
}
