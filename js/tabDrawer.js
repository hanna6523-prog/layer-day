import {
  ROOMS, ROOM_FILTERS, ASSETS, ENTRY_TYPES, getIcon,
  getRoomText, t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js';
import { parseLine } from './classifier.js';
import { store } from './storage.js';

let activeRoomId = null;
let activeFilter = 'all';

const FLOOR_ZONES = [
  { id: 'rooftop',  top: '11%', height: '12%' },
  { id: 'thought',  top: '24%', height: '13%' },
  { id: 'workshop', top: '38%', height: '14%' },
  { id: 'study',    top: '53%', height: '14%' },
  { id: 'talk',     top: '68%', height: '13%' },
  { id: 'daily',    top: '82%', height: '14%' },
];

export function resetHouseView() { activeRoomId = null; activeFilter = 'all'; }

function openRoomWriteModal(roomId, presetText = '') {
  const { lang, learnedMap } = store.getState();
  const rt = getRoomText(roomId, lang);

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('roomWriteTitle', lang, { room: rt.full }))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <textarea id="room-quick-input" class="text-input" rows="6" placeholder="${escapeHtml(rt.sub)}..." style="line-height:1.7;">${escapeHtml(presetText)}</textarea>
      <button type="button" class="primary-btn" id="btn-room-quick-save">${escapeHtml(t('saveSimple', lang))}</button>
    </div>`,
    {
      onMount(root) {
        const input = root.querySelector('#room-quick-input');
        input?.focus();
        if (input && presetText) input.setSelectionRange(presetText.length, presetText.length);
        root.querySelector('#btn-room-quick-save')?.addEventListener('click', () => {
          const val = input?.value.trim();
          if (!val) { showToast(t('emptyInput', lang)); return; }
          const parsed = parseLine(val, learnedMap);
          store.addNote({ content: parsed.content, roomId, entryType: parsed.entryType, scheduledText: parsed.scheduledText, isDone: parsed.isDone });
          showToast(t('savedReceiptOne', lang, { room: rt.full }), { iconKey: 'lamp' });
          closeModal();
        });
      },
    }
  );
}

function openRoomEditModal(note) {
  const { lang } = store.getState();
  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${getIcon('edit')} ${escapeHtml(t('editTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <textarea id="room-edit-content" class="text-input" rows="5" style="line-height:1.68;">${escapeHtml(note.content)}</textarea>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <select id="room-edit-room" class="text-input">
            ${ROOMS.map((r) => `<option value="${r.id}" ${note.roomId === r.id ? 'selected' : ''}>${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
          </select>
          <select id="room-edit-type" class="text-input">
            ${Object.entries(ENTRY_TYPES).map(([k, v]) => `<option value="${k}" ${note.entryType === k ? 'selected' : ''}>${escapeHtml(v[lang] || v.ko)}</option>`).join('')}
          </select>
        </div>
        <input type="text" id="room-edit-schedule" class="text-input" value="${escapeHtml(note.scheduledText || '')}" placeholder="${lang === 'en' ? 'Schedule time (optional)' : '일정 날짜·시간 (선택)'}" />
        <button type="button" class="primary-btn" id="btn-room-edit-save">${escapeHtml(t('saveSimple', lang))}</button>
      </div>
    </div>`,
    {
      onMount(root) {
        root.querySelector('#btn-room-edit-save')?.addEventListener('click', () => {
          const content = root.querySelector('#room-edit-content')?.value.trim();
          if (!content) { showToast(t('emptyInput', lang)); return; }
          store.updateNote(note.id, {
            content,
            roomId: root.querySelector('#room-edit-room')?.value || note.roomId,
            entryType: root.querySelector('#room-edit-type')?.value || 'note',
            scheduledText: root.querySelector('#room-edit-schedule')?.value.trim() || '',
          });
          showToast(t('editSaved', lang), { iconKey: 'lamp' });
          closeModal();
        });
      },
    }
  );
}

function renderRoomNoteCard(item, lang) {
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
      ${item.entryType !== 'note' || item.scheduledText ? `
        <div class="pill-group">
          <span class="type-pill" style="background:${et.bg}; color:${et.color};">
            ${getIcon(et.iconKey)} ${escapeHtml(et[lang] || et.ko)}${item.scheduledText ? ` · ${escapeHtml(item.scheduledText)}` : ''}
          </span>
        </div>` : ''}
      ${item.photos?.[0] ? `<img src="${item.photos[0]}" class="note-photo" alt="기록 사진" />` : ''}
      ${body}
      <div class="note-footer">
        <span class="note-date">${formatDate(item.createdAt, lang)}${item.habitLabel ? ` · ${escapeHtml(item.habitLabel)}` : ''}</span>
        <div class="note-actions">
          <button type="button" class="act-chip ${item.isPinned ? 'on' : ''}" data-pin="${escapeHtml(item.id)}">${getIcon('pin')} ${escapeHtml(item.isPinned ? t('actUnpin', lang) : t('actPin', lang))}</button>
          <button type="button" class="act-chip ${item.isHighlight ? 'star-on' : ''}" data-star="${escapeHtml(item.id)}">${getIcon('highlight')} ${escapeHtml(item.isHighlight ? t('actStarOn', lang) : t('actStar', lang))}</button>
          <button type="button" class="act-chip" data-edit="${escapeHtml(item.id)}">${getIcon('edit')} ${escapeHtml(t('actEdit', lang))}</button>
          <button type="button" class="act-chip del" data-del="${escapeHtml(item.id)}">${getIcon('trash')}</button>
        </div>
      </div>
    </article>`;
}

function renderHouseOverview(container, navigate) {
  const { notes, lang } = store.getState();
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const todayTs = startOfToday.getTime();

  const stats = {};
  ROOMS.forEach((r) => {
    const list = notes.filter((n) => n.roomId === r.id);
    stats[r.id] = { total: list.length, litToday: list.some((n) => n.createdAt >= todayTs) };
  });

  container.innerHTML = `
    <div class="house-wrap">
      <div class="house-frame" id="house-frame">
        <div class="house-sky-header">
          <h1>${escapeHtml(t('houseTitle', lang))}</h1>
          <p>${escapeHtml(t('houseSub', lang))}</p>
        </div>
        <img src="${ASSETS.houseSection}" alt="우리 집 5층 단면도" class="house-img" id="house-section-img" decoding="async" />
        ${FLOOR_ZONES.map((z) => {
          const isRoof = z.id === 'rooftop';
          const stat = isRoof ? null : stats[z.id];
          const label = isRoof ? t('rooftopBadge', lang) : getRoomText(z.id, lang).full;
          return `
            <button type="button" class="floor-zone" data-floor="${z.id}" style="top:${z.top}; height:${z.height};">
              <span class="floor-badge ${stat?.litToday ? 'lit' : ''}">
                ${stat?.litToday ? `<span style="color:#D89828;">${getIcon('lamp')}</span>` : ''}
                <span>${escapeHtml(label)}</span>
                ${stat ? `<span class="floor-count">${stat.total}</span>` : ''}
              </span>
            </button>`;
        }).join('')}
      </div>
    </div>`;

  const img = container.querySelector('#house-section-img');
  const frame = container.querySelector('#house-frame');
  img?.addEventListener('error', () => { img.classList.add('is-broken'); frame?.classList.add('fallback-mode'); });

  container.querySelectorAll('[data-floor]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.floor === 'rooftop') navigate('observatory');
    else { activeRoomId = b.dataset.floor; activeFilter = 'all'; renderHouseTab(container, { navigate }); }
  }));
}

