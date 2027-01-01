import {
  ROOMS, ROOM_MAP, ASSETS,
  escapeHtml, formatDate, openModal, showToast,
} from './config.js';
import { store } from './storage.js';

let subTab = 'timeline'; // timeline | album | essay | review
let essayScope = 'all';  // all | RoomId
let essayMode = 'raw';   // raw | ai

function getTopRoom(notes) {
  const counts = {};
  notes.forEach((n) => {
    counts[n.roomId] = (counts[n.roomId] || 0) + 1;
  });
  const sorted = [...ROOMS].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0));
  return { room: sorted[0], count: counts[sorted[0].id] || 0, counts };
}

function openSampleBookModal(monthTitle, scopedNotes, photoNotes, topRoomInfo) {
  const { notes, monthlyFreeAiLeft, purchasedAiCredits } = store.getState();
  const isVip = store.hasProAccess();
  let page = 0;

  const sampleEssayText =
    scopedNotes.length > 0
      ? scopedNotes
          .slice(0, 3)
          .map((n) => n.content)
          .join('\n\n')
      : '창밖을 보던 아이가 "구름이 솜사탕 같아!"라며 웃었다. 바쁘게 지나가던 하루가 그 한마디에 잠시 멈춰 섰다.\n\n거창한 계획보다 마음이 놓이는 짧은 순간들이 결국 한 해를 버티게 해주는 힘이 아닐까.';

  function buildPageHtml(idx) {
    if (idx === 0) {
      return `
        <div class="book-page book-cover">
          <div class="book-tag">LAYER-DAY MONTHLY ARCHIVE</div>
          <h2 class="book-title">${escapeHtml(monthTitle)},<br/>나의 다섯 개의 방</h2>
          <div class="book-divider"></div>
          <div style="font-size:14px; color:var(--muted);">총 ${scopedNotes.length}편의 기록을 엮음</div>
        </div>`;
    }
    if (idx === 1) {
      return `
        <div class="book-page" style="justify-content:flex-start;">
          <div style="font-size:12px; font-weight:800; color:var(--warm); margin-bottom:6px;">PROLOGUE</div>
          <h3 style="margin:0 0 12px; font-size:19px;">이달의 집을 돌아보며</h3>
          <p style="margin:0; font-size:15px; line-height:1.8; color:var(--ink-2);">
            이번 달에는 총 <strong>${notes.length}번</strong> 방의 불을 켰습니다.<br/><br/>
            그중에서도 <strong>'${topRoomInfo.room.floor}F ${topRoomInfo.room.name}'</strong>에 가장 오래 머물렀네요.
            스쳐 지나갈 뻔한 짧은 문장과 사진들이 차곡차곡 쌓여 한 권의 기록이 되었습니다.
          </p>
        </div>`;
    }
    if (idx === 2) {
      return `
        <div class="book-page" style="justify-content:flex-start;">
          <div style="font-size:12px; font-weight:800; color:var(--warm); margin-bottom:6px;">CHAPTER 1 · 에세이 펼침면</div>
          <h3 style="margin:0 0 12px; font-size:19px;">오늘의 온도를 남기다</h3>
          <div style="font-size:15px; line-height:1.85; color:var(--ink-2); white-space:pre-wrap;">${escapeHtml(sampleEssayText)}</div>
          <div style="font-size:12px; color:#9E9389; margin-top:18px;">
            — ${essayMode === 'ai' ? 'AI 에세이 다듬기 미리보기' : '원문 그대로 조판 미리보기'}
          </div>
        </div>`;
    }
    return `
      <div class="book-page" style="justify-content:flex-start;">
        <div style="font-size:12px; font-weight:800; color:var(--warm); margin-bottom:10px;">PHOTO SPREAD · 포토 앨범</div>
        ${
          photoNotes.length > 0
            ? `<img src="${photoNotes[0].photos[0]}" alt="대표 사진" style="width:100%; height:190px; object-fit:cover; border-radius:12px; margin-bottom:12px;" />
               <p style="margin:0; font-size:15px; line-height:1.7;">"${escapeHtml(photoNotes[0].content)}"</p>`
            : `<div class="empty-card" style="background:#F5F0E9;">
                 📷<br/>사진 정리함에서 선별한 베스트 컷이<br/>여백 넉넉한 폴라로이드로 배치됩니다.
               </div>`
        }
      </div>`;
  }

  function renderBookModal() {
    openModal(
      `
      <div class="sheet" style="min-height:74dvh; justify-content:space-between;">
        <div class="sheet-head">
          <h3>기록집 미리보기 (${page + 1} / 4)</h3>
          <button type="button" class="close-btn" data-close-modal>닫기</button>
        </div>

        <div id="book-page-slot">${buildPageHtml(page)}</div>

        <div class="book-controls">
          <button type="button" class="chip-btn" id="btn-book-prev"
            style="height:44px; padding:0 16px; ${page === 0 ? 'opacity:0.35;' : ''}" ${page === 0 ? 'disabled' : ''}>
            ‹ 이전
          </button>

          <div style="display:flex; gap:8px;">
            <button type="button" class="chip-btn" id="btn-book-copy" style="height:44px; padding:0 14px;">
              📋 복사
            </button>
            ${
              page < 3
                ? `<button type="button" class="save-btn" id="btn-book-next" style="height:44px; padding:0 20px;">
                     다음 ›
                   </button>`
                : `<button type="button" class="save-btn" id="btn-book-print"
                     style="height:44px; padding:0 18px; background:var(--warm);">
                     🖨️ PDF 저장
                   </button>`
            }
          </div>
        </div>
      </div>
      `,
      {
        onMount(root) {
          root.querySelector('#btn-book-prev')?.addEventListener('click', () => {
            if (page > 0) {
              page -= 1;
              renderBookModal();
            }
          });
          root.querySelector('#btn-book-next')?.addEventListener('click', () => {
            if (page < 3) {
              page += 1;
              renderBookModal();
            }
          });
          root.querySelector('#btn-book-copy')?.addEventListener('click', async () => {
            const plain = `[${monthTitle}, 나의 다섯 개의 방]\n\n${sampleEssayText}`;
            try {
              await navigator.clipboard.writeText(plain);
              showToast('기록집 텍스트를 클립보드에 복사했어요.');
            } catch {
              showToast('복사 권한이 없어 직접 선택해 복사해 주세요.');
            }
          });
          root.querySelector('#btn-book-print')?.addEventListener('click', () => {
            if (essayMode === 'ai' && !isVip && monthlyFreeAiLeft + purchasedAiCredits <= 0) {
              showToast('이번 달 무료 AI 횟수를 모두 사용했어요.');
              return;
            }
            // 인쇄 직전에 4페이지를 모두 이어 붙여 한 번에 PDF로 저장되도록 구성
            const slot = root.querySelector('#book-page-slot');
            if (slot) {
              slot.innerHTML = [0, 1, 2, 3].map((i) => buildPageHtml(i)).join('<div style="height:18px;"></div>');
              window.print();
              slot.innerHTML = buildPageHtml(page);
            }
          });
        },
      }
    );
  }

  renderBookModal();
}

