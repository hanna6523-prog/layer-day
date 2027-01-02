import {
  ROOMS, ASSETS, ENTRY_TYPES, DEFAULT_HABITS, ICONS, renderMascot, getIcon,
  getRoomText, t, escapeHtml, formatDate, openModal, closeModal, showToast,
} from './config.js?v=53';
import {
  toIsoDate, parseIsoToTimestamp, getItemScheduleIso, getDdayInfo, isUpcomingSchedule,
  parseSmartInput, isLongText, extractKeywords,
} from './classifier.js?v=60';
import { matchHangul } from './hangul.js?v=51';
import { store, draftStorage, mediaStore, compressImageToBlob } from './storage.js?v=53';
import {
  MAX_PHOTOS, downloadScheduleIcs, renderPhotoStrip, renderTypePill, renderNoteCard,
  bindNoteCardActions, openEditNoteModal, hydrateMediaIn,
} from './noteUi.js?v=61';

const DAILY_CHECK_KEY = 'layer_day_daily_checks_v1';
const GOAL_FLAG_ICON = `<svg class="svg-ico goal-ico" viewBox="0 0 24 24" fill="none" stroke="#6B4E3D" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 21V3"/><path d="M5.5 4.2c3.2-1.5 6.1 1.1 9.8-.2 1.7-.6 3.1-.2 3.7.3v8.4c-1 .9-2.8 1.3-4.6.6-3-1-5.8 1-8.9.3V4.2Z" fill="#E79A74"/><path d="M2.8 21c2-1.7 5.4-1.7 7.4 0" fill="#9EC2A8"/></svg>`;

const draft = {
  text: draftStorage.load(),
  photoIds: [],
  recordDateIso: '',
  suggestedPhotoDateIso: '',
};

const expandedTodayIds = new Set();
let openRoomPickerId = null;

function getTodayIso() {
  return toIsoDate(Date.now());
}

