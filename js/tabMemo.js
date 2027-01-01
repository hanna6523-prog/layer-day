import {
  ROOMS, ASSETS, ENTRY_TYPES, DEFAULT_HABITS, ICONS, getIcon,
  getRoomText, t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js';
import { parseSmartInput } from './classifier.js';
import { matchHangul } from './hangul.js';
import { store, compressImage } from './storage.js';
import { openPhotoCuratorModal } from './photoCurator.js';

const draft = {
  text: '', roomId: 'daily', manualPicked: false, manualDrawerOpen: false,
  allowMultiSplit: true, photos: [], habitBarOpen: false, selectedHabit: '',
};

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

function renderCardHtml(item, lang) {
  const rt = getRoomText(item.roomId, lang);
  const et = ENTRY_TYPES[item.entryType] || ENTRY_TYPES.note;
  const cls = ['gratitude', 'schedule', 'quote', 'idea'].includes(item.entryType) ? `type-${item.entryType}` : '';
  const body = item.entryType === 'todo'
    ? `<button type="button" class="todo-row" data-toggle-todo="${escapeHtml(item.id)}">
         <span class="todo-box ${item.isDone ? 'done' : ''}">${item.isDone ? '✓' : ''}</span>
         <span class="note-body todo-text ${item.isDone ? 'done' : ''}">${escapeHtml(item.content)}</span>
       </button>`
    : `<div class="note-body ${item.entryType === 'quote' ? 'is-quote' : ''}">${item.entryType === 'quote' ? `"${escapeHtml(item.content.replace(/^["']|["']$/g, ''))}"` : escapeHtml(item.content)}</div>`;

  return `
    <article class="card note-card ${cls}">
      <div class="note-top">
        <div class="pill-group">
          <span class="room-pill" style="background:${rt.bg}; color:${rt.color};">${escapeHtml(rt.full)}</span>
          ${item.entryType !== 'note' ? `<span class="type-pill" style="background:${et.bg}; color:${et.color};">${getIcon(et.iconKey)} ${escapeHtml(et[lang] || et.ko)}${item.scheduledText ? ` · ${escapeHtml(item.scheduledText)}` : ''}</span>` : ''}
        </div>
        <span class="note-date">${formatDate(item.createdAt, lang)}</span>
      </div>
      ${item.photos?.[0] ? `<img src="${item.photos[0]}" class="note-photo" alt="기록 사진" />` : ''}
      ${body}
      <div class="note-footer">
        <span style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(item.habitLabel || '')}</span>
        <div class="note-actions">
          <button type="button" class="act-chip ${item.isPinned ? 'on' : ''}" data-pin="${escapeHtml(item.id)}">${getIcon('pin')} ${escapeHtml(item.isPinned ? t('actUnpin', lang) : t('actPin', lang))}</button>
          <button type="button" class="act-chip ${item.isHighlight ? 'star-on' : ''}" data-star="${escapeHtml(item.id)}">${getIcon('highlight')} ${escapeHtml(item.isHighlight ? t('actStarOn', lang) : t('actStar', lang))}</button>
          <button type="button" class="act-chip" data-edit="${escapeHtml(item.id)}">${getIcon('edit')} ${escapeHtml(t('actEdit', lang))}</button>
          <button type="button" class="act-chip del" data-del="${escapeHtml(item.id)}">${getIcon('trash')}</button>
        </div>
      </div>
    </article>`;
}

