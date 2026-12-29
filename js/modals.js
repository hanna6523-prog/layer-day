import { FLOORS, FLOOR_ORDER_TOWER, MOODS, ROUTINE_EXAMPLES, buildPreset, floorLabel } from './config.js';
import { renderItemVisual } from './decor.js';
import { store, esc, genId, getLocalDateStr, isFloorEnabled, saveBook, saveConfig, saveNote } from './store.js';

export function openRewardModal(ctx, res) {
  const { state, T } = ctx;
  const body = document.getElementById('rewardBody');
  if (res.type === 'item' && res.item) {
    body.innerHTML = `
      <div style="text-align:center;padding:12px 0;">
        <div class="item-thumb" style="width:96px;height:96px;margin:0 auto 10px;">${renderItemVisual(res.item.id, 72)}</div>
        <h3 style="margin:6px 0 4px;">${esc(res.item.ko)}</h3>
        <p class="row-sub">새 소품을 얻었어요!</p>
      </div>
      <button class="btn btn-primary" id="rwPlaceBtn" type="button">${T('placeNowBtn')}</button>
    `;
    document.getElementById('rwPlaceBtn').onclick = () => {
      document.getElementById('rewardModal').classList.remove('open');
      state.decorFloor = '2F'; state.decorSlot = res.item.slot; state.floor = 'decor'; ctx.render();
    };
  } else {
    body.innerHTML = `<div style="text-align:center;padding:14px 0;"><div style="font-size:2.6rem;">✨</div><h3>✦ +${res.coins}</h3><p class="row-sub">별빛 조각을 받았어요!</p></div>`;
  }
  document.getElementById('rewardModal').classList.add('open');
}

export function openElevator(ctx) {
  const { state, T, lang } = ctx;
  const body = document.getElementById('elevatorBody');
  body.innerHTML = `
    <div class="elev-grid">
      ${FLOOR_ORDER_TOWER.filter(fid => isFloorEnabled(fid)).map(fid => `
        <button class="elev-btn ${state.floor === fid ? 'active' : ''}" data-ev="${fid}" type="button">
          <span class="floor-num">${fid}</span><strong>${esc(floorLabel(fid, lang).name)}</strong>
        </button>
      `).join('')}
    </div>
    <button class="btn btn-soft" id="evDecorBtn" type="button">🛋️ ${T('bnDecor')}</button>
  `;
  body.querySelectorAll('[data-ev]').forEach(el => el.onclick = () => { document.getElementById('elevatorModal').classList.remove('open'); ctx.rideElevatorTo(el.dataset.ev); });
  document.getElementById('evDecorBtn').onclick = () => { document.getElementById('elevatorModal').classList.remove('open'); state.floor = 'decor'; ctx.render(); };
  document.getElementById('elevatorModal').classList.add('open');
}

export function openRoutineAddModal(ctx, floorId, roomId) {
  const { T } = ctx;
  const key = roomId?.startsWith('kid_') ? 'kid' : roomId;
  const examples = ROUTINE_EXAMPLES[key] || [];
  const body = document.getElementById('editorBody');
  document.getElementById('editorModalTitle').textContent = T('addItemBtn');
  body.innerHTML = `
    <input class="input" id="rtNewLabel" placeholder="직접 적기 (예: CCA 주스, 3줄 인출)" />
    <label class="todo-row" style="cursor:pointer;"><span class="row-main row-title">★ 로비에 고정하기</span><input type="checkbox" id="rtNewPin" style="width:18px;height:18px;" /></label>
    <button class="btn btn-primary" id="rtAddSave" type="button">${T('add')}</button>
    ${examples.length ? `<div class="form-group"><label>추천 예시 (누르면 바로 추가)</label><div class="tag-pick">${examples.map(ex => `<button class="tag-btn" data-ex="${esc(ex)}" type="button">+ ${esc(ex)}</button>`).join('')}</div></div>` : ''}
  `;
  const addItem = (label, pin = false) => {
    if (!label.trim()) return;
    store.routines.push({ id: genId('rt'), floorId, roomId, label: label.trim(), pinned: pin, kidScope: roomId === 'kid_shared' ? 'shared' : 'none' });
    saveConfig(); document.getElementById('editorModal').classList.remove('open'); ctx.render();
  };
  document.getElementById('rtAddSave').onclick = () => addItem(document.getElementById('rtNewLabel').value, document.getElementById('rtNewPin').checked);
  body.querySelectorAll('[data-ex]').forEach(el => el.onclick = () => addItem(el.dataset.ex, false));
  document.getElementById('editorModal').classList.add('open');
}

