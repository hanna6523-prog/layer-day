import {
  ROOMS, ASSETS, ENTRY_TYPES, DEFAULT_HABITS, ICONS,
  getRoomText, t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js';
import { parseSmartInput } from './classifier.js';
import { matchHangul } from './hangul.js';
import { store, compressImage } from './storage.js';
import { openPhotoCuratorModal } from './photoCurator.js';

const draft = {
  text: '',
  roomId: 'daily',
  manualPicked: false,
  allowMultiSplit: true,
  photos: [],
  habitBarOpen: false,
  selectedHabit: '',
};

function getTodayNotes(notes) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return notes.filter((n) => n.createdAt >= start.getTime());
}

function getActiveSchedulesAndTodos(notes) {
  const schedules = notes.filter((n) => n.entryType === 'schedule');
  const openTodos = notes.filter((n) => n.entryType === 'todo' && !n.isDone);
  return { schedules, openTodos };
}

function renderStructuredCard(item, lang) {
  const rt = getRoomText(item.roomId, lang);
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
      <div class="note-top">
        <div class="pill-group">
          <span class="room-pill" style="background:${rt.bg}; color:${rt.color};">
            ${escapeHtml(rt.full)}
          </span>
          ${
            item.entryType !== 'note'
              ? `<span class="type-pill" style="background:${et.bg}; color:${et.color};">
                   ${et.icon} ${escapeHtml(et[lang] || et.ko)}
                   ${item.scheduledText ? ` · ${escapeHtml(item.scheduledText)}` : ''}
                 </span>`
              : ''
          }
        </div>
        <span class="note-date">${formatDate(item.createdAt, lang)}</span>
      </div>
      ${item.photos?.[0] ? `<img src="${item.photos[0]}" class="note-photo" alt="기록 사진" />` : ''}
      ${bodyHtml}
      <div class="note-footer">
        <span style="font-size:13px; color:var(--muted);">${escapeHtml(item.habitLabel || '')}</span>
        <div class="note-actions">
          <button type="button" class="mini-btn ${item.isPinned ? 'on' : ''}" data-pin="${escapeHtml(item.id)}">📌</button>
          <button type="button" class="mini-btn ${item.isHighlight ? 'on' : ''}" data-star="${escapeHtml(item.id)}">⭐</button>
          <button type="button" class="mini-btn on" style="opacity:0.65;" data-edit="${escapeHtml(item.id)}">${ICONS.edit}</button>
          <button type="button" class="mini-btn on" style="opacity:0.55;" data-del="${escapeHtml(item.id)}">${ICONS.trash}</button>
        </div>
      </div>
    </article>`;
}

function openEditModal(note, onAfterSave) {
  const { lang } = store.getState();
  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('editTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <textarea id="edit-note-content" class="text-input" rows="5" style="line-height:1.65;">${escapeHtml(note.content)}</textarea>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <select id="edit-note-room" class="text-input">
            ${ROOMS.map((r) => {
              const rt = getRoomText(r.id, lang);
              return `<option value="${r.id}" ${note.roomId === r.id ? 'selected' : ''}>${escapeHtml(rt.full)}</option>`;
            }).join('')}
          </select>
          <select id="edit-note-type" class="text-input">
            ${Object.entries(ENTRY_TYPES)
              .map(
                ([k, v]) =>
                  `<option value="${k}" ${note.entryType === k ? 'selected' : ''}>${v.icon} ${escapeHtml(v[lang] || v.ko)}</option>`
              )
              .join('')}
          </select>
        </div>

        <input type="text" id="edit-note-schedule" class="text-input"
          value="${escapeHtml(note.scheduledText || '')}"
          placeholder="${lang === 'en' ? 'Schedule time (optional, e.g. Fri 3pm)' : '일정 날짜·시간 (선택, 예: 내일 오후 3시)'}" />

        <button type="button" class="primary-btn" id="btn-save-edit">${escapeHtml(t('save', lang))}</button>
      </div>
    </div>
    `,
    {
      onMount(root) {
        root.querySelector('#btn-save-edit')?.addEventListener('click', () => {
          const content = root.querySelector('#edit-note-content')?.value.trim();
          if (!content) {
            showToast(t('emptyInput', lang));
            return;
          }
          const roomId = root.querySelector('#edit-note-room')?.value || note.roomId;
          const entryType = root.querySelector('#edit-note-type')?.value || 'note';
          const scheduledText = root.querySelector('#edit-note-schedule')?.value.trim() || '';
          store.updateNote(note.id, { content, roomId, entryType, scheduledText });
          showToast(t('editSaved', lang));
          if (typeof onAfterSave === 'function') {
            onAfterSave();
          } else {
            closeModal();
          }
        });
      },
    }
  );
}