function openEditModal(note, onAfterSave) {
  const { lang } = store.getState();
  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${getIcon('edit')} ${escapeHtml(t('editTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <textarea id="edit-note-content" class="text-input" rows="5" style="line-height:1.68;">${escapeHtml(note.content)}</textarea>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <select id="edit-note-room" class="text-input">
            ${ROOMS.map((r) => `<option value="${r.id}" ${note.roomId === r.id ? 'selected' : ''}>${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
          </select>
          <select id="edit-note-type" class="text-input">
            ${Object.entries(ENTRY_TYPES).map(([k, v]) => `<option value="${k}" ${note.entryType === k ? 'selected' : ''}>${escapeHtml(v[lang] || v.ko)}</option>`).join('')}
          </select>
        </div>
        <input type="text" id="edit-note-schedule" class="text-input" value="${escapeHtml(note.scheduledText || '')}" placeholder="${lang === 'en' ? 'Schedule time (optional, e.g. Fri 3pm)' : '일정 날짜·시간 (선택, 예: 내일 오후 3시)'}" />
        <button type="button" class="primary-btn" id="btn-save-edit">${escapeHtml(t('saveSimple', lang))}</button>
      </div>
    </div>`,
    {
      onMount(root) {
        root.querySelector('#btn-save-edit')?.addEventListener('click', () => {
          const content = root.querySelector('#edit-note-content')?.value.trim();
          if (!content) { showToast(t('emptyInput', lang)); return; }
          const roomId = root.querySelector('#edit-note-room')?.value || note.roomId;
          const entryType = root.querySelector('#edit-note-type')?.value || 'note';
          const scheduledText = root.querySelector('#edit-note-schedule')?.value.trim() || '';
          store.updateNote(note.id, { content, roomId, entryType, scheduledText });
          showToast(t('editSaved', lang), { iconKey: 'lamp' });
          if (typeof onAfterSave === 'function') onAfterSave(); else closeModal();
        });
      },
    }
  );
}

function bindCardActions(scopeEl, refreshFn, lang) {
  scopeEl.querySelectorAll('[data-toggle-todo]').forEach((b) => b.addEventListener('click', () => { store.toggleTodo(b.dataset.toggleTodo); refreshFn(); }));
  scopeEl.querySelectorAll('[data-pin]').forEach((b) => b.addEventListener('click', () => { store.togglePin(b.dataset.pin); refreshFn(); }));
  scopeEl.querySelectorAll('[data-star]').forEach((b) => b.addEventListener('click', () => { store.toggleHighlight(b.dataset.star); refreshFn(); }));
  scopeEl.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
    const target = store.getState().notes.find((n) => n.id === b.dataset.edit);
    if (target) openEditModal(target, refreshFn);
  }));
  scopeEl.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    if (window.confirm(t('deleteConfirm', lang))) { store.deleteNote(b.dataset.del); refreshFn(); }
  }));
}

function openTodaySheet() {
  const { notes, lang } = store.getState();
  const todayNotes = getTodayNotes(notes);
  const plans = [...notes.filter((n) => n.entryType === 'schedule').slice(0, 6), ...notes.filter((n) => n.entryType === 'todo' && !n.isDone).slice(0, 8)];
  const todayOnly = todayNotes.filter((n) => !plans.some((p) => p.id === n.id));

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('todayTitle', lang, { n: todayNotes.length }))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body" id="today-sheet-body">
        ${plans.length ? `<div style="font-size:var(--fs-sm); font-weight:800; color:var(--ink-2); display:flex; align-items:center; gap:6px;">${getIcon('schedule')} ${escapeHtml(t('upcomingSection', lang))}</div>${plans.map((n) => renderCardHtml(n, lang)).join('')}<div class="divider"></div>` : ''}
        ${!todayOnly.length && !plans.length ? `<div class="empty-card">${escapeHtml(t('todayEmpty', lang)).replace(/\n/g, '<br/>')}</div>` : todayOnly.map((n) => renderCardHtml(n, lang)).join('')}
      </div>
    </div>`,
    { onMount(root) { bindCardActions(root, openTodaySheet, lang); } }
  );
}

function openGoalSheet() {
  const { goals, notes, lang } = store.getState();
  const goalsHtml = !goals.length
    ? `<div class="empty-card">${escapeHtml(t('goalEmpty', lang))}</div>`
    : goals.map((g) => {
        const rt = getRoomText(g.roomId, lang);
        const current = notes.filter((n) => n.roomId === g.roomId).length;
        const pct = Math.min(100, Math.round((current / Math.max(1, g.targetPerMonth)) * 100));
        return `
          <div class="card">
            <div class="note-top" style="margin-bottom:6px;">
              <span class="room-pill" style="background:${rt.bg}; color:${rt.color};">${escapeHtml(t('goalLinked', lang, { room: rt.full }))}</span>
              <button type="button" class="close-btn" style="font-size:var(--fs-xs);" data-del-goal="${escapeHtml(g.id)}">${escapeHtml(t('delete', lang))}</button>
            </div>
            <strong style="font-size:var(--fs-body);">${escapeHtml(g.title)}</strong>
            <div style="font-size:var(--fs-xs); color:var(--muted); margin-top:4px;">${escapeHtml(t('goalProgress', lang, { c: current, m: g.targetPerMonth, p: pct }))}</div>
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
        <div class="card" style="display:flex; flex-direction:column; gap:10px; background:#FAF7F2;">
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
        root.querySelectorAll('[data-goal-preset]').forEach((b) => b.addEventListener('click', () => {
          if (targetInput) targetInput.value = b.dataset.goalPreset;
        }));
        root.querySelectorAll('[data-del-goal]').forEach((b) => b.addEventListener('click', () => {
          store.deleteGoal(b.dataset.delGoal); openGoalSheet();
        }));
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
  const { notes, lang } = store.getState();
  const buildList = (q) => {
    const filtered = q.trim()
      ? notes.filter((n) => {
          const rt = getRoomText(n.roomId, lang);
          const et = ENTRY_TYPES[n.entryType] || ENTRY_TYPES.note;
          return matchHangul(n.content, q) || matchHangul(rt.name, q) || matchHangul(et[lang] || et.ko, q) || matchHangul(n.scheduledText || '', q);
        })
      : notes.slice(0, 14);
    return filtered.length ? filtered.map((n) => renderCardHtml(n, lang)).join('') : `<div class="empty-card">${escapeHtml(t('searchEmpty', lang)).replace(/\n/g, '<br/>')}</div>`;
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
        const rerender = () => { if (!box) return; box.innerHTML = buildList(input?.value || ''); bindCardActions(box, rerender, lang); };
        input?.focus();
        bindCardActions(box, rerender, lang);
        input?.addEventListener('input', rerender);
      },
    }
  );
}