export function openRoutineEditModal(ctx, rtId) {
  const { T } = ctx;
  const rt = store.routines.find(r => r.id === rtId); if (!rt) return;
  const body = document.getElementById('editorBody');
  document.getElementById('editorModalTitle').textContent = T('edit');
  body.innerHTML = `
    <input class="input" id="rtEditLabel" value="${esc(rt.label)}" />
    <label class="todo-row" style="cursor:pointer;"><span class="row-main row-title">★ 로비 고정</span><input type="checkbox" id="rtEditPin" ${rt.pinned ? 'checked' : ''} style="width:18px;height:18px;" /></label>
    <div class="grid-2">
      <button class="btn btn-danger" id="rtDelBtn" type="button">${T('del')}</button>
      <button class="btn btn-primary" id="rtSaveBtn" type="button">${T('save')}</button>
    </div>
  `;
  document.getElementById('rtSaveBtn').onclick = () => { rt.label = document.getElementById('rtEditLabel').value.trim() || rt.label; rt.pinned = document.getElementById('rtEditPin').checked; saveConfig(); document.getElementById('editorModal').classList.remove('open'); ctx.render(); };
  document.getElementById('rtDelBtn').onclick = () => { if (!confirm(T('confirmDel'))) return; store.routines = store.routines.filter(x => x.id !== rtId); saveConfig(); document.getElementById('editorModal').classList.remove('open'); ctx.render(); };
  document.getElementById('editorModal').classList.add('open');
}

