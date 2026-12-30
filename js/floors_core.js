import {
  ASSET_BASE, BEDTIME_STANDARDS, EMOTION_STAMPS, EXPENSE_CATS, EXPENSE_MOODS, FLOOR_MAP,
  FLOOR_ORDER, HOBBY_LIST, HOME_TIP_CATS, KID_PILLARS, READING_GENRES, REFLECTION_CATS,
  SELF_REFLECTION_PROMPTS, SLOW_THINKING_CHIPS, TICKET_SUGGESTIONS, WEATHERS, WISDOM_QUOTES,
  floorLabel, itemObj, weatherObj
} from './config.js';
import { getCachedEvents, hasGcalToken } from './gcal.js';
import {
  countOpenedDays, displayFloorNum, displayRoomCode, ensureDefaultRoutines, esc, getDayRec,
  getHealthAxesStatus, getLocalDateStr, getYM, isFloorEnabled, store
} from './store.js';
import { renderDecorView } from './decor.js';

const MASCOTS_4 = [
  'mascot_cheung_wink.png',
  'mascot_cheung_cheer.png',
  'mascot_cheung_elev.png',
  'mascot_cheung_letter.png'
];

const LOBBY_GUIDES = [
  { file: 'mascot_cheung_wink.png', msg: '위에서 오늘 티켓·할 일·고정 습관을 가볍게 체크하고, 아래 우리 집 층을 눌러 들어가 봐!' },
  { file: 'mascot_cheung_cheer.png', msg: '하루 티켓을 적거나 습관을 체크하면 반짝이는 미니 선물 상자를 바로 열 수 있어!' },
  { file: 'mascot_cheung_elev.png', msg: '오른쪽 황동 엘리베이터나 아래 [층 이동]을 누르면 원하는 층으로 슝~ 이동해!' },
  { file: 'mascot_cheung_letter.png', msg: '새 기록이 쌓이면 아래 [우편함]에 N 알림이 떠! 소비 성향과 층별 분석을 확인해 봐!' }
];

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

function cheungFloatHtml(ctx, floorId) {
  const f = FLOOR_MAP[floorId] || FLOOR_MAP['1F'];
  const dNum = displayFloorNum(floorId);
  const slides = floorId === '1F'
    ? LOBBY_GUIDES
    : [
        { file: f.mascot || MASCOTS_4[0], msg: f.mascotMsg || f.tipKo },
        { file: MASCOTS_4[1], msg: `오늘 딱 한 가지: ${f.actKo}` },
        { file: MASCOTS_4[2], msg: `체크하면 받는 선물: ${f.rewKo}` },
        { file: MASCOTS_4[3], msg: '위쪽 [🛋️ 꾸미기]나 맨 아래 방 그림에서 나만의 공간으로 꾸며봐!' }
      ];
  const headTitle = floorId === '1F' ? '✨ 층층이의 로비 안내' : `✨ 층층이의 ${dNum} 안내`;
  const idx = (ctx.mascotTipIdx || 0) % slides.length;
  const cur = slides[idx];

  return `
    <div class="cheung-float-row">
      <button class="cheung-floater" data-mascot-tap="${floorId}" type="button" title="층층이 다음 안내 보기">
        <img src="${ASSET_BASE}${cur.file}" alt="층층이"
             onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='./assets/${cur.file}';}else{this.style.display='none';this.nextElementSibling.style.display='inline';}" />
        <span class="mascot-fb">${f.icon}</span>
      </button>
      <div class="cheung-speech" data-mascot-tap="${floorId}">
        <div class="cheung-speech-head">
          <span>${headTitle} (${idx + 1}/${slides.length})</span>
          <span>톡 눌러 다음 팁 →</span>
        </div>
        <div class="cheung-speech-txt">${esc(cur.msg)}</div>
      </div>
    </div>`;
}

