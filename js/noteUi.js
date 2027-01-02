import {
  ROOMS, ENTRY_TYPES, getIcon, getRoomText,
  t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js?v=53';
import { store, mediaStore, compressImageToBlob } from './storage.js?v=53';
import {
  toIsoDate, parseIsoToTimestamp, getItemScheduleIso,
} from './classifier.js?v=60';

export const MAX_PHOTOS = 20;

export function downloadScheduleIcs(item, lang = 'ko') {
  const iso = getItemScheduleIso(item);
  if (!iso) {
    showToast(lang === 'en' ? 'Set a schedule date first.' : '일정 날짜를 먼저 지정해 주세요.');
    return;
  }
  const [y, m, d] = iso.split('-').map(Number);
  const startStr = `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;
  const nextDay = new Date(y, m - 1, d + 1);
  const endStr = `${nextDay.getFullYear()}${String(nextDay.getMonth() + 1).padStart(2, '0')}${String(nextDay.getDate()).padStart(2, '0')}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const summary = String(item.content || '층층노트 일정').replace(/\r?\n/g, ' ').replace(/[;,\\]/g, ' ');
  const desc = item.scheduledText ? `${item.scheduledText} · 층층노트` : '층층노트에서 등록된 일정';

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Layer-Day//ChongChongNote//KO',
    'BEGIN:VEVENT',
    `UID:${item.id || Date.now()}@layer-day`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${startStr}`,
    `DTEND;VALUE=DATE:${endStr}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `layer-day-${iso}.ics`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(lang === 'en' ? 'Calendar file (.ics) saved.' : '캘린더 파일(.ics)을 내려받았어요.', { iconKey: 'schedule' });
}

export function openLightbox(photoIdsOrSingle, startIndex = 0) {
  const list = Array.isArray(photoIdsOrSingle)
    ? photoIdsOrSingle.filter(Boolean)
    : (photoIdsOrSingle ? [photoIdsOrSingle] : []);
  if (!list.length) return;

  const root = document.getElementById('lightbox-root');
  if (!root) return;

  let curIdx = Math.max(0, Math.min(startIndex, list.length - 1));
  try { history.pushState({ layerDayLightbox: true }, ''); } catch { /* ignore */ }

  let touchStartX = 0;

  const cleanupAndClose = () => {
    window.removeEventListener('keydown', onKey);
    root.innerHTML = '';
  };

  const renderFrame = () => {
    const pid = list[curIdx];
    const cached = mediaStore.getCachedUrl(pid);
    const multi = list.length > 1;

    root.innerHTML = `
      <div class="lightbox-backdrop" id="active-lightbox">
        ${multi ? `<div class="lightbox-counter">${curIdx + 1} / ${list.length}</div>` : ''}
        <button type="button" class="lightbox-close" id="btn-close-lightbox">✕</button>
        ${multi ? `<button type="button" class="lightbox-nav prev" id="btn-lb-prev" ${curIdx === 0 ? 'disabled' : ''}>‹</button>` : ''}
        <img src="${cached || ''}" alt="확대 사진" class="lightbox-img" id="lightbox-img" />
        ${multi ? `<button type="button" class="lightbox-nav next" id="btn-lb-next" ${curIdx === list.length - 1 ? 'disabled' : ''}>›</button>` : ''}
      </div>`;

    const img = root.querySelector('#lightbox-img');
    if (!cached) {
      mediaStore.getUrl(pid).then((u) => { if (u && img && img.isConnected) img.src = u; });
    }

    root.querySelector('#btn-close-lightbox')?.addEventListener('click', cleanupAndClose);
    root.querySelector('#btn-lb-prev')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (curIdx > 0) { curIdx -= 1; renderFrame(); }
    });
    root.querySelector('#btn-lb-next')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (curIdx < list.length - 1) { curIdx += 1; renderFrame(); }
    });

    const bd = root.querySelector('#active-lightbox');
    bd?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) cleanupAndClose();
    });
    bd?.addEventListener('touchstart', (e) => {
      touchStartX = e.touches?.[0]?.clientX || 0;
    }, { passive: true });
    bd?.addEventListener('touchend', (e) => {
      if (!multi) return;
      const endX = e.changedTouches?.[0]?.clientX || 0;
      const diff = endX - touchStartX;
      if (diff > 45 && curIdx > 0) { curIdx -= 1; renderFrame(); }
      else if (diff < -45 && curIdx < list.length - 1) { curIdx += 1; renderFrame(); }
    }, { passive: true });
  };

  const onKey = (e) => {
    if (!root.innerHTML.trim()) { window.removeEventListener('keydown', onKey); return; }
    if (e.key === 'Escape') cleanupAndClose();
    else if (e.key === 'ArrowLeft' && curIdx > 0) { curIdx -= 1; renderFrame(); }
    else if (e.key === 'ArrowRight' && curIdx < list.length - 1) { curIdx += 1; renderFrame(); }
  };

  window.addEventListener('keydown', onKey);
  renderFrame();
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

