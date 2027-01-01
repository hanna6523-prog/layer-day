import {
  ROOMS, ROOM_MAP, DEFAULT_HABITS,
  escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js';
import { predictRoom } from './classifier.js';
import { matchHangul } from './hangul.js';
import { store, compressImage } from './storage.js';
import { openPhotoCuratorModal } from './photoCurator.js';

// 탭 이동이나 모달 열기에도 작성 중인 내용이 사라지지 않도록 유지
const draft = {
  text: '',
  roomId: 'daily',
  manualPicked: false,
  photos: [],
  habitBarOpen: false,
  selectedHabit: '',
};

function getTodayNotes(notes) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return notes.filter((n) => n.createdAt >= start.getTime());
}

function openTodaySheet() {
  const todayNotes = getTodayNotes(store.getState().notes);

  const listHtml =
    todayNotes.length === 0
      ? `<div class="empty-card">아직 오늘 남긴 기록이 없어요.<br/>로비에 첫 한 줄을 내려놓아 보세요.</div>`
      : todayNotes
          .map((item) => {
            const room = ROOM_MAP[item.roomId] || ROOMS[0];
            return `
              <div class="card note-card">
                <div class="note-top">
                  <span class="room-pill" style="background:${room.bg}; color:${room.color};">
                    ${room.floor}F ${room.name}
                  </span>
                  <span class="note-date">${formatDate(item.createdAt)}</span>
                </div>
                ${item.photos?.[0] ? `<img src="${item.photos[0]}" class="note-photo" alt="첨부 사진" />` : ''}
                <div class="note-body">${escapeHtml(item.content)}</div>
                <div class="note-footer">
                  <span style="font-size:12px; color:var(--muted);">${escapeHtml(item.habitLabel || '')}</span>
                  <div class="note-actions">
                    <button type="button" class="mini-btn ${item.isPinned ? 'on' : ''}" data-pin="${item.id}">📌</button>
                    <button type="button" class="mini-btn ${item.isHighlight ? 'on' : ''}" data-star="${item.id}">⭐</button>
                    <button type="button" class="mini-btn" data-del="${item.id}">🗑️</button>
                  </div>
                </div>
              </div>`;
          })
          .join('');

  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>오늘의 기록 (${todayNotes.length})</h3>
        <button type="button" class="close-btn" data-close-modal>닫기</button>
      </div>
      <div class="sheet-body">${listHtml}</div>
    </div>
    `,
    {
      onMount(root) {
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
        root.querySelectorAll('[data-del]').forEach((b) =>
          b.addEventListener('click', () => {
            if (window.confirm('이 메모를 삭제할까요?')) {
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
  const { goals, notes } = store.getState();

  const goalsHtml =
    goals.length === 0
      ? `<div class="empty-card">등록된 올해 목표가 없어요. 아래에서 새 목표를 추가해 보세요.</div>`
      : goals
          .map((g) => {
            const room = ROOM_MAP[g.roomId] || ROOMS[0];
            const current = notes.filter((n) => n.roomId === g.roomId).length;
            const pct = Math.min(100, Math.round((current / Math.max(1, g.targetPerMonth)) * 100));
            return `
              <div class="card">
                <div class="note-top" style="margin-bottom:6px;">
                  <span class="room-pill" style="background:${room.bg}; color:${room.color};">
                    ${room.floor}F ${room.name} 연동
                  </span>
                  <button type="button" class="close-btn" style="font-size:12px;" data-del-goal="${escapeHtml(g.id)}">삭제</button>
                </div>
                <strong style="font-size:15px;">${escapeHtml(g.title)}</strong>
                <div style="font-size:13px; color:var(--muted); margin-top:4px;">
                  누적 ${current}회 / 월 목표 ${g.targetPerMonth}회 (${pct}%)
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${pct}%; background:${room.color};"></div>
                </div>
              </div>`;
          })
          .join('');

  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>🧭 올해 목표</h3>
        <button type="button" class="close-btn" data-close-modal>닫기</button>
      </div>
      <div class="sheet-body">
        ${goalsHtml}
        <div class="card" style="display:flex; flex-direction:column; gap:8px; background:#FAF7F2;">
          <strong style="font-size:14px;">+ 새 목표 추가</strong>
          <input type="text" id="new-goal-title" class="text-input" placeholder="예: 매주 피아노 연습 기록 남기기" />
          <div style="display:grid; grid-template-columns:1fr 90px; gap:8px;">
            <select id="new-goal-room" class="text-input">
              ${ROOMS.map((r) => `<option value="${r.id}">${r.floor}F ${r.name}</option>`).join('')}
            </select>
            <input type="number" id="new-goal-target" class="text-input" value="10" min="1" max="100" />
          </div>
          <button type="button" class="primary-btn" id="btn-add-goal" style="height:44px;">목표 추가</button>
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
            showToast('목표 내용을 입력해 주세요.');
            return;
          }
          store.addGoal(title, roomId, target);
          showToast('새 목표가 추가되었어요.');
          openGoalSheet();
        });
      },
    }
  );
}

function openSearchSheet() {
  const { notes } = store.getState();

  function renderResults(query) {
    const filtered = query.trim()
      ? notes.filter((n) => matchHangul(n.content, query) || matchHangul(ROOM_MAP[n.roomId]?.name || '', query))
      : notes.slice(0, 12);

    if (filtered.length === 0) {
      return `<div class="empty-card">검색 결과가 없어요.<br/>초성(예: ㄱㅅ, ㄷㅅ)으로도 찾을 수 있어요.</div>`;
    }
    return filtered
      .map((item) => {
        const room = ROOM_MAP[item.roomId] || ROOMS[0];
        return `
          <div class="card note-card">
            <div class="note-top">
              <span class="room-pill" style="background:${room.bg}; color:${room.color};">
                ${room.floor}F ${room.name}
              </span>
              <span class="note-date">${formatDate(item.createdAt)}</span>
            </div>
            <div class="note-body">${escapeHtml(item.content)}</div>
          </div>`;
      })
      .join('');
  }

  openModal(
    `
    <div class="sheet" style="height:80dvh;">
      <div class="sheet-head">
        <h3>🔍 기록 검색</h3>
        <button type="button" class="close-btn" data-close-modal>닫기</button>
      </div>
      <input type="search" id="search-modal-input" class="text-input" placeholder="단어 또는 초성(예: ㄱㅅ) 입력..." />
      <div class="sheet-body" id="search-results-box">${renderResults('')}</div>
    </div>
    `,
    {
      onMount(root) {
        const input = root.querySelector('#search-modal-input');
        const box = root.querySelector('#search-results-box');
        input?.focus();
        input?.addEventListener('input', (e) => {
          if (box) box.innerHTML = renderResults(e.target.value);
        });
      },
    }
  );
}

export function renderMemoTab(container, { openSettings }) {
  const state = store.getState();
  const todayNotes = getTodayNotes(state.notes);
  const todayLabel = new Date().toLocaleDateString('ko-KR', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
  });

  container.innerHTML = `
    <header class="topbar">
      <span class="brand-title">Layer-Day</span>
      <div class="topbar-actions">
        <button type="button" class="pill-btn" id="btn-open-goal">🧭 목표</button>
        <button type="button" class="icon-btn" id="btn-open-search" aria-label="검색">🔍</button>
        <button type="button" class="icon-btn" id="btn-open-settings" aria-label="설정">⚙️</button>
      </div>
    </header>

    <div class="page-pad screen-full">
      ${
        state.inboxCandidates.length > 0
          ? `<button type="button" class="inbox-bar" id="btn-open-inbox">
               <span>📬 사진 정리함 · 새 후보 ${state.inboxCandidates.length}건 확인하기</span>
               <span style="font-size:18px;">›</span>
             </button>`
          : ''
      }

      <section class="canvas-card">
        <div class="date-label">${escapeHtml(todayLabel)}</div>

        <textarea id="lobby-textarea" class="memo-textarea"
          placeholder="지금 떠오른 생각이나 기록을&#10;가볍게 내려놓으세요.">${escapeHtml(draft.text)}</textarea>

        ${
          draft.selectedHabit
            ? `<div class="active-habit-bar">
                 <span>선택된 습관: ${escapeHtml(draft.selectedHabit)}</span>
                 <button type="button" id="btn-clear-habit" style="padding:2px 6px;">✕</button>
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
                 ${DEFAULT_HABITS.map(
                   (h) => `
                     <button type="button" class="habit-chip ${draft.selectedHabit === h ? 'active' : ''}" data-habit="${escapeHtml(h)}">
                       ${escapeHtml(h)}
                     </button>`
                 ).join('')}
               </div>`
            : ''
        }

        <div class="room-row" id="lobby-room-row">
          ${ROOMS.map((r) => {
            const active = draft.roomId === r.id;
            return `
              <button type="button"
                class="room-chip ${active ? 'active' : ''}"
                data-room="${r.id}"
                style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">
                ${r.shortName}
              </button>`;
          }).join('')}
        </div>

        <div class="action-row">
          <div class="left-tools">
            <input type="file" id="lobby-photo-input" accept="image/*" multiple hidden />
            <button type="button" class="tool-btn" id="btn-lobby-photo">📷 사진</button>
            <button type="button" class="tool-btn ${draft.habitBarOpen ? 'active' : ''}" id="btn-lobby-habit">⚡ 습관</button>
          </div>
          <button type="button" class="save-btn" id="btn-lobby-save">저장</button>
        </div>
      </section>

      <button type="button" class="today-bar" id="btn-open-today">
        오늘 남긴 기록 ${todayNotes.length}건 보기 ›
      </button>
    </div>
  `;

  // 상단 버튼 이벤트
  container.querySelector('#btn-open-goal')?.addEventListener('click', openGoalSheet);
  container.querySelector('#btn-open-search')?.addEventListener('click', openSearchSheet);
  container.querySelector('#btn-open-settings')?.addEventListener('click', openSettings);
  container.querySelector('#btn-open-inbox')?.addEventListener('click', openPhotoCuratorModal);
  container.querySelector('#btn-open-today')?.addEventListener('click', openTodaySheet);

  // 방 버튼 스타일만 가볍게 갱신 (타이핑 중 키보드 포커스 유지)
  function syncRoomChips() {
    container.querySelectorAll('#lobby-room-row .room-chip').forEach((btn) => {
      const r = ROOM_MAP[btn.dataset.room];
      const active = btn.dataset.room === draft.roomId;
      btn.classList.toggle('active', active);
      btn.style.cssText = active && r
        ? `background:${r.bg}; border-color:${r.color}; color:${r.color};`
        : '';
    });
  }

  const textarea = container.querySelector('#lobby-textarea');
  textarea?.addEventListener('input', (e) => {
    draft.text = e.target.value;
    if (!draft.manualPicked) {
      const predicted = predictRoom(draft.text, store.getState().learnedMap);
      if (predicted !== draft.roomId) {
        draft.roomId = predicted;
        syncRoomChips();
      }
    }
  });

  container.querySelectorAll('#lobby-room-row .room-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.roomId = btn.dataset.room;
      draft.manualPicked = true;
      syncRoomChips();
    });
  });

  // 습관 토글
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

  // 사진 첨부 및 삭제
  const photoInput = container.querySelector('#lobby-photo-input');
  container.querySelector('#btn-lobby-photo')?.addEventListener('click', () => {
    photoInput?.click();
  });

  photoInput?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (files.length === 0) return;

    showToast('사진을 가볍게 압축하는 중...');
    for (const file of files.slice(0, 4)) {
      try {
        const uri = await compressImage(file, 800, 0.65);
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

  // 저장
  container.querySelector('#btn-lobby-save')?.addEventListener('click', () => {
    const trimmed = draft.text.trim();
    if (!trimmed && draft.photos.length === 0 && !draft.selectedHabit) {
      showToast('기록할 내용을 한 줄만 적어보세요.');
      textarea?.focus();
      return;
    }

    const body = trimmed || (draft.selectedHabit ? `${draft.selectedHabit} 완료` : '사진 기록');
    const savedRoom = ROOM_MAP[draft.roomId] || ROOMS[0];

    store.addNote({
      content: body,
      roomId: savedRoom.id,
      photos: [...draft.photos],
      manualChanged: draft.manualPicked,
      habitLabel: draft.selectedHabit,
    });

    draft.text = '';
    draft.photos = [];
    draft.selectedHabit = '';
    draft.habitBarOpen = false;
    draft.manualPicked = false;
    draft.roomId = 'daily';

    showToast(`${savedRoom.floor}F ${savedRoom.name}에 기록을 내려놓았어요.`);
  });
}