function openTodaySheet() {
  const { notes, lang } = store.getState();
  const todayNotes = getTodayNotes(notes);
  const { schedules, openTodos } = getActiveSchedulesAndTodos(notes);
  const planItems = [...schedules.slice(0, 6), ...openTodos.slice(0, 8)];

  const plansHtml =
    planItems.length > 0
      ? `
        <div style="font-size:14.5px; font-weight:800; color:var(--ink-2); margin-top:2px;">
          ${escapeHtml(t('upcomingSection', lang))}
        </div>
        ${planItems.map((item) => renderStructuredCard(item, lang)).join('')}
        <div class="divider" style="margin:4px 0;"></div>`
      : '';

  const todayOnly = todayNotes.filter((n) => !planItems.some((p) => p.id === n.id));
  const listHtml =
    todayOnly.length === 0 && planItems.length === 0
      ? `<div class="empty-card">${escapeHtml(t('todayEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
      : todayOnly.map((item) => renderStructuredCard(item, lang)).join('');

  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('todayTitle', lang, { n: todayNotes.length }))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        ${plansHtml}
        ${listHtml}
      </div>
    </div>
    `,
    {
      onMount(root) {
        root.querySelectorAll('[data-toggle-todo]').forEach((b) =>
          b.addEventListener('click', () => {
            store.toggleTodo(b.dataset.toggleTodo);
            openTodaySheet();
          })
        );
        root.querySelectorAll('[data-pin]').forEach((b) =>
          b.addEventListener('click', () => {
            store.togglePin(b.dataset.pin);
            openTodaySheet();
          })
        );
        root.querySelectorAll('[data-star]').forEach((b) =>
          b.addEventListener('click', () => {
            store.toggleHighlight(b.dataset.star);
            openTodaySheet();
          })
        );
        root.querySelectorAll('[data-edit]').forEach((b) =>
          b.addEventListener('click', () => {
            const target = store.getState().notes.find((n) => n.id === b.dataset.edit);
            if (target) openEditModal(target, openTodaySheet);
          })
        );
        root.querySelectorAll('[data-del]').forEach((b) =>
          b.addEventListener('click', () => {
            if (window.confirm(t('deleteConfirm', lang))) {
              store.deleteNote(b.dataset.del);
              openTodaySheet();
            }
          })
        );
      },
    }
  );
}

