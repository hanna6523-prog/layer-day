import {
  ROOMS, ASSETS, ENTRY_TYPES, ICONS,
  getRoomText, t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js';
import { parseLine } from './classifier.js';
import { store } from './storage.js';

let activeRoomId = null;
let onlyPinned = false;
let onlyPhotos = false;
let onlyTodos = false;

const FLOOR_ZONES = [
  { id: 'rooftop',  top: '10%', height: '12%' },
  { id: 'thought',  top: '23%', height: '13%' },
  { id: 'workshop', top: '37%', height: '14%' },
  { id: 'study',    top: '52%', height: '14%' },
  { id: 'talk',     top: '67%', height: '13%' },
  { id: 'daily',    top: '81%', height: '14%' },
];

export function resetHouseView() {
  activeRoomId = null;
  onlyPinned = false;
  onlyPhotos = false;
  onlyTodos = false;
}

function openRoomWriteModal(roomId) {
  const { lang, learnedMap } = store.getState();
  const rt = getRoomText(roomId, lang);

  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('roomWriteTitle', lang, { room: rt.full }))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <textarea id="room-quick-input" class="text-input" rows="6"
        placeholder="${escapeHtml(rt.sub)}..." style="line-height:1.68;"></textarea>
      <button type="button" class="primary-btn" id="btn-room-quick-save">
        ${escapeHtml(t('save', lang))}
      </button>
    </div>
    `,
    {
      onMount(root) {
        const input = root.querySelector('#room-quick-input');
        input?.focus();
        root.querySelector('#btn-room-quick-save')?.addEventListener('click', () => {
          const val = input?.value.trim();
          if (!val) {
            showToast(t('emptyInput', lang));
            return;
          }
          const parsed = parseLine(val, learnedMap);
          store.addNote({
            content: parsed.content,
            roomId,
            entryType: parsed.entryType,
            scheduledText: parsed.scheduledText,
            isDone: parsed.isDone,
          });
          showToast(t('savedRoom', lang, { room: rt.full }));
          closeModal();
        });
      },
    }
  );
}

function openRoomEditModal(note) {
  const { lang } = store.getState();
  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('editTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <textarea id="room-edit-content" class="text-input" rows="5" style="line-height:1.68;">${escapeHtml(note.content)}</textarea>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <select id="room-edit-room" class="text-input">
            ${ROOMS.map((r) => {
              const rt = getRoomText(r.id, lang);
              return `<option value="${r.id}" ${note.roomId === r.id ? 'selected' : ''}>${escapeHtml(rt.full)}</option>`;
            }).join('')}
          </select>
          <select id="room-edit-type" class="text-input">
            ${Object.entries(ENTRY_TYPES)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${note.entryType === k ? 'selected' : ''}>${v.icon} ${escapeHtml(v[lang] || v.ko)}</option>`
              )
              .join('')}
          </select>
        </div>
        <input type="text" id="room-edit-schedule" class="text-input"
          value="${escapeHtml(note.scheduledText || '')}"
          placeholder="${lang === 'en' ? 'Schedule time (optional)' : '일정 날짜·시간 (선택)'}" />
        <button type="button" class="primary-btn" id="btn-room-edit-save">${escapeHtml(t('save', lang))}</button>
      </div>
    </div>
    `,
    {
      onMount(root) {
        root.querySelector('#btn-room-edit-save')?.addEventListener('click', () => {
          const content = root.querySelector('#room-edit-content')?.value.trim();
          if (!content) {
            showToast(t('emptyInput', lang));
            return;
          }
          const roomId = root.querySelector('#room-edit-room')?.value || note.roomId;
          const entryType = root.querySelector('#room-edit-type')?.value || 'note';
          const scheduledText = root.querySelector('#room-edit-schedule')?.value.trim() || '';
          store.updateNote(note.id, { content, roomId, entryType, scheduledText });
          showToast(t('editSaved', lang));
          closeModal();
        });
      },
    }
  );
}

function renderHouseOverview(container, navigate) {
  const { notes, lang } = store.getState();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayTs = startOfToday.getTime();

  const stats = {};
  ROOMS.forEach((r) => {
    const list = notes.filter((n) => n.roomId === r.id);
    stats[r.id] = {
      total: list.length,
      litToday: list.some((n) => n.createdAt >= todayTs),
    };
  });

  container.innerHTML = `
    <div class="page-head">
      <h1>${escapeHtml(t('houseTitle', lang))}</h1>
      <p>${escapeHtml(t('houseSub', lang))}</p>
    </div>

    <div class="house-wrap">
      <div class="house-frame" id="house-frame">
        <img src="${ASSETS.houseSection}" alt="우리 집 5층 단면도" class="house-img" id="house-section-img" />
        ${FLOOR_ZONES.map((z) => {
          const isRoof = z.id === 'rooftop';
          const stat = isRoof ? null : stats[z.id];
          const label = isRoof ? t('rooftopBadge', lang) : getRoomText(z.id, lang).full;
          return `
            <button type="button" class="floor-zone" data-floor="${z.id}"
              style="top:${z.top}; height:${z.height};">
              <span class="floor-badge ${stat?.litToday ? 'lit' : ''}">
                ${stat?.litToday ? '<span>💡</span>' : ''}
                <span>${escapeHtml(label)}</span>
                ${stat ? `<span class="floor-count">${stat.total}</span>` : ''}
              </span>
            </button>`;
        }).join('')}
      </div>
    </div>
  `;

  const img = container.querySelector('#house-section-img');
  const frame = container.querySelector('#house-frame');
  img?.addEventListener('error', () => {
    img.classList.add('is-broken');
    frame?.classList.add('fallback-mode');
  });

  container.querySelectorAll('[data-floor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.floor;
      if (id === 'rooftop') {
        navigate('observatory');
      } else {
        activeRoomId = id;
        onlyPinned = false;
        onlyPhotos = false;
        onlyTodos = false;
        renderHouseTab(container, { navigate });
      }
    });
  });
}

function renderRoomDetail(container, navigate) {
  const { notes, lang } = store.getState();
  const rt = getRoomText(activeRoomId, lang);

  const roomNotes = notes
    .filter((n) => n.roomId === rt.id)
    .filter((n) => (onlyPinned ? n.isPinned : true))
    .filter((n) => (onlyPhotos ? (n.photos?.length || 0) > 0 : true))
    .filter((n) => (onlyTodos ? n.entryType === 'todo' || n.entryType === 'schedule' : true))
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.createdAt - a.createdAt);

  container.innerHTML = `
    <header class="topbar" style="border-bottom:1px solid var(--border-soft);">
      <button type="button" id="btn-back-house" style="font-size:16px; font-weight:800; color:var(--ink-2); padding:6px 8px 6px 0;">
        ${escapeHtml(t('backHouse', lang))}
      </button>
      <strong style="font-size:18px;">${escapeHtml(rt.full)}</strong>
      <button type="button" id="btn-room-add"
        style="background:var(--accent); color:#FFF; padding:8px 15px; border-radius:13px; font-size:14px; font-weight:800;">
        ${escapeHtml(t('addMemo', lang))}
      </button>
    </header>

    <div class="page-pad" style="padding-top:14px;">
      <div class="banner-wrap" style="background:${rt.bg};">
        <img src="${ASSETS.rooms[rt.id]}" alt="${escapeHtml(rt.name)}" class="banner-img" id="room-banner-img" />
        <div class="banner-overlay">
          <h2>${escapeHtml(rt.full)}</h2>
          <p>${escapeHtml(rt.sub)}</p>
        </div>
      </div>

      <div class="filter-bar">
        <span class="filter-count">${escapeHtml(t('roomCount', lang, { n: roomNotes.length }))}</span>
        <div class="filter-chips">
          <button type="button" class="chip-btn ${onlyPinned ? 'active' : ''}" id="btn-filter-pin">
            ${escapeHtml(t('filterPin', lang))}
          </button>
          <button type="button" class="chip-btn ${onlyPhotos ? 'active' : ''}" id="btn-filter-photo">
            ${escapeHtml(t('filterPhoto', lang))}
          </button>
          <button type="button" class="chip-btn ${onlyTodos ? 'active' : ''}" id="btn-filter-todo">
            ${escapeHtml(t('filterTodo', lang))}
          </button>
        </div>
      </div>

      ${
        roomNotes.length === 0
          ? `<div class="empty-card">${escapeHtml(t('roomEmpty', lang, { room: rt.name })).replace(/\n/g, '<br/>')}</div>`
          : roomNotes
              .map((item) => {
                const et = ENTRY_TYPES[item.entryType] || ENTRY_TYPES.note;
                const typeClass =
                  item.entryType === 'gratitude' ? 'type-gratitude'
                    : item.entryType === 'schedule' ? 'type-schedule'
                    : item.entryType === 'quote' ? 'type-quote'
                    : '';

                const bodyHtml =
                  item.entryType === 'todo'
                    ? `<button type="button" class="todo-row" data-toggle-todo="${escapeHtml(item.id)}">
                         <span class="todo-box ${item.isDone ? 'done' : ''}">${item.isDone ? '✓' : ''}</span>
                         <span class="note-body todo-text ${item.isDone ? 'done' : ''}">${escapeHtml(item.content)}</span>
                       </button>`
                    : `<div class="note-body ${item.entryType === 'quote' ? 'is-quote' : ''}">
                         ${item.entryType === 'quote' ? `"${escapeHtml(item.content.replace(/^["']|["']$/g, ''))}"` : escapeHtml(item.content)}
                       </div>`;

                return `
                  <article class="card note-card ${typeClass}">
                    ${
                      item.entryType !== 'note' || item.scheduledText
                        ? `<div class="pill-group">
                             <span class="type-pill" style="background:${et.bg}; color:${et.color};">
                               ${et.icon} ${escapeHtml(et[lang] || et.ko)}
                               ${item.scheduledText ? ` · ${escapeHtml(item.scheduledText)}` : ''}
                             </span>
                           </div>`
                        : ''
                    }
                    ${item.photos?.[0] ? `<img src="${item.photos[0]}" class="note-photo" alt="기록 사진" />` : ''}
                    ${bodyHtml}
                    <div class="note-footer">
                      <span class="note-date">
                        ${formatDate(item.createdAt, lang)}${item.habitLabel ? ` · ${escapeHtml(item.habitLabel)}` : ''}
                      </span>
                      <div class="note-actions">
                        <button type="button" class="mini-btn ${item.isPinned ? 'on' : ''}" data-pin="${escapeHtml(item.id)}" aria-label="고정">📌</button>
                        <button type="button" class="mini-btn ${item.isHighlight ? 'on' : ''}" data-star="${escapeHtml(item.id)}" aria-label="대표 문장">⭐</button>
                        <button type="button" class="mini-btn on" style="opacity:0.65;" data-edit="${escapeHtml(item.id)}" aria-label="수정">${ICONS.edit}</button>
                        <button type="button" class="mini-btn on" style="opacity:0.55;" data-del="${escapeHtml(item.id)}" aria-label="삭제">${ICONS.trash}</button>
                      </div>
                    </div>
                  </article>`;
              })
              .join('')
      }
    </div>
  `;

  const bannerImg = container.querySelector('#room-banner-img');
  bannerImg?.addEventListener('error', () => bannerImg.classList.add('is-broken'));

  container.querySelector('#btn-back-house')?.addEventListener('click', () => {
    resetHouseView();
    renderHouseTab(container, { navigate });
  });
  container.querySelector('#btn-room-add')?.addEventListener('click', () => openRoomWriteModal(rt.id));
  container.querySelector('#btn-filter-pin')?.addEventListener('click', () => {
    onlyPinned = !onlyPinned;
    renderHouseTab(container, { navigate });
  });
  container.querySelector('#btn-filter-photo')?.addEventListener('click', () => {
    onlyPhotos = !onlyPhotos;
    renderHouseTab(container, { navigate });
  });
  container.querySelector('#btn-filter-todo')?.addEventListener('click', () => {
    onlyTodos = !onlyTodos;
    renderHouseTab(container, { navigate });
  });

  container.querySelectorAll('[data-toggle-todo]').forEach((b) =>
    b.addEventListener('click', () => store.toggleTodo(b.dataset.toggleTodo))
  );
  container.querySelectorAll('[data-pin]').forEach((b) =>
    b.addEventListener('click', () => store.togglePin(b.dataset.pin))
  );
  container.querySelectorAll('[data-star]').forEach((b) =>
    b.addEventListener('click', () => store.toggleHighlight(b.dataset.star))
  );
  container.querySelectorAll('[data-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      const target = store.getState().notes.find((n) => n.id === b.dataset.edit);
      if (target) openRoomEditModal(target);
    })
  );
  container.querySelectorAll('[data-del]').forEach((b) =>
    b.addEventListener('click', () => {
      if (window.confirm(t('deleteConfirm', lang))) store.deleteNote(b.dataset.del);
    })
  );
}

export function renderHouseTab(container, { navigate }) {
  if (activeRoomId) {
    renderRoomDetail(container, navigate);
  } else {
    renderHouseOverview(container, navigate);
  }
}
