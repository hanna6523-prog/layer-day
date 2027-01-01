import {
  ROOMS, ASSETS, ENTRY_TYPES,
  getRoomText, t, escapeHtml, formatDate, openModal, showToast,
} from './config.js';
import { store } from './storage.js';

let subTab = 'timeline'; // timeline | album | essay | review
let essayScope = 'all';  // all | RoomId
let essayMode = 'raw';   // raw | story

function getTopRoom(notes) {
  const counts = {};
  notes.forEach((n) => {
    counts[n.roomId] = (counts[n.roomId] || 0) + 1;
  });
  const sorted = [...ROOMS].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0));
  return { room: sorted[0], count: counts[sorted[0].id] || 0, counts };
}

/**
 * 흩어진 감사·어록·배움·생각 기록을 수필 문단 흐름으로 실제 조립하는 엔진
 */
function buildEssayText(scopedNotes, mode, lang) {
  if (scopedNotes.length === 0) {
    return lang === 'en'
      ? 'Looking out the window, a quiet smile paused the rush of the afternoon.\n\nPerhaps it is not the grand plans, but these small warm layers that carry us gently through the year.'
      : '창밖을 바라보며 잠시 숨을 고르던 오후, 바쁘게 지나가던 하루가 따뜻한 한마디에 멈춰 섰다.\n\n거창한 계획보다 마음이 놓이는 짧은 순간들이 차곡차곡 쌓여 결국 한 해를 버티게 해주는 힘이 된다.';
  }

  const chrono = [...scopedNotes].sort((a, b) => a.createdAt - b.createdAt);

  if (mode === 'raw') {
    return chrono
      .slice(0, 8)
      .map((n) => {
        const d = formatDate(n.createdAt, lang, false);
        const rt = getRoomText(n.roomId, lang);
        return `[${d} · ${rt.short}]\n${n.content}`;
      })
      .join('\n\n');
  }

  // 'story' (에세이 다듬기): 감사 -> 어록/일상 -> 배움/생각 순으로 수필 문단 구성
  const gratitudes = chrono.filter((n) => n.entryType === 'gratitude');
  const quotes = chrono.filter((n) => n.entryType === 'quote' || n.roomId === 'talk');
  const minds = chrono.filter(
    (n) => !gratitudes.includes(n) && !quotes.includes(n)
  );

  const paragraphs = [];

  if (gratitudes.length > 0) {
    const lines = gratitudes.slice(0, 2).map((n) => n.content).join(' ');
    paragraphs.push(
      lang === 'en'
        ? `What warmed this chapter most were the quiet moments of gratitude. ${lines}`
        : `이달의 공기를 가장 따뜻하게 데워준 것은 소소한 감사들이었다. ${lines}`
    );
  }

  if (quotes.length > 0) {
    const qText = quotes[0].content.replace(/^["']|["']$/g, '');
    paragraphs.push(
      lang === 'en'
        ? `One voice lingered long after the day ended: "${qText}" Even ordinary hours felt brighter when held inside that conversation.`
        : `하루가 저문 뒤에도 오래 맴돌던 말이 있다. "${qText}" 평범하게 흘러갈 뻔한 시간이 그 다정한 대화 덕분에 선명한 장면으로 남았다.`
    );
  }

  if (minds.length > 0) {
    const body = minds.slice(0, 3).map((n) => n.content).join(' ');
    paragraphs.push(
      lang === 'en'
        ? `Between busy tasks and quiet pauses, these thoughts took root: ${body}`
        : `분주한 일과와 조용한 틈 사이로 이런 기록들이 자리 잡았다. ${body}`
    );
  }

  paragraphs.push(
    lang === 'en'
      ? `Gathered across ${chrono.length} small notes, these ordinary layers quietly became the story of this month.`
      : `이렇게 ${chrono.length}개의 조각이 차곡차곡 포개져, 어느새 나만의 온도가 담긴 한 달의 이야기가 완성되었다.`
  );

  return paragraphs.join('\n\n');
}

function openSampleBookModal(monthTitle, scopedNotes, photoNotes, topRoomInfo, lang) {
  const { notes } = store.getState();
  const topRt = getRoomText(topRoomInfo.room.id, lang);
  let page = 0;

  const chapterText = buildEssayText(scopedNotes, essayMode, lang);

  function buildPageHtml(idx) {
    if (idx === 0) {
      return `
        <div class="book-page book-cover">
          <div class="book-tag">LAYER-DAY · 층층노트</div>
          <h2 class="book-title">${escapeHtml(t('bookCoverTitle', lang, { month: monthTitle })).replace(/\n/g, '<br/>')}</h2>
          <div class="book-divider"></div>
          <div style="font-size:15px; color:var(--muted);">${escapeHtml(t('bookCoverMeta', lang, { n: scopedNotes.length }))}</div>
        </div>`;
    }
    if (idx === 1) {
      const prologueBody =
        lang === 'en'
          ? `This month, you lit up your rooms <strong>${notes.length} times</strong>.<br/><br/>You spent the longest time inside <strong>${escapeHtml(topRt.full)}</strong>. Brief lines, conversations, and photos layered together into a keepsake worth revisiting.`
          : `이번 달에는 총 <strong>${notes.length}번</strong> 방의 불을 켰습니다.<br/><br/>그중에서도 <strong>'${escapeHtml(topRt.full)}'</strong>에 가장 오래 머물렀네요. 스쳐 지나갈 뻔한 감사와 대화, 짧은 메모들이 차곡차곡 쌓여 한 권의 기록이 되었습니다.`;

      return `
        <div class="book-page" style="justify-content:flex-start;">
          <div style="font-size:12.5px; font-weight:800; color:var(--warm); margin-bottom:6px;">PROLOGUE</div>
          <h3 style="margin:0 0 14px; font-size:20px;">${escapeHtml(t('bookPrologueTitle', lang))}</h3>
          <p style="margin:0; font-size:16px; line-height:1.85; color:var(--ink-2);">${prologueBody}</p>
        </div>`;
    }
    if (idx === 2) {
      return `
        <div class="book-page" style="justify-content:flex-start;">
          <div style="font-size:12.5px; font-weight:800; color:var(--warm); margin-bottom:6px;">
            CHAPTER 1 · ${escapeHtml(essayMode === 'story' ? t('styleStory', lang) : t('styleRaw', lang))}
          </div>
          <h3 style="margin:0 0 14px; font-size:20px;">${escapeHtml(t('bookChapterTitle', lang))}</h3>
          <div style="font-size:16px; line-height:1.85; color:var(--ink-2); white-space:pre-wrap;">${escapeHtml(chapterText)}</div>
        </div>`;
    }
    return `
      <div class="book-page" style="justify-content:flex-start;">
        <div style="font-size:12.5px; font-weight:800; color:var(--warm); margin-bottom:12px;">PHOTO SPREAD</div>
        ${
          photoNotes.length > 0
            ? `<img src="${photoNotes[0].photos[0]}" alt="대표 사진" style="width:100%; height:210px; object-fit:cover; border-radius:14px; margin-bottom:14px;" />
               <p style="margin:0; font-size:16px; line-height:1.75;">"${escapeHtml(photoNotes[0].content)}"</p>`
            : `<div class="empty-card" style="background:#F5F0E9;">
                 📷<br/>${escapeHtml(t('bookPhotoEmpty', lang)).replace(/\n/g, '<br/>')}
               </div>`
        }
      </div>`;
  }

  function renderBookModal() {
    openModal(
      `
      <div class="sheet" style="min-height:76dvh; justify-content:space-between;">
        <div class="sheet-head">
          <h3>${escapeHtml(t('bookModalTitle', lang, { cur: page + 1 }))}</h3>
          <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
        </div>

        <div id="book-page-slot" style="overflow-y:auto;">${buildPageHtml(page)}</div>

        <div class="book-controls">
          <button type="button" class="chip-btn" id="btn-book-prev"
            style="height:46px; padding:0 18px; ${page === 0 ? 'opacity:0.35;' : ''}" ${page === 0 ? 'disabled' : ''}>
            ${escapeHtml(t('bookPrev', lang))}
          </button>

          <div style="display:flex; gap:8px;">
            <button type="button" class="chip-btn" id="btn-book-copy" style="height:46px; padding:0 15px;">
              ${escapeHtml(t('bookCopy', lang))}
            </button>
            ${
              page < 3
                ? `<button type="button" class="save-btn" id="btn-book-next" style="height:46px; padding:0 22px;">
                     ${escapeHtml(t('bookNext', lang))}
                   </button>`
                : `<button type="button" class="save-btn" id="btn-book-print"
                     style="height:46px; padding:0 20px; background:var(--warm);">
                     ${escapeHtml(t('bookPrint', lang))}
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
            const plain = `[${t('bookCoverTitle', lang, { month: monthTitle }).replace(/\n/g, ' ')}]\n\n${chapterText}`;
            try {
              await navigator.clipboard.writeText(plain);
              showToast(t('bookCopied', lang));
            } catch {
              showToast(lang === 'en' ? 'Copy not supported in this browser.' : '브라우저 복사 권한이 없어 직접 선택해 복사해 주세요.');
            }
          });
          root.querySelector('#btn-book-print')?.addEventListener('click', () => {
            const slot = root.querySelector('#book-page-slot');
            if (slot) {
              slot.innerHTML = [0, 1, 2, 3].map((i) => buildPageHtml(i)).join('<div style="height:20px;"></div>');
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
  const { notes, lang } = store.getState();

  const photoNotes = notes.filter((n) => (n.photos?.length || 0) > 0);
  const highlightNotes = notes.filter((n) => n.isHighlight).slice(0, 3);
  const gratitudeCount = notes.filter((n) => n.entryType === 'gratitude').length;
  const doneTodosCount = notes.filter((n) => n.entryType === 'todo' && n.isDone).length;
  const topRoomInfo = getTopRoom(notes);
  const topRt = getRoomText(topRoomInfo.room.id, lang);
  const scopedNotes = essayScope === 'all' ? notes : notes.filter((n) => n.roomId === essayScope);

  const now = new Date();
  const monthTitle =
    lang === 'en'
      ? now.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
      : `${now.getFullYear()}년 ${now.getMonth() + 1}월`;

  let bodyHtml = '';

  if (subTab === 'timeline') {
    bodyHtml =
      notes.length === 0
        ? `<div class="empty-card">${escapeHtml(t('timelineEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
        : notes
            .map((item) => {
              const rt = getRoomText(item.roomId, lang);
              const et = ENTRY_TYPES[item.entryType] || ENTRY_TYPES.note;
              const typeClass =
                item.entryType === 'gratitude' ? 'type-gratitude'
                  : item.entryType === 'schedule' ? 'type-schedule'
                  : item.entryType === 'quote' ? 'type-quote'
                  : '';

              return `
                <article class="card note-card ${typeClass}">
                  <div class="note-top">
                    <div class="pill-group">
                      <span class="room-pill" style="background:${rt.bg}; color:${rt.color};">
                        ${escapeHtml(rt.full)}
                      </span>
                      ${
                        item.entryType !== 'note'
                          ? `<span class="type-pill" style="background:${et.bg}; color:${et.color};">
                               ${et.icon} ${escapeHtml(et[lang] || et.ko)}
                               ${item.scheduledText ? ` · ${escapeHtml(item.scheduledText)}` : ''}
                             </span>`
                          : ''
                      }
                    </div>
                    <span class="note-date">${formatDate(item.createdAt, lang)}</span>
                  </div>
                  ${item.photos?.[0] ? `<img src="${item.photos[0]}" class="note-photo" alt="기록 사진" />` : ''}
                  ${
                    item.entryType === 'todo'
                      ? `<button type="button" class="todo-row" data-toggle-todo="${escapeHtml(item.id)}">
                           <span class="todo-box ${item.isDone ? 'done' : ''}">${item.isDone ? '✓' : ''}</span>
                           <span class="note-body todo-text ${item.isDone ? 'done' : ''}">${escapeHtml(item.content)}</span>
                         </button>`
                      : `<div class="note-body ${item.entryType === 'quote' ? 'is-quote' : ''}">${escapeHtml(item.content)}</div>`
                  }
                </article>`;
            })
            .join('');
  } else if (subTab === 'album') {
    bodyHtml = `
      <p style="margin:0; font-size:14px; color:var(--muted);">${escapeHtml(t('albumHint', lang))}</p>
      ${
        photoNotes.length === 0
          ? `<div class="empty-card">${escapeHtml(t('albumEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
          : photoNotes
              .map((item) => {
                const rt = getRoomText(item.roomId, lang);
                return `
                  <figure class="polaroid" style="margin:0;">
                    <img src="${item.photos[0]}" alt="앨범 사진" />
                    <figcaption class="polaroid-cap">"${escapeHtml(item.content)}"</figcaption>
                    <div class="polaroid-meta">${formatDate(item.createdAt, lang, false)} · ${escapeHtml(rt.full)}</div>
                  </figure>`;
              })
              .join('')
      }
    `;
  } else if (subTab === 'essay') {
    bodyHtml = `
      <section class="card" style="display:flex; flex-direction:column; gap:16px;">
        <div>
          <strong style="font-size:19px;">${escapeHtml(t('essayTitle', lang, { month: monthTitle }))}</strong>
          <p style="margin:6px 0 0; font-size:14.5px; color:var(--muted); line-height:1.6;">
            ${escapeHtml(t('essayDesc', lang))}
          </p>
        </div>

        <div>
          <div style="font-size:14.5px; font-weight:800; color:var(--ink-2); margin-bottom:9px;">
            ${escapeHtml(t('essayScope', lang))}
          </div>
          <div class="scope-row">
            <button type="button" class="chip-btn ${essayScope === 'all' ? 'active' : ''}" data-scope="all">
              ${escapeHtml(t('essayAll', lang, { n: notes.length }))}
            </button>
            ${ROOMS.map((r) => {
              const rt = getRoomText(r.id, lang);
              return `
                <button type="button" class="chip-btn ${essayScope === r.id ? 'active' : ''}" data-scope="${r.id}">
                  ${escapeHtml(rt.name)}
                </button>`;
            }).join('')}
          </div>
        </div>

        <div>
          <div style="font-size:14.5px; font-weight:800; color:var(--ink-2); margin-bottom:9px;">
            ${escapeHtml(t('essayStyle', lang))}
          </div>
          <div class="mode-grid">
            <button type="button" class="mode-box ${essayMode === 'raw' ? 'active' : ''}" data-mode="raw">
              <strong>${escapeHtml(t('styleRaw', lang))}</strong>
              <span>${escapeHtml(t('styleRawDesc', lang))}</span>
            </button>
            <button type="button" class="mode-box ${essayMode === 'story' ? 'active' : ''}" data-mode="story">
              <strong>${escapeHtml(t('styleStory', lang))}</strong>
              <span>${escapeHtml(t('styleStoryDesc', lang))}</span>
            </button>
          </div>
        </div>

        <button type="button" class="primary-btn" id="btn-open-sample-book">
          ${escapeHtml(t('previewBookBtn', lang))}
        </button>
      </section>
    `;
  } else {
    const maxCount = Math.max(1, ...ROOMS.map((r) => topRoomInfo.counts[r.id] || 0));
    bodyHtml = `
      <section class="card">
        <div style="font-size:14px; font-weight:800; color:var(--muted);">
          ${escapeHtml(t('reviewHouseTitle', lang, { month: monthTitle }))}
        </div>
        <div style="font-size:21px; font-weight:800; margin-top:6px;">
          ${escapeHtml(t('reviewTotal', lang, { n: notes.length }))}
        </div>
        <div style="font-size:14.5px; color:var(--ink-2); margin-top:6px;">
          ${escapeHtml(t('reviewTopRoom', lang, { room: topRt.full, c: topRoomInfo.count }))}
        </div>
        <div style="font-size:14px; color:var(--warm); font-weight:700; margin-top:5px;">
          ${escapeHtml(t('reviewGratitude', lang, { n: gratitudeCount, d: doneTodosCount }))}
        </div>

        <div style="display:flex; flex-direction:column; gap:9px; margin-top:16px;">
          ${ROOMS.map((r) => {
            const rt = getRoomText(r.id, lang);
            const cnt = topRoomInfo.counts[r.id] || 0;
            const pct = Math.round((cnt / maxCount) * 100);
            return `
              <div style="display:grid; grid-template-columns:76px 1fr 30px; align-items:center; gap:8px; font-size:13.5px;">
                <span style="font-weight:800; color:${r.color};">${r.floor}F ${escapeHtml(rt.short)}</span>
                <div class="progress-track" style="margin:0;">
                  <div class="progress-fill" style="width:${cnt ? Math.max(8, pct) : 0}%; background:${r.color};"></div>
                </div>
                <span style="text-align:right; color:var(--muted); font-weight:700;">${cnt}</span>
              </div>`;
          }).join('')}
        </div>
      </section>

      <strong style="font-size:17px; margin-top:4px;">${escapeHtml(t('reviewHighlights', lang))}</strong>
      ${
        highlightNotes.length === 0
          ? `<div class="empty-card">${escapeHtml(t('reviewHighlightsEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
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
          <h2>${escapeHtml(t('obsTitle', lang))}</h2>
          <p>${escapeHtml(t('obsSub', lang))}</p>
        </div>
      </div>

      <div class="subtab-bar">
        ${[
          { key: 'timeline', label: t('subTimeline', lang) },
          { key: 'album', label: t('subAlbum', lang) },
          { key: 'essay', label: t('subEssay', lang) },
          { key: 'review', label: t('subReview', lang) },
        ]
          .map(
            (tb) => `
              <button type="button" class="subtab-btn ${subTab === tb.key ? 'active' : ''}" data-subtab="${tb.key}">
                ${escapeHtml(tb.label)}
              </button>`
          )
          .join('')}
      </div>

      <div style="display:flex; flex-direction:column; gap:13px;">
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

  container.querySelectorAll('[data-toggle-todo]').forEach((b) =>
    b.addEventListener('click', () => store.toggleTodo(b.dataset.toggleTodo))
  );

  container.querySelector('#btn-open-sample-book')?.addEventListener('click', () => {
    openSampleBookModal(monthTitle, scopedNotes, photoNotes, topRoomInfo, lang);
  });
}
