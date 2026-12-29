import { FLOOR_ORDER_TOWER, SELF_CHECK_5, TICKET_SUGGESTIONS, WEATHERS, WISDOM_QUOTES, floorLabel, itemObj } from './config.js';
import { renderItemVisual } from './decor.js';
import { store, esc, genId, getDayRec, getHealthAxesStatus, getLocalDateStr, getYM, parseDateStr, shiftDate, countOpenedDays, claimBox, rewardHabitAction, saveDay, saveConfig, isFloorEnabled } from './store.js';

function getTodayWisdom() {
  const pool = [...WISDOM_QUOTES.common, ...(store.config.mindMode === 'faith' ? WISDOM_QUOTES.faith : [])];
  const dayNum = Number(getLocalDateStr().replace(/-/g, '')) || 1;
  return pool[dayNum % pool.length];
}

function renderDateStrip(ctx) {
  const { state, T } = ctx;
  const rec = getDayRec(state.selectedDate);
  const dow = parseDateStr(state.selectedDate).getDay();
  const lit = countOpenedDays(getYM(state.selectedDate));
  return `
    <div class="card ${rec.restDay ? 'soft-green' : ''}">
      <div class="date-bar">
        <div class="date-nav">
          <button class="icon-btn" id="prevDayBtn" type="button">‹</button>
          <input class="date-picker" id="datePicker" type="date" value="${state.selectedDate}" />
          <strong>(${T('days')[dow]})</strong>
          <button class="icon-btn" id="nextDayBtn" type="button">›</button>
        </div>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-soft btn-sm" id="todayBtn" type="button">${T('today')}</button>
          <button class="btn btn-sm ${rec.restDay ? 'btn-primary' : ''}" id="restDayBtn" type="button">${rec.restDay ? T('restDayOn') : T('restDayOff')}</button>
        </div>
      </div>
      <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span class="pill pill-amber">🪟 ${T('litDays')(lit)}</span>
        <span class="stamp-badge">${rec.restDay ? '쉬어가도 괜찮아 🌿' : '오늘 열림 ✓'}</span>
      </div>
    </div>
  `;
}

function bindDateStrip(ctx) {
  const { state, render } = ctx;
  document.getElementById('prevDayBtn').onclick = () => { state.selectedDate = shiftDate(state.selectedDate, -1); render(); };
  document.getElementById('nextDayBtn').onclick = () => { state.selectedDate = shiftDate(state.selectedDate, 1); render(); };
  document.getElementById('todayBtn').onclick = () => { state.selectedDate = getLocalDateStr(); render(); };
  document.getElementById('datePicker').onchange = (e) => { if (e.target.value) { state.selectedDate = e.target.value; render(); } };
  document.getElementById('restDayBtn').onclick = () => { const rec = getDayRec(state.selectedDate); rec.restDay = !rec.restDay; saveDay(state.selectedDate); render(); };
}

