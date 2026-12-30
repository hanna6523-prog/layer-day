import {
  ASSET_BASE, EMOTION_STAMPS, EXPENSE_CATS, FLOORS, FLOOR_MAP, FLOOR_ORDER, HOBBY_LIST,
  HOUSE_MOODS, KID_PILLARS, READING_GENRES, ROUTINE_EXAMPLES, WISDOM_LOCATIONS,
  buildPreset, computePersonality, floorLabel
} from './config.js';
import { connectGcal, disconnectGcal, hasGcalToken, listCalendars } from './gcal.js';
import {
  addCustomQuote, addMailboxLetter, clearAllRoomsDecor, deleteCustomQuote, displayFloorNum,
  ensureDefaultRoutines, esc, genId, getLocalDateStr, getPeriodReport, getUnlockStats,
  isFloorEnabled, persistLocal, resetAllData, resetDayRecord, saveBook, saveConfig, saveNote, store
} from './store.js';

export function openModal(id) { document.getElementById(id)?.classList.add('open'); }
export function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

function badgeImgHtml(f, size = 34) {
  return `
    <img src="${ASSET_BASE}${f.badge}" style="width:${size}px;height:${size}px;border-radius:8px;object-fit:contain;flex-shrink:0;" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />
    <span style="display:none;width:${size}px;height:${size}px;align-items:center;justify-content:center;font-size:${Math.round(size * 0.65)}px;flex-shrink:0;">${f.icon}</span>`;
}