export function openOnboarding(ctx, isReset = false) {
  const { state, T, lang } = ctx;
  const ob = { preset: store.config.preset || 'family', mindMode: store.config.mindMode || 'mind', fontScale: store.config.fontScale || 'normal', hasChildren: Boolean(store.config.hasChildren), kids: (store.config.children?.length ? store.config.children : [{ id: 'ch1', name: '첫째' }]) };
  document.getElementById('closeOnboardX').style.display = isReset ? 'inline-flex' : 'none';
  const draw = () => {
    const body = document.getElementById('onboardingBody');
    body.innerHTML = `
      <div class="form-group"><label>1. 시작 스타일</label>
        <div class="choice-stack">${Object.entries(T('presets')).map(([k, v]) => `<button class="choice-card ${ob.preset === k ? 'selected' : ''}" data-obp="${k}" type="button"><strong>${v.title}</strong><div class="row-sub">${v.desc}</div></button>`).join('')}</div>
      </div>
      <div class="form-group"><label>2. 글자 크기</label>
        <div class="seg">${[['normal', '보통'], ['large', '크게'], ['xlarge', '아주 크게']].map(([k, l]) => `<button class="seg-btn ${ob.fontScale === k ? 'active' : ''}" data-fs="${k}" type="button">${l}</button>`).join('')}</div>
      </div>
      <div class="form-group"><label>3. 마음 기록 방식</label>
        <div class="choice-grid">
          <button class="choice-card compact ${ob.mindMode === 'mind' ? 'selected' : ''}" data-obm="mind" type="button">🌿 마음 · 성찰</button>
          <button class="choice-card compact ${ob.mindMode === 'faith' ? 'selected' : ''}" data-obm="faith" type="button">✝️ 신앙 · 묵상</button>
        </div>
      </div>
      <div class="form-group"><label>4. 아이 호수 발급 (403호~)</label>
        <div class="choice-grid">
          <button class="choice-card compact ${!ob.hasChildren ? 'selected' : ''}" data-obk="no" type="button">없음</button>
          <button class="choice-card compact ${ob.hasChildren ? 'selected' : ''}" data-obk="yes" type="button">함께해요</button>
        </div>
        ${ob.hasChildren ? `<div class="chip-bar" style="margin-top:6px;">${[1, 2, 3].map(n => `<button class="chip ${ob.kids.length === n ? 'active' : ''}" data-kn="${n}" type="button">${n}명</button>`).join('')}</div>${ob.kids.map((c, i) => `<input class="input" data-kname="${i}" value="${esc(c.name)}" placeholder="아이 ${i + 1} 애칭" style="margin-top:5px;" />`).join('')}` : ''}
      </div>
      <button class="btn btn-primary" id="obDoneBtn" type="button" style="width:100%;padding:12px;">${T('obStart')}</button>
    `;
    body.querySelectorAll('[data-obp]').forEach(el => el.onclick = () => { ob.preset = el.dataset.obp; if (ob.preset === 'family') ob.hasChildren = true; draw(); });
    body.querySelectorAll('[data-fs]').forEach(el => el.onclick = () => { ob.fontScale = el.dataset.fs; document.documentElement.setAttribute('data-fontscale', ob.fontScale); draw(); });
    body.querySelectorAll('[data-obm]').forEach(el => el.onclick = () => { ob.mindMode = el.dataset.obm; draw(); });
    body.querySelectorAll('[data-obk]').forEach(el => el.onclick = () => { ob.hasChildren = el.dataset.obk === 'yes'; draw(); });
    body.querySelectorAll('[data-kn]').forEach(el => el.onclick = () => { const n = Number(el.dataset.kn); while (ob.kids.length < n) ob.kids.push({ id: genId('ch'), name: `${ob.kids.length + 1}째` }); ob.kids = ob.kids.slice(0, n); draw(); });
    document.getElementById('obDoneBtn').onclick = () => {
      const kids = ob.hasChildren ? ob.kids.map((c, i) => ({ id: c.id || genId('ch'), name: (body.querySelector(`[data-kname="${i}"]`)?.value || '').trim() || `아이 ${i + 1}` })) : [];
      const built = buildPreset(ob.preset, ob.mindMode, kids, lang);
      Object.assign(store, built);
      store.config.fontScale = ob.fontScale; store.config.onboarded = true;
      try { localStorage.setItem('layer_day_fontscale', ob.fontScale); } catch {}
      document.documentElement.setAttribute('data-fontscale', ob.fontScale);
      state.floor = '1F'; saveConfig({ immediate: true });
      document.getElementById('onboardingModal').classList.remove('open'); ctx.render();
    };
  };
  draw(); document.getElementById('onboardingModal').classList.add('open');
}

