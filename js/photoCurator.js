import {
  ROOMS, getRoomText, t,
  escapeHtml, openModal, closeModal, showToast,
} from './config.js';
import { parseLine } from './classifier.js';
import { store, compressImage } from './storage.js';

let expandedId = null;
const editedTexts = {};

function detectTrack(file, dataUrl) {
  return new Promise((resolve) => {
    const name = String(file.name || '').toLowerCase();
    if (/screenshot|screen_shot|캡처|스크린샷|capture/.test(name)) {
      resolve('screenshot_merge');
      return;
    }
    const img = new Image();
    img.onload = () => {
      const ratio = img.height / Math.max(1, img.width);
      resolve(ratio >= 1.85 ? 'screenshot_merge' : 'photo_burst');
    };
    img.onerror = () => resolve('photo_burst');
    img.src = dataUrl;
  });
}

async function handleUploadFiles(fileList) {
  const { lang } = store.getState();
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (files.length === 0) return;

  showToast(
    lang === 'en'
      ? `Compressing & sorting ${files.length} photo(s)...`
      : `사진 ${files.length}장을 압축·분류하는 중...`
  );

  const burstPhotos = [];
  const shotItems = [];

  for (const file of files) {
    try {
      const uri = await compressImage(file, 900, 0.7);
      const track = await detectTrack(file, uri);
      if (track === 'screenshot_merge') {
        shotItems.push({ file, uri });
      } else {
        burstPhotos.push(uri);
      }
    } catch {
      // 손상된 파일 건너뜀
    }
  }

  const newCandidates = [];
  const now = Date.now();

  if (burstPhotos.length > 0) {
    newCandidates.push({
      id: `burst_${now}`,
      track: 'photo_burst',
      roomId: 'daily',
      title:
        lang === 'en'
          ? (burstPhotos.length > 1
              ? `New photos (best 1 of ${burstPhotos.length})`
              : '1 new everyday photo')
          : (burstPhotos.length > 1
              ? `새로 고른 사진 (연사 ${burstPhotos.length}장 중 베스트 1장)`
              : '새로 고른 일상 사진 1장'),
      extractedText: lang === 'en' ? 'A moment worth keeping today.' : '오늘 남겨두고 싶은 장면.',
      bestPhotoUri: burstPhotos[0],
      alternativeUris: burstPhotos,
    });
  }

  if (shotItems.length > 0) {
    newCandidates.push({
      id: `shot_${now + 1}`,
      track: 'screenshot_merge',
      roomId: 'study',
      title:
        lang === 'en'
          ? `${shotItems.length} screenshot(s) detected (save as clean text)`
          : `스크린샷 ${shotItems.length}장 감지 (텍스트로 깔끔 정리)`,
      extractedText:
        lang === 'en'
          ? 'Write down the key takeaway from this screenshot.'
          : '캡처에서 기억하고 싶은 핵심 문장을 여기에 적어보세요.',
      bestPhotoUri: shotItems[0].uri,
      screenshotCount: shotItems.length,
    });
  }

  if (newCandidates.length > 0) {
    store.addInboxCandidates(newCandidates);
    showToast(
      lang === 'en'
        ? `Added ${newCandidates.length} item(s) to Photo Inbox.`
        : `정리함에 ${newCandidates.length}건이 추가되었어요.`
    );
    openPhotoCuratorModal();
  }
}

