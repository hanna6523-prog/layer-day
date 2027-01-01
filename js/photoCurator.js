import {
  ROOMS, escapeHtml, openModal, closeModal, showToast,
} from './config.js';
import { predictRoom } from './classifier.js';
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
      // 세로로 긴 화면 캡처 비율 자동 감지
      resolve(ratio >= 1.85 ? 'screenshot_merge' : 'photo_burst');
    };
    img.onerror = () => resolve('photo_burst');
    img.src = dataUrl;
  });
}

async function handleUploadFiles(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (files.length === 0) return;

  showToast(`사진 ${files.length}장을 압축·분류하는 중...`);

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
      // 손상된 파일은 건너뜀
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
        burstPhotos.length > 1
          ? `새로 고른 사진 (연사 ${burstPhotos.length}장 중 베스트 1장)`
          : '새로 고른 일상 사진 1장',
      extractedText: '오늘 남겨두고 싶은 장면.',
      bestPhotoUri: burstPhotos[0],
      alternativeUris: burstPhotos,
    });
  }

  if (shotItems.length > 0) {
    newCandidates.push({
      id: `shot_${now + 1}`,
      track: 'screenshot_merge',
      roomId: 'study',
      title: `스크린샷 ${shotItems.length}장 감지 (텍스트로 깔끔 정리)`,
      extractedText: '캡처에서 기억하고 싶은 핵심 문장을 여기에 적어보세요.',
      bestPhotoUri: shotItems[0].uri,
      screenshotCount: shotItems.length,
    });
  }

  if (newCandidates.length > 0) {
    store.addInboxCandidates(newCandidates);
    showToast(`정리함에 ${newCandidates.length}건이 추가되었어요.`);
    openPhotoCuratorModal();
  }
}

