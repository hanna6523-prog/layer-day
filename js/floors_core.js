import { MOODS, chipLabel, floorLabel, moodObj } from './config.js';
import {
  store, esc, genId, getLocalDateStr, getYM, parseDateStr, shiftDate,
  getDayRec, countOpenedDays, calcDDay, buildGoogleCalendarUrl, downloadICS,
  saveConfig, saveDay, isChipEnabled, ensureMonthLoaded
} from './store.js';

function cycleRoutineCheck(dateStr, rtId) {
  const rec = getDayRec(dateStr);
  const cur = rec.checks[rtId] || '';
  rec.checks[rtId] = cur === '' ? 'O' : cur === 'O' ? 'T' : '';
  saveDay(dateStr);
}

function renderDateStrip(ctx, showOpened = false) {
  const { state, T, lang } = ctx;
  const days = T('days');
  const dow = parseDateStr(state.selectedDate).getDay();
  const rec = getDayRec(state.selectedDate);
  const ym = getYM(state.selectedDate);
  const opened = countOpenedDays(ym);
  return `
    <div class="card ${rec.recovery ? 'soft-green' : ''}">
      <div class="date-bar">
        <div class="date-nav">
          <button class="icon-btn" id="prevDayBtn" type="button">‹</button>
          <input class="date-picker" id="datePicker" type="date" value="${state.selectedDate}" />
          <strong style="font-size:0.84rem;">(${days[dow]})</strong>
          <button class="icon-btn" id="nextDayBtn" type="button">›</button>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="btn btn-soft btn-sm" id="todayBtn" type="button">${T('today')}</button>
          <button class="btn btn-sm ${rec.recovery ? 'btn-primary' : ''}" id="recoveryBtn" type="button">${rec.recovery ? T('recoveryOn') : T('recoveryOff')}</button>
        </div>
      </div>
      ${showOpened ? `<div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;"><span class="pill pill-accent">🏢 ${T('monthOpened')(opened)}</span><span style="font-size:0.74rem;color:var(--text-muted);">${lang === 'ko' ? '체크 하나, 한 단어만 남겨도 열림' : 'Any small check or word opens a day'}</span></div>` : ''}
    </div>
  `;
}

function bindDateStrip(ctx) {
  const { state, render } = ctx;
  document.getElementById('prevDayBtn').onclick = () => {
    state.selectedDate = shiftDate(state.selectedDate, -1);
    ensureMonthLoaded(getYM(state.selectedDate));
    render();
  };
  document.getElementById('nextDayBtn').onclick = () => {
    state.selectedDate = shiftDate(state.selectedDate, 1);
    ensureMonthLoaded(getYM(state.selectedDate));
    render();
  };
  document.getElementById('todayBtn').onclick = () => {
    state.selectedDate = getLocalDateStr();
    ensureMonthLoaded(getYM(state.selectedDate));
    render();
  };
  document.getElementById('datePicker').onchange = (e) => {
    if (e.target.value) {
      state.selectedDate = e.target.value;
      ensureMonthLoaded(getYM(state.selectedDate));
      render();
    }
  };
  document.getElementById('recoveryBtn').onclick = () => {
    const rec = getDayRec(state.selectedDate);
    rec.recovery = !rec.recovery;
    saveDay(state.selectedDate);
    render();
  };
}

/* ==================== 1F LOBBY ==================== */
export function renderLobby(main, ctx) {
  const { state, T, lang } = ctx;
  const dateStr = state.selectedDate;
  const rec = getDayRec(dateStr);
  const ym = getYM(dateStr);
  const notesToday = Object.values(store.notesByMonth[ym] || {}).filter(n => n.date === dateStr);
  const mood = moodObj(rec.mood);

  const events = [...(store.events || [])]
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .slice(0, 6);

  const pinned = (store.routines || []).filter(r => r.pinned);
  const lobbyRoutines = pinned.length ? pinned : (store.routines || []).slice(0, 4);

  main.innerHTML = `
    ${renderDateStrip(ctx, true)}

    <div class="card">
      <div class="card-head">
        <span class="card-title">✨ ${T('wordTitle')}</span>
      </div>
      <input class="word-input" id="wordOfDayIn" value="${esc(rec.wordOfDay || '')}" placeholder="${esc(T('wordPh'))}" />
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">${T('mindShortcutTitle')}</span>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-sm" id="goMindBtn" type="button">${T('mindGoBtn')}</button>
          <button class="btn btn-primary btn-sm" id="quickMindNoteBtn" type="button">${T('mindWriteBtn')}</button>
        </div>
      </div>
      <div style="font-size:0.8rem;color:var(--text-muted);display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        ${mood ? `<span class="pill pill-accent">${mood.icon} ${lang === 'ko' ? mood.ko : mood.en}</span>` : ''}
        <span>${lang === 'ko' ? `오늘 기록 ${notesToday.length}건` : `${notesToday.length} note(s) today`}</span>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <span class="card-title">✅ ${T('todoTitle')} (${(rec.todos || []).filter(x => x.done).length}/${(rec.todos || []).length})</span>
      </div>
      <div class="inline-add" style="margin-bottom:8px;">
        <input class="input" id="todoIn" placeholder="${esc(T('todoPh'))}" />
        <button class="btn btn-primary" id="todoAddBtn" type="button">${T('add')}</button>
      </div>
      <div class="list">
        ${(rec.todos || []).map(td => `
          <div class="todo-row ${td.done ? 'done' : ''}">
            <input type="checkbox" data-td-ck="${esc(td.id)}" ${td.done ? 'checked' : ''} style="width:18px;height:18px;" />
            <div class="row-main">
              <div class="row-title">${esc(td.text)}</div>
              ${td.sourceFloor ? `<span class="pill">${esc(td.sourceFloor)}</span>` : ''}
            </div>
            <button class="btn btn-sm btn-danger" data-td-del="${esc(td.id)}" type="button">${T('del')}</button>
          </div>
        `).join('') || `<div class="empty" style="padding:14px;">${T('todoEmpty')}</div>`}
      </div>
    </div>

    ${store.config.showEventsOnLobby !== false ? `
      <div class="card">
        <div class="card-head">
          <span class="card-title">📅 ${T('eventTitle')}</span>
          <button class="btn btn-sm" id="toggleEvFormBtn" type="button">${state.showEvForm ? T('close') : T('eventAdd')}</button>
        </div>
        ${state.showEvForm ? `
          <div class="edit-row" style="margin-bottom:9px;">
            <input class="input" id="evTitleIn" placeholder="${esc(T('evNamePh'))}" />
            <div class="grid-2">
              <input class="input" id="evDateIn" type="date" value="${dateStr}" />
              <input class="input" id="evTimeIn" type="time" />
            </div>
            <div class="grid-2">
              <select class="input" id="evRemindIn">
                <option value="1440">${T('remind1d')}</option>
                <option value="60">${T('remind1h')}</option>
                <option value="0">${T('remindNone')}</option>
              </select>
              <input class="input" id="evMemoIn" placeholder="${esc(T('evMemoPh'))}" />
            </div>
            <button class="btn btn-primary btn-sm" id="saveEvBtn" type="button" style="align-self:flex-end;">${T('save')}</button>
          </div>
        ` : ''}
        <div class="list">
          ${events.map(ev => {
            const dd = calcDDay(ev.date);
            const gUrl = buildGoogleCalendarUrl(ev);
            return `
              <div class="event-row" style="flex-wrap:wrap;">
                <span class="pill ${dd && dd.diff === 0 ? 'pill-amber' : dd && dd.diff > 0 && dd.diff <= 3 ? 'pill-danger' : 'pill-blue'}">${dd ? dd.label : ''}</span>
                <div class="row-main">
                  <div class="row-title">${esc(ev.title)}</div>
                  <div class="row-sub">${esc(ev.date)}${ev.time ? ' · ' + esc(ev.time) : ''}${ev.memo ? ' · ' + esc(ev.memo) : ''}</div>
                </div>
                <div style="display:flex;gap:4px;">
                  <a class="btn btn-sm" href="${esc(gUrl)}" target="_blank" rel="noopener" style="text-decoration:none;">${T('gcal')}</a>
                  <button class="btn btn-sm" data-ev-ics="${esc(ev.id)}" type="button">${T('ics')}</button>
                  <button class="btn btn-sm btn-danger" data-ev-del="${esc(ev.id)}" type="button">${T('del')}</button>
                </div>
              </div>
            `;
          }).join('') || `<div class="empty" style="padding:14px;">${T('eventEmpty')}</div>`}
        </div>
      </div>
    ` : ''}

    <div class="card">
      <div class="card-head">
        <span class="card-title">★ ${T('pinRoutineTitle')}</span>
        <button class="btn btn-soft btn-sm" id="openSpaceFromLobby" type="button">⚙️</button>
      </div>
      <div class="list">
        ${lobbyRoutines.map(r => {
          const st = rec.checks[r.id] || '';
          const sym = st === 'O' ? 'O' : st === 'T' ? '△' : '';
          return `
            <div class="routine-row ${st ? 'status-' + st : ''}" data-rt-ck="${esc(r.id)}">
              <div class="status-box">${sym}</div>
              <div class="row-main">
                <div class="row-title">${esc(r.label)}</div>
                <div class="row-sub">${esc(r.floorId)} · ${esc(chipLabel(r.chipId, store.config.mindMode, lang))}</div>
              </div>
            </div>
          `;
        }).join('') || `<div class="empty" style="padding:14px;">${T('pinEmpty')}</div>`}
      </div>
    </div>
  `;

  bindDateStrip(ctx);
  const wIn = document.getElementById('wordOfDayIn');
  wIn.addEventListener('change', () => { rec.wordOfDay = wIn.value.trim(); saveDay(dateStr); });
  wIn.addEventListener('input', () => {
    rec.wordOfDay = wIn.value;
    clearTimeout(wIn._t);
    wIn._t = setTimeout(() => saveDay(dateStr), 600);
  });

  document.getElementById('goMindBtn').onclick = () => { state.floor = '2F'; ctx.render(); };
  document.getElementById('quickMindNoteBtn').onclick = () => ctx.openNoteModal(null, { date: dateStr });
  document.getElementById('openSpaceFromLobby').onclick = () => ctx.openSettings('routines');

  const addTodo = () => {
    const inp = document.getElementById('todoIn');
    const txt = inp.value.trim();
    if (!txt) return;
    rec.todos.unshift({ id: genId('td'), text: txt, done: false });
    saveDay(dateStr);
    ctx.render();
  };
  document.getElementById('todoAddBtn').onclick = addTodo;
  document.getElementById('todoIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') addTodo(); });

  main.querySelectorAll('[data-td-ck]').forEach(el => el.onchange = () => {
    const td = rec.todos.find(x => x.id === el.dataset.tdCk);
    if (td) { td.done = el.checked; saveDay(dateStr); ctx.render(); }
  });
  main.querySelectorAll('[data-td-del]').forEach(el => el.onclick = () => {
    rec.todos = rec.todos.filter(x => x.id !== el.dataset.tdDel);
    saveDay(dateStr);
    ctx.render();
  });

  const togEv = document.getElementById('toggleEvFormBtn');
  if (togEv) {
    togEv.onclick = () => { state.showEvForm = !state.showEvForm; ctx.render(); };
    if (state.showEvForm) {
      document.getElementById('saveEvBtn').onclick = () => {
        const title = document.getElementById('evTitleIn').value.trim();
        if (!title) return;
        store.events.push({
          id: genId('ev'),
          title,
          date: document.getElementById('evDateIn').value || dateStr,
          time: document.getElementById('evTimeIn').value || '',
          remindBeforeMin: Number(document.getElementById('evRemindIn').value || 0),
          memo: document.getElementById('evMemoIn').value.trim()
        });
        state.showEvForm = false;
        saveConfig();
        ctx.render();
      };
    }
    main.querySelectorAll('[data-ev-ics]').forEach(el => el.onclick = () => {
      const ev = store.events.find(x => x.id === el.dataset.evIcs);
      if (ev) downloadICS(ev);
    });
    main.querySelectorAll('[data-ev-del]').forEach(el => el.onclick = () => {
      if (!confirm(T('confirmDel'))) return;
      store.events = store.events.filter(x => x.id !== el.dataset.evDel);
      saveConfig();
      ctx.render();
    });
  }

  main.querySelectorAll('[data-rt-ck]').forEach(el => el.onclick = () => {
    cycleRoutineCheck(dateStr, el.dataset.rtCk);
    ctx.render();
  });
}

/* ==================== 2F MIND & JOURNAL (CORE) ==================== */
export function renderMind(main, ctx) {
  const { state, T, lang } = ctx;
  const dateStr = state.selectedDate;
  const ym = getYM(dateStr);
  const rec = getDayRec(dateStr);
  const mindMode = store.config.mindMode || 'mind';
  const showMood = isChipEnabled('2F', 'mood');
  const showReading = isChipEnabled('2F', 'reading');

  const tagChoices = ['diary', 'meditation', 'reading', 'thought', 'gratitude'].filter(id => isChipEnabled('2F', id));
  const books = Object.values(store.books || {}).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const readingBooks = books.filter(b => b.status === 'reading');

  const allNotes = Object.values(store.notesByMonth[ym] || {})
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));

  const q = (state.mindSearch || '').trim().toLowerCase();
  const filtered = allNotes.filter(n => {
    if (state.mindTagFilter !== 'all' && !(n.tags || []).includes(state.mindTagFilter)) return false;
    if (q && !`${n.title || ''} ${n.verseOrQuote || ''} ${n.body || ''} ${n.apply || ''} ${n.bookTitle || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const blur = state.privacyBlur;
  const stLbl = { reading: T('stReading'), done: T('stDone'), want: T('stWant') };

  main.innerHTML = `
    ${renderDateStrip(ctx, false)}

    ${showMood ? `
      <div class="card">
        <div class="card-head" style="margin-bottom:7px;">
          <span class="card-title">${T('todayMoodLbl')}</span>
          <button class="btn btn-sm btn-soft" id="toggleMindModeQuick" type="button">${mindMode === 'faith' ? '✝️ ' + chipLabel('meditation', 'faith', lang) : '🌿 ' + chipLabel('meditation', 'mind', lang)}</button>
        </div>
        <div class="mood-grid">
          ${MOODS.map(m => `
            <button class="mood-btn ${rec.mood === m.id ? 'active' : ''}" data-mood="${m.id}" type="button">
              <span>${m.icon}</span>${lang === 'ko' ? m.ko : m.en}
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}

    ${showReading ? `
      <div class="card">
        <div class="card-head">
          <span class="card-title">📚 ${state.showAllBooks ? T('allBooks') : T('readingShelf')} (${state.showAllBooks ? books.length : readingBooks.length})</span>
          <div style="display:flex;gap:5px;">
            <button class="btn btn-sm btn-soft" id="toggleBooksViewBtn" type="button">${state.showAllBooks ? T('readingShelf') : T('allBooks')}</button>
            <button class="btn btn-sm" id="addBookBtn" type="button">${T('addBook')}</button>
          </div>
        </div>
        ${(state.showAllBooks ? books : readingBooks).length ? `
          <div class="shelf">
            ${(state.showAllBooks ? books : readingBooks).map(b => `
              <div class="book-mini">
                <span class="pill ${b.status === 'done' ? 'pill-accent' : 'pill-amber'}" style="align-self:flex-start;">${stLbl[b.status] || T('stReading')}</span>
                <div class="book-mini-title" title="${esc(b.title)}">${esc(b.title)}</div>
                <div class="book-mini-author">${esc(b.author || '-')}</div>
                <div style="display:flex;gap:4px;margin-top:auto;">
                  <button class="btn btn-sm btn-primary" data-bk-note="${esc(b.id)}" type="button" style="flex:1;">${T('writeFromBook')}</button>
                  <button class="btn btn-sm" data-bk-edit="${esc(b.id)}" type="button">⋯</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty" style="padding:14px;">${T('bookEmpty')}</div>`}
      </div>
    ` : ''}

    <div class="card">
      <div class="card-head" style="flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:6px;">
          <input class="input" id="mindMonthPick" type="month" value="${ym}" style="width:auto;padding:5px 8px;font-weight:700;" />
          <button class="btn btn-sm ${blur ? 'btn-primary' : 'btn-soft'}" id="blurToggleBtn" type="button">${blur ? '🙈 ' + T('blurOn') : '👁️ ' + T('blurOff')}</button>
        </div>
        <button class="btn btn-primary btn-sm" id="newMindNoteBtn" type="button">${T('mindWriteBtn')}</button>
      </div>

      <div class="chip-bar" style="margin-bottom:8px;">
        <button class="chip ${state.mindTagFilter === 'all' ? 'active' : ''}" data-mtf="all" type="button">${T('all')} (${allNotes.length})</button>
        ${tagChoices.map(id => `<button class="chip ${state.mindTagFilter === id ? 'active' : ''}" data-mtf="${id}" type="button">${esc(chipLabel(id, mindMode, lang))}</button>`).join('')}
      </div>

      <input class="input" id="mindSearchIn" value="${esc(state.mindSearch || '')}" placeholder="🔍 ${esc(T('noteSearchPh'))}" style="margin-bottom:10px;" />

      <div class="list">
        ${filtered.map(n => {
          const md = moodObj(n.mood);
          return `
            <div class="note-card">
              <div class="note-meta">
                <div class="note-tags">
                  <span class="pill">📅 ${esc(n.date)}</span>
                  ${md ? `<span class="pill">${md.icon}</span>` : ''}
                  ${(n.tags || []).map(tg => `<span class="pill pill-accent">${esc(chipLabel(tg, mindMode, lang))}</span>`).join('')}
                  ${n.bookTitle ? `<span class="pill pill-amber">📖 ${esc(n.bookTitle)}</span>` : ''}
                </div>
                <div style="display:flex;gap:4px;">
                  <button class="btn btn-sm" data-nt-edit="${esc(n.id)}" type="button">${T('edit')}</button>
                  <button class="btn btn-sm btn-danger" data-nt-del="${esc(n.id)}" data-nt-date="${esc(n.date)}" type="button">${T('del')}</button>
                </div>
              </div>
              <div class="${blur ? 'blur-privacy' : ''}" data-reveal>
                ${n.title ? `<div class="note-title">${esc(n.title)}</div>` : ''}
                ${n.verseOrQuote ? `<div class="note-quote" style="margin-top:5px;">${esc(n.verseOrQuote)}</div>` : ''}
                ${n.body ? `<div class="note-body" style="margin-top:5px;">${esc(n.body)}</div>` : ''}
                ${n.apply ? `<div class="note-apply" style="margin-top:5px;">${esc(n.apply)}</div>` : ''}
              </div>
            </div>
          `;
        }).join('') || `<div class="empty">${T('noteEmpty')}</div>`}
      </div>
    </div>
  `;

  bindDateStrip(ctx);
  main.querySelectorAll('[data-mood]').forEach(el => el.onclick = () => {
    rec.mood = rec.mood === el.dataset.mood ? '' : el.dataset.mood;
    saveDay(dateStr);
    ctx.render();
  });
  const qm = document.getElementById('toggleMindModeQuick');
  if (qm) qm.onclick = () => {
    store.config.mindMode = mindMode === 'faith' ? 'mind' : 'faith';
    saveConfig();
    ctx.render();
  };
  const tv = document.getElementById('toggleBooksViewBtn');
  if (tv) tv.onclick = () => { state.showAllBooks = !state.showAllBooks; ctx.render(); };
  const ab = document.getElementById('addBookBtn');
  if (ab) ab.onclick = () => ctx.openBookModal(null);
  main.querySelectorAll('[data-bk-edit]').forEach(el => el.onclick = () => ctx.openBookModal(store.books[el.dataset.bkEdit]));
  main.querySelectorAll('[data-bk-note]').forEach(el => el.onclick = () => {
    const bk = store.books[el.dataset.bkNote];
    if (bk) ctx.openNoteModal(null, { date: dateStr, tags: ['reading'], bookId: bk.id });
  });
  document.getElementById('mindMonthPick').onchange = async (e) => {
    if (!e.target.value) return;
    state.selectedDate = `${e.target.value}-01`;
    await ensureMonthLoaded(e.target.value);
    ctx.render();
  };
  document.getElementById('blurToggleBtn').onclick = () => { state.privacyBlur = !state.privacyBlur; ctx.render(); };
  document.getElementById('newMindNoteBtn').onclick = () => ctx.openNoteModal(null, { date: dateStr });
  main.querySelectorAll('[data-mtf]').forEach(el => el.onclick = () => { state.mindTagFilter = el.dataset.mtf; ctx.render(); });
  const sr = document.getElementById('mindSearchIn');
  sr.addEventListener('input', () => {
    state.mindSearch = sr.value;
    const pos = sr.selectionStart;
    ctx.render();
    const nx = document.getElementById('mindSearchIn');
    if (nx) { nx.focus(); nx.setSelectionRange(pos, pos); }
  });
  main.querySelectorAll('[data-reveal]').forEach(el => el.onclick = () => el.classList.toggle('revealed'));
  main.querySelectorAll('[data-nt-edit]').forEach(el => el.onclick = () => {
    const n = store.notesByMonth[ym]?.[el.dataset.ntEdit];
    if (n) ctx.openNoteModal(n);
  });
  main.querySelectorAll('[data-nt-del]').forEach(el => el.onclick = async () => {
    if (!confirm(T('confirmDel'))) return;
    const { deleteNote } = await import('./store.js');
    await deleteNote(el.dataset.ntDel, el.dataset.ntDate);
    ctx.render();
  });
}

/* ==================== B1 DIGITAL DETOX ==================== */
export function renderDigital(main, ctx) {
  const { state, T, lang } = ctx;
  const dateStr = state.selectedDate;
  const rec = getDayRec(dateStr);
  const rules = store.digitalRules;
  const log = rec.digitalLog;
  const showLim = isChipEnabled('B1', 'limits');
  const showBed = isChipEnabled('B1', 'bedtime');
  const showAlt = isChipEnabled('B1', 'alt');

  const judgeBadge = (used, limit) => {
    if (!limit || limit <= 0) return '';
    if (used <= limit) return `<span class="pill pill-accent">O ${T('statusOk')}</span>`;
    if (used <= limit * 1.2) return `<span class="pill pill-amber">△ ${T('statusWarn')}</span>`;
    return `<span class="pill pill-danger">${T('statusOver')}</span>`;
  };

  main.innerHTML = `
    ${renderDateStrip(ctx, false)}

    ${showBed ? `
      <div class="card">
        <div class="card-head">
          <span class="card-title">🌙 ${T('bedtimeTitle')}</span>
          <input class="input" id="cutoffTimeIn" type="time" value="${esc(rules.bedtimeCutoff || '22:30')}" style="width:auto;padding:4px 7px;font-weight:700;" />
        </div>
        <div class="choice-grid-3">
          <button class="choice-card compact ${log.bedtimeOk === 'O' ? 'selected' : ''}" data-bed="O" type="button"><strong>O ${T('cutOk')}</strong></button>
          <button class="choice-card compact ${log.bedtimeOk === 'T' ? 'selected' : ''}" data-bed="T" type="button"><strong>△ ${T('cutLate')}</strong></button>
          <button class="choice-card compact ${log.bedtimeOk === 'X' ? 'selected' : ''}" data-bed="X" type="button"><strong>${T('cutMiss')}</strong></button>
        </div>
      </div>
    ` : ''}

    ${showLim ? `
      <div class="card">
        <div class="card-head">
          <span class="card-title">⏱️ ${T('appLimitTitle')}</span>
        </div>
        <div class="list" style="margin-bottom:10px;">
          ${(rules.apps || []).map(a => {
            const used = Number(log.usageMin?.[a.id] || 0);
            return `
              <div class="digital-app-row">
                <div style="flex:1;min-width:120px;">
                  <div class="row-title">${esc(a.name)} ${judgeBadge(used, a.limitMin)}</div>
                  <div class="row-sub">${lang === 'ko' ? `목표 ${a.limitMin}분 이하` : `Limit ${a.limitMin}m`}</div>
                </div>
                <div class="stepper">
                  <button class="btn btn-sm" data-app-step="${esc(a.id)}" data-delta="-5" type="button">-5</button>
                  <input class="input" type="number" min="0" data-app-val="${esc(a.id)}" value="${used}" />
                  <button class="btn btn-sm" data-app-step="${esc(a.id)}" data-delta="5" type="button">+5</button>
                  <button class="btn btn-sm btn-danger" data-app-del="${esc(a.id)}" type="button">✕</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="inline-add">
          <input class="input" id="newAppName" placeholder="${esc(T('appNamePh'))}" />
          <input class="input" id="newAppLimit" type="number" min="5" value="30" placeholder="${esc(T('limitPh'))}" style="width:90px;" />
          <button class="btn btn-primary btn-sm" id="addAppRuleBtn" type="button">${T('add')}</button>
        </div>
      </div>
    ` : ''}

    ${showAlt ? `
      <div class="card">
        <div class="card-head"><span class="card-title">🚶 ${T('altTitle')}</span></div>
        <div class="tag-pick" style="margin-bottom:10px;">
          ${(rules.altActions || []).map((act, i) => {
            const active = (log.altDone || []).includes(act);
            return `<button class="tag-btn ${active ? 'selected' : ''}" data-alt-tog="${i}" type="button">${active ? '✓ ' : ''}${esc(act)}</button>`;
          }).join('')}
        </div>
        <div class="inline-add">
          <input class="input" id="newAltIn" placeholder="${esc(T('altPh'))}" />
          <button class="btn btn-primary btn-sm" id="addAltBtn" type="button">${T('add')}</button>
        </div>
      </div>
    ` : ''}

    <div style="text-align:right;">
      <button class="btn btn-soft btn-sm" id="hideB1Btn" type="button">🙈 ${T('hideFloor')}</button>
    </div>
  `;

  bindDateStrip(ctx);
  const ct = document.getElementById('cutoffTimeIn');
  if (ct) ct.onchange = () => { rules.bedtimeCutoff = ct.value || '22:30'; saveConfig(); };
  main.querySelectorAll('[data-bed]').forEach(el => el.onclick = () => {
    log.bedtimeOk = log.bedtimeOk === el.dataset.bed ? null : el.dataset.bed;
    saveDay(dateStr);
    ctx.render();
  });
  main.querySelectorAll('[data-app-step]').forEach(el => el.onclick = () => {
    const id = el.dataset.appStep;
    const cur = Number(log.usageMin[id] || 0);
    log.usageMin[id] = Math.max(0, cur + Number(el.dataset.delta));
    saveDay(dateStr);
    ctx.render();
  });
  main.querySelectorAll('[data-app-val]').forEach(el => el.onchange = () => {
    log.usageMin[el.dataset.appVal] = Math.max(0, Number(el.value || 0));
    saveDay(dateStr);
    ctx.render();
  });
  main.querySelectorAll('[data-app-del]').forEach(el => el.onclick = () => {
    rules.apps = rules.apps.filter(a => a.id !== el.dataset.appDel);
    saveConfig();
    ctx.render();
  });
  const aa = document.getElementById('addAppRuleBtn');
  if (aa) aa.onclick = () => {
    const nm = document.getElementById('newAppName').value.trim();
    if (!nm) return;
    rules.apps.push({ id: genId('app'), name: nm, limitMin: Math.max(5, Number(document.getElementById('newAppLimit').value || 30)) });
    saveConfig();
    ctx.render();
  };
  main.querySelectorAll('[data-alt-tog]').forEach(el => el.onclick = () => {
    const act = rules.altActions[Number(el.dataset.altTog)];
    if (!act) return;
    if (!Array.isArray(log.altDone)) log.altDone = [];
    if (log.altDone.includes(act)) log.altDone = log.altDone.filter(x => x !== act);
    else log.altDone.push(act);
    saveDay(dateStr);
    ctx.render();
  });
  const altBtn = document.getElementById('addAltBtn');
  if (altBtn) altBtn.onclick = () => {
    const v = document.getElementById('newAltIn').value.trim();
    if (!v) return;
    rules.altActions.push(v);
    saveConfig();
    ctx.render();
  };
  document.getElementById('hideB1Btn').onclick = () => {
    store.config.enabledFloors = store.config.enabledFloors.filter(f => f !== 'B1');
    state.floor = '1F';
    saveConfig();
    ctx.render();
  };
}

/* ==================== 3F / 4F / 5F LIGHTWEIGHT (PHASE 1) ==================== */
export function renderSimpleFloor(main, ctx, floorId) {
  const { state, T, lang } = ctx;
  const dateStr = state.selectedDate;
  const rec = getDayRec(dateStr);
  const fInfo = floorLabel(floorId, lang);
  const enabledChips = store.config.enabledChips[floorId] || [];
  const activeChip = state.simpleChipFilter[floorId] || 'all';

  const items = (store.routines || []).filter(r =>
    r.floorId === floorId &&
    (activeChip === 'all' ? enabledChips.includes(r.chipId) : r.chipId === activeChip)
  );

  main.innerHTML = `
    ${renderDateStrip(ctx, false)}
    <div class="card">
      <div class="card-head">
        <span class="card-title">${esc(fInfo.name)}</span>
        <button class="btn btn-soft btn-sm" id="hideCurFloorBtn" type="button">🙈 ${T('hideFloor')}</button>
      </div>
      <div class="chip-bar" style="margin-bottom:10px;">
        <button class="chip ${activeChip === 'all' ? 'active' : ''}" data-scf="all" type="button">${T('all')}</button>
        ${enabledChips.map(cid => `<button class="chip ${activeChip === cid ? 'active' : ''}" data-scf="${cid}" type="button">${esc(chipLabel(cid, store.config.mindMode, lang))}</button>`).join('')}
      </div>
      <div class="list" style="margin-bottom:10px;">
        ${items.map(r => {
          const st = rec.checks[r.id] || '';
          const sym = st === 'O' ? 'O' : st === 'T' ? '△' : '';
          return `
            <div class="routine-row ${st ? 'status-' + st : ''}" data-rt-ck="${esc(r.id)}">
              <div class="status-box">${sym}</div>
              <div class="row-main">
                <div class="row-title">${esc(r.label)}</div>
                <div class="row-sub">${esc(chipLabel(r.chipId, store.config.mindMode, lang))}</div>
              </div>
              <button class="btn btn-sm btn-soft" data-rt-pin="${esc(r.id)}" type="button">${r.pinned ? '★' : '☆'}</button>
            </div>
          `;
        }).join('') || `<div class="empty" style="padding:14px;">+ ${T('addRoutinePh')}</div>`}
      </div>
      ${enabledChips.length ? `
        <div class="inline-add">
          <input class="input" id="sfNewRt" placeholder="${esc(T('addRoutinePh'))}" />
          <button class="btn btn-primary btn-sm" id="sfAddBtn" type="button">${T('add')}</button>
        </div>
      ` : ''}
      <div style="margin-top:11px;font-size:0.75rem;color:var(--text-muted);background:var(--surface-soft);padding:8px 10px;border-radius:10px;">
        💡 ${T('phase2Hint')}
      </div>
    </div>
  `;

  bindDateStrip(ctx);
  main.querySelectorAll('[data-scf]').forEach(el => el.onclick = () => {
    state.simpleChipFilter[floorId] = el.dataset.scf;
    ctx.render();
  });
  main.querySelectorAll('[data-rt-ck]').forEach(el => el.onclick = (e) => {
    if (e.target.closest('[data-rt-pin]')) return;
    cycleRoutineCheck(dateStr, el.dataset.rtCk);
    ctx.render();
  });
  main.querySelectorAll('[data-rt-pin]').forEach(el => el.onclick = () => {
    const rt = store.routines.find(x => x.id === el.dataset.rtPin);
    if (rt) { rt.pinned = !rt.pinned; saveConfig(); ctx.render(); }
  });
  const addB = document.getElementById('sfAddBtn');
  if (addB) addB.onclick = () => {
    const txt = document.getElementById('sfNewRt').value.trim();
    if (!txt) return;
    const chipId = activeChip === 'all' ? enabledChips[0] : activeChip;
    store.routines.push({ id: genId('rt'), floorId, chipId, label: txt, sub: '', type: 'core', pinned: false, days: [] });
    saveConfig();
    ctx.render();
  };
  document.getElementById('hideCurFloorBtn').onclick = () => {
    store.config.enabledFloors = store.config.enabledFloors.filter(f => f !== floorId);
    state.floor = '1F';
    saveConfig();
    ctx.render();
  };
}