function loadDailyChecks() {
  try {
    const raw = localStorage.getItem(DAILY_CHECK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (parsed && parsed.date === getTodayIso() && Array.isArray(parsed.items)) {
      return parsed.items;
    }
  } catch { /* ignore */ }
  return [];
}

function toggleDailyCheck(label) {
  const current = loadDailyChecks();
  const next = current.includes(label)
    ? current.filter((x) => x !== label)
    : [...current, label];
  try {
    localStorage.setItem(DAILY_CHECK_KEY, JSON.stringify({ date: getTodayIso(), items: next }));
  } catch { /* ignore */ }
  return next;
}

function getAutoCheckedHabits(notes, lang) {
  const todayIso = getTodayIso();
  const todayNotes = notes.filter((n) => toIsoDate(n.createdAt) === todayIso);
  const autoSet = new Set();
  const habits = DEFAULT_HABITS[lang] || DEFAULT_HABITS.ko;

  if (todayNotes.some((n) => n.entryType === 'gratitude') && habits[0]) autoSet.add(habits[0]);
  if (todayNotes.some((n) => n.roomId === 'study') && habits[1]) autoSet.add(habits[1]);
  return autoSet;
}

function getAllUpcomingSchedules(notes) {
  return notes
    .filter((item) => isUpcomingSchedule(item))
    .map((item) => ({ item, iso: getItemScheduleIso(item) }))
    .sort((a, b) => a.iso.localeCompare(b.iso) || a.item.createdAt - b.item.createdAt);
}

function getTodayNotes(notes) {
  const todayIso = getTodayIso();
  return notes
    .filter((n) => toIsoDate(n.createdAt) === todayIso)
    .sort((a, b) => b.createdAt - a.createdAt);
}

function getMoodKey() {
  const h = new Date().getHours();
  if (h < 12) return 'moodMorning';
  if (h < 18) return 'moodAfternoon';
  return 'moodEvening';
}

function formatShortKoDate(isoStr = '', lang = 'ko') {
  const m = String(isoStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const mo = Number(m[2]);
  const dy = Number(m[3]);
  return lang === 'en' ? `${mo}/${dy}` : `${mo}월 ${dy}일`;
}

function openCalendarModal(initialIso = '') {
  const todayIso = getTodayIso();
  let selectedIso = initialIso || todayIso;
  let [viewYear, viewMonth] = selectedIso.split('-').map(Number);

  function renderCal() {
    const { notes, lang } = store.getState();
    const schedMap = new Map();
    const noteMap = new Map();

    notes.forEach((item) => {
      const recIso = toIsoDate(item.createdAt);
      if (recIso) {
        if (!noteMap.has(recIso)) noteMap.set(recIso, []);
        noteMap.get(recIso).push(item);
      }
      if (item.entryType === 'schedule') {
        const sIso = getItemScheduleIso(item);
        if (sIso) {
          if (!schedMap.has(sIso)) schedMap.set(sIso, []);
          schedMap.get(sIso).push(item);
        }
      }
    });

    const firstDay = new Date(viewYear, viewMonth - 1, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth - 1, 0).getDate();

    const cells = [];
    for (let i = startWeekday - 1; i >= 0; i -= 1) {
      const d = new Date(viewYear, viewMonth - 2, prevMonthDays - i);
      cells.push({ iso: toIsoDate(d), day: d.getDate(), other: true });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        iso: `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        day: d,
        other: false,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - (startWeekday + daysInMonth) + 1;
      const d = new Date(viewYear, viewMonth, nextIdx);
      cells.push({ iso: toIsoDate(d), day: d.getDate(), other: true });
    }

    const selectedScheds = schedMap.get(selectedIso) || [];
    const selectedNotes = (noteMap.get(selectedIso) || [])
      .filter((n) => !selectedScheds.some((s) => s.id === n.id))
      .sort((a, b) => b.createdAt - a.createdAt);
    const upcoming = getAllUpcomingSchedules(notes);
    const weekdays = lang === 'en' ? ['S', 'M', 'T', 'W', 'T', 'F', 'S'] : ['일', '월', '화', '수', '목', '금', '토'];
    const monthTitle = lang === 'en' ? `${viewYear}.${String(viewMonth).padStart(2, '0')}` : `${viewYear}년 ${viewMonth}월`;

    const renderCalScheduleRow = (item, iso) => {
      const dday = getDdayInfo(iso);
      const urgent = dday.diffDays !== null && dday.diffDays >= 0 && dday.diffDays <= 3;
      return `
        <div class="cal-item-row">
          <div class="cal-item-top">
            <div class="pill-group">
              ${dday.label ? `<span class="dday-pill ${urgent ? 'urgent' : ''}">${escapeHtml(dday.label)}</span>` : ''}
              <button type="button" class="type-pill is-toggle" data-toggle-todo="${escapeHtml(item.id)}" style="background:${item.isDone ? '#EDF5EF' : '#EBF2FA'}; color:${item.isDone ? '#3D624E' : '#3F658B'};">
                <span>${escapeHtml(item.scheduledText || formatShortKoDate(iso, lang))}${item.isDone ? ' ✓' : ''}</span>
              </button>
            </div>
            <button type="button" class="cal-mini-ics" data-cal-ics="${escapeHtml(item.id)}">.ics</button>
          </div>
          <div class="note-body tappable ${item.isDone ? 'todo-text done' : ''}" data-edit="${escapeHtml(item.id)}" style="font-size:var(--fs-sm);">${escapeHtml(item.content)}</div>
        </div>`;
    };

    openModal(
      `<div class="sheet" style="height:86dvh;">
        <div class="sheet-head">
          <h3>${getIcon('schedule')}<span>${lang === 'en' ? 'Calendar & Schedules' : '일정 · 월간 달력'}</span></h3>
          <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
        </div>
        <div class="sheet-body" id="cal-sheet-body">
          <div class="cal-box">
            <div class="cal-nav">
              <span class="cal-nav-title">${escapeHtml(monthTitle)}</span>
              <div class="cal-nav-btns">
                <button type="button" class="cal-today-btn" id="btn-cal-today">${lang === 'en' ? 'Today' : '오늘'}</button>
                <button type="button" class="cal-nav-btn" id="btn-cal-prev" aria-label="이전 달">‹</button>
                <button type="button" class="cal-nav-btn" id="btn-cal-next" aria-label="다음 달">›</button>
              </div>
            </div>
            <div class="cal-weekdays">${weekdays.map((w) => `<span>${w}</span>`).join('')}</div>
            <div class="cal-grid">
              ${cells.map((c) => {
                const hasSched = schedMap.has(c.iso);
                const hasNote = noteMap.has(c.iso);
                const cls = [
                  'cal-cell',
                  c.other ? 'other-month' : '',
                  c.iso === todayIso ? 'is-today' : '',
                  c.iso === selectedIso ? 'selected' : '',
                ].filter(Boolean).join(' ');
                return `
                  <button type="button" class="${cls}" data-cal-day="${c.iso}">
                    <span>${c.day}</span>
                    <span class="cal-dots">
                      ${hasSched ? '<span class="cal-dot-sched"></span>' : ''}
                      ${hasNote ? '<span class="cal-dot-note"></span>' : ''}
                    </span>
                  </button>`;
              }).join('')}
            </div>
          </div>

          <div class="cal-section-head">
            <span>${escapeHtml(formatShortKoDate(selectedIso, lang))} ${lang === 'en' ? 'Records' : '일정 · 기록'}</span>
            <span style="font-size:12px; color:var(--muted);">${selectedScheds.length + selectedNotes.length}${lang === 'en' ? '' : '건'}</span>
          </div>

          ${selectedScheds.map((item) => renderCalScheduleRow(item, selectedIso)).join('')}
          ${selectedNotes.map((item) => renderNoteCard(item, lang, { compactPhotos: true })).join('')}
          ${!selectedScheds.length && !selectedNotes.length ? `<div class="empty-card" style="padding:16px;">${lang === 'en' ? 'No records on this day.' : '이 날에 남긴 일정이나 기록이 아직 없어요.'}</div>` : ''}

          ${upcoming.length ? `
            <div class="divider" style="margin:4px 0;"></div>
            <div class="cal-section-head">
              <span>${lang === 'en' ? 'Upcoming Schedules' : '다가오는 일정 모아보기'}</span>
              <span style="font-size:12px; color:var(--blue);">${upcoming.length}${lang === 'en' ? '' : '건'}</span>
            </div>
            ${upcoming.map((e) => renderCalScheduleRow(e.item, e.iso)).join('')}` : ''}
        </div>
      </div>`,
      {
        onMount(root) {
          const body = root.querySelector('#cal-sheet-body');
          bindNoteCardActions(body, renderCal, lang);

          root.querySelector('#btn-cal-prev')?.addEventListener('click', () => {
            viewMonth -= 1;
            if (viewMonth < 1) { viewMonth = 12; viewYear -= 1; }
            renderCal();
          });
          root.querySelector('#btn-cal-next')?.addEventListener('click', () => {
            viewMonth += 1;
            if (viewMonth > 12) { viewMonth = 1; viewYear += 1; }
            renderCal();
          });
          root.querySelector('#btn-cal-today')?.addEventListener('click', () => {
            selectedIso = todayIso;
            [viewYear, viewMonth] = todayIso.split('-').map(Number);
            renderCal();
          });
          root.querySelectorAll('[data-cal-day]').forEach((b) =>
            b.addEventListener('click', () => {
              selectedIso = b.dataset.calDay;
              [viewYear, viewMonth] = selectedIso.split('-').map(Number);
              renderCal();
            })
          );
          root.querySelectorAll('[data-cal-ics]').forEach((b) =>
            b.addEventListener('click', () => {
              const target = store.getState().notes.find((n) => n.id === b.dataset.calIcs);
              if (target) downloadScheduleIcs(target, lang);
            })
          );
        },
      }
    );
  }

  renderCal();
}

function openGoalSheet() {
  const { goals, notes, lang } = store.getState();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const habits = DEFAULT_HABITS[lang] || DEFAULT_HABITS.ko;
  const manualChecked = loadDailyChecks();
  const autoChecked = getAutoCheckedHabits(notes, lang);
  const totalCheckedCount = habits.filter((h) => manualChecked.includes(h) || autoChecked.has(h)).length;

  const quickCheckHtml = `
    <div class="card" style="display:flex; flex-direction:column; gap:8px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong style="font-size:var(--fs-sm); display:inline-flex; align-items:center; gap:6px;">
          ${getIcon('habit')}<span>${lang === 'en' ? "Today's Quick Check" : '오늘의 작은 체크'}</span>
        </strong>
        <span style="font-size:var(--fs-xs); font-weight:800; color:var(--sage);">${totalCheckedCount} / ${habits.length}</span>
      </div>
      <div style="font-size:12px; color:var(--muted);">
        ${lang === 'en' ? 'Gratitude & Study notes check off automatically.' : '감사·배움 기록을 남기면 자동으로 체크돼요.'}
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:6px;">
        ${habits.map((h) => {
          const isAuto = autoChecked.has(h);
          const on = isAuto || manualChecked.includes(h);
          return `
            <button type="button" class="habit-chip ${on ? 'active' : ''}" data-daily-check="${escapeHtml(h)}" data-is-auto="${isAuto ? '1' : '0'}">
              <span>${on ? '✓ ' : ''}${escapeHtml(h)}</span>
              ${isAuto ? `<span class="habit-auto-tag">${lang === 'en' ? 'Auto' : '자동'}</span>` : ''}
            </button>`;
        }).join('')}
      </div>
    </div>`;

  const goalsHtml = !goals.length
    ? `<div class="empty-card">${escapeHtml(t('goalEmpty', lang))}</div>`
    : goals.map((g) => {
        const rt = getRoomText(g.roomId, lang);
        const monthlyCount = notes.filter((n) => n.roomId === g.roomId && n.createdAt >= monthStart).length;
        const pct = Math.min(100, Math.round((monthlyCount / Math.max(1, g.targetPerMonth)) * 100));
        const goalTitle = lang === 'en' && g.titleEn ? g.titleEn : g.title;
        return `
          <div class="card">
            <div class="note-top" style="margin-bottom:6px;">
              <span class="room-pill" style="background:${rt.bg}; color:${rt.color};">${escapeHtml(t('goalLinked', lang, { room: rt.full }))}</span>
              <button type="button" class="close-btn" style="font-size:var(--fs-xs);" data-del-goal="${escapeHtml(g.id)}">${escapeHtml(t('delete', lang))}</button>
            </div>
            <strong style="font-size:var(--fs-body);">${escapeHtml(goalTitle)}</strong>
            <div style="font-size:var(--fs-xs); color:var(--muted); margin-top:4px;">${escapeHtml(t('goalProgress', lang, { c: monthlyCount, m: g.targetPerMonth, p: pct }))}</div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%; background:${rt.color};"></div></div>
          </div>`;
      }).join('');

  openModal(
    `<div class="sheet">
      <div class="sheet-head">
        <h3>${GOAL_FLAG_ICON}<span>${escapeHtml(t('goalTitle', lang))}</span></h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <div class="sheet-body">
        ${quickCheckHtml}
        ${goalsHtml}
        <div class="card" style="display:flex; flex-direction:column; gap:9px; background:#FAF5EE;">
          <strong style="font-size:var(--fs-sm);">${escapeHtml(t('goalAddTitle', lang))}</strong>
          <input type="text" id="new-goal-title" class="text-input" placeholder="${escapeHtml(t('goalPlaceholder', lang))}" />
          <select id="new-goal-room" class="text-input">
            ${ROOMS.map((r) => `<option value="${r.id}">${escapeHtml(getRoomText(r.id, lang).full)}</option>`).join('')}
          </select>
          <div style="font-size:var(--fs-xs); font-weight:700; color:var(--muted);">${escapeHtml(t('goalFreqLabel', lang))}</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="chip-btn" data-goal-preset="4">${escapeHtml(t('goalPreset1', lang))}</button>
            <button type="button" class="chip-btn" data-goal-preset="8">${escapeHtml(t('goalPreset2', lang))}</button>
            <button type="button" class="chip-btn" data-goal-preset="20">${escapeHtml(t('goalPreset3', lang))}</button>
          </div>
          <div class="unit-input-wrap" style="justify-content:center;">
            <span>${escapeHtml(t('goalUnitPrefix', lang))}</span>
            <input type="number" id="new-goal-target" value="8" min="1" max="100" />
            <span>${escapeHtml(t('goalUnitSuffix', lang))}</span>
          </div>
          <button type="button" class="primary-btn" id="btn-add-goal" style="height:46px;">${escapeHtml(t('goalAddBtn', lang))}</button>
        </div>
      </div>
    </div>`,
    {
      onMount(root) {
        root.querySelectorAll('[data-daily-check]').forEach((b) =>
          b.addEventListener('click', () => {
            if (b.dataset.isAuto === '1') {
              showToast(lang === 'en' ? 'Checked automatically from today’s note.' : '오늘 남긴 기록으로 자동 체크된 항목이에요.');
              return;
            }
            toggleDailyCheck(b.dataset.dailyCheck);
            openGoalSheet();
          })
        );
        const targetInput = root.querySelector('#new-goal-target');
        root.querySelectorAll('[data-goal-preset]').forEach((b) =>
          b.addEventListener('click', () => { if (targetInput) targetInput.value = b.dataset.goalPreset; })
        );
        root.querySelectorAll('[data-del-goal]').forEach((b) =>
          b.addEventListener('click', () => { store.deleteGoal(b.dataset.delGoal); openGoalSheet(); })
        );
        root.querySelector('#btn-add-goal')?.addEventListener('click', () => {
          const title = root.querySelector('#new-goal-title')?.value.trim();
          if (!title) { showToast(t('goalNeedText', lang)); return; }
          store.addGoal(title, root.querySelector('#new-goal-room')?.value || 'daily', targetInput?.value || 8);
          showToast(t('goalAdded', lang), { iconKey: 'spark' });
          openGoalSheet();
        });
      },
    }
  );
}

function openSearchSheet(initialQuery = '') {
  const { lang } = store.getState();
  let lastQuery = initialQuery;

  const buildList = (q) => {
    const { notes } = store.getState();
    const sorted = [...notes].sort((a, b) => b.createdAt - a.createdAt);
    const filtered = q.trim()
      ? sorted.filter((item) => {
          const rt = getRoomText(item.roomId, lang);
          const et = ENTRY_TYPES[item.entryType] || ENTRY_TYPES.note;
          return (
            matchHangul(item.content, q) ||
            matchHangul(rt.name, q) ||
            matchHangul(et[lang] || et.ko, q) ||
            matchHangul(item.scheduledText || '', q)
          );
        })
      : sorted.slice(0, 14);

    return filtered.length
      ? filtered.map((item) => renderNoteCard(item, lang, { compactPhotos: true })).join('')
      : `<div class="empty-card">${escapeHtml(t('searchEmpty', lang)).replace(/\n/g, '<br/>')}</div>`;
  };

  openModal(
    `<div class="sheet" style="height:82dvh;">
      <div class="sheet-head">
        <h3>${ICONS.search}<span>${escapeHtml(t('searchTitle', lang))}</span></h3>
        <button type="button" class="close-btn" data-close-modal>${escapeHtml(t('close', lang))}</button>
      </div>
      <input type="search" id="search-modal-input" class="text-input" value="${escapeHtml(initialQuery)}" placeholder="${escapeHtml(t('searchPlaceholder', lang))}" />
      <div class="sheet-body" id="search-results-box">${buildList(initialQuery)}</div>
    </div>`,
    {
      onMount(root) {
        const input = root.querySelector('#search-modal-input');
        const box = root.querySelector('#search-results-box');
        const rerender = () => {
          if (!box || !box.isConnected) {
            openSearchSheet(lastQuery);
            return;
          }
          lastQuery = input?.value || '';
          box.innerHTML = buildList(lastQuery);
          bindNoteCardActions(box, rerender, lang);
        };
        if (!initialQuery) input?.focus();
        bindNoteCardActions(box, rerender, lang);
        input?.addEventListener('input', rerender);
      },
    }
  );
}

function renderTodaySummaryInline(todayNotes, lang) {
  if (!todayNotes.length) return '';
  const counts = {};
  todayNotes.forEach((n) => { counts[n.roomId] = (counts[n.roomId] || 0) + 1; });
  const pills = ROOMS
    .filter((r) => counts[r.id])
    .map((r) => {
      const rt = getRoomText(r.id, lang);
      return `<span class="desk-summary-pill" style="background:${r.bg}; color:${r.color};">${escapeHtml(rt.short)} ${counts[r.id]}</span>`;
    });
  return pills.length ? `<div class="desk-summary-inline">${pills.join('')}</div>` : '';
}

function renderTodayCard(item, lang) {
  const rt = getRoomText(item.roomId, lang);
  const cls = ['gratitude', 'schedule', 'quote', 'idea'].includes(item.entryType) ? `type-${item.entryType}` : '';
  const pids = item.photoIds || [];
  const hasRealText = Boolean(item.content && item.content.trim() && item.content !== '사진 기록' && item.content !== 'Photo note');
  const longItem = hasRealText && isLongText(item.content);
  const isExpanded = expandedTodayIds.has(item.id);
  const keywords = longItem ? extractKeywords(item.content, 4) : [];
  const pickerOpen = openRoomPickerId === item.id;

  // 로비에서는 미니 썸네일 1줄로 간소화 표시
  const photosHtml = renderPhotoStrip(pids, { compact: true });

  let bodyHtml = '';
  if (item.entryType === 'todo') {
    bodyHtml = `
      <div class="todo-row">
        <button type="button" class="todo-check-btn" data-toggle-todo="${escapeHtml(item.id)}" aria-label="할 일 완료">
          <span class="todo-box ${item.isDone ? 'done' : ''}">${item.isDone ? '✓' : ''}</span>
        </button>
        <div class="note-body tappable todo-text ${item.isDone ? 'done' : ''} ${longItem && !isExpanded ? 'desk-clamp' : ''}" data-edit="${escapeHtml(item.id)}">${escapeHtml(item.content)}</div>
      </div>`;
  } else if (hasRealText || !pids.length) {
    const formatted = item.entryType === 'quote'
      ? `"${escapeHtml(item.content.replace(/^["“”'‘’]|["“”'‘’]$/g, ''))}"`
      : escapeHtml(item.content);
    bodyHtml = `<div class="note-body tappable ${item.entryType === 'quote' ? 'is-quote' : ''} ${item.entryType === 'schedule' && item.isDone ? 'todo-text done' : ''} ${longItem && !isExpanded ? 'desk-clamp' : ''}" data-edit="${escapeHtml(item.id)}">${formatted}</div>`;
  }

  const kwRowHtml = longItem
    ? `<div class="kw-row">
         ${keywords.map((k) => `<span class="kw-chip">#${escapeHtml(k)}</span>`).join('')}
         <button type="button" class="kw-toggle-btn" data-today-expand="${escapeHtml(item.id)}">
           ${escapeHtml(isExpanded ? t('deskFold', lang) : t('deskExpand', lang))}
         </button>
       </div>`
    : '';

  const pickerHtml = pickerOpen
    ? `<div class="room-row" style="margin-top:2px;">
         ${ROOMS.map((r) => {
           const rtxt = getRoomText(r.id, lang);
           const active = item.roomId === r.id;
           return `<button type="button" class="room-chip ${active ? 'active' : ''}" data-today-set-room="${escapeHtml(item.id)}" data-room="${r.id}" style="${active ? `background:${r.bg}; border-color:${r.color}; color:${r.color};` : ''}">${escapeHtml(rtxt.short)}</button>`;
         }).join('')}
       </div>`
    : '';

  return `
    <article class="card note-card ${cls}">
      <div class="note-top">
        <div class="pill-group">
          <button type="button" class="desk-room-btn" data-today-room-toggle="${escapeHtml(item.id)}" style="background:${rt.bg}; color:${rt.color};">
            <span>${escapeHtml(rt.full)}</span>
            <span style="font-size:10px; opacity:0.75;">▾</span>
          </button>
          ${renderTypePill(item, lang)}
        </div>
        <div class="note-top-right">
          <span class="note-date">${formatDate(item.createdAt, lang)}</span>
          <button type="button" class="card-edit-ico" data-edit="${escapeHtml(item.id)}" aria-label="편집">${getIcon('edit')}</button>
        </div>
      </div>
      ${pickerHtml}
      ${photosHtml}
      ${bodyHtml}
      ${kwRowHtml}
    </article>`;
}

export function renderMemoTab(container, { openSettings }) {
  const state = store.getState();
  const { lang, learnedMap, notes } = state;
  const todayIso = getTodayIso();
  if (!draft.recordDateIso) draft.recordDateIso = todayIso;

  const isPastDraft = draft.recordDateIso < todayIso;
  const todayNotes = getTodayNotes(notes);
  const upcoming = getAllUpcomingSchedules(notes);
  const nextSched = upcoming[0] || null;
  const nextDday = nextSched ? getDdayInfo(nextSched.iso) : null;
  const nextUrgent = nextDday && nextDday.diffDays !== null && nextDday.diffDays <= 3;

  const todayLabel = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR', {
    month: 'long', day: 'numeric', weekday: 'long',
  });

  const placeholderText = lang === 'en'
    ? 'Drop a quick line or photo.\nSorted straight into the right room.'
    : '지금 떠오른 한 줄이나 사진을 가볍게 남겨요.\n적으면 알맞은 방에 바로 정리돼요.';

  const sectionLabel = lang === 'en' ? "Today's Notes" : '오늘 남긴 기록';
  const dateBtnLabel = draft.recordDateIso === todayIso
    ? (lang === 'en' ? 'Today' : '오늘')
    : formatShortKoDate(draft.recordDateIso, lang);
  const saveBtnLabel = isPastDraft
    ? (lang === 'en' ? `Save (${formatShortKoDate(draft.recordDateIso, lang)})` : `${formatShortKoDate(draft.recordDateIso, lang)} 저장`)
    : (lang === 'en' ? 'Save' : '올리기');

  const rerenderKeepScroll = () => {
    const prev = container.scrollTop;
    renderMemoTab(container, { openSettings });
    container.scrollTop = prev;
  };

  container.innerHTML = `
    <header class="topbar">
      <div class="brand-wrap">
        <div class="brand-avatar-box"><img src="${ASSETS.icon}" alt="층층이" class="brand-avatar" id="brand-avatar-img" /></div>
        <div>
          <div class="brand-title">${escapeHtml(t('brand', lang))}</div>
          <div class="brand-sub">${escapeHtml(t('brandSub', lang))}</div>
        </div>
      </div>
      <div class="topbar-actions">
        <button type="button" class="goal-pill-btn" id="btn-open-goal">${GOAL_FLAG_ICON}<span>${escapeHtml(t('goalBtn', lang))}</span></button>
        <button type="button" class="icon-btn" id="btn-open-search" aria-label="검색">${ICONS.search}</button>
        <button type="button" class="icon-btn" id="btn-open-settings" aria-label="설정">${ICONS.settings}</button>
      </div>
    </header>

    <div class="page-pad">
      <div class="greeting-line">
        <button type="button" class="greeting-date-btn" id="btn-open-cal-date">
          ${getIcon('schedule')}
          <span>${escapeHtml(todayLabel)}</span>
        </button>
        <span class="greeting-mood">${escapeHtml(t(getMoodKey(), lang))}</span>
      </div>

      ${nextSched ? `
        <button type="button" class="status-strip" id="btn-open-upcoming">
          <span class="strip-main">
            <span class="dday-pill ${nextUrgent ? 'urgent' : ''}">${escapeHtml(nextDday.label)}</span>
            <span class="strip-text-ellipsis">${escapeHtml(nextSched.item.content)}</span>
            ${upcoming.length > 1 ? `<span class="strip-extra">${lang === 'en' ? `+${upcoming.length - 1}` : `외 ${upcoming.length - 1}건`}</span>` : ''}
          </span>
          <span style="font-size:18px; color:var(--muted);">›</span>
        </button>` : ''}

      <section class="canvas-card">
        <textarea id="lobby-textarea" class="memo-textarea" placeholder="${escapeHtml(placeholderText)}">${escapeHtml(draft.text)}</textarea>

        ${draft.suggestedPhotoDateIso && draft.suggestedPhotoDateIso !== draft.recordDateIso ? `
          <div class="photo-date-hint">
            <span>${lang === 'en'
              ? `Photo from ${formatShortKoDate(draft.suggestedPhotoDateIso, lang)}. Use this date?`
              : `사진 촬영일(${formatShortKoDate(draft.suggestedPhotoDateIso, lang)})로 기록할까요?`}</span>
            <span class="photo-date-hint-actions">
              <button type="button" class="hint-apply-btn" id="btn-apply-photo-date">${lang === 'en' ? 'Apply' : '적용'}</button>
              <button type="button" class="hint-dismiss-btn" id="btn-dismiss-photo-date" aria-label="닫기">✕</button>
            </span>
          </div>` : ''}

        ${draft.photoIds.length ? `
          <div class="attach-preview">
            ${draft.photoIds.map((pid, i) => `
              <div class="attach-thumb-wrap">
                <img data-media-id="${escapeHtml(pid)}" class="attach-thumb" alt="첨부 ${i + 1}" />
                <button type="button" class="attach-remove" data-rm-photo="${i}">✕</button>
              </div>`).join('')}
          </div>` : ''}

        <div class="action-row">
          <div class="left-tools">
            <label class="soft-tool-btn ${isPastDraft ? 'active' : ''}" for="lobby-date-input">
              ${getIcon('schedule')}
              <span>${escapeHtml(dateBtnLabel)}</span>
              <input type="date" id="lobby-date-input" class="date-input-hidden" value="${escapeHtml(draft.recordDateIso)}" />
            </label>
            <input type="file" id="lobby-photo-input" accept="image/*" multiple hidden />
            <button type="button" class="soft-tool-btn" id="btn-lobby-photo">
              ${getIcon('photo')}
              <span>${escapeHtml(t('toolPhoto', lang))}${draft.photoIds.length ? ` (${draft.photoIds.length})` : ''}</span>
            </button>
          </div>
          <button type="button" class="save-btn" id="btn-lobby-save">${escapeHtml(saveBtnLabel)}</button>
        </div>
      </section>

      <section class="desk-section" id="today-notes-section">
        <div class="desk-head">
          <span class="desk-title">
            <span>${escapeHtml(sectionLabel)}</span>
            <span class="desk-count-num">${todayNotes.length}</span>
          </span>
          ${renderTodaySummaryInline(todayNotes, lang)}
        </div>

        ${!todayNotes.length
          ? `<div class="desk-empty">${renderMascot('lobby')}${lang === 'en' ? 'Your notes for today will appear right here.' : '오늘 남긴 기록이 여기에 차곡차곡 쌓여요.'}</div>`
          : todayNotes.map((item) => renderTodayCard(item, lang)).join('')}
      </section>
    </div>

    <button type="button" class="fab-top-btn" id="btn-fab-top">↑ ${escapeHtml(lang === 'en' ? 'New Note' : '새 메모')}</button>
  `;

  hydrateMediaIn(container.querySelector('.canvas-card'));

  const textarea = container.querySelector('#lobby-textarea');
  const fabBtn = container.querySelector('#btn-fab-top');

  if (container._memoScrollHandler) {
    container.removeEventListener('scroll', container._memoScrollHandler);
  }
  const syncFab = () => {
    if (!fabBtn || !fabBtn.isConnected) return;
    fabBtn.classList.toggle('show', container.scrollTop > 160);
  };
  container._memoScrollHandler = syncFab;
  container.addEventListener('scroll', syncFab, { passive: true });
  syncFab();

  fabBtn?.addEventListener('click', () => {
    container.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => textarea?.focus(), 240);
  });

  container.querySelector('#brand-avatar-img')?.addEventListener('error', (e) => { e.target.parentElement.style.display = 'none'; });
  container.querySelector('#btn-open-goal')?.addEventListener('click', openGoalSheet);
  container.querySelector('#btn-open-search')?.addEventListener('click', () => openSearchSheet());
  container.querySelector('#btn-open-settings')?.addEventListener('click', openSettings);
  container.querySelector('#btn-open-cal-date')?.addEventListener('click', () => openCalendarModal(todayIso));
  container.querySelector('#btn-open-upcoming')?.addEventListener('click', () => openCalendarModal(nextSched ? nextSched.iso : todayIso));

  textarea?.addEventListener('input', (e) => {
    draft.text = e.target.value;
    draftStorage.save(draft.text);
  });

  container.querySelector('#lobby-date-input')?.addEventListener('change', (e) => {
    draft.recordDateIso = e.target.value || todayIso;
    draft.suggestedPhotoDateIso = '';
    rerenderKeepScroll();
  });

  container.querySelector('#btn-apply-photo-date')?.addEventListener('click', () => {
    if (draft.suggestedPhotoDateIso) {
      draft.recordDateIso = draft.suggestedPhotoDateIso;
      draft.suggestedPhotoDateIso = '';
      rerenderKeepScroll();
    }
  });
  container.querySelector('#btn-dismiss-photo-date')?.addEventListener('click', () => {
    draft.suggestedPhotoDateIso = '';
    rerenderKeepScroll();
  });

  const photoInput = container.querySelector('#lobby-photo-input');
  container.querySelector('#btn-lobby-photo')?.addEventListener('click', () => photoInput?.click());
  photoInput?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (!files.length) return;
    const remain = Math.max(0, MAX_PHOTOS - draft.photoIds.length);
    if (!remain) {
      showToast(lang === 'en' ? `Up to ${MAX_PHOTOS} photos per note.` : `사진은 한 번에 ${MAX_PHOTOS}장까지 담을 수 있어요.`);
      return;
    }

    const firstFile = files[0];
    if (firstFile && firstFile.lastModified && draft.recordDateIso === todayIso) {
      const fileIso = toIsoDate(firstFile.lastModified);
      if (fileIso && fileIso < todayIso) {
        draft.suggestedPhotoDateIso = fileIso;
      }
    }

    showToast(lang === 'en' ? 'Compressing photos...' : '사진을 가볍게 담는 중...', { iconKey: 'photo' });
    for (const file of files.slice(0, remain)) {
      try {
        const blob = await compressImageToBlob(file, 960, 0.72);
        const pid = await mediaStore.putBlob(blob);
        draft.photoIds.push(pid);
      } catch { /* skip */ }
    }
    rerenderKeepScroll();
  });

  container.querySelectorAll('[data-rm-photo]').forEach((b) =>
    b.addEventListener('click', async () => {
      const idx = Number(b.dataset.rmPhoto);
      const [removed] = draft.photoIds.splice(idx, 1);
      if (removed) await mediaStore.removeIds([removed]);
      rerenderKeepScroll();
    })
  );

  container.querySelector('#btn-lobby-save')?.addEventListener('click', () => {
    const trimmed = draft.text.trim();
    if (!trimmed && !draft.photoIds.length) {
      showToast(t('emptyInput', lang));
      textarea?.focus();
      return;
    }

    const recordIso = draft.recordDateIso || todayIso;
    const targetTs = recordIso === todayIso ? Date.now() : parseIsoToTimestamp(recordIso, Date.now());
    const attachIds = [...draft.photoIds];

    textarea?.blur();
    draft.text = '';
    draft.photoIds = [];
    draft.recordDateIso = todayIso;
    draft.suggestedPhotoDateIso = '';
    draftStorage.clear();

    // 글 없이 사진만 올릴 때: 같은 날짜에 기존 사진 전용 카드가 있으면 자동으로 이어 붙이기
    if (!trimmed && attachIds.length) {
      const sameDayPhotoCard = store.getState().notes.find(
        (n) =>
          toIsoDate(n.createdAt) === recordIso &&
          n.roomId === 'daily' &&
          (n.content === '사진 기록' || n.content === 'Photo note') &&
          (n.photoIds?.length || 0) < MAX_PHOTOS
      );

      if (sameDayPhotoCard) {
        const curPhotos = sameDayPhotoCard.photoIds || [];
        const space = Math.max(0, MAX_PHOTOS - curPhotos.length);
        const mergeIds = attachIds.slice(0, space);
        const overflowIds = attachIds.slice(space);

        store.updateNote(sameDayPhotoCard.id, { photoIds: [...curPhotos, ...mergeIds] });
        if (overflowIds.length) {
          const added = store.addNote({
            content: lang === 'en' ? 'Photo note' : '사진 기록',
            roomId: 'daily',
            photoIds: overflowIds,
            entryType: 'note',
            scheduledText: '',
            isDone: false,
          });
          if (added && added.id && recordIso !== todayIso) {
            store.updateNote(added.id, { createdAt: targetTs });
          }
        }
        showToast(
          lang === 'en'
            ? `Added ${attachIds.length} photo(s) to ${formatShortKoDate(recordIso, lang)}.`
            : `${formatShortKoDate(recordIso, lang)} 사진 카드에 ${attachIds.length}장을 이어 붙였어요.`,
          { iconKey: 'photo', duration: 2400 }
        );
        return;
      }
    }

    const parsedItems = trimmed
      ? parseSmartInput(trimmed, learnedMap, true, targetTs)
      : [{ content: lang === 'en' ? 'Photo note' : '사진 기록', roomId: 'daily', entryType: 'note', scheduledText: '', scheduledDate: '', isDone: false }];

    parsedItems.forEach((p, idx) => {
      const added = store.addNote({
        content: p.content,
        roomId: p.roomId,
        photoIds: idx === 0 ? attachIds : [],
        entryType: p.entryType,
        scheduledText: p.scheduledText,
        isDone: p.isDone,
      });
      if (added && added.id) {
        const extraPatch = {};
        if (recordIso !== todayIso) extraPatch.createdAt = targetTs;
        if (p.scheduledDate) extraPatch.scheduledDate = p.scheduledDate;
        if (Object.keys(extraPatch).length) store.updateNote(added.id, extraPatch);
      }
    });

    if (recordIso < todayIso) {
      showToast(
        lang === 'en'
          ? `Saved to ${formatShortKoDate(recordIso, lang)}.`
          : `${formatShortKoDate(recordIso, lang)} 기록으로 방에 저장했어요.`,
        { iconKey: 'lamp', duration: 2500 }
      );
    } else if (parsedItems.length === 1) {
      const rt = getRoomText(parsedItems[0].roomId, lang);
      showToast(t('savedReceiptOne', lang, { room: rt.full }), { iconKey: 'lamp', duration: 2200 });
    } else {
      showToast(
        lang === 'en' ? `Saved ${parsedItems.length} notes to rooms.` : `${parsedItems.length}건을 각 방에 바로 정리했어요.`,
        { iconKey: 'lamp', duration: 2400 }
      );
    }
  });

  const todaySlot = container.querySelector('#today-notes-section');
  bindNoteCardActions(todaySlot, null, lang);

  todaySlot?.querySelectorAll('[data-today-room-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.todayRoomToggle;
      openRoomPickerId = openRoomPickerId === id ? null : id;
      rerenderKeepScroll();
    })
  );
  todaySlot?.querySelectorAll('[data-today-set-room]').forEach((b) =>
    b.addEventListener('click', () => {
      textarea?.blur();
      openRoomPickerId = null;
      store.updateNote(b.dataset.todaySetRoom, { roomId: b.dataset.room });
    })
  );
  todaySlot?.querySelectorAll('[data-today-expand]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.todayExpand;
      if (expandedTodayIds.has(id)) expandedTodayIds.delete(id);
      else expandedTodayIds.add(id);
      rerenderKeepScroll();
    })
  );
}
