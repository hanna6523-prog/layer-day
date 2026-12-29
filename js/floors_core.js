import {
  ASSET_BASE, BEDTIME_STANDARDS, EMOTION_STAMPS, EXPENSE_CATS, EXPENSE_MOODS, FLOOR_MAP,
  FLOOR_ORDER, HOBBY_LIST, KID_PILLARS, READING_GENRES, SELF_CHECK_5, SLOW_THINKING_CHIPS,
  TICKET_SUGGESTIONS, WEATHERS, WISDOM_QUOTES, floorLabel, itemObj, roofItemObj, weatherObj
} from './config.js';
import { getCachedEvents, hasGcalToken } from './gcal.js';
import {
  countOpenedDays, ensureDefaultRoutines, esc, getDayRec, getHealthAxesStatus, getLocalDateStr,
  getYM, isFloorEnabled, store
} from './store.js';
import { renderDecorView } from './decor.js';

function dateBarHtml(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const wk = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  const rec = getDayRec(dateStr);
  const opened = countOpenedDays(getYM(dateStr));
  return `
    <section class="card" style="padding:10px 12px;">
      <div class="date-bar">
        <div class="date-nav">
          <button class="icon-btn" data-shift-date="-1" type="button">‹</button>
          <input class="date-picker" id="datePickerInput" type="date" value="${dateStr}" />
          <span style="font-size:0.84rem;font-weight:800;">(${wk})</span>
          <button class="icon-btn" data-shift-date="1" type="button">›</button>
        </div>
        <div style="display:flex;gap:5px;align-items:center;">
          <button class="btn btn-soft btn-sm" data-go-today="1" type="button">오늘</button>
          <button class="btn ${rec.restDay ? 'btn-primary' : 'btn-soft'} btn-sm" data-toggle-rest="1" type="button">🌿 쉬어가는 날</button>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
        <span class="pill pill-amber">🪟 이번 달 불 켜진 날 ${opened}일</span>
        <button class="btn btn-soft btn-sm" data-open-report="7" type="button">💌 주간·월간 우편함</button>
      </div>
    </section>`;
}