export function openSettings(ctx, tab = 'spaces') {
  const { state, T, lang } = ctx; state.settingsTab = tab;
  const draw = () => {
    const body = document.getElementById('settingsBody'); const st = state.settingsTab;
    let inner = '';
    if (st === 'spaces') {
      inner = `<div class="list">${FLOORS.map(f => {
        const on = isFloorEnabled(f.id); const info = floorLabel(f.id, lang);
        return `<div class="todo-row"><span class="floor-num">${f.id}</span><div class="row-main"><div class="row-title">${f.icon} ${esc(info.name)}</div><div class="row-sub">${esc(info.desc)}</div></div>${f.alwaysOn ? `<span class="pill pill-accent">${T('alwaysOn')}</span>` : `<button class="switch ${on ? 'on' : ''}" data-sw="${f.id}" type="button"></button>`}</div>`;
      }).join('')}</div><button class="btn btn-soft" id="reObBtn" type="button">${T('rerunOb')}</button>`;
    } else if (st === 'routines') {
      inner = `<div class="list">${(store.routines || []).map(r => `<div class="todo-row"><div class="row-main"><div class="row-title">${esc(r.label)}</div><div class="row-sub">${r.floorId}</div></div><button class="btn btn-sm ${r.pinned ? 'btn-primary' : 'btn-soft'}" data-sp="${r.id}" type="button">${r.pinned ? '★' : '☆'}</button><button class="btn btn-sm" data-se="${r.id}" type="button">${T('edit')}</button></div>`).join('')}</div>`;
    } else if (st === 'display') {
      inner = `
        <div class="form-group"><label>${T('fontScaleLbl')}</label><div class="seg">${[['normal', '보통'], ['large', '크게'], ['xlarge', '아주 크게']].map(([k, l]) => `<button class="seg-btn ${store.config.fontScale === k ? 'active' : ''}" data-dfs="${k}" type="button">${l}</button>`).join('')}</div></div>
        <div class="form-group"><label>${T('favTabLbl')}</label><select class="input" id="favSel">${FLOOR_ORDER_TOWER.filter(x => x !== '1F').map(fid => `<option value="${fid}" ${store.config.favFloor === fid ? 'selected' : ''}>${fid} ${esc(floorLabel(fid, lang).name)}</option>`).join('')}</select></div>
        <div class="seg"><button class="seg-btn ${lang === 'ko' ? 'active' : ''}" data-l="ko" type="button">한국어</button><button class="seg-btn ${lang === 'en' ? 'active' : ''}" data-l="en" type="button">English</button></div>
      `;
    } else {
      inner = `<button class="btn btn-sm" id="expBtn" type="button">JSON 백업 내려받기</button>`;
    }
    body.innerHTML = `<div class="seg">${[['spaces', T('stSpaces')], ['routines', T('stRoutines')], ['display', T('stDisplay')], ['backup', T('stBackup')]].map(([k, l]) => `<button class="seg-btn ${st === k ? 'active' : ''}" data-st="${k}" type="button">${l}</button>`).join('')}</div>${inner}`;
    body.querySelectorAll('[data-st]').forEach(el => el.onclick = () => { state.settingsTab = el.dataset.st; draw(); });
    body.querySelectorAll('[data-sw]').forEach(el => el.onclick = () => { const fid = el.dataset.sw; if (isFloorEnabled(fid)) store.config.enabledFloors = store.config.enabledFloors.filter(x => x !== fid); else store.config.enabledFloors.push(fid); saveConfig(); ctx.render(); draw(); });
    const ro = document.getElementById('reObBtn'); if (ro) ro.onclick = () => { document.getElementById('settingsModal').classList.remove('open'); openOnboarding(ctx, true); };
    body.querySelectorAll('[data-sp]').forEach(el => el.onclick = () => { const r = store.routines.find(x => x.id === el.dataset.sp); if (r) { r.pinned = !r.pinned; saveConfig(); ctx.render(); draw(); } });
    body.querySelectorAll('[data-se]').forEach(el => el.onclick = () => { document.getElementById('settingsModal').classList.remove('open'); openRoutineEditModal(ctx, el.dataset.se); });
    body.querySelectorAll('[data-dfs]').forEach(el => el.onclick = () => { store.config.fontScale = el.dataset.dfs; try { localStorage.setItem('layer_day_fontscale', el.dataset.dfs); } catch {} document.documentElement.setAttribute('data-fontscale', el.dataset.dfs); saveConfig(); draw(); });
    const fs = document.getElementById('favSel'); if (fs) fs.onchange = (e) => { store.config.favFloor = e.target.value; saveConfig(); ctx.render(); };
    body.querySelectorAll('[data-l]').forEach(el => el.onclick = () => { ctx.setLang(el.dataset.l); draw(); });
    const eb = document.getElementById('expBtn'); if (eb) eb.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' })); a.download = `layerday_${getLocalDateStr()}.json`; a.click(); };
  };
  draw(); document.getElementById('settingsModal').classList.add('open');
}

