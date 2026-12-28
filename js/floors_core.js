import { FLOOR_ORDER_TOWER, MOODS, ROOM_THEMES, TICKET_SUGGESTIONS, WEATHERS, chipLabel, floorLabel, moodObj, weatherObj } from './config.js';
import { renderRoomStage } from './decor.js';
import {
  store, esc, genId, getLocalDateStr, getYM, parseDateStr, shiftDate,
  getDayRec, countOpenedDays, getHealthAxesStatus, claimBox, rewardHabitAction,
  calcDDay, buildGoogleCalendarUrl, downloadICS, saveConfig, saveDay, isChipEnabled, isFloorEnabled, ensureMonthLoaded
} from './store.js';

function renderDateStrip(ctx) {
  const { state, T, lang } = ctx;
  const dow = parseDateStr(state.selectedDate).getDay();
  const rec = getDayRec(state.selectedDate);
  const lit = countOpenedDays(getYM(state.selectedDate));
  return `
    <div class="card ${rec.restDay ? 'soft-green' : ''}">
      <div class="date-bar">
        <div class="date-nav">
          <button class="icon-btn" id="prevDayBtn" type="button">‹</button>
          <input class="date-picker" id="datePicker" type="date" value="${state.selectedDate}" />
          <strong style="font-size:0.84rem;">(${T('days')[dow]})</strong>
          <button class="icon-btn" id="nextDayBtn" type="button">›</button>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-soft btn-sm" id="todayBtn" type="button">${T('today')}</button>
          <button class="btn btn-sm ${rec.restDay ? 'btn-primary' : ''}" id="restDayBtn" type="button">${rec.restDay ? T('restDayOn') : T('restDayOff')}</button>
        </div>
      </div>
      <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span class="pill pill-amber">🪟 ${T('litDays')(lit)}</span>
        <span class="stamp-badge">${rec.restDay ? T('stampRest') : T('stampOpened')}</span>
      </div>
    </div>
  `;
}

function bindDateStrip(ctx) {
  const { state, render } = ctx;
  document.getElementById('prevDayBtn').onclick = () => { state.selectedDate = shiftDate(state.selectedDate, -1); ensureMonthLoaded(getYM(state.selectedDate)); render(); };
  document.getElementById('nextDayBtn').onclick = () => { state.selectedDate = shiftDate(state.selectedDate, 1); ensureMonthLoaded(getYM(state.selectedDate)); render(); };
  document.getElementById('todayBtn').onclick = () => { state.selectedDate = getLocalDateStr(); ensureMonthLoaded(getYM(state.selectedDate)); render(); };
  document.getElementById('datePicker').onchange = (e) => { if (e.target.value) { state.selectedDate = e.target.value; ensureMonthLoaded(getYM(state.selectedDate)); render(); } };
  document.getElementById('restDayBtn').onclick = () => {
    const rec = getDayRec(state.selectedDate);
    rec.restDay = !rec.restDay;
    if (rec.restDay) rewardHabitAction({ floorId: '1F', kind: 'rest', dateStr: state.selectedDate });
    saveDay(state.selectedDate); render();
  };
}