function buildDestStripHtml(text, learnedMap, lang) {
  const parsed = parseSmartInput(text, learnedMap, draft.allowMultiSplit);
  if (!parsed.length) return '';

  const hasMultiLines = text.trim().split(/\r?\n/).filter((l) => l.trim()).length > 1;
  let summaryHtml = '';

  if (parsed.length > 1) {
    const badges = parsed.slice(0, 3).map((p) => {
      const et = ENTRY_TYPES[p.entryType] || ENTRY_TYPES.note;
      const rt = getRoomText(p.roomId, lang);
      return `<span class="type-pill" style="background:${et.bg}; color:${et.color};">${getIcon(et.iconKey)} ${escapeHtml(rt.short)}</span>`;
    }).join('');
    summaryHtml = `<span>${escapeHtml(t('destAutoMany', lang, { n: parsed.length }))}</span> ${badges}`;
  } else {
    const single = parsed[0];
    const rt = getRoomText(draft.manualPicked ? draft.roomId : single.roomId, lang);
    const et = ENTRY_TYPES[single.entryType] || ENTRY_TYPES.note;
    summaryHtml = `
      <span class="type-pill" style="background:${rt.bg}; color:${rt.color};">${getIcon(et.iconKey)} ${escapeHtml(rt.full)}</span>
      ${single.scheduledText ? `<span class="type-pill" style="background:#EBF2FA; color:#3F658B;">${getIcon('schedule')} ${escapeHtml(single.scheduledText)}</span>` : ''}
      <span style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(t('destAutoOne', lang, { room: '' }).replace('으로', '').trim() || '')}</span>`;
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
      <div class="dest-left">${summaryHtml}</div>
      <button type="button" class="dest-change-btn" id="btn-toggle-manual">${escapeHtml(draft.manualDrawerOpen ? t('doneChangeBtn', lang) : t('changeRoomBtn', lang))}</button>
    </div>
    ${drawerHtml}`;
}

export function renderMemoTab(container, { openSettings }) {
  const state = store.getState();
  const { lang, learnedMap } = state;
  const todayNotes = getTodayNotes(state.notes);
  const schedCount = state.notes.filter((n) => n.entryType === 'schedule').length;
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
        <button type="button" class="lang-btn" id="btn-toggle-lang">${escapeHtml(t('langSwitch', lang))}</button>
        <button type="button" class="icon-btn" id="btn-open-goal" aria-label="목표">${ICONS.target}</button>
        <button type="button" class="icon-btn" id="btn-open-search" aria-label="검색">${ICONS.search}</button>
        <button type="button" class="icon-btn" id="btn-open-settings" aria-label="설정">${ICONS.settings}</button>
      </div>
    </header>

    <div class="page-pad screen-full">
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

        ${draft.photos.length ? `
          <div class="attach-preview">
            ${draft.photos.map((uri, i) => `<div class="attach-thumb-wrap"><img src="${uri}" class="attach-thumb" alt="첨부 ${i + 1}" /><button type="button" class="attach-remove" data-rm-photo="${i}">✕</button></div>`).join('')}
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

      <button type="button" class="today-bar" id="btn-open-today">
        <span>${escapeHtml(t('todayBar', lang, { n: todayNotes.length }))}</span>
        <span style="font-size:20px; color:var(--muted);">›</span>
      </button>
    </div>
  `;

  container.querySelector('#brand-avatar-img')?.addEventListener('error', (e) => { e.target.parentElement.style.display = 'none'; });
  container.querySelector('#btn-toggle-lang')?.addEventListener('click', () => store.toggleLang());
  container.querySelector('#btn-open-goal')?.addEventListener('click', openGoalSheet);
  container.querySelector('#btn-open-search')?.addEventListener('click', openSearchSheet);
  container.querySelector('#btn-open-settings')?.addEventListener('click', openSettings);
  container.querySelector('#btn-open-inbox')?.addEventListener('click', openPhotoCuratorModal);
  container.querySelector('#btn-open-upcoming')?.addEventListener('click', openTodaySheet);
  container.querySelector('#btn-open-today')?.addEventListener('click', openTodaySheet);

  const textarea = container.querySelector('#lobby-textarea');
  const destSlot = container.querySelector('#dest-preview-slot');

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
    destSlot.querySelectorAll('[data-pick-room]').forEach((b) => b.addEventListener('click', () => {
      draft.roomId = b.dataset.pickRoom;
      draft.manualPicked = true;
      draft.allowMultiSplit = false;
      refreshDest();
    }));
  }

  refreshDest();
  textarea?.addEventListener('input', (e) => { draft.text = e.target.value; refreshDest(); });

  container.querySelector('#btn-lobby-habit')?.addEventListener('click', () => { draft.habitBarOpen = !draft.habitBarOpen; renderMemoTab(container, { openSettings }); });
  container.querySelector('#btn-clear-habit')?.addEventListener('click', () => { draft.selectedHabit = ''; renderMemoTab(container, { openSettings }); });
  container.querySelectorAll('[data-habit]').forEach((b) => b.addEventListener('click', () => {
    draft.selectedHabit = draft.selectedHabit === b.dataset.habit ? '' : b.dataset.habit;
    renderMemoTab(container, { openSettings });
  }));

  const photoInput = container.querySelector('#lobby-photo-input');
  container.querySelector('#btn-lobby-photo')?.addEventListener('click', () => photoInput?.click());
  photoInput?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (!files.length) return;
    showToast(lang === 'en' ? 'Attaching photos...' : '사진을 가볍게 담는 중...', { iconKey: 'photo' });
    for (const file of files.slice(0, 4)) {
      try { draft.photos.push(await compressImage(file, 850, 0.68)); } catch { /* skip */ }
    }
    renderMemoTab(container, { openSettings });
  });
  container.querySelectorAll('[data-rm-photo]').forEach((b) => b.addEventListener('click', () => {
    draft.photos.splice(Number(b.dataset.rmPhoto), 1);
    renderMemoTab(container, { openSettings });
  }));

  container.querySelector('#btn-lobby-save')?.addEventListener('click', () => {
    const trimmed = draft.text.trim();
    if (!trimmed && !draft.photos.length && !draft.selectedHabit) {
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
      photos: idx === 0 ? [...draft.photos] : [],
      manualChanged: parsedItems.length === 1 && draft.manualPicked,
      habitLabel: idx === 0 ? draft.selectedHabit : '',
      entryType: p.entryType, scheduledText: p.scheduledText, isDone: p.isDone,
    }));

    // 저장 직전 draft 초기화 (리렌더 시 깨끗한 빈 종이 유지)
    draft.text = ''; draft.photos = []; draft.selectedHabit = '';
    draft.habitBarOpen = false; draft.manualPicked = false; draft.manualDrawerOpen = false;
    draft.allowMultiSplit = true; draft.roomId = 'daily';

    const created = store.addNotesBatch(payloads);
    if (created.length === 1) {
      const savedNote = created[0];
      showToast(t('savedReceiptOne', lang, { room: getRoomText(savedNote.roomId, lang).full }), {
        iconKey: 'lamp',
        actionLabel: t('changeAfterSave', lang),
        duration: 4200,
        onAction: () => {
          const latest = store.getState().notes.find((n) => n.id === savedNote.id);
          if (latest) openEditModal(latest);
        },
      });
    } else {
      showToast(t('savedReceiptMany', lang, { n: created.length }), {
        iconKey: 'lamp', actionLabel: t('viewAfterSave', lang), duration: 4200, onAction: openTodaySheet,
      });
    }
  });
}