export function openResourceGuideModal() {
  const st = getUnlockStats();
  document.getElementById('guideModalTitle').textContent = '💡 코인 · 물방울 · 씨앗 사용법';
  document.getElementById('guideBody').innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;background:var(--amber-soft);padding:12px;border-radius:14px;">
      <img class="mascot-pop" src="${ASSET_BASE}mascot_cheung_cheer.png" alt="층층이" onerror="this.style.display='none';" />
      <div style="font-size:0.9rem;">매일 습관을 체크하면 3가지 선물이 쌓여요! 모은 선물로 우리 집과 옥상 정원을 꾸며 보세요.</div>
    </div>

    <div class="list">
      <div class="card" style="margin:0;">
        <div class="card-title">✦ 별빛 코인 (보유 ${store.decor.coins || 0})</div>
        <div class="row-sub" style="margin-top:4px;"><b>어디서 얻나요?</b> 모든 층 습관 체크, 선물 상자, 옥상 새 모이 주기(+10✦)</div>
        <div class="row-sub" style="margin-top:3px;"><b>어디에 쓰나요?</b> [꾸미기 → 상점 열기]에서 새 꾸미기 아이템·반려동물·정원 아이템 열기</div>
      </div>

      <div class="card" style="margin:0;">
        <div class="card-title">💧 물방울 (보유 ${store.decor.waterDrops || 0})</div>
        <div class="row-sub" style="margin-top:4px;"><b>어디서 얻나요?</b> 3F 건강방 체크(+2💧), 2F 마음방·B1 밤 쉼터 체크(+1💧)</div>
        <div class="row-sub" style="margin-top:3px;"><b>어디에 쓰나요?</b> 실내 화분 4단계 성장(🌱→🌿→🪴→🌸) & RF 옥상 정원 물 주기</div>
      </div>

      <div class="card" style="margin:0;">
        <div class="card-title">🌱 씨앗 (보유 ${store.decor.seeds || 0})</div>
        <div class="row-sub" style="margin-top:4px;"><b>어디서 얻나요?</b> 살림·아이·알뜰·공부·취미방 습관 체크(+1🌱)</div>
        <div class="row-sub" style="margin-top:3px;"><b>어디에 쓰나요?</b> RF 옥상 정원에서 <b>[새 모이]</b> 주기 → 새 친구 방문 & +10✦ 보너스!</div>
      </div>

      <div class="card soft-green" style="margin:0;">
        <div class="card-title">🔒 잠긴 아이템 해금 진척도</div>
        <div class="row-sub" style="margin-top:4px;">조건을 채우면 [상점]의 잠긴 아이템이 열리고, 1F 선물 상자에서도 깜짝 획득할 수 있어요!</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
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
    <div style="display:flex;align-items:center;gap:10px;background:var(--surface-soft);padding:8px 10px;border-radius:13px;">
      <img class="mascot-pop" style="width:72px;height:72px;" src="${ASSET_BASE}mascot_cheung_elev.png" alt="층층이" onerror="this.style.display='none';" />
      <div class="row-sub">가고 싶은 층을 누르면 엘리베이터로 바로 이동해요!</div>
    </div>
    <div class="elev-grid">
      ${enabled.map(id => {
        const f = FLOOR_MAP[id];
        const dNum = displayFloorNum(id);
        const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
        return `
          <button class="elev-btn ${ctx.floor === id ? 'active' : ''}" data-elev-go="${id}" type="button">
            <div style="display:flex;align-items:center;gap:6px;font-weight:900;font-size:0.9rem;">
              ${badgeImgHtml(f, 28)}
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

export function openGuideModal(ctx, onGoFloor) {
  const enabled = FLOOR_ORDER.filter(isFloorEnabled);
  document.getElementById('guideModalTitle').textContent = '🗺️ 우리 집 층별 안내도';
  const body = document.getElementById('guideBody');
  body.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;background:var(--amber-soft);padding:10px 12px;border-radius:14px;">
      <img class="mascot-pop" src="${ASSET_BASE}mascot_cheung_wink.png" alt="층층이" onerror="this.style.display='none';" />
      <div style="font-size:0.88rem;font-weight:700;">건강한 습관은 한 번에 다 하지 않고 <b>3F 건강방 → B1 밤 쉼터 → 2F 마음방</b> 순서로 불을 켜면 가장 오래 가요!</div>
    </div>
    <button class="btn btn-soft" id="guideToResBtn" type="button">💡 코인 · 물방울 · 씨앗 & 잠긴 아이템 해금 안내 보기</button>
    <div class="list">
      ${enabled.map(id => {
        const f = FLOOR_MAP[id];
        const dNum = displayFloorNum(id);
        const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
        return `
          <div class="todo-row">
            ${badgeImgHtml(f, 40)}
            <div class="row-main"><div class="row-title">${dNum} ${esc(lbl.name)}</div><div class="row-sub">${esc(f.tipKo)}</div></div>
            <button class="btn btn-soft btn-sm" data-guide-go="${id}" type="button">이동</button>
          </div>`;
      }).join('')}
    </div>`;
  document.getElementById('guideToResBtn').onclick = () => openResourceGuideModal();
  body.querySelectorAll('[data-guide-go]').forEach(b => {
    b.onclick = () => { closeModal('guideModal'); onGoFloor(b.dataset.guideGo); };
  });
  openModal('guideModal');
}

export function openFloorTutorial(floorId) {
  const f = FLOOR_MAP[floorId];
  if (!f || store.config.seenGuides?.[floorId]) return;
  const dNum = displayFloorNum(floorId);
  document.getElementById('guideModalTitle').textContent = `${dNum} ${f.ko} 안내`;
  const body = document.getElementById('guideBody');
  body.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;">
      <img class="mascot-pop" src="${ASSET_BASE}mascot_cheung_elev.png" alt="층층이" onerror="this.style.display='none';" />
      <div>
        <div style="font-weight:900;font-size:1.04rem;margin-bottom:4px;">${f.icon} ${esc(f.ko)}에 오신 걸 환영해요!</div>
        <div style="font-size:0.9rem;">${esc(f.tipKo)}</div>
      </div>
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

export function openReportModal(initialDays = 7, onRefresh) {
  store.config.lastMailSeenDate = getLocalDateStr();
  store.config.lastMailSeenAt = Date.now();
  saveConfig();
  if (typeof onRefresh === 'function') onRefresh();

  let daysCount = initialDays;
  let sortMode = 'floor';
  let expandedFloors = new Set();

  const body = document.getElementById('guideBody');

  function draw() {
    const rep = getPeriodReport(daysCount);
    const best = FLOOR_MAP[rep.bestFloor] || FLOOR_MAP['3F'];
    const bestNum = displayFloorNum(rep.bestFloor);
    const sp = rep.spendingProfile;

    const litPct = Math.round((rep.litDays / daysCount) * 100);
    const deltaBadge = rep.litDelta > 0
      ? `<span class="pill pill-accent">▲ 직전 대비 +${rep.litDelta}일</span>`
      : rep.litDelta < 0
        ? `<span class="pill pill-rose">▼ 직전 대비 ${rep.litDelta}일</span>`
        : `<span class="pill">직전 기간과 동일</span>`;

    const weatherTxt = (n) => n >= Math.ceil(daysCount * 0.6) ? '☀️ 아주 맑음' : n >= Math.ceil(daysCount * 0.3) ? '⛅ 잘 가고 있어요' : '🌧️ 쉬어가는 중';
    const sortedStats = sortMode === 'rank'
      ? [...rep.floorStats].sort((a, b) => (b.activeDays - a.activeDays) || (b.checks - a.checks))
      : rep.floorStats;

    document.getElementById('guideModalTitle').textContent = `💌 층층이의 ${daysCount === 7 ? '주간' : '월간'} 우편함`;
    body.innerHTML = `
      <div class="seg">
        <button class="seg-btn ${daysCount === 7 ? 'active' : ''}" data-rep-days="7" type="button">최근 7일 (주간)</button>
        <button class="seg-btn ${daysCount === 30 ? 'active' : ''}" data-rep-days="30" type="button">최근 30일 (월간)</button>
      </div>

      <div style="display:flex;align-items:center;gap:12px;background:var(--amber-soft);padding:12px;border-radius:14px;">
        <img class="mascot-pop" src="${ASSET_BASE}mascot_cheung_cheer.png" alt="층층이" onerror="this.style.display='none';" />
        <div style="font-size:0.9rem;flex:1;">
          <div><b>최근 ${daysCount}일 중 ${rep.litDays}일 (${litPct}%)</b> 불이 켜졌어요!</div>
          <div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap;">
            ${deltaBadge}
            <span class="pill pill-amber">👑 ${bestNum} ${esc(best.ko)}</span>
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

      ${isFloorEnabled('7F') ? `
        <div class="card" style="margin:0;">
          <div class="card-head" style="margin-bottom:6px;">
            <div class="card-title">🪐 ${displayFloorNum('7F')} 소비 성향 분석</div>
            <span class="pill pill-blue">${esc(sp.type)}</span>
          </div>
          <div style="font-size:0.88rem;font-weight:700;margin-bottom:4px;">${esc(sp.summary)}</div>
          <div class="row-sub">
            총 <b>${sp.totalSpend.toLocaleString()}원</b> (${sp.txCount}건 · 1회 평균 ${sp.avgPerTx.toLocaleString()}원) · 무지출 <b>${sp.noSpendDays}일</b>
          </div>

          ${sp.totalSpend > 0 ? `
            <div class="spend-split-bar" title="만족 / 필요 / 아쉬움 비율">
              <div class="spend-seg-good" style="width:${sp.goodPct}%;"></div>
              <div class="spend-seg-need" style="width:${sp.needPct}%;"></div>
              <div class="spend-seg-meh" style="width:${sp.mehPct}%;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;">
              <span>😊 만족 ${sp.goodPct}%</span>
              <span>✓ 필요 ${sp.needPct}%</span>
              <span>😅 아쉬움 ${sp.mehPct}%</span>
            </div>` : ''}

          ${rep.topCats.length ? `
            <div style="margin-bottom:8px;">
              ${rep.topCats.map(([cid, amt]) => {
                const c = EXPENSE_CATS.find(x => x.id === cid) || { icon: '💳', ko: cid };
                const pct = sp.totalSpend ? Math.round((amt / sp.totalSpend) * 100) : 0;
                return `<div style="margin-bottom:4px;"><div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:700;"><span>${c.icon} ${c.ko}</span><span>${amt.toLocaleString()}원 (${pct}%)</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div></div>`;
              }).join('')}
            </div>` : ''}

          <div class="list" style="gap:5px;">
            ${sp.advice.map(a => `<div class="rep-advice-line" style="font-size:0.83rem;">🌱 다음 한 걸음: ${esc(a)}</div>`).join('')}
          </div>
        </div>` : ''}

      <div class="card" style="margin:0;">
        <div class="card-head" style="margin-bottom:6px;">
          <div class="card-title">📊 층별 상세 분석 (톡 눌러 펼치기)</div>
          <div style="display:flex;gap:4px;">
            <button class="chip ${sortMode === 'floor' ? 'active' : ''}" data-rep-sort="floor" type="button">층 순서</button>
            <button class="chip ${sortMode === 'rank' ? 'active' : ''}" data-rep-sort="rank" type="button">활동 순</button>
          </div>
        </div>
        <div class="list">
          ${sortedStats.map(s => {
            const f = FLOOR_MAP[s.fid] || FLOOR_MAP['1F'];
            const dNum = displayFloorNum(s.fid);
            const lbl = floorLabel(s.fid, 'ko', store.config.devotionOn);
            const isOpen = expandedFloors.has(s.fid);
            return `
              <div class="rep-floor-row clickable" data-rep-toggle-floor="${s.fid}">
                <div class="rep-floor-head">
                  <div style="display:flex;align-items:center;gap:6px;font-weight:900;font-size:0.9rem;">
                    ${badgeImgHtml(f, 26)}
                    <span>${dNum} ${esc(lbl.name)}</span>
                    ${s.fid === rep.bestFloor && s.activeDays > 0 ? '<span class="pill pill-amber">👑 최고</span>' : ''}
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
                    <div><b>🔍 층층이의 관찰:</b> ${esc(s.analysis)}</div>
                    <div class="rep-advice-line">🌱 다음 한 걸음: ${esc(s.nextStep)}</div>
                  </div>` : ''}
              </div>`;
          }).join('')}
        </div>
      </div>

      ${isFloorEnabled('9F') ? `
        <div class="card" style="margin:0;">
          <div class="card-title" style="margin-bottom:6px;">🧒 ${displayFloorNum('9F')} 아이방 4대 영역 도장</div>
          <div class="choice-grid-4">
            ${KID_PILLARS.map(p => `<div class="pill ${p.cls}" style="justify-content:center;padding:6px;">${p.icon} ${p.ko} ${rep.kidTotals[p.id] || 0}회</div>`).join('')}
          </div>
        </div>` : ''}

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
    body.querySelectorAll('[data-rep-toggle-floor]').forEach(el => {
      el.onclick = () => {
        const fid = el.dataset.repToggleFloor;
        if (expandedFloors.has(fid)) expandedFloors.delete(fid);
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
    step: 1, fontScale: store.config.fontScale || 'md', simpleMode: Boolean(store.config.simpleMode),
    enabledFloors: [...FLOOR_ORDER],
    devotionOn: Boolean(store.config.devotionOn), kidsCount: store.config.children?.length || 1,
    houseMood: store.config.houseMood || 'french_wood', hobbies: [...(store.config.hobbies || ['독서', '음악 감상'])],
    readingGenres: [...(store.config.readingGenres || ['essay', 'health'])]
  };
  const body = document.getElementById('onboardingBody');

  function draw() {
    if (ob.step === 1) {
      body.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;">
          <img class="mascot-pop" src="${ASSET_BASE}mascot_cheung_wink.png" alt="층층이" onerror="this.style.display='none';" />
          <div><b>1/4 · 화면 글자 크기를 골라주세요</b><div class="row-sub">누르는 즉시 크기를 미리 볼 수 있고, 설정에서 언제든 바꿀 수 있어요.</div></div>
        </div>
        <div class="choice-stack">
          <button class="choice-card ${ob.fontScale === 'sm' && !ob.simpleMode ? 'selected' : ''}" data-ob-view="sm:0" type="button"><b>작게</b><div class="row-sub">한 화면에 여러 기록을 넉넉히 표시</div></button>
          <button class="choice-card ${ob.fontScale === 'md' && !ob.simpleMode ? 'selected' : ''}" data-ob-view="md:0" type="button"><b>보통 (추천)</b><div class="row-sub">편안한 글자 크기 · 체크와 글쓰기 모두 사용</div></button>
          <button class="choice-card ${ob.fontScale === 'lg' && !ob.simpleMode ? 'selected' : ''}" data-ob-view="lg:0" type="button"><b>크게</b><div class="row-sub">시원하게 읽기 좋은 큼직한 글자</div></button>
          <button class="choice-card ${ob.fontScale === 'xl' || ob.simpleMode ? 'selected' : ''}" data-ob-view="xl:1" type="button"><b>아주 크게 (간편 모드)</b><div class="row-sub">아주 큰 글자 · 버튼 체크 위주로 단순하게</div></button>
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
          <button class="choice-card ${ob.devotionOn ? 'selected' : ''}" data-ob-dev="1" type="button"><b>🙏 2F 말씀 · 기도 ${ob.devotionOn ? '✓' : ''}</b><div class="row-sub">2층 마음방 안에 함께 열기</div></button>
        </div>
        ${ob.enabledFloors.includes('9F') ? `
          <div class="form-group"><label>아이방 인원 수</label>
            <div class="choice-grid-3">${[1, 2, 3].map(n => `<button class="choice-card compact ${ob.kidsCount === n ? 'selected' : ''}" data-ob-kids="${n}" type="button">${n}명</button>`).join('')}</div>
          </div>` : ''}
        <div class="grid-2"><button class="btn btn-soft" id="obPrev" type="button">← 이전</button><button class="btn btn-primary" id="obNext" type="button">다음 →</button></div>`;
    } else if (ob.step === 3) {
      body.innerHTML = `
        <div><b>3/4 · 습관으로 집을 꾸미는 방법</b><div class="row-sub">처음엔 빈 방으로 시작해요. 아래 아이템함에서 하나씩 꾸며보세요!</div></div>
        <div class="list">
          <div class="todo-row"><span style="font-size:1.5rem;">✦</span><div class="row-main"><div class="row-title">별빛 코인</div><div class="row-sub">습관 체크·선물 상자로 모아 [상점]에서 새 아이템을 열어요.</div></div></div>
          <div class="todo-row"><span style="font-size:1.5rem;">💧</span><div class="row-main"><div class="row-title">물방울</div><div class="row-sub">건강방·마음방 체크로 모아 화분과 옥상 정원에 물을 줘요.</div></div></div>
          <div class="todo-row"><span style="font-size:1.5rem;">🌱</span><div class="row-main"><div class="row-title">씨앗</div><div class="row-sub">살림·아이·알뜰·공부·취미방 체크로 모아 옥상 새 친구에게 모이를 줘요.</div></div></div>
          <div class="todo-row"><span style="font-size:1.5rem;">🔒</span><div class="row-main"><div class="row-title">잠긴 아이템 해금</div><div class="row-sub">불 켜진 날·물 주기·습관 횟수를 채우면 잠긴 아이템이 하나씩 열려요!</div></div></div>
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
      const children = ob.enabledFloors.includes('9F') ? Array.from({ length: Math.max(1, ob.kidsCount) }, (_, i) => ({ id: `k${i + 1}`, name: i === 0 ? '첫째' : i === 1 ? '둘째' : '셋째' })) : [];
      const preset = buildPreset({ ...ob, children });
      store.config = { ...store.config, ...preset.config, onboarded: true };
      if (!store.routines.length) store.routines = preset.routines;
      else store.config.enabledFloors.forEach(ensureDefaultRoutines);
      try {
        localStorage.setItem('layer_day_fontscale', ob.fontScale);
        localStorage.setItem('layer_day_simple', ob.simpleMode ? '1' : '0');
        localStorage.setItem('layer_day_mood', ob.houseMood);
      } catch {}
      document.documentElement.setAttribute('data-fontscale', ob.fontScale);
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

export function openSettingsModal(ctx, onRerender, onGcalSync, toast) {
  let tab = ctx.settingsTab || 'floors';
  const body = document.getElementById('settingsBody');

  async function draw() {
    ctx.settingsTab = tab;
    const tabsHtml = `
      <div class="seg">
        <button class="seg-btn ${tab === 'floors' ? 'active' : ''}" data-stab="floors" type="button">층·방</button>
        <button class="seg-btn ${tab === 'view' ? 'active' : ''}" data-stab="view" type="button">글자·화면</button>
        <button class="seg-btn ${tab === 'gcal' ? 'active' : ''}" data-stab="gcal" type="button">캘린더</button>
        <button class="seg-btn ${tab === 'backup' ? 'active' : ''}" data-stab="backup" type="button">백업·초기화</button>
      </div>`;

    if (tab === 'floors') {
      const baseFloors = FLOORS.filter(f => f.alwaysOn);
      const optFloors = FLOORS.filter(f => !f.alwaysOn);
      const kidsCnt = store.config.children?.length || 1;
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
              <div class="row-main"><div class="row-title">↳ 🙏 2F 말씀 · 기도 함께 쓰기</div></div>
              <button class="switch ${store.config.devotionOn ? 'on' : ''}" data-toggle-dev="1" type="button"></button>
            </div>`;
        } else if (f.id === '9F' && on) {
          sub = `
            <div class="todo-row sub-setting-row" style="flex-wrap:wrap;">
              <div class="row-main"><div class="row-title">↳ 🧒 ${floorTag} 아이방 인원 수</div></div>
              <div style="display:flex;gap:5px;">
                ${[1, 2, 3].map(n => `<button class="btn ${kidsCnt === n ? 'btn-primary' : 'btn-soft'} btn-sm" style="padding:4px 9px;" data-set-kids="${n}" type="button">${n}명</button>`).join('')}
              </div>
            </div>`;
        }
        return `
          <div class="todo-row settings-floor-row">
            ${badgeImgHtml(f, 26)}
            <div class="row-main"><div class="row-title"><span class="pill ${on ? 'pill-accent' : ''}" style="padding:1px 7px;font-size:0.74rem;margin-right:4px;">${floorTag}</span>${esc(f.ko)}</div><div class="row-sub">${esc(f.descKo)}</div></div>
            ${rightCtrl}
          </div>${sub}`;
      };

      body.innerHTML = `${tabsHtml}
        <div class="row-sub">켜져 있는 방만 <b>1F부터 자동으로 층 번호</b>가 매겨져요.</div>
        <div class="settings-group-lbl">📌 기본 층 (항상 켜짐)</div>
        <div class="list settings-floor-list">${baseFloors.map(rowHtml).join('')}</div>
        <div class="settings-group-lbl">🧩 선택 층 (안 쓰는 방은 OFF로 숨기기)</div>
        <div class="list settings-floor-list">${optFloors.map(rowHtml).join('')}</div>
        <button class="btn btn-soft" id="reopenObBtn" type="button">🏠 입주 안내 다시 보기</button>`;
    } else if (tab === 'view') {
      const fs = store.config.fontScale || 'md';
      const wLoc = store.config.wisdomLocation || 'B1';
      const curMood = store.config.houseMood || 'french_wood';
      body.innerHTML = `${tabsHtml}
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
        <div class="todo-row"><div class="row-main"><div class="row-title">간편 모드 (체크 위주)</div><div class="row-sub">긴 글쓰기 칸을 접어 더 쉽게 사용</div></div><button class="switch ${store.config.simpleMode ? 'on' : ''}" data-toggle-simple="1" type="button"></button></div>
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
      const names = ['첫째', '둘째', '셋째'];
      store.config.children = Array.from({ length: n }, (_, i) => store.config.children?.[i] || { id: `k${i + 1}`, name: names[i] });
      saveConfig({ immediate: true }); onRerender(); draw();
    });
    body.querySelector('[data-toggle-dev]')?.addEventListener('click', () => { store.config.devotionOn = !store.config.devotionOn; saveConfig({ immediate: true }); onRerender(); draw(); });
    body.querySelector('#reopenObBtn')?.addEventListener('click', () => { closeModal('settingsModal'); openOnboardingModal(onRerender); });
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
      if (confirm('모든 층(옥상 포함)에 배치된 꾸미기 아이템을 전부 치울까요?\n(보유한 아이템과 습관 기록은 그대로 유지돼요)')) {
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
          <img class="mascot-pop" style="width:120px;height:120px;margin:0 auto 8px;" src="${ASSET_BASE}mascot_cheung_letter.png" alt="층층이" onerror="this.style.display='none';" />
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
  document.getElementById('editorBody').innerHTML = list.length ? `
    <div class="list">
      ${list.slice(0, 30).map(m => {
        const st = EMOTION_STAMPS.find(s => s.id === m.stampId) || EMOTION_STAMPS[0];
        const blur = m.mode === 'release' ? 'blur-privacy' : '';
        return `<div class="note-card"><div style="display:flex;justify-content:space-between;"><span class="pill">${st.icon} ${st.ko} · ${m.date}</span><span class="pill">${m.mode === 'release' ? '☁️ 흘려보냄' : '💌 보관'}</span></div><div class="${blur}" onclick="this.classList.toggle('revealed')">${esc(m.text || '(우표만 붙인 편지)')}</div></div>`;
      }).join('')}
    </div>` : `<div class="empty">아직 우체통에 넣은 편지가 없어요.</div>`;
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
  document.getElementById('editorModalTitle').textContent = '📚 책장에 책 꽂기';
  document.getElementById('editorBody').innerHTML = `
    <div class="form-group"><label>책 제목</label><input class="input" id="bkTitle" placeholder="예: 쇼펜하우어 인생수업" /></div>
    <div class="form-group"><label>지은이 (선택)</label><input class="input" id="bkAuthor" /></div>
    <button class="btn btn-primary" id="bkSaveBtn" type="button">책장에 꽂기</button>`;
  document.getElementById('bkSaveBtn').onclick = async () => {
    const title = document.getElementById('bkTitle').value.trim(); if (!title) return;
    await saveBook({ id: genId('bk'), title, author: document.getElementById('bkAuthor').value.trim(), status: 'reading' });
    closeModal('editorModal'); onDone();
  };
  openModal('editorModal');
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
