import {
  ROOMS, ROOM_FILTERS, ASSETS, MASCOT_POS, getIcon,
  getRoomText, t, escapeHtml, openModal, closeModal, showToast,
} from './config.js?v=53';
import { parseLine, toIsoDate } from './classifier.js?v=60';
import { store, mediaStore, compressImageToBlob } from './storage.js?v=53';
import { MAX_PHOTOS, renderNoteCard, bindNoteCardActions, hydrateMediaIn } from './noteUi.js?v=60';

let activeRoomId = null;
let activeFilter = 'all';

const FLOOR_ZONES = [
  { id: 'rooftop',  top: '11%', height: '12%' },
  { id: 'thought',  top: '24%', height: '13%' },
  { id: 'workshop', top: '38%', height: '14%' },
  { id: 'study',    top: '53%', height: '14%' },
  { id: 'talk',     top: '68%', height: '13%' },
  { id: 'daily',    top: '82%', height: '14%' },
];

export function isInRoomDetail() { return Boolean(activeRoomId); }
export function resetHouseView() { activeRoomId = null; activeFilter = 'all'; }

function openRoomWriteModal(roomId, presetText = '') {
  const { lang, learnedMap } = store.getState();
  const rt = getRoomText(roomId, lang);
  let textVal = presetText;
  let photoIds = [];

  function renderWrite() {
    openModal(
      `<div class="sheet">
        <div class="sheet-head">
          <h3><span>${escapeHtml(t('roomWriteTitle', lang, { room: rt.full }))}</span></h3>
          <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
        </div>
        <div class="sheet-body">
          <textarea id="room-quick-input" class="text-input" rows="4" placeholder="${escapeHtml(rt.sub)}..." style="line-height:1.65; min-height:96px;">${escapeHtml(textVal)}</textarea>
          ${photoIds.length ? `
            <div class="attach-preview">
              ${photoIds.map((pid, i) => `
                <div class="attach-thumb-wrap">
                  <img data-media-id="${escapeHtml(pid)}" class="attach-thumb" alt="첨부 ${i + 1}" />
                  <button type="button" class="attach-remove" data-rm-room-photo="${i}">✕</button>
                </div>`).join('')}
            </div>` : ''}
          <div class="action-row" style="border-top:none; padding-top:2px;">
            <input type="file" id="room-photo-input" accept="image/*" multiple hidden />
            <button type="button" class="soft-tool-btn" id="btn-room-photo">${getIcon('photo')}<span>${escapeHtml(t('toolPhoto', lang))} (${photoIds.length}/${MAX_PHOTOS})</span></button>
            <button type="button" class="save-btn" id="btn-room-quick-save">${escapeHtml(t('saveSimple', lang))}</button>
          </div>
        </div>
      </div>`,
      {
        onMount(root) {
          hydrateMediaIn(root);
          const input = root.querySelector('#room-quick-input');
          input?.focus();
          if (input && textVal) input.setSelectionRange(textVal.length, textVal.length);
          input?.addEventListener('input', (e) => { textVal = e.target.value; });

          const fileInput = root.querySelector('#room-photo-input');
          root.querySelector('#btn-room-photo')?.addEventListener('click', () => {
            if (photoIds.length >= MAX_PHOTOS) {
              showToast(lang === 'en' ? `Up to ${MAX_PHOTOS} photos per story.` : `사진은 최대 ${MAX_PHOTOS}장까지 담을 수 있어요.`);
              return;
            }
            fileInput?.click();
          });
          fileInput?.addEventListener('change', async (e) => {
            const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
            e.target.value = '';
            const remain = Math.max(0, MAX_PHOTOS - photoIds.length);
            for (const file of files.slice(0, remain)) {
              try {
                const blob = await compressImageToBlob(file, 960, 0.72);
                photoIds.push(await mediaStore.putBlob(blob));
              } catch { /* skip */ }
            }
            renderWrite();
          });

          root.querySelectorAll('[data-rm-room-photo]').forEach((b) =>
            b.addEventListener('click', async () => {
              const [removed] = photoIds.splice(Number(b.dataset.rmRoomPhoto), 1);
              if (removed) await mediaStore.removeIds([removed]);
              renderWrite();
            })
          );

          root.querySelector('#btn-room-quick-save')?.addEventListener('click', () => {
            const val = textVal.trim();
            if (!val && !photoIds.length) { showToast(t('emptyInput', lang)); return; }
            const parsed = parseLine(val || (lang === 'en' ? 'Photo note' : '사진 기록'), learnedMap);
            const added = store.addNote({
              content: parsed.content, roomId, photoIds,
              entryType: parsed.entryType, scheduledText: parsed.scheduledText, isDone: parsed.isDone,
            });
            if (added && added.id && parsed.scheduledDate) {
              store.updateNote(added.id, { scheduledDate: parsed.scheduledDate });
            }
            showToast(t('savedReceiptOne', lang, { room: rt.full }), { iconKey: 'lamp' });
            closeModal();
          });
        },
      }
    );
  }
  renderWrite();
}

