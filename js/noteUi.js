import {
  ROOMS, ENTRY_TYPES, getIcon, getRoomText,
  t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js?v=51';
import { store, mediaStore, compressImageToBlob } from './storage.js?v=51';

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

export function renderNoteCard(item, lang, { showRoomPill = true } = {}) {
  const rt = getRoomText(item.roomId, lang);
  const et = ENTRY_TYPES[item.entryType] || ENTRY_TYPES.note;
  const cls = ['gratitude', 'schedule', 'quote', 'idea'].includes(item.entryType) ? `type-${item.entryType}` : '';
  const pids = (item.photoIds || []).slice(0, 4);

  const photosHtml = pids.length
    ? `<div class="photo-grid cnt-${pids.length}">
         ${pids.map((pid) => `<button type="button" class="note-photo-btn" data-lightbox="${escapeHtml(pid)}"><img data-media-id="${escapeHtml(pid)}" alt="기록 사진" class="note-photo" loading="lazy" /></button>`).join('')}
       </div>`
    : '';

  const bodyHtml = item.entryType === 'todo'
    ? `<button type="button" class="todo-row" data-toggle-todo="${escapeHtml(item.id)}">
         <span class="todo-box ${item.isDone ? 'done' : ''}">${item.isDone ? '✓' : ''}</span>
         <span class="note-body todo-text ${item.isDone ? 'done' : ''}">${escapeHtml(item.content)}</span>
       </button>`
    : `<div class="note-body ${item.entryType === 'quote' ? 'is-quote' : ''} ${item.entryType === 'schedule' && item.isDone ? 'todo-text done' : ''}">${item.entryType === 'quote' ? `"${escapeHtml(item.content.replace(/^["“”'‘’]|["“”'‘’]$/g, ''))}"` : escapeHtml(item.content)}</div>`;

  const schedBadge = item.scheduledText
    ? `<span class="type-pill" style="background:${item.isDone ? '#EDF5EF' : '#EBF2FA'}; color:${item.isDone ? '#3D624E' : '#3F658B'};">${getIcon('schedule')} ${escapeHtml(item.scheduledText)}${item.isDone ? ' · ✓' : ''}</span>`
    : '';

  const schedDoneBtn = item.entryType === 'schedule'
    ? `<button type="button" class="act-chip ${item.isDone ? 'done-on' : ''}" data-toggle-todo="${escapeHtml(item.id)}">${getIcon('check')} ${escapeHtml(item.isDone ? t('actDoneOn', lang) : t('actDone', lang))}</button>`
    : '';

  return `
    <article class="card note-card ${cls}">
      <div class="note-top">
        <div class="pill-group">
          ${showRoomPill ? `<span class="room-pill" style="background:${rt.bg}; color:${rt.color};">${escapeHtml(rt.full)}</span>` : ''}
          ${item.entryType !== 'note' ? `<span class="type-pill" style="background:${et.bg}; color:${et.color};">${getIcon(et.iconKey)} ${escapeHtml(et[lang] || et.ko)}</span>` : ''}
          ${schedBadge}
        </div>
        <span class="note-date">${formatDate(item.createdAt, lang)}</span>
      </div>
      ${photosHtml}
      ${bodyHtml}
      <div class="note-footer">
        <span style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(item.habitLabel || '')}</span>
        <div class="note-actions">
          ${schedDoneBtn}
          <button type="button" class="act-chip ${item.isPinned ? 'on' : ''}" data-pin="${escapeHtml(item.id)}">${getIcon('pin')} ${escapeHtml(item.isPinned ? t('actUnpin', lang) : t('actPin', lang))}</button>
          <button type="button" class="act-chip ${item.isHighlight ? 'star-on' : ''}" data-star="${escapeHtml(item.id)}">${getIcon('highlight')} ${escapeHtml(item.isHighlight ? t('actStarOn', lang) : t('actStar', lang))}</button>
          <button type="button" class="act-chip" data-edit="${escapeHtml(item.id)}">${getIcon('edit')} ${escapeHtml(t('actEdit', lang))}</button>
          <button type="button" class="act-chip del" data-del="${escapeHtml(item.id)}">${getIcon('trash')}</button>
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
      const target = store.getState().notes.find((n) => n.id === b.dataset.edit);
      if (target) openEditNoteModal(target, onMutate);
    })
  );
  scopeEl.querySelectorAll('[data-del]').forEach((b) =>
    b.addEventListener('click', () => {
      if (window.confirm(t('deleteConfirm', lang))) { store.deleteNote(b.dataset.del); onMutate?.(); }
    })
  );
}

export function openEditNoteModal(note, onAfterSave) {
  const { lang } = store.getState();
  const editState = {
    content: note.content,
    roomId: note.roomId,
    entryType: note.entryType || 'note',
    scheduledText: note.scheduledText || '',
    photoIds: [...(note.photoIds || [])],
  };

  function renderModal() {
    openModal(
      `<div class="sheet">
        <div class="sheet-head">
          <h3>${getIcon('edit')} ${escapeHtml(t('editTitle', lang))}</h3>
          <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
        </div>
        <div class="sheet-body">
          <textarea id="edit-note-content" class="text-input" rows="5" style="line-height:1.7;">${escapeHtml(editState.content)}</textarea>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <select id="edit-note-room" class="text-input">
              ${ROOMS.map((r) => `<option value="${r.id}" ${editState.roomId === r.id ? 'selected' : ''}>${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
            </select>
            <select id="edit-note-type" class="text-input">
              ${Object.entries(ENTRY_TYPES).map(([k, v]) => `<option value="${k}" ${editState.entryType === k ? 'selected' : ''}>${escapeHtml(v[lang] || v.ko)}</option>`).join('')}
            </select>
          </div>
          <input type="text" id="edit-note-schedule" class="text-input" value="${escapeHtml(editState.scheduledText)}" placeholder="${lang === 'en' ? 'Schedule time (optional)' : '일정 날짜·시간 (선택)'}" />

          ${editState.photoIds.length ? `
            <div class="attach-preview">
              ${editState.photoIds.map((pid, idx) => `
                <div class="attach-thumb-wrap">
                  <img data-media-id="${escapeHtml(pid)}" class="attach-thumb" alt="첨부 사진" />
                  <button type="button" class="attach-remove" data-rm-edit-photo="${idx}">✕</button>
                </div>`).join('')}
            </div>` : ''}

          <div class="action-row" style="border-top:none; padding-top:0;">
            <input type="file" id="edit-photo-input" accept="image/*" multiple hidden />
            <button type="button" class="soft-tool-btn" id="btn-edit-add-photo">${getIcon('photo')}<span>${escapeHtml(t('toolPhoto', lang))} (${editState.photoIds.length}/4)</span></button>
            <button type="button" class="save-btn" id="btn-save-edit">${escapeHtml(t('saveSimple', lang))}</button>
          </div>
        </div>
      </div>`,
      {
        onMount(root) {
          hydrateMediaIn(root);
          const contentEl = root.querySelector('#edit-note-content');
          const roomEl = root.querySelector('#edit-note-room');
          const typeEl = root.querySelector('#edit-note-type');
          const schedEl = root.querySelector('#edit-note-schedule');

          contentEl?.addEventListener('input', (e) => { editState.content = e.target.value; });
          roomEl?.addEventListener('change', (e) => { editState.roomId = e.target.value; });
          typeEl?.addEventListener('change', (e) => { editState.entryType = e.target.value; });
          schedEl?.addEventListener('input', (e) => { editState.scheduledText = e.target.value; });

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
            renderModal();
          });

          root.querySelectorAll('[data-rm-edit-photo]').forEach((b) =>
            b.addEventListener('click', () => {
              editState.photoIds.splice(Number(b.dataset.rmEditPhoto), 1);
              renderModal();
            })
          );

          root.querySelector('#btn-save-edit')?.addEventListener('click', () => {
            const content = editState.content.trim();
            if (!content && !editState.photoIds.length) {
              showToast(t('emptyInput', lang));
              return;
            }
            const entryType = editState.entryType || 'note';
            const scheduledText = entryType === 'schedule' ? editState.scheduledText.trim() : '';
            const isDone = entryType === 'schedule' || entryType === 'todo' ? note.isDone : false;

            store.updateNote(note.id, {
              content: content || (lang === 'en' ? 'Photo note' : '사진 기록'),
              roomId: editState.roomId || note.roomId,
              entryType,
              scheduledText,
              isDone,
              photoIds: editState.photoIds,
            });
            showToast(t('editSaved', lang), { iconKey: 'lamp' });
            if (typeof onAfterSave === 'function') onAfterSave();
            else closeModal();
          });
        },
      }
    );
  }

  renderModal();
}