export function openPhotoCuratorModal() {
  const { inboxCandidates, learnedMap, lang } = store.getState();

  const cardsHtml =
    inboxCandidates.length === 0
      ? `<div class="empty-card">${escapeHtml(t('inboxEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
      : inboxCandidates
          .map((item) => {
            const isExpanded = expandedId === item.id;
            const currentText = editedTexts[item.id] ?? item.extractedText;
            const altCount = Math.max(0, (item.alternativeUris?.length || 1) - 1);

            return `
              <div class="card note-card" data-cand-id="${escapeHtml(item.id)}">
                <div>
                  <span class="room-pill" style="background:#FFF5E8; color:#6E4B2E;">
                    ${escapeHtml(item.track === 'photo_burst' ? t('inboxTrackPhoto', lang) : t('inboxTrackShot', lang))}
                  </span>
                </div>

                <strong style="font-size:16px;">${escapeHtml(item.title)}</strong>

                ${
                  item.track === 'photo_burst' && item.bestPhotoUri
                    ? `<div style="position:relative; border-radius:14px; overflow:hidden;">
                         <img src="${item.bestPhotoUri}" alt="선별 사진" style="width:100%; height:210px; object-fit:cover; display:block;" />
                         ${
                           altCount > 0
                             ? `<button type="button" data-toggle-alt="${escapeHtml(item.id)}"
                                  style="position:absolute; right:10px; bottom:10px; background:rgba(44,36,30,0.82); color:#FFF; padding:7px 13px; border-radius:14px; font-size:13px; font-weight:700;">
                                  ${lang === 'en' ? `+${altCount} more` : `외 ${altCount}장`} ${isExpanded ? '▴' : '▾'}
                                </button>`
                             : ''
                         }
                       </div>`
                    : ''
                }

                ${
                  isExpanded && item.alternativeUris?.length > 1
                    ? `<div class="alt-thumbs">
                         ${item.alternativeUris
                           .map(
                             (uri, idx) => `
                               <button type="button" data-swap-id="${escapeHtml(item.id)}" data-swap-idx="${idx}">
                                 <img src="${uri}" alt="후보 ${idx + 1}" class="alt-thumb ${item.bestPhotoUri === uri ? 'active' : ''}" />
                               </button>`
                           )
                           .join('')}
                       </div>`
                    : ''
                }

                <textarea class="text-input" rows="2" data-edit-text="${escapeHtml(item.id)}"
                  placeholder="${escapeHtml(t('inboxNotePlaceholder', lang))}">${escapeHtml(currentText)}</textarea>

                <div class="room-row">
                  ${ROOMS.map((r) => {
                    const rt = getRoomText(r.id, lang);
                    const active = item.roomId === r.id;
                    return `
                      <button type="button"
                        class="room-chip ${active ? 'active' : ''}"
                        data-cand-room="${escapeHtml(item.id)}"
                        data-room="${r.id}"
                        style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">
                        ${escapeHtml(rt.short)}
                      </button>`;
                  }).join('')}
                </div>

                <div class="action-row" style="margin-top:4px;">
                  <button type="button" class="close-btn" data-skip-id="${escapeHtml(item.id)}">
                    ${escapeHtml(t('inboxSkip', lang))}
                  </button>
                  <button type="button" class="save-btn" style="height:44px; padding:0 18px; font-size:14.5px;"
                    data-confirm-id="${escapeHtml(item.id)}"
                    data-text-only="${item.track === 'screenshot_merge' ? '1' : '0'}">
                    ${escapeHtml(item.track === 'screenshot_merge' ? t('inboxSaveText', lang) : t('inboxSaveRoom', lang))}
                  </button>
                </div>
              </div>`;
          })
          .join('');

  const html = `
    <div class="sheet">
      <div class="sheet-head">
        <h3>${escapeHtml(t('inboxTitle', lang, { n: inboxCandidates.length }))}</h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>

      <div class="sheet-body">
        <div style="display:flex; flex-direction:column; gap:9px;">
          <input type="file" id="inbox-file-input" accept="image/*" multiple hidden />
          <button type="button" class="secondary-btn" id="btn-pick-inbox-files">
            ${escapeHtml(t('inboxPick', lang))}
          </button>
          ${
            inboxCandidates.length > 0
              ? `<button type="button" class="primary-btn" id="btn-confirm-all-inbox">
                   ${escapeHtml(t('inboxConfirmAll', lang, { n: inboxCandidates.length }))}
                 </button>`
              : ''
          }
          <p style="margin:0; font-size:13px; color:var(--muted); text-align:center;">
            ${escapeHtml(t('inboxHint', lang))}
          </p>
        </div>

        ${cardsHtml}
      </div>
    </div>
  `;

  openModal(html, {
    onMount(root) {
      const fileInput = root.querySelector('#inbox-file-input');
      root.querySelector('#btn-pick-inbox-files')?.addEventListener('click', () => {
        fileInput?.click();
      });
      fileInput?.addEventListener('change', (e) => {
        handleUploadFiles(e.target.files);
        e.target.value = '';
      });

      root.querySelector('#btn-confirm-all-inbox')?.addEventListener('click', () => {
        const currentList = [...store.getState().inboxCandidates];
        const payloads = currentList.map((item) => {
          const raw = (editedTexts[item.id] ?? item.extractedText).trim() || (lang === 'en' ? 'Photo note' : '사진 기록');
          const parsed = parseLine(raw, learnedMap);
          const photos = item.track === 'photo_burst' && item.bestPhotoUri ? [item.bestPhotoUri] : [];
          delete editedTexts[item.id];
          return {
            content: parsed.content,
            roomId: item.roomId,
            photos,
            entryType: parsed.entryType,
            scheduledText: parsed.scheduledText,
            isDone: parsed.isDone,
          };
        });
        store.addNotesBatch(payloads);
        currentList.forEach((item) => store.skipInboxItem(item.id));
        showToast(t('savedBatch', lang, { n: payloads.length }));
        closeModal();
      });

      root.querySelectorAll('[data-edit-text]').forEach((ta) => {
        ta.addEventListener('input', (e) => {
          const id = ta.dataset.editText;
          editedTexts[id] = e.target.value;
          if (e.target.value.trim().length >= 4) {
            const parsed = parseLine(e.target.value, learnedMap);
            // 안전하게 스토리지까지 동기화하되, 타이핑 포커스를 깨지 않도록 silent 모드 사용
            store.updateInboxRoom(id, parsed.roomId, { silent: true });
            const card = root.querySelector(`[data-cand-id="${id}"]`);
            card?.querySelectorAll('[data-cand-room]').forEach((btn) => {
              const r = ROOMS.find((x) => x.id === btn.dataset.room);
              const isAct = btn.dataset.room === parsed.roomId;
              btn.classList.toggle('active', isAct);
              btn.style.cssText = isAct && r
                ? `background:${r.bg}; border-color:${r.color}; color:${r.color};`
                : '';
            });
          }
        });
      });

      root.querySelectorAll('[data-toggle-alt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.toggleAlt;
          expandedId = expandedId === id ? null : id;
          openPhotoCuratorModal();
        });
      });

      root.querySelectorAll('[data-swap-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.swapId;
          const idx = Number(btn.dataset.swapIdx);
          const item = store.getState().inboxCandidates.find((x) => x.id === id);
          if (item?.alternativeUris?.[idx]) {
            store.swapInboxPhoto(id, item.alternativeUris[idx]);
            expandedId = null;
            openPhotoCuratorModal();
          }
        });
      });

      root.querySelectorAll('[data-cand-room]').forEach((btn) => {
        btn.addEventListener('click', () => {
          store.updateInboxRoom(btn.dataset.candRoom, btn.dataset.room);
          openPhotoCuratorModal();
        });
      });

      root.querySelectorAll('[data-skip-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.skipId;
          delete editedTexts[id];
          store.skipInboxItem(id);
          openPhotoCuratorModal();
        });
      });

      root.querySelectorAll('[data-confirm-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.confirmId;
          const textOnly = btn.dataset.textOnly === '1';
          const item = store.getState().inboxCandidates.find((x) => x.id === id);
          if (!item) return;
          const raw = (editedTexts[id] ?? item.extractedText).trim() || (lang === 'en' ? 'Photo note' : '사진 기록');
          const parsed = parseLine(raw, learnedMap);
          const photos = !textOnly && item.bestPhotoUri ? [item.bestPhotoUri] : [];
          store.addNote({
            content: parsed.content,
            roomId: item.roomId,
            photos,
            entryType: parsed.entryType,
            scheduledText: parsed.scheduledText,
            isDone: parsed.isDone,
          });
          store.skipInboxItem(id);
          delete editedTexts[id];
          showToast(t('savedRoom', lang, { room: getRoomText(item.roomId, lang).full }));
          openPhotoCuratorModal();
        });
      });
    },
  });
}
