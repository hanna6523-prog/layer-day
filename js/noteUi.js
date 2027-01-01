import { ROOMS, ENTRY_TYPES, getIcon, getRoomText, t, escapeHtml, formatDate, openModal, closeModal, showToast } from './config.js';
import { store, mediaStore } from './storage.js';

export function openLightbox(photoId) {
  if (!photoId) return;
  const root = document.getElementById('lightbox-root');
  if (!root) return;
  const cached = mediaStore.getCachedUrl(photoId);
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
  root.querySelector('#active-lightbox')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) close(); });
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
    : `<div class="note-body ${item.entryType === 'quote' ? 'is-quote' : ''}">${item.entryType === 'quote' ? `"${escapeHtml(item.content.replace(/^["“”'‘’]|["“”'‘’]$/g, ''))}"` : escapeHtml(item.content)}</div>`;

  const schedBadge = item.scheduledText
    ? `<span class="type-pill" style="background:${item.isDone ? '#EEF5EF' : '#EBF2FA'}; color:${item.isDone ? '#4B7760' : '#3F658B'};">${getIcon('schedule')} ${escapeHtml(item.scheduledText)}${item.isDone ? ' · ✓' : ''}</span>`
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

  scopeEl.querySelectorAll('[data-lightbox]').forEach((b) => b.addEventListener('click', () => openLightbox(b.dataset.lightbox)));
  scopeEl.querySelectorAll('[data-toggle-todo]').forEach((b) => b.addEventListener('click', () => { store.toggleTodo(b.dataset.toggleTodo); onMutate?.(); }));
  scopeEl.querySelectorAll('[data-pin]').forEach((b) => b.addEventListener('click', () => { store.togglePin(b.dataset.pin); onMutate?.(); }));
  scopeEl.querySelectorAll('[data-star]').forEach((b) => b.addEventListener('click', () => { store.toggleHighlight(b.dataset.star); onMutate?.(); }));
  scopeEl.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
    const target = store.getState().notes.find((n) => n.id === b.dataset.edit);
    if (target) openEditNoteModal(target, onMutate);
  }));
  scopeEl.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    if (window.confirm(t('deleteConfirm', lang))) { store.deleteNote(b.dataset.del); onMutate?.(); }
  }));
}

export function openEditNoteModal(note, onAfterSave) {
  const { lang } = store.getState();
  let workingPhotoIds = [...(note.photoIds || [])];

  function renderModal() {
    openModal(
      `<div class="sheet">
        <div class="sheet-head">
          <h3>${getIcon('edit')} ${escapeHtml(t('editTitle', lang))}</h3>
          <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
        </div>
        <div class="sheet-body">
          <textarea id="edit-note-content" class="text-input" rows="5" style="line-height:1.7;">${escapeHtml(note.content)}</textarea>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <select id="edit-note-room" class="text-input">
              ${ROOMS.map((r) => `<option value="${r.id}" ${note.roomId === r.id ? 'selected' : ''}>${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
            </select>
            <select id="edit-note-type" class="text-input">
              ${Object.entries(ENTRY_TYPES).map(([k, v]) => `<option value="${k}" ${note.entryType === k ? 'selected' : ''}>${escapeHtml(v[lang] || v.ko)}</option>`).join('')}
            </select>
          </div>
          <input type="text" id="edit-note-schedule" class="text-input" value="${escapeHtml(note.scheduledText || '')}" placeholder="${lang === 'en' ? 'Schedule time (optional)' : '일정 날짜·시간 (선택)'}" />

          ${workingPhotoIds.length ? `
            <div class="attach-preview">
              ${workingPhotoIds.map((pid, idx) => `
                <div class="attach-thumb-wrap">
                  <img data-media-id="${escapeHtml(pid)}" class="attach-thumb" alt="첨부 사진" />
                  <button type="button" class="attach-remove" data-rm-edit-photo="${idx}">✕</button>
                </div>`).join('')}
            </div>` : ''}

          <button type="button" class="primary-btn" id="btn-save-edit">${escapeHtml(t('saveSimple', lang))}</button>
        </div>
      </div>`,
      {
        onMount(root) {
          hydrateMediaIn(root);
          root.querySelectorAll('[data-rm-edit-photo]').forEach((b) => b.addEventListener('click', () => {
            workingPhotoIds.splice(Number(b.dataset.rmEditPhoto), 1);
            renderModal();
          }));
          root.querySelector('#btn-save-edit')?.addEventListener('click', () => {
            const content = root.querySelector('#edit-note-content')?.value.trim();
            if (!content) { showToast(t('emptyInput', lang)); return; }
            const entryType = root.querySelector('#edit-note-type')?.value || 'note';
            const rawSched = root.querySelector('#edit-note-schedule')?.value.trim() || '';
            const scheduledText = entryType === 'schedule' ? rawSched : '';
            const isDone = entryType === 'schedule' ? note.isDone : (entryType === 'todo' ? note.isDone : false);

            store.updateNote(note.id, {
              content,
              roomId: root.querySelector('#edit-note-room')?.value || note.roomId,
              entryType,
              scheduledText,
              isDone,
              photoIds: workingPhotoIds,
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