export function renderObservatoryTab(container) {
  const { notes, monthlyFreeAiLeft, purchasedAiCredits } = store.getState();
  const isVip = store.hasProAccess();
  const totalAiLeft = monthlyFreeAiLeft + purchasedAiCredits;

  const photoNotes = notes.filter((n) => (n.photos?.length || 0) > 0);
  const highlightNotes = notes.filter((n) => n.isHighlight).slice(0, 3);
  const topRoomInfo = getTopRoom(notes);
  const scopedNotes = essayScope === 'all' ? notes : notes.filter((n) => n.roomId === essayScope);

  const now = new Date();
  const monthTitle = `${now.getFullYear()}년 ${now.getMonth() + 1}월`;

  let bodyHtml = '';

  if (subTab === 'timeline') {
    bodyHtml =
      notes.length === 0
        ? `<div class="empty-card">아직 쌓인 기록이 없어요.<br/>로비에서 첫 한 줄을 남겨보세요.</div>`
        : notes
            .map((item) => {
              const room = ROOM_MAP[item.roomId] || ROOMS[0];
              return `
                <article class="card note-card">
                  <div class="note-top">
                    <span class="room-pill" style="background:${room.bg}; color:${room.color};">
                      ${room.floor}F ${room.name}
                    </span>
                    <span class="note-date">${formatDate(item.createdAt)}</span>
                  </div>
                  ${item.photos?.[0] ? `<img src="${item.photos[0]}" class="note-photo" alt="기록 사진" />` : ''}
                  <div class="note-body">${escapeHtml(item.content)}</div>
                </article>`;
            })
            .join('');
  } else if (subTab === 'album') {
    bodyHtml = `
      <p style="margin:0; font-size:13px; color:var(--muted);">
        스크린샷은 제외하고, 선별된 일상 사진만 폴라로이드로 모았어요.
      </p>
      ${
        photoNotes.length === 0
          ? `<div class="empty-card">사진이 담긴 기록이 아직 없어요.<br/>로비나 사진 정리함에서 베스트 컷을 남겨보세요.</div>`
          : photoNotes
              .map((item) => {
                const room = ROOM_MAP[item.roomId] || ROOMS[0];
                return `
                  <figure class="polaroid" style="margin:0;">
                    <img src="${item.photos[0]}" alt="앨범 사진" />
                    <figcaption class="polaroid-cap">"${escapeHtml(item.content)}"</figcaption>
                    <div class="polaroid-meta">${formatDate(item.createdAt, false)} · ${room.floor}F ${room.name}</div>
                  </figure>`;
              })
              .join('')
      }
    `;
  } else if (subTab === 'essay') {
    bodyHtml = `
      <section class="card" style="display:flex; flex-direction:column; gap:14px;">
        <div>
          <strong style="font-size:18px;">📖 ${monthTitle} 기록집 만들기</strong>
          <p style="margin:6px 0 0; font-size:13px; color:var(--muted); line-height:1.55;">
            5개 방에 흩어진 조각 메모를 표지·프롤로그·에세이·포토 앨범 흐름으로 자동 조판해 드려요.
          </p>
        </div>

        <div>
          <div style="font-size:13px; font-weight:700; color:var(--ink-2); margin-bottom:8px;">1. 담을 범위</div>
          <div class="scope-row">
            <button type="button" class="chip-btn ${essayScope === 'all' ? 'active' : ''}" data-scope="all">
              전체 (${notes.length})
            </button>
            ${ROOMS.map(
              (r) => `
                <button type="button" class="chip-btn ${essayScope === r.id ? 'active' : ''}" data-scope="${r.id}">
                  ${r.name}
                </button>`
            ).join('')}
          </div>
        </div>

        <div>
          <div style="font-size:13px; font-weight:700; color:var(--ink-2); margin-bottom:8px;">2. 편집 스타일</div>
          <div class="mode-grid">
            <button type="button" class="mode-box ${essayMode === 'raw' ? 'active' : ''}" data-mode="raw">
              <strong>원문 그대로</strong>
              <span>평생 무료 · 날짜순 조판</span>
            </button>
            <button type="button" class="mode-box ${essayMode === 'ai' ? 'active' : ''}" data-mode="ai">
              <strong>✨ AI 에세이 다듬기</strong>
              <span>${isVip ? 'VIP / Pro 무제한' : `무료·충전권 ${totalAiLeft}회 남음`}</span>
            </button>
          </div>
        </div>

        <button type="button" class="primary-btn" id="btn-open-sample-book">
          ✨ 이번 달 기록집 미리보기 (무료)
        </button>
      </section>
    `;
  } else {
    const maxCount = Math.max(1, ...ROOMS.map((r) => topRoomInfo.counts[r.id] || 0));
    bodyHtml = `
      <section class="card">
        <div style="font-size:13px; font-weight:700; color:var(--muted);">${monthTitle}의 우리 집</div>
        <div style="font-size:20px; margin-top:6px;">
          총 <strong>${notes.length}개</strong>의 기록이 쌓였어요.
        </div>
        <div style="font-size:14px; color:var(--muted); margin-top:4px;">
          가장 불이 자주 켜진 방: ${topRoomInfo.room.floor}F ${topRoomInfo.room.name} (${topRoomInfo.count}건)
        </div>
        <div style="display:flex; flex-direction:column; gap:8px; margin-top:14px;">
          ${ROOMS.map((r) => {
            const cnt = topRoomInfo.counts[r.id] || 0;
            const pct = Math.round((cnt / maxCount) * 100);
            return `
              <div style="display:grid; grid-template-columns:66px 1fr 28px; align-items:center; gap:8px; font-size:12px;">
                <span style="font-weight:700; color:${r.color};">${r.floor}F ${r.shortName}</span>
                <div class="progress-track" style="margin:0;">
                  <div class="progress-fill" style="width:${cnt ? Math.max(8, pct) : 0}%; background:${r.color};"></div>
                </div>
                <span style="text-align:right; color:var(--muted);">${cnt}</span>
              </div>`;
          }).join('')}
        </div>
      </section>

      <strong style="font-size:16px; margin-top:4px;">⭐ 이달의 대표 문장 3선</strong>
      ${
        highlightNotes.length === 0
          ? `<div class="empty-card">방에서 마음에 남는 메모에 ⭐ 별표를 눌러두면<br/>이곳에 대표 문장 3선으로 모입니다.</div>`
          : highlightNotes
              .map(
                (item, idx) => `
                  <div class="quote-card">
                    <div class="quote-num">0${idx + 1}</div>
                    <div class="quote-txt">"${escapeHtml(item.content)}"</div>
                  </div>`
              )
              .join('')
      }
    `;
  }

  container.innerHTML = `
    <div class="page-pad" style="padding-top:14px;">
      <div class="banner-wrap">
        <img src="${ASSETS.rooftop}" alt="루프탑 전망대" class="banner-img" id="rooftop-banner-img" />
        <div class="banner-overlay">
          <h2>RF 전망대</h2>
          <p>쌓인 기록이 앨범과 한 권의 책이 되는 곳</p>
        </div>
      </div>

      <div class="subtab-bar">
        ${[
          { key: 'timeline', label: '타임라인' },
          { key: 'album', label: '사진첩' },
          { key: 'essay', label: '에세이' },
          { key: 'review', label: '회고' },
        ]
          .map(
            (t) => `
              <button type="button" class="subtab-btn ${subTab === t.key ? 'active' : ''}" data-subtab="${t.key}">
                ${t.label}
              </button>`
          )
          .join('')}
      </div>

      <div style="display:flex; flex-direction:column; gap:12px;">
        ${bodyHtml}
      </div>
    </div>
  `;

  const bannerImg = container.querySelector('#rooftop-banner-img');
  bannerImg?.addEventListener('error', () => bannerImg.classList.add('is-broken'));

  container.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      subTab = btn.dataset.subtab;
      renderObservatoryTab(container);
    });
  });

  container.querySelectorAll('[data-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      essayScope = btn.dataset.scope;
      renderObservatoryTab(container);
    });
  });

  container.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      essayMode = btn.dataset.mode;
      renderObservatoryTab(container);
    });
  });

  container.querySelector('#btn-open-sample-book')?.addEventListener('click', () => {
    openSampleBookModal(monthTitle, scopedNotes, photoNotes, topRoomInfo);
  });
}