function wisdomCardHtml(ctx) {
  if (!store.config.showWisdom) return '';
  const pool = store.config.devotionOn ? [...WISDOM_QUOTES.devotion, ...WISDOM_QUOTES.common] : WISDOM_QUOTES.common;
  const q = pool[(ctx.quoteIdx || 0) % pool.length];
  return `
    <div class="wisdom-card">
      <div><div class="wisdom-text">“${esc(q.ko)}”</div><div class="wisdom-src">— ${esc(q.src)}</div></div>
      <button class="btn btn-soft btn-sm" data-next-quote="1" type="button">🎲</button>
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

function modularTowerHtml(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const enabled = FLOOR_ORDER.filter(id => id !== 'RF' && isFloorEnabled(id));
  const rf = store.decor.rooftop;
  const rfCount = Object.values(rf.slots || {}).filter(Boolean).length;

  const rowsHtml = enabled.map(fid => {
    const f = FLOOR_MAP[fid];
    const lbl = floorLabel(fid, ctx.lang, store.config.devotionOn);
    const room = store.decor.rooms[fid] || { slots: {} };
    const placedItems = Object.values(room.slots || {}).filter(Boolean).slice(0, 4).map(s => itemObj(s.itemId)).filter(Boolean);
    const lit = Object.entries(rec.checks).some(([rid, v]) => (v === 'O' || v === 'T') && store.routines.find(r => r.id === rid)?.floorId === fid)
      || (fid === '1F' && (Boolean(rec.wordOfDay) || Boolean(rec.oneThing)))
      || (fid === '3F' && (rec.walkTier || 0) > 0)
      || (fid === 'B1' && rec.digitalLog.bedtimeOk === 'O');
    return `
      <div class="mt-floor-row ${fid === 'B1' ? 'b1-row' : ''} ${ctx.floor === fid ? 'active-row' : ''}" data-go-floor="${fid}">
        <span class="mt-floor-meta">
          <img src="${ASSET_BASE}${f.badge}" alt="" onerror="this.style.display='none';" />
          ${fid} ${esc(lbl.name)}
          <span class="mt-lit-dot ${lit ? 'lit' : ''}"></span>
        </span>
        <div class="mt-props-strip">
          ${placedItems.map(it => `<span class="mt-prop-spr"><img src="${ASSET_BASE}${it.file}" alt="${esc(it.ko)}" loading="lazy" onerror="this.style.display='none';" /></span>`).join('')}
        </div>
        <button class="mt-plus-btn" data-quick-decor="${fid}" type="button" title="이 층 꾸미기">+</button>
      </div>`;
  }).join('');

  const railBtns = enabled.map(fid => `
    <button class="elev-rail-btn ${ctx.floor === fid ? 'active' : ''}" data-go-floor="${fid}" type="button">${fid}</button>`).join('');

  const activeIdx = Math.max(0, enabled.indexOf(ctx.floor));
  const cabTopPct = enabled.length > 1 ? Math.round((activeIdx / (enabled.length - 1)) * 78) + 4 : 10;

  return `
    <section class="card tower-card">
      <div class="modular-tower">
        <div class="tower-roof-bar has-bg" style="background-image:url('${ASSET_BASE}roof_bg.png');" data-go-floor="RF">
          <span class="tower-roof-badge">🌻 RF 옥상정원 · 식물 ${rfCount} · 새 ${rf.birdVisits || 0}</span>
          <button class="btn btn-soft btn-sm" data-open-guide="1" type="button" onclick="event.stopPropagation();">🗺️ 안내도</button>
        </div>
        <div class="tower-body-grid">
          <div class="tower-floors-stack">${rowsHtml}</div>
          <div class="mt-shaft-col">
            <div class="mt-cab-float" style="top:${cabTopPct}%;"><img src="${ASSET_BASE}elevator_cab.png" alt="" onerror="this.style.display='none';" /></div>
            ${railBtns}
          </div>
        </div>
      </div>
    </section>`;
}

function giftImgHtml(opened) {
  const file = opened ? 'icon_gift_open.png' : 'icon_gift.png';
  return `<span class="gift-ico-wrap"><img src="${ASSET_BASE}${file}" alt="선물상자" onerror="this.style.display='none';this.parentElement.innerHTML='${opened ? '🎊' : '🎁'}';" /></span>`;
}

function renderLobby(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const axes = getHealthAxesStatus(dateStr);
  const d = store.decor;
  const gcalEvents = ctx.gcalEvents || getCachedEvents(dateStr);
  const gcalConnected = store.config.gcalEnabled && hasGcalToken();
  const pinned = store.routines.filter(r => r.pinned && isFloorEnabled(r.floorId));
  const wx = weatherObj(rec.weather);

  const boxes = [
    { tier: 1, title: '출발 상자', sub: '티켓 또는 1축', ok: Boolean((rec.wordOfDay || '').trim()) || Boolean((rec.oneThing || '').trim()) || axes.count >= 1 },
    { tier: 2, title: '균형 상자', sub: '건강 2축 완료', ok: axes.count >= 2 },
    { tier: 3, title: '반짝 상자', sub: '건강 3축 모두', ok: axes.count >= 3 }
  ];

  return `
    ${dateBarHtml(dateStr)}
    ${modularTowerHtml(ctx, dateStr)}
    ${wisdomCardHtml(ctx)}

    <section class="ticket-card">
      <div class="card-head" style="margin-bottom:4px;">
        <div class="card-title"><img class="wx-ico" src="${ASSET_BASE}${wx.file}" alt="" onerror="this.style.display='none';" /> 오늘의 하루 티켓</div>
        <div style="display:flex;gap:4px;">
          ${WEATHERS.map(w => `<button class="chip ${rec.weather === w.id ? 'active' : ''}" data-set-weather="${w.id}" type="button" style="padding:3px 7px;">${w.icon}</button>`).join('')}
        </div>
      </div>
      <div class="ticket-line">
        <span>오늘은</span>
        <input class="ticket-input" id="wordOfDayInput" value="${esc(rec.wordOfDay)}" placeholder="예: 내 속도대로 가는" />
        <span>날</span>
      </div>
      <div class="chip-bar" style="margin-top:8px;">
        ${TICKET_SUGGESTIONS.ko.map(w => `<button class="chip" data-pick-ticket="${esc(w)}" type="button">${esc(w)}</button>`).join('')}
      </div>
      <div class="inline-add" style="margin-top:8px;">
        <input class="input" id="oneThingInput" value="${esc(rec.oneThing)}" placeholder="🎯 오늘 꼭 끝낼 단 한 가지 (원씽)" />
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <div class="card-title">🎁 오늘의 건강 선물상자</div>
        <span class="pill ${axes.count === 3 ? 'pill-accent' : ''}">몸 ${axes.body ? '✓' : '·'} / 마음 ${axes.mind ? '✓' : '·'} / 쉼 ${axes.rest ? '✓' : '·'}</span>
      </div>
      <div class="box-grid">
        ${boxes.map(b => {
          const claimed = Boolean(d.claimedBoxes[`${dateStr}:box${b.tier}`]);
          return `
            <button class="box-btn ${claimed ? 'claimed' : (b.ok ? 'ready' : '')}" data-claim-box="${b.tier}" ${claimed || !b.ok ? 'disabled' : ''} type="button">
              ${giftImgHtml(claimed)}
              <div style="font-size:0.8rem;font-weight:800;">${b.title}</div>
              <div style="font-size:0.7rem;color:var(--text-muted);">${claimed ? '받음 ✓' : b.sub}</div>
            </button>`;
        }).join('')}
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <div class="card-title">📅 오늘 일정 & 할 일</div>
        <div style="display:flex;gap:5px;">
          ${gcalConnected
            ? `<button class="btn btn-soft btn-sm" data-gcal-refresh="1" type="button">↻ 동기화</button>`
            : `<button class="btn btn-primary btn-sm" data-gcal-connect="1" type="button">${store.config.gcalEnabled ? '캘린더 다시 연결' : '구글 캘린더 연결'}</button>`}
          <button class="btn btn-soft btn-sm" data-toggle-cal-blur="1" type="button">${ctx.calBlur ? '보이기' : '가리기'}</button>
        </div>
      </div>

      ${gcalEvents.length ? `
        <div class="list" style="margin-bottom:10px;">
          ${gcalEvents.map(ev => `
            <div class="cal-row ${ev.allDay ? 'allday' : ''}">
              <span class="cal-time">${ev.allDay ? '종일' : `${ev.startTime}~${ev.endTime}`}</span>
              <div class="row-main ${ctx.calBlur ? 'blur-privacy' : ''}" data-reveal-blur="1">
                <div class="row-title">${esc(ev.title)}</div>
                ${ev.location ? `<div class="row-sub">📍 ${esc(ev.location)}</div>` : ''}
              </div>
              ${ev.htmlLink ? `<a class="btn btn-soft btn-sm" href="${esc(ev.htmlLink)}" target="_blank" rel="noopener">열기</a>` : ''}
            </div>`).join('')}
        </div>` : (store.config.gcalEnabled ? `<div class="row-sub" style="margin-bottom:8px;">오늘 등록된 구글 캘린더 일정이 없거나 재연결이 필요해요.</div>` : '')}

      <div class="inline-add" style="margin-bottom:8px;">
        <input class="input" id="newTodoText" placeholder="오늘 할 일 적기" />
        <input class="input" id="newTodoTime" type="time" style="width:110px;flex-shrink:0;" title="시간(선택)" />
        <button class="btn btn-primary btn-sm" id="addTodoBtn" type="button">추가</button>
      </div>
      <div class="list">
        ${rec.todos.length ? rec.todos.map(td => `
          <div class="todo-row ${td.done ? 'done' : ''}">
            <button class="status-box" style="${td.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-toggle-todo="${td.id}" type="button">${td.done ? '✓' : ''}</button>
            <div class="row-main">
              <div class="row-title">${td.time ? `<span class="pill pill-blue" style="margin-right:4px;">${esc(td.time)}</span>` : ''}${esc(td.text)}</div>
              ${td.gcalEventId ? `<div class="row-sub">📅 구글 캘린더 동기화됨</div>` : ''}
            </div>
            ${!td.gcalEventId ? `<button class="btn btn-soft btn-sm" data-push-todo-gcal="${td.id}" type="button" title="구글 캘린더에 등록">📅+</button>` : ''}
            <button class="btn btn-soft btn-sm" data-del-todo="${td.id}" type="button">×</button>
          </div>`).join('') : `<div class="empty">오늘 할 일을 가볍게 적어보세요.</div>`}
      </div>
    </section>

    ${pinned.length ? `
      <section class="card">
        <div class="card-head"><div class="card-title">★ 자주 하는 고정 습관</div></div>
        <div class="list">
          ${pinned.map(r => {
            const st = rec.checks[r.id] || '';
            return `
              <div class="routine-row ${st ? 'status-' + st : ''}">
                <button class="status-box" data-toggle-routine="${r.id}" type="button">${st === 'O' ? '✓' : st === 'T' ? '△' : ''}</button>
                <div class="row-main"><div class="row-title">${esc(r.label)}</div><div class="row-sub">${r.floorId}</div></div>
              </div>`;
          }).join('')}
        </div>
      </section>` : ''}
  `;
}

function renderMindFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const ym = getYM(dateStr);
  const todayMail = (store.mailbox || []).filter(m => m.date === dateStr);
  const books = Object.values(store.books || {});
  const notes = Object.values(store.notesByMonth[ym] || {}).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const recGenres = (store.config.readingGenres || []).map(id => READING_GENRES.find(g => g.id === id)).filter(Boolean);

  return `
    ${dateBarHtml(dateStr)}
    ${wisdomCardHtml(ctx)}

    <section class="card">
      <div class="mailbox-card">
        <img class="mailbox-img" src="${ASSET_BASE}${todayMail.length ? 'mailbox_open.png' : 'mailbox_closed.png'}" alt="감정우체통" onerror="this.style.display='none';" />
        <div class="row-main">
          <div class="card-title">💌 201호 감정우체통</div>
          <div class="row-sub" style="margin:3px 0 8px;">기쁜 일도, 속상한 마음도 우표 하나 붙여 쏙 넣어두세요.</div>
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
        <div class="card-title">🌿 잠깐! 내 마음 돌아보기</div>
        <button class="btn btn-soft btn-sm" data-toggle-selfcheck="1" type="button">${ctx.showSelfCheck ? '접기' : '질문 보기'}</button>
      </div>
      <div class="routine-row ${rec.ownPace ? 'status-O' : ''}">
        <button class="status-box" data-toggle-ownpace="1" type="button">${rec.ownPace ? '✓' : ''}</button>
        <div class="row-main"><div class="row-title">오늘 내 속도에 맞춰 하루를 보냈나요?</div></div>
      </div>
      ${ctx.showSelfCheck ? `<div class="list" style="margin-top:8px;">${SELF_CHECK_5.ko.map(q => `<div class="pill" style="padding:7px 10px;border-radius:10px;">• ${esc(q)}</div>`).join('')}</div>` : ''}
    </section>

    ${routineRowsHtml('2F', '201', dateStr, '📝 마음 일기 습관')}

    ${store.config.devotionOn ? `
      <section class="card soft-green">
        <div class="card-head">
          <div class="card-title">🙏 203호 말씀 · 기도실</div>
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
        <div class="card-title">📚 202호 내 책장 (${books.length})</div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-soft btn-sm" data-open-note-editor="1" type="button">+ 독서·마음 3단 기록</button>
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
  `;
}

function renderHealthFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  return `
    ${dateBarHtml(dateStr)}
    <section class="card">
      <div class="card-head"><div class="card-title">🚶 301호 오늘 걷기 · 움직임</div><span class="pill pill-blue">체크 시 💧 물방울!</span></div>
      <div class="choice-grid-3">
        ${[{ t: 1, l: '가볍게 3천보' }, { t: 2, l: '활기차게 6천보' }, { t: 3, l: '만보 달성!' }].map(w => `
          <button class="choice-card compact ${rec.walkTier === w.t ? 'selected' : ''}" data-set-walk="${w.t}" type="button"><b>${w.l}</b></button>`).join('')}
      </div>
    </section>
    ${routineRowsHtml('3F', '301', dateStr, '🏃 움직임 습관')}
    ${routineRowsHtml('3F', '302', dateStr, '🥗 302호 먹고 마시기')}
    ${routineRowsHtml('3F', '303', dateStr, '😴 303호 꿀잠 · 컨디션')}
  `;
}

