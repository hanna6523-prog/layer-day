import {
  ROOMS, ENTRY_TYPES, getIcon, getRoomText,
  t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js?v=53';
import { store, mediaStore, compressImageToBlob } from './storage.js?v=53';

export function openLightbox(photoId) {
  if (!photoId) return;
  const root = document.getElementById('lightbox-root');
  if (!root) return;
  const cached = mediaStore.getCachedUrl(photoId);
  try { history.pushState({ layerDayLightbox: true }, ''); } catch { /* ignore */ }
  root.innerHTML = `
    <div class="lightbox-backdrop" id="active-lightbox">
      <button type="button" class="lightbox-close" id="btn-close-lightbox">✕</button>
      <img src="${cached || ''}" alt="확대 사진" class="lightbox-img" id="lightbox-img" />
    </div>`;
  const img = root.querySelector('#lightbox-img');
  if (!cached) {
    mediaStore.getUrl(photoId).then((u) => { if (u && img) img.src = u; });
  }
  const close = () => { root.innerHTML = ''; };
  root.querySelector('#btn-close-lightbox')?.addEventListener('click', close);
  root.querySelector('#active-lightbox')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) close();
  });
}

export function hydrateMediaIn(container) {
  if (!container) return;
  container.querySelectorAll('img[data-media-id]').forEach(async (img) => {
    const pid = img.dataset.mediaId;
    const cached = mediaStore.getCachedUrl(pid);
    if (cached) {
      if (img.src !== cached) img.src = cached;
      return;
    }
    const url = await mediaStore.getUrl(pid);
    if (url && img.isConnected) img.src = url;
  });
}

export function renderTypePill(item, lang, { isDesk = false } = {}) {
  if (item.entryType === 'note') return '';
  const et = ENTRY_TYPES[item.entryType] || ENTRY_TYPES.note;
  if (item.entryType === 'schedule') {
    const label = et[lang] || et.ko;
    const suffix = item.scheduledText ? ` · ${item.scheduledText}` : '';
    const doneMark = item.isDone ? ' ✓' : '';
    const bg = item.isDone ? '#EDF5EF' : et.bg;
    const color = item.isDone ? '#3D624E' : et.color;
    const toggleAttr = isDesk ? `data-desk-todo="${escapeHtml(item.id)}"` : `data-toggle-todo="${escapeHtml(item.id)}"`;
    return `<button type="button" class="type-pill is-toggle" ${toggleAttr} style="background:${bg}; color:${color};" aria-label="일정 완료 전환">${getIcon('schedule')}<span>${escapeHtml(label + suffix + doneMark)}</span></button>`;
  }
  return `<span class="type-pill" style="background:${et.bg}; color:${et.color};">${getIcon(et.iconKey)}<span>${escapeHtml(et[lang] || et.ko)}</span></span>`;
}

export function renderNoteCard(item, lang, { showRoomPill = true } = {}) {
  const rt = getRoomText(item.roomId, lang);
  const cls = ['gratitude', 'schedule', 'quote', 'idea'].includes(item.entryType) ? `type-${item.entryType}` : '';
  const pids = (item.photoIds || []).slice(0, 4);

  const photosHtml = pids.length
    ? `<div class="photo-grid cnt-${pids.length}">
         ${pids.map((pid) => `<button type="button" class="note-photo-btn" data-lightbox="${escapeHtml(pid)}"><img data-media-id="${escapeHtml(pid)}" alt="기록 사진" class="note-photo" loading="lazy" /></button>`).join('')}
       </div>`
    : '';

  const bodyHtml = item.entryType === 'todo'
    ? `<div class="todo-row">
         <button type="button" class="todo-check-btn" data-toggle-todo="${escapeHtml(item.id)}" aria-label="할 일 완료">
           <span class="todo-box ${item.isDone ? 'done' : ''}">${item.isDone ? '✓' : ''}</span>
         </button>
         <div class="note-body tappable todo-text ${item.isDone ? 'done' : ''}" data-edit="${escapeHtml(item.id)}">${escapeHtml(item.content)}</div>
       </div>`
    : `<div class="note-body tappable ${item.entryType === 'quote' ? 'is-quote' : ''} ${item.entryType === 'schedule' && item.isDone ? 'todo-text done' : ''}" data-edit="${escapeHtml(item.id)}">${item.entryType === 'quote' ? `"${escapeHtml(item.content.replace(/^["“”'‘’]|["“”'‘’]$/g, ''))}"` : escapeHtml(item.content)}</div>`;

  return `
    <article class="card note-card ${cls}">
      <div class="note-top">
        <div class="pill-group">
          ${showRoomPill ? `<span class="room-pill" style="background:${rt.bg}; color:${rt.color};">${escapeHtml(rt.full)}</span>` : ''}
          ${renderTypePill(item, lang)}
        </div>
        <span class="note-date">${formatDate(item.createdAt, lang)}</span>
      </div>
      ${photosHtml}
      ${bodyHtml}
      <div class="note-footer">
        ${item.habitLabel ? `<span style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(item.habitLabel)}</span>` : ''}
        <div class="note-actions">
          <button type="button" class="act-chip ${item.isPinned ? 'on' : ''}" data-pin="${escapeHtml(item.id)}">${getIcon('pin')}<span>${escapeHtml(item.isPinned ? t('actUnpin', lang) : t('actPin', lang))}</span></button>
          <button type="button" class="act-chip ${item.isHighlight ? 'star-on' : ''}" data-star="${escapeHtml(item.id)}">${getIcon('highlight')}<span>${escapeHtml(item.isHighlight ? t('actStarOn', lang) : t('actStar', lang))}</span></button>
        </div>
      </div>
    </article>`;
}