export function renderPhotoGrid(pids = []) {
  if (!pids || !pids.length) return '';
  const visible = pids.slice(0, 4);
  const extra = pids.length - 4;
  const encodedList = encodeURIComponent(JSON.stringify(pids));

  return `
    <div class="photo-grid cnt-${visible.length}" data-lightbox-group="${encodedList}">
      ${visible.map((pid, idx) => `
        <button type="button" class="note-photo-btn" data-lightbox-idx="${idx}">
          <img data-media-id="${escapeHtml(pid)}" alt="기록 사진 ${idx + 1}" class="note-photo" loading="lazy" />
          ${idx === 3 && extra > 0 ? `<span class="photo-more-overlay">+${extra}</span>` : ''}
        </button>`).join('')}
    </div>`;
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

export function renderNoteCard(item, lang, { showRoomPill = true, isDesk = false } = {}) {
  const rt = getRoomText(item.roomId, lang);
  const cls = ['gratitude', 'schedule', 'quote', 'idea'].includes(item.entryType) ? `type-${item.entryType}` : '';
  const editAttr = isDesk ? `data-desk-edit="${escapeHtml(item.id)}"` : `data-edit="${escapeHtml(item.id)}"`;
  const todoAttr = isDesk ? `data-desk-todo="${escapeHtml(item.id)}"` : `data-toggle-todo="${escapeHtml(item.id)}"`;

  const photosHtml = renderPhotoGrid(item.photoIds || []);
  const hasRealText = Boolean(item.content && item.content.trim() && item.content !== '사진 기록' && item.content !== 'Photo note');

  let bodyHtml = '';
  if (item.entryType === 'todo') {
    bodyHtml = `
      <div class="todo-row">
        <button type="button" class="todo-check-btn" ${todoAttr} aria-label="할 일 완료">
          <span class="todo-box ${item.isDone ? 'done' : ''}">${item.isDone ? '✓' : ''}</span>
        </button>
        <div class="note-body tappable todo-text ${item.isDone ? 'done' : ''}" ${editAttr}>${escapeHtml(item.content)}</div>
      </div>`;
  } else if (hasRealText || !(item.photoIds?.length)) {
    const formatted = item.entryType === 'quote'
      ? `"${escapeHtml(item.content.replace(/^["“”'‘’]|["“”'‘’]$/g, ''))}"`
      : escapeHtml(item.content);
    bodyHtml = `<div class="note-body tappable ${item.entryType === 'quote' ? 'is-quote' : ''} ${item.entryType === 'schedule' && item.isDone ? 'todo-text done' : ''}" ${editAttr}>${formatted}</div>`;
  }

  return `
    <article class="card note-card ${cls}">
      <div class="note-top">
        <div class="pill-group">
          ${isDesk ? `<span class="desk-badge-pill">${lang === 'en' ? 'Desk' : '책상'}</span>` : ''}
          ${showRoomPill ? `<span class="room-pill" style="background:${rt.bg}; color:${rt.color};">${escapeHtml(rt.full)}</span>` : ''}
          ${renderTypePill(item, lang, { isDesk })}
        </div>
        <div class="note-top-right">
          <span class="note-date">${formatDate(item.createdAt, lang)}</span>
          <button type="button" class="card-edit-ico" ${editAttr} aria-label="편집">${getIcon('edit')}</button>
        </div>
      </div>
      ${photosHtml}
      ${bodyHtml}
      ${!isDesk ? `
        <div class="note-footer">
          ${item.habitLabel ? `<span style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(item.habitLabel)}</span>` : ''}
          <div class="note-actions">
            <button type="button" class="act-chip ${item.isPinned ? 'on' : ''}" data-pin="${escapeHtml(item.id)}">${getIcon('pin')}<span>${escapeHtml(item.isPinned ? t('actUnpin', lang) : t('actPin', lang))}</span></button>
            <button type="button" class="act-chip ${item.isHighlight ? 'star-on' : ''}" data-star="${escapeHtml(item.id)}">${getIcon('highlight')}<span>${escapeHtml(item.isHighlight ? t('actStarOn', lang) : t('actStar', lang))}</span></button>
          </div>
        </div>` : ''}
    </article>`;
}

export function bindLightboxIn(scopeEl) {
  if (!scopeEl) return;
  scopeEl.querySelectorAll('[data-lightbox-group]').forEach((grid) => {
    let list = [];
    try { list = JSON.parse(decodeURIComponent(grid.dataset.lightboxGroup || '[]')); } catch { list = []; }
    grid.querySelectorAll('[data-lightbox-idx]').forEach((btn) =>
      btn.addEventListener('click', () => openLightbox(list, Number(btn.dataset.lightboxIdx || 0)))
    );
  });
  scopeEl.querySelectorAll('[data-lightbox]').forEach((b) =>
    b.addEventListener('click', () => openLightbox(b.dataset.lightbox))
  );
}

export function bindNoteCardActions(scopeEl, onMutate, lang) {
  if (!scopeEl) return;
  hydrateMediaIn(scopeEl);
  bindLightboxIn(scopeEl);

  scopeEl.querySelectorAll('[data-toggle-todo]').forEach((b) =>
    b.addEventListener('click', () => { store.toggleTodo(b.dataset.toggleTodo); onMutate?.(); })
  );
  scopeEl.querySelectorAll('[data-desk-todo]').forEach((b) =>
    b.addEventListener('click', () => { store.toggleDeskTodo(b.dataset.deskTodo); onMutate?.(); })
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
      if (target) openEditNoteModal(target, onMutate, { isDesk: false });
    })
  );
  scopeEl.querySelectorAll('[data-desk-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      if (window.getSelection && window.getSelection().toString()) return;
      const target = store.getState().deskNotes.find((n) => n.id === b.dataset.deskEdit);
      if (target) openEditNoteModal(target, onMutate, { isDesk: true });
    })
  );
}