function openGoalSheet() {
  const { goals, notes, lang } = store.getState();

  const goalsHtml =
    goals.length === 0
      ? `<div class="empty-card">${escapeHtml(t('goalEmpty', lang))}</div>`
      : goals
          .map((g) => {
            const rt = getRoomText(g.roomId, lang);
            const current = notes.filter((n) => n.roomId === g.roomId).length;
            const pct = Math.min(100, Math.round((current / Math.max(1, g.targetPerMonth)) * 100));
            return `
              <div class="card">
                <div class="note-top" style="margin-bottom:6px;">
                  <span class="room-pill" style="background:${rt.bg}; color:${rt.color};">
                    ${escapeHtml(t('goalLinked', lang, { room: rt.full }))}
                  </span>
                  <button type="button" class="close-btn" style="font-size:13px;" data-del-goal="${escapeHtml(g.id)}">
                    ${escapeHtml(t('delete', lang))}
                  </button>
                </div>
                <strong style="font-size:16px;">${escapeHtml(g.title)}</strong>
                <div style="font-size:13.5px; color:var(--muted); margin-top:4px;">
                  ${escapeHtml(t('goalProgress', lang, { c: current, m: g.targetPerMonth, p: pct }))}
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${pct}%; background:${rt.color};"></div>
                </div>
              </div>`;
          })
          .join('');

  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('goalTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        ${goalsHtml}
        <div class="card" style="display:flex; flex-direction:column; gap:9px; background:#FAF7F2;">
          <strong style="font-size:15px;">${escapeHtml(t('goalAddTitle', lang))}</strong>
          <input type="text" id="new-goal-title" class="text-input" placeholder="${escapeHtml(t('goalPlaceholder', lang))}" />
          <div style="display:grid; grid-template-columns:1fr 94px; gap:8px;">
            <select id="new-goal-room" class="text-input">
              ${ROOMS.map((r) => `<option value="${r.id}">${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
            </select>
            <input type="number" id="new-goal-target" class="text-input" value="10" min="1" max="100" />
          </div>
          <button type="button" class="primary-btn" id="btn-add-goal" style="height:48px;">
            ${escapeHtml(t('goalAddBtn', lang))}
          </button>
        </div>
      </div>
    </div>
    `,
    {
      onMount(root) {
        root.querySelectorAll('[data-del-goal]').forEach((btn) =>
          btn.addEventListener('click', () => {
            store.deleteGoal(btn.dataset.delGoal);
            openGoalSheet();
          })
        );
        root.querySelector('#btn-add-goal')?.addEventListener('click', () => {
          const title = root.querySelector('#new-goal-title')?.value.trim();
          const roomId = root.querySelector('#new-goal-room')?.value || 'daily';
          const target = root.querySelector('#new-goal-target')?.value || 10;
          if (!title) {
            showToast(t('goalNeedText', lang));
            return;
          }
          store.addGoal(title, roomId, target);
          showToast(t('goalAdded', lang));
          openGoalSheet();
        });
      },
    }
  );
}

function openSearchSheet() {
  const { notes, lang } = store.getState();

  function renderResults(query) {
    const filtered = query.trim()
      ? notes.filter((n) => {
          const rt = getRoomText(n.roomId, lang);
          const et = ENTRY_TYPES[n.entryType] || ENTRY_TYPES.note;
          return (
            matchHangul(n.content, query) ||
            matchHangul(rt.name, query) ||
            matchHangul(et[lang] || et.ko, query) ||
            matchHangul(n.scheduledText || '', query)
          );
        })
      : notes.slice(0, 14);

    if (filtered.length === 0) {
      return `<div class="empty-card">${escapeHtml(t('searchEmpty', lang)).replace(/\n/g, '<br/>')}</div>`;
    }
    return filtered.map((item) => renderStructuredCard(item, lang)).join('');
  }

  openModal(
    `
    <div class="sheet" style="height:82dvh;">
      <div class="sheet-head">
        <h3>${escapeHtml(t('searchTitle', lang))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <input type="search" id="search-modal-input" class="text-input" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" />
      <div class="sheet-body" id="search-results-box">${renderResults('')}</div>
    </div>
    `,
    {
      onMount(root) {
        const input = root.querySelector('#search-modal-input');
        const box = root.querySelector('#search-results-box');
        input?.focus();

        function bindResultActions() {
          box?.querySelectorAll('[data-toggle-todo]').forEach((b) =>
            b.addEventListener('click', () => {
              store.toggleTodo(b.dataset.toggleTodo);
              box.innerHTML = renderResults(input?.value || '');
              bindResultActions();
            })
          );
          box?.querySelectorAll('[data-edit]').forEach((b) =>
            b.addEventListener('click', () => {
              const target = store.getState().notes.find((n) => n.id === b.dataset.edit);
              if (target) openEditModal(target, openSearchSheet);
            })
          );
          box?.querySelectorAll('[data-del]').forEach((b) =>
            b.addEventListener('click', () => {
              if (window.confirm(t('deleteConfirm', lang))) {
                store.deleteNote(b.dataset.del);
                box.innerHTML = renderResults(input?.value || '');
                bindResultActions();
              }
            })
          );
        }

        bindResultActions();
        input?.addEventListener('input', (e) => {
          if (box) {
            box.innerHTML = renderResults(e.target.value);
            bindResultActions();
          }
        });
      },
    }
  );
}

function buildSmartPreviewHtml(text, learnedMap, lang) {
  const parsed = parseSmartInput(text, learnedMap, draft.allowMultiSplit);
  if (parsed.length === 0) return '';

  if (parsed.length > 1) {
    const badges = parsed
      .slice(0, 4)
      .map((p) => {
        const et = ENTRY_TYPES[p.entryType] || ENTRY_TYPES.note;
        const rt = getRoomText(p.roomId, lang);
        return `<span class="type-pill" style="background:${et.bg}; color:${et.color};">
          ${et.icon} ${escapeHtml(rt.short)}${p.scheduledText ? ` · ${escapeHtml(p.scheduledText)}` : ''}
        </span>`;
      })
      .join('');

    return `
      <div class="smart-preview-bar">
        <div class="smart-preview-tags">
          <span>${escapeHtml(t('splitAutoLabel', lang, { n: parsed.length }))}</span>
          ${badges}
        </div>
        <button type="button" class="split-toggle-btn" id="btn-toggle-split">
          ${escapeHtml(t('keepSingleBtn', lang))}
        </button>
      </div>`;
  }

  const single = parsed[0];
  const hasMultipleLines = text.trim().split(/\r?\n/).filter((l) => l.trim()).length > 1;
  if (single.entryType === 'note' && !single.scheduledText && !(!draft.allowMultiSplit && hasMultipleLines)) {
    return '';
  }

  const et = ENTRY_TYPES[single.entryType] || ENTRY_TYPES.note;
  const rt = getRoomText(draft.manualPicked ? draft.roomId : single.roomId, lang);

  return `
    <div class="smart-preview-bar">
      <div class="smart-preview-tags">
        <span class="type-pill" style="background:${et.bg}; color:${et.color};">
          ${et.icon} ${escapeHtml(et[lang] || et.ko)}
        </span>
        ${
          single.scheduledText
            ? `<span class="type-pill" style="background:#EBF2FA; color:#3F658B;">🕒 ${escapeHtml(single.scheduledText)}</span>`
            : ''
        }
        <span style="font-size:13px; color:var(--muted);">→ ${escapeHtml(rt.full)}</span>
      </div>
      ${
        !draft.allowMultiSplit && hasMultipleLines
          ? `<button type="button" class="split-toggle-btn" id="btn-toggle-split">
               ${escapeHtml(t('autoSplitBtn', lang))}
             </button>`
          : ''
      }
    </div>`;
}

export function renderMemoTab(container, { openSettings }) {
  const state = store.getState();
  const { lang, learnedMap } = state;
  const todayNotes = getTodayNotes(state.notes);
  const { schedules, openTodos } = getActiveSchedulesAndTodos(state.notes);
  const habits = DEFAULT_HABITS[lang] || DEFAULT_HABITS.ko;

  const todayLabel = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
  });

  const quickPrefixes =
    lang === 'en'
      ? [
          { label: t('quickGratitude', lang), prefix: 'Gratitude: ' },
          { label: t('quickSchedule', lang), prefix: 'Schedule: ' },
          { label: t('quickTodo', lang), prefix: '[] ' },
          { label: t('quickQuote', lang), prefix: 'Quote: ' },
        ]
      : [
          { label: t('quickGratitude', lang), prefix: '감사: ' },
          { label: t('quickSchedule', lang), prefix: '일정: ' },
          { label: t('quickTodo', lang), prefix: '[] ' },
          { label: t('quickQuote', lang), prefix: '어록: ' },
        ];

  container.innerHTML = `
    <header class="topbar">
      <div class="brand-wrap">
        <img src="${ASSETS.icon}" alt="앱 아이콘" class="brand-avatar" id="brand-avatar-img" />
        <div>
          <div class="brand-title">${escapeHtml(t('brand', lang))}</div>
          <div class="brand-sub">${escapeHtml(t('brandSub', lang))}</div>
        </div>
      </div>
      <div class="topbar-actions">
        <button type="button" class="lang-btn" id="btn-toggle-lang" aria-label="언어 전환">
          ${escapeHtml(t('langSwitch', lang))}
        </button>
        <button type="button" class="pill-btn" id="btn-open-goal">
          ${ICONS.target}<span>${escapeHtml(t('goalBtn', lang))}</span>
        </button>
        <button type="button" class="icon-btn" id="btn-open-search" aria-label="검색">
          ${ICONS.search}
        </button>
        <button type="button" class="icon-btn" id="btn-open-settings" aria-label="설정">
          ${ICONS.settings}
        </button>
      </div>
    </header>

    <div class="page-pad screen-full">
      ${
        state.inboxCandidates.length > 0
          ? `<button type="button" class="inbox-bar" id="btn-open-inbox">
               <span>${escapeHtml(t('inboxBar', lang, { n: state.inboxCandidates.length }))}</span>
               <span style="font-size:20px;">›</span>
             </button>`
          : ''
      }

      ${
        schedules.length > 0 || openTodos.length > 0
          ? `<button type="button" class="upcoming-strip" id="btn-open-upcoming">
               <span>${escapeHtml(t('upcomingBar', lang, { s: schedules.length, t: openTodos.length }))}</span>
               <span style="font-size:19px;">›</span>
             </button>`
          : ''
      }

      <section class="canvas-card">
        <div class="canvas-head">
          <div class="date-label">${escapeHtml(todayLabel)}</div>
        </div>

        <textarea id="lobby-textarea" class="memo-textarea"
          placeholder="${escapeHtml(t('lobbyPlaceholder', lang))}">${escapeHtml(draft.text)}</textarea>

        <div id="smart-preview-slot">${buildSmartPreviewHtml(draft.text, learnedMap, lang)}</div>

        <div class="quick-row">
          ${quickPrefixes
            .map(
              (q) =>
                `<button type="button" class="quick-chip" data-quick-prefix="${escapeHtml(q.prefix)}">${escapeHtml(q.label)}</button>`
            )
            .join('')}
        </div>

        ${
          draft.selectedHabit
            ? `<div class="active-habit-bar">
                 <span>${escapeHtml(t('selectedHabit', lang))}: ${escapeHtml(draft.selectedHabit)}</span>
                 <button type="button" id="btn-clear-habit" style="padding:2px 8px;">✕</button>
               </div>`
            : ''
        }

        ${
          draft.photos.length > 0
            ? `<div class="attach-preview">
                 ${draft.photos
                   .map(
                     (uri, i) => `
                       <div class="attach-thumb-wrap">
                         <img src="${uri}" class="attach-thumb" alt="첨부 ${i + 1}" />
                         <button type="button" class="attach-remove" data-rm-photo="${i}">✕</button>
                       </div>`
                   )
                   .join('')}
               </div>`
            : ''
        }

        ${
          draft.habitBarOpen
            ? `<div class="habit-drawer">
                 ${habits
                   .map(
                     (h) => `
                       <button type="button" class="habit-chip ${draft.selectedHabit === h ? 'active' : ''}" data-habit="${escapeHtml(h)}">
                         ${escapeHtml(h)}
                       </button>`
                   )
                   .join('')}
               </div>`
            : ''
        }

        <div class="room-row" id="lobby-room-row">
          ${ROOMS.map((r) => {
            const rt = getRoomText(r.id, lang);
            const active = draft.roomId === r.id;
            return `
              <button type="button"
                class="room-chip ${active ? 'active' : ''}"
                data-room="${r.id}"
                style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">
                ${escapeHtml(rt.short)}
              </button>`;
          }).join('')}
        </div>

        <div class="action-row">
          <div class="left-tools">
            <input type="file" id="lobby-photo-input" accept="image/*" multiple hidden />
            <button type="button" class="tool-btn" id="btn-lobby-photo">
              ${ICONS.camera}<span>${escapeHtml(t('toolPhoto', lang))}</span>
            </button>
            <button type="button" class="tool-btn ${draft.habitBarOpen ? 'active' : ''}" id="btn-lobby-habit">
              ${ICONS.spark}<span>${escapeHtml(t('toolHabit', lang))}</span>
            </button>
          </div>
          <button type="button" class="save-btn" id="btn-lobby-save">${escapeHtml(t('save', lang))}</button>
        </div>
      </section>

      <button type="button" class="today-bar" id="btn-open-today">
        ${escapeHtml(t('todayBar', lang, { n: todayNotes.length }))}
      </button>
    </div>
  `;

  // 아이콘 이미지 로드 실패 시 깔끔히 숨김
  const avatarImg = container.querySelector('#brand-avatar-img');
  avatarImg?.addEventListener('error', () => {
    avatarImg.style.display = 'none';
  });

  // 상단 버튼 이벤트
  container.querySelector('#btn-toggle-lang')?.addEventListener('click', () => store.toggleLang());
  container.querySelector('#btn-open-goal')?.addEventListener('click', openGoalSheet);
  container.querySelector('#btn-open-search')?.addEventListener('click', openSearchSheet);
  container.querySelector('#btn-open-settings')?.addEventListener('click', openSettings);
  container.querySelector('#btn-open-inbox')?.addEventListener('click', openPhotoCuratorModal);
  container.querySelector('#btn-open-upcoming')?.addEventListener('click', openTodaySheet);
  container.querySelector('#btn-open-today')?.addEventListener('click', openTodaySheet);

  const textarea = container.querySelector('#lobby-textarea');
  const previewSlot = container.querySelector('#smart-preview-slot');

  function syncRoomChips() {
    container.querySelectorAll('#lobby-room-row .room-chip').forEach((btn) => {
      const r = ROOMS.find((x) => x.id === btn.dataset.room);
      const active = btn.dataset.room === draft.roomId;
      btn.classList.toggle('active', active);
      btn.style.cssText = active && r
        ? `background:${r.bg}; border-color:${r.color}; color:${r.color};`
        : '';
    });
  }

  function refreshSmartPreview() {
    if (!previewSlot) return;
    const parsed = parseSmartInput(draft.text, learnedMap, draft.allowMultiSplit);
    if (!draft.manualPicked && parsed.length > 0) {
      draft.roomId = parsed[0].roomId;
      syncRoomChips();
    }
    previewSlot.innerHTML = buildSmartPreviewHtml(draft.text, learnedMap, lang);
    previewSlot.querySelector('#btn-toggle-split')?.addEventListener('click', () => {
      draft.allowMultiSplit = !draft.allowMultiSplit;
      refreshSmartPreview();
    });
  }

  // 초기 분할 토글 버튼 바인딩
  previewSlot?.querySelector('#btn-toggle-split')?.addEventListener('click', () => {
    draft.allowMultiSplit = !draft.allowMultiSplit;
    refreshSmartPreview();
  });

  textarea?.addEventListener('input', (e) => {
    draft.text = e.target.value;
    refreshSmartPreview();
  });

  // 감사 · 일정 · 할 일 · 어록 퀵 구조화 칩
  container.querySelectorAll('[data-quick-prefix]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prefix = btn.dataset.quickPrefix;
      const cur = draft.text;
      const sep = cur.length > 0 && !cur.endsWith('\n') ? '\n' : '';
      draft.text = `${cur}${sep}${prefix}`;
      draft.manualPicked = false;
      draft.allowMultiSplit = true;
      if (textarea) {
        textarea.value = draft.text;
        textarea.focus();
        textarea.setSelectionRange(draft.text.length, draft.text.length);
      }
      refreshSmartPreview();
    });
  });

  container.querySelectorAll('#lobby-room-row .room-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.roomId = btn.dataset.room;
      draft.manualPicked = true;
      syncRoomChips();
      refreshSmartPreview();
    });
  });

  container.querySelector('#btn-lobby-habit')?.addEventListener('click', () => {
    draft.habitBarOpen = !draft.habitBarOpen;
    renderMemoTab(container, { openSettings });
  });

  container.querySelector('#btn-clear-habit')?.addEventListener('click', () => {
    draft.selectedHabit = '';
    renderMemoTab(container, { openSettings });
  });

  container.querySelectorAll('[data-habit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const h = btn.dataset.habit;
      draft.selectedHabit = draft.selectedHabit === h ? '' : h;
      renderMemoTab(container, { openSettings });
    });
  });

  const photoInput = container.querySelector('#lobby-photo-input');
  container.querySelector('#btn-lobby-photo')?.addEventListener('click', () => {
    photoInput?.click();
  });

  photoInput?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (files.length === 0) return;

    showToast(lang === 'en' ? 'Compressing photos...' : '사진을 가볍게 압축하는 중...');
    for (const file of files.slice(0, 4)) {
      try {
        const uri = await compressImage(file, 850, 0.68);
        draft.photos.push(uri);
      } catch {
        // skip
      }
    }
    renderMemoTab(container, { openSettings });
  });

  container.querySelectorAll('[data-rm-photo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.photos.splice(Number(btn.dataset.rmPhoto), 1);
      renderMemoTab(container, { openSettings });
    });
  });

  container.querySelector('#btn-lobby-save')?.addEventListener('click', () => {
    const trimmed = draft.text.trim();
    if (!trimmed && draft.photos.length === 0 && !draft.selectedHabit) {
      showToast(t('emptyInput', lang));
      textarea?.focus();
      return;
    }

    const parsedItems = trimmed
      ? parseSmartInput(trimmed, learnedMap, draft.allowMultiSplit)
      : [
          {
            content: draft.selectedHabit
              ? `${draft.selectedHabit}${lang === 'en' ? ' done' : ' 완료'}`
              : (lang === 'en' ? 'Photo note' : '사진 기록'),
            roomId: draft.roomId,
            entryType: 'note',
            scheduledText: '',
            isDone: false,
          },
        ];

    const payloads = parsedItems.map((p, idx) => ({
      content: p.content,
      roomId: parsedItems.length === 1 && draft.manualPicked ? draft.roomId : p.roomId,
      photos: idx === 0 ? [...draft.photos] : [],
      manualChanged: parsedItems.length === 1 && draft.manualPicked,
      habitLabel: idx === 0 ? draft.selectedHabit : '',
      entryType: p.entryType,
      scheduledText: p.scheduledText,
      isDone: p.isDone,
    }));

    store.addNotesBatch(payloads);

    const singleRoomName = getRoomText(payloads[0].roomId, lang).full;
    const count = payloads.length;

    draft.text = '';
    draft.photos = [];
    draft.selectedHabit = '';
    draft.habitBarOpen = false;
    draft.manualPicked = false;
    draft.allowMultiSplit = true;
    draft.roomId = 'daily';

    if (count > 1) {
      showToast(t('savedBatch', lang, { n: count }));
    } else {
      showToast(t('savedRoom', lang, { room: singleRoomName }));
    }
  });
}