export function renderLobby(main, ctx) {
  const { state, T, lang } = ctx;
  const ds = state.selectedDate;
  const rec = getDayRec(ds);
  const status = getHealthAxesStatus(ds);
  const sug = TICKET_SUGGESTIONS[lang] || TICKET_SUGGESTIONS.ko;
  const activeFloors = FLOOR_ORDER_TOWER.filter(fid => isFloorEnabled(fid));
  const wq = getTodayWisdom();
  const pinned = (store.routines || []).filter(r => r.pinned);
  const children = store.config.children || [];

  const boxes = [
    { tier: 1, title: T('box1'), ready: Boolean((rec.wordOfDay || '').trim() || (rec.oneThing || '').trim() || status.count >= 1) },
    { tier: 2, title: T('box2'), ready: status.count >= 2 },
    { tier: 3, title: T('box3'), ready: status.count >= 3 }
  ];

  main.innerHTML = `
    ${renderDateStrip(ctx)}

    ${store.config.showWisdom ? `
      <div class="wisdom-card">
        <div>
          <div class="wisdom-text">“${esc(wq.ko)}”</div>
          <div class="wisdom-src">— ${esc(wq.src)}</div>
        </div>
      </div>
    ` : ''}

    <div class="ticket-card">
      <div class="chip-bar">
        ${WEATHERS.map(w => `<button class="chip ${rec.weather === w.id ? 'active' : ''}" data-wx="${w.id}" type="button">${w.icon} ${lang === 'ko' ? w.ko : w.en}</button>`).join('')}
        <button class="chip" id="diceTicketBtn" type="button">🎲</button>
      </div>
      <div class="ticket-line">
        <span>${T('ticketPrefix')}</span>
        <input class="ticket-input" id="ticketWordIn" value="${esc(rec.wordOfDay || '')}" placeholder="${esc(T('ticketPh'))}" />
        <span>${T('ticketSuffix')}</span>
      </div>
      <div class="chip-bar" style="margin-top:7px;">
        ${sug.map(s => `<button class="chip" data-sug="${esc(s)}" type="button">${esc(s)}</button>`).join('')}
      </div>
      <div style="margin-top:9px;">
        <input class="input" id="oneThingIn" value="${esc(rec.oneThing || '')}" placeholder="⭐ ${esc(T('oneThingLbl'))}: ${esc(T('oneThingPh'))}" />
      </div>
    </div>

    <!-- 빈 방에서 소품을 얹어가는 6층 단면 타워 + 황금 엘리베이터 레일 -->
    <div class="card">
      <div class="tower-board">
        <div class="tower-labels">
          ${activeFloors.map(fid => {
            const info = floorLabel(fid, lang);
            return `<button class="tower-lbl-btn ${state.floor === fid ? 'active' : ''}" data-go="${fid}" type="button"><strong>${fid}</strong><span>${esc(info.name)}</span></button>`;
          }).join('')}
        </div>
        <div class="tower-building">
          <div class="tower-roof"></div>
          ${activeFloors.map(fid => {
            const rm = store.decor.rooms[fid] || { slots: {} };
            const placed = Object.values(rm.slots || {}).filter(Boolean).slice(0, 3);
            const isLit = fid === '1F' ? Boolean((rec.wordOfDay || '').trim() || status.count >= 1) : (store.decor.counts[fid] || 0) > 0;
            return `
              <div class="tower-room-row ${fid === 'B1' ? 'b1-room' : ''} ${isLit ? 'lit' : ''} ${state.floor === fid ? 'active-floor' : ''}" data-room-tap="${fid}">
                ${placed.map(p => `<div class="mini-floor-prop">${renderItemVisual(p.itemId, 28)}</div>`).join('')}
                <div class="mini-plus-slot" data-plus-floor="${fid}">+</div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="elev-rail">
          <div class="elev-rail-track"></div>
          ${activeFloors.map(fid => `<button class="elev-rail-btn ${state.floor === fid ? 'active' : ''}" data-go="${fid}" type="button">${fid}</button>`).join('')}
        </div>
      </div>
    </div>

    <!-- 3단 선물상자 (터치 시 팝업 오픈) -->
    <div class="card">
      <div class="card-head">
        <span class="card-title">🎁 ${T('health3Title')}</span>
        <span class="pill pill-accent">${status.count}/3</span>
      </div>
      <div class="box-grid">
        ${boxes.map(b => {
          const claimed = Boolean(store.decor.claimedBoxes[`${ds}:box${b.tier}`]);
          return `
            <button class="box-btn ${claimed ? 'claimed' : b.ready ? 'ready' : ''}" data-box-claim="${b.tier}" type="button" ${(!b.ready || claimed) ? 'disabled' : ''}>
              <span style="font-size:1.5rem;">${claimed ? '📭' : '🎁'}</span>
              <strong style="font-size:0.84rem;">${b.title}</strong>
              <span style="font-size:0.74rem;">${claimed ? T('boxClaimed') : b.ready ? T('boxReady') : T('boxLocked')}</span>
            </button>
          `;
        }).join('')}
      </div>
      ${status.count === 3 ? `<div style="margin-top:8px;font-size:0.86rem;color:var(--primary);font-weight:700;">${T('healthDoneMsg')}</div>` : ''}
    </div>

    <!-- ★ 고정 루틴 -->
    <div class="card">
      <div class="card-head">
        <span class="card-title">${T('pinRoutineTitle')}</span>
        <span class="row-sub">${T('pinHint')}</span>
      </div>
      <div class="list">
        ${pinned.map(r => {
          const st = rec.checks[r.id] || '';
          const isKid = store.config.hasChildren && children.length > 0 && r.kidScope === 'shared';
          return `
            <div class="routine-row ${st ? 'status-' + st : ''}">
              <div class="status-box" data-rt="${r.id}">${st === 'O' ? 'O' : st === 'T' ? '△' : ''}</div>
              <div class="row-main"><div class="row-title">${esc(r.label)}</div><div class="row-sub">${r.floorId}</div></div>
              ${isKid ? `<div class="kid-checks">${children.map(ch => `<button class="kid-mini-btn ${rec.kidChecks[`${r.id}:${ch.id}`] || ''}" data-kck="${r.id}:${ch.id}" type="button">${esc(ch.name)} ${rec.kidChecks[`${r.id}:${ch.id}`] || '·'}</button>`).join('')}<button class="kid-mini-btn" data-kall="${r.id}" type="button">${T('all')}</button></div>` : ''}
            </div>
          `;
        }).join('') || `<div class="empty">설정 → 목록 편집에서 ★ 고정해 보세요.</div>`}
      </div>
    </div>

    <!-- 오늘 할 일 -->
    <div class="card">
      <div class="card-head"><span class="card-title">✅ ${T('todoTitle')}</span></div>
      <div class="inline-add" style="margin-bottom:8px;">
        <input class="input" id="todoIn" placeholder="${esc(T('todoPh'))}" />
        <button class="btn btn-primary" id="todoAddBtn" type="button">${T('add')}</button>
      </div>
      <div class="list">
        ${rec.todos.map(td => `
          <div class="todo-row ${td.done ? 'done' : ''}">
            <input type="checkbox" data-td-ck="${td.id}" ${td.done ? 'checked' : ''} style="width:19px;height:19px;" />
            <div class="row-main row-title">${esc(td.text)}</div>
            <button class="btn btn-sm btn-danger" data-td-del="${td.id}" type="button">${T('del')}</button>
          </div>
        `).join('') || `<div class="empty">${T('todoEmpty')}</div>`}
      </div>
    </div>
  `;

  bindDateStrip(ctx);
  main.querySelectorAll('[data-wx]').forEach(el => el.onclick = () => { rec.weather = el.dataset.wx; saveDay(ds); ctx.render(); });
  document.getElementById('diceTicketBtn').onclick = () => { rec.wordOfDay = sug[Math.floor(Math.random() * sug.length)]; saveDay(ds); ctx.render(); };
  main.querySelectorAll('[data-sug]').forEach(el => el.onclick = () => { rec.wordOfDay = el.dataset.sug; saveDay(ds); ctx.render(); });
  document.getElementById('ticketWordIn').onchange = (e) => { rec.wordOfDay = e.target.value.trim(); saveDay(ds); };
  document.getElementById('oneThingIn').onchange = (e) => { rec.oneThing = e.target.value.trim(); saveDay(ds); };

  main.querySelectorAll('[data-go]').forEach(el => el.onclick = () => ctx.rideElevatorTo(el.dataset.go));
  main.querySelectorAll('[data-plus-floor]').forEach(el => el.onclick = (ev) => {
    ev.stopPropagation();
    state.decorFloor = el.dataset.plusFloor; state.floor = 'decor'; ctx.render();
  });
  main.querySelectorAll('[data-room-tap]').forEach(el => el.onclick = () => ctx.rideElevatorTo(el.dataset.roomTap));

  main.querySelectorAll('[data-box-claim]').forEach(el => el.onclick = () => {
    const res = claimBox(ds, Number(el.dataset.boxClaim));
    if (res) { ctx.openRewardModal(res); ctx.render(); }
  });

  main.querySelectorAll('[data-rt]').forEach(el => el.onclick = () => {
    const id = el.dataset.rt; const cur = rec.checks[id] || '';
    rec.checks[id] = cur === '' ? 'O' : cur === 'O' ? 'T' : '';
    const rt = store.routines.find(x => x.id === id);
    if (rec.checks[id] === 'O' && rt) rewardHabitAction({ floorId: rt.floorId, kind: 'routine', dateStr: ds });
    saveDay(ds); ctx.render();
  });
  main.querySelectorAll('[data-kck]').forEach(el => el.onclick = () => {
    const k = el.dataset.kck; const cur = rec.kidChecks[k] || '';
    rec.kidChecks[k] = cur === '' ? 'O' : cur === 'O' ? 'T' : ''; saveDay(ds); ctx.render();
  });
  main.querySelectorAll('[data-kall]').forEach(el => el.onclick = () => {
    const rid = el.dataset.kall; children.forEach(c => rec.kidChecks[`${rid}:${c.id}`] = 'O'); rec.checks[rid] = 'O';
    rewardHabitAction({ floorId: '4F', kind: 'kids', dateStr: ds }); saveDay(ds); ctx.render();
  });

  document.getElementById('todoAddBtn').onclick = () => {
    const inp = document.getElementById('todoIn'); if (!inp.value.trim()) return;
    rec.todos.unshift({ id: genId('td'), text: inp.value.trim(), done: false }); saveDay(ds); ctx.render();
  };
  main.querySelectorAll('[data-td-ck]').forEach(el => el.onchange = () => { const td = rec.todos.find(x => x.id === el.dataset.tdCk); if (td) { td.done = el.checked; saveDay(ds); ctx.render(); } });
  main.querySelectorAll('[data-td-del]').forEach(el => el.onclick = () => { rec.todos = rec.todos.filter(x => x.id !== el.dataset.tdDel); saveDay(ds); ctx.render(); });
}

function renderRoutineListCard(floorId, roomId, title, ctx) {
  const { state, T } = ctx;
  const ds = state.selectedDate; const rec = getDayRec(ds);
  const items = (store.routines || []).filter(r => r.floorId === floorId && (!roomId || r.roomId === roomId));
  return `
    <div class="card">
      <div class="card-head">
        <span class="card-title">${esc(title)}</span>
        <button class="btn btn-sm" data-add-rt="${floorId}:${roomId || ''}" type="button">${T('addItemBtn')}</button>
      </div>
      <div class="list">
        ${items.map(r => {
          const st = rec.checks[r.id] || '';
          return `
            <div class="routine-row ${st ? 'status-' + st : ''}">
              <div class="status-box" data-rt="${r.id}">${st === 'O' ? 'O' : st === 'T' ? '△' : ''}</div>
              <div class="row-main row-title">${esc(r.label)}</div>
              <button class="btn btn-sm btn-soft" data-pin="${r.id}" type="button">${r.pinned ? '★' : '☆'}</button>
              <button class="btn btn-sm" data-edit-rt="${r.id}" type="button">${T('edit')}</button>
            </div>
          `;
        }).join('') || `<div class="empty">항목을 추가해 보세요.</div>`}
      </div>
    </div>
  `;
}

function bindRoutineListActions(main, ctx) {
  const { state } = ctx; const ds = state.selectedDate; const rec = getDayRec(ds);
  main.querySelectorAll('[data-rt]').forEach(el => el.onclick = () => {
    const id = el.dataset.rt; const cur = rec.checks[id] || '';
    rec.checks[id] = cur === '' ? 'O' : cur === 'O' ? 'T' : '';
    const rt = store.routines.find(x => x.id === id);
    if (rec.checks[id] === 'O' && rt) rewardHabitAction({ floorId: rt.floorId, kind: 'routine', dateStr: ds });
    saveDay(ds); ctx.render();
  });
  main.querySelectorAll('[data-pin]').forEach(el => el.onclick = () => { const r = store.routines.find(x => x.id === el.dataset.pin); if (r) { r.pinned = !r.pinned; saveConfig(); ctx.render(); } });
  main.querySelectorAll('[data-add-rt]').forEach(el => el.onclick = () => { const [fid, rid] = el.dataset.addRt.split(':'); ctx.openRoutineAddModal(fid, rid); });
  main.querySelectorAll('[data-edit-rt]').forEach(el => el.onclick = () => ctx.openRoutineEditModal(el.dataset.editRt));
}

export function renderMind(main, ctx) {
  const { state, T, lang } = ctx;
  const ds = state.selectedDate; const ym = getYM(ds); const rec = getDayRec(ds);
  const notes = Object.values(store.notesByMonth[ym] || {}).filter(n => !state.mindSearch || `${n.title} ${n.body} ${n.verseOrQuote}`.toLowerCase().includes(state.mindSearch.toLowerCase()));
  const books = Object.values(store.books || {});
  const qs = SELF_CHECK_5[lang] || SELF_CHECK_5.ko;

  main.innerHTML = `
    ${renderDateStrip(ctx)}
    <div class="card">
      <div class="card-head">
        <span class="card-title">🪞 ${T('selfCheckBtn')}</span>
        <button class="btn btn-sm" id="toggleSelfCk" type="button">${state.showSelfCheck ? '접기' : '펼치기'}</button>
      </div>
      ${state.showSelfCheck ? `<div class="list">${qs.map(q => `<div class="pill pill-accent" style="padding:8px 11px;">• ${esc(q)}</div>`).join('')}</div>` : ''}
      <label class="todo-row" style="margin-top:8px;cursor:pointer;">
        <span class="row-main row-title">🌿 오늘 나답게 보냈나요? (비교 내려놓기)</span>
        <input type="checkbox" id="noCmpCk" ${rec.noCompare ? 'checked' : ''} style="width:19px;height:19px;" />
      </label>
    </div>

    ${renderRoutineListCard('2F', '201', '201호 마음 노트', ctx)}

    <div class="card">
      <div class="card-head">
        <span class="card-title">📚 202호 ${T('readingShelf')} (${books.length})</span>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-sm" id="focusReadBtn" type="button">⏱️ ${T('focusTimerBtn')}</button>
          <button class="btn btn-sm btn-primary" id="addBookBtn" type="button">${T('addBook')}</button>
        </div>
      </div>
      <div class="shelf">
        ${books.map(b => `<div class="book-mini"><div class="row-title">${esc(b.title)}</div><div class="row-sub">${esc(b.author || '-')} · ${esc(b.status)}</div><button class="btn btn-sm" data-bknote="${b.id}" type="button">${T('writeFromBook')}</button></div>`).join('') || `<div class="empty">책을 추가해 보세요.</div>`}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <button class="btn btn-sm ${state.privacyBlur ? 'btn-primary' : 'btn-soft'}" id="blurBtn" type="button">${state.privacyBlur ? T('blurOn') : T('blurOff')}</button>
        <button class="btn btn-primary btn-sm" id="newNoteBtn" type="button">${T('mindWriteBtn')}</button>
      </div>
      <div class="list">
        ${notes.map(n => `
          <div class="note-card">
            <div class="card-head" style="margin:0;"><span class="pill">${esc(n.date)}</span><button class="btn btn-sm" data-ntedit="${n.id}" type="button">${T('edit')}</button></div>
            <div class="${state.privacyBlur ? 'blur-privacy' : ''}" onclick="this.classList.toggle('revealed')">
              ${n.title ? `<div class="row-title">${esc(n.title)}</div>` : ''}
              ${n.verseOrQuote ? `<div class="note-quote">${esc(n.verseOrQuote)}</div>` : ''}
              ${n.body ? `<div style="white-space:pre-wrap;">${esc(n.body)}</div>` : ''}
            </div>
          </div>
        `).join('') || `<div class="empty">기록이 없습니다.</div>`}
      </div>
    </div>
    ${renderRoutineListCard('2F', '203', '203호 쉼 · 취미 · 여행', ctx)}
  `;
  bindDateStrip(ctx); bindRoutineListActions(main, ctx);
  document.getElementById('toggleSelfCk').onclick = () => { state.showSelfCheck = !state.showSelfCheck; ctx.render(); };
  document.getElementById('noCmpCk').onchange = (e) => { rec.noCompare = e.target.checked; if (rec.noCompare) rewardHabitAction({ floorId: '2F', kind: 'no_cmp', dateStr: ds }); saveDay(ds); ctx.render(); };
  document.getElementById('focusReadBtn').onclick = () => { ctx.toast('15분 집중 독서 시작!'); setTimeout(() => { rewardHabitAction({ floorId: '2F', kind: 'reading_quote', dateStr: ds }); saveConfig({ immediate: true }); ctx.render(); }, 15000); };
  document.getElementById('addBookBtn').onclick = () => ctx.openBookModal(null);
  main.querySelectorAll('[data-bknote]').forEach(el => el.onclick = () => ctx.openNoteModal(null, { date: ds, bookId: el.dataset.bknote }));
  document.getElementById('blurBtn').onclick = () => { state.privacyBlur = !state.privacyBlur; ctx.render(); };
  document.getElementById('newNoteBtn').onclick = () => ctx.openNoteModal(null, { date: ds });
  main.querySelectorAll('[data-ntedit]').forEach(el => el.onclick = () => { const n = store.notesByMonth[ym]?.[el.dataset.ntedit]; if (n) ctx.openNoteModal(n); });
}

export function renderHealth(main, ctx) {
  const { state, T } = ctx; const ds = state.selectedDate; const rec = getDayRec(ds);
  main.innerHTML = `
    ${renderDateStrip(ctx)}
    <div class="card">
      <div class="card-head"><span class="card-title">👟 301호 ${T('walkTitle')}</span></div>
      <div class="choice-grid-3">
        ${[3000, 6000, 10000].map(n => `<button class="choice-card compact ${(rec.walkTier || 0) >= n ? 'selected' : ''}" data-walk="${n}" type="button"><strong>${n.toLocaleString()}보</strong></button>`).join('')}
      </div>
    </div>
    ${renderRoutineListCard('3F', '301', '301호 걷기 · 움직임', ctx)}
    ${renderRoutineListCard('3F', '302', '302호 식단 · 건강식품 (예: 아침 음양탕·유산균)', ctx)}
    ${renderRoutineListCard('3F', '303', '303호 수면 · 컨디션', ctx)}
  `;
  bindDateStrip(ctx); bindRoutineListActions(main, ctx);
  main.querySelectorAll('[data-walk]').forEach(el => el.onclick = () => { rec.walkTier = Number(el.dataset.walk); rewardHabitAction({ floorId: '3F', kind: 'walk', dateStr: ds }); saveDay(ds); ctx.render(); });
}

export function renderHomePeople(main, ctx) {
  const { state } = ctx; const ds = state.selectedDate; const rec = getDayRec(ds);
  const children = store.config.children || [];
  main.innerHTML = `
    ${renderDateStrip(ctx)}
    ${renderRoutineListCard('4F', '401', '401호 집안일 · 비우기 · 정리', ctx)}
    ${renderRoutineListCard('4F', '402', '402호 소중한 사람', ctx)}
    ${children.map((ch, idx) => `
      <div class="card">
        <div class="card-head"><span class="card-title">🐣 40${idx + 3}호 ${esc(ch.name)}</span></div>
        <div class="row-sub" style="margin-bottom:6px;">기초정서 → 주의력·자기조절 → 생각·말하기</div>
        <input class="input" data-kq="${ch.id}" value="${esc(rec.kidQuestions?.[ch.id] || '')}" placeholder="오늘 아이가 한 멋진 질문 / 한마디" style="margin-bottom:8px;" />
        ${renderRoutineListCard('4F', `kid_${ch.id}`, `${esc(ch.name)} 전용 루틴`, ctx)}
      </div>
    `).join('')}
  `;
  bindDateStrip(ctx); bindRoutineListActions(main, ctx);
  main.querySelectorAll('[data-kq]').forEach(el => el.onchange = () => { rec.kidQuestions[el.dataset.kq] = el.value.trim(); saveDay(ds); });
}

export function renderStudyWorkMoney(main, ctx) {
  const { state } = ctx; const ds = state.selectedDate; const rec = getDayRec(ds);
  main.innerHTML = `
    ${renderDateStrip(ctx)}
    <div class="card">
      <div class="card-head"><span class="card-title">💡 501호 오늘의 생각 질문 (몰입)</span></div>
      <input class="input" id="sqIn" value="${esc(rec.studyQuestion || '')}" placeholder="바로 검색하지 않고 천천히 품을 질문 1개" style="margin-bottom:8px;" />
      <div class="chip-bar">
        ${['편안', '답답', '즐거움'].map(m => `<button class="chip ${rec.studyMood === m ? 'active' : ''}" data-sm="${m}" type="button">공부 정서: ${m}</button>`).join('')}
      </div>
    </div>
    ${renderRoutineListCard('5F', '501', '501호 진짜 공부 · 몰입', ctx)}
    ${renderRoutineListCard('5F', '502', '502호 일 · 업무', ctx)}
    ${renderRoutineListCard('5F', '503', '503호 소비 · 가계부', ctx)}
  `;
  bindDateStrip(ctx); bindRoutineListActions(main, ctx);
  document.getElementById('sqIn').onchange = (e) => { rec.studyQuestion = e.target.value.trim(); if (rec.studyQuestion) rewardHabitAction({ floorId: '5F', kind: 'deep_question', dateStr: ds }); saveDay(ds); };
  main.querySelectorAll('[data-sm]').forEach(el => el.onclick = () => { rec.studyMood = el.dataset.sm; saveDay(ds); ctx.render(); });
}

export function renderDigital(main, ctx) {
  const { state, T } = ctx; const ds = state.selectedDate; const rec = getDayRec(ds); const log = rec.digitalLog;
  main.innerHTML = `
    ${renderDateStrip(ctx)}
    <div class="wisdom-card"><div class="wisdom-text">“지금의 권태는 자극이 없어서가 아니라, 지나치게 자극이 많아 그 무엇에도 충분히 머물지 못해서 온다.”</div></div>
    ${renderRoutineListCard('B1', 'B101', 'B101호 앱 시간 줄이기', ctx)}
    <div class="card">
      <div class="card-head"><span class="card-title">🌙 B102호 ${T('bedtimeTitle')}</span></div>
      <div class="choice-grid-3" style="margin-bottom:10px;">
        ${[['O', T('cutOk')], ['T', T('cutLate')], ['X', T('cutMiss')]].map(([v, lbl]) => `<button class="choice-card compact ${log.bedtimeOk === v ? 'selected' : ''}" data-bed="${v}" type="button"><strong>${lbl}</strong></button>`).join('')}
      </div>
      <div class="tag-pick">
        ${(store.digitalRules.altActions || []).map(act => {
          const on = (log.altDone || []).includes(act);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-alt="${esc(act)}" type="button">${on ? '✓ ' : ''}${esc(act)}</button>`;
        }).join('')}
      </div>
    </div>
  `;
  bindDateStrip(ctx); bindRoutineListActions(main, ctx);
  main.querySelectorAll('[data-bed]').forEach(el => el.onclick = () => { log.bedtimeOk = el.dataset.bed; if (log.bedtimeOk === 'O') rewardHabitAction({ floorId: 'B1', kind: 'bedtime_ok', dateStr: ds }); saveDay(ds); ctx.render(); });
  main.querySelectorAll('[data-alt]').forEach(el => el.onclick = () => {
    const a = el.dataset.alt; log.altDone = log.altDone || [];
    if (log.altDone.includes(a)) log.altDone = log.altDone.filter(x => x !== a);
    else { log.altDone.push(a); rewardHabitAction({ floorId: 'B1', kind: 'detox', dateStr: ds }); }
    saveDay(ds); ctx.render();
  });
}
