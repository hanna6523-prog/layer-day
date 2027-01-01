import { ROOMS, getRoomText, getIcon, t, escapeHtml, openModal, closeModal, showToast } from './config.js';
import { parseLine } from './classifier.js';
import { store, mediaStore, compressImageToBlob } from './storage.js';

let expandedId = null;
const previewOpenMap = {};
const editedTexts = {};
const tempUrlMap = new Map();

async function getTempUrl(photoId) {
  if (!photoId) return '';
  if (tempUrlMap.has(photoId)) return tempUrlMap.get(photoId);
  const url = await mediaStore.getUrl(photoId);
  if (url) tempUrlMap.set(photoId, url);
  return url || '';
}

function detectScreenshot(file, width, height) {
  const name = String(file.name || '').toLowerCase();
  if (/screenshot|screen_shot|캡처|스크린샷|capture/.test(name)) return true;
  return height / Math.max(1, width) >= 1.88;
}

function getImageDimensions(blob) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve({ w: img.width, h: img.height }); };
    img.onerror = () => { URL.revokeObjectURL(url); resolve({ w: 800, h: 600 }); };
    img.src = url;
  });
}

async function handleUploadFiles(fileList) {
  const { lang } = store.getState();
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (!files.length) return;

  showToast(lang === 'en' ? `Curating ${files.length} photo(s)...` : `사진 ${files.length}장을 가볍게 정리하고 있어요...`, { iconKey: 'photo' });

  const entries = [];
  for (const file of files) {
    try {
      const blob = await compressImageToBlob(file, 960, 0.72);
      const { w, h } = await getImageDimensions(blob);
      const isShot = detectScreenshot(file, w, h);
      const photoId = await mediaStore.putBlob(blob);
      entries.push({ photoId, isShot, ts: Number(file.lastModified) || Date.now() });
    } catch { /* skip */ }
  }

  const photos = entries.filter((e) => !e.isShot).sort((a, b) => a.ts - b.ts);
  const shots = entries.filter((e) => e.isShot);

  // 촬영 시각 10분(600,000ms) 이내 사진만 연사로 묶고, 다른 날/시간 사진은 개별 카드로 분리
  const clusters = [];
  for (const p of photos) {
    const last = clusters[clusters.length - 1];
    if (last && Math.abs(p.ts - last[last.length - 1].ts) <= 10 * 60 * 1000) {
      last.push(p);
    } else {
      clusters.push([p]);
    }
  }

  const next = [];
  const now = Date.now();
  clusters.forEach((group, i) => {
    const ids = group.map((g) => g.photoId);
    next.push({
      id: `burst_${now}_${i}`,
      track: 'photo_burst',
      roomId: 'daily',
      title: lang === 'en'
        ? (ids.length > 1 ? `Burst group (best 1 of ${ids.length})` : '1 everyday moment')
        : (ids.length > 1 ? `비슷한 시각 사진 (베스트 1장 / ${ids.length}장)` : '새로 고른 일상 장면 1장'),
      extractedText: lang === 'en' ? 'A moment worth keeping today.' : '오늘 남겨두고 싶은 장면.',
      bestPhotoId: ids[0],
      alternativePhotoIds: ids,
    });
  });

  if (shots.length) {
    next.push({
      id: `shot_${now}_s`,
      track: 'screenshot_merge',
      roomId: 'study',
      title: lang === 'en' ? `${shots.length} screenshot(s) · keep clean text` : `캡처 ${shots.length}장 · 글만 깔끔히 담기`,
      extractedText: lang === 'en' ? 'Write the key takeaway from this capture.' : '캡처에서 기억하고 싶은 한 줄을 적어보세요.',
      bestPhotoId: shots[0].photoId,
      alternativePhotoIds: shots.map((s) => s.photoId),
    });
  }

  if (next.length) {
    store.addInboxCandidates(next);
    openPhotoCuratorModal();
  }
}