function renderHouseOverview(container, navigate) {
  const { notes, deskNotes, lang } = store.getState();
  const todayIso = toIsoDate(Date.now());
  const combined = [...notes, ...deskNotes];

  const stats = {};
  ROOMS.forEach((r) => {
    const list = combined.filter((n) => n.roomId === r.id);
    stats[r.id] = {
      total: list.length,
      litToday: list.some((n) => toIsoDate(n.createdAt) === todayIso),
    };
  });

  container.innerHTML = `
    <div class="house-wrap">
      <div class="house-frame" id="house-frame">
        <div class="house-sky-header">
          <h1>${escapeHtml(t('houseTitle', lang))}</h1>
          <p>${escapeHtml(t('houseSub', lang))}</p>
        </div>
        <img src="${ASSETS.houseSection}" alt="우리 집 5층 단면도" class="house-img" id="house-section-img" decoding="async" />
        ${FLOOR_ZONES.map((z) => {
          const isRoof = z.id === 'rooftop';
          const stat = isRoof ? null : stats[z.id];
          const label = isRoof ? t('rooftopBadge', lang) : getRoomText(z.id, lang).full;
          return `
            <button type="button" class="floor-zone" data-floor="${z.id}" style="top:${z.top}; height:${z.height};">
              <span class="floor-badge ${stat?.litToday ? 'lit' : ''}">
                ${stat?.litToday ? getIcon('lamp') : ''}
                <span>${escapeHtml(label)}</span>
                ${stat ? `<span class="floor-count">${stat.total}</span>` : ''}
              </span>
            </button>`;
        }).join('')}
      </div>
    </div>`;

  const img = container.querySelector('#house-section-img');
  const frame = container.querySelector('#house-frame');
  const syncHouseRatio = () => {
    if (img && frame && img.naturalWidth > 0 && img.naturalHeight > 0) {
      frame.style.setProperty('--house-ar', String(img.naturalWidth / img.naturalHeight));
    }
  };
  if (img?.complete) syncHouseRatio();
  img?.addEventListener('load', syncHouseRatio);
  img?.addEventListener('error', () => { img.classList.add('is-broken'); frame?.classList.add('fallback-mode'); });

  container.querySelectorAll('[data-floor]').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.floor === 'rooftop') navigate('observatory');
      else { activeRoomId = b.dataset.floor; activeFilter = 'all'; navigate('house', { push: true }); }
    })
  );
}

function matchRoomFilter(note, filterKey) {
  if (filterKey === 'all') return true;
  if (filterKey === 'photo') return (note.photoIds?.length || 0) > 0;
  if (filterKey === 'highlight') return Boolean(note.isHighlight);
  return note.entryType === filterKey;
}

