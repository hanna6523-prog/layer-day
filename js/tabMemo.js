import {
  ROOMS, ASSETS, ENTRY_TYPES, DEFAULT_HABITS, ICONS, renderMascot, getIcon,
  withRo, getRoomText, t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js?v=53';
import {
  parseSmartInput, isLongText, extractKeywords, buildKeywordSummary,
} from './classifier.js?v=53';
import { matchHangul } from './hangul.js?v=51';
import { store, draftStorage, mediaStore, compressImageToBlob } from './storage.js?v=53';
import { openPhotoCuratorModal } from './photoCurator.js?v=53';
import {
  renderNoteCard, bindNoteCardActions, openEditNoteModal, openLightbox, hydrateMediaIn,
} from './noteUi.js?v=53';

const draft = {
  text: draftStorage.load(),
  roomId: 'daily',
  manualPicked: false,
  manualDrawerOpen: false,
  allowMultiSplit: true,
  photoIds: [],
  habitBarOpen: false,
  selectedHabit: '',
};

const expandedDeskIds = new Set();
let openDeskRoomPickerId = null;

function getTodayNotes(notes) {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  return notes.filter((n) => n.createdAt >= start.getTime());
}

function getMoodKey() {
  const h = new Date().getHours();
  if (h < 12) return 'moodMorning';
  if (h < 18) return 'moodAfternoon';
  return 'moodEvening';
}

function openTodaySheet() {
  const { notes, lang } = store.getState();
  const todayNotes = getTodayNotes(notes);
  const plans = [
    ...notes.filter((n) => n.entryType === 'schedule' && !n.isDone).slice(0, 6),
    ...notes.filter((n) => n.entryType === 'todo' && !n.isDone).slice(0, 8),
  ];
  const todayOnly = todayNotes.filter((n) => !plans.some((p) => p.id === n.id));

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('todayTitle', lang, { n: todayNotes.length }))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body" id="today-sheet-body">
        ${plans.length ? `<div style="font-size:var(--fs-sm); font-weight:800; color:var(--ink-2); display:flex; align-items:center; gap:6px;">${getIcon('schedule')} ${escapeHtml(t('upcomingSection', lang))}</div>${plans.map((n) => renderNoteCard(n, lang)).join('')}<div class="divider"></div>` : ''}
        ${!todayOnly.length && !plans.length ? `<div class="empty-card">${renderMascot('lobby')}${escapeHtml(t('todayEmpty', lang)).replace(/\n/g, '<br/>')}</div>` : todayOnly.map((n) => renderNoteCard(n, lang)).join('')}
      </div>
    </div>`,
    { onMount(root) { bindNoteCardActions(root.querySelector('#today-sheet-body'), openTodaySheet, lang); } }
  );
}

function openGoalSheet() {
  const { goals, notes, lang } = store.getState();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const goalsHtml = !goals.length
    ? `<div class="empty-card">${escapeHtml(t('goalEmpty', lang))}</div>`
    : goals.map((g) => {
        const rt = getRoomText(g.roomId, lang);
        const monthlyCount = notes.filter((n) => n.roomId === g.roomId && n.createdAt >= monthStart).length;
        const pct = Math.min(100, Math.round((monthlyCount / Math.max(1, g.targetPerMonth)) * 100));
        const goalTitle = lang === 'en' && g.titleEn ? g.titleEn : g.title;
        return `
          <div class="card">
            <div class="note-top" style="margin-bottom:6px;">
              <span class="room-pill" style="background:${rt.bg}; color:${rt.color};">${escapeHtml(t('goalLinked', lang, { room: rt.full }))}</span>
              <button type="button" class="close-btn" style="font-size:var(--fs-xs);" data-del-goal="${escapeHtml(g.id)}">${escapeHtml(t('delete', lang))}</button>
            </div>
            <strong style="font-size:var(--fs-body);">${escapeHtml(goalTitle)}</strong>
            <div style="font-size:var(--fs-xs); color:var(--muted); margin-top:4px;">${escapeHtml(t('goalProgress', lang, { c: monthlyCount, m: g.targetPerMonth, p: pct }))}</div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%; background:${rt.color};"></div></div>
          </div>`;
      }).join('');

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${ICONS.target} ${escapeHtml(t('goalTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        ${goalsHtml}
        <div class="card" style="display:flex; flex-direction:column; gap:10px; background:#FAF5EE;">
          <strong style="font-size:var(--fs-sm);">${escapeHtml(t('goalAddTitle', lang))}</strong>
          <input type="text" id="new-goal-title" class="text-input" placeholder="${escapeHtml(t('goalPlaceholder', lang))}" />
          <select id="new-goal-room" class="text-input">
            ${ROOMS.map((r) => `<option value="${r.id}">${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
          </select>
          <div style="font-size:var(--fs-xs); font-weight:700; color:var(--muted);">${escapeHtml(t('goalFreqLabel', lang))}</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="chip-btn" data-goal-preset="4">${escapeHtml(t('goalPreset1', lang))}</button>
            <button type="button" class="chip-btn" data-goal-preset="8">${escapeHtml(t('goalPreset2', lang))}</button>
            <button type="button" class="chip-btn" data-goal-preset="20">${escapeHtml(t('goalPreset3', lang))}</button>
          </div>
          <div class="unit-input-wrap" style="justify-content:center;">
            <span>${escapeHtml(t('goalUnitPrefix', lang))}</span>
            <input type="number" id="new-goal-target" value="8" min="1" max="100" />
            <span>${escapeHtml(t('goalUnitSuffix', lang))}</span>
          </div>
          <button type="button" class="primary-btn" id="btn-add-goal" style="height:50px;">${escapeHtml(t('goalAddBtn', lang))}</button>
        </div>
      </div>
    </div>`,
    {
      onMount(root) {
        const targetInput = root.querySelector('#new-goal-target');
        root.querySelectorAll('[data-goal-preset]').forEach((b) =>
          b.addEventListener('click', () => { if (targetInput) targetInput.value = b.dataset.goalPreset; })
        );
        root.querySelectorAll('[data-del-goal]').forEach((b) =>
          b.addEventListener('click', () => { store.deleteGoal(b.dataset.delGoal); openGoalSheet(); })
        );
        root.querySelector('#btn-add-goal')?.addEventListener('click', () => {
          const title = root.querySelector('#new-goal-title')?.value.trim();
          if (!title) { showToast(t('goalNeedText', lang)); return; }
          store.addGoal(title, root.querySelector('#new-goal-room')?.value || 'daily', targetInput?.value || 8);
          showToast(t('goalAdded', lang), { iconKey: 'spark' });
          openGoalSheet();
        });
      },
    }
  );
}

function openSearchSheet() {
  const { lang } = store.getState();
  const buildList = (q) => {
    const { notes } = store.getState();
    const filtered = q.trim()
      ? notes.filter((n) => {
          const rt = getRoomText(n.roomId, lang);
          const et = ENTRY_TYPES[n.entryType] || ENTRY_TYPES.note;
          return matchHangul(n.content, q) || matchHangul(rt.name, q) || matchHangul(et[lang] || et.ko, q) || matchHangul(n.scheduledText || '', q);
        })
      : notes.slice(0, 14);
    return filtered.length
      ? filtered.map((n) => renderNoteCard(n, lang)).join('')
      : `<div class="empty-card">${escapeHtml(t('searchEmpty', lang)).replace(/\n/g, '<br/>')}</div>`;
  };

  openModal(
    `<div class="sheet" style="height:82dvh;">
      <div class="sheet-head">
        <h3>${ICONS.search} ${escapeHtml(t('searchTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <input type="search" id="search-modal-input" class="text-input" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" />
      <div class="sheet-body" id="search-results-box">${buildList('')}</div>
    </div>`,
    {
      onMount(root) {
        const input = root.querySelector('#search-modal-input');
        const box = root.querySelector('#search-results-box');
        const rerender = () => {
          if (!box) return;
          box.innerHTML = buildList(input?.value || '');
          bindNoteCardActions(box, rerender, lang);
        };
        input?.focus();
        bindNoteCardActions(box, rerender, lang);
        input?.addEventListener('input', rerender);
      },
    }
  );
}

function openWrapUpModal() {
  const { deskNotes, lang } = store.getState();
  if (!deskNotes.length) {
    closeModal();
    return;
  }

  const rowsHtml = deskNotes.map((item) => {
    const longItem = isLongText(item.content);
    const previewText = item.compactOnMove && longItem
      ? buildKeywordSummary(item.content, lang)
      : item.content;
    return `
      <div class="card note-card" style="padding:15px;">
        <div class="note-top">
          <span class="note-date">${formatDate(item.createdAt, lang)}</span>
          ${longItem ? `
            <button type="button" class="act-chip ${item.compactOnMove ? 'on' : ''}" data-wrap-compact="${escapeHtml(item.id)}">
              ${getIcon('spark')} ${escapeHtml(item.compactOnMove ? t('deskCompactOn', lang) : t('deskCompactOff', lang))}
            </button>` : ''}
        </div>
        <div class="note-body ${longItem && !item.compactOnMove ? 'desk-clamp' : ''}" style="font-size:var(--fs-sm);">${escapeHtml(previewText)}</div>
        <div class="room-row">
          ${ROOMS.map((r) => {
            const rt = getRoomText(r.id, lang);
            const active = item.roomId === r.id;
            return `<button type="button" class="room-chip ${active ? 'active' : ''}" data-wrap-room-id="${escapeHtml(item.id)}" data-room="${r.id}" style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">${escapeHtml(rt.short)}</button>`;
          }).join('')}
        </div>
      </div>`;
  }).join('');

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${ICONS.telescope} ${escapeHtml(t('wrapModalTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <p style="margin:0; font-size:var(--fs-sm); color:var(--ink-2); line-height:1.68;">
          ${escapeHtml(t('wrapModalDesc', lang, { n: deskNotes.length }))}
        </p>
        ${rowsHtml}
      </div>
      <button type="button" class="primary-btn" id="btn-confirm-wrap">
        ${getIcon('lamp')} ${escapeHtml(t('wrapConfirmBtn', lang, { n: deskNotes.length }))}
      </button>
    </div>`,
    {
      onMount(root) {
        root.querySelectorAll('[data-wrap-room-id]').forEach((b) =>
          b.addEventListener('click', () => {
            store.updateDeskNote(b.dataset.wrapRoomId, { roomId: b.dataset.room });
            openWrapUpModal();
          })
        );
        root.querySelectorAll('[data-wrap-compact]').forEach((b) =>
          b.addEventListener('click', () => {
            store.toggleDeskCompact(b.dataset.wrapCompact);
            openWrapUpModal();
          })
        );
        root.querySelector('#btn-confirm-wrap')?.addEventListener('click', () => {
          const moved = store.commitDeskToRooms();
          expandedDeskIds.clear();
          openDeskRoomPickerId = null;
          closeModal();
          if (moved.length) {
            showToast(t('wrapDoneToast', lang, { n: moved.length }), { iconKey: 'lamp', duration: 3600 });
          }
        });
      },
    }
  );
}

function buildDestStripHtml(text, learnedMap, lang) {
  const parsed = parseSmartInput(text, learnedMap, draft.allowMultiSplit);
  if (!parsed.length) return '';

  const hasMultiLines = text.trim().split(/\r?\n/).filter((l) => l.trim()).length > 1;
  let summaryHtml = '';
  let altChipHtml = '';

  if (parsed.length > 1) {
    const badges = parsed.slice(0, 3).map((p) => {
      const et = ENTRY_TYPES[p.entryType] || ENTRY_TYPES.note;
      const rt = getRoomText(p.roomId, lang);
      return `<span class="type-pill" style="background:${et.bg}; color:${et.color};">${getIcon(et.iconKey)} ${escapeHtml(rt.short)}</span>`;
    }).join('');
    summaryHtml = `<span>${escapeHtml(t('destMany', lang, { n: parsed.length }))}</span> ${badges}`;
  } else {
    const single = parsed[0];
    const effectiveRoom = draft.manualPicked ? draft.roomId : single.roomId;
    const rt = getRoomText(effectiveRoom, lang);
    const et = ENTRY_TYPES[single.entryType] || ENTRY_TYPES.note;

    const lead = lang === 'en' && (draft.manualPicked || single.confidence === 'high')
      ? `<span style="font-size:var(--fs-xs); color:var(--muted);">→</span>`
      : '';

    let tail = '';
    if (lang === 'ko') {
      tail = (draft.manualPicked || single.confidence === 'high')
        ? `${withRo(rt.full)} ${t('destGo', lang)}`
        : single.confidence === 'tie' ? t('destTie', lang) : t('destLow', lang);
    } else {
      tail = (draft.manualPicked || single.confidence === 'high')
        ? ''
        : single.confidence === 'tie' ? t('destTie', lang) : t('destLow', lang);
    }

    summaryHtml = `
      ${lead}
      <span class="type-pill" style="background:${rt.bg}; color:${rt.color};">${getIcon(et.iconKey)} ${escapeHtml(rt.full)}</span>
      ${single.scheduledText ? `<span class="type-pill" style="background:#EBF2FA; color:#3F658B;">${getIcon('schedule')} ${escapeHtml(single.scheduledText)}</span>` : ''}
      ${tail ? `<span style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(tail)}</span>` : ''}`;

    if (!draft.manualPicked && single.confidence === 'tie' && single.altRoomId && single.altRoomId !== effectiveRoom) {
      const altRt = getRoomText(single.altRoomId, lang);
      altChipHtml = `<button type="button" class="dest-alt-btn" data-alt-room="${altRt.id}">${escapeHtml(altRt.full)}?</button>`;
    }
  }

  const drawerHtml = draft.manualDrawerOpen
    ? `<div class="manual-room-drawer">
         <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
           <span style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(t('manualRoomHint', lang))}</span>
           ${hasMultiLines ? `<button type="button" class="dest-change-btn" id="btn-toggle-split">${escapeHtml(draft.allowMultiSplit ? t('keepSingleBtn', lang) : t('autoSplitBtn', lang))}</button>` : ''}
         </div>
         <div class="room-row">
           ${ROOMS.map((r) => {
             const rt = getRoomText(r.id, lang);
             const active = draft.roomId === r.id;
             return `<button type="button" class="room-chip ${active ? 'active' : ''}" data-pick-room="${r.id}" style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">${escapeHtml(rt.short)}</button>`;
           }).join('')}
         </div>
       </div>`
    : '';

  return `
    <div class="dest-strip">
      <div class="dest-left">${summaryHtml}${altChipHtml}</div>
      <button type="button" class="dest-change-btn" id="btn-toggle-manual">
        ${escapeHtml(draft.manualDrawerOpen ? t('doneChangeBtn', lang) : (draft.manualPicked ? t('changeRoomBtn', lang) : t('pickRoomBtn', lang)))}
      </button>
    </div>
    ${drawerHtml}`;
}

function renderDeskCard(item, lang) {
  const rt = getRoomText(item.roomId, lang);
  const et = ENTRY_TYPES[item.entryType] || ENTRY_TYPES.note;
  const cls = ['gratitude', 'schedule', 'quote', 'idea'].includes(item.entryType) ? `type-${item.entryType}` : '';
  const pids = (item.photoIds || []).slice(0, 4);
  const longItem = isLongText(item.content);
  const isExpanded = expandedDeskIds.has(item.id);
  const keywords = longItem ? extractKeywords(item.content, 4) : [];
  const pickerOpen = openDeskRoomPickerId === item.id;

  const photosHtml = pids.length
    ? `<div class="photo-grid cnt-${pids.length}">
         ${pids.map((pid) => `<button type="button" class="note-photo-btn" data-desk-lightbox="${escapeHtml(pid)}"><img data-media-id="${escapeHtml(pid)}" alt="책상 사진" class="note-photo" loading="lazy" /></button>`).join('')}
       </div>`
    : '';

  let bodyHtml = '';
  if (item.entryType === 'todo') {
    bodyHtml = `
      <button type="button" class="todo-row" data-desk-todo="${escapeHtml(item.id)}">
        <span class="todo-box ${item.isDone ? 'done' : ''}">${item.isDone ? '✓' : ''}</span>
        <span class="note-body todo-text ${item.isDone ? 'done' : ''} ${longItem && !isExpanded ? 'desk-clamp' : ''}">${escapeHtml(item.content)}</span>
      </button>`;
  } else {
    const formatted = item.entryType === 'quote'
      ? `"${escapeHtml(item.content.replace(/^["“”'‘’]|["“”'‘’]$/g, ''))}"`
      : escapeHtml(item.content);
    bodyHtml = `<div class="note-body ${item.entryType === 'quote' ? 'is-quote' : ''} ${item.entryType === 'schedule' && item.isDone ? 'todo-text done' : ''} ${longItem && !isExpanded ? 'desk-clamp' : ''}">${formatted}</div>`;
  }

  const kwRowHtml = longItem
    ? `<div class="kw-row">
         ${keywords.map((k) => `<span class="kw-chip">#${escapeHtml(k)}</span>`).join('')}
         <button type="button" class="kw-toggle-btn" data-desk-expand="${escapeHtml(item.id)}">
           ${escapeHtml(isExpanded ? t('deskFold', lang) : t('deskExpand', lang))}
         </button>
       </div>`
    : '';

  const compactPreviewHtml = longItem && item.compactOnMove
    ? `<div class="compact-preview-box">
         <strong>${escapeHtml(t('deskCompactPreview', lang))}:</strong> ${escapeHtml(buildKeywordSummary(item.content, lang))}
       </div>`
    : '';

  const schedBadge = item.scheduledText
    ? `<span class="type-pill" style="background:${item.isDone ? '#EDF5EF' : '#EBF2FA'}; color:${item.isDone ? '#3D624E' : '#3F658B'};">${getIcon('schedule')} ${escapeHtml(item.scheduledText)}${item.isDone ? ' · ✓' : ''}</span>`
    : '';

  const pickerHtml = pickerOpen
    ? `<div class="room-row" style="margin-top:2px;">
         ${ROOMS.map((r) => {
           const rtxt = getRoomText(r.id, lang);
           const active = item.roomId === r.id;
           return `<button type="button" class="room-chip ${active ? 'active' : ''}" data-desk-set-room="${escapeHtml(item.id)}" data-room="${r.id}" style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">${escapeHtml(rtxt.short)}</button>`;
         }).join('')}
       </div>`
    : '';

  return `
    <article class="card note-card ${cls}">
      <div class="note-top">
        <div class="pill-group">
          <button type="button" class="desk-room-btn" data-desk-room-toggle="${escapeHtml(item.id)}" style="background:${rt.bg}; color:${rt.color};">
            <span>${escapeHtml(rt.full)}</span>
            <span style="font-size:11px; opacity:0.75;">▾</span>
          </button>
          ${item.entryType !== 'note' ? `<span class="type-pill" style="background:${et.bg}; color:${et.color};">${getIcon(et.iconKey)} ${escapeHtml(et[lang] || et.ko)}</span>` : ''}
          ${schedBadge}
        </div>
        <span class="note-date">${formatDate(item.createdAt, lang)}</span>
      </div>
      ${pickerHtml}
      ${photosHtml}
      ${bodyHtml}
      ${kwRowHtml}
      ${compactPreviewHtml}
      <div class="note-footer">
        <span style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(item.habitLabel || '')}</span>
        <div class="note-actions">
          ${item.entryType === 'schedule' ? `<button type="button" class="act-chip ${item.isDone ? 'done-on' : ''}" data-desk-todo="${escapeHtml(item.id)}">${getIcon('check')} ${escapeHtml(item.isDone ? t('actDoneOn', lang) : t('actDone', lang))}</button>` : ''}
          ${longItem ? `<button type="button" class="act-chip ${item.compactOnMove ? 'on' : ''}" data-desk-compact="${escapeHtml(item.id)}">${getIcon('spark')} ${escapeHtml(item.compactOnMove ? t('deskCompactOn', lang) : t('deskCompactOff', lang))}</button>` : ''}
          <button type="button" class="act-chip" data-desk-edit="${escapeHtml(item.id)}">${getIcon('edit')} ${escapeHtml(t('actEdit', lang))}</button>
          <button type="button" class="act-chip del" data-desk-del="${escapeHtml(item.id)}">${getIcon('trash')}</button>
        </div>
      </div>
    </article>`;
}

export function renderMemoTab(container, { openSettings }) {
  const state = store.getState();
  const { lang, learnedMap, deskNotes } = state;
  const todayRoomNotes = getTodayNotes(state.notes);
  const schedCount = state.notes.filter((n) => n.entryType === 'schedule' && !n.isDone).length;
  const todoCount = state.notes.filter((n) => n.entryType === 'todo' && !n.isDone).length;
  const habits = DEFAULT_HABITS[lang] || DEFAULT_HABITS.ko;

  const todayLabel = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR', {
    month: 'long', day: 'numeric', weekday: 'long',
  });

  container.innerHTML = `
    <header class="topbar">
      <div class="brand-wrap">
        <div class="brand-avatar-box"><img src="${ASSETS.icon}" alt="층층이" class="brand-avatar" id="brand-avatar-img" /></div>
        <div>
          <div class="brand-title">${escapeHtml(t('brand', lang))}</div>
          <div class="brand-sub">${escapeHtml(t('brandSub', lang))}</div>
        </div>
      </div>
      <div class="topbar-actions">
        <button type="button" class="goal-pill-btn" id="btn-open-goal">${ICONS.target}<span>${escapeHtml(t('goalBtn', lang))}</span></button>
        <button type="button" class="icon-btn" id="btn-open-search" aria-label="검색">${ICONS.search}</button>
        <button type="button" class="icon-btn" id="btn-open-settings" aria-label="설정">${ICONS.settings}</button>
      </div>
    </header>

    <div class="page-pad">
      <div class="greeting-line">
        <span class="greeting-date">${escapeHtml(todayLabel)}</span>
        <span class="greeting-mood">${escapeHtml(t(getMoodKey(), lang))}</span>
      </div>

      ${schedCount || todoCount ? `
        <button type="button" class="status-strip" id="btn-open-upcoming">
          <span class="strip-main">${getIcon('schedule')} ${escapeHtml(t('upcomingBar', lang, { s: schedCount, t: todoCount }))}</span>
          <span style="font-size:20px; color:var(--muted);">›</span>
        </button>` : ''}

      <section class="canvas-card">
        <textarea id="lobby-textarea" class="memo-textarea" placeholder="${escapeHtml(t('lobbyPlaceholder', lang))}">${escapeHtml(draft.text)}</textarea>

        <div id="dest-preview-slot">${buildDestStripHtml(draft.text, learnedMap, lang)}</div>

        ${draft.selectedHabit ? `
          <div class="active-habit-bar">
            <span style="display:inline-flex; align-items:center; gap:6px;">${getIcon('habit')} ${escapeHtml(t('selectedHabit', lang))}: ${escapeHtml(draft.selectedHabit)}</span>
            <button type="button" id="btn-clear-habit" style="padding:2px 8px;">✕</button>
          </div>` : ''}

        ${draft.photoIds.length ? `
          <div class="attach-preview">
            ${draft.photoIds.map((pid, i) => `
              <div class="attach-thumb-wrap">
                <img data-media-id="${escapeHtml(pid)}" class="attach-thumb" alt="첨부 ${i + 1}" />
                <button type="button" class="attach-remove" data-rm-photo="${i}">✕</button>
              </div>`).join('')}
          </div>` : ''}

        ${draft.habitBarOpen ? `
          <div class="habit-drawer">
            ${habits.map((h) => `<button type="button" class="habit-chip ${draft.selectedHabit === h ? 'active' : ''}" data-habit="${escapeHtml(h)}">${escapeHtml(h)}</button>`).join('')}
          </div>` : ''}

        <div class="action-row">
          <div class="left-tools">
            <input type="file" id="lobby-photo-input" accept="image/*" multiple hidden />
            <button type="button" class="soft-tool-btn" id="btn-lobby-photo">${getIcon('photo')}<span>${escapeHtml(t('toolPhoto', lang))}</span></button>
            <button type="button" class="soft-tool-btn ${draft.habitBarOpen ? 'active' : ''}" id="btn-lobby-habit">${getIcon('habit')}<span>${escapeHtml(t('toolHabit', lang))}</span></button>
            <button type="button" class="soft-tool-btn" id="btn-open-inbox">${getIcon('inbox')}<span>${escapeHtml(t('toolInbox', lang))}</span>${state.inboxCandidates.length ? '<span class="dot-badge"></span>' : ''}</button>
          </div>
          <button type="button" class="save-btn" id="btn-lobby-save">${escapeHtml(t('save', lang))}</button>
        </div>
      </section>

      <section class="desk-section" id="desk-section">
        <div class="desk-head">
          <span class="desk-title">${getIcon('note')} ${escapeHtml(t('deskTitle', lang, { n: deskNotes.length }))}</span>
          <span class="desk-sub">${escapeHtml(t('deskSub', lang))}</span>
        </div>

        ${!deskNotes.length
          ? `<div class="desk-empty">${renderMascot('lobby')}${escapeHtml(t('deskEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
          : `
            ${deskNotes.map((item) => renderDeskCard(item, lang)).join('')}
            <button type="button" class="desk-wrap-btn" id="btn-open-wrap-modal">
              ${ICONS.telescope}
              <span>${escapeHtml(t('deskWrapBtn', lang, { n: deskNotes.length }))}</span>
            </button>`}
      </section>

      ${todayRoomNotes.length ? `
        <button type="button" class="today-bar" id="btn-open-today">
          <span>${escapeHtml(t('todayRoomBar', lang, { n: todayRoomNotes.length }))}</span>
          <span style="font-size:20px; color:var(--muted);">›</span>
        </button>` : ''}
    </div>
  `;

  hydrateMediaIn(container);

  const textarea = container.querySelector('#lobby-textarea');
  const destSlot = container.querySelector('#dest-preview-slot');

  container.querySelector('#brand-avatar-img')?.addEventListener('error', (e) => { e.target.parentElement.style.display = 'none'; });
  container.querySelector('#btn-open-goal')?.addEventListener('click', openGoalSheet);
  container.querySelector('#btn-open-search')?.addEventListener('click', openSearchSheet);
  container.querySelector('#btn-open-settings')?.addEventListener('click', openSettings);
  container.querySelector('#btn-open-inbox')?.addEventListener('click', openPhotoCuratorModal);
  container.querySelector('#btn-open-upcoming')?.addEventListener('click', openTodaySheet);
  container.querySelector('#btn-open-today')?.addEventListener('click', openTodaySheet);
  container.querySelector('#btn-open-wrap-modal')?.addEventListener('click', () => {
    textarea?.blur();
    openWrapUpModal();
  });

  function refreshDest() {
    if (!destSlot) return;
    const parsed = parseSmartInput(draft.text, learnedMap, draft.allowMultiSplit);
    if (!draft.manualPicked && parsed.length) draft.roomId = parsed[0].roomId;
    destSlot.innerHTML = buildDestStripHtml(draft.text, learnedMap, lang);

    destSlot.querySelector('#btn-toggle-manual')?.addEventListener('click', () => {
      draft.manualDrawerOpen = !draft.manualDrawerOpen;
      refreshDest();
    });
    destSlot.querySelector('#btn-toggle-split')?.addEventListener('click', () => {
      draft.allowMultiSplit = !draft.allowMultiSplit;
      refreshDest();
    });
    destSlot.querySelectorAll('[data-alt-room]').forEach((b) =>
      b.addEventListener('click', () => {
        draft.roomId = b.dataset.altRoom;
        draft.manualPicked = true;
        refreshDest();
      })
    );
    destSlot.querySelectorAll('[data-pick-room]').forEach((b) =>
      b.addEventListener('click', () => {
        draft.roomId = b.dataset.pickRoom;
        draft.manualPicked = true;
        draft.allowMultiSplit = false;
        refreshDest();
      })
    );
  }

  refreshDest();

  textarea?.addEventListener('input', (e) => {
    draft.text = e.target.value;
    draftStorage.save(draft.text);
    if (!draft.text.trim()) {
      draft.manualPicked = false;
      draft.allowMultiSplit = true;
    }
    refreshDest();
  });

  container.querySelector('#btn-lobby-habit')?.addEventListener('click', () => {
    draft.habitBarOpen = !draft.habitBarOpen;
    renderMemoTab(container, { openSettings });
  });
  container.querySelector('#btn-clear-habit')?.addEventListener('click', () => {
    draft.selectedHabit = '';
    renderMemoTab(container, { openSettings });
  });
  container.querySelectorAll('[data-habit]').forEach((b) =>
    b.addEventListener('click', () => {
      draft.selectedHabit = draft.selectedHabit === b.dataset.habit ? '' : b.dataset.habit;
      renderMemoTab(container, { openSettings });
    })
  );

  const photoInput = container.querySelector('#lobby-photo-input');
  container.querySelector('#btn-lobby-photo')?.addEventListener('click', () => photoInput?.click());
  photoInput?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (!files.length) return;
    const remain = Math.max(0, 4 - draft.photoIds.length);
    if (!remain) {
      showToast(lang === 'en' ? 'Up to 4 photos per note.' : '사진은 한 번에 4장까지 담을 수 있어요.');
      return;
    }
    showToast(lang === 'en' ? 'Compressing photos...' : '사진을 가볍게 담는 중...', { iconKey: 'photo' });
    for (const file of files.slice(0, remain)) {
      try {
        const blob = await compressImageToBlob(file, 960, 0.72);
        const pid = await mediaStore.putBlob(blob);
        draft.photoIds.push(pid);
      } catch { /* skip */ }
    }
    renderMemoTab(container, { openSettings });
  });

  container.querySelectorAll('[data-rm-photo]').forEach((b) =>
    b.addEventListener('click', async () => {
      const idx = Number(b.dataset.rmPhoto);
      const [removed] = draft.photoIds.splice(idx, 1);
      if (removed) await mediaStore.removeIds([removed]);
      renderMemoTab(container, { openSettings });
    })
  );

  // 오늘의 책상에 올리기
  container.querySelector('#btn-lobby-save')?.addEventListener('click', () => {
    const trimmed = draft.text.trim();
    if (!trimmed && !draft.photoIds.length && !draft.selectedHabit) {
      showToast(t('emptyInput', lang));
      textarea?.focus();
      return;
    }

    const parsedItems = trimmed
      ? parseSmartInput(trimmed, learnedMap, draft.allowMultiSplit)
      : [{ content: draft.selectedHabit ? `${draft.selectedHabit}${lang === 'en' ? ' done' : ' 완료'}` : (lang === 'en' ? 'Photo note' : '사진 기록'), roomId: draft.roomId, entryType: 'note', scheduledText: '', isDone: false }];

    const payloads = parsedItems.map((p, idx) => ({
      content: p.content,
      roomId: parsedItems.length === 1 && draft.manualPicked ? draft.roomId : p.roomId,
      photoIds: idx === 0 ? [...draft.photoIds] : [],
      manualChanged: parsedItems.length === 1 && draft.manualPicked,
      habitLabel: idx === 0 ? draft.selectedHabit : '',
      entryType: p.entryType,
      scheduledText: p.scheduledText,
      isDone: p.isDone,
    }));

    textarea?.blur();

    draft.text = '';
    draft.photoIds = [];
    draft.selectedHabit = '';
    draft.habitBarOpen = false;
    draft.manualPicked = false;
    draft.manualDrawerOpen = false;
    draft.allowMultiSplit = true;
    draft.roomId = 'daily';
    draftStorage.clear();

    const created = store.addDeskNotesBatch(payloads);
    if (!created.length) return;

    showToast(
      created.length === 1 ? t('deskAddedOne', lang) : t('deskAddedMany', lang, { n: created.length }),
      { iconKey: 'note', duration: 2200 }
    );
  });

  // 오늘의 책상 카드 인터랙션
  const deskSlot = container.querySelector('#desk-section');
  deskSlot?.querySelectorAll('[data-desk-lightbox]').forEach((b) =>
    b.addEventListener('click', () => openLightbox(b.dataset.deskLightbox))
  );
  deskSlot?.querySelectorAll('[data-desk-room-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.deskRoomToggle;
      openDeskRoomPickerId = openDeskRoomPickerId === id ? null : id;
      renderMemoTab(container, { openSettings });
    })
  );
  deskSlot?.querySelectorAll('[data-desk-set-room]').forEach((b) =>
    b.addEventListener('click', () => {
      textarea?.blur();
      openDeskRoomPickerId = null;
      store.updateDeskNote(b.dataset.deskSetRoom, { roomId: b.dataset.room });
    })
  );
  deskSlot?.querySelectorAll('[data-desk-todo]').forEach((b) =>
    b.addEventListener('click', () => {
      textarea?.blur();
      store.toggleDeskTodo(b.dataset.deskTodo);
    })
  );
  deskSlot?.querySelectorAll('[data-desk-expand]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.deskExpand;
      if (expandedDeskIds.has(id)) expandedDeskIds.delete(id);
      else expandedDeskIds.add(id);
      renderMemoTab(container, { openSettings });
    })
  );
  deskSlot?.querySelectorAll('[data-desk-compact]').forEach((b) =>
    b.addEventListener('click', () => {
      textarea?.blur();
      store.toggleDeskCompact(b.dataset.deskCompact);
    })
  );
  deskSlot?.querySelectorAll('[data-desk-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      textarea?.blur();
      const target = store.getState().deskNotes.find((n) => n.id === b.dataset.deskEdit);
      if (target) openEditNoteModal(target, null, { isDesk: true });
    })
  );
  deskSlot?.querySelectorAll('[data-desk-del]').forEach((b) =>
    b.addEventListener('click', () => {
      textarea?.blur();
      if (window.confirm(t('deleteConfirm', lang))) {
        store.deleteDeskNote(b.dataset.deskDel);
      }
    })
  );
}
