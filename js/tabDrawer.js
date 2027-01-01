import {
  ROOMS, ROOM_MAP, ASSETS,
  escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js';
import { store } from './storage.js';

let activeRoomId = null;
let onlyPinned = false;
let onlyPhotos = false;

const FLOOR_ZONES = [
  { id: 'rooftop',  label: 'RF 전망대', top: '10%', height: '12%' },
  { id: 'thought',  label: '5F 생각방', top: '23%', height: '13%' },
  { id: 'workshop', label: '4F 작업실', top: '37%', height: '14%' },
  { id: 'study',    label: '3F 배움방', top: '52%', height: '14%' },
  { id: 'talk',     label: '2F 대화방', top: '67%', height: '13%' },
  { id: 'daily',    label: '1F 일상방', top: '81%', height: '14%' },
];

export function resetHouseView() {
  activeRoomId = null;
  onlyPinned = false;
  onlyPhotos = false;
}

function openRoomWriteModal(room) {
  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>${room.floor}F ${room.name}에 바로 쓰기</h3>
        <button type="button" class="close-btn" data-close-modal>닫기</button>
      </div>
      <textarea id="room-quick-input" class="text-input" rows="6"
        placeholder="${escapeHtml(room.subtitle)}..." style="line-height:1.65;"></textarea>
      <button type="button" class="primary-btn" id="btn-room-quick-save">저장하기</button>
    </div>
    `,
    {
      onMount(root) {
        const input = root.querySelector('#room-quick-input');
        input?.focus();
        root.querySelector('#btn-room-quick-save')?.addEventListener('click', () => {
          const val = input?.value.trim();
          if (!val) {
            showToast('내용을 입력해 주세요.');
            return;
          }
          store.addNote({ content: val, roomId: room.id });
          showToast(`${room.name}에 저장되었어요.`);
          closeModal();
        });
      },
    }
  );
}

function renderHouseOverview(container, navigate) {
  const { notes } = store.getState();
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
      <h1>우리 집</h1>
      <p>층을 눌러 방 안의 기록을 열어보세요</p>
    </div>

    <div class="house-wrap">
      <div class="house-frame" id="house-frame">
        <img src="${ASSETS.houseSection}" alt="우리 집 5층 단면도" class="house-img" id="house-section-img" />
        ${FLOOR_ZONES.map((z) => {
          const stat = z.id === 'rooftop' ? null : stats[z.id];
          return `
            <button type="button" class="floor-zone" data-floor="${z.id}"
              style="top:${z.top}; height:${z.height};">
              <span class="floor-badge ${stat?.litToday ? 'lit' : ''}">
                ${stat?.litToday ? '<span>💡</span>' : ''}
                <span>${z.label}</span>
                ${stat ? `<span class="floor-count">${stat.total}</span>` : ''}
              </span>
            </button>`;
        }).join('')}
      </div>
    </div>
  `;

  // 일러스트 미업로드 시 깨진 이미지 숨기고 깔끔한 층별 단면도 대체 모드 켜기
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
        renderHouseTab(container, { navigate });
      }
    });
  });
}

function renderRoomDetail(container, navigate) {
  const room = ROOM_MAP[activeRoomId] || ROOMS[0];
  const { notes } = store.getState();

  const roomNotes = notes
    .filter((n) => n.roomId === room.id)
    .filter((n) => (onlyPinned ? n.isPinned : true))
    .filter((n) => (onlyPhotos ? (n.photos?.length || 0) > 0 : true))
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.createdAt - a.createdAt);

  container.innerHTML = `
    <header class="topbar" style="border-bottom:1px solid var(--border-soft);">
      <button type="button" id="btn-back-house" style="font-size:15px; font-weight:700; color:var(--ink-2); padding:6px 8px 6px 0;">
        ‹ 우리 집
      </button>
      <strong style="font-size:17px;">${room.floor}F ${room.name}</strong>
      <button type="button" id="btn-room-add"
        style="background:var(--accent); color:#FFF; padding:7px 13px; border-radius:12px; font-size:13px; font-weight:700;">
        + 메모
      </button>
    </header>

    <div class="page-pad" style="padding-top:14px;">
      <div class="banner-wrap" style="background:${room.bg};">
        <img src="${ASSETS.rooms[room.id]}" alt="${room.name} 일러스트" class="banner-img" id="room-banner-img" />
        <div class="banner-overlay">
          <h2>${room.floor}F ${room.name}</h2>
          <p>${escapeHtml(room.subtitle)}</p>
        </div>
      </div>

      <div class="filter-bar">
        <span class="filter-count">기록 ${roomNotes.length}건</span>
        <div class="filter-chips">
          <button type="button" class="chip-btn ${onlyPinned ? 'active' : ''}" id="btn-filter-pin">📌 고정</button>
          <button type="button" class="chip-btn ${onlyPhotos ? 'active' : ''}" id="btn-filter-photo">🖼️ 사진</button>
        </div>
      </div>

      ${
        roomNotes.length === 0
          ? `<div class="empty-card">
               아직 ${room.name}에 해당하는 기록이 없어요.<br/>
               오른쪽 위 <strong>[+ 메모]</strong>로 첫 기록을 남겨보세요.
             </div>`
          : roomNotes
              .map(
                (item) => `
                  <article class="card note-card">
                    ${item.photos?.[0] ? `<img src="${item.photos[0]}" class="note-photo" alt="기록 사진" />` : ''}
                    <div class="note-body">${escapeHtml(item.content)}</div>
                    <div class="note-footer">
                      <span class="note-date">
                        ${formatDate(item.createdAt)}${item.habitLabel ? ` · ${escapeHtml(item.habitLabel)}` : ''}
                      </span>
                      <div class="note-actions">
                        <button type="button" class="mini-btn ${item.isPinned ? 'on' : ''}" data-pin="${item.id}" aria-label="고정">📌</button>
                        <button type="button" class="mini-btn ${item.isHighlight ? 'on' : ''}" data-star="${item.id}" aria-label="대표 문장">⭐</button>
                        <button type="button" class="mini-btn" data-del="${item.id}" aria-label="삭제">🗑️</button>
                      </div>
                    </div>
                  </article>`
              )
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

  container.querySelector('#btn-room-add')?.addEventListener('click', () => {
    openRoomWriteModal(room);
  });

  container.querySelector('#btn-filter-pin')?.addEventListener('click', () => {
    onlyPinned = !onlyPinned;
    renderHouseTab(container, { navigate });
  });

  container.querySelector('#btn-filter-photo')?.addEventListener('click', () => {
    onlyPhotos = !onlyPhotos;
    renderHouseTab(container, { navigate });
  });

  container.querySelectorAll('[data-pin]').forEach((b) =>
    b.addEventListener('click', () => store.togglePin(b.dataset.pin))
  );
  container.querySelectorAll('[data-star]').forEach((b) =>
    b.addEventListener('click', () => store.toggleHighlight(b.dataset.star))
  );
  container.querySelectorAll('[data-del]').forEach((b) =>
    b.addEventListener('click', () => {
      if (window.confirm('이 메모를 삭제할까요?')) store.deleteNote(b.dataset.del);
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
