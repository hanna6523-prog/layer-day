import {
  ASSET_BASE, BEDTIME_STANDARDS, EMOTION_STAMPS, EXPENSE_MOODS, FLOOR_MAP, FLOOR_ORDER,
  GOAL_BUCKET_TEMPLATES, HOBBY_LIST, HOME_TIP_CATS, KID_PILLARS, READING_GENRES,
  REFLECTION_CATS, SELF_REFLECTION_PROMPTS, SLOW_THINKING_CHIPS, TICKET_SUGGESTIONS,
  WISDOM_QUOTES, floorLabel, itemObj, weatherObj
} from './config.js';
import { getCachedEvents, hasGcalToken } from './gcal.js';
import {
  calcDDay, displayFloorNum, displayRoomCode, ensureDefaultRoutines, esc,
  getAllExpenseCats, getDayRec, getHealthAxesStatus, getLocalDateStr, getYM,
  isFloorEnabled, store
} from './store.js';
import { renderDecorView } from './decor.js';

const MASCOTS_4 = [
  'mascot_cheung_wink.png',
  'mascot_cheung_cheer.png',
  'mascot_cheung_elev.png',
  'mascot_cheung_letter.png'
];

const LOBBY_GUIDES = [
  { file: 'mascot_cheung_wink.png', msg: '하루 티켓을 적거나 기록을 채워 1·2·3단계 선물을 열어봐!' },
  { file: 'mascot_cheung_cheer.png', msg: '아래 우리 집 층을 누르면 바로 들어가고, +로 방을 꾸밀 수 있어!' },
  { file: 'mascot_cheung_elev.png', msg: '오른쪽 황동 엘리베이터나 하단 [층 이동]으로 원하는 층에 슝~ 이동해!' },
  { file: 'mascot_cheung_letter.png', msg: '새 기록이 쌓이면 [우편함]에 N 알림이 떠! 층별 분석을 확인해 봐!' }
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

function cheungSlimHtml(ctx, floorId) {
  const f = FLOOR_MAP[floorId] || FLOOR_MAP['1F'];
  const slides = floorId === '1F'
    ? LOBBY_GUIDES
    : [
        { file: f.mascot || MASCOTS_4[0], msg: f.mascotMsg || f.tipKo },
        { file: MASCOTS_4[1], msg: `오늘 딱 한 가지: ${f.actKo}` },
        { file: MASCOTS_4[2], msg: `체크하면 받는 선물: ${f.rewKo}` },
        { file: MASCOTS_4[3], msg: '오른쪽 위 [🛋️ 꾸미기]로 나만의 공간으로 채워봐!' }
      ];
  const idx = (ctx.mascotTipIdx || 0) % slides.length;
  const cur = slides[idx];

  return `
    <div class="cheung-float-row slim-cheung">
      <button class="cheung-floater" data-mascot-tap="${floorId}" type="button" title="층층이 다음 팁 보기">
        <img src="${ASSET_BASE}${cur.file}" alt="층층이"
             onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='./assets/${cur.file}';}else{this.style.display='none';this.nextElementSibling.style.display='inline';}" />
        <span class="mascot-fb">${f.icon}</span>
      </button>
      <div class="cheung-speech" data-mascot-tap="${floorId}">
        <span class="cheung-slim-msg">✨ ${esc(cur.msg)}</span>
        <span class="cheung-slim-next">${idx + 1}/${slides.length} ›</span>
      </div>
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
        <button class="date-wx-bare" data-cycle-weather="1" type="button" title="톡 눌러 날씨 변경 (${wx.ko})">
          <img src="${ASSET_BASE}${wx.file}" alt="${wx.ko}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
          <span style="display:none;">${wx.icon}</span>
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
  return `
    <div class="room-floor-bar">
      <div class="floor-badge">
        <span class="floor-num">${dNum}</span>
        <img src="${ASSET_BASE}${f.badge}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
        <span style="display:none;font-size:1.3rem;">${f.icon}</span>
        <span>${esc(lbl.name)}</span>
      </div>
      <div style="display:flex;gap:5px;">
        ${floorId !== 'RF' ? `<button class="btn btn-primary btn-sm" data-quick-decor="${floorId}" type="button">🛋️ 꾸미기</button>` : ''}
        <button class="btn btn-soft btn-sm" data-back-lobby="1" type="button">🏠 로비</button>
        <button class="btn btn-soft btn-sm" data-open-elev="1" type="button">🛗</button>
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
        <div style="font-size:0.8rem;font-weight:800;color:var(--amber-text);margin-bottom:3px;">✨ 오늘의 한 줄</div>
        <div class="wisdom-text">“${esc(q.ko)}”</div>
        <div class="wisdom-src">— ${esc(q.src)}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;">
        <button class="btn btn-soft btn-sm" data-next-quote="1" type="button" title="다른 문구 보기">🎲</button>
        <button class="btn btn-soft btn-sm" data-open-quote-editor="1" type="button" title="내 문구 추가">+문구</button>
      </div>
    </div>`;
}

function roomAtmosHeroHtml(ctx, floorId, firstCardHtml = '') {
  const f = FLOOR_MAP[floorId];
  const bgHtml = f?.roomImg
    ? `<div class="room-atmos-bg"><img src="${ASSET_BASE}${f.roomImg}" alt="${esc(f.ko)}" onerror="this.parentElement.style.display='none';" /></div>`
    : '';
  return `
    <section class="room-atmos-hero">
      ${bgHtml}
      <div class="room-atmos-content">
        ${roomFloorBarHtml(ctx, floorId)}
        ${cheungSlimHtml(ctx, floorId)}
        ${wisdomCardHtml(ctx, floorId)}
        ${firstCardHtml}
      </div>
    </section>`;
}

// 습관 목록: 기본 3개 노출 + 더 보기
function routineRowsHtml(ctx, floorId, roomId, dateStr, title, hideAdd = false) {
  ensureDefaultRoutines(floorId);
  const rec = getDayRec(dateStr);
  const list = store.routines.filter(r => r.floorId === floorId && (!roomId || r.roomId === roomId));
  const listKey = `rt_${floorId}_${roomId || 'all'}`;
  const vis = isListOpen(ctx, listKey) ? list : list.slice(0, 3);

  return `
    <section class="card">
      <div class="card-head">
        <div class="card-title">${title}</div>
        ${hideAdd ? '' : `<button class="btn btn-soft btn-sm" data-add-routine="${floorId}:${roomId || ''}" type="button">+ 추가 / 예시 담기</button>`}
      </div>
      <div class="list">
        ${vis.length ? vis.map(r => {
          const st = rec.checks[r.id] || '';
          return `
            <div class="routine-row ${st ? 'status-' + st : ''}">
              <button class="status-box" data-toggle-routine="${r.id}" type="button">${st === 'O' ? '✓' : st === 'T' ? '△' : ''}</button>
              <div class="row-main"><div class="row-title">${esc(r.label)}</div></div>
              <button class="btn btn-soft btn-sm" data-pin-routine="${r.id}" type="button">${r.pinned ? '★' : '☆'}</button>
              <button class="btn btn-soft btn-sm" data-edit-routine="${r.id}" type="button">수정</button>
            </div>`;
        }).join('') : `<div class="empty">아직 항목이 없어요. 위 버튼에서 예시를 담아보세요.</div>`}
      </div>
      ${moreBtnHtml(ctx, listKey, list.length, 3)}
    </section>`;
}

// 학습 플래너: 과목 기본 2개 노출 + 더 보기
function renderStudyPlannerBlock(ctx, ownerId, title, placeholderSub, showPlannerLink = false) {
  const plans = (store.studyPlans || []).filter(p => p.ownerId === ownerId);
  const listKey = `sp_${ownerId}`;
  const visPlans = isListOpen(ctx, listKey) ? plans : plans.slice(0, 2);

  return `
    <section class="card">
      <div class="card-head">
        <div class="card-title">${title} <span class="pill pill-blue">${plans.length}과목</span></div>
        ${showPlannerLink ? `<button class="btn btn-soft btn-sm" style="padding:4px 9px;font-size:0.78rem;" data-open-planner-hub="goal" type="button">🧭 목표·학습 플래너</button>` : ''}
      </div>
      <div class="sp-form">
        <input class="input" data-sp-sub="${ownerId}" placeholder="${esc(placeholderSub)}" />
        <div class="sp-form-row">
          <label class="sp-mini-field">
            <span>📅 목표일</span>
            <input data-sp-date="${ownerId}" type="date" />
          </label>
          <label class="sp-mini-field">
            <span>🔁 목표 회독</span>
            <input data-sp-rounds="${ownerId}" type="number" min="1" max="20" value="3" />
            <span>회</span>
          </label>
          <button class="btn btn-primary btn-sm" style="margin-left:auto;" data-add-study-plan="${ownerId}" type="button">+ 과목 추가</button>
        </div>
      </div>
      <div class="list">
        ${visPlans.length ? visPlans.map(p => {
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
                  <button class="btn btn-primary btn-sm" style="padding:4px 9px;" data-step-study-round="${p.id}" type="button">${p.doneRounds}/${p.targetRounds}회독 +1</button>
                  <button class="btn btn-soft btn-sm" style="padding:4px 8px;" data-del-study-plan="${p.id}" type="button">×</button>
                </div>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
              <div class="list" style="gap:4px;">
                ${(p.tasks || []).map(t => `
                  <div class="milestone-row ${t.done ? 'done' : ''}">
                    <button class="status-box" style="width:26px;height:26px;border-radius:7px;font-size:0.82rem;${t.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-toggle-study-task="${p.id}:${t.id}" type="button">${t.done ? '✓' : ''}</button>
                    <div class="row-main"><div class="row-title" style="font-size:0.86rem;">${esc(t.text)}</div></div>
                    <button class="btn btn-soft btn-sm" style="padding:2px 6px;" data-del-study-task="${p.id}:${t.id}" type="button">×</button>
                  </div>`).join('')}
              </div>
              <div class="inline-add">
                <input class="input" data-st-in="${p.id}" style="padding:6px 9px;font-size:0.84rem;" placeholder="오늘 공부할 단원·문제집 쪽수 추가" />
                <button class="btn btn-soft btn-sm" data-add-study-task="${p.id}" type="button">+ 할 일</button>
              </div>
            </div>`;
        }).join('') : `<div class="empty">시험·교재 과목을 추가하면 목표일 D-Day와 회독 진도를 체크할 수 있어요.</div>`}
      </div>
      ${moreBtnHtml(ctx, listKey, plans.length, 2, '과목')}
    </section>`;
}

function fullTowerHtml(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const enabled = FLOOR_ORDER.filter(id => id !== 'RF' && isFloorEnabled(id));
  const rf = store.decor.rooftop || { water: 0, birdVisits: 0 };
  const rfCount = (store.decor.rooms?.RF?.placed || []).length;

  const isLit = (fid) => Object.entries(rec.checks).some(([rid, v]) => (v === 'O' || v === 'T') && store.routines.find(r => r.id === rid)?.floorId === fid)
    || (fid === '1F' && (Boolean(rec.wordOfDay) || (rec.todos || []).some(t => t.done)))
    || (fid === '2F' && (rec.thoughtAnswers || []).length > 0)
    || (fid === '3F' && (rec.walkTier || 0) > 0)
    || (fid === 'B1' && (rec.restDay || rec.digitalLog.bedtimeOk === 'O'));

  const rowsHtml = enabled.map(fid => {
    const f = FLOOR_MAP[fid];
    const dNum = displayFloorNum(fid);
    const lbl = floorLabel(fid, ctx.lang, store.config.devotionOn);
    const room = store.decor.rooms[fid] || { placed: [] };
    const miniItems = (room.placed || []).filter(o => o.kind === 'item').slice(0, 4).map(o => itemObj(o.itemId)).filter(Boolean);
    const lit = isLit(fid);

    const sliceFile = fid === '1F' ? 'tower_slice_lobby.png'
      : fid === 'B1' ? 'tower_slice_b1.png'
      : 'tower_slice_floor.png';
    const fbFile = fid === 'B1' ? 'room_b1_night.png' : 'room_bg_wide.png';
    const bgStyle = `background-image:url('${ASSET_BASE}${sliceFile}'), url('${ASSET_BASE}${fbFile}'), url('${ASSET_BASE}room_bg_luxury.png');`;

    return `
      <div class="ft-row ${fid === 'B1' ? 'b1-row' : ''} ${lit ? 'lit' : ''} ${ctx.floor === fid ? 'active-row' : ''}" style="${bgStyle}" data-go-floor="${fid}">
        <span class="ft-pill">
          <img src="${ASSET_BASE}${f.badge}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
          <span class="ft-emo" style="display:none;">${f.icon}</span>
          <span>${dNum} ${esc(lbl.name)}</span>
          <span class="mt-lit-dot ${lit ? 'lit' : ''}"></span>
        </span>
        <div class="ft-mini-props">
          ${miniItems.map(it => `<img src="${ASSET_BASE}${it.file}" alt="" loading="lazy" onerror="this.style.display='none';" />`).join('')}
        </div>
        <button class="mt-plus-btn" data-quick-decor="${fid}" type="button" title="이 층 꾸미기">+</button>
      </div>`;
  }).join('');

  const railBtns = enabled.map(fid => {
    const dNum = displayFloorNum(fid);
    if (ctx.floor === fid) {
      return `
        <button class="elev-rail-btn active-cab" data-go-floor="${fid}" type="button" title="현재 층 ${dNum}">
          <img src="${ASSET_BASE}elevator_cab.png" alt="${dNum}" onerror="this.style.display='none';" />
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
            <img src="${ASSET_BASE}tower_slice_roof.png" alt="옥상 정원"
                 onerror="const s=Number(this.dataset.fb||0);if(s===0){this.dataset.fb='1';this.src='${ASSET_BASE}room_rf_rooftop.png';}else if(s===1){this.dataset.fb='2';this.src='${ASSET_BASE}roof_bg.png';}" />
            <span class="tower-roof-cap-label">
              <img src="${ASSET_BASE}badge_sunflower.png" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline';" />
              <span style="display:none;">🌻</span>
              <span>RF 옥상 정원 · 소품 ${rfCount} · 새 ${rf.birdVisits || 0}</span>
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

function renderLobby(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const axes = getHealthAxesStatus(dateStr);
  const d = store.decor;
  const gcalEvents = ctx.gcalEvents !== null ? ctx.gcalEvents : getCachedEvents(dateStr);
  const gcalConnected = store.config.gcalEnabled && hasGcalToken();
  const pinned = store.routines.filter(r => r.pinned && isFloorEnabled(r.floorId));
  const mailUnread = hasUnreadMail(dateStr);
  const hubOpen = ctx.lobbyHubOpen !== false;
  const hasWord = Boolean((rec.wordOfDay || '').trim());

  const boxes = [
    { tier: 1, ok: hasWord || axes.count >= 1 },
    { tier: 2, ok: axes.count >= 2 },
    { tier: 3, ok: axes.count >= 3 }
  ];
  const claimedCnt = boxes.filter(b => d.claimedBoxes[`${dateStr}:box${b.tier}`]).length;
  const readyBoxCnt = boxes.filter(b => b.ok && !d.claimedBoxes[`${dateStr}:box${b.tier}`]).length;
  const pinDoneCnt = pinned.filter(r => rec.checks[r.id] === 'O' || rec.checks[r.id] === 'T').length;
  const totalPlanners = (store.goalPlanners || []).length + (store.studyPlans || []).length;

  const visTodos = isListOpen(ctx, 'lobby_todos') ? rec.todos : rec.todos.slice(0, 3);
  const visPinned = isListOpen(ctx, 'lobby_pinned') ? pinned : pinned.slice(0, 3);

  const giftPillLabel = readyBoxCnt > 0
    ? `🎁 선물 받기 (${readyBoxCnt})`
    : `🎁 선물 ${claimedCnt}/3`;

  const lobbyHubCard = `
    <section class="card lobby-hub-card">
      <div class="card-head" style="margin-bottom:${hubOpen ? '8px' : '0'};">
        <div class="card-title">
          오늘의 하루
          <button class="gift-pill-btn ${readyBoxCnt > 0 ? 'sparkle-btn' : (claimedCnt === 3 ? 'all-done' : '')}" data-open-gift-modal="1" type="button" title="오늘의 1·2·3단계 선물 확인 및 받기">
            ${giftPillLabel}
          </button>
        </div>
        <div style="display:flex;gap:4px;align-items:center;">
          <button class="btn btn-soft btn-sm" style="padding:4px 9px;font-size:0.78rem;" data-open-planner-hub="goal" type="button">🧭 플래너${totalPlanners ? ` (${totalPlanners})` : ''}</button>
          <button class="btn btn-soft btn-sm" style="padding:4px 8px;font-size:0.78rem;" data-toggle-lobby-hub="1" type="button">${hubOpen ? '▲ 집 보기' : '▼ 펼치기'}</button>
        </div>
      </div>

      ${hubOpen ? `
        <div class="hub-sec">
          <div class="hub-ticket-row">
            <span style="font-size:0.88rem;font-weight:900;white-space:nowrap;">오늘은</span>
            <input class="ticket-input" id="wordOfDayInput" value="${esc(rec.wordOfDay)}" placeholder="예: 내 속도대로 가는" />
            <span style="font-size:0.88rem;font-weight:900;white-space:nowrap;">날</span>
          </div>
          ${!hasWord ? `
            <div class="chip-bar" style="margin-top:6px;padding:0;">
              ${TICKET_SUGGESTIONS.ko.map(w => `<button class="chip" style="padding:3px 9px;font-size:0.76rem;" data-pick-ticket="${esc(w)}" type="button">#${esc(w)}</button>`).join('')}
            </div>` : ''}
        </div>

        <div class="hub-sec">
          <div class="hub-sub-head">
            <span>📅 일정 · 할 일${gcalEvents.length ? ` (${gcalEvents.length})` : ''}</span>
            <div style="display:flex;gap:4px;">
              ${gcalConnected
                ? `<button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.76rem;" data-gcal-refresh="1" type="button">↻ 일정</button>`
                : `<button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.76rem;" data-gcal-connect="1" type="button">📅 캘린더</button>`}
              ${gcalEvents.length ? `<button class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:0.76rem;" data-toggle-cal-blur="1" type="button">${ctx.calBlur ? '보이기' : '가리기'}</button>` : ''}
            </div>
          </div>

          ${gcalEvents.length ? `
            <div class="list" style="gap:4px;margin-bottom:6px;">
              ${gcalEvents.slice(0, isListOpen(ctx, 'lobby_gcal') ? gcalEvents.length : 3).map(ev => `
                <div class="compact-cal-row ${ev.allDay ? 'allday' : ''}">
                  <b style="font-size:0.76rem;white-space:nowrap;color:${ev.allDay ? 'var(--primary)' : 'var(--blue-text)'};">${ev.allDay ? '종일' : ev.startTime}</b>
                  <span class="row-main ${ctx.calBlur ? 'blur-privacy' : ''}" style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" data-reveal-blur="1">${esc(ev.title)}</span>
                </div>`).join('')}
            </div>
            ${moreBtnHtml(ctx, 'lobby_gcal', gcalEvents.length, 3, '건')}` : ''}

          <div class="inline-add" style="margin-bottom:${rec.todos.length ? '6px' : '0'};">
            <input class="input" id="newTodoText" style="padding:6px 10px;font-size:0.86rem;" placeholder="오늘 할 일 적기" />
            ${ctx.showTodoTime ? `<input class="input" id="newTodoTime" type="time" style="width:110px;padding:5px 6px;flex-shrink:0;" />` : ''}
            <button class="btn ${ctx.showTodoTime ? 'btn-primary' : 'btn-soft'} btn-sm" style="padding:6px 8px;" data-toggle-todo-time="1" type="button" title="시간 추가">🕒</button>
            <button class="btn btn-primary btn-sm" style="padding:6px 11px;" id="addTodoBtn" type="button">+ 추가</button>
          </div>

          ${visTodos.length ? `
            <div class="list" style="gap:4px;">
              ${visTodos.map(td => `
                <div class="compact-row ${td.done ? 'done' : ''}">
                  <button class="status-box" style="${td.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-toggle-todo="${td.id}" type="button">${td.done ? '✓' : ''}</button>
                  <div class="row-main">
                    <div class="row-title">${td.time ? `<span class="pill pill-blue" style="padding:1px 6px;font-size:0.74rem;margin-right:4px;">${esc(td.time)}</span>` : ''}${esc(td.text)}</div>
                  </div>
                  ${!td.gcalEventId && gcalConnected ? `<button class="btn btn-soft btn-sm" style="padding:3px 7px;font-size:0.74rem;" data-push-todo-gcal="${td.id}" type="button" title="캘린더 등록">📅+</button>` : ''}
                  <button class="btn btn-soft btn-sm" style="padding:2px 7px;" data-del-todo="${td.id}" type="button">×</button>
                </div>`).join('')}
            </div>
            ${moreBtnHtml(ctx, 'lobby_todos', rec.todos.length, 3)}` : ''}
        </div>

        <div class="hub-sec">
          <div class="hub-sub-head" style="margin-bottom:5px;">
            <span>★ 자주 하는 고정 습관 <span style="color:var(--text-muted);font-weight:700;">${pinDoneCnt}/${pinned.length}</span></span>
          </div>
          <div class="list" style="gap:4px;">
            ${visPinned.length ? visPinned.map(r => {
              const st = rec.checks[r.id] || '';
              return `
                <div class="compact-row ${st ? 'status-' + st : ''}">
                  <button class="status-box" data-toggle-routine="${r.id}" type="button">${st === 'O' ? '✓' : st === 'T' ? '△' : ''}</button>
                  <div class="row-main"><div class="row-title">${esc(r.label)}</div></div>
                  <span class="hub-floor-tag">${displayFloorNum(r.floorId)}</span>
                  <button class="btn btn-soft btn-sm" style="padding:2px 7px;" data-pin-routine="${r.id}" type="button" title="고정 해제">★</button>
                </div>`;
            }).join('') : `<div class="row-sub" style="text-align:center;padding:3px 0;">각 방 습관 옆 ☆를 누르면 여기에 모여요.</div>`}
          </div>
          ${moreBtnHtml(ctx, 'lobby_pinned', pinned.length, 3)}
        </div>
      ` : ''}
    </section>`;

  return `
    ${dateStripHtml(dateStr, true)}
    ${mailUnread ? `
      <div class="mail-alert-bar">
        <span>💌 우편함에 확인할 분석·편지가 도착했어요!</span>
        <button class="btn btn-primary btn-sm sparkle-btn" data-open-report="7" type="button">열어보기</button>
      </div>` : ''}

    <section class="room-atmos-hero">
      <div class="room-atmos-bg">
        <img src="${ASSET_BASE}room_1f_lobby.png" alt="오늘 로비" onerror="this.parentElement.style.display='none';" />
      </div>
      <div class="room-atmos-content">
        ${cheungSlimHtml(ctx, '1F')}
        ${lobbyHubCard}
      </div>
    </section>

    ${fullTowerHtml(ctx, dateStr)}
    ${wisdomCardHtml(ctx, '1F')}
  `;
}

function renderMindFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const ym = getYM(dateStr);
  const todayMail = (store.mailbox || []).filter(m => m.date === dateStr);
  const books = Object.values(store.books || {});
  const notes = Object.values(store.notesByMonth[ym] || {}).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const recGenres = (store.config.readingGenres || []).map(id => READING_GENRES.find(g => g.id === id)).filter(Boolean);

  const rCat = ctx.reflectCat || 'all';
  const pool = rCat === 'all' ? SELF_REFLECTION_PROMPTS : SELF_REFLECTION_PROMPTS.filter(p => p.cat === rCat);
  const daySeed = Number(dateStr.replace(/-/g, '')) || 0;
  let curPrompt = pool.find(p => p.id === ctx.reflectId) || pool[daySeed % pool.length] || SELF_REFLECTION_PROMPTS[0];
  ctx.reflectId = curPrompt.id;
  const curCatMeta = REFLECTION_CATS.find(c => c.id === curPrompt.cat) || REFLECTION_CATS[1];
  const goals = store.goalPlanners || [];
  const visGoals = isListOpen(ctx, 'mind_goals') ? goals : goals.slice(0, 2);
  const visNotes = isListOpen(ctx, 'mind_notes') ? notes : notes.slice(0, 3);
  const visThoughts = isListOpen(ctx, 'mind_thoughts') ? (rec.thoughtAnswers || []) : (rec.thoughtAnswers || []).slice(0, 2);

  const mailboxCard = `
    <section class="card">
      <div class="mailbox-card">
        <img class="mailbox-img" src="${ASSET_BASE}${todayMail.length ? 'mailbox_open.png' : 'mailbox_closed.png'}" alt="마음 우체통" onerror="this.style.display='none';" />
        <div class="row-main">
          <div class="card-title">💌 마음 우체통 ${roomTagHtml('2F', '01')}</div>
          <div class="row-sub" style="margin:3px 0 8px;">기쁜 일도 속상한 마음도 우표 하나 붙여 쏙 넣어두세요.</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" data-open-mailbox="1" type="button">✉️ 편지 넣기</button>
            <button class="btn btn-soft btn-sm" data-open-mailbox-list="1" type="button">보관함 (${(store.mailbox || []).length})</button>
          </div>
        </div>
      </div>
      ${todayMail.length ? `<div class="row-sub" style="margin-top:8px;">오늘 넣은 편지: ${todayMail.map(m => EMOTION_STAMPS.find(s => s.id === m.stampId)?.icon || '💌').join(' ')}</div>` : ''}
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '2F', mailboxCard)}

    <section class="card">
      <div class="card-head">
        <div class="card-title">🌟 나의 목표 · 버킷리스트 (${goals.length})</div>
        <button class="btn btn-primary btn-sm" data-open-planner-hub="goal" type="button">+ 목표 추가·관리</button>
      </div>
      ${visGoals.length ? `
        <div class="list">
          ${visGoals.map(g => {
            const done = (g.steps || []).filter(s => s.done).length;
            const total = (g.steps || []).length || 1;
            const pct = Math.round((done / total) * 100);
            const dd = calcDDay(g.targetDate);
            return `
              <div class="study-plan-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <div style="font-weight:900;font-size:0.9rem;">
                    <span class="pill pill-amber" style="margin-right:4px;">${esc(g.cat)}</span>${esc(g.title)}
                    ${dd ? `<span class="dday-badge" style="margin-left:4px;">${dd}</span>` : ''}
                  </div>
                  <span class="pill pill-accent">${done}/${total}</span>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
                <div class="list" style="gap:4px;">
                  ${(g.steps || []).map(st => `
                    <div class="milestone-row ${st.done ? 'done' : ''}">
                      <button class="status-box" style="width:26px;height:26px;border-radius:7px;font-size:0.82rem;${st.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-toggle-goal-step="${g.id}:${st.id}" type="button">${st.done ? '✓' : ''}</button>
                      <div class="row-main"><div class="row-title" style="font-size:0.86rem;">${esc(st.text)}</div></div>
                    </div>`).join('')}
                </div>
              </div>`;
          }).join('')}
        </div>
        ${moreBtnHtml(ctx, 'mind_goals', goals.length, 2)}` : `
        <div class="row-sub" style="margin-bottom:8px;">추천 버킷리스트·여행 계획을 골라 시작하고, 세부 실행 단계를 계속 추가해 보세요.</div>
        <div class="chip-bar">
          ${GOAL_BUCKET_TEMPLATES.map(t => `<button class="chip" data-quick-add-goal="${esc(t.title)}" type="button">+ ${esc(t.title)}</button>`).join('')}
        </div>`}
    </section>

    <section class="card">
      <div class="card-head">
        <div class="card-title">🩷 나를 비추는 생각 정리</div>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-soft btn-sm" data-reflect-next="1" type="button">🎲 다른 질문</button>
          <button class="btn btn-soft btn-sm" data-reflect-list="1" type="button">${ctx.showReflectList ? '목록 접기' : '질문 보기'}</button>
        </div>
      </div>

      <div class="chip-bar" style="margin-bottom:8px;">
        ${REFLECTION_CATS.map(c => `<button class="chip ${rCat === c.id ? 'active' : ''}" data-reflect-cat="${c.id}" type="button">${esc(c.ko)}</button>`).join('')}
      </div>

      <div class="reflect-box">
        <span class="pill pill-rose">${esc(curCatMeta.ko)}</span>
        <div class="reflect-q-txt">“${esc(curPrompt.q)}”</div>
        <textarea class="input" id="reflectAnswerInput" placeholder="길게 쓰지 않아도 괜찮아요. 떠오르는 대로 한두 줄만 적어보세요."></textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:8px;">
          <button class="btn btn-primary btn-sm" id="saveReflectBtn" type="button">🩷 오늘 생각 남기기</button>
        </div>
      </div>

      ${ctx.showReflectList ? `
        <div class="list" style="margin-bottom:10px;">
          ${pool.map(p => `
            <button class="reflect-pick-btn ${p.id === curPrompt.id ? 'active' : ''}" data-reflect-pick="${p.id}" type="button">• ${esc(p.q)}</button>`).join('')}
        </div>` : ''}

      ${visThoughts.length ? `
        <div class="list" style="margin-bottom:8px;">
          ${visThoughts.map(th => `
            <div class="note-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                <div class="row-sub" style="margin:0;font-weight:800;color:var(--rose-text);">Q. ${esc(th.q)}</div>
                <button class="btn btn-soft btn-sm" data-del-thought="${th.id}" type="button">×</button>
              </div>
              <div style="font-size:0.92rem;white-space:pre-wrap;">${esc(th.a)}</div>
            </div>`).join('')}
        </div>
        ${moreBtnHtml(ctx, 'mind_thoughts', (rec.thoughtAnswers || []).length, 2)}` : ''}

      <div class="routine-row ${rec.ownPace ? 'status-O' : ''}" style="margin-top:6px;">
        <button class="status-box" data-toggle-ownpace="1" type="button">${rec.ownPace ? '✓' : ''}</button>
        <div class="row-main"><div class="row-title">오늘 내 속도에 맞춰 하루를 보냈나요?</div></div>
      </div>
    </section>

    ${routineRowsHtml(ctx, '2F', '201', dateStr, '📝 마음 습관')}

    ${store.config.devotionOn ? `
      <section class="card soft-green">
        <div class="card-head">
          <div class="card-title">🙏 말씀 · 기도 ${roomTagHtml('2F', '03')}</div>
          <button class="btn btn-soft btn-sm" data-add-prayer="1" type="button">+ 기도 제목</button>
        </div>
        <div class="list">
          ${(store.prayers || []).length ? (isListOpen(ctx, 'mind_prayers') ? store.prayers : store.prayers.slice(0, 3)).map(p => `
            <div class="todo-row ${p.answered ? 'done' : ''}">
              <button class="status-box" style="${p.answered ? 'background:var(--primary-btn);color:#fff;' : ''}" data-toggle-prayer="${p.id}" type="button">${p.answered ? '✓' : ''}</button>
              <div class="row-main"><div class="row-title">${esc(p.text)}</div><div class="row-sub">${p.answered ? '응답 감사 ✓' : p.date}</div></div>
              <button class="btn btn-soft btn-sm" data-del-prayer="${p.id}" type="button">×</button>
            </div>`).join('') : `<div class="empty">오늘 마음에 품은 기도 제목을 적어보세요.</div>`}
        </div>
        ${moreBtnHtml(ctx, 'mind_prayers', (store.prayers || []).length, 3)}
      </section>` : ''}

    <section class="card">
      <div class="card-head">
        <div class="card-title">📚 내 책장 (${books.length}) ${roomTagHtml('2F', '02')}</div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-soft btn-sm" data-open-note-editor="1" type="button">+ 독서 3단 기록</button>
          <button class="btn btn-primary btn-sm" data-open-book-editor="1" type="button">+ 책 추가</button>
        </div>
      </div>
      ${recGenres.length ? `<div class="row-sub" style="margin-bottom:8px;">✨ 맞춤 추천 책: ${recGenres.flatMap(g => g.rec).slice(0, 4).join(' · ')}</div>` : ''}
      <div class="shelf">
        ${books.length ? books.map(b => `
          <div class="book-mini">
            <div class="row-title">${esc(b.title)}</div>
            <div class="row-sub">${esc(b.author || '')}</div>
            <button class="btn btn-soft btn-sm" data-cycle-book="${b.id}" type="button">${b.status === 'done' ? '완독 ✓' : '읽는 중'}</button>
          </div>`).join('') : `<div class="empty" style="width:100%;">읽고 있는 책을 책장에 꽂아보세요.</div>`}
      </div>
      ${visNotes.length ? `
        <div class="list adv-only" style="margin-top:10px;">
          ${visNotes.map(n => `
            <div class="note-card">
              <div style="display:flex;justify-content:space-between;"><span class="pill">${n.date} ${esc(n.bookTitle || '')}</span><button class="btn btn-soft btn-sm" data-del-note="${n.id}:${n.date}" type="button">삭제</button></div>
              ${n.verseOrQuote ? `<div class="note-quote">“${esc(n.verseOrQuote)}”</div>` : ''}
              ${n.question ? `<div class="note-q">❓ ${esc(n.question)}</div>` : ''}
              ${n.apply ? `<div class="note-apply">🌱 ${esc(n.apply)}</div>` : ''}
            </div>`).join('')}
        </div>
        ${moreBtnHtml(ctx, 'mind_notes', notes.length, 3)}` : ''}
    </section>
  `;
}

function renderHealthFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const walkCard = `
    <section class="card">
      <div class="card-head"><div class="card-title">🚶 오늘 걷기 · 움직임 ${roomTagHtml('3F', '01')}</div><span class="pill pill-blue">체크 시 💧 물방울 +2!</span></div>
      <div class="choice-grid-3">
        ${[{ t: 1, l: '가볍게 3천보' }, { t: 2, l: '활기차게 6천보' }, { t: 3, l: '만보 달성!' }].map(w => `
          <button class="choice-card compact ${rec.walkTier === w.t ? 'selected' : ''}" data-set-walk="${w.t}" type="button"><b>${w.l}</b></button>`).join('')}
      </div>
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '3F', walkCard)}
    ${routineRowsHtml(ctx, '3F', '301', dateStr, '🏃 움직임 습관')}
    ${routineRowsHtml(ctx, '3F', '302', dateStr, `🥗 먹고 마시기 ${roomTagHtml('3F', '02')}`)}
    ${routineRowsHtml(ctx, '3F', '303', dateStr, `😴 꿀잠 · 휴식 ${roomTagHtml('3F', '03')}`)}
  `;
}

// ===== 4F 살림방 (팁 분류별 아코디언 기본 접힘 + 즐겨찾기 그룹) =====
function renderHomeFloor(ctx, dateStr) {
  const allTips = store.homeTips || [];
  const favTips = allTips.filter(t => t.fav);
  const homeRoutineCard = routineRowsHtml(ctx, '4F', '401', dateStr, `🧹 매일 청소 · 정리 습관 ${roomTagHtml('4F', '01')}`);

  const accGroups = [
    ...(favTips.length ? [{ id: 'fav', icon: '★', ko: '즐겨찾기 팁', items: favTips }] : []),
    ...HOME_TIP_CATS.map(c => ({
      id: c.id, icon: c.icon, ko: c.ko,
      items: allTips.filter(t => t.cat === c.id)
    }))
  ];

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '4F', homeRoutineCard)}

    <section class="card">
      <div class="card-head">
        <div class="card-title">💡 청소 · 정리 · 인테리어 살림 팁 ${roomTagHtml('4F', '02')}</div>
        <span class="pill">${allTips.length}개 · 분류별 접기</span>
      </div>
      <div class="inline-add" style="margin-bottom:10px;">
        <select class="input" id="newTipCat" style="width:124px;flex-shrink:0;">
          ${HOME_TIP_CATS.map(c => `<option value="${c.id}">${c.icon} ${c.ko}</option>`).join('')}
        </select>
        <input class="input" id="newTipText" placeholder="나만의 청소·가구배치·살림 팁 적기" />
        <button class="btn btn-primary btn-sm" id="addHomeTipBtn" type="button">추가</button>
      </div>
      <div class="list">
        ${accGroups.map(g => {
          const isOpen = Boolean(ctx.openTipCats?.[g.id]);
          const listKey = `htip_${g.id}`;
          const visItems = isListOpen(ctx, listKey) ? g.items : g.items.slice(0, 3);
          return `
            <div class="tip-acc-group">
              <button class="tip-acc-head" data-toggle-tip-acc="${g.id}" type="button">
                <span>${g.icon} ${esc(g.ko)} <span class="pill pill-amber" style="margin-left:4px;padding:1px 7px;font-size:0.74rem;">${g.items.length}</span></span>
                <span style="font-size:0.78rem;color:var(--text-muted);">${isOpen ? '▲ 접기' : '▼ 펼치기'}</span>
              </button>
              ${isOpen ? `
                <div class="tip-acc-body">
                  ${visItems.length ? visItems.map(t => `
                    <div class="todo-row" style="background:var(--surface);">
                      <div class="row-main"><div class="row-title" style="font-weight:600;font-size:0.88rem;">${esc(t.text)}</div></div>
                      <button class="btn btn-soft btn-sm" data-fav-tip="${t.id}" type="button">${t.fav ? '★' : '☆'}</button>
                      <button class="btn btn-soft btn-sm" data-del-tip="${t.id}" type="button">×</button>
                    </div>`).join('') : `<div class="empty">아직 저장된 팁이 없어요.</div>`}
                  ${moreBtnHtml(ctx, listKey, g.items.length, 3)}
                </div>` : ''}
            </div>`;
        }).join('')}
      </div>
    </section>
  `;
}

function renderKidsFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const kids = store.config.children?.length ? store.config.children : [{ id: 'k1', name: '첫째' }];
  const kidCards = kids.map(k => `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🧒 ${esc(k.name)}의 방</div>
        <span class="pill pill-accent">건강 · 공부 · 예체능 · 대화</span>
      </div>
      <div class="choice-grid" style="margin-bottom:10px;">
        ${KID_PILLARS.map(p => {
          const key = `${k.id}:${p.id}`;
          const on = Boolean(rec.kidPillars[key]);
          return `
            <button class="choice-card ${on ? 'selected' : ''}" data-toggle-kid-pillar="${key}" type="button">
              <div style="font-weight:800;">${p.icon} ${p.ko} ${on ? '✓' : ''}</div>
              <div class="row-sub">${p.ex}</div>
            </button>`;
        }).join('')}
      </div>
      <input class="input" style="margin-bottom:10px;" data-kid-q="${k.id}" value="${esc(rec.kidQuestions[k.id] || '')}" placeholder="💬 오늘 ${esc(k.name)}가 던진 멋진 '왜?' 질문이나 한마디" />
      ${renderStudyPlannerBlock(ctx, k.id, `📖 ${esc(k.name)} 학습 플래너`, '예: 영어 읽기, 연산 문제집, 피아노')}
    </section>`);

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '9F', kidCards[0] || '')}
    ${kidCards.slice(1).join('')}
    ${routineRowsHtml(ctx, '9F', '', dateStr, '💛 아이와 함께 습관')}
  `;
}

function renderStudyFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const studyCard = renderStudyPlannerBlock(
    ctx,
    'self',
    `📚 시험 · 학습 플래너 ${roomTagHtml('5F', '01')}`,
    '과목·교재명 (예: 영어 회화, 자격증, 수학)',
    true
  );

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '5F', studyCard)}
    <section class="card">
      <div class="card-head"><div class="card-title">💡 천천히 생각하기 · 3줄 정리 ${roomTagHtml('5F', '02')}</div></div>
      <div class="form-group" style="margin-bottom:8px;">
        <label>1. 바로 검색하지 않고 품어볼 질문 (예시 칩을 눌러 채워보세요)</label>
        <input class="input" id="studyQInput" value="${esc(rec.studyQuestion)}" placeholder="오늘 스스로 고민해 볼 질문 1개" />
      </div>
      <div class="chip-bar" style="margin-bottom:10px;">
        ${SLOW_THINKING_CHIPS.map(c => `<button class="chip" data-pick-slowq="${esc(c.text)}" type="button">[${c.tag}] ${esc(c.text.slice(0, 14))}…</button>`).join('')}
      </div>
      <div class="form-group adv-only" style="margin-bottom:8px;">
        <label>2. 책 덮고 내 말로 3줄 정리하기</label>
        <textarea class="input" id="recallNoteInput" placeholder="오늘 배운 핵심을 보지 않고 내 말로 꺼내 적어보세요.">${esc(rec.recallNote)}</textarea>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${['편안', '답답', '즐거움'].map(m => `<button class="chip ${rec.studyMood === m ? 'active' : ''}" data-study-mood="${m}" type="button">배움 기분: ${m}</button>`).join('')}
      </div>
    </section>
    ${routineRowsHtml(ctx, '5F', '', dateStr, '📖 공부 · 자기계발 습관')}
  `;
}

// ===== 7F 알뜰방 (분류 직접 추가/삭제 + 분류·내역 기본 3개 접기) =====
function renderMoneyFloor(ctx, dateStr) {
  const ym = getYM(dateStr);
  const allMonth = store.expensesByMonth[ym] || [];
  const todayList = allMonth.filter(e => e.date === dateStr);
  const monthSum = allMonth.reduce((s, e) => s + (e.amount || 0), 0);
  const allCats = getAllExpenseCats();
  const selCat = allCats.some(c => c.id === ctx.expCat) ? ctx.expCat : (allCats[0]?.id || 'food');
  ctx.expCat = selCat;
  const selMood = ctx.expMood || 'need';

  const baseCats = allCats.slice(0, 3);
  const selCatObj = allCats.find(c => c.id === selCat);
  const visCats = isListOpen(ctx, 'exp_cats')
    ? allCats
    : (selCatObj && !baseCats.some(c => c.id === selCat) ? [...baseCats, selCatObj] : baseCats);

  const visToday = isListOpen(ctx, 'exp_today') ? todayList : todayList.slice(0, 3);

  const byCat = {};
  allMonth.forEach(e => { byCat[e.catId] = (byCat[e.catId] || 0) + (e.amount || 0); });
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const moneyCard = `
    <section class="card">
      <div class="card-head">
        <div class="card-title">🪐 3초 가계부 적기 ${roomTagHtml('7F', '01')}</div>
        <span class="pill pill-blue">이번 달 총 ${monthSum.toLocaleString()}원</span>
      </div>
      <div class="tag-pick" style="margin-bottom:6px;">
        ${visCats.map(c => `
          <button class="tag-btn ${selCat === c.id ? 'selected' : ''}" data-exp-cat="${c.id}" type="button">
            ${c.icon} ${esc(c.ko)}${c.custom ? ` <span class="custom-cat-del" data-del-exp-cat="${c.id}" title="분류 삭제">×</span>` : ''}
          </button>`).join('')}
      </div>
      ${moreBtnHtml(ctx, 'exp_cats', allCats.length, 3, '개 분류')}
      <div class="inline-add" style="margin:6px 0 8px;">
        <input class="input" id="newExpCatInput" style="padding:6px 9px;font-size:0.84rem;" placeholder="새 지출 분류 추가 (예: 반려동물, 육아, 구독)" />
        <button class="btn btn-soft btn-sm" id="addExpCatBtn" type="button">+ 분류</button>
      </div>
      <div class="grid-2" style="margin-bottom:8px;">
        <input class="input" id="expAmountInput" type="number" inputmode="numeric" placeholder="금액 (원)" />
        <input class="input" id="expMemoInput" placeholder="간단 메모 (선택)" />
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
        <div style="display:flex;gap:5px;">
          ${EXPENSE_MOODS.map(m => `<button class="chip ${selMood === m.id ? 'active' : ''}" data-exp-mood="${m.id}" type="button">${m.icon} ${m.ko}</button>`).join('')}
        </div>
        <button class="btn btn-primary btn-sm" id="addExpenseBtn" type="button">기록하기</button>
      </div>
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '7F', moneyCard)}

    <section class="card">
      <div class="card-head"><div class="card-title">📊 오늘 기록 (${todayList.length}건) & 이번 달 흐름</div></div>
      <div class="list" style="margin-bottom:10px;">
        ${visToday.length ? visToday.map(e => {
          const c = allCats.find(x => x.id === e.catId) || { icon: '💳', ko: '기타' };
          const m = EXPENSE_MOODS.find(x => x.id === e.mood) || EXPENSE_MOODS[1];
          return `
            <div class="todo-row">
              <div class="row-main"><div class="row-title">${c.icon} ${esc(c.ko)} · <b>${(e.amount || 0).toLocaleString()}원</b> <span class="pill">${m.icon}</span></div>${e.memo ? `<div class="row-sub">${esc(e.memo)}</div>` : ''}</div>
              <button class="btn btn-soft btn-sm" data-del-expense="${e.id}" type="button">×</button>
            </div>`;
        }).join('') : `<div class="empty">오늘 적은 지출이 없어요.</div>`}
      </div>
      ${moreBtnHtml(ctx, 'exp_today', todayList.length, 3, '건')}
      ${topCats.length ? topCats.map(([cid, amt]) => {
        const c = allCats.find(x => x.id === cid) || { icon: '💳', ko: cid };
        const pct = monthSum ? Math.round((amt / monthSum) * 100) : 0;
        return `<div style="margin-top:6px;"><div style="display:flex;justify-content:space-between;font-size:0.86rem;font-weight:700;"><span>${c.icon} ${esc(c.ko)}</span><span>${amt.toLocaleString()}원 (${pct}%)</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div></div>`;
      }).join('') : ''}
    </section>
    ${routineRowsHtml(ctx, '7F', '', dateStr, '💰 알뜰 습관 체크')}
  `;
}

// 8F 취미방: 기본 3개 노출 + 더 보기로 확장
function renderHobbyFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const allHobbies = Array.from(new Set([...(store.customHobbies || []), ...(store.config.hobbies || []), ...HOBBY_LIST]));
  const doneSet = new Set(rec.hobbiesDone || []);
  const base3 = allHobbies.slice(0, 3);
  const extraDone = allHobbies.slice(3).filter(h => doneSet.has(h));
  const visHobbies = ctx.hobbyExpanded ? allHobbies : [...base3, ...extraDone];
  const hiddenCnt = Math.max(0, allHobbies.length - visHobbies.length);

  const hobbyCard = `
    <section class="card">
      <div class="card-head"><div class="card-title">🎈 오늘 즐긴 취미 톡 눌러 체크 ${roomTagHtml('8F', '01')}</div></div>
      <div class="inline-add" style="margin-bottom:10px;">
        <input class="input" id="newHobbyInput" placeholder="빠진 취미 직접 추가 (예: 카페 투어, 배드민턴)" />
        <button class="btn btn-primary btn-sm" id="addCustomHobbyBtn" type="button">+ 추가</button>
      </div>
      <div class="tag-pick">
        ${visHobbies.map(h => {
          const on = doneSet.has(h);
          const isCustom = (store.customHobbies || []).includes(h);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-hobby="${esc(h)}" type="button">${esc(h)} ${on ? '✓' : ''}${isCustom ? ' ✨' : ''}</button>`;
        }).join('')}
      </div>
      ${(ctx.hobbyExpanded || hiddenCnt > 0) ? `
        <button class="expand-toggle-btn" data-toggle-hobby-expand="1" type="button">
          ${ctx.hobbyExpanded ? '▲ 3개만 간단히 보기' : `▼ 취미 목록 더 보기 (+${hiddenCnt}개)`}
        </button>` : ''}
    </section>`;

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, '8F', hobbyCard)}
    ${routineRowsHtml(ctx, '8F', '', dateStr, '🎨 나만의 즐거움 습관')}
  `;
}

function renderNightFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const std = BEDTIME_STANDARDS.find(s => s.id === store.config.bedtimeStandard) || BEDTIME_STANDARDS[0];
  const nightFirstCard = routineRowsHtml(ctx, 'B1', 'B101', dateStr, `📵 앱 시간 줄이기 ${roomTagHtml('B1', '01')}`);

  return `
    ${dateStripHtml(dateStr)}
    ${roomAtmosHeroHtml(ctx, 'B1', nightFirstCard)}
    <section class="card">
      <div class="card-head">
        <div class="card-title">🌙 자기 전 폰 내려놓기 ${roomTagHtml('B1', '02')}</div>
        <select class="input" id="bedtimeStdSelect" style="width:auto;padding:6px 9px;font-size:0.84rem;">
          ${BEDTIME_STANDARDS.map(s => `<option value="${s.id}" ${s.id === std.id ? 'selected' : ''}>${esc(s.ko)}</option>`).join('')}
        </select>
      </div>
      <div class="row-sub" style="margin-bottom:8px;">📌 나의 기준: <b>${esc(std.ko)}</b></div>
      <div class="choice-grid-3" style="margin-bottom:10px;">
        ${[{ v: 'O', l: '지켰어요 ✓' }, { v: 'T', l: '조금 늦음' }, { v: 'X', l: '놓침' }].map(b => `
          <button class="choice-card compact ${rec.digitalLog.bedtimeOk === b.v ? 'selected' : ''}" data-set-bedtime="${b.v}" type="button"><b>${b.l}</b></button>`).join('')}
      </div>
      <div class="form-group" style="margin-bottom:8px;">
        <label>✨ 오늘의 꿈 티켓 (잠들기 전 따뜻한 장면 1줄)</label>
        <input class="input" id="dreamTicketInput" value="${esc(rec.dreamTicket)}" placeholder="오늘 하루 중 가장 따뜻했던 장면 하나" />
      </div>
      <div class="tag-pick">
        ${(store.digitalRules.altActions || []).map(a => {
          const on = (rec.digitalLog.altDone || []).includes(a);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-alt="${esc(a)}" type="button">${esc(a)} ${on ? '✓' : ''}</button>`;
        }).join('')}
      </div>
    </section>
  `;
}

export function renderMainView(ctx) {
  if (ctx.view === 'decor') return renderDecorView(ctx, { isFloorMode: false });
  if (ctx.floor === 'RF') {
    return dateStripHtml(ctx.date)
      + roomFloorBarHtml(ctx, 'RF')
      + cheungSlimHtml(ctx, 'RF')
      + renderDecorView(ctx, { isFloorMode: true })
      + wisdomCardHtml(ctx, 'RF')
      + routineRowsHtml(ctx, 'RF', '', ctx.date, '🌻 옥상 정원 습관');
  }
  if (ctx.floor === '1F') return renderLobby(ctx, ctx.date);
  if (ctx.floor === '2F') return renderMindFloor(ctx, ctx.date);
  if (ctx.floor === '3F') return renderHealthFloor(ctx, ctx.date);
  if (ctx.floor === '4F') return renderHomeFloor(ctx, ctx.date);
  if (ctx.floor === '5F') return renderStudyFloor(ctx, ctx.date);
  if (ctx.floor === '7F') return renderMoneyFloor(ctx, ctx.date);
  if (ctx.floor === '8F') return renderHobbyFloor(ctx, ctx.date);
  if (ctx.floor === '9F') return renderKidsFloor(ctx, ctx.date);
  if (ctx.floor === 'B1') return renderNightFloor(ctx, ctx.date);
  return renderLobby(ctx, ctx.date);
}
// === END OF floors_core.js ===
