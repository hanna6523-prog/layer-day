import {
  EMOTION_STAMPS, FLOORS, FLOOR_MAP, FLOOR_ORDER, FONT_OPTIONS,
  GOAL_BUCKET_TEMPLATES, HOBBY_LIST, HOME_TIP_CATS, HOUSE_MOODS, KID_PILLARS,
  READING_GENRES, ROUTINE_EXAMPLES, WISDOM_LOCATIONS, assetUrl, buildPreset,
  computePersonality, floorLabel
} from './config.js';
import { connectGcal, disconnectGcal, hasGcalToken, listCalendars } from './gcal.js';
import {
  addCustomQuote, addGoalPlanner, addGoalStep, addHomeTip, addMailboxLetter, addStudyPlan,
  addStudyTask, calcDDay, claimBox, clearAllRoomsDecor, countOpenedDays, currentUser,
  deleteCustomQuote, deleteGoalPlanner, deleteGoalStep, deleteHomeTip, deleteStudyPlan,
  deleteStudyTask, displayFloorNum, ensureDefaultRoutines, ensureDevotionRoutines, esc,
  genId, getAllExpenseCats, getDayRec, getHealthAxesStatus, getLocalDateStr,
  getPeriodReport, getUnlockStats, getYM, isFloorEnabled, persistLocal, resetAllData,
  resetDayRecord, rewardHabitAction, saveBook, saveConfig, saveGratitudeLine, saveNote,
  stepStudyRound, store, toggleGoalStep, toggleHomeTipFav, toggleStudyTask
} from './store.js';

export function openModal(id) { document.getElementById(id)?.classList.add('open'); }
export function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

function badgeImgHtml(f, size = 44) {
  return `
    <img src="${assetUrl(f.badge)}" style="width:${size}px;height:${size}px;border-radius:10px;object-fit:cover;flex-shrink:0;" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />
    <span style="display:none;width:${size}px;height:${size}px;align-items:center;justify-content:center;font-size:${Math.round(size * 0.72)}px;flex-shrink:0;">${f.icon}</span>`;
}

export function openGratitudeEditor(dateStr, onDone, toast) {
  const rec = getDayRec(dateStr);
  const ym = getYM(dateStr);
  const recent = Object.entries(store.daysByMonth?.[ym] || {})
    .filter(([ds, r]) => ds !== dateStr && (r?.gratitude || '').trim())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 3);

  document.getElementById('editorModalTitle').textContent = '💛 오늘 감사한 일 1줄';
  document.getElementById('editorBody').innerHTML = `
    <div class="form-group">
      <label>오늘 마음에 남은 고마운 순간 하나를 적어보세요</label>
      <textarea class="input" id="grModalInput" placeholder="예: 따뜻한 차 한 잔 마시며 잠깐 숨 고른 시간">${esc(rec.gratitude || '')}</textarea>
    </div>
    <button class="btn btn-primary" id="grModalSaveBtn" type="button">💛 저장하고 습관 완료 ✓</button>
    ${recent.length ? `
      <div class="form-group" style="margin-top:6px;">
        <label>이번 달 최근 감사 기록</label>
        <div class="list" style="gap:5px;">
          ${recent.map(([ds, r]) => `
            <div class="note-card" style="padding:7px 9px;">
              <div class="row-sub" style="margin:0 0 2px;font-size:0.74rem;">${ds}</div>
              <div style="font-size:0.86rem;">💛 ${esc(r.gratitude)}</div>
            </div>`).join('')}
        </div>
      </div>` : ''}`;

  const save = () => {
    const val = document.getElementById('grModalInput')?.value.trim() || '';
    if (!val) { if (toast) toast('감사한 일 한 줄을 적어보세요!'); return; }
    saveGratitudeLine(dateStr, val);
    closeModal('editorModal');
    if (toast) toast('오늘의 감사 1줄을 남기고 완료했어요! 💛');
    if (typeof onDone === 'function') onDone();
  };
  document.getElementById('grModalSaveBtn').onclick = save;
  openModal('editorModal');
  setTimeout(() => document.getElementById('grModalInput')?.focus(), 80);
}

export function openHomeTipsModal(onDone, toast) {
  const openCats = {};
  const body = document.getElementById('editorBody');
  document.getElementById('editorModalTitle').textContent = '💡 나만의 살림 · 정리 팁';

  function draw() {
    const allTips = store.homeTips || [];
    const favTips = allTips.filter(t => t.fav);
    const groups = [
      ...(favTips.length ? [{ id: 'fav', icon: '★', ko: '즐겨찾기 팁', items: favTips }] : []),
      ...HOME_TIP_CATS.map(c => ({ id: c.id, icon: c.icon, ko: c.ko, items: allTips.filter(t => t.cat === c.id) }))
    ];

    body.innerHTML = `
      <div class="inline-add">
        <select class="input" id="mTipCat" style="width:116px;flex-shrink:0;">
          ${HOME_TIP_CATS.map(c => `<option value="${c.id}">${c.icon} ${c.ko}</option>`).join('')}
        </select>
        <input class="input" id="mTipText" placeholder="나만의 청소·수납·살림 팁 적기" />
        <button class="btn btn-primary btn-sm" id="mTipAddBtn" type="button">추가</button>
      </div>
      <div class="list" style="gap:6px;">
        ${groups.map(g => {
          const isOpen = Boolean(openCats[g.id]);
          return `
            <div class="tip-acc-group">
              <button class="tip-acc-head" data-mtip-acc="${g.id}" type="button">
                <span>${g.icon} ${esc(g.ko)} <span class="pill pill-amber" style="margin-left:4px;padding:1px 6px;font-size:0.72rem;">${g.items.length}</span></span>
                <span style="font-size:0.76rem;color:var(--text-muted);">${isOpen ? '▲ 접기' : '▼ 펼치기'}</span>
              </button>
              ${isOpen ? `
                <div class="tip-acc-body">
                  ${g.items.length ? g.items.map(t => `
                    <div class="todo-row" style="background:var(--surface);">
                      <div class="row-main"><div class="row-title" style="font-size:0.84rem;">${esc(t.text)}</div></div>
                      <button class="btn btn-soft btn-sm" data-mtip-fav="${t.id}" type="button">${t.fav ? '★' : '☆'}</button>
                      <button class="btn btn-soft btn-sm" data-mtip-del="${t.id}" type="button">×</button>
                    </div>`).join('') : `<div class="empty">저장된 팁이 없어요.</div>`}
                </div>` : ''}
            </div>`;
        }).join('')}
      </div>`;

    body.querySelector('#mTipAddBtn')?.addEventListener('click', () => {
      const txt = body.querySelector('#mTipText')?.value.trim(); if (!txt) return;
      const cat = body.querySelector('#mTipCat').value;
      addHomeTip(cat, txt);
      openCats[cat] = true;
      rewardHabitAction({ floorId: '4F', kind: 'hometip' });
      if (toast) toast('살림 팁을 추가했어요! 💡');
      if (typeof onDone === 'function') onDone();
      draw();
    });
    body.querySelectorAll('[data-mtip-acc]').forEach(b => b.onclick = () => {
      const id = b.dataset.mtipAcc;
      openCats[id] = !openCats[id];
      draw();
    });
    body.querySelectorAll('[data-mtip-fav]').forEach(b => b.onclick = () => { toggleHomeTipFav(b.dataset.mtipFav); draw(); });
    body.querySelectorAll('[data-mtip-del]').forEach(b => b.onclick = () => { deleteHomeTip(b.dataset.mtipDel); draw(); });
  }

  draw();
  openModal('editorModal');
}