function dateBarHtml(dateStr, isLobby = false) {
  const d = new Date(dateStr + 'T00:00:00');
  const wk = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  const rec = getDayRec(dateStr);
  const opened = countOpenedDays(getYM(dateStr));
  const axes = getHealthAxesStatus(dateStr);

  return `
    <section class="card date-card">
      <div class="date-bar-balanced">
        <div class="date-nav-grp">
          <button class="icon-btn" data-shift-date="-1" type="button">‹</button>
          <input class="date-picker" id="datePickerInput" type="date" value="${dateStr}" />
          <span class="date-wk">(${wk})</span>
          <button class="icon-btn" data-shift-date="1" type="button">›</button>
          <button class="btn btn-soft btn-sm" data-go-today="1" type="button">오늘</button>
        </div>

        <div class="date-mid-grp">
          <span class="pill pill-amber">🪟 ${opened}일</span>
          <span class="axis-mini-pill" title="오늘 불 켜진 건강 3축">
            <span class="${axes.body ? 'ax-on' : 'ax-off'}">🏃몸${axes.body ? '✓' : ''}</span>
            <span class="${axes.mind ? 'ax-on' : 'ax-off'}">🩷마음${axes.mind ? '✓' : ''}</span>
            <span class="${axes.rest ? 'ax-on' : 'ax-off'}">🌙쉼${axes.rest ? '✓' : ''}</span>
          </span>
        </div>

        <div class="date-act-grp">
          <button class="btn ${rec.restDay ? 'btn-primary' : 'btn-soft'} btn-sm" data-toggle-rest="1" type="button">🌿 쉬어가기</button>
          ${isLobby ? `<button class="btn btn-primary btn-sm" data-open-guide="1" type="button">🗺️ 층별 안내도</button>` : ''}
        </div>
      </div>
    </section>`;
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
        ${floorId !== 'RF' ? `<button class="btn btn-soft btn-sm" data-quick-decor="${floorId}" type="button">🛋️ 꾸미기</button>` : ''}
        <button class="btn btn-primary btn-sm" data-back-lobby="1" type="button">🏠 로비</button>
        <button class="btn btn-soft btn-sm" data-open-elev="1" type="button">🛗 층 이동</button>
      </div>
    </div>`;
}

function floorHeroHtml(floorId) {
  const f = FLOOR_MAP[floorId];
  if (!f?.roomImg) return '';
  const dNum = displayFloorNum(floorId);
  return `
    <div class="floor-hero-card">
      <img class="floor-hero-img" src="${ASSET_BASE}${f.roomImg}" alt="${esc(f.ko)}" onerror="this.parentElement.style.display='none';" />
      <div class="floor-hero-bar">
        <span class="hero-title">${f.icon} ${dNum} ${esc(f.ko)}</span>
        <button class="btn btn-primary btn-sm" data-quick-decor="${floorId}" type="button">🛋️ 이 방 꾸미기</button>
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

function routineRowsHtml(floorId, roomId, dateStr, title, hideAdd = false) {
  ensureDefaultRoutines(floorId);
  const rec = getDayRec(dateStr);
  const list = store.routines.filter(r => r.floorId === floorId && (!roomId || r.roomId === roomId));
  return `
    <section class="card">
      <div class="card-head">
        <div class="card-title">${title}</div>
        ${hideAdd ? '' : `<button class="btn btn-soft btn-sm" data-add-routine="${floorId}:${roomId || ''}" type="button">+ 추가 / 예시 담기</button>`}
      </div>
      <div class="list">
        ${list.length ? list.map(r => {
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
    || (fid === 'B1' && rec.digitalLog.bedtimeOk === 'O');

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
  const wx = weatherObj(rec.weather);
  const mailUnread = hasUnreadMail(dateStr);
  const hubOpen = ctx.lobbyHubOpen !== false;

  const boxes = [
    { tier: 1, title: '출발', ok: Boolean((rec.wordOfDay || '').trim()) || axes.count >= 1 },
    { tier: 2, title: '균형', ok: axes.count >= 2 },
    { tier: 3, title: '반짝', ok: axes.count >= 3 }
  ];
  const readyBoxCnt = boxes.filter(b => b.ok && !d.claimedBoxes[`${dateStr}:box${b.tier}`]).length;
  const todoDoneCnt = (rec.todos || []).filter(t => t.done).length;
  const pinDoneCnt = pinned.filter(r => rec.checks[r.id] === 'O' || rec.checks[r.id] === 'T').length;

  return `
    ${dateBarHtml(dateStr, true)}
    ${mailUnread ? `
      <div class="mail-alert-bar">
        <span>💌 우편함에 확인할 분석·편지가 도착했어요!</span>
        <button class="btn btn-primary btn-sm sparkle-btn" data-open-report="7" type="button">열어보기</button>
      </div>` : ''}
    ${cheungFloatHtml(ctx, '1F')}

    <section class="card lobby-hub-card">
      <div class="card-head" style="margin-bottom:${hubOpen ? '8px' : '0'};">
        <div class="card-title">
          <img class="wx-ico" src="${ASSET_BASE}${wx.file}" alt="" onerror="this.style.display='none';" />
          오늘의 하루
          <span class="pill ${pinDoneCnt === pinned.length && pinned.length ? 'pill-accent' : ''}">습관 ${pinDoneCnt}/${pinned.length}</span>
          ${rec.todos.length ? `<span class="pill pill-blue">할 일 ${todoDoneCnt}/${rec.todos.length}</span>` : ''}
          ${readyBoxCnt ? `<span class="pill pill-amber">🎁 ${readyBoxCnt}</span>` : ''}
        </div>
        <button class="btn btn-soft btn-sm" data-toggle-lobby-hub="1" type="button">${hubOpen ? '▲ 접기' : '▼ 펼치기'}</button>
      </div>

      ${hubOpen ? `
        <div class="hub-sec">
          <div class="hub-ticket-row">
            <span style="font-size:0.9rem;font-weight:900;white-space:nowrap;">오늘은</span>
            <input class="ticket-input" id="wordOfDayInput" value="${esc(rec.wordOfDay)}" placeholder="예: 내 속도대로 가는" />
            <span style="font-size:0.9rem;font-weight:900;white-space:nowrap;">날</span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;flex-wrap:wrap;">
            <div class="chip-bar" style="padding:0;">
              ${TICKET_SUGGESTIONS.ko.map(w => `<button class="chip" style="padding:4px 9px;font-size:0.78rem;" data-pick-ticket="${esc(w)}" type="button">${esc(w)}</button>`).join('')}
            </div>
            <div style="display:flex;gap:3px;">
              ${WEATHERS.map(w => `<button class="chip ${rec.weather === w.id ? 'active' : ''}" data-set-weather="${w.id}" type="button" style="padding:3px 7px;font-size:0.82rem;">${w.icon}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="hub-sec">
          <div class="gift-mini-bar">
            ${boxes.map(b => {
              const claimed = Boolean(d.claimedBoxes[`${dateStr}:box${b.tier}`]);
              const ready = !claimed && b.ok;
              const file = claimed ? 'icon_gift_open.png' : 'icon_gift.png';
              return `
                <button class="gift-mini-btn ${claimed ? 'claimed' : (ready ? 'ready' : '')}" data-claim-box="${b.tier}" ${claimed || !b.ok ? 'disabled' : ''} type="button">
                  <img src="${ASSET_BASE}${file}" alt="" onerror="this.style.display='none';" />
                  <span>${b.title} ${claimed ? '✓' : (ready ? '받기!' : '')}</span>
                </button>`;
            }).join('')}
          </div>
        </div>

        <div class="hub-sec">
          <div class="hub-sub-head">
            <span>📅 오늘 일정 · 할 일${gcalEvents.length ? ` (일정 ${gcalEvents.length})` : ''}</span>
            <div style="display:flex;gap:4px;">
              ${gcalConnected
                ? `<button class="btn btn-soft btn-sm" style="padding:4px 8px;font-size:0.78rem;" data-gcal-refresh="1" type="button">↻ 일정</button>`
                : `<button class="btn btn-soft btn-sm" style="padding:4px 8px;font-size:0.78rem;" data-gcal-connect="1" type="button">📅 캘린더 연동</button>`}
              ${gcalEvents.length ? `<button class="btn btn-soft btn-sm" style="padding:4px 8px;font-size:0.78rem;" data-toggle-cal-blur="1" type="button">${ctx.calBlur ? '보이기' : '가리기'}</button>` : ''}
            </div>
          </div>

          ${gcalEvents.length ? `
            <div class="list" style="gap:5px;margin-bottom:6px;">
              ${gcalEvents.map(ev => `
                <div class="compact-cal-row ${ev.allDay ? 'allday' : ''}">
                  <b style="font-size:0.78rem;white-space:nowrap;color:${ev.allDay ? 'var(--primary)' : 'var(--blue-text)'};">${ev.allDay ? '종일' : ev.startTime}</b>
                  <span class="row-main ${ctx.calBlur ? 'blur-privacy' : ''}" style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" data-reveal-blur="1">${esc(ev.title)}</span>
                </div>`).join('')}
            </div>` : ''}

          <div class="inline-add" style="margin-bottom:${rec.todos.length ? '6px' : '0'};">
            <input class="input" id="newTodoText" style="padding:7px 10px;font-size:0.88rem;" placeholder="오늘 할 일 빠르게 적기" />
            ${ctx.showTodoTime ? `<input class="input" id="newTodoTime" type="time" style="width:112px;padding:6px 7px;flex-shrink:0;" />` : ''}
            <button class="btn ${ctx.showTodoTime ? 'btn-primary' : 'btn-soft'} btn-sm" style="padding:7px 9px;" data-toggle-todo-time="1" type="button" title="시간 추가">🕒</button>
            <button class="btn btn-primary btn-sm" style="padding:7px 11px;" id="addTodoBtn" type="button">추가</button>
          </div>

          ${rec.todos.length ? `
            <div class="list" style="gap:5px;">
              ${rec.todos.map(td => `
                <div class="compact-row ${td.done ? 'done' : ''}">
                  <button class="status-box" style="${td.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-toggle-todo="${td.id}" type="button">${td.done ? '✓' : ''}</button>
                  <div class="row-main">
                    <div class="row-title">${td.time ? `<span class="pill pill-blue" style="padding:1px 6px;font-size:0.74rem;margin-right:4px;">${esc(td.time)}</span>` : ''}${esc(td.text)}</div>
                  </div>
                  ${!td.gcalEventId && gcalConnected ? `<button class="btn btn-soft btn-sm" style="padding:3px 7px;font-size:0.76rem;" data-push-todo-gcal="${td.id}" type="button" title="캘린더 등록">📅+</button>` : ''}
                  <button class="btn btn-soft btn-sm" style="padding:3px 7px;" data-del-todo="${td.id}" type="button">×</button>
                </div>`).join('')}
            </div>` : ''}
        </div>

        <div class="hub-sec">
          <div class="hub-sub-head">
            <span>★ 자주 하는 고정 습관</span>
            <span style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">각 방 ☆로 고정</span>
          </div>
          <div class="list" style="gap:5px;">
            ${pinned.length ? pinned.map(r => {
              const st = rec.checks[r.id] || '';
              return `
                <div class="compact-row ${st ? 'status-' + st : ''}">
                  <button class="status-box" data-toggle-routine="${r.id}" type="button">${st === 'O' ? '✓' : st === 'T' ? '△' : ''}</button>
                  <div class="row-main"><div class="row-title">${esc(r.label)}</div></div>
                  <span class="hub-floor-tag">${displayFloorNum(r.floorId)}</span>
                  <button class="btn btn-soft btn-sm" style="padding:3px 7px;" data-pin-routine="${r.id}" type="button" title="고정 해제">★</button>
                </div>`;
            }).join('') : `<div class="row-sub" style="text-align:center;padding:4px 0;">각 방 습관 옆 ☆를 누르면 여기에 모여요.</div>`}
          </div>
        </div>
      ` : ''}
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

  return `
    ${dateBarHtml(dateStr)}
    ${roomFloorBarHtml(ctx, '2F')}
    ${cheungFloatHtml(ctx, '2F')}
    ${wisdomCardHtml(ctx, '2F')}

    <section class="card">
      <div class="mailbox-card">
        <img class="mailbox-img" src="${ASSET_BASE}${todayMail.length ? 'mailbox_open.png' : 'mailbox_closed.png'}" alt="마음 우체통" onerror="this.style.display='none';" />
        <div class="row-main">
          <div class="card-title">💌 ${displayRoomCode('2F', '01')} 마음 우체통</div>
          <div class="row-sub" style="margin:3px 0 8px;">기쁜 일도 속상한 마음도 우표 하나 붙여 쏙 넣어두세요.</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" data-open-mailbox="1" type="button">✉️ 편지 넣기</button>
            <button class="btn btn-soft btn-sm" data-open-mailbox-list="1" type="button">보관함 (${(store.mailbox || []).length})</button>
          </div>
        </div>
      </div>
      ${todayMail.length ? `<div class="row-sub" style="margin-top:8px;">오늘 넣은 편지: ${todayMail.map(m => EMOTION_STAMPS.find(s => s.id === m.stampId)?.icon || '💌').join(' ')}</div>` : ''}
    </section>

    <section class="card">
      <div class="card-head">
        <div class="card-title">🩷 나를 비추는 생각 정리</div>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-soft btn-sm" data-reflect-next="1" type="button">🎲 다른 질문</button>
          <button class="btn btn-soft btn-sm" data-reflect-list="1" type="button">${ctx.showReflectList ? '목록 접기' : '질문 16개 보기'}</button>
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

      ${(rec.thoughtAnswers || []).length ? `
        <div class="list" style="margin-bottom:10px;">
          ${rec.thoughtAnswers.map(th => `
            <div class="note-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                <div class="row-sub" style="margin:0;font-weight:800;color:var(--rose-text);">Q. ${esc(th.q)}</div>
                <button class="btn btn-soft btn-sm" data-del-thought="${th.id}" type="button">×</button>
              </div>
              <div style="font-size:0.92rem;white-space:pre-wrap;">${esc(th.a)}</div>
            </div>`).join('')}
        </div>` : ''}

      <div class="routine-row ${rec.ownPace ? 'status-O' : ''}">
        <button class="status-box" data-toggle-ownpace="1" type="button">${rec.ownPace ? '✓' : ''}</button>
        <div class="row-main"><div class="row-title">오늘 내 속도에 맞춰 하루를 보냈나요?</div></div>
      </div>
    </section>

    ${routineRowsHtml('2F', '201', dateStr, '📝 마음 습관')}

    ${store.config.devotionOn ? `
      <section class="card soft-green">
        <div class="card-head">
          <div class="card-title">🙏 ${displayRoomCode('2F', '03')} 말씀 · 기도</div>
          <button class="btn btn-soft btn-sm" data-add-prayer="1" type="button">+ 기도 제목</button>
        </div>
        <div class="list">
          ${(store.prayers || []).length ? store.prayers.map(p => `
            <div class="todo-row ${p.answered ? 'done' : ''}">
              <button class="status-box" style="${p.answered ? 'background:var(--primary-btn);color:#fff;' : ''}" data-toggle-prayer="${p.id}" type="button">${p.answered ? '✓' : ''}</button>
              <div class="row-main"><div class="row-title">${esc(p.text)}</div><div class="row-sub">${p.answered ? '응답 감사 ✓' : p.date}</div></div>
              <button class="btn btn-soft btn-sm" data-del-prayer="${p.id}" type="button">×</button>
            </div>`).join('') : `<div class="empty">오늘 마음에 품은 기도 제목을 적어보세요.</div>`}
        </div>
      </section>` : ''}

    <section class="card">
      <div class="card-head">
        <div class="card-title">📚 ${displayRoomCode('2F', '02')} 내 책장 (${books.length})</div>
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
      ${notes.length ? `
        <div class="list adv-only" style="margin-top:10px;">
          ${notes.slice(0, 6).map(n => `
            <div class="note-card">
              <div style="display:flex;justify-content:space-between;"><span class="pill">${n.date} ${esc(n.bookTitle || '')}</span><button class="btn btn-soft btn-sm" data-del-note="${n.id}:${n.date}" type="button">삭제</button></div>
              ${n.verseOrQuote ? `<div class="note-quote">“${esc(n.verseOrQuote)}”</div>` : ''}
              ${n.question ? `<div class="note-q">❓ ${esc(n.question)}</div>` : ''}
              ${n.apply ? `<div class="note-apply">🌱 ${esc(n.apply)}</div>` : ''}
            </div>`).join('')}
        </div>` : ''}
    </section>

    ${floorHeroHtml('2F')}
  `;
}

function renderHealthFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  return `
    ${dateBarHtml(dateStr)}
    ${roomFloorBarHtml(ctx, '3F')}
    ${cheungFloatHtml(ctx, '3F')}
    <section class="card">
      <div class="card-head"><div class="card-title">🚶 ${displayRoomCode('3F', '01')} 오늘 걷기 · 움직임</div><span class="pill pill-blue">체크 시 💧 물방울 +2!</span></div>
      <div class="choice-grid-3">
        ${[{ t: 1, l: '가볍게 3천보' }, { t: 2, l: '활기차게 6천보' }, { t: 3, l: '만보 달성!' }].map(w => `
          <button class="choice-card compact ${rec.walkTier === w.t ? 'selected' : ''}" data-set-walk="${w.t}" type="button"><b>${w.l}</b></button>`).join('')}
      </div>
    </section>
    ${routineRowsHtml('3F', '301', dateStr, '🏃 움직임 습관')}
    ${routineRowsHtml('3F', '302', dateStr, `🥗 ${displayRoomCode('3F', '02')} 먹고 마시기`)}
    ${routineRowsHtml('3F', '303', dateStr, `😴 ${displayRoomCode('3F', '03')} 꿀잠 · 휴식`)}
    ${floorHeroHtml('3F')}
  `;
}

function renderHomeFloor(ctx, dateStr) {
  const selCat = ctx.homeTipCat || 'all';
  const tips = (store.homeTips || []).filter(t => {
    if (selCat === 'all') return true;
    if (selCat === 'fav') return Boolean(t.fav);
    return t.cat === selCat;
  });

  return `
    ${dateBarHtml(dateStr)}
    ${roomFloorBarHtml(ctx, '4F')}
    ${cheungFloatHtml(ctx, '4F')}
    ${routineRowsHtml('4F', '401', dateStr, `🧹 ${displayRoomCode('4F', '01')} 매일 청소 · 정리 습관`)}

    <section class="card">
      <div class="card-head">
        <div class="card-title">💡 ${displayRoomCode('4F', '02')} 청소 · 정리 · 인테리어 살림 팁</div>
        <span class="pill">${(store.homeTips || []).length}개 모아둠</span>
      </div>
      <div class="chip-bar" style="margin-bottom:8px;">
        <button class="chip ${selCat === 'all' ? 'active' : ''}" data-home-tip-cat="all" type="button">전체</button>
        <button class="chip ${selCat === 'fav' ? 'active' : ''}" data-home-tip-cat="fav" type="button">★ 즐겨찾기</button>
        ${HOME_TIP_CATS.map(c => `<button class="chip ${selCat === c.id ? 'active' : ''}" data-home-tip-cat="${c.id}" type="button">${c.icon} ${c.ko}</button>`).join('')}
      </div>
      <div class="inline-add" style="margin-bottom:10px;">
        <select class="input" id="newTipCat" style="width:130px;flex-shrink:0;">
          ${HOME_TIP_CATS.map(c => `<option value="${c.id}">${c.icon} ${c.ko}</option>`).join('')}
        </select>
        <input class="input" id="newTipText" placeholder="나만의 청소·가구배치·살림 팁 적기" />
        <button class="btn btn-primary btn-sm" id="addHomeTipBtn" type="button">추가</button>
      </div>
      <div class="list">
        ${tips.length ? tips.map(t => {
          const cat = HOME_TIP_CATS.find(c => c.id === t.cat) || HOME_TIP_CATS[3];
          return `
            <div class="todo-row">
              <div class="row-main">
                <div style="margin-bottom:3px;"><span class="pill pill-amber">${cat.icon} ${cat.ko}</span></div>
                <div class="row-title" style="font-weight:600;">${esc(t.text)}</div>
              </div>
              <button class="btn btn-soft btn-sm" data-fav-tip="${t.id}" type="button">${t.fav ? '★' : '☆'}</button>
              <button class="btn btn-soft btn-sm" data-del-tip="${t.id}" type="button">×</button>
            </div>`;
        }).join('') : `<div class="empty">이 분류에 저장된 팁이 없어요. 위에서 새로 적어보세요!</div>`}
      </div>
    </section>

    ${floorHeroHtml('4F')}
  `;
}

function renderKidsFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const kids = store.config.children?.length ? store.config.children : [{ id: 'k1', name: '첫째' }];
  return `
    ${dateBarHtml(dateStr)}
    ${roomFloorBarHtml(ctx, '9F')}
    ${cheungFloatHtml(ctx, '9F')}
    ${kids.map(k => `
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
        <input class="input" data-kid-q="${k.id}" value="${esc(rec.kidQuestions[k.id] || '')}" placeholder="💬 오늘 ${esc(k.name)}가 던진 멋진 '왜?' 질문이나 한마디" />
      </section>`).join('')}
    ${routineRowsHtml('9F', '', dateStr, '💛 아이와 함께 습관')}
    ${floorHeroHtml('9F')}
  `;
}

function renderStudyFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  return `
    ${dateBarHtml(dateStr)}
    ${roomFloorBarHtml(ctx, '5F')}
    ${cheungFloatHtml(ctx, '5F')}
    <section class="card">
      <div class="card-head"><div class="card-title">💡 ${displayRoomCode('5F', '01')} 천천히 생각하기 · 3줄 정리</div></div>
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
    ${routineRowsHtml('5F', '', dateStr, `📖 ${displayRoomCode('5F', '02')} 공부 · 자기계발 습관`)}
    ${floorHeroHtml('5F')}
  `;
}

function renderMoneyFloor(ctx, dateStr) {
  const ym = getYM(dateStr);
  const allMonth = store.expensesByMonth[ym] || [];
  const todayList = allMonth.filter(e => e.date === dateStr);
  const monthSum = allMonth.reduce((s, e) => s + (e.amount || 0), 0);
  const selCat = ctx.expCat || 'food';
  const selMood = ctx.expMood || 'need';
  const byCat = {};
  allMonth.forEach(e => { byCat[e.catId] = (byCat[e.catId] || 0) + (e.amount || 0); });
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 4);

  return `
    ${dateBarHtml(dateStr)}
    ${roomFloorBarHtml(ctx, '7F')}
    ${cheungFloatHtml(ctx, '7F')}
    <section class="card">
      <div class="card-head">
        <div class="card-title">🪐 ${displayRoomCode('7F', '01')} 3초 가계부 적기</div>
        <span class="pill pill-blue">이번 달 총 ${monthSum.toLocaleString()}원</span>
      </div>
      <div class="tag-pick" style="margin-bottom:8px;">
        ${EXPENSE_CATS.map(c => `<button class="tag-btn ${selCat === c.id ? 'selected' : ''}" data-exp-cat="${c.id}" type="button">${c.icon} ${c.ko}</button>`).join('')}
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
    </section>

    <section class="card">
      <div class="card-head"><div class="card-title">📊 오늘 기록 (${todayList.length}건) & 이번 달 흐름</div></div>
      <div class="list" style="margin-bottom:10px;">
        ${todayList.length ? todayList.map(e => {
          const c = EXPENSE_CATS.find(x => x.id === e.catId) || EXPENSE_CATS[0];
          const m = EXPENSE_MOODS.find(x => x.id === e.mood) || EXPENSE_MOODS[1];
          return `
            <div class="todo-row">
              <div class="row-main"><div class="row-title">${c.icon} ${c.ko} · <b>${(e.amount || 0).toLocaleString()}원</b> <span class="pill">${m.icon}</span></div>${e.memo ? `<div class="row-sub">${esc(e.memo)}</div>` : ''}</div>
              <button class="btn btn-soft btn-sm" data-del-expense="${e.id}" type="button">×</button>
            </div>`;
        }).join('') : `<div class="empty">오늘 적은 지출이 없어요.</div>`}
      </div>
      ${topCats.length ? topCats.map(([cid, amt]) => {
        const c = EXPENSE_CATS.find(x => x.id === cid) || { icon: '💳', ko: cid };
        const pct = monthSum ? Math.round((amt / monthSum) * 100) : 0;
        return `<div style="margin-bottom:6px;"><div style="display:flex;justify-content:space-between;font-size:0.86rem;font-weight:700;"><span>${c.icon} ${c.ko}</span><span>${amt.toLocaleString()}원 (${pct}%)</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div></div>`;
      }).join('') : ''}
    </section>
    ${routineRowsHtml('7F', '', dateStr, '💰 알뜰 습관 체크')}
    ${floorHeroHtml('7F')}
  `;
}

function renderHobbyFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const allHobbies = Array.from(new Set([...(store.customHobbies || []), ...(store.config.hobbies || []), ...HOBBY_LIST]));
  return `
    ${dateBarHtml(dateStr)}
    ${roomFloorBarHtml(ctx, '8F')}
    ${cheungFloatHtml(ctx, '8F')}
    <section class="card">
      <div class="card-head"><div class="card-title">🎈 ${displayRoomCode('8F', '01')} 오늘 즐긴 취미 톡 눌러 체크</div></div>
      <div class="inline-add" style="margin-bottom:10px;">
        <input class="input" id="newHobbyInput" placeholder="빠진 취미 직접 추가 (예: 캘리그라피, 배드민턴)" />
        <button class="btn btn-primary btn-sm" id="addCustomHobbyBtn" type="button">+ 추가</button>
      </div>
      <div class="tag-pick">
        ${allHobbies.map(h => {
          const on = (rec.hobbiesDone || []).includes(h);
          const isCustom = (store.customHobbies || []).includes(h);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-hobby="${esc(h)}" type="button">${esc(h)} ${on ? '✓' : ''}${isCustom ? ' ✨' : ''}</button>`;
        }).join('')}
      </div>
    </section>
    ${routineRowsHtml('8F', '', dateStr, '🎨 나만의 즐거움 습관')}
    ${floorHeroHtml('8F')}
  `;
}

function renderNightFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const std = BEDTIME_STANDARDS.find(s => s.id === store.config.bedtimeStandard) || BEDTIME_STANDARDS[0];
  return `
    ${dateBarHtml(dateStr)}
    ${roomFloorBarHtml(ctx, 'B1')}
    ${cheungFloatHtml(ctx, 'B1')}
    ${wisdomCardHtml(ctx, 'B1')}
    ${routineRowsHtml('B1', 'B101', dateStr, '📵 B101호 앱 시간 줄이기')}
    <section class="card">
      <div class="card-head">
        <div class="card-title">🌙 B102호 자기 전 폰 내려놓기</div>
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
    ${floorHeroHtml('B1')}
  `;
}

export function renderMainView(ctx) {
  if (ctx.view === 'decor') return renderDecorView(ctx, { isFloorMode: false });
  if (ctx.floor === 'RF') return dateBarHtml(ctx.date) + roomFloorBarHtml(ctx, 'RF') + cheungFloatHtml(ctx, 'RF') + renderDecorView(ctx, { isFloorMode: true }) + wisdomCardHtml(ctx, 'RF') + routineRowsHtml('RF', '', ctx.date, '🌻 옥상 정원 습관');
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