function extractTimeNote(scheduledText = '') {
  return String(scheduledText || '')
    .replace(/^\d{4}[-./년]\s*\d{1,2}[-./월]\s*\d{1,2}일?\s*/, '')
    .replace(/^\d{1,2}\s*월\s*\d{1,2}\s*일\s*/, '')
    .replace(/^\d{1,2}\/\d{1,2}\s*/, '')
    .replace(/^(?:내일|모레|글피|이번\s*주|다음\s*주)\s*/, '')
    .trim();
}

function formatScheduleBadge(isoDate = '', timeNote = '') {
  if (!isoDate) return timeNote.trim();
  const [y, m, d] = isoDate.split('-').map(Number);
  const curYear = new Date().getFullYear();
  const datePart = y === curYear ? `${m}/${d}` : `${y}.${m}.${d}`;
  return timeNote.trim() ? `${datePart} ${timeNote.trim()}` : datePart;
}

export function openEditNoteModal(note, onAfterSave, { isDesk = false } = {}) {
  const { lang } = store.getState();
  const initContent = (note.content === '사진 기록' || note.content === 'Photo note') && (note.photoIds?.length)
    ? ''
    : note.content;

  const editState = {
    content: initContent,
    roomId: note.roomId,
    entryType: note.entryType || 'note',
    recordDateIso: toIsoDate(note.createdAt || Date.now()),
    scheduleDateIso: getItemScheduleIso(note) || toIsoDate(Date.now()),
    scheduleTimeNote: extractTimeNote(note.scheduledText || ''),
    photoIds: [...(note.photoIds || [])],
  };

  function buildValidatedPatch() {
    const content = editState.content.trim();
    if (!content && !editState.photoIds.length) {
      showToast(t('emptyInput', lang));
      return null;
    }
    const entryType = editState.entryType || 'note';
    const scheduledDate = entryType === 'schedule' ? editState.scheduleDateIso : '';
    const scheduledText = entryType === 'schedule'
      ? formatScheduleBadge(editState.scheduleDateIso, editState.scheduleTimeNote)
      : '';
    const isDone = entryType === 'schedule' || entryType === 'todo' ? Boolean(note.isDone) : false;
    const createdAt = parseIsoToTimestamp(editState.recordDateIso, note.createdAt || Date.now());

    return {
      content: content || (lang === 'en' ? 'Photo note' : '사진 기록'),
      roomId: editState.roomId || note.roomId,
      entryType,
      scheduledText,
      scheduledDate,
      isDone,
      createdAt,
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
          <textarea id="edit-note-content" class="text-input" rows="4" placeholder="${lang === 'en' ? 'Write a memo...' : '내용을 자유롭게 적거나 이어 써요...'}" style="line-height:1.65; min-height:96px;">${escapeHtml(editState.content)}</textarea>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="edit-field-label" for="edit-note-room">${lang === 'en' ? 'Room' : '방'}</label>
              <select id="edit-note-room" class="text-input">
                ${ROOMS.map((r) => `<option value="${r.id}" ${editState.roomId === r.id ? 'selected' : ''}>${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="edit-field-label" for="edit-note-type">${lang === 'en' ? 'Type' : '유형'}</label>
              <select id="edit-note-type" class="text-input">
                ${Object.entries(ENTRY_TYPES).map(([k, v]) => `<option value="${k}" ${editState.entryType === k ? 'selected' : ''}>${escapeHtml(v[lang] || v.ko)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div>
            <label class="edit-field-label" for="edit-note-date">${lang === 'en' ? 'Record Date' : '기록 날짜'}</label>
            <input type="date" id="edit-note-date" class="text-input" value="${escapeHtml(editState.recordDateIso)}" />
          </div>

          <div id="edit-schedule-wrap" style="display:${isSched ? 'grid' : 'none'}; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="edit-field-label" for="edit-schedule-date">${lang === 'en' ? 'Schedule Date' : '일정 날짜'}</label>
              <input type="date" id="edit-schedule-date" class="text-input" value="${escapeHtml(editState.scheduleDateIso)}" />
            </div>
            <div>
              <label class="edit-field-label" for="edit-schedule-time">${lang === 'en' ? 'Time (optional)' : '시간 · 메모 (선택)'}</label>
              <input type="text" id="edit-schedule-time" class="text-input" value="${escapeHtml(editState.scheduleTimeNote)}" placeholder="${lang === 'en' ? 'e.g. 10am' : '예: 오전 10시'}" />
            </div>
          </div>

          ${editState.photoIds.length ? `
            <div>
              <div class="edit-field-label">${lang === 'en' ? `Photos (${editState.photoIds.length}/${MAX_PHOTOS})` : `첨부된 사진 (${editState.photoIds.length}/${MAX_PHOTOS}) · ✕로 개별 삭제`}</div>
              <div class="edit-thumb-grid">
                ${editState.photoIds.map((pid, idx) => `
                  <div class="attach-thumb-wrap">
                    <img data-media-id="${escapeHtml(pid)}" class="attach-thumb" alt="첨부 사진 ${idx + 1}" />
                    <button type="button" class="attach-remove" data-rm-edit-photo="${idx}" aria-label="사진 삭제">✕</button>
                  </div>`).join('')}
              </div>
            </div>` : ''}

          <div class="action-row" style="border-top:none; padding-top:2px;">
            <input type="file" id="edit-photo-input" accept="image/*" multiple hidden />
            <button type="button" class="soft-tool-btn" id="btn-edit-add-photo">${getIcon('photo')}<span>${lang === 'en' ? 'Add Photos' : '사진 추가'} (${editState.photoIds.length}/${MAX_PHOTOS})</span></button>
            <button type="button" class="save-btn" id="btn-save-edit">${escapeHtml(t('saveSimple', lang))}</button>
          </div>

          <div class="edit-sub-actions">
            ${isDesk ? `<button type="button" class="move-now-btn" id="btn-move-room-now">${getIcon('lamp')}<span>${lang === 'en' ? 'Move to Room' : '지금 방으로'}</span></button>` : ''}
            ${isSched ? `<button type="button" class="ics-btn" id="btn-edit-ics">${getIcon('schedule')}<span>${lang === 'en' ? 'Add to Calendar' : '내 캘린더(.ics)'}</span></button>` : ''}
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
            if (schedWrap) schedWrap.style.display = e.target.value === 'schedule' ? 'grid' : 'none';
          });
          root.querySelector('#edit-note-date')?.addEventListener('change', (e) => {
            if (e.target.value) editState.recordDateIso = e.target.value;
          });
          root.querySelector('#edit-schedule-date')?.addEventListener('change', (e) => {
            if (e.target.value) editState.scheduleDateIso = e.target.value;
          });
          root.querySelector('#edit-schedule-time')?.addEventListener('input', (e) => {
            editState.scheduleTimeNote = e.target.value;
          });

          const fileInput = root.querySelector('#edit-photo-input');
          root.querySelector('#btn-edit-add-photo')?.addEventListener('click', () => {
            if (editState.photoIds.length >= MAX_PHOTOS) {
              showToast(lang === 'en' ? `Up to ${MAX_PHOTOS} photos per story.` : `사진은 최대 ${MAX_PHOTOS}장까지 담을 수 있어요.`);
              return;
            }
            fileInput?.click();
          });

          fileInput?.addEventListener('change', async (e) => {
            const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
            e.target.value = '';
            const remain = Math.max(0, MAX_PHOTOS - editState.photoIds.length);
            if (!files.length || !remain) return;
            showToast(lang === 'en' ? 'Adding photos...' : '사진을 담는 중...', { iconKey: 'photo' });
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

            const todayIso = toIsoDate(Date.now());
            if (isDesk) {
              store.updateDeskNote(note.id, patch);
              // 책상 메모를 과거 날짜로 변경하면 해당 날짜의 방으로 바로 이동
              if (editState.recordDateIso < todayIso) {
                store.commitDeskToRooms([note.id]);
                showToast(
                  lang === 'en' ? 'Moved to room for that date.' : `${editState.recordDateIso.slice(5).replace('-', '/')} 기록으로 방에 정리했어요.`,
                  { iconKey: 'lamp' }
                );
              } else {
                showToast(t('editSaved', lang), { iconKey: 'lamp' });
              }
            } else {
              store.updateNote(note.id, patch);
              showToast(t('editSaved', lang), { iconKey: 'lamp' });
            }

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

          root.querySelector('#btn-edit-ics')?.addEventListener('click', () => {
            const patch = buildValidatedPatch();
            if (!patch) return;
            downloadScheduleIcs({ ...note, ...patch }, lang);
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