export function openGiftModal(dateStr, onRefresh, toast) {
  const titleEl = document.getElementById('rewardModalTitle');
  const body = document.getElementById('rewardBody');
  if (!body) return;

  let lastResultHtml = '';

  function draw() {
    const rec = getDayRec(dateStr);
    const axes = getHealthAxesStatus(dateStr);
    const d = store.decor;
    const opened = countOpenedDays(getYM(dateStr));
    const hasWord = Boolean((rec.wordOfDay || '').trim());

    const boxes = [
      { tier: 1, title: '1단계 선물', cond: '하루 티켓 또는 건강 1축', ok: hasWord || axes.count >= 1 },
      { tier: 2, title: '2단계 선물', cond: '몸·마음·쉼 중 2축 완료', ok: axes.count >= 2 },
      { tier: 3, title: '3단계 선물', cond: '몸·마음·쉼 3축 모두 완료', ok: axes.count >= 3 }
    ];

    titleEl.textContent = '🎁 오늘의 건강 선물';
    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;background:var(--surface-soft);padding:8px 11px;border-radius:12px;">
        <span class="pill pill-amber">🪟 이번 달 불 켜진 날 ${opened}일</span>
        <span style="font-size:0.82rem;font-weight:800;">
          🏃몸${axes.body ? '✓' : '·'} · 🩷마음${axes.mind ? '✓' : '·'} · 🌙쉼${axes.rest ? '✓' : '·'}
        </span>
      </div>

      ${lastResultHtml}

      <div class="list">
        ${boxes.map(b => {
          const claimed = Boolean(d.claimedBoxes[`${dateStr}:box${b.tier}`]);
          const ready = !claimed && b.ok;
          const file = claimed ? 'icon_gift_open.png' : 'icon_gift.png';
          return `
            <div class="todo-row" style="${ready ? 'border:1.5px solid var(--amber);background:var(--amber-soft);' : (claimed ? 'background:var(--leaf-soft);border-color:var(--leaf-border);' : '')}">
              <img src="${assetUrl(file)}" style="width:46px;height:46px;object-fit:contain;" alt="" onerror="this.style.display='none';" />
              <div class="row-main">
                <div class="row-title">${b.title}</div>
                <div class="row-sub">${b.cond}</div>
              </div>
              ${claimed
                ? `<span class="pill pill-accent">받음 ✓</span>`
                : (ready
                  ? `<button class="btn btn-primary btn-sm sparkle-btn" data-modal-claim="${b.tier}" type="button">열어보기</button>`
                  : `<span class="pill">미달성</span>`)}
            </div>`;
        }).join('')}
      </div>`;

    body.querySelectorAll('[data-modal-claim]').forEach(btn => {
      btn.onclick = () => {
        const res = claimBox(dateStr, Number(btn.dataset.modalClaim));
        if (res) {
          lastResultHtml = res.type === 'item'
            ? `<div class="card soft-green" style="margin:0;text-align:center;">
                 <img style="width:108px;height:108px;object-fit:contain;margin:0 auto;" src="${assetUrl(res.item.file)}" onerror="this.style.display='none';" />
                 <div style="font-weight:900;font-size:1rem;margin-top:4px;">🎉 ${esc(res.item.ko)} 획득!</div>
                 <div class="row-sub">[꾸미기 → 내 아이템함]에서 방에 놓아보세요.</div>
               </div>`
            : `<div class="card soft-green" style="margin:0;text-align:center;">
                 <div style="font-weight:900;font-size:1rem;">🎉 ✦ +${res.coins} 코인 · 💧 +1 물방울!</div>
               </div>`;
          if (toast) toast('오늘의 선물을 받았어요! 🎁');
          if (typeof onRefresh === 'function') onRefresh();
          draw();
        }
      };
    });
  }

  draw();
  openModal('rewardModal');
}

export function openResourceGuideModal() {
  const st = getUnlockStats();
  document.getElementById('guideModalTitle').textContent = '💡 코인 · 물방울 · 씨앗 사용법';
  document.getElementById('guideBody').innerHTML = `
    <div class="modal-hero-banner">
      <img class="mascot-pop" src="${assetUrl('mascot_cheung_cheer.png')}" alt="층층이" onerror="this.style.display='none';" />
      <div class="hero-copy">매일 습관을 체크하면 3가지 선물이 쌓여요! 모은 선물로 실내를 꾸미고 옥상 정원을 키워봐요.</div>
    </div>

    <div class="list">
      <div class="card" style="margin:0;">
        <div class="card-title">✦ 별빛 코인 (보유 ${store.decor.coins || 0})</div>
        <div class="row-sub" style="margin-top:4px;"><b>어디서 얻나요?</b> 모든 층 습관 체크, 오늘의 선물, 옥상 꽃·채소 수확(+20✦) & 새 모이(+10✦)</div>
        <div class="row-sub" style="margin-top:3px;"><b>어디에 쓰나요?</b> [꾸미기 → 상점 열기]에서 실내 가구·소품·반려동물 열기</div>
      </div>

      <div class="card" style="margin:0;">
        <div class="card-title">💧 물방울 (보유 ${store.decor.waterDrops || 0})</div>
        <div class="row-sub" style="margin-top:4px;"><b>어디서 얻나요?</b> 3F 건강방(틈새 운동·식단) 체크(+2💧), 2F 마음방·B1 밤 쉼터 체크(+1💧)</div>
        <div class="row-sub" style="margin-top:3px;"><b>어디에 쓰나요?</b> 실내 화분 성장 & RF 옥상 5칸 화분 물 주기</div>
      </div>

      <div class="card" style="margin:0;">
        <div class="card-title">🌱 씨앗 (보유 ${store.decor.seeds || 0})</div>
        <div class="row-sub" style="margin-top:4px;"><b>어디서 얻나요?</b> 살림·아이·알뜰·공부·취미방 습관 체크(+1🌱)</div>
        <div class="row-sub" style="margin-top:3px;"><b>어디에 쓰나요?</b> RF 옥상 정원에서 <b>[새 모이 주기]</b> → 새 친구 방문 & +10✦ 보너스!</div>
      </div>

      <div class="card soft-green" style="margin:0;">
        <div class="card-title">🔒 잠긴 아이템 해금 진척도</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
          <span class="pill pill-amber">🪟 불 켜진 날 ${st.days}일</span>
          <span class="pill pill-blue">💧 물 주기 ${st.water}회</span>
          <span class="pill pill-accent">✓ 습관 체크 ${st.habits}회</span>
          <span class="pill">🐦 새 방문 ${st.birds}회</span>
        </div>
      </div>
    </div>
    <button class="btn btn-primary" id="closeResGuideBtn" type="button">알겠어요!</button>`;
  document.getElementById('closeResGuideBtn').onclick = () => closeModal('guideModal');
  openModal('guideModal');
}

export function renderElevatorModal(ctx, onGoFloor) {
  const body = document.getElementById('elevatorBody');
  const enabled = FLOOR_ORDER.filter(isFloorEnabled);
  body.innerHTML = `
    <div class="modal-hero-banner" style="background:var(--surface-soft);">
      <img class="mascot-pop" src="${assetUrl('mascot_cheung_elev.png')}" alt="층층이" onerror="this.style.display='none';" />
      <div class="hero-copy">가고 싶은 층을 톡 누르면 엘리베이터로 바로 이동해요!</div>
    </div>
    <div class="elev-grid">
      ${enabled.map(id => {
        const f = FLOOR_MAP[id];
        const dNum = displayFloorNum(id);
        const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
        return `
          <button class="elev-btn ${ctx.floor === id ? 'active' : ''}" data-elev-go="${id}" type="button">
            <div style="display:flex;align-items:center;gap:8px;font-weight:900;font-size:0.92rem;">
              ${badgeImgHtml(f, 46)}
              <span>${dNum} ${esc(lbl.name)}</span>
            </div>
            <div class="row-sub">${esc(lbl.desc)}</div>
          </button>`;
      }).join('')}
    </div>`;
  body.querySelectorAll('[data-elev-go]').forEach(btn => {
    btn.onclick = () => { closeModal('elevatorModal'); onGoFloor(btn.dataset.elevGo); };
  });
  openModal('elevatorModal');
}

export function openGuideModal(ctx, onGoFloor, onOpenPlanners) {
  const guideOrder = { '1F': 1, '2F': 2, '3F': 3, '4F': 4, '9F': 5, '7F': 6, '5F': 7, '8F': 8, 'B1': 9, 'RF': 10 };
  const enabled = FLOOR_ORDER.filter(isFloorEnabled).sort((a, b) => (guideOrder[a] || 99) - (guideOrder[b] || 99));
  let showAllGuide = false;
  document.getElementById('guideModalTitle').textContent = '🗺️ 우리 집 층별 안내도';
  const body = document.getElementById('guideBody');

  function draw() {
    const vis = showAllGuide ? enabled : enabled.slice(0, 3);
    const hideCnt = Math.max(0, enabled.length - vis.length);
    body.innerHTML = `
      <div class="modal-hero-banner">
        <img class="mascot-pop" src="${assetUrl('mascot_cheung_wink.png')}" alt="층층이" onerror="this.style.display='none';" />
        <div class="hero-copy">건강한 습관은 <b>3F 건강방 → B1 밤 쉼터 → 2F 마음방</b> 순으로 불을 켜면 가장 오래 가요!</div>
      </div>
      <div class="grid-2">
        <button class="btn btn-primary btn-sm" id="guideToPlannerBtn" type="button">🧭 목표 · 학습 플래너</button>
        <button class="btn btn-soft btn-sm" id="guideToResBtn" type="button">💡 코인·물·씨앗 안내</button>
      </div>
      <div class="list">
        ${vis.map(id => {
          const f = FLOOR_MAP[id];
          const dNum = displayFloorNum(id);
          const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
          return `
            <div class="todo-row">
              ${badgeImgHtml(f, 44)}
              <div class="row-main"><div class="row-title">${dNum} ${esc(lbl.name)}</div><div class="row-sub">${esc(f.tipKo)}</div></div>
              <button class="btn btn-soft btn-sm" data-guide-go="${id}" type="button">이동</button>
            </div>`;
        }).join('')}
      </div>
      ${enabled.length > 3 ? `
        <button class="expand-toggle-btn" id="guideToggleAllBtn" type="button">
          ${showAllGuide ? '▲ 1·2·3층만 간단히 보기' : `▼ 나머지 층 안내 더 보기 (+${hideCnt}개)`}
        </button>` : ''}`;

    document.getElementById('guideToPlannerBtn').onclick = () => {
      closeModal('guideModal');
      if (typeof onOpenPlanners === 'function') onOpenPlanners('goal');
    };
    document.getElementById('guideToResBtn').onclick = () => openResourceGuideModal();
    document.getElementById('guideToggleAllBtn')?.addEventListener('click', () => { showAllGuide = !showAllGuide; draw(); });
    body.querySelectorAll('[data-guide-go]').forEach(b => {
      b.onclick = () => { closeModal('guideModal'); onGoFloor(b.dataset.guideGo); };
    });
  }

  draw();
  openModal('guideModal');
}

export function openFloorTutorial(floorId) {
  const f = FLOOR_MAP[floorId];
  if (!f || store.config.seenGuides?.[floorId]) return;
  const dNum = displayFloorNum(floorId);
  document.getElementById('guideModalTitle').textContent = `${dNum} ${f.ko} 안내`;
  const body = document.getElementById('guideBody');
  body.innerHTML = `
    <div class="modal-hero-banner">
      <img class="mascot-pop" src="${assetUrl('mascot_cheung_elev.png')}" alt="층층이" onerror="this.style.display='none';" />
      <div class="hero-copy">${f.icon} ${esc(f.ko)}에 잘 왔어!<div class="row-sub" style="margin-top:3px;font-weight:600;">${esc(f.tipKo)}</div></div>
    </div>
    <div class="card soft-green" style="margin:0;">
      <div style="font-size:0.9rem;"><b>① 오늘 딱 이것만:</b> ${esc(f.actKo)}</div>
      <div style="font-size:0.9rem;margin-top:4px;"><b>② 지키면 받는 선물:</b> ${esc(f.rewKo)}</div>
    </div>
    <button class="btn btn-primary" id="ackFloorTutBtn" type="button">알겠어요, 시작할게요!</button>`;
  document.getElementById('ackFloorTutBtn').onclick = () => {
    store.config.seenGuides = { ...(store.config.seenGuides || {}), [floorId]: true };
    saveConfig(); closeModal('guideModal');
  };
  openModal('guideModal');
}

export function openPlannerHubModal(initialTab = 'goal', onRefresh, toast) {
  let tab = initialTab === 'study' ? 'study' : 'goal';
  let showAllGoals = false;
  let showAllStudies = false;
  const body = document.getElementById('editorBody');

  function draw() {
    document.getElementById('editorModalTitle').textContent = '🧭 목표 · 학습 플래너';
    const tabsHtml = `
      <div class="seg">
        <button class="seg-btn ${tab === 'goal' ? 'active' : ''}" data-ptab="goal" type="button">🌟 목표 · 버킷</button>
        <button class="seg-btn ${tab === 'study' ? 'active' : ''}" data-ptab="study" type="button">📚 학습 플래너</button>
      </div>`;

    if (tab === 'goal') {
      const list = store.goalPlanners || [];
      const visList = showAllGoals ? list : list.slice(0, 2);
      const hideCnt = Math.max(0, list.length - visList.length);
      body.innerHTML = `${tabsHtml}
        <div class="card soft-green" style="margin:0;">
          <div class="card-title" style="margin-bottom:6px;">🌟 버킷리스트 · 여행 · 목표 단계별로 세우기</div>
          <div class="chip-bar" style="margin-bottom:8px;">
            ${GOAL_BUCKET_TEMPLATES.map(t => `<button class="chip" data-pick-gtpl="${esc(t.cat)}||${esc(t.title)}" type="button">+ ${esc(t.title)}</button>`).join('')}
          </div>
          <div class="sp-form" style="margin-bottom:0;">
            <div class="inline-add">
              <select class="input" id="gpCatIn" style="width:112px;flex-shrink:0;">
                <option value="버킷리스트">버킷리스트</option>
                <option value="여행">여행</option>
                <option value="성장 목표">성장 목표</option>
                <option value="프로젝트">프로젝트</option>
                <option value="자유">자유</option>
              </select>
              <input class="input" id="gpTitleIn" placeholder="이루고 싶은 목표·여행·버킷리스트 적기" />
            </div>
            <div class="sp-form-row">
              <label class="sp-mini-field"><span>📅 목표일</span><input id="gpDateIn" type="date" /></label>
              <button class="btn btn-primary btn-sm" style="margin-left:auto;" id="addGoalBtn" type="button">+ 목표 추가</button>
            </div>
          </div>
        </div>

        <div class="list">
          ${visList.length ? visList.map(g => {
            const done = (g.steps || []).filter(s => s.done).length;
            const total = (g.steps || []).length || 1;
            const pct = Math.round((done / total) * 100);
            const dd = calcDDay(g.targetDate);
            return `
              <div class="study-plan-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <div style="font-weight:900;">
                    <span class="pill pill-amber" style="margin-right:4px;">${esc(g.cat)}</span>${esc(g.title)}
                    ${dd ? `<span class="dday-badge" style="margin-left:4px;">${dd}</span>` : ''}
                  </div>
                  <div style="display:flex;gap:5px;align-items:center;">
                    <span class="pill pill-accent">${done}/${total} (${pct}%)</span>
                    <button class="btn btn-soft btn-sm" style="padding:3px 7px;" data-del-gp="${g.id}" type="button">×</button>
                  </div>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
                <div class="list" style="gap:4px;">
                  ${(g.steps || []).map(st => `
                    <div class="milestone-row ${st.done ? 'done' : ''}">
                      <button class="status-box" style="width:26px;height:26px;border-radius:7px;font-size:0.82rem;${st.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-toggle-gstep="${g.id}:${st.id}" type="button">${st.done ? '✓' : ''}</button>
                      <div class="row-main"><div class="row-title" style="font-size:0.86rem;">${esc(st.text)}</div></div>
                      <button class="btn btn-soft btn-sm" style="padding:2px 6px;" data-del-gstep="${g.id}:${st.id}" type="button">×</button>
                    </div>`).join('')}
                </div>
                <div class="inline-add">
                  <input class="input" data-gstep-in="${g.id}" style="padding:6px 9px;font-size:0.84rem;" placeholder="세부 실행 단계를 계속 추가하기" />
                  <button class="btn btn-soft btn-sm" data-add-gstep="${g.id}" type="button">+ 단계</button>
                </div>
              </div>`;
          }).join('') : `<div class="empty">위 추천 칩을 누르거나 나만의 목표·여행 계획을 적어 단계별로 챙겨 보세요.</div>`}
        </div>
        ${list.length > 2 ? `
          <button class="expand-toggle-btn" id="toggleAllGoalsBtn" type="button">
            ${showAllGoals ? '▲ 2개만 간단히 보기' : `▼ 나머지 목표 더 보기 (+${hideCnt}개)`}
          </button>` : ''}`;
    } else {
      const owners = [{ id: 'self', name: '나 (공부·시험)' }, ...(store.config.children || []).map(c => ({ id: c.id, name: `아이 · ${c.name}` }))];
      const plans = store.studyPlans || [];
      const visPlans = showAllStudies ? plans : plans.slice(0, 2);
      const hideCnt = Math.max(0, plans.length - visPlans.length);
      body.innerHTML = `${tabsHtml}
        <div class="card soft-green" style="margin:0;">
          <div class="card-title" style="margin-bottom:6px;">📚 나 & 아이들 학습 플래너 한곳에서 추가</div>
          <div class="sp-form" style="margin-bottom:0;">
            <div class="grid-2">
              <select class="input" id="msOwnerIn">
                ${owners.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}
              </select>
              <input class="input" id="msSubIn" placeholder="과목·교재 (예: 영어 회화, 자격증, 수학)" />
            </div>
            <div class="sp-form-row">
              <label class="sp-mini-field"><span>📅 목표일</span><input id="msDateIn" type="date" /></label>
              <label class="sp-mini-field"><span>🔁 목표 회독</span><input id="msRoundsIn" type="number" min="1" max="20" value="3" /><span>회</span></label>
              <button class="btn btn-primary btn-sm" style="margin-left:auto;" id="msAddBtn" type="button">+ 과목 추가</button>
            </div>
          </div>
        </div>
        <div class="list">
          ${visPlans.length ? visPlans.map(p => {
            const ownerName = owners.find(o => o.id === p.ownerId)?.name || '나';
            const dd = calcDDay(p.examDate);
            const pct = Math.round(((p.doneRounds || 0) / Math.max(1, p.targetRounds || 1)) * 100);
            return `
              <div class="study-plan-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <div style="font-weight:900;"><span class="pill pill-blue" style="margin-right:4px;">${esc(ownerName)}</span>${esc(p.subject)} ${dd ? `<span class="dday-badge">${dd}</span>` : ''}</div>
                  <div style="display:flex;gap:5px;">
                    <button class="btn btn-primary btn-sm" style="padding:3px 8px;" data-m-step-round="${p.id}" type="button">${p.doneRounds}/${p.targetRounds}회독 +1</button>
                    <button class="btn btn-soft btn-sm" style="padding:3px 7px;" data-m-del-sp="${p.id}" type="button">×</button>
                  </div>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
                <div class="list" style="gap:4px;">
                  ${(p.tasks || []).map(t => `
                    <div class="milestone-row ${t.done ? 'done' : ''}">
                      <button class="status-box" style="width:26px;height:26px;border-radius:7px;font-size:0.82rem;${t.done ? 'background:var(--primary-btn);border-color:var(--primary-btn);color:#fff;' : ''}" data-m-toggle-st="${p.id}:${t.id}" type="button">${t.done ? '✓' : ''}</button>
                      <div class="row-main"><div class="row-title" style="font-size:0.86rem;">${esc(t.text)}</div></div>
                      <button class="btn btn-soft btn-sm" style="padding:2px 6px;" data-m-del-st="${p.id}:${t.id}" type="button">×</button>
                    </div>`).join('')}
                </div>
                <div class="inline-add">
                  <input class="input" data-m-st-in="${p.id}" style="padding:6px 9px;font-size:0.84rem;" placeholder="세부 공부 항목 추가" />
                  <button class="btn btn-soft btn-sm" data-m-add-st="${p.id}" type="button">+ 할 일</button>
                </div>
              </div>`;
          }).join('') : `<div class="empty">위에서 나 또는 아이의 학습 과목을 추가해 보세요. (공부방·아이방과 실시간 연동돼요!)</div>`}
        </div>
        ${plans.length > 2 ? `
          <button class="expand-toggle-btn" id="toggleAllStudiesBtn" type="button">
            ${showAllStudies ? '▲ 2개만 간단히 보기' : `▼ 나머지 과목 더 보기 (+${hideCnt}개)`}
          </button>` : ''}`;
    }

    body.querySelectorAll('[data-ptab]').forEach(b => b.onclick = () => { tab = b.dataset.ptab; draw(); });
    body.querySelector('#toggleAllGoalsBtn')?.addEventListener('click', () => { showAllGoals = !showAllGoals; draw(); });
    body.querySelector('#toggleAllStudiesBtn')?.addEventListener('click', () => { showAllStudies = !showAllStudies; draw(); });

    body.querySelectorAll('[data-pick-gtpl]').forEach(b => b.onclick = () => {
      const [cat, title] = b.dataset.pickGtpl.split('||');
      addGoalPlanner({ cat, title });
      if (toast) toast('목표 플래너가 추가되었어요!');
      onRefresh(); draw();
    });
    body.querySelector('#addGoalBtn')?.addEventListener('click', () => {
      const title = body.querySelector('#gpTitleIn').value.trim(); if (!title) return;
      addGoalPlanner({
        cat: body.querySelector('#gpCatIn').value,
        title,
        targetDate: body.querySelector('#gpDateIn')?.value || ''
      });
      if (toast) toast('새 목표를 추가했어요!');
      onRefresh(); draw();
    });
    body.querySelectorAll('[data-toggle-gstep]').forEach(b => b.onclick = () => { const [gid, sid] = b.dataset.toggleGstep.split(':'); toggleGoalStep(gid, sid); onRefresh(); draw(); });
    body.querySelectorAll('[data-del-gstep]').forEach(b => b.onclick = () => { const [gid, sid] = b.dataset.delGstep.split(':'); deleteGoalStep(gid, sid); onRefresh(); draw(); });
    body.querySelectorAll('[data-add-gstep]').forEach(b => b.onclick = () => {
      const gid = b.dataset.addGstep;
      const v = body.querySelector(`[data-gstep-in="${gid}"]`)?.value || '';
      if (!v.trim()) return;
      addGoalStep(gid, v); onRefresh(); draw();
    });
    body.querySelectorAll('[data-del-gp]').forEach(b => b.onclick = () => { if (confirm('이 목표를 삭제할까요?')) { deleteGoalPlanner(b.dataset.delGp); onRefresh(); draw(); } });

    body.querySelector('#msAddBtn')?.addEventListener('click', () => {
      const sub = body.querySelector('#msSubIn').value.trim(); if (!sub) return;
      addStudyPlan({ ownerId: body.querySelector('#msOwnerIn').value, subject: sub, examDate: body.querySelector('#msDateIn').value, targetRounds: body.querySelector('#msRoundsIn').value });
      onRefresh(); draw();
    });
    body.querySelectorAll('[data-m-step-round]').forEach(b => b.onclick = () => { stepStudyRound(b.dataset.mStepRound); onRefresh(); draw(); });
    body.querySelectorAll('[data-m-del-sp]').forEach(b => b.onclick = () => { deleteStudyPlan(b.dataset.mDelSp); onRefresh(); draw(); });
    body.querySelectorAll('[data-m-toggle-st]').forEach(b => b.onclick = () => { const [pid, tid] = b.dataset.mToggleSt.split(':'); toggleStudyTask(pid, tid); onRefresh(); draw(); });
    body.querySelectorAll('[data-m-del-st]').forEach(b => b.onclick = () => { const [pid, tid] = b.dataset.mDelSt.split(':'); deleteStudyTask(pid, tid); onRefresh(); draw(); });
    body.querySelectorAll('[data-m-add-st]').forEach(b => b.onclick = () => {
      const pid = b.dataset.mAddSt;
      const v = body.querySelector(`[data-m-st-in="${pid}"]`)?.value || '';
      if (!v.trim()) return;
      addStudyTask(pid, v); onRefresh(); draw();
    });
  }

  draw();
  openModal('editorModal');
}

export function openReportModal(initialDays = 7, onRefresh) {
  store.config.lastMailSeenDate = getLocalDateStr();
  store.config.lastMailSeenAt = Date.now();
  saveConfig();
  if (typeof onRefresh === 'function') onRefresh();

  let daysCount = initialDays;
  let sortMode = 'floor';
  let showAllFloorRows = false;
  let expandAllDetails = false;
  let expandedFloors = new Set();

  const body = document.getElementById('guideBody');

  function renderFloorExtraHtml(s) {
    const ex = s.extra || {};
    const allExpCats = getAllExpenseCats();
    if (ex.kind === 'money' && ex.spendingProfile) {
      const sp = ex.spendingProfile;
      const topCats = ex.topCats || [];
      return `
        <div style="margin-top:4px;">
          <span class="pill pill-blue" style="margin-bottom:4px;">${esc(sp.type)}</span>
          ${sp.totalSpend > 0 ? `
            <div class="spend-split-bar" title="만족 / 필요 / 아쉬움 비율">
              <div class="spend-seg-good" style="width:${sp.goodPct}%;"></div>
              <div class="spend-seg-need" style="width:${sp.needPct}%;"></div>
              <div class="spend-seg-meh" style="width:${sp.mehPct}%;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.76rem;color:var(--text-muted);margin-bottom:5px;">
              <span>😊 만족 ${sp.goodPct}%</span><span>✓ 필요 ${sp.needPct}%</span><span>😅 아쉬움 ${sp.mehPct}%</span>
            </div>` : ''}
          ${topCats.length ? topCats.map(([cid, amt]) => {
            const c = allExpCats.find(x => x.id === cid) || { icon: '💳', ko: cid };
            const pct = sp.totalSpend ? Math.round((amt / sp.totalSpend) * 100) : 0;
            return `<div style="font-size:0.78rem;display:flex;justify-content:space-between;margin-top:2px;"><span>${c.icon} ${esc(c.ko)}</span><b>${amt.toLocaleString()}원 (${pct}%)</b></div>`;
          }).join('') : ''}
        </div>`;
    }
    if (ex.kind === 'kids' && ex.kidTotals) {
      return `
        <div style="margin-top:4px;">
          <div class="row-sub" style="margin:0 0 5px;font-size:0.76rem;">아이와 챙긴 4대 영역(건강·읽기·예체능·대화) 도장 집계예요.</div>
          <div class="choice-grid-4">
            ${KID_PILLARS.map(p => `<div class="pill ${p.cls}" style="justify-content:center;padding:4px 6px;font-size:0.76rem;">${p.icon} ${p.ko} ${ex.kidTotals[p.id] || 0}회</div>`).join('')}
          </div>
        </div>`;
    }
    if (ex.kind === 'health') {
      return `
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
          <span class="pill">3천보 ${ex.walkT1 || 0}일</span>
          <span class="pill pill-blue">6천보 ${ex.walkT2 || 0}일</span>
          <span class="pill pill-accent">만보 ${ex.manboDays || 0}일</span>
        </div>`;
    }
    if (ex.kind === 'mind' && ((ex.posStamps || 0) + (ex.heavyStamps || 0) > 0)) {
      return `
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
          <span class="pill pill-accent">😊 평온·감사 우표 ${ex.posStamps}통</span>
          <span class="pill pill-rose">🌧️ 지침·속상 우표 ${ex.heavyStamps}통</span>
        </div>`;
    }
    return '';
  }

  function draw() {
    const rep = getPeriodReport(daysCount);
    const best = rep.bestFloor ? FLOOR_MAP[rep.bestFloor] : null;
    const bestNum = rep.bestFloor ? displayFloorNum(rep.bestFloor) : '';
    const litPct = Math.round((rep.litDays / daysCount) * 100);
    const deltaBadge = rep.litDelta > 0
      ? `<span class="pill pill-accent">▲ 직전 대비 +${rep.litDelta}일</span>`
      : rep.litDelta < 0
        ? `<span class="pill pill-rose">▼ 직전 대비 ${rep.litDelta}일</span>`
        : `<span class="pill">직전 기간과 동일</span>`;

    const weatherTxt = (n) => n >= Math.ceil(daysCount * 0.6) ? '☀️ 아주 맑음' : n >= Math.ceil(daysCount * 0.3) ? '⛅ 잘 가고 있어요' : '🌧️ 쉬어가는 중';
    const floorRankOrder = { '1F': 1, '2F': 2, '3F': 3, '4F': 4, '9F': 5, '7F': 6, '5F': 7, '8F': 8, 'B1': 9, 'RF': 10 };
    const sortedStats = sortMode === 'rank'
      ? [...rep.floorStats].sort((a, b) => (b.activeDays - a.activeDays) || (b.checks - a.checks))
      : [...rep.floorStats].sort((a, b) => (floorRankOrder[a.fid] || 99) - (floorRankOrder[b.fid] || 99));
    const visStats = showAllFloorRows ? sortedStats : sortedStats.slice(0, 3);
    const hiddenFloorCnt = Math.max(0, sortedStats.length - visStats.length);

    document.getElementById('guideModalTitle').textContent = `💌 층층이의 ${daysCount === 7 ? '주간' : '월간'} 우편함`;
    body.innerHTML = `
      <div class="seg">
        <button class="seg-btn ${daysCount === 7 ? 'active' : ''}" data-rep-days="7" type="button">최근 7일 (주간)</button>
        <button class="seg-btn ${daysCount === 30 ? 'active' : ''}" data-rep-days="30" type="button">최근 30일 (월간)</button>
      </div>

      <div class="modal-hero-banner">
        <img class="mascot-pop" src="${assetUrl('mascot_cheung_cheer.png')}" alt="층층이" onerror="this.style.display='none';" />
        <div class="hero-copy">
          <div>최근 ${daysCount}일 중 <b>${rep.litDays}일 (${litPct}%)</b> 불이 켜졌어요!</div>
          <div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap;">
            ${deltaBadge}
            ${best ? `<span class="pill pill-amber">👑 ${bestNum} ${esc(best.ko)}</span>` : ''}
          </div>
        </div>
      </div>

      <div class="card" style="margin:0;">
        <div class="card-title" style="margin-bottom:8px;">🌤️ 3대 건강 축 균형</div>
        <div class="list" style="font-size:0.88rem;">
          ${[
            { label: '🏃 몸 · 건강', d: rep.bodyDays },
            { label: '🩷 마음 · 독서', d: rep.mindDays },
            { label: '🌙 밤 쉼터', d: rep.restDays }
          ].map(ax => {
            const pct = Math.round((ax.d / daysCount) * 100);
            return `
              <div>
                <div style="display:flex;justify-content:space-between;margin-bottom:3px;">
                  <span>${ax.label}</span>
                  <b>${ax.d}/${daysCount}일 (${pct}%) · ${weatherTxt(ax.d)}</b>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="card" style="margin:0;">
        <div class="card-head" style="margin-bottom:6px;">
          <div class="card-title">📊 층별 맞춤 분석</div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <button class="chip ${sortMode === 'floor' ? 'active' : ''}" data-rep-sort="floor" type="button">층 순서</button>
            <button class="chip ${sortMode === 'rank' ? 'active' : ''}" data-rep-sort="rank" type="button">활동 순</button>
            <button class="chip" id="repToggleAllBtn" type="button">${expandAllDetails ? '상세 접기' : '상세 펼치기'}</button>
          </div>
        </div>
        <div class="list">
          ${visStats.map(s => {
            const f = FLOOR_MAP[s.fid] || FLOOR_MAP['1F'];
            const dNum = displayFloorNum(s.fid);
            const lbl = floorLabel(s.fid, 'ko', store.config.devotionOn);
            const isOpen = expandAllDetails || expandedFloors.has(s.fid);
            return `
              <div class="rep-floor-row clickable" data-rep-toggle-floor="${s.fid}">
                <div class="rep-floor-head">
                  <div style="display:flex;align-items:center;gap:7px;font-weight:900;font-size:0.9rem;">
                    ${badgeImgHtml(f, 42)}
                    <span>${dNum} ${esc(lbl.name)}</span>
                    ${rep.bestFloor && s.fid === rep.bestFloor && s.activeDays > 0 ? '<span class="pill pill-amber">👑 최고</span>' : ''}
                  </div>
                  <div style="display:flex;align-items:center;gap:5px;">
                    <span class="pill ${s.rate >= 50 ? 'pill-accent' : ''}">${s.activeDays}일 · ${s.rate}%</span>
                    <span style="font-size:0.78rem;color:var(--text-muted);">${isOpen ? '▲' : '▼'}</span>
                  </div>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${s.rate}%;"></div></div>
                <div class="rep-floor-detail">${esc(s.detail)}</div>
                ${isOpen ? `
                  <div class="rep-deep-box">
                    ${renderFloorExtraHtml(s)}
                    <div><b>🔍 층층이의 관찰:</b> ${esc(s.analysis)}</div>
                    <div class="rep-advice-line">🌱 다음 한 걸음: ${esc(s.nextStep)}</div>
                  </div>` : ''}
              </div>`;
          }).join('')}
        </div>
        ${sortedStats.length > 3 ? `
          <button class="expand-toggle-btn" id="repToggleMoreFloorsBtn" type="button">
            ${showAllFloorRows ? '▲ 1·2·3층만 간단히 보기' : `▼ 나머지 층 분석 더 보기 (+${hiddenFloorCnt}개)`}
          </button>` : ''}
      </div>

      ${rep.warmLetter ? `
        <div class="card soft-green" style="margin:0;">
          <div class="card-title" style="margin-bottom:4px;">💌 다시 꺼내보는 따뜻한 편지</div>
          <div style="font-size:0.9rem;">${EMOTION_STAMPS.find(s => s.id === rep.warmLetter.stampId)?.icon || '💌'} "${esc(rep.warmLetter.text || '기분 좋은 하루를 남겼어요')}" (${rep.warmLetter.date})</div>
        </div>` : ''}

      <div class="card soft-green" style="margin:0;">
        <div class="card-title" style="margin-bottom:7px;">🌱 다음 ${daysCount === 7 ? '한 주' : '한 달'}, 이렇게 시작해 봐요</div>
        <div class="list" style="gap:6px;">
          ${rep.overallAdvice.map((tip, i) => `
            <div style="font-size:0.86rem;line-height:1.48;background:var(--surface);padding:8px 10px;border-radius:10px;border:1px solid var(--leaf-border);">
              <b>${i + 1}.</b> ${esc(tip)}
            </div>`).join('')}
        </div>
      </div>

      <button class="btn btn-primary" id="closeRepBtn" type="button">확인했어요!</button>`;

    body.querySelectorAll('[data-rep-days]').forEach(b => { b.onclick = () => { daysCount = Number(b.dataset.repDays); draw(); }; });
    body.querySelectorAll('[data-rep-sort]').forEach(b => { b.onclick = () => { sortMode = b.dataset.repSort; draw(); }; });
    body.querySelector('#repToggleMoreFloorsBtn')?.addEventListener('click', () => { showAllFloorRows = !showAllFloorRows; draw(); });
    body.querySelector('#repToggleAllBtn')?.addEventListener('click', () => { expandAllDetails = !expandAllDetails; if (!expandAllDetails) expandedFloors.clear(); draw(); });
    body.querySelectorAll('[data-rep-toggle-floor]').forEach(el => {
      el.onclick = () => {
        const fid = el.dataset.repToggleFloor;
        if (expandAllDetails) {
          expandAllDetails = false;
          expandedFloors = new Set(rep.floorStats.map(x => x.fid).filter(x => x !== fid));
        } else if (expandedFloors.has(fid)) expandedFloors.delete(fid);
        else expandedFloors.add(fid);
        draw();
      };
    });
    document.getElementById('closeRepBtn').onclick = () => closeModal('guideModal');
  }

  draw();
  openModal('guideModal');
}

export function openOnboardingModal(onDone) {
  const ob = {
    step: 1, fontScale: store.config.fontScale || 'md', fontFamily: store.config.fontFamily || 'dodum',
    simpleMode: Boolean(store.config.simpleMode),
    enabledFloors: [...FLOOR_ORDER],
    devotionOn: Boolean(store.config.devotionOn), kidsCount: store.config.children?.length || 1,
    houseMood: store.config.houseMood || 'french_wood', hobbies: [...(store.config.hobbies || ['카페 가서 책 읽기', '하고 싶은 거 하기'])],
    readingGenres: [...(store.config.readingGenres || ['essay', 'health'])]
  };
  const body = document.getElementById('onboardingBody');

  function draw() {
    if (ob.step === 1) {
      body.innerHTML = `
        <div class="modal-hero-banner">
          <img class="mascot-pop" src="${assetUrl('mascot_cheung_wink.png')}" alt="층층이" onerror="this.style.display='none';" />
          <div class="hero-copy">1/4 · 따뜻한 글씨체와 크기를 골라주세요<div class="row-sub" style="font-weight:600;">누르는 즉시 화면에 반영돼요.</div></div>
        </div>
        <div class="form-group"><label>따뜻한 감성 글씨체 (4종)</label>
          <div class="choice-grid">
            ${FONT_OPTIONS.map(fn => `<button class="choice-card compact ${ob.fontFamily === fn.id ? 'selected' : ''}" data-ob-font="${fn.id}" type="button"><b>${esc(fn.ko)}</b><div class="row-sub">${esc(fn.desc)}</div></button>`).join('')}
          </div>
        </div>
        <div class="form-group"><label>화면 글자 크기</label>
          <div class="choice-grid">
            <button class="choice-card compact ${ob.fontScale === 'sm' && !ob.simpleMode ? 'selected' : ''}" data-ob-view="sm:0" type="button"><b>작게</b></button>
            <button class="choice-card compact ${ob.fontScale === 'md' && !ob.simpleMode ? 'selected' : ''}" data-ob-view="md:0" type="button"><b>보통 (추천)</b></button>
            <button class="choice-card compact ${ob.fontScale === 'lg' && !ob.simpleMode ? 'selected' : ''}" data-ob-view="lg:0" type="button"><b>크게</b></button>
            <button class="choice-card compact ${ob.fontScale === 'xl' || ob.simpleMode ? 'selected' : ''}" data-ob-view="xl:1" type="button"><b>아주 크게 (간편)</b></button>
          </div>
        </div>
        <button class="btn btn-primary" id="obNext" type="button">다음 →</button>`;
    } else if (ob.step === 2) {
      const optFloors = ['8F', '5F', '7F', '9F', '4F'];
      body.innerHTML = `
        <div><b>2/4 · 기본으로 모든 방이 열려 있어요!</b><div class="row-sub">안 쓰는 방만 톡 눌러 끌 수 있고, 켜진 방만 1F부터 층 번호가 자동으로 깔끔히 붙어요.</div></div>
        <div class="choice-grid">
          ${optFloors.map(fid => {
            const f = FLOOR_MAP[fid];
            const on = ob.enabledFloors.includes(fid);
            return `<button class="choice-card ${on ? 'selected' : ''}" data-ob-fl="${fid}" type="button"><b>${f.icon} ${f.ko} ${on ? '✓' : '(꺼짐)'}</b><div class="row-sub">${f.descKo}</div></button>`;
          }).join('')}
          <button class="choice-card ${ob.devotionOn ? 'selected' : ''}" data-ob-dev="1" type="button"><b>🙏 2F 말씀 · 기도 ${ob.devotionOn ? '✓' : ''}</b><div class="row-sub">2층 마음방 202호에 함께 열기</div></button>
        </div>
        ${ob.enabledFloors.includes('9F') ? `
          <div class="form-group"><label>아이방 인원 수 (최대 4명)</label>
            <div class="choice-grid-4">${[1, 2, 3, 4].map(n => `<button class="choice-card compact ${ob.kidsCount === n ? 'selected' : ''}" data-ob-kids="${n}" type="button">${n}명</button>`).join('')}</div>
          </div>` : ''}
        <div class="grid-2"><button class="btn btn-soft" id="obPrev" type="button">← 이전</button><button class="btn btn-primary" id="obNext" type="button">다음 →</button></div>`;
    } else if (ob.step === 3) {
      body.innerHTML = `
        <div><b>3/4 · 습관으로 집을 꾸미는 방법</b><div class="row-sub">실내는 자유롭게 꾸미고, 옥상 정원에서는 5칸 화분에 꽃과 채소를 직접 키워요!</div></div>
        <div class="list">
          <div class="todo-row"><span style="font-size:1.5rem;">✦</span><div class="row-main"><div class="row-title">별빛 코인</div><div class="row-sub">습관 체크·선물·옥상 수확으로 모아 [상점]에서 실내 아이템을 열어요.</div></div></div>
          <div class="todo-row"><span style="font-size:1.5rem;">💧</span><div class="row-main"><div class="row-title">물방울</div><div class="row-sub">건강방·마음방 체크로 모아 화분과 옥상 5칸 화분에 물을 줘요.</div></div></div>
          <div class="todo-row"><span style="font-size:1.5rem;">🌱</span><div class="row-main"><div class="row-title">씨앗</div><div class="row-sub">살림·아이·알뜰·공부·취미방 체크로 모아 옥상 새 친구에게 모이를 줘요.</div></div></div>
        </div>
        <div class="grid-2"><button class="btn btn-soft" id="obPrev" type="button">← 이전</button><button class="btn btn-primary" id="obNext" type="button">다음 →</button></div>`;
    } else {
      const p = computePersonality({ enabledFloors: ob.enabledFloors });
      body.innerHTML = `
        <div><b>4/4 · 좋아하는 집 분위기와 취미 · 책 분야</b><div class="row-sub">내 성향: <b>${p.code}</b> — 고른 분위기는 앱 전체 색감에도 바로 반영돼요.</div></div>
        <div class="choice-grid">
          ${HOUSE_MOODS.map(m => `<button class="choice-card ${ob.houseMood === m.id ? 'selected' : ''}" data-ob-mood="${m.id}" type="button"><b>${m.ko}</b><div class="row-sub">${m.desc}</div></button>`).join('')}
        </div>
        <div class="form-group"><label>좋아하는 취미 (복수 선택)</label>
          <div class="tag-pick">${HOBBY_LIST.slice(0, 16).map(h => `<button class="tag-btn ${ob.hobbies.includes(h) ? 'selected' : ''}" data-ob-hobby="${esc(h)}" type="button">${esc(h)}</button>`).join('')}</div>
        </div>
        <div class="form-group"><label>관심 독서 분야</label>
          <div class="tag-pick">${READING_GENRES.map(g => `<button class="tag-btn ${ob.readingGenres.includes(g.id) ? 'selected' : ''}" data-ob-genre="${g.id}" type="button">${esc(g.ko)}</button>`).join('')}</div>
        </div>
        <div class="grid-2"><button class="btn btn-soft" id="obPrev" type="button">← 이전</button><button class="btn btn-primary" id="obFinish" type="button">🏠 입주 완료!</button></div>`;
    }

    body.querySelectorAll('[data-ob-font]').forEach(b => b.onclick = () => {
      ob.fontFamily = b.dataset.obFont;
      document.documentElement.setAttribute('data-font', ob.fontFamily);
      draw();
    });
    body.querySelectorAll('[data-ob-view]').forEach(b => b.onclick = () => {
      const [fs, sm] = b.dataset.obView.split(':');
      ob.fontScale = fs; ob.simpleMode = sm === '1';
      document.documentElement.setAttribute('data-fontscale', fs);
      document.documentElement.setAttribute('data-simple', sm);
      draw();
    });
    body.querySelectorAll('[data-ob-fl]').forEach(b => b.onclick = () => {
      const f = b.dataset.obFl;
      ob.enabledFloors = ob.enabledFloors.includes(f) ? ob.enabledFloors.filter(x => x !== f) : [...ob.enabledFloors, f];
      draw();
    });
    body.querySelector('[data-ob-dev]')?.addEventListener('click', () => { ob.devotionOn = !ob.devotionOn; draw(); });
    body.querySelectorAll('[data-ob-kids]').forEach(b => b.onclick = () => { ob.kidsCount = Number(b.dataset.obKids); draw(); });
    body.querySelectorAll('[data-ob-mood]').forEach(b => b.onclick = () => {
      ob.houseMood = b.dataset.obMood;
      document.documentElement.setAttribute('data-mood', ob.houseMood);
      draw();
    });
    body.querySelectorAll('[data-ob-hobby]').forEach(b => b.onclick = () => { const h = b.dataset.obHobby; ob.hobbies = ob.hobbies.includes(h) ? ob.hobbies.filter(x => x !== h) : [...ob.hobbies, h]; draw(); });
    body.querySelectorAll('[data-ob-genre]').forEach(b => b.onclick = () => { const g = b.dataset.obGenre; ob.readingGenres = ob.readingGenres.includes(g) ? ob.readingGenres.filter(x => x !== g) : [...ob.readingGenres, g]; draw(); });
    body.querySelector('#obPrev')?.addEventListener('click', () => { ob.step--; draw(); });
    body.querySelector('#obNext')?.addEventListener('click', () => { ob.step++; draw(); });
    body.querySelector('#obFinish')?.addEventListener('click', () => {
      const names = ['첫째', '둘째', '셋째', '넷째'];
      const children = ob.enabledFloors.includes('9F') ? Array.from({ length: Math.max(1, ob.kidsCount) }, (_, i) => ({ id: `k${i + 1}`, name: names[i] || `아이${i + 1}` })) : [];
      const preset = buildPreset({ ...ob, children });
      store.config = { ...store.config, ...preset.config, onboarded: true };
      if (!store.routines.length) store.routines = preset.routines;
      else {
        store.config.enabledFloors.forEach(ensureDefaultRoutines);
        ensureDevotionRoutines();
      }
      try {
        localStorage.setItem('layer_day_fontscale', ob.fontScale);
        localStorage.setItem('layer_day_font', ob.fontFamily);
        localStorage.setItem('layer_day_simple', ob.simpleMode ? '1' : '0');
        localStorage.setItem('layer_day_mood', ob.houseMood);
      } catch {}
      document.documentElement.setAttribute('data-fontscale', ob.fontScale);
      document.documentElement.setAttribute('data-font', ob.fontFamily);
      document.documentElement.setAttribute('data-simple', ob.simpleMode ? '1' : '0');
      document.documentElement.setAttribute('data-mood', ob.houseMood);
      saveConfig({ immediate: true });
      closeModal('onboardingModal');
      onDone();
    });
  }
  draw();
  openModal('onboardingModal');
}

export function openSettingsModal(ctx, onRerender, onGcalSync, toast, authControls = {}) {
  let tab = ctx.settingsTab || 'floors';
  let showAllBase = false;
  let showAllOpt = false;
  const body = document.getElementById('settingsBody');

  async function draw() {
    ctx.settingsTab = tab;
    const syncText = ctx.syncText || (currentUser ? '저장됨 ✓' : '이 기기에 저장');
    const accountBarHtml = `
      <div class="settings-account-bar">
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="sync-pill ${ctx.syncCls || ''}" id="settingsSyncBadge">${esc(syncText)}</span>
          ${currentUser
            ? `<button class="user-chip" id="settingsLogoutBtn" type="button">${esc((currentUser.displayName || '계정').slice(0, 8))} · 로그아웃</button>`
            : `<button class="btn btn-primary btn-sm" id="settingsLoginBtn" type="button">구글 로그인</button>`}
        </div>
        <button class="btn btn-soft btn-sm" id="settingsLangBtn" type="button">${ctx.lang === 'ko' ? '🌐 EN 전환' : '🌐 한국어'}</button>
      </div>`;

    const tabsHtml = `
      ${accountBarHtml}
      <div class="seg">
        <button class="seg-btn ${tab === 'floors' ? 'active' : ''}" data-stab="floors" type="button">층·방</button>
        <button class="seg-btn ${tab === 'view' ? 'active' : ''}" data-stab="view" type="button">글자·화면</button>
        <button class="seg-btn ${tab === 'gcal' ? 'active' : ''}" data-stab="gcal" type="button">캘린더</button>
        <button class="seg-btn ${tab === 'backup' ? 'active' : ''}" data-stab="backup" type="button">백업·초기화</button>
      </div>`;

    if (tab === 'floors') {
      const baseOrder = ['1F', '2F', '3F', 'B1', 'RF'];
      const baseFloors = FLOORS.filter(f => f.alwaysOn).sort((a, b) => baseOrder.indexOf(a.id) - baseOrder.indexOf(b.id));
      const optFloors = FLOORS.filter(f => !f.alwaysOn);
      const visBase = showAllBase ? baseFloors : baseFloors.slice(0, 3);
      const visOpt = showAllOpt ? optFloors : optFloors.slice(0, 3);
      const kids = store.config.children?.length ? store.config.children : [{ id: 'k1', name: '첫째' }];
      const kidsCnt = kids.length;

      const rowHtml = (f) => {
        const on = isFloorEnabled(f.id);
        const floorTag = on ? displayFloorNum(f.id) : '꺼짐';
        const rightCtrl = f.alwaysOn
          ? `<span class="pill pill-accent" style="padding:2px 8px;font-size:0.74rem;">기본 ON</span>`
          : `<button class="switch ${on ? 'on' : ''}" data-toggle-fl="${f.id}" type="button"></button>`;
        let sub = '';
        if (f.id === '2F') {
          sub = `
            <div class="todo-row sub-setting-row">
              <div class="row-main"><div class="row-title">↳ 🙏 2F 말씀 · 기도 함께 쓰기 (202호)</div></div>
              <button class="switch ${store.config.devotionOn ? 'on' : ''}" data-toggle-dev="1" type="button"></button>
            </div>`;
        } else if (f.id === '9F' && on) {
          sub = `
            <div class="todo-row sub-setting-row" style="flex-wrap:wrap;">
              <div class="row-main"><div class="row-title">↳ 🧒 ${floorTag} 아이방 인원 수 (최대 4명)</div></div>
              <div style="display:flex;gap:4px;">
                ${[1, 2, 3, 4].map(n => `<button class="btn ${kidsCnt === n ? 'btn-primary' : 'btn-soft'} btn-sm" data-set-kids="${n}" type="button">${n}명</button>`).join('')}
              </div>
              <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:5px;width:100%;margin-top:3px;">
                ${kids.map((k, idx) => `<input class="input" data-kid-name-idx="${idx}" value="${esc(k.name)}" placeholder="아이 ${idx + 1} 이름" />`).join('')}
              </div>
            </div>`;
        }
        return `
          <div class="todo-row settings-floor-row">
            ${badgeImgHtml(f, 44)}
            <div class="row-main"><div class="row-title"><span class="pill ${on ? 'pill-accent' : ''}" style="padding:1px 7px;font-size:0.74rem;margin-right:4px;">${floorTag}</span>${esc(f.ko)}</div><div class="row-sub">${esc(f.descKo)}</div></div>
            ${rightCtrl}
          </div>${sub}`;
      };

      body.innerHTML = `${tabsHtml}
        <div class="row-sub">켜져 있는 방만 <b>1F부터 자동으로 층 번호</b>가 매겨져요.</div>
        <div class="settings-group-lbl">📌 기본 층 (항상 켜짐)</div>
        <div class="list settings-floor-list">${visBase.map(rowHtml).join('')}</div>
        ${baseFloors.length > 3 ? `
          <button class="expand-toggle-btn" id="toggleBaseFloorsBtn" type="button">
            ${showAllBase ? '▲ 1·2·3층만 보기' : `▼ 기본 층 더 보기 (+${baseFloors.length - 3}개)`}
          </button>` : ''}

        <div class="settings-group-lbl">🧩 선택 층 (안 쓰는 방은 OFF로 숨기기)</div>
        <div class="list settings-floor-list">${visOpt.map(rowHtml).join('')}</div>
        ${optFloors.length > 3 ? `
          <button class="expand-toggle-btn" id="toggleOptFloorsBtn" type="button">
            ${showAllOpt ? '▲ 3개만 보기' : `▼ 선택 층 더 보기 (+${optFloors.length - 3}개)`}
          </button>` : ''}

        <button class="btn btn-soft" id="reopenObBtn" type="button">🏠 입주 안내 다시 보기</button>`;
    } else if (tab === 'view') {
      const fs = store.config.fontScale || 'md';
      const fn = store.config.fontFamily || 'dodum';
      const wLoc = store.config.wisdomLocation || 'B1';
      const curMood = store.config.houseMood || 'french_wood';
      body.innerHTML = `${tabsHtml}
        <div class="form-group"><label>✍️ 따뜻한 감성 글씨체 (무료 4종)</label>
          <div class="choice-grid">
            ${FONT_OPTIONS.map(f => `
              <button class="choice-card compact ${fn === f.id ? 'selected' : ''}" data-set-font="${f.id}" type="button">
                <b>${esc(f.ko)}</b><div class="row-sub">${esc(f.desc)}</div>
              </button>`).join('')}
          </div>
        </div>
        <div class="form-group"><label>글자 크기</label>
          <div class="choice-grid-4">
            ${[{ id: 'sm', l: '작게' }, { id: 'md', l: '보통' }, { id: 'lg', l: '크게' }, { id: 'xl', l: '아주 크게' }].map(s => `
              <button class="choice-card compact ${fs === s.id ? 'selected' : ''}" data-set-fs="${s.id}" type="button"><b>${s.l}</b></button>`).join('')}
          </div>
        </div>
        <div class="form-group"><label>🏠 우리 집 전체 분위기 (4종 테마)</label>
          <div class="choice-grid">
            ${HOUSE_MOODS.map(m => `
              <button class="choice-card compact ${curMood === m.id ? 'selected' : ''}" data-set-mood="${m.id}" type="button">
                <b>${esc(m.ko)}</b><div class="row-sub">${esc(m.desc)}</div>
              </button>`).join('')}
          </div>
        </div>
        <div class="form-group"><label>✨ 오늘의 한 줄(명언) 보여줄 곳</label>
          <select class="input" id="wisdomLocSel">
            ${WISDOM_LOCATIONS.map(w => `<option value="${w.id}" ${wLoc === w.id ? 'selected' : ''}>${esc(w.ko)}</option>`).join('')}
          </select>
        </div>
        <div class="todo-row"><div class="row-main"><div class="row-title">간편 모드 (체크 위주 · 간단 화면)</div></div><button class="switch ${store.config.simpleMode ? 'on' : ''}" data-toggle-simple="1" type="button"></button></div>
        <div class="todo-row"><div class="row-main"><div class="row-title">효과음 (엘리베이터·물 주기·새 소리)</div></div><button class="switch ${store.config.soundOn ? 'on' : ''}" data-toggle-sound="1" type="button"></button></div>`;
    } else if (tab === 'gcal') {
      const connected = hasGcalToken();
      let cals = [];
      let calErr = '';
      if (connected) {
        try { cals = await listCalendars(); }
        catch (e) { calErr = e.message || '달력 목록을 불러오지 못했어요.'; }
      }
      body.innerHTML = `${tabsHtml}
        <div class="card soft-green" style="margin:0;">
          <div class="row-title">📅 구글 캘린더 양방향 연동</div>
          <div class="row-sub" style="margin:4px 0 8px;">내 계정의 달력 일정을 로비에 불러오고, 할 일 옆 📅+ 버튼으로 캘린더에 바로 등록해요.</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="gcalConnBtn" type="button">${connected ? '↻ 다시 연결' : '구글 캘린더 연결'}</button>
            ${connected ? `<button class="btn btn-soft btn-sm" id="gcalSelectAllBtn" type="button">모든 달력 켜기</button>` : ''}
            ${store.config.gcalEnabled ? `<button class="btn btn-danger btn-sm" id="gcalDiscBtn" type="button">연동 해제</button>` : ''}
          </div>
          ${calErr ? `<div class="row-sub" style="color:var(--danger);margin-top:6px;">⚠️ ${esc(calErr)}</div>` : ''}
        </div>
        ${cals.length ? `
          <div class="form-group"><label>로비에 표시할 캘린더 선택 (${cals.length}개 발견)</label>
            <div class="list">
              ${cals.map(c => {
                const cur = store.config.gcalCalendars || [];
                const on = cur.length ? cur.includes(c.id) : (c.selected || c.primary);
                return `<div class="todo-row"><div class="row-main"><div class="row-title">${esc(c.summary)}${c.primary ? ' (기본)' : ''}</div></div><button class="switch ${on ? 'on' : ''}" data-toggle-gcal-id="${esc(c.id)}" type="button"></button></div>`;
              }).join('')}
            </div>
          </div>` : ''}`;
    } else {
      body.innerHTML = `${tabsHtml}
        <button class="btn btn-primary" id="exportJsonBtn" type="button">📥 데이터 백업 파일 저장 (JSON)</button>
        <label class="btn btn-soft" style="cursor:pointer;">📤 백업 파일 불러오기<input id="importJsonInput" type="file" accept=".json" style="display:none;" /></label>
        <div class="card" style="margin:0;border-color:var(--danger-border);background:var(--danger-soft);">
          <div class="card-title" style="color:var(--danger);margin-bottom:6px;">🔄 초기화</div>
          <div class="row-sub" style="margin-bottom:10px;">날짜를 골라 그날 기록만 지우거나, 방 꾸미기·앱 전체를 초기화할 수 있어요.</div>
          <div class="list">
            <div class="reset-day-row">
              <input class="input" id="resetTargetDate" type="date" value="${esc(ctx.date)}" />
              <button class="btn btn-soft" id="resetDayBtn" type="button">📅 지정 날짜 초기화</button>
            </div>
            <button class="btn btn-soft" id="resetAllRoomsBtn" type="button">🏠 전체 방 꾸미기 초기화 (보유 아이템 유지)</button>
            <button class="btn btn-danger" id="resetAllBtn" type="button">⚠️ 앱 전체 초기화 (모든 기록 삭제)</button>
          </div>
        </div>`;
    }

    body.querySelector('#toggleBaseFloorsBtn')?.addEventListener('click', () => { showAllBase = !showAllBase; draw(); });
    body.querySelector('#toggleOptFloorsBtn')?.addEventListener('click', () => { showAllOpt = !showAllOpt; draw(); });

    body.querySelector('#settingsLoginBtn')?.addEventListener('click', () => {
      if (authControls.onLogin) authControls.onLogin().then(() => draw());
    });
    body.querySelector('#settingsLogoutBtn')?.addEventListener('click', () => {
      if (authControls.onLogout) authControls.onLogout().then(() => draw());
    });
    body.querySelector('#settingsLangBtn')?.addEventListener('click', () => {
      if (authControls.onToggleLang) authControls.onToggleLang();
      draw();
    });

    body.querySelectorAll('[data-stab]').forEach(b => b.onclick = () => { tab = b.dataset.stab; draw(); });
    body.querySelectorAll('[data-toggle-fl]').forEach(b => b.onclick = () => {
      const f = b.dataset.toggleFl;
      const list = store.config.enabledFloors || [];
      store.config.enabledFloors = list.includes(f) ? list.filter(x => x !== f) : [...list, f];
      if (store.config.enabledFloors.includes(f)) ensureDefaultRoutines(f);
      else if (ctx.floor === f) ctx.floor = '1F';
      saveConfig({ immediate: true }); onRerender(); draw();
    });
    body.querySelectorAll('[data-set-kids]').forEach(b => b.onclick = () => {
      const n = Number(b.dataset.setKids);
      const names = ['첫째', '둘째', '셋째', '넷째'];
      store.config.children = Array.from({ length: n }, (_, i) => store.config.children?.[i] || { id: `k${i + 1}`, name: names[i] });
      saveConfig({ immediate: true }); onRerender(); draw();
    });
    body.querySelectorAll('[data-kid-name-idx]').forEach(inp => inp.addEventListener('change', () => {
      const idx = Number(inp.dataset.kidNameIdx);
      if (store.config.children?.[idx]) {
        store.config.children[idx].name = inp.value.trim() || `아이${idx + 1}`;
        saveConfig({ immediate: true }); onRerender();
      }
    }));
    body.querySelector('[data-toggle-dev]')?.addEventListener('click', () => {
      store.config.devotionOn = !store.config.devotionOn;
      if (store.config.devotionOn) ensureDevotionRoutines();
      saveConfig({ immediate: true }); onRerender(); draw();
    });
    body.querySelector('#reopenObBtn')?.addEventListener('click', () => { closeModal('settingsModal'); openOnboardingModal(onRerender); });
    body.querySelectorAll('[data-set-font]').forEach(b => b.onclick = () => {
      store.config.fontFamily = b.dataset.setFont;
      try { localStorage.setItem('layer_day_font', b.dataset.setFont); } catch {}
      document.documentElement.setAttribute('data-font', b.dataset.setFont);
      saveConfig({ immediate: true }); draw();
    });
    body.querySelectorAll('[data-set-fs]').forEach(b => b.onclick = () => {
      store.config.fontScale = b.dataset.setFs;
      try { localStorage.setItem('layer_day_fontscale', b.dataset.setFs); } catch {}
      document.documentElement.setAttribute('data-fontscale', b.dataset.setFs);
      saveConfig(); draw();
    });
    body.querySelectorAll('[data-set-mood]').forEach(b => b.onclick = () => {
      store.config.houseMood = b.dataset.setMood;
      try { localStorage.setItem('layer_day_mood', b.dataset.setMood); } catch {}
      document.documentElement.setAttribute('data-mood', b.dataset.setMood);
      saveConfig({ immediate: true }); onRerender(); draw();
    });
    body.querySelector('#wisdomLocSel')?.addEventListener('change', (e) => {
      store.config.wisdomLocation = e.target.value; saveConfig(); onRerender();
    });
    body.querySelector('[data-toggle-simple]')?.addEventListener('click', () => {
      store.config.simpleMode = !store.config.simpleMode;
      try { localStorage.setItem('layer_day_simple', store.config.simpleMode ? '1' : '0'); } catch {}
      document.documentElement.setAttribute('data-simple', store.config.simpleMode ? '1' : '0');
      saveConfig(); draw();
    });
    body.querySelector('[data-toggle-sound]')?.addEventListener('click', () => { store.config.soundOn = !store.config.soundOn; saveConfig(); draw(); });
    body.querySelector('#gcalConnBtn')?.addEventListener('click', async () => {
      try {
        await connectGcal();
        store.config.gcalEnabled = true; store.config.gcalCalendars = [];
        saveConfig({ immediate: true }); toast('구글 캘린더가 연결되었어요!'); await onGcalSync(); draw();
      } catch (err) { toast('캘린더 연결이 취소되었거나 권한 확인이 필요해요.'); console.error(err); }
    });
    body.querySelector('#gcalSelectAllBtn')?.addEventListener('click', async () => {
      store.config.gcalCalendars = []; saveConfig({ immediate: true }); await onGcalSync(); toast('활성 달력을 모두 불러왔어요!'); draw();
    });
    body.querySelector('#gcalDiscBtn')?.addEventListener('click', () => {
      disconnectGcal(); store.config.gcalEnabled = false; saveConfig({ immediate: true }); toast('캘린더 연동을 해제했어요.'); onRerender(); draw();
    });
    body.querySelectorAll('[data-toggle-gcal-id]').forEach(b => b.onclick = async () => {
      const cid = b.dataset.toggleGcalId;
      const cur = store.config.gcalCalendars || [];
      store.config.gcalCalendars = cur.includes(cid) ? cur.filter(x => x !== cid) : [...cur, cid];
      saveConfig({ immediate: true }); await onGcalSync(); draw();
    });
    body.querySelector('#exportJsonBtn')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `layer-day-backup-${getLocalDateStr()}.json`; a.click();
    });
    body.querySelector('#importJsonInput')?.addEventListener('change', (ev) => {
      const file = ev.target.files?.[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try { const parsed = JSON.parse(reader.result); Object.assign(store, parsed); persistLocal(); saveConfig({ immediate: true }); toast('백업을 불러왔어요!'); onRerender(); }
        catch { toast('백업 파일 형식을 확인해 주세요.'); }
      };
      reader.readAsText(file);
    });
    body.querySelector('#resetDayBtn')?.addEventListener('click', async () => {
      const targetDate = body.querySelector('#resetTargetDate')?.value || ctx.date;
      if (!targetDate) { toast('초기화할 날짜를 선택해 주세요.'); return; }
      if (!confirm(`${targetDate} 하루의 기록(습관 체크·할 일·티켓·지출·편지)만 초기화할까요?\n다른 날짜 기록과 방 꾸미기는 유지됩니다.`)) return;
      await resetDayRecord(targetDate);
      closeModal('settingsModal'); toast(`${targetDate} 기록을 초기화했어요!`); onRerender();
    });
    body.querySelector('#resetAllRoomsBtn')?.addEventListener('click', () => {
      if (confirm('모든 층에 배치된 꾸미기 아이템을 전부 치울까요?\n(보유한 아이템과 습관 기록은 그대로 유지돼요)')) {
        clearAllRoomsDecor(); ctx.selectedObjId = ''; toast('전체 방 꾸미기를 깨끗하게 비웠어요!'); closeModal('settingsModal'); onRerender();
      }
    });
    body.querySelector('#resetAllBtn')?.addEventListener('click', async () => {
      if (!confirm('정말 모든 기록과 설정을 초기화할까요? (되돌릴 수 없어요)')) return;
      if (!confirm('마지막 확인: 지금 초기화하고 처음 입주 화면으로 돌아갑니다.')) return;
      await resetAllData();
      closeModal('settingsModal'); toast('깨끗하게 초기화했어요!'); onRerender(); openOnboardingModal(onRerender);
    });
  }
  draw();
  openModal('settingsModal');
}

export function openQuoteEditor(onDone) {
  document.getElementById('editorModalTitle').textContent = '✨ 나만의 좋은 문구 추가';
  const body = document.getElementById('editorBody');
  function draw() {
    const list = store.customQuotes || [];
    body.innerHTML = `
      <div class="form-group"><label>마음에 남기고 싶은 문장</label><textarea class="input" id="cqText" placeholder="예: 서두르지 않고 꾸준히 걷는 하루가 제일 단단하다."></textarea></div>
      <div class="form-group"><label>출처 / 책 이름 (선택)</label><input class="input" id="cqSrc" placeholder="예: 나의 메모" /></div>
      <button class="btn btn-primary" id="cqSaveBtn" type="button">문구 저장</button>
      ${list.length ? `
        <div class="form-group"><label>내가 추가한 문구 (${list.length})</label>
          <div class="list">
            ${list.map(q => `<div class="todo-row"><div class="row-main"><div class="row-title">“${esc(q.ko)}”</div><div class="row-sub">— ${esc(q.src)}</div></div><button class="btn btn-soft btn-sm" data-del-cq="${q.id}" type="button">×</button></div>`).join('')}
          </div>
        </div>` : ''}`;
    document.getElementById('cqSaveBtn').onclick = () => {
      const txt = document.getElementById('cqText').value.trim(); if (!txt) return;
      addCustomQuote(txt, document.getElementById('cqSrc').value); onDone(); draw();
    };
    body.querySelectorAll('[data-del-cq]').forEach(b => b.onclick = () => { deleteCustomQuote(b.dataset.delCq); onDone(); draw(); });
  }
  draw();
  openModal('editorModal');
}

export function openMailboxEditor(dateStr, onDone) {
  let stampId = 'calm';
  let mode = 'keep';
  document.getElementById('editorModalTitle').textContent = '💌 마음 우체통에 편지 넣기';
  const body = document.getElementById('editorBody');
  function draw() {
    body.innerHTML = `
      <div class="form-group"><label>오늘 내 마음 우표 고르기</label>
        <div class="choice-grid-3">${EMOTION_STAMPS.map(s => `<button class="choice-card compact ${stampId === s.id ? 'selected' : ''}" data-mb-st="${s.id}" type="button">${s.icon} <b>${s.ko}</b></button>`).join('')}</div>
      </div>
      <div class="form-group"><label>하고 싶은 말 (쓰기 귀찮으면 비워도 돼요)</label>
        <textarea class="input" id="mbText" placeholder="오늘 마음에 남은 이야기를 편하게 적어보세요."></textarea>
      </div>
      <div class="choice-grid">
        <button class="choice-card compact ${mode === 'keep' ? 'selected' : ''}" data-mb-mode="keep" type="button">💌 주말에 다시 보기</button>
        <button class="choice-card compact ${mode === 'release' ? 'selected' : ''}" data-mb-mode="release" type="button">☁️ 가볍게 흘려보내기</button>
      </div>
      <button class="btn btn-primary" id="mbSubmit" type="button">우체통에 쏙 넣기</button>`;
    body.querySelectorAll('[data-mb-st]').forEach(b => b.onclick = () => { stampId = b.dataset.mbSt; draw(); });
    body.querySelectorAll('[data-mb-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mbMode; draw(); });
    document.getElementById('mbSubmit').onclick = () => {
      const text = document.getElementById('mbText').value;
      addMailboxLetter({ date: dateStr, stampId, text, mode });
      const st = EMOTION_STAMPS.find(s => s.id === stampId);
      document.getElementById('rewardModalTitle').textContent = '💌 층층이의 답장';
      document.getElementById('rewardBody').innerHTML = `
        <div style="text-align:center;">
          <img class="mascot-pop" style="width:128px;height:128px;margin:0 auto 8px;" src="${assetUrl('mascot_cheung_letter.png')}" alt="층층이" onerror="this.style.display='none';" />
          <div style="font-size:1rem;font-weight:800;margin-bottom:6px;">${st.icon} 편지를 잘 받았어!</div>
          <div style="font-size:0.92rem;color:var(--text-muted);">${esc(st.reply)}</div>
        </div>`;
      closeModal('editorModal'); openModal('rewardModal'); onDone();
    };
  }
  draw();
  openModal('editorModal');
}

export function openMailboxList() {
  document.getElementById('editorModalTitle').textContent = '💌 마음 우체통 보관함';
  const list = store.mailbox || [];
  let showAllMail = false;
  const body = document.getElementById('editorBody');

  function draw() {
    const vis = showAllMail ? list.slice(0, 30) : list.slice(0, 3);
    const hideCnt = Math.max(0, Math.min(list.length, 30) - vis.length);
    body.innerHTML = list.length ? `
      <div class="list">
        ${vis.map(m => {
          const st = EMOTION_STAMPS.find(s => s.id === m.stampId) || EMOTION_STAMPS[0];
          const blur = m.mode === 'release' ? 'blur-privacy' : '';
          return `<div class="note-card"><div style="display:flex;justify-content:space-between;"><span class="pill">${st.icon} ${st.ko} · ${m.date}</span><span class="pill">${m.mode === 'release' ? '☁️ 흘려보냄' : '💌 보관'}</span></div><div class="${blur}" onclick="this.classList.toggle('revealed')">${esc(m.text || '(우표만 붙인 편지)')}</div></div>`;
        }).join('')}
      </div>
      ${list.length > 3 ? `
        <button class="expand-toggle-btn" id="toggleAllMailBtn" type="button">
          ${showAllMail ? '▲ 최근 3통만 보기' : `▼ 이전 편지 더 보기 (+${hideCnt}통)`}
        </button>` : ''}` : `<div class="empty">아직 우체통에 넣은 편지가 없어요.</div>`;
    body.querySelector('#toggleAllMailBtn')?.addEventListener('click', () => { showAllMail = !showAllMail; draw(); });
  }

  draw();
  openModal('editorModal');
}

export function openRoutineEditor({ floorId, roomId, routineId }, onDone) {
  const existing = routineId ? store.routines.find(r => r.id === routineId) : null;
  document.getElementById('editorModalTitle').textContent = existing ? '습관 수정' : '습관 추가 / 예시 담기';
  const ex = ROUTINE_EXAMPLES[roomId] || ROUTINE_EXAMPLES[floorId + '01'] || [];
  const body = document.getElementById('editorBody');
  body.innerHTML = `
    <div class="form-group"><label>습관 이름</label><input class="input" id="rtLabelIn" value="${esc(existing?.label || '')}" placeholder="예: 엘리베이터 대신 2~3층 계단 이용하기" /></div>
    ${ex.length ? `<div class="form-group"><label>예시에서 바로 담기</label><div class="tag-pick">${ex.map(e => `<button class="tag-btn" data-rt-ex="${esc(e)}" type="button">${esc(e)}</button>`).join('')}</div></div>` : ''}
    <div style="display:flex;gap:6px;">
      <button class="btn btn-primary" id="rtSaveBtn" style="flex:1;" type="button">저장</button>
      ${existing ? `<button class="btn btn-danger" id="rtDelBtn" type="button">삭제</button>` : ''}
    </div>`;
  body.querySelectorAll('[data-rt-ex]').forEach(b => b.onclick = () => { document.getElementById('rtLabelIn').value = b.dataset.rtEx; });
  document.getElementById('rtSaveBtn').onclick = () => {
    const label = document.getElementById('rtLabelIn').value.trim(); if (!label) return;
    if (existing) existing.label = label;
    else store.routines.push({ id: genId('rt'), floorId, roomId: roomId || '', label, pinned: false });
    saveConfig({ immediate: true }); closeModal('editorModal'); onDone();
  };
  document.getElementById('rtDelBtn')?.addEventListener('click', () => {
    store.routines = store.routines.filter(r => r.id !== existing.id);
    saveConfig({ immediate: true }); closeModal('editorModal'); onDone();
  });
  openModal('editorModal');
}

export function openBookEditor(onDone) {
  document.getElementById('editorModalTitle').textContent = '📚 책 검색 · 책장에 꽂기';
  const body = document.getElementById('editorBody');
  let selectedCover = '';
  let searchTimer = null;
  let lastQuery = '';

  body.innerHTML = `
    <div class="form-group">
      <label>🔍 책 제목 일부 또는 작가 이름으로 자동 검색</label>
      <div class="inline-add">
        <input class="input" id="bkSearchIn" placeholder="예: 한강, 몰입, 어린왕자, 데미안" />
        <button class="btn btn-soft btn-sm" id="bkSearchBtn" type="button">검색</button>
      </div>
      <div id="bkSearchStatus" class="row-sub" style="margin-top:4px;font-size:0.76rem;">2글자 이상 입력하면 자동으로 책을 찾아 지은이와 표지를 채워줘요.</div>
      <div class="book-search-list" id="bkSearchResults"></div>
    </div>

    <div style="display:flex;gap:10px;align-items:flex-start;">
      <div id="bkCoverPreview" class="book-cover-ph" style="flex-shrink:0;">📖</div>
      <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
        <div class="form-group" style="margin:0;">
          <label>책 제목 (직접 입력 가능)</label>
          <input class="input" id="bkTitle" placeholder="예: 쇼펜하우어 인생수업" />
        </div>
        <div class="form-group" style="margin:0;">
          <label>지은이</label>
          <input class="input" id="bkAuthor" placeholder="자동 입력 또는 직접 작성" />
        </div>
      </div>
    </div>
    <button class="btn btn-primary" id="bkSaveBtn" type="button">📚 책장에 꽂기</button>`;

  const searchIn = document.getElementById('bkSearchIn');
  const statusEl = document.getElementById('bkSearchStatus');
  const resultsEl = document.getElementById('bkSearchResults');
  const titleEl = document.getElementById('bkTitle');
  const authorEl = document.getElementById('bkAuthor');
  const previewEl = document.getElementById('bkCoverPreview');

  function updateCoverPreview(url) {
    selectedCover = url || '';
    if (selectedCover) {
      previewEl.innerHTML = `<img class="book-cover-thumb" src="${esc(selectedCover)}" alt="표지" style="width:100%;height:100%;border:none;" />`;
      previewEl.className = 'book-cover-thumb';
      previewEl.style.padding = '0';
    } else {
      previewEl.className = 'book-cover-ph';
      previewEl.textContent = '📖';
    }
  }

  async function runSearch(rawQ) {
    const q = (rawQ || '').trim();
    if (q.length < 2) {
      resultsEl.innerHTML = '';
      statusEl.textContent = '2글자 이상 입력하면 자동으로 책을 찾아줘요.';
      return;
    }
    if (q === lastQuery) return;
    lastQuery = q;
    statusEl.textContent = '🔍 책을 찾는 중이에요…';
    try {
      const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=6`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const items = (data.items || []).map(it => {
        const v = it.volumeInfo || {};
        const thumb = (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace(/^http:/, 'https:');
        return {
          title: v.title || '',
          author: (v.authors || []).join(', '),
          publisher: v.publisher || '',
          cover: thumb
        };
      }).filter(x => x.title);

      if (!items.length) {
        statusEl.textContent = '검색 결과가 없어요. 아래 칸에 직접 입력해 저장할 수 있어요.';
        resultsEl.innerHTML = '';
        return;
      }
      statusEl.textContent = `✨ ${items.length}권을 찾았어요. 톡 눌러 선택해 보세요!`;
      resultsEl.innerHTML = items.map((bk, idx) => `
        <button class="book-search-item" data-bk-pick="${idx}" type="button">
          ${bk.cover ? `<img src="${esc(bk.cover)}" alt="" loading="lazy" />` : `<div style="width:34px;height:48px;display:flex;align-items:center;justify-content:center;background:var(--surface);border-radius:5px;">📖</div>`}
          <div style="flex:1;min-width:0;">
            <div style="font-size:0.84rem;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(bk.title)}</div>
            <div class="row-sub" style="margin:0;font-size:0.74rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(bk.author || '지은이 미상')}${bk.publisher ? ` · ${esc(bk.publisher)}` : ''}</div>
          </div>
        </button>`).join('');

      resultsEl.querySelectorAll('[data-bk-pick]').forEach(btn => {
        btn.onclick = () => {
          const picked = items[Number(btn.dataset.bkPick)];
          if (!picked) return;
          titleEl.value = picked.title;
          authorEl.value = picked.author;
          updateCoverPreview(picked.cover);
          resultsEl.innerHTML = '';
          statusEl.textContent = `✓ '${picked.title}' 정보를 채웠어요!`;
        };
      });
    } catch {
      statusEl.textContent = '잠시 검색이 원활하지 않아요. 아래에 직접 적어 저장해 주세요.';
      resultsEl.innerHTML = '';
    }
  }

  searchIn.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(searchIn.value), 420);
  });
  searchIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { clearTimeout(searchTimer); lastQuery = ''; runSearch(searchIn.value); }
  });
  document.getElementById('bkSearchBtn').onclick = () => {
    clearTimeout(searchTimer); lastQuery = ''; runSearch(searchIn.value);
  };

  document.getElementById('bkSaveBtn').onclick = async () => {
    const title = titleEl.value.trim() || searchIn.value.trim();
    if (!title) return;
    await saveBook({
      id: genId('bk'),
      title,
      author: authorEl.value.trim(),
      cover: selectedCover,
      status: 'reading'
    });
    closeModal('editorModal'); onDone();
  };
  openModal('editorModal');
  setTimeout(() => searchIn?.focus(), 80);
}

export function openNoteEditor(dateStr, onDone) {
  document.getElementById('editorModalTitle').textContent = '📝 독서 · 마음 3단 기록';
  document.getElementById('editorBody').innerHTML = `
    <div class="form-group"><label>책 제목 (선택)</label><input class="input" id="ntBook" /></div>
    <div class="form-group"><label>1. 마음에 남은 문장</label><textarea class="input" id="ntQuote"></textarea></div>
    <div class="form-group"><label>2. 떠오른 질문</label><input class="input" id="ntQ" /></div>
    <div class="form-group"><label>3. 오늘 내 삶에 적용할 1가지</label><input class="input" id="ntApply" /></div>
    <button class="btn btn-primary" id="ntSaveBtn" type="button">저장하기</button>`;
  document.getElementById('ntSaveBtn').onclick = async () => {
    await saveNote({
      id: genId('nt'), date: dateStr, bookTitle: document.getElementById('ntBook').value.trim(),
      verseOrQuote: document.getElementById('ntQuote').value.trim(),
      question: document.getElementById('ntQ').value.trim(),
      apply: document.getElementById('ntApply').value.trim()
    });
    closeModal('editorModal'); onDone();
  };
  openModal('editorModal');
}
// === END OF modals.js ===