export function openPhotoCuratorModal() {
  const { inboxCandidates, learnedMap } = store.getState();

  const cardsHtml =
    inboxCandidates.length === 0
      ? `<div class="empty-card">
           오늘 정리할 사진·캡처를 모두 확인했어요.<br/>
           위 버튼으로 갤러리 사진을 불러와 베스트 컷을 골라보세요.
         </div>`
      : inboxCandidates
          .map((item) => {
            const isExpanded = expandedId === item.id;
            const currentText = editedTexts[item.id] ?? item.extractedText;
            const altCount = Math.max(0, (item.alternativeUris?.length || 1) - 1);

            return `
              <div class="card note-card" data-cand-id="${escapeHtml(item.id)}">
                <div>
                  <span class="room-pill" style="background:#FFF6EB; color:#6E4B2E;">
                    ${item.track === 'photo_burst' ? '📷 베스트 컷 선별' : '📄 스크린샷 텍스트 정리'}
                  </span>
                </div>

                <strong style="font-size:15px;">${escapeHtml(item.title)}</strong>

                ${
                  item.track === 'photo_burst' && item.bestPhotoUri
                    ? `<div style="position:relative; border-radius:14px; overflow:hidden;">
                         <img src="${item.bestPhotoUri}" alt="선별 사진" style="width:100%; height:200px; object-fit:cover; display:block;" />
                         ${
                           altCount > 0
                             ? `<button type="button" data-toggle-alt="${escapeHtml(item.id)}"
                                  style="position:absolute; right:10px; bottom:10px; background:rgba(44,36,30,0.8); color:#FFF; padding:6px 12px; border-radius:14px; font-size:12px; font-weight:700;">
                                  외 ${altCount}장 ${isExpanded ? '▴' : '▾'}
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
                  placeholder="함께 남길 한 줄 메모를 입력하세요">${escapeHtml(currentText)}</textarea>

                <div class="room-row">
                  ${ROOMS.map((r) => {
                    const active = item.roomId === r.id;
                    return `
                      <button type="button"
                        class="room-chip ${active ? 'active' : ''}"
                        data-cand-room="${escapeHtml(item.id)}"
                        data-room="${r.id}"
                        style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">
                        ${r.shortName}
                      </button>`;
                  }).join('')}
                </div>

                <div class="action-row" style="margin-top:4px;">
                  <button type="button" class="close-btn" data-skip-id="${escapeHtml(item.id)}">건너뛰기</button>
                  <button type="button" class="save-btn" style="height:40px; padding:0 16px; font-size:13px;"
                    data-confirm-id="${escapeHtml(item.id)}"
                    data-text-only="${item.track === 'screenshot_merge' ? '1' : '0'}">
                    ${item.track === 'screenshot_merge' ? '✓ 텍스트만 깔끔히 저장' : '✓ 이 방에 저장'}
                  </button>
                </div>
              </div>`;
          })
          .join('');

  const html = `
    <div class="sheet">
      <div class="sheet-head">
        <h3>📬 사진 정리함 (${inboxCandidates.length})</h3>
        <button type="button" class="close-btn" data-close-modal>닫기</button>
      </div>

      <div class="sheet-body">
        <div style="display:flex; flex-direction:column; gap:8px;">
          <input type="file" id="inbox-file-input" accept="image/*" multiple hidden />
          <button type="button" class="secondary-btn" id="btn-pick-inbox-files">
            📷 갤러리에서 사진·캡처 불러오기
          </button>
          ${
            inboxCandidates.length > 0
              ? `<button type="button" class="primary-btn" id="btn-confirm-all-inbox">
                   ✨ 추천대로 한 번에 저장 (${inboxCandidates.length}건)
                 </button>`
              : ''
          }
          <p style="margin:0; font-size:12px; color:var(--muted); text-align:center;">
            원본 갤러리는 건드리지 않으며, 선택한 베스트 컷만 가볍게 압축해 저장해요.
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
        const files = e.target.files;
        handleUploadFiles(files);
        e.target.value = '';
      });

      root.querySelector('#btn-confirm-all-inbox')?.addEventListener('click', () => {
        const currentList = [...store.getState().inboxCandidates];
        currentList.forEach((item) => {
          const finalText = (editedTexts[item.id] ?? item.extractedText).trim() || '사진 기록';
          const photos =
            item.track === 'photo_burst' && item.bestPhotoUri ? [item.bestPhotoUri] : [];
          store.addNote({ content: finalText, roomId: item.roomId, photos });
          store.skipInboxItem(item.id);
          delete editedTexts[item.id];
        });
        showToast('모든 후보가 각 방에 깔끔하게 저장되었어요.');
        closeModal();
      });

      root.querySelectorAll('[data-edit-text]').forEach((ta) => {
        ta.addEventListener('input', (e) => {
          const id = ta.dataset.editText;
          editedTexts[id] = e.target.value;
          const suggested = predictRoom(e.target.value, learnedMap);
          if (suggested && e.target.value.trim().length >= 4) {
            // 텍스트 입력 중에는 포커스를 깨지 않도록 추천값만 내부 반영
            const card = root.querySelector(`[data-cand-id="${id}"]`);
            card?.querySelectorAll('[data-cand-room]').forEach((btn) => {
              const r = ROOMS.find((x) => x.id === btn.dataset.room);
              const isAct = btn.dataset.room === suggested;
              btn.classList.toggle('active', isAct);
              btn.style.cssText = isAct && r
                ? `background:${r.bg}; border-color:${r.color}; color:${r.color};`
                : '';
            });
            const found = store.getState().inboxCandidates.find((x) => x.id === id);
            if (found) found.roomId = suggested;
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
          const finalText = (editedTexts[id] ?? item.extractedText).trim() || '사진 기록';
          const photos = !textOnly && item.bestPhotoUri ? [item.bestPhotoUri] : [];
          store.addNote({ content: finalText, roomId: item.roomId, photos });
          store.skipInboxItem(id);
          delete editedTexts[id];
          showToast('선택한 방에 저장되었어요.');
          openPhotoCuratorModal();
        });
      });
    },
  });
}