export function openPhotoCuratorModal() {
  const { inboxCandidates, learnedMap, lang } = store.getState();

  const cardsHtml = !inboxCandidates.length
    ? `<div class="empty-card">${renderMascotSafe('daily')}${escapeHtml(t('inboxEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
    : inboxCandidates.map((item) => {
        const isExpanded = expandedId === item.id;
        const isShot = item.track === 'screenshot_merge';
        const showShotPreview = Boolean(previewOpenMap[item.id]);
        const currentText = editedTexts[item.id] ?? item.extractedText;
        const altIds = item.alternativePhotoIds || (item.bestPhotoId ? [item.bestPhotoId] : []);
        const altCount = Math.max(0, altIds.length - 1);

        return `
          <div class="card note-card" data-cand-id="${escapeHtml(item.id)}">
            <div>
              <span class="type-pill" style="background:#FDF2E8; color:#8A5636;">
                ${getIcon(isShot ? 'note' : 'photo')} ${escapeHtml(isShot ? t('inboxTrackShot', lang) : t('inboxTrackPhoto', lang))}
              </span>
            </div>
            <strong style="font-size:var(--fs-body);">${escapeHtml(item.title)}</strong>

            ${!isShot && item.bestPhotoId ? `
              <div style="position:relative; border-radius:14px; overflow:hidden; background:var(--surface-soft);">
                <img data-media-id="${escapeHtml(item.bestPhotoId)}" alt="선별 사진" style="width:100%; height:210px; object-fit:cover; display:block;" />
                ${altCount > 0 ? `<button type="button" data-toggle-alt="${escapeHtml(item.id)}" style="position:absolute; right:10px; bottom:10px; background:rgba(61,49,42,0.84); color:#FFF; padding:7px 13px; border-radius:14px; font-size:13px; font-weight:700;">${lang === 'en' ? `+${altCount} more` : `외 ${altCount}장`} ${isExpanded ? '▴' : '▾'}</button>` : ''}
              </div>` : ''}

            ${isShot && item.bestPhotoId ? `
              <div>
                <button type="button" class="dest-change-btn" data-toggle-shot-preview="${escapeHtml(item.id)}">
                  ${escapeHtml(showShotPreview ? t('inboxPreviewHide', lang) : t('inboxPreviewShow', lang))}
                </button>
                ${showShotPreview ? `<img data-media-id="${escapeHtml(item.bestPhotoId)}" alt="캡처 미리보기" style="width:100%; max-height:220px; object-fit:contain; border-radius:12px; margin-top:8px; background:#F3ECE2;" />` : ''}
              </div>` : ''}

            ${isExpanded && altIds.length > 1 ? `
              <div class="alt-thumbs">
                ${altIds.map((pid, idx) => `<button type="button" data-swap-id="${escapeHtml(item.id)}" data-swap-pid="${escapeHtml(pid)}"><img data-media-id="${escapeHtml(pid)}" alt="후보 ${idx + 1}" class="alt-thumb ${item.bestPhotoId === pid ? 'active' : ''}" /></button>`).join('')}
              </div>` : ''}

            <textarea class="text-input" rows="2" data-edit-text="${escapeHtml(item.id)}" placeholder="${escapeHtml(t('inboxNotePlaceholder', lang))}">${escapeHtml(currentText)}</textarea>

            <div class="room-row">
              ${ROOMS.map((r) => {
                const rt = getRoomText(r.id, lang);
                const active = item.roomId === r.id;
                return `<button type="button" class="room-chip ${active ? 'active' : ''}" data-cand-room="${escapeHtml(item.id)}" data-room="${r.id}" style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">${escapeHtml(rt.short)}</button>`;
              }).join('')}
            </div>

            <div class="action-row" style="border-top:none; padding-top:4px;">
              <button type="button" class="close-btn" data-skip-id="${escapeHtml(item.id)}">${escapeHtml(t('inboxSkip', lang))}</button>
              <button type="button" class="save-btn" style="height:44px; padding:0 18px; font-size:var(--fs-sm);" data-confirm-id="${escapeHtml(item.id)}" data-text-only="${isShot ? '1' : '0'}">${escapeHtml(isShot ? t('inboxSaveText', lang) : t('inboxSaveRoom', lang))}</button>
            </div>
          </div>`;
      }).join('');

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${getIcon('inbox')} ${escapeHtml(t('inboxTitle', lang, { n: inboxCandidates.length }))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        <div style="display:flex; flex-direction:column; gap:9px;">
          <input type="file" id="inbox-file-input" accept="image/*" multiple hidden />
          <button type="button" class="secondary-btn" id="btn-pick-inbox-files">${getIcon('photo')} ${escapeHtml(t('inboxPick', lang))}</button>
          ${inboxCandidates.length ? `<button type="button" class="primary-btn" id="btn-confirm-all-inbox">${getIcon('spark')} ${escapeHtml(t('inboxConfirmAll', lang, { n: inboxCandidates.length }))}</button>` : ''}
          <p style="margin:0; font-size:var(--fs-xs); color:var(--muted); text-align:center;">${escapeHtml(t('inboxHint', lang))}</p>
        </div>
        ${cardsHtml}
      </div>
    </div>`,
    {
      onMount(root) {
        root.querySelectorAll('img[data-media-id]').forEach(async (img) => {
          const url = await getTempUrl(img.dataset.mediaId);
          if (url) img.src = url;
        });

        const fileInput = root.querySelector('#inbox-file-input');
        root.querySelector('#btn-pick-inbox-files')?.addEventListener('click', () => fileInput?.click());
        fileInput?.addEventListener('change', (e) => { handleUploadFiles(e.target.files); e.target.value = ''; });

        root.querySelector('#btn-confirm-all-inbox')?.addEventListener('click', () => {
          const list = [...store.getState().inboxCandidates];
          const payloads = list.map((item) => {
            const raw = (editedTexts[item.id] ?? item.extractedText).trim() || (lang === 'en' ? 'Photo note' : '사진 기록');
            const parsed = parseLine(raw, learnedMap);
            delete editedTexts[item.id];
            return {
              content: parsed.content, roomId: item.roomId,
              photoIds: item.track === 'photo_burst' && item.bestPhotoId ? [item.bestPhotoId] : [],
              entryType: parsed.entryType, scheduledText: parsed.scheduledText, isDone: parsed.isDone,
            };
          });
          store.addNotesBatch(payloads);
          list.forEach((it) => store.skipInboxItem(it.id));
          showToast(t('savedReceiptMany', lang, { n: payloads.length }), { iconKey: 'lamp' });
          closeModal();
        });

        root.querySelectorAll('[data-edit-text]').forEach((ta) => {
          ta.addEventListener('input', (e) => {
            const id = ta.dataset.editText;
            editedTexts[id] = e.target.value;
          });
        });

        root.querySelectorAll('[data-toggle-shot-preview]').forEach((b) => b.addEventListener('click', () => {
          const id = b.dataset.toggleShotPreview;
          previewOpenMap[id] = !previewOpenMap[id];
          openPhotoCuratorModal();
        }));
        root.querySelectorAll('[data-toggle-alt]').forEach((b) => b.addEventListener('click', () => {
          expandedId = expandedId === b.dataset.toggleAlt ? null : b.dataset.toggleAlt;
          openPhotoCuratorModal();
        }));
        root.querySelectorAll('[data-swap-id]').forEach((b) => b.addEventListener('click', () => {
          store.swapInboxPhoto(b.dataset.swapId, b.dataset.swapPid);
          expandedId = null;
          openPhotoCuratorModal();
        }));
        root.querySelectorAll('[data-cand-room]').forEach((b) => b.addEventListener('click', () => {
          store.updateInboxRoom(b.dataset.candRoom, b.dataset.room);
          openPhotoCuratorModal();
        }));
        root.querySelectorAll('[data-skip-id]').forEach((b) => b.addEventListener('click', () => {
          delete editedTexts[b.dataset.skipId];
          store.skipInboxItem(b.dataset.skipId);
          openPhotoCuratorModal();
        }));
        root.querySelectorAll('[data-confirm-id]').forEach((b) => b.addEventListener('click', () => {
          const id = b.dataset.confirmId;
          const item = store.getState().inboxCandidates.find((x) => x.id === id);
          if (!item) return;
          const raw = (editedTexts[id] ?? item.extractedText).trim() || (lang === 'en' ? 'Photo note' : '사진 기록');
          const parsed = parseLine(raw, learnedMap);
          store.addNote({
            content: parsed.content, roomId: item.roomId,
            photoIds: b.dataset.textOnly !== '1' && item.bestPhotoId ? [item.bestPhotoId] : [],
            entryType: parsed.entryType, scheduledText: parsed.scheduledText, isDone: parsed.isDone,
          });
          store.skipInboxItem(id);
          delete editedTexts[id];
          showToast(t('savedReceiptOne', lang, { room: getRoomText(item.roomId, lang).full }), { iconKey: 'lamp' });
          openPhotoCuratorModal();
        }));
      },
    }
  );
}

function renderMascotSafe(pose) {
  return `<div class="mascot-spot" style="background-position:${pose === 'daily' ? '50% 12%' : '8% 12%'};" aria-hidden="true"></div>`;
}