function renderHomeFloor(ctx, dateStr) {
  return `
    ${dateBarHtml(dateStr)}
    ${routineRowsHtml('4F', '401', dateStr, '🧺 401호 집 정리 · 비우기')}
    <section class="card">
      <div class="card-head"><div class="card-title">💛 402호 함께한 사람</div></div>
      <div class="row-sub" style="margin-bottom:8px;">오늘 스친 사람에게 작은 고마움이나 따뜻한 안부 한 줄을 남겨보세요.</div>
    </section>
    ${routineRowsHtml('4F', '402', dateStr, '🤝 고마움 · 안부 체크')}
  `;
}

function renderKidsFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const kids = store.config.children?.length ? store.config.children : [{ id: 'k1', name: '첫째' }];
  return `
    ${dateBarHtml(dateStr)}
    ${kids.map(k => `
      <section class="card">
        <div class="card-head">
          <div class="card-title">🧒 ${esc(k.name)}의 방</div>
          <span class="pill pill-accent">건강 · 학업 · 예체능 · 교감</span>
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
  `;
}

function renderStudyFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  return `
    ${dateBarHtml(dateStr)}
    <section class="card">
      <div class="card-head"><div class="card-title">💡 501호 천천히 생각하기 · 3줄 정리</div></div>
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
        ${['편안', '답답', '즐거움'].map(m => `<button class="chip ${rec.studyMood === m ? 'active' : ''}" data-study-mood="${m}" type="button">공부 기분: ${m}</button>`).join('')}
      </div>
    </section>
    ${routineRowsHtml('5F', '', dateStr, '📖 502호 공부 습관')}
  `;
}

function renderWorkFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  return `
    ${dateBarHtml(dateStr)}
    <section class="card">
      <div class="card-head"><div class="card-title">☀️ 601호 오늘 일터 핵심 1가지</div></div>
      <input class="input" id="workOneThing" value="${esc(rec.oneThing)}" placeholder="오늘 가장 먼저 끝낼 핵심 업무 1가지" />
    </section>
    ${routineRowsHtml('6F', '', dateStr, '💼 일터 루틴 체크')}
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
    <section class="card">
      <div class="card-head">
        <div class="card-title">🪐 701호 3초 가계부 입력</div>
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
      <div class="card-head"><div class="card-title">📊 오늘 기록 (${todayList.length}건) & 이번 달 소비 패턴</div></div>
      <div class="list" style="margin-bottom:10px;">
        ${todayList.length ? todayList.map(e => {
          const c = EXPENSE_CATS.find(x => x.id === e.catId) || EXPENSE_CATS[0];
          const m = EXPENSE_MOODS.find(x => x.id === e.mood) || EXPENSE_MOODS[1];
          return `
            <div class="todo-row">
              <div class="row-main"><div class="row-title">${c.icon} ${c.ko} · <b>${(e.amount || 0).toLocaleString()}원</b> <span class="pill">${m.icon}</span></div>${e.memo ? `<div class="row-sub">${esc(e.memo)}</div>` : ''}</div>
              <button class="btn btn-soft btn-sm" data-del-expense="${e.id}" type="button">×</button>
            </div>`;
        }).join('') : `<div class="empty">오늘 기록된 소비가 없어요.</div>`}
      </div>
      ${topCats.length ? topCats.map(([cid, amt]) => {
        const c = EXPENSE_CATS.find(x => x.id === cid) || { icon: '💳', ko: cid };
        const pct = monthSum ? Math.round((amt / monthSum) * 100) : 0;
        return `<div style="margin-bottom:6px;"><div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:700;"><span>${c.icon} ${c.ko}</span><span>${amt.toLocaleString()}원 (${pct}%)</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div></div>`;
      }).join('') : ''}
    </section>
    ${routineRowsHtml('7F', '', dateStr, '💰 알뜰 습관 체크')}
  `;
}

function renderHobbyFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const myHobbies = store.config.hobbies?.length ? store.config.hobbies : HOBBY_LIST.slice(0, 6);
  return `
    ${dateBarHtml(dateStr)}
    <section class="card">
      <div class="card-head"><div class="card-title">🎈 801호 오늘 즐긴 취미 톡 눌러 체크</div></div>
      <div class="tag-pick">
        ${Array.from(new Set([...myHobbies, ...HOBBY_LIST])).map(h => {
          const on = (rec.hobbiesDone || []).includes(h);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-toggle-hobby="${esc(h)}" type="button">${esc(h)} ${on ? '✓' : ''}</button>`;
        }).join('')}
      </div>
    </section>
    ${routineRowsHtml('8F', '', dateStr, '🎨 나만의 즐거움 습관')}
  `;
}

function renderNightFloor(ctx, dateStr) {
  const rec = getDayRec(dateStr);
  const std = BEDTIME_STANDARDS.find(s => s.id === store.config.bedtimeStandard) || BEDTIME_STANDARDS[0];
  return `
    ${dateBarHtml(dateStr)}
    ${routineRowsHtml('B1', 'B101', dateStr, '📵 B101호 앱 시간 줄이기')}
    <section class="card">
      <div class="card-head">
        <div class="card-title">🌙 B102호 취침 전 폰 내려놓기</div>
        <select class="input" id="bedtimeStdSelect" style="width:auto;padding:5px 8px;font-size:0.78rem;">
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
  if (ctx.view === 'decor') return renderDecorView(ctx);
  if (ctx.floor === 'RF') { ctx.decorFloor = 'RF'; return renderDecorView(ctx) + routineRowsHtml('RF', '', ctx.date, '🌻 옥상정원 습관'); }
  if (ctx.floor === '1F') return renderLobby(ctx, ctx.date);
  if (ctx.floor === '2F') return renderMindFloor(ctx, ctx.date);
  if (ctx.floor === '3F') return renderHealthFloor(ctx, ctx.date);
  if (ctx.floor === '4F') return renderHomeFloor(ctx, ctx.date);
  if (ctx.floor === '4K') return renderKidsFloor(ctx, ctx.date);
  if (ctx.floor === '5F') return renderStudyFloor(ctx, ctx.date);
  if (ctx.floor === '6F') return renderWorkFloor(ctx, ctx.date);
  if (ctx.floor === '7F') return renderMoneyFloor(ctx, ctx.date);
  if (ctx.floor === '8F') return renderHobbyFloor(ctx, ctx.date);
  if (ctx.floor === 'B1') return renderNightFloor(ctx, ctx.date);
  return renderLobby(ctx, ctx.date);
}