function matchRoomFilter(note, filterKey) {
  if (filterKey === 'all') return true;
  if (filterKey === 'photo') return (note.photos?.length || 0) > 0;
  if (filterKey === 'highlight') return Boolean(note.isHighlight);
  return note.entryType === filterKey;
}

function renderRoomDetail(container, navigate) {
  const { notes, lang } = store.getState();
  const rt = getRoomText(activeRoomId, lang);
  const filters = ROOM_FILTERS[rt.id] || [{ key: 'all', icon: '', ko: '전체', en: 'All' }];

  const allInRoom = notes.filter((n) => n.roomId === rt.id).sort((a, b) => b.createdAt - a.createdAt);
  const filtered = allInRoom.filter((n) => matchRoomFilter(n, activeFilter));
  const pinnedNotes = filtered.filter((n) => n.isPinned);
  const regularNotes = filtered.filter((n) => !n.isPinned);

  let listContent = '';
  if (!allInRoom.length) {
    listContent = `
      <div class="room-guide-card">
        <div style="font-size:var(--fs-body); font-weight:700; color:var(--ink);">${escapeHtml(rt.guide)}</div>
        <div class="guide-examples">
          ${rt.examples.map((ex) => `<button type="button" class="guide-ex-btn" data-try-ex="${escapeHtml(ex)}">“${escapeHtml(ex)}”</button>`).join('')}
        </div>
        <div style="font-size:var(--fs-xs); color:var(--muted); line-height:1.6;">${escapeHtml(t('roomGuideTip', lang))}</div>
      </div>`;
  } else if (!filtered.length) {
    listContent = `<div class="empty-card">${escapeHtml(t('roomFilterEmpty', lang))}</div>`;
  } else {
    listContent = `
      ${pinnedNotes.length ? `
        <section class="pinned-section">
          <div class="pinned-label">${getIcon('pin')} ${escapeHtml(t('pinnedZoneLabel', lang))}</div>
          ${pinnedNotes.map((n) => renderRoomNoteCard(n, lang)).join('')}
        </section>` : ''}
      ${regularNotes.map((n) => renderRoomNoteCard(n, lang)).join('')}`;
  }

  container.innerHTML = `
    <header class="topbar" style="border-bottom:1px solid var(--border-soft);">
      <button type="button" id="btn-back-house" style="font-size:var(--fs-sm); font-weight:800; color:var(--ink-2); padding:6px 8px 6px 0;">${escapeHtml(t('backHouse', lang))}</button>
      <strong style="font-size:var(--fs-body);">${escapeHtml(rt.full)}</strong>
      <button type="button" id="btn-room-add" style="background:var(--warm); color:#FFF; padding:8px 15px; border-radius:14px; font-size:var(--fs-sm); font-weight:800;">${escapeHtml(t('addMemo', lang))}</button>
    </header>

    <div class="page-pad" style="padding-top:14px;">
      <div class="banner-wrap" style="background:${rt.bg};">
        <img src="${ASSETS.rooms[rt.id]}" alt="${escapeHtml(rt.name)}" class="banner-img" id="room-banner-img" decoding="async" />
        <div class="banner-overlay">
          <h2>${escapeHtml(rt.full)}</h2>
          <p>${escapeHtml(rt.sub)}</p>
        </div>
      </div>

      ${allInRoom.length ? `
        <div class="filter-bar">
          <span class="filter-count">${escapeHtml(t('roomCount', lang, { n: filtered.length }))}</span>
          <div class="filter-chips">
            ${filters.map((f) => `<button type="button" class="chip-btn ${activeFilter === f.key ? 'active' : ''}" data-room-filter="${f.key}">${f.icon ? getIcon(f.icon) : ''}<span>${escapeHtml(f[lang] || f.ko)}</span></button>`).join('')}
          </div>
        </div>` : ''}

      ${listContent}
    </div>`;

  const bannerImg = container.querySelector('#room-banner-img');
  bannerImg?.addEventListener('error', () => bannerImg.classList.add('is-broken'));

  container.querySelector('#btn-back-house')?.addEventListener('click', () => { resetHouseView(); renderHouseTab(container, { navigate }); });
  container.querySelector('#btn-room-add')?.addEventListener('click', () => openRoomWriteModal(rt.id));
  container.querySelectorAll('[data-try-ex]').forEach((b) => b.addEventListener('click', () => openRoomWriteModal(rt.id, b.dataset.tryEx)));
  container.querySelectorAll('[data-room-filter]').forEach((b) => b.addEventListener('click', () => { activeFilter = b.dataset.roomFilter; renderHouseTab(container, { navigate }); }));

  container.querySelectorAll('[data-toggle-todo]').forEach((b) => b.addEventListener('click', () => store.toggleTodo(b.dataset.toggleTodo)));
  container.querySelectorAll('[data-pin]').forEach((b) => b.addEventListener('click', () => store.togglePin(b.dataset.pin)));
  container.querySelectorAll('[data-star]').forEach((b) => b.addEventListener('click', () => store.toggleHighlight(b.dataset.star)));
  container.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
    const target = store.getState().notes.find((n) => n.id === b.dataset.edit);
    if (target) openRoomEditModal(target);
  }));
  container.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    if (window.confirm(t('deleteConfirm', lang))) store.deleteNote(b.dataset.del);
  }));
}

export function renderHouseTab(container, { navigate }) {
  if (activeRoomId) renderRoomDetail(container, navigate);
  else renderHouseOverview(container, navigate);
}