export function renderLobby(main, ctx) {
  const { state, T, lang } = ctx;
  const ds = state.selectedDate;
  const rec = getDayRec(ds);
  const wx = weatherObj(rec.weather);
  const status = getHealthAxesStatus(ds);
  const sug = TICKET_SUGGESTIONS[lang] || TICKET_SUGGESTIONS.ko;
  const activeFloors = FLOOR_ORDER_TOWER.filter(fid => isFloorEnabled(fid));
  const ym = getYM(ds);
  const notesToday = Object.values(store.notesByMonth[ym] || {}).filter(n => n.date === ds);
  const children = store.config.children || [];
  const pinned = (store.routines || []).filter(r => r.pinned);

  const boxSpec = [
    { tier: 1, title: T('box1'), ready: Boolean((rec.wordOfDay || '').trim() || status.count >= 1) },
    { tier: 2, title: T('box2'), ready: status.count >= 2 },
    { tier: 3, title: T('box3'), ready: status.count >= 3 }
  ];

  main.innerHTML = `
    ${renderDateStrip(ctx)}

    <div class="ticket-card" style="margin-bottom:12px;">
      <div class="ticket-top">
        <div class="chip-bar">
          ${WEATHERS.map(w => `<button class="chip ${rec.weather === w.id ? 'active' : ''}" data-wx="${w.id}" type="button">${w.icon} ${lang === 'ko' ? w.ko : w.en}</button>`).join('')}
        </div>
        <button class="btn btn-sm" id="diceTicketBtn" type="button">🎲</button>
      </div>
      <div class="ticket-line">
        <span>${T('ticketPrefix')}</span>
        <input class="ticket-input" id="ticketWordIn" value="${esc(rec.wordOfDay || '')}" placeholder="${esc(T('ticketPh'))}" />
        <span>${T('ticketSuffix')}</span>
      </div>
      <div class="chip-bar" style="margin-top:8px;">
        ${sug.map(s => `<button class="chip" data-sug="${esc(s)}" type="button">${esc(s)}</button>`).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">🏢 ${lang === 'ko' ? '층층 타워 & 엘리베이터 레일' : 'Tower & Elevator'}</span>
        <span class="pill pill-accent">${wx.icon} ${state.floor}</span>
      </div>
      <div class="tower-shell">
        <div class="tower-stack">
          ${activeFloors.map(fid => {
            const info = floorLabel(fid, lang);
            const rm = store.decor.rooms[fid] || {};
            const th = ROOM_THEMES[rm.theme] || ROOM_THEMES.study;
            const placedIcons = Object.values(rm.slots || {}).filter(Boolean).slice(0, 3);
            const isLit = fid === '1F' ? Boolean((rec.wordOfDay || '').trim() || status.count >= 1) : (store.decor.counts[fid] || 0) > 0;
            return `
              <button class="tower-floor ${isLit ? 'lit' : ''} ${state.floor === fid ? 'current' : ''}" data-tower-go="${fid}" type="button">
                <div class="tower-floor-left">
                  <span class="tower-lamp"></span>
                  <span class="floor-num" style="background:${FLOOR_ORDER_TOWER.includes(fid) ? '#3F5A45' : '#666'};">${fid}</span>
                  <div>
                    <div class="row-title">${esc(info.name)}</div>
                    <div class="row-sub">${th.icon} ${lang === 'ko' ? th.ko : th.en}</div>
                  </div>
                </div>
                <div class="tower-decor-strip">${placedIcons.map(p => p.itemId ? '✦' : '').join('') || '·'}</div>
              </button>
            `;
          }).join('')}
        </div>
        <div class="elev-rail">
          <div class="elev-rail-track"></div>
          ${activeFloors.map(fid => `<button class="elev-rail-btn ${state.floor === fid ? 'active' : ''}" data-rail-go="${fid}" type="button">${fid}</button>`).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">🎁 ${T('health3Title')}</span>
        <span class="pill pill-accent">${status.count}/3</span>
      </div>
      <div class="box-grid">
        ${boxSpec.map(b => {
          const claimed = Boolean(store.decor.claimedBoxes[`${ds}:box${b.tier}`]);
          return `
            <button class="box-btn ${claimed ? 'claimed' : b.ready ? 'ready' : ''}" data-box-claim="${b.tier}" type="button" ${(!b.ready || claimed) ? 'disabled' : ''}>
              <span style="font-size:1.3rem;">${claimed ? '📭' : '🎁'}</span>
              <strong style="font-size:0.78rem;">${b.title}</strong>
              <span style="font-size:0.68rem;">${claimed ? T('boxClaimed') : b.ready ? T('boxReady') : T('boxLocked')}</span>
            </button>
          `;
        }).join('')}
      </div>
      ${status.count === 3 ? `<div style="margin-top:8px;font-size:0.78rem;color:var(--primary);font-weight:700;">${T('healthDoneMsg')}</div>` : ''}
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">${T('mindShortcutTitle')} (${notesToday.length})</span>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-sm" id="goMindBtn" type="button">${T('mindGoBtn')}</button>
          <button class="btn btn-primary btn-sm" id="quickMindBtn" type="button">${T('mindWriteBtn')}</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">${T('pinRoutineTitle')}</span>
        <span class="row-sub">${T('pinHint')}</span>
      </div>
      <div class="list">
        ${pinned.map(r => {
          const st = rec.checks[r.id] || '';
          const isKidShared = store.config.hasChildren && children.length > 0 && r.kidScope === 'shared';
          return `
            <div class="routine-row ${st ? 'status-' + st : ''}">
              <div class="status-box" data-rt-cycle="${esc(r.id)}">${st === 'O' ? 'O' : st === 'T' ? '△' : ''}</div>
              <div class="row-main">
                <div class="row-title">${esc(r.label)}</div>
                <div class="row-sub">${r.floorId} · ${esc(chipLabel(r.chipId, store.config.mindMode, lang))}</div>
              </div>
              ${isKidShared ? `
                <div class="kid-checks">
                  ${children.map(ch => {
                    const ks = rec.kidChecks[`${r.id}:${ch.id}`] || '';
                    return `<button class="kid-mini-btn ${ks}" data-kid-ck="${esc(r.id)}:${esc(ch.id)}" type="button">${esc(ch.name)} ${ks || '·'}</button>`;
                  }).join('')}
                  <button class="kid-mini-btn" data-kid-all="${esc(r.id)}" type="button">${T('kidAll')}</button>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">✅ ${T('todoTitle')}</span>
      </div>
      <div class="inline-add" style="margin-bottom:8px;">
        <input class="input" id="todoIn" placeholder="${esc(T('todoPh'))}" />
        <button class="btn btn-primary" id="todoAddBtn" type="button">${T('add')}</button>
      </div>
      <div class="list">
        ${(rec.todos || []).map(td => `
          <div class="todo-row ${td.done ? 'done' : ''}">
            <input type="checkbox" data-td-ck="${td.id}" ${td.done ? 'checked' : ''} style="width:18px;height:18px;" />
            <div class="row-main row-title">${esc(td.text)}</div>
            <button class="btn btn-sm btn-danger" data-td-del="${td.id}" type="button">${T('del')}</button>
          </div>
        `).join('') || `<div class="empty">${T('todoEmpty')}</div>`}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">📅 ${T('eventTitle')}</span>
        <button class="btn btn-sm" id="toggleEvBtn" type="button">${T('eventAdd')}</button>
      </div>
      ${state.showEvForm ? `
        <div class="edit-row" style="margin-bottom:8px;">
          <input class="input" id="evTitleIn" placeholder="Title" />
          <input class="input" id="evDateIn" type="date" value="${ds}" />
          <button class="btn btn-primary btn-sm" id="saveEvBtn" type="button">${T('save')}</button>
        </div>
      ` : ''}
      <div class="list">
        ${(store.events || []).map(ev => {
          const dd = calcDDay(ev.date);
          return `
            <div class="event-row" style="flex-wrap:wrap;">
              <span class="pill pill-blue">${dd ? dd.label : ''}</span>
              <div class="row-main"><div class="row-title">${esc(ev.title)}</div><div class="row-sub">${esc(ev.date)}</div></div>
              <a class="btn btn-sm" href="${esc(buildGoogleCalendarUrl(ev))}" target="_blank" rel="noopener">${T('gcal')}</a>
              <button class="btn btn-sm" data-ev-ics="${ev.id}" type="button">${T('ics')}</button>
            </div>
          `;
        }).join('') || `<div class="empty">${T('eventEmpty')}</div>`}
      </div>
    </div>
  `;

  bindDateStrip(ctx);
  main.querySelectorAll('[data-wx]').forEach(el => el.onclick = () => { rec.weather = el.dataset.wx; saveDay(ds); ctx.render(); });
  document.getElementById('diceTicketBtn').onclick = () => { rec.wordOfDay = sug[Math.floor(Math.random() * sug.length)]; saveDay(ds); ctx.render(); };
  main.querySelectorAll('[data-sug]').forEach(el => el.onclick = () => { rec.wordOfDay = el.dataset.sug; saveDay(ds); ctx.render(); });
  const tw = document.getElementById('ticketWordIn');
  tw.onchange = () => { rec.wordOfDay = tw.value.trim(); saveDay(ds); };

  const ride = (fid) => ctx.rideElevatorTo(fid);
  main.querySelectorAll('[data-tower-go]').forEach(el => el.onclick = () => ride(el.dataset.towerGo));
  main.querySelectorAll('[data-rail-go]').forEach(el => el.onclick = () => ride(el.dataset.railGo));

  main.querySelectorAll('[data-box-claim]').forEach(el => el.onclick = () => {
    const res = claimBox(ds, Number(el.dataset.boxClaim));
    if (res) { ctx.toast(`🎁 ${res}`); ctx.render(); }
  });

  document.getElementById('goMindBtn').onclick = () => ride('2F');
  document.getElementById('quickMindBtn').onclick = () => ctx.openNoteModal(null, { date: ds });

  main.querySelectorAll('[data-rt-cycle]').forEach(el => el.onclick = () => {
    const id = el.dataset.rtCycle;
    const cur = rec.checks[id] || '';
    rec.checks[id] = cur === '' ? 'O' : cur === 'O' ? 'T' : '';
    const rt = store.routines.find(x => x.id === id);
    if (rec.checks[id] === 'O' && rt) rewardHabitAction({ floorId: rt.floorId, kind: rt.chipId === 'reading' ? 'reading' : 'routine', dateStr: ds });
    saveDay(ds); ctx.render();
  });

  main.querySelectorAll('[data-kid-ck]').forEach(el => el.onclick = () => {
    const k = el.dataset.kidCk;
    const cur = rec.kidChecks[k] || '';
    rec.kidChecks[k] = cur === '' ? 'O' : cur === 'O' ? 'T' : '';
    saveDay(ds); ctx.render();
  });
  main.querySelectorAll('[data-kid-all]').forEach(el => el.onclick = () => {
    const rid = el.dataset.kidAll;
    children.forEach(ch => { rec.kidChecks[`${rid}:${ch.id}`] = 'O'; });
    rec.checks[rid] = 'O';
    rewardHabitAction({ floorId: '5F', kind: 'kids', dateStr: ds });
    saveDay(ds); ctx.render();
  });

  document.getElementById('todoAddBtn').onclick = () => {
    const inp = document.getElementById('todoIn');
    if (!inp.value.trim()) return;
    rec.todos.unshift({ id: genId('td'), text: inp.value.trim(), done: false });
    saveDay(ds); ctx.render();
  };
  main.querySelectorAll('[data-td-ck]').forEach(el => el.onchange = () => { const td = rec.todos.find(x => x.id === el.dataset.tdCk); if (td) { td.done = el.checked; saveDay(ds); ctx.render(); } });
  main.querySelectorAll('[data-td-del]').forEach(el => el.onclick = () => { rec.todos = rec.todos.filter(x => x.id !== el.dataset.tdDel); saveDay(ds); ctx.render(); });

  const te = document.getElementById('toggleEvBtn');
  if (te) te.onclick = () => { state.showEvForm = !state.showEvForm; ctx.render(); };
  const se = document.getElementById('saveEvBtn');
  if (se) se.onclick = () => {
    const title = document.getElementById('evTitleIn').value.trim();
    if (!title) return;
    store.events.push({ id: genId('ev'), title, date: document.getElementById('evDateIn').value || ds });
    state.showEvForm = false; saveConfig(); ctx.render();
  };
  main.querySelectorAll('[data-ev-ics]').forEach(el => el.onclick = () => { const ev = store.events.find(x => x.id === el.dataset.evIcs); if (ev) downloadICS(ev); });
}

export function renderMind(main, ctx) {
  const { state, T, lang } = ctx;
  const ds = state.selectedDate;
  const ym = getYM(ds);
  const rec = getDayRec(ds);
  const notes = Object.values(store.notesByMonth[ym] || {}).filter(n => !state.mindSearch || `${n.title} ${n.body} ${n.verseOrQuote}`.toLowerCase().includes(state.mindSearch.toLowerCase()));
  const books = Object.values(store.books || {});

  main.innerHTML = `
    ${renderDateStrip(ctx)}
    <div class="card">
      <div class="card-head">
        <span class="card-title">📖 ${T('readingShelf')} (${books.length})</span>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-sm" id="focusReadBtn" type="button">⏱️ ${T('focusTimerBtn')}</button>
          <button class="btn btn-sm btn-primary" id="addBookBtn" type="button">${T('addBook')}</button>
        </div>
      </div>
      <div class="shelf">
        ${books.map(b => `
          <div class="book-mini">
            <div class="row-title">${esc(b.title)}</div>
            <div class="row-sub">${esc(b.author || '-')} · ${esc(b.status)}</div>
            <button class="btn btn-sm" data-bk-note="${b.id}" type="button">${T('writeFromBook')}</button>
          </div>
        `).join('') || `<div class="empty">${lang === 'ko' ? '아직 책이 없어요' : 'No books yet'}</div>`}
      </div>
    </div>
    <div class="card">
      <div class="card-head">
        <div style="display:flex;gap:6px;">
          <button class="btn btn-sm ${state.privacyBlur ? 'btn-primary' : 'btn-soft'}" id="blurBtn" type="button">${state.privacyBlur ? T('blurOn') : T('blurOff')}</button>
        </div>
        <button class="btn btn-primary btn-sm" id="newNoteBtn" type="button">${T('mindWriteBtn')}</button>
      </div>
      <input class="input" id="noteSearch" value="${esc(state.mindSearch)}" placeholder="${esc(T('noteSearchPh'))}" style="margin-bottom:8px;" />
      <div class="list">
        ${notes.map(n => `
          <div class="note-card">
            <div class="note-meta"><span class="pill">${esc(n.date)}</span><button class="btn btn-sm" data-nt-edit="${n.id}" type="button">${T('edit')}</button></div>
            <div class="${state.privacyBlur ? 'blur-privacy' : ''}" onclick="this.classList.toggle('revealed')">
              ${n.title ? `<div class="row-title">${esc(n.title)}</div>` : ''}
              ${n.verseOrQuote ? `<div class="note-quote">${esc(n.verseOrQuote)}</div>` : ''}
              ${n.body ? `<div style="white-space:pre-wrap;">${esc(n.body)}</div>` : ''}
              ${n.apply ? `<div class="note-apply">${esc(n.apply)}</div>` : ''}
            </div>
          </div>
        `).join('') || `<div class="empty">${T('noteEmpty')}</div>`}
      </div>
    </div>
  `;
  bindDateStrip(ctx);
  document.getElementById('focusReadBtn').onclick = () => {
    ctx.toast(lang === 'ko' ? '15분 집중 독서 시작! 마친 뒤 노트를 남겨보세요.' : '15m focus started!');
    setTimeout(() => { rewardHabitAction({ floorId: '2F', kind: 'reading_quote', dateStr: ds }); saveConfig({ immediate: true }); ctx.render(); }, 15000);
  };
  document.getElementById('addBookBtn').onclick = () => ctx.openBookModal(null);
  main.querySelectorAll('[data-bk-note]').forEach(el => el.onclick = () => ctx.openNoteModal(null, { date: ds, tags: ['reading'], bookId: el.dataset.bkNote }));
  document.getElementById('blurBtn').onclick = () => { state.privacyBlur = !state.privacyBlur; ctx.render(); };
  document.getElementById('newNoteBtn').onclick = () => ctx.openNoteModal(null, { date: ds });
  document.getElementById('noteSearch').oninput = (e) => { state.mindSearch = e.target.value; ctx.render(); };
  main.querySelectorAll('[data-nt-edit]').forEach(el => el.onclick = () => { const n = store.notesByMonth[ym]?.[el.dataset.ntEdit]; if (n) ctx.openNoteModal(n); });
}

export function renderDigital(main, ctx) {
  const { state, T, lang } = ctx;
  const ds = state.selectedDate;
  const rec = getDayRec(ds);
  const log = rec.digitalLog;
  main.innerHTML = `
    ${renderDateStrip(ctx)}
    <div class="card">
      <div class="card-head"><span class="card-title">🌙 ${T('bedtimeTitle')}</span></div>
      <div class="choice-grid-3">
        ${[['O', T('cutOk')], ['T', T('cutLate')], ['X', T('cutMiss')]].map(([v, lbl]) => `
          <button class="choice-card compact ${log.bedtimeOk === v ? 'selected' : ''}" data-bed="${v}" type="button"><strong>${lbl}</strong></button>
        `).join('')}
      </div>
    </div>
    <div class="card">
      <div class="card-head"><span class="card-title">🚶 ${T('altTitle')}</span></div>
      <div class="tag-pick">
        ${(store.digitalRules.altActions || []).map(act => {
          const on = (log.altDone || []).includes(act);
          return `<button class="tag-btn ${on ? 'selected' : ''}" data-alt="${esc(act)}" type="button">${on ? '✓ ' : ''}${esc(act)}</button>`;
        }).join('')}
      </div>
    </div>
  `;
  bindDateStrip(ctx);
  main.querySelectorAll('[data-bed]').forEach(el => el.onclick = () => {
    log.bedtimeOk = el.dataset.bed;
    if (log.bedtimeOk === 'O') rewardHabitAction({ floorId: 'B1', kind: 'bedtime_ok', dateStr: ds });
    saveDay(ds); ctx.render();
  });
  main.querySelectorAll('[data-alt]').forEach(el => el.onclick = () => {
    const act = el.dataset.alt;
    log.altDone = log.altDone || [];
    if (log.altDone.includes(act)) log.altDone = log.altDone.filter(x => x !== act);
    else { log.altDone.push(act); rewardHabitAction({ floorId: 'B1', kind: 'detox', dateStr: ds }); }
    saveDay(ds); ctx.render();
  });
}

export function renderSimpleFloor(main, ctx, floorId) {
  const { state, T, lang } = ctx;
  const ds = state.selectedDate;
  const rec = getDayRec(ds);
  const items = (store.routines || []).filter(r => r.floorId === floorId);
  main.innerHTML = `
    ${renderDateStrip(ctx)}
    ${floorId === '4F' ? `
      <div class="card">
        <div class="card-head"><span class="card-title">👟 ${T('walkTitle')}</span></div>
        <div class="choice-grid-3">
          ${[3000, 6000, 10000].map(n => `
            <button class="choice-card compact ${(rec.walkTier || 0) >= n ? 'selected' : ''}" data-walk="${n}" type="button"><strong>${n.toLocaleString()}</strong></button>
          `).join('')}
        </div>
      </div>
    ` : ''}
    <div class="card">
      <div class="card-head"><span class="card-title">${esc(floorLabel(floorId, lang).name)}</span></div>
      <div class="list">
        ${items.map(r => {
          const st = rec.checks[r.id] || '';
          return `
            <div class="routine-row ${st ? 'status-' + st : ''}">
              <div class="status-box" data-sf-ck="${r.id}">${st === 'O' ? 'O' : st === 'T' ? '△' : ''}</div>
              <div class="row-main row-title">${esc(r.label)}</div>
              <button class="btn btn-sm btn-soft" data-sf-pin="${r.id}" type="button">${r.pinned ? '★' : '☆'}</button>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
  bindDateStrip(ctx);
  const wb = document.querySelectorAll('[data-walk]');
  wb.forEach(el => el.onclick = () => { rec.walkTier = Number(el.dataset.walk); rewardHabitAction({ floorId: '4F', kind: 'walk', dateStr: ds }); saveDay(ds); ctx.render(); });
  main.querySelectorAll('[data-sf-ck]').forEach(el => el.onclick = () => {
    const id = el.dataset.sfCk;
    const cur = rec.checks[id] || '';
    rec.checks[id] = cur === '' ? 'O' : cur === 'O' ? 'T' : '';
    if (rec.checks[id] === 'O') rewardHabitAction({ floorId, kind: 'routine', dateStr: ds });
    saveDay(ds); ctx.render();
  });
  main.querySelectorAll('[data-sf-pin]').forEach(el => el.onclick = () => {
    const rt = store.routines.find(x => x.id === el.dataset.sfPin);
    if (rt) { rt.pinned = !rt.pinned; saveConfig(); ctx.render(); }
  });
}