function renderRoomDetail(container, navigate) {
  const { notes, deskNotes, lang } = store.getState();
  const rt = getRoomText(activeRoomId, lang);
  const filters = ROOM_FILTERS[rt.id] || [{ key: 'all', icon: '', ko: '전체', en: 'All' }];

  const allEntries = [
    ...deskNotes.filter((n) => n.roomId === rt.id).map((item) => ({ item, isDesk: true })),
    ...notes.filter((n) => n.roomId === rt.id).map((item) => ({ item, isDesk: false })),
  ].sort((a, b) => b.item.createdAt - a.item.createdAt);

  const filtered = allEntries.filter(({ item }) => matchRoomFilter(item, activeFilter));
  const pinnedEntries = filtered.filter(({ item, isDesk }) => !isDesk && item.isPinned);
  const regularEntries = filtered.filter(({ item, isDesk }) => isDesk || !item.isPinned);
  const mascotPos = MASCOT_POS[rt.id] || MASCOT_POS.daily;

  let listContent = '';
  if (!allEntries.length) {
    listContent = `
      <div class="room-guide-card">
        <div class="mascot-spot" style="background-position:${mascotPos};" aria-hidden="true"></div>
        <div style="font-size:var(--fs-body); font-weight:700; color:var(--ink);">${escapeHtml(rt.guide)}</div>
        <div style="font-size:var(--fs-xs); color:var(--muted);">${escapeHtml(t('roomGuideTip', lang))}</div>
        <div class="guide-examples">
          ${rt.examples.map((ex) => `<button type="button" class="guide-ex-btn" data-try-ex="${escapeHtml(ex)}">“${escapeHtml(ex)}”</button>`).join('')}
        </div>
      </div>`;
  } else if (!filtered.length) {
    listContent = `<div class="empty-card">${escapeHtml(t('roomFilterEmpty', lang))}</div>`;
  } else {
    listContent = `
      ${pinnedEntries.length ? `
        <section class="pinned-section">
          <div class="pinned-label">${getIcon('pin')}<span>${escapeHtml(t('pinnedZoneLabel', lang))}</span></div>
          ${pinnedEntries.map(({ item }) => renderNoteCard(item, lang, { showRoomPill: false })).join('')}
        </section>` : ''}
      ${regularEntries.map(({ item, isDesk }) => renderNoteCard(item, lang, { showRoomPill: false, isDesk })).join('')}`;
  }

  container.innerHTML = `
    <header class="topbar" style="border-bottom:1px solid var(--border-soft); min-height:62px;">
      <button type="button" id="btn-back-house" style="font-size:var(--fs-sm); font-weight:800; color:var(--ink-2); padding:6px 10px 6px 0;">${escapeHtml(t('backHouse', lang))}</button>
      <strong style="font-size:var(--fs-body); letter-spacing:0.2px;">${escapeHtml(rt.full)}</strong>
      <button type="button" id="btn-room-add" style="background:var(--warm); color:#FFF; padding:8px 14px; border-radius:13px; font-size:var(--fs-xs); font-weight:800;">${escapeHtml(t('addMemo', lang))}</button>
    </header>

    <div class="page-pad" style="padding-top:12px;">
      <section class="banner-card">
        <div class="banner-art-box" style="background:${rt.bg};">
          <img src="${ASSETS.rooms[rt.id]}" alt="${escapeHtml(rt.name)}" class="banner-img" id="room-banner-img" decoding="async" />
        </div>
        <div class="banner-meta">
          <h2>${escapeHtml(rt.full)}</h2>
          <p>${escapeHtml(rt.sub)}</p>
        </div>
      </section>

      ${allEntries.length ? `
        <div class="filter-bar">
          <span class="filter-count">${escapeHtml(t('roomCount', lang, { n: filtered.length }))}</span>
          <div class="filter-chips">
            ${filters.map((f) => `<button type="button" class="chip-btn ${activeFilter === f.key ? 'active' : ''}" data-room-filter="${f.key}">${f.icon ? getIcon(f.icon) : ''}<span>${escapeHtml(f[lang] || f.ko)}</span></button>`).join('')}
          </div>
        </div>` : ''}

      <div id="room-notes-slot" style="display:flex; flex-direction:column; gap:10px;">${listContent}</div>
    </div>`;

  container.querySelector('#room-banner-img')?.addEventListener('error', (e) => e.target.classList.add('is-broken'));
  container.querySelector('#btn-back-house')?.addEventListener('click', () => { resetHouseView(); renderHouseTab(container, { navigate }); });
  container.querySelector('#btn-room-add')?.addEventListener('click', () => openRoomWriteModal(rt.id));
  container.querySelectorAll('[data-try-ex]').forEach((b) => b.addEventListener('click', () => openRoomWriteModal(rt.id, b.dataset.tryEx)));
  container.querySelectorAll('[data-room-filter]').forEach((b) => b.addEventListener('click', () => { activeFilter = b.dataset.roomFilter; renderHouseTab(container, { navigate }); }));

  bindNoteCardActions(container.querySelector('#room-notes-slot'), null, lang);
}

export function renderHouseTab(container, { navigate }) {
  if (activeRoomId) renderRoomDetail(container, navigate);
  else renderHouseOverview(container, navigate);
}