// 독서 3단 회로 (기억할 문장 → 나의 질문 → 삶에 적용 1줄)
export function openNoteModal(ctx, existing = null, preset = {}) {
  const { T, lang } = ctx;
  const body = document.getElementById('editorBody');
  const presetBook = preset.bookId ? store.books[preset.bookId] : null;
  document.getElementById('editorModalTitle').textContent = T('mindWriteBtn');
  body.innerHTML = `
    <div class="grid-2"><input class="input" id="ntDate" type="date" value="${esc(existing?.date || preset.date || getLocalDateStr())}" /><select class="input" id="ntMood"><option value="">기분</option>${MOODS.map(m => `<option value="${m.id}" ${existing?.mood === m.id ? 'selected' : ''}>${m.icon} ${lang === 'ko' ? m.ko : m.en}</option>`).join('')}</select></div>
    <input class="input" id="ntTitle" value="${esc(existing?.title || presetBook?.title || '')}" placeholder="제목 또는 책 이름 (선택)" />
    <textarea class="input" id="ntQuote" style="min-height:54px;" placeholder="1) 기억할 문장 · 구절">${esc(existing?.verseOrQuote || '')}</textarea>
    <input class="input" id="ntQuestion" value="${esc(existing?.question || '')}" placeholder="2) 이 문장에서 떠오른 나의 질문 (하브루타)" />
    <input class="input" id="ntApply" value="${esc(existing?.applyLine || '')}" placeholder="3) 오늘 내 삶에 적용할 1줄" />
    <textarea class="input" id="ntBody" style="min-height:84px;" placeholder="자유로운 생각·일기 (선택)">${esc(existing?.body || '')}</textarea>
    <button class="btn btn-primary" id="ntSave" type="button">${T('save')}</button>
  `;
  document.getElementById('ntSave').onclick = async () => {
    const note = {
      id: existing?.id || genId('nt'),
      date: document.getElementById('ntDate').value || getLocalDateStr(),
      mood: document.getElementById('ntMood').value,
      title: document.getElementById('ntTitle').value.trim(),
      verseOrQuote: document.getElementById('ntQuote').value.trim(),
      question: document.getElementById('ntQuestion').value.trim(),
      applyLine: document.getElementById('ntApply').value.trim(),
      body: document.getElementById('ntBody').value.trim()
    };
    if (!note.title && !note.verseOrQuote && !note.question && !note.applyLine && !note.body) return;
    await saveNote(note, existing?.date || null);
    document.getElementById('editorModal').classList.remove('open'); ctx.render();
  };
  document.getElementById('editorModal').classList.add('open');
}

export function openBookModal(ctx) {
  const { T } = ctx;
  const body = document.getElementById('editorBody');
  document.getElementById('editorModalTitle').textContent = T('addBook');
  body.innerHTML = `
    <input class="input" id="bkTitle" placeholder="책 제목 *" />
    <input class="input" id="bkAuthor" placeholder="저자" />
    <input class="input" id="bkWhy" placeholder="이 책을 고른 이유 · 기대하는 질문 (선택)" />
    <select class="input" id="bkStatus"><option value="reading">읽는 중</option><option value="done">완독 (+25✦)</option></select>
    <button class="btn btn-primary" id="bkSave" type="button">${T('save')}</button>
  `;
  document.getElementById('bkSave').onclick = async () => {
    const title = document.getElementById('bkTitle').value.trim(); if (!title) return;
    await saveBook({ id: genId('bk'), title, author: document.getElementById('bkAuthor').value.trim(), why: document.getElementById('bkWhy').value.trim(), status: document.getElementById('bkStatus').value });
    document.getElementById('editorModal').classList.remove('open'); ctx.render();
  };
  document.getElementById('editorModal').classList.add('open');
}
