import {
  ROOMS, ASSETS, MASCOT_POS, getIcon,
  getRoomText, t, escapeHtml, formatDate, openModal, showToast,
} from './config.js?v=53';
import { toIsoDate } from './classifier.js?v=60';
import { store, mediaStore } from './storage.js?v=53';
import { renderNoteCard, bindNoteCardActions, hydrateMediaIn } from './noteUi.js?v=61';

function getMonthKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

let subTab = 'timeline';
let monthKey = getMonthKey(Date.now());
let essayScope = 'all';
let essayMode = 'story';

function getAvailableMonths(notes) {
  const set = new Set(notes.map((n) => getMonthKey(n.createdAt)));
  set.add(getMonthKey(Date.now()));
  return [...set].sort().reverse();
}

function formatMonthLabel(key, lang) {
  if (key === 'all') return lang === 'en' ? 'All Months' : '전체 기간';
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return lang === 'en' ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : `${y}년 ${m}월`;
}

function formatAlbumDateHead(isoStr, lang) {
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR', {
    month: 'long', day: 'numeric', weekday: 'short',
  });
}

function getTopRoom(notes) {
  const counts = {};
  notes.forEach((n) => { counts[n.roomId] = (counts[n.roomId] || 0) + 1; });
  const sorted = [...ROOMS].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0));
  return { room: sorted[0], count: counts[sorted[0].id] || 0, counts };
}