export function bindNoteCardActions(scopeEl, onMutate, lang) {
  if (!scopeEl) return;
  hydrateMediaIn(scopeEl);

  scopeEl.querySelectorAll('[data-lightbox]').forEach((b) =>
    b.addEventListener('click', () => openLightbox(b.dataset.lightbox))
  );
  scopeEl.querySelectorAll('[data-toggle-todo]').forEach((b) =>
    b.addEventListener('click', () => { store.toggleTodo(b.dataset.toggleTodo); onMutate?.(); })
  );
  scopeEl.querySelectorAll('[data-pin]').forEach((b) =>
    b.addEventListener('click', () => { store.togglePin(b.dataset.pin); onMutate?.(); })
  );
  scopeEl.querySelectorAll('[data-star]').forEach((b) =>
    b.addEventListener('click', () => { store.toggleHighlight(b.dataset.star); onMutate?.(); })
  );
  scopeEl.querySelectorAll('[data-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      if (window.getSelection && window.getSelection().toString()) return;
      const target = store.getState().notes.find((n) => n.id === b.dataset.edit);
      if (target) openEditNoteModal(target, onMutate);
    })
  );
}

export function openEditNoteModal(note, onAfterSave, { isDesk = false } = {}) {
  const { lang } = store.getState();
  const editState = {
    content: note.content,
    roomId: note.roomId,
    entryType: note.entryType || 'note',
    scheduledText: note.scheduledText || '',
    photoIds: [...(note.photoIds || [])],
  };

  function buildValidatedPatch() {
    const content = editState.content.trim();
    if (!content && !editState.photoIds.length) {
      showToast(t('emptyInput', lang));
      return null;
    }
    const entryType = editState.entryType || 'note';
    const scheduledText = entryType === 'schedule' ? editState.scheduledText.trim() : '';
    const isDone = entryType === 'schedule' || entryType === 'todo' ? note.isDone : false;
    return {
      content: content || (lang === 'en' ? 'Photo note' : '사진 기록'),
      roomId: editState.roomId || note.roomId,
      entryType,
      scheduledText,
      isDone,
      photoIds: editState.photoIds,
    };
  }

  function renderModal(autoFocus = false) {
    const isSched = editState.entryType === 'schedule';
    openModal(
      `<div class="sheet">
        <div class="sheet-head">
          <h3>${getIcon('edit')}<span>${escapeHtml(t('editTitle', lang))}</span></h3>
          <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
        </div>
        <div class="sheet-body">
          <textarea id="edit-note-content" class="text-input" rows="4" style="line-height:1.68; min-height:108px;">${escapeHtml(editState.content)}</textarea>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <select id="edit-note-room" class="text-input">
              ${ROOMS.map((r) => `<option value="${r.id}" ${editState.roomId === r.id ? 'selected' : ''}>${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
            </select>
            <select id="edit-note-type" class="text-input">
              ${Object.entries(ENTRY_TYPES).map(([k, v]) => `<option value="${k}" ${editState.entryType === k ? 'selected' : ''}>${escapeHtml(v[lang] || v.ko)}</option>`).join('')}
            </select>
          </div>

          <div id="edit-schedule-wrap" style="display:${isSched ? 'block' : 'none'};">
            <input type="text" id="edit-note-schedule" class="text-input" value="${escapeHtml(editState.scheduledText)}" placeholder="${lang === 'en' ? 'Date & time badge (e.g. Jan 6 10am)' : '일정 배지 날짜·시간 (예: 1/6 오전 10시)'}" />
          </div>

          ${editState.photoIds.length ? `
            <div class="attach-preview">
              ${editState.photoIds.map((pid, idx) => `
                <div class="attach-thumb-wrap">
                  <img data-media-id="${escapeHtml(pid)}" class="attach-thumb" alt="첨부 사진" />
                  <button type="button" class="attach-remove" data-rm-edit-photo="${idx}">✕</button>
                </div>`).join('')}
            </div>` : ''}

          <div class="action-row" style="border-top:none; padding-top:2px;">
            <input type="file" id="edit-photo-input" accept="image/*" multiple hidden />
            <button type="button" class="soft-tool-btn" id="btn-edit-add-photo">${getIcon('photo')}<span>${escapeHtml(t('toolPhoto', lang))} (${editState.photoIds.length}/4)</span></button>
            <button type="button" class="save-btn" id="btn-save-edit">${escapeHtml(t('saveSimple', lang))}</button>
          </div>

          <div class="edit-sub-actions">
            ${isDesk ? `<button type="button" class="move-now-btn" id="btn-move-room-now">${getIcon('lamp')}<span>${lang === 'en' ? 'Move to Room Now' : '지금 방으로 보내기'}</span></button>` : ''}
            <button type="button" class="delete-link-btn" id="btn-delete-in-modal">${getIcon('trash')}<span>${escapeHtml(t('actDel', lang))}</span></button>
          </div>
        </div>
      </div>`,
      {
        onMount(root) {
          hydrateMediaIn(root);
          const contentEl = root.querySelector('#edit-note-content');
          const schedWrap = root.querySelector('#edit-schedule-wrap');

          if (autoFocus && contentEl) {
            contentEl.focus();
            const len = contentEl.value.length;
            contentEl.setSelectionRange(len, len);
            contentEl.scrollTop = contentEl.scrollHeight;
          }

          contentEl?.addEventListener('input', (e) => { editState.content = e.target.value; });
          root.querySelector('#edit-note-room')?.addEventListener('change', (e) => { editState.roomId = e.target.value; });
          root.querySelector('#edit-note-type')?.addEventListener('change', (e) => {
            editState.entryType = e.target.value;
            if (schedWrap) schedWrap.style.display = e.target.value === 'schedule' ? 'block' : 'none';
          });
          root.querySelector('#edit-note-schedule')?.addEventListener('input', (e) => { editState.scheduledText = e.target.value; });

          const fileInput = root.querySelector('#edit-photo-input');
          root.querySelector('#btn-edit-add-photo')?.addEventListener('click', () => {
            if (editState.photoIds.length >= 4) {
              showToast(lang === 'en' ? 'Up to 4 photos per story.' : '사진은 최대 4장까지 담을 수 있어요.');
              return;
            }
            fileInput?.click();
          });

          fileInput?.addEventListener('change', async (e) => {
            const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
            e.target.value = '';
            const remain = Math.max(0, 4 - editState.photoIds.length);
            for (const file of files.slice(0, remain)) {
              try {
                const blob = await compressImageToBlob(file, 960, 0.72);
                editState.photoIds.push(await mediaStore.putBlob(blob));
              } catch { /* skip */ }
            }
            renderModal(false);
          });

          root.querySelectorAll('[data-rm-edit-photo]').forEach((b) =>
            b.addEventListener('click', () => {
              editState.photoIds.splice(Number(b.dataset.rmEditPhoto), 1);
              renderModal(false);
            })
          );

          root.querySelector('#btn-save-edit')?.addEventListener('click', () => {
            const patch = buildValidatedPatch();
            if (!patch) return;

            if (isDesk) store.updateDeskNote(note.id, patch);
            else store.updateNote(note.id, patch);

            showToast(t('editSaved', lang), { iconKey: 'lamp' });
            if (typeof onAfterSave === 'function') onAfterSave();
            else closeModal();
          });

          root.querySelector('#btn-move-room-now')?.addEventListener('click', () => {
            const patch = buildValidatedPatch();
            if (!patch) return;

            store.updateDeskNote(note.id, patch);
            const moved = store.commitDeskToRooms([note.id]);
            if (moved.length) {
              showToast(t('savedReceiptOne', lang, { room: getRoomText(patch.roomId, lang).full }), { iconKey: 'lamp' });
            }
            if (typeof onAfterSave === 'function') onAfterSave();
            else closeModal();
          });

          root.querySelector('#btn-delete-in-modal')?.addEventListener('click', () => {
            if (!window.confirm(t('deleteConfirm', lang))) return;
            if (isDesk) store.deleteDeskNote(note.id);
            else store.deleteNote(note.id);
            if (typeof onAfterSave === 'function') onAfterSave();
            else closeModal();
          });
        },
      }
    );
  }

  renderModal(true);
}