function ensurePeriod(str) {
  const s = String(str || '').trim();
  if (!s) return '';
  return /[.!?~…"'”’]$/.test(s) ? s : `${s}.`;
}

function buildEssayText(scopedNotes, mode, lang) {
  if (!scopedNotes.length) {
    return lang === 'en'
      ? 'Looking out the window, a quiet smile paused the rush of the afternoon.\n\nPerhaps it is not the grand plans, but these small warm layers that carry us gently through the year.'
      : '창밖을 바라보며 잠시 숨을 고르던 오후, 바쁘게 지나가던 하루가 따뜻한 한마디에 멈춰 섰다.\n\n거창한 계획보다 마음이 놓이는 짧은 순간들이 차곡차곡 쌓여 결국 한 해를 버티게 해주는 힘이 된다.';
  }
  const chrono = [...scopedNotes].sort((a, b) => a.createdAt - b.createdAt);
  if (mode === 'raw') {
    return chrono.map((n) => `[${formatDate(n.createdAt, lang, false)} · ${getRoomText(n.roomId, lang).short}]\n${n.content}`).join('\n\n');
  }

  const gratitudes = chrono.filter((n) => n.entryType === 'gratitude');
  const quotes = chrono.filter((n) => n.entryType === 'quote' || n.roomId === 'talk');
  const rest = chrono.filter((n) => !gratitudes.includes(n) && !quotes.includes(n));
  const paras = [];

  if (gratitudes.length) {
    const lines = gratitudes.map((n) => ensurePeriod(n.content)).join(' ');
    paras.push(lang === 'en' ? `What warmed this chapter most were the quiet moments of gratitude. ${lines}` : `이달의 공기를 가장 따뜻하게 데워준 것은 소소한 감사들이었다. ${lines}`);
  }
  if (quotes.length) {
    const q = quotes[0].content.replace(/^["“”'‘’]|["“”'‘’]$/g, '');
    paras.push(lang === 'en' ? `One voice lingered long after the day ended: "${q}" Ordinary hours felt brighter inside that conversation.` : `하루가 저문 뒤에도 오래 맴돌던 말이 있다. "${q}" 평범하게 흘러갈 뻔한 시간이 그 다정한 대화 덕분에 선명한 장면으로 남았다.`);
  }
  if (rest.length) {
    const body = rest.map((n) => ensurePeriod(n.content)).join(' ');
    paras.push(lang === 'en' ? `Between busy tasks and quiet pauses, these thoughts took root: ${body}` : `분주한 일과와 조용한 틈 사이로 이런 기록들이 자리 잡았다. ${body}`);
  }
  paras.push(lang === 'en' ? `Gathered across ${chrono.length} small notes, these ordinary layers quietly became the story of this month.` : `이렇게 ${chrono.length}개의 조각이 차곡차곡 포개져, 어느새 나만의 온도가 담긴 한 달의 이야기가 완성되었다.`);
  return paras.join('\n\n');
}

function openSampleBookModal(monthLabel, scopedNotes, photoNotes, topRoomInfo, lang) {
  const topRt = getRoomText(topRoomInfo.room.id, lang);
  let page = 0;
  const chapterText = buildEssayText(scopedNotes, essayMode, lang);
  const coverPhotoId = photoNotes[0]?.photoIds?.[0] || null;

  const buildPage = (idx) => {
    if (idx === 0) {
      return `
        <div class="book-page book-cover">
          <img src="${ASSETS.rooftop}" alt="기록집 표지" class="book-cover-art" />
          <div class="book-tag">LAYER-DAY · 층층노트</div>
          <h2 class="book-title">${escapeHtml(t('bookCoverTitle', lang, { month: monthLabel })).replace(/\n/g, '<br/>')}</h2>
          <div class="book-divider"></div>
          <div style="font-size:var(--fs-sm); color:var(--muted);">${escapeHtml(t('bookCoverMeta', lang, { n: scopedNotes.length }))}</div>
        </div>`;
    }
    if (idx === 1) {
      const body = scopedNotes.length === 0
        ? escapeHtml(t('reviewEmptyMonth', lang))
        : (lang === 'en'
            ? `In this selection, you gathered <strong>${scopedNotes.length} stories</strong>.<br/><br/>Your warmest stay was inside <strong>${escapeHtml(topRt.full)}</strong>. Quiet lines, conversations, and photos layered together into a keepsake.`
            : `이 기간에는 총 <strong>${scopedNotes.length}편</strong>의 이야기가 모였습니다.<br/><br/>그중에서도 <strong>'${escapeHtml(topRt.full)}'</strong>에 가장 오래 머물렀네요. 스쳐 지나갈 뻔한 감사와 대화, 짧은 메모들이 차곡차곡 쌓여 한 권의 기록이 되었습니다.`);
      return `
        <div class="book-page" style="justify-content:flex-start;">
          <div class="book-tag" style="margin-bottom:8px;">PROLOGUE</div>
          <h3 style="margin:0 0 14px; font-size:19px;">${escapeHtml(t('bookPrologueTitle', lang))}</h3>
          <p style="margin:0; font-size:var(--fs-body); line-height:1.8; color:var(--ink-2);">${body}</p>
        </div>`;
    }
    if (idx === 2) {
      return `
        <div class="book-page" style="justify-content:flex-start;">
          <div class="book-tag" style="margin-bottom:8px;">CHAPTER 1 · ${escapeHtml(essayMode === 'story' ? t('styleStory', lang) : t('styleRaw', lang))}</div>
          <h3 style="margin:0 0 14px; font-size:19px;">${escapeHtml(t('bookChapterTitle', lang))}</h3>
          <div style="font-size:var(--fs-body); line-height:1.8; color:var(--ink-2); white-space:pre-wrap;">${escapeHtml(chapterText)}</div>
        </div>`;
    }
    return `
      <div class="book-page" style="justify-content:flex-start;">
        <div class="book-tag" style="margin-bottom:12px;">PHOTO SPREAD</div>
        ${coverPhotoId
          ? `<img data-media-id="${escapeHtml(coverPhotoId)}" alt="대표 사진" style="width:100%; height:200px; object-fit:cover; border-radius:14px; margin-bottom:12px;" />
             <p style="margin:0; font-size:var(--fs-body); line-height:1.7;">"${escapeHtml(photoNotes[0].content)}"</p>`
          : `<div class="empty-card" style="background:#F5F0E9; display:flex; flex-direction:column; align-items:center; gap:10px;">${getIcon('photo')}<div>${escapeHtml(t('bookPhotoEmpty', lang)).replace(/\n/g, '<br/>')}</div></div>`}
      </div>`;
  };

  function renderBook() {
    openModal(
      `<div class="sheet" style="min-height:78dvh; justify-content:space-between;">
        <div class="sheet-head">
          <h3>${getIcon('book')}<span>${escapeHtml(t('bookModalTitle', lang, { cur: page + 1 }))}</span></h3>
          <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
        </div>
        <div id="book-page-slot" style="overflow-y:auto;">${buildPage(page)}</div>
        <div class="book-controls">
          <button type="button" class="chip-btn" id="btn-book-prev" style="height:42px; padding:0 16px; ${page === 0 ? 'opacity:0.35;' : ''}" ${page === 0 ? 'disabled' : ''}>${escapeHtml(t('bookPrev', lang))}</button>
          <div style="display:flex; gap:8px;">
            <button type="button" class="chip-btn" id="btn-book-copy" style="height:42px; padding:0 14px;">${escapeHtml(t('bookCopy', lang))}</button>
            ${page < 3
              ? `<button type="button" class="save-btn" id="btn-book-next" style="height:42px; padding:0 20px; background:var(--accent); box-shadow:none;">${escapeHtml(t('bookNext', lang))}</button>`
              : `<button type="button" class="save-btn" id="btn-book-print" style="height:42px; padding:0 18px;">${escapeHtml(t('bookPrint', lang))}</button>`}
          </div>
        </div>
      </div>`,
      {
        onMount(root) {
          hydrateMediaIn(root.querySelector('#book-page-slot'));
          root.querySelector('#btn-book-prev')?.addEventListener('click', () => { if (page > 0) { page -= 1; renderBook(); } });
          root.querySelector('#btn-book-next')?.addEventListener('click', () => { if (page < 3) { page += 1; renderBook(); } });
          root.querySelector('#btn-book-copy')?.addEventListener('click', async () => {
            try { await navigator.clipboard.writeText(`[${t('bookCoverTitle', lang, { month: monthLabel }).replace(/\n/g, ' ')}]\n\n${chapterText}`); showToast(t('bookCopied', lang)); }
            catch { showToast(lang === 'en' ? 'Copy not supported here.' : '브라우저에서 직접 선택해 복사해 주세요.'); }
          });

          root.querySelector('#btn-book-print')?.addEventListener('click', async () => {
            const printRoot = document.getElementById('print-root');
            if (!printRoot) return;
            printRoot.innerHTML = [0, 1, 2, 3].map((i) => buildPage(i)).join('');
            for (const img of printRoot.querySelectorAll('img[data-media-id]')) {
              const url = await mediaStore.getUrl(img.dataset.mediaId);
              if (url) img.src = url;
            }
            const cleanup = () => {
              printRoot.innerHTML = '';
              window.removeEventListener('afterprint', cleanup);
            };
            window.addEventListener('afterprint', cleanup);
            window.print();
          });
        },
      }
    );
  }
  renderBook();
}

function buildDateGroupedAlbumHtml(photoNotes, lang) {
  if (!photoNotes.length) {
    return `<div class="empty-card"><div class="mascot-spot" style="background-position:${MASCOT_POS.daily};"></div>${escapeHtml(t('albumEmpty', lang)).replace(/\n/g, '<br/>')}</div>`;
  }

  const byDate = new Map();
  photoNotes.forEach((item) => {
    const iso = toIsoDate(item.createdAt);
    if (!iso) return;
    if (!byDate.has(iso)) byDate.set(iso, []);
    (item.photoIds || []).forEach((pid) => byDate.get(iso).push(pid));
  });

  const sortedDates = [...byDate.keys()].sort().reverse();
  return sortedDates.map((iso) => {
    const pids = byDate.get(iso);
    const encoded = encodeURIComponent(JSON.stringify(pids));
    return `
      <section class="album-date-group">
        <div class="album-date-head">${escapeHtml(formatAlbumDateHead(iso, lang))} · ${pids.length}${lang === 'en' ? '' : '장'}</div>
        <div class="album-photo-grid" data-lightbox-group="${encoded}">
          ${pids.map((pid, idx) => `
            <button type="button" class="album-photo-tile" data-lightbox-idx="${idx}">
              <img data-media-id="${escapeHtml(pid)}" alt="앨범 사진 ${idx + 1}" loading="lazy" />
            </button>`).join('')}
        </div>
      </section>`;
  }).join('');
}

export function renderObservatoryTab(container) {
  const { notes, lang } = store.getState();
  const sortedNotes = [...notes].sort((a, b) => b.createdAt - a.createdAt);
  const months = getAvailableMonths(sortedNotes);
  if (monthKey !== 'all' && !months.includes(monthKey)) monthKey = months[0];

  const monthNotes = monthKey === 'all' ? sortedNotes : sortedNotes.filter((n) => getMonthKey(n.createdAt) === monthKey);
  const photoNotes = monthNotes.filter((n) => (n.photoIds?.length || 0) > 0);
  const highlightNotes = monthNotes.filter((n) => n.isHighlight).slice(0, 3);
  const gratitudeCount = monthNotes.filter((n) => n.entryType === 'gratitude').length;
  const doneTodosCount = monthNotes.filter((n) => n.entryType === 'todo' && n.isDone).length;
  const topRoomInfo = getTopRoom(monthNotes);
  const topRt = getRoomText(topRoomInfo.room.id, lang);
  const scopedNotes = essayScope === 'all' ? monthNotes : monthNotes.filter((n) => n.roomId === essayScope);
  const scopedPhotos = scopedNotes.filter((n) => (n.photoIds?.length || 0) > 0);
  const monthLabel = formatMonthLabel(monthKey, lang);

  const monthIdx = months.indexOf(monthKey);
  const canPrevMonth = monthKey !== 'all' && monthIdx < months.length - 1;
  const canNextMonth = monthKey !== 'all' && monthIdx > 0;

  let bodyHtml = '';
  if (subTab === 'timeline') {
    bodyHtml = !monthNotes.length
      ? `<div class="empty-card"><div class="mascot-spot" style="background-position:${MASCOT_POS.lobby};"></div>${escapeHtml(t('timelineEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
      : monthNotes.map((n) => renderNoteCard(n, lang)).join('');
  } else if (subTab === 'album') {
    bodyHtml = `
      <p style="margin:0; font-size:var(--fs-xs); color:var(--muted);">${lang === 'en' ? 'Photos are grouped by date. Tap any photo to swipe.' : '흩어진 사진도 날짜별로 자동 묶여요. 눌러서 넘겨보세요.'}</p>
      ${buildDateGroupedAlbumHtml(photoNotes, lang)}`;
  } else if (subTab === 'essay') {
    bodyHtml = `
      <section class="card" style="display:flex; flex-direction:column; gap:14px;">
        <div>
          <strong style="font-size:18px; display:inline-flex; align-items:center; gap:7px;">${getIcon('book')}<span>${escapeHtml(t('essayTitle', lang, { month: monthLabel }))}</span></strong>
          <p style="margin:5px 0 0; font-size:var(--fs-sm); color:var(--muted); line-height:1.58;">${escapeHtml(t('essayDesc', lang))}</p>
        </div>
        <div>
          <div style="font-size:var(--fs-sm); font-weight:800; color:var(--ink-2); margin-bottom:7px;">${escapeHtml(t('essayScope', lang))}</div>
          <div class="scope-row">
            <button type="button" class="chip-btn ${essayScope === 'all' ? 'active' : ''}" data-scope="all">${escapeHtml(t('essayAll', lang, { n: monthNotes.length }))}</button>
            ${ROOMS.map((r) => `<button type="button" class="chip-btn ${essayScope === r.id ? 'active' : ''}" data-scope="${r.id}">${escapeHtml(getRoomText(r.id, lang).name)}</button>`).join('')}
          </div>
        </div>
        <div>
          <div style="font-size:var(--fs-sm); font-weight:800; color:var(--ink-2); margin-bottom:7px;">${escapeHtml(t('essayStyle', lang))}</div>
          <div class="mode-grid">
            <button type="button" class="mode-box ${essayMode === 'raw' ? 'active' : ''}" data-mode="raw">
              <strong>${escapeHtml(t('styleRaw', lang))}</strong><span>${escapeHtml(t('styleRawDesc', lang))}</span>
            </button>
            <button type="button" class="mode-box ${essayMode === 'story' ? 'active' : ''}" data-mode="story">
              <strong style="display:inline-flex; align-items:center; gap:5px;">${getIcon('spark')}<span>${escapeHtml(t('styleStory', lang))}</span></strong><span>${escapeHtml(t('styleStoryDesc', lang))}</span>
            </button>
          </div>
        </div>
        <button type="button" class="primary-btn" id="btn-open-sample-book">${getIcon('book')}<span>${escapeHtml(t('previewBookBtn', lang))}</span></button>
      </section>`;
  } else {
    const maxCount = Math.max(1, ...ROOMS.map((r) => topRoomInfo.counts[r.id] || 0));
    bodyHtml = `
      <section class="card">
        <div style="font-size:var(--fs-sm); font-weight:800; color:var(--muted);">${escapeHtml(t('reviewHouseTitle', lang, { month: monthLabel }))}</div>
        ${!monthNotes.length
          ? `<div style="margin-top:12px; text-align:center;">
               <div class="mascot-spot" style="background-position:${MASCOT_POS.thought};"></div>
               <div style="font-size:var(--fs-body); color:var(--muted);">${escapeHtml(t('reviewEmptyMonth', lang))}</div>
             </div>`
          : `
            <div style="font-size:19px; font-weight:800; margin-top:5px;">${escapeHtml(t('reviewTotal', lang, { n: monthNotes.length }))}</div>
            <div style="font-size:var(--fs-sm); color:var(--ink-2); margin-top:5px;">${escapeHtml(t('reviewTopRoom', lang, { room: topRt.full, c: topRoomInfo.count }))}</div>
            <div style="font-size:var(--fs-sm); color:var(--warm); font-weight:700; margin-top:7px; display:inline-flex; align-items:center; gap:6px;">${getIcon('gratitude')}<span>${escapeHtml(t('reviewGratitude', lang, { n: gratitudeCount, d: doneTodosCount }))}</span></div>
            <div style="display:flex; flex-direction:column; gap:9px; margin-top:14px;">
              ${ROOMS.map((r) => {
                const rt = getRoomText(r.id, lang);
                const cnt = topRoomInfo.counts[r.id] || 0;
                const pct = Math.round((cnt / maxCount) * 100);
                return `
                  <div style="display:grid; grid-template-columns:76px 1fr 28px; align-items:center; gap:8px; font-size:var(--fs-xs);">
                    <span style="font-weight:800; color:${r.color};">${r.floor}F ${escapeHtml(rt.short)}</span>
                    <div class="progress-track" style="margin:0;"><div class="progress-fill" style="width:${cnt ? Math.max(8, pct) : 0}%; background:${r.color};"></div></div>
                    <span style="text-align:right; color:var(--muted); font-weight:700;">${cnt}</span>
                  </div>`;
              }).join('')}
            </div>`}
      </section>
      <strong style="font-size:var(--fs-body); margin-top:2px; display:inline-flex; align-items:center; gap:6px;">${getIcon('highlight')}<span>${escapeHtml(t('reviewHighlights', lang))}</span></strong>
      ${!highlightNotes.length
        ? `<div class="empty-card">${escapeHtml(t('reviewHighlightsEmpty', lang)).replace(/\n/g, '<br/>')}</div>`
        : highlightNotes.map((item, idx) => `<div class="quote-card"><div class="quote-num">0${idx + 1}</div><div class="quote-txt">"${escapeHtml(item.content)}"</div></div>`).join('')}`;
  }

  container.innerHTML = `
    <div class="page-pad" style="padding-top:12px;">
      <section class="banner-card">
        <div class="banner-art-box">
          <img src="${ASSETS.rooftop}" alt="루프탑 전망대" class="banner-img" id="rooftop-banner-img" decoding="async" />
        </div>
        <div class="banner-meta">
          <h2>${escapeHtml(t('obsTitle', lang))}</h2>
          <p>${escapeHtml(t('obsSub', lang))}</p>
        </div>
      </section>

      <div class="month-nav">
        <button type="button" class="month-nav-btn" id="btn-prev-month" ${canPrevMonth ? '' : 'disabled'}>‹</button>
        <div class="month-nav-center">
          <span class="month-nav-label">${escapeHtml(monthLabel)}</span>
          <button type="button" class="month-all-pill ${monthKey === 'all' ? 'active' : ''}" id="btn-toggle-all-months">${escapeHtml(t('monthAllBtn', lang))}</button>
        </div>
        <button type="button" class="month-nav-btn" id="btn-next-month" ${canNextMonth ? '' : 'disabled'}>›</button>
      </div>

      <div class="subtab-bar">
        ${[
          { key: 'timeline', label: t('subTimeline', lang) },
          { key: 'album', label: t('subAlbum', lang) },
          { key: 'essay', label: t('subEssay', lang) },
          { key: 'review', label: t('subReview', lang) },
        ].map((tb) => `<button type="button" class="subtab-btn ${subTab === tb.key ? 'active' : ''}" data-subtab="${tb.key}">${escapeHtml(tb.label)}</button>`).join('')}
      </div>

      <div id="obs-body-slot" style="display:flex; flex-direction:column; gap:10px;">${bodyHtml}</div>
    </div>`;

  const bodySlot = container.querySelector('#obs-body-slot');
  container.querySelector('#rooftop-banner-img')?.addEventListener('error', (e) => e.target.classList.add('is-broken'));

  container.querySelector('#btn-prev-month')?.addEventListener('click', () => {
    if (canPrevMonth) { monthKey = months[monthIdx + 1]; renderObservatoryTab(container); }
  });
  container.querySelector('#btn-next-month')?.addEventListener('click', () => {
    if (canNextMonth) { monthKey = months[monthIdx - 1]; renderObservatoryTab(container); }
  });
  container.querySelector('#btn-toggle-all-months')?.addEventListener('click', () => {
    monthKey = monthKey === 'all' ? months[0] : 'all';
    renderObservatoryTab(container);
  });

  container.querySelectorAll('[data-subtab]').forEach((b) => b.addEventListener('click', () => { subTab = b.dataset.subtab; renderObservatoryTab(container); }));
  container.querySelectorAll('[data-scope]').forEach((b) => b.addEventListener('click', () => { essayScope = b.dataset.scope; renderObservatoryTab(container); }));
  container.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { essayMode = b.dataset.mode; renderObservatoryTab(container); }));

  bindNoteCardActions(bodySlot, null, lang);

  container.querySelector('#btn-open-sample-book')?.addEventListener('click', () => {
    openSampleBookModal(monthLabel, scopedNotes, scopedPhotos, topRoomInfo, lang);
  });
}
