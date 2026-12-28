import { FLOORS, FLOOR_ORDER_TOWER, MOODS, buildPreset, chipLabel, floorLabel } from './config.js';
import { store, currentUser, esc, genId, getLocalDateStr, saveConfig, saveNote, saveBook, isFloorEnabled } from './store.js';

export function openElevator(ctx) {
  const { state, T, lang } = ctx;
  const body = document.getElementById('elevatorBody');
  const floors = FLOOR_ORDER_TOWER.filter(fid => isFloorEnabled(fid));
  body.innerHTML = `
    <div class="elev-grid">
      ${floors.map(fid => {
        const info = floorLabel(fid, lang);
        const rm = store.decor.rooms[fid] || {};
        const cnt = Object.values(rm.slots || {}).filter(Boolean).length;
        return `
          <button class="elev-btn ${state.floor === fid ? 'active' : ''}" data-elev-go="${fid}" type="button">
            <span class="floor-num">${fid}</span>
            <strong>${esc(info.name)}</strong>
            <span class="row-sub">${lang === 'ko' ? `배치 소품 ${cnt}개` : `${cnt} items`}</span>
          </button>
        `;
      }).join('')}
    </div>
    <button class="btn btn-soft" id="elevDecorBtn" type="button">🛋️ ${T('bnDecor')}</button>
  `;
  body.querySelectorAll('[data-elev-go]').forEach(el => el.onclick = () => {
    document.getElementById('elevatorModal').classList.remove('open');
    ctx.rideElevatorTo(el.dataset.elevGo);
  });
  document.getElementById('elevDecorBtn').onclick = () => {
    document.getElementById('elevatorModal').classList.remove('open');
    state.floor = 'decor'; ctx.render();
  };
  document.getElementById('elevatorModal').classList.add('open');
}

export function openOnboarding(ctx, isReset = false) {
  const { state, T, lang } = ctx;
  const ob = state.ob || {
    preset: store.config.preset || 'minimal',
    mindMode: store.config.mindMode || 'mind',
    hasChildren: Boolean(store.config.hasChildren),
    kidsCount: Math.max(1, (store.config.children || []).length || 1),
    children: (store.config.children && store.config.children.length) ? store.config.children : [{ id: 'ch1', name: '', ageBand: 'elemLow' }]
  };
  state.ob = ob;
  document.getElementById('closeOnboardX').style.display = isReset ? 'inline-flex' : 'none';

  const syncKidsArr = (n) => {
    ob.kidsCount = n;
    const arr = [...ob.children];
    while (arr.length < n) arr.push({ id: genId('ch'), name: '', ageBand: 'elemLow' });
    ob.children = arr.slice(0, n);
  };

  const draw = () => {
    const body = document.getElementById('onboardingBody');
    const ageBands = T('ageBands');
    body.innerHTML = `
      <div class="form-group">
        <label>${T('obPresetLbl')}</label>
        <div class="choice-stack">
          ${Object.entries(T('presets')).map(([k, v]) => `
            <button class="choice-card ${ob.preset === k ? 'selected' : ''}" data-obp="${k}" type="button"><strong>${v.title}</strong><span>${v.desc}</span></button>
          `).join('')}
        </div>
      </div>
      <div class="form-group">
        <label>${T('obMindLbl')}</label>
        <div class="choice-grid">
          <button class="choice-card ${ob.mindMode === 'faith' ? 'selected' : ''}" data-obm="faith" type="button"><strong>${T('mindFaith')}</strong></button>
          <button class="choice-card ${ob.mindMode === 'mind' ? 'selected' : ''}" data-obm="mind" type="button"><strong>${T('mindReflect')}</strong></button>
        </div>
      </div>
      <div class="form-group">
        <label>${T('obKidsLbl')}</label>
        <div class="choice-grid">
          <button class="choice-card compact ${!ob.hasChildren ? 'selected' : ''}" data-obk="no" type="button"><strong>${T('obKidsNo')}</strong></button>
          <button class="choice-card compact ${ob.hasChildren ? 'selected' : ''}" data-obk="yes" type="button"><strong>${T('obKidsYes')}</strong></button>
        </div>
        ${ob.hasChildren ? `
          <div class="edit-row" style="margin-top:6px;">
            <div class="chip-bar">
              ${[1, 2, 3, 4].map(n => `<button class="chip ${ob.kidsCount === n ? 'active' : ''}" data-kcnt="${n}" type="button">${n}${lang === 'ko' ? '명' : ''}</button>`).join('')}
            </div>
            ${ob.children.map((ch, idx) => `
              <div class="grid-2">
                <input class="input" data-kname="${idx}" value="${esc(ch.name)}" placeholder="${esc(T('obChildPh'))} ${idx + 1}" />
                <select class="input" data-kage="${idx}">
                  ${Object.entries(ageBands).map(([k, v]) => `<option value="${k}" ${ch.ageBand === k ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
      <button class="btn btn-primary" id="obDoneBtn" type="button" style="width:100%;padding:11px;">${T('obStart')}</button>
    `;
    body.querySelectorAll('[data-obp]').forEach(el => el.onclick = () => { ob.preset = el.dataset.obp; if (ob.preset === 'family') ob.hasChildren = true; draw(); });
    body.querySelectorAll('[data-obm]').forEach(el => el.onclick = () => { ob.mindMode = el.dataset.obm; draw(); });
    body.querySelectorAll('[data-obk]').forEach(el => el.onclick = () => { ob.hasChildren = el.dataset.obk === 'yes'; draw(); });
    body.querySelectorAll('[data-kcnt]').forEach(el => el.onclick = () => { syncKidsArr(Number(el.dataset.kcnt)); draw(); });
    document.getElementById('obDoneBtn').onclick = () => {
      const kids = ob.hasChildren ? ob.children.map((ch, i) => ({
        id: ch.id || genId('ch'),
        name: (body.querySelector(`[data-kname="${i}"]`)?.value || '').trim() || (lang === 'ko' ? `아이 ${i + 1}` : `Kid ${i + 1}`),
        ageBand: body.querySelector(`[data-kage="${i}"]`)?.value || 'elemLow'
      })) : [];
      const built = buildPreset(ob.preset, ob.mindMode, kids, ctx.lang);
      if (isReset) {
        store.config.preset = ob.preset; store.config.mindMode = ob.mindMode;
        store.config.hasChildren = kids.length > 0; store.config.children = kids;
        store.config.enabledFloors = built.config.enabledFloors; store.config.enabledChips = built.config.enabledChips;
      } else {
        Object.assign(store, built);
      }
      store.config.onboarded = true;
      state.floor = '1F';
      saveConfig({ immediate: true });
      document.getElementById('onboardingModal').classList.remove('open');
      ctx.render();
    };
  };
  draw();
  document.getElementById('onboardingModal').classList.add('open');
}

export function openSettings(ctx, tab = 'spaces') {
  const { state, T, lang } = ctx;
  state.settingsTab = tab;
  const draw = () => {
    const body = document.getElementById('settingsBody');
    const st = state.settingsTab;
    let inner = '';
    if (st === 'spaces') {
      inner = `
        <div class="list">
          ${FLOORS.map(f => {
            const on = isFloorEnabled(f.id);
            const info = floorLabel(f.id, lang);
            return `
              <div class="acc-row">
                <div class="acc-head">
                  <span class="floor-num">${f.id}</span>
                  <div class="row-main"><div class="row-title">${f.icon} ${esc(info.name)}</div><div class="row-sub">${esc(info.desc)}</div></div>
                  ${f.alwaysOn ? `<span class="pill pill-accent">${T('alwaysOn')}</span>` : `<button class="switch ${on ? 'on' : ''}" data-fl-sw="${f.id}" type="button"></button>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="row-sub">${T('hideSafeNote')}</div>
        <button class="btn btn-soft" id="rerunObBtn" type="button">${T('rerunOb')}</button>
      `;
    } else if (st === 'routines') {
      inner = `
        <div class="list">
          ${(store.routines || []).map(r => `
            <div class="todo-row">
              <div class="row-main"><div class="row-title">${esc(r.label)}</div><div class="row-sub">${r.floorId}</div></div>
              <button class="btn btn-sm ${r.pinned ? 'btn-primary' : 'btn-soft'}" data-pin="${r.id}" type="button">${r.pinned ? '★' : '☆'}</button>
            </div>
          `).join('')}
        </div>
      `;
    } else if (st === 'display') {
      inner = `
        <div class="seg">
          <button class="seg-btn ${lang === 'ko' ? 'active' : ''}" data-l="ko" type="button">한국어</button>
          <button class="seg-btn ${lang === 'en' ? 'active' : ''}" data-l="en" type="button">English</button>
        </div>
        <label class="todo-row" style="cursor:pointer;">
          <span class="row-main row-title">${lang === 'ko' ? '엘리베이터 효과음 (딩~)' : 'Elevator chime'}</span>
          <input type="checkbox" id="sndCk" ${store.config.soundOn ? 'checked' : ''} style="width:18px;height:18px;" />
        </label>
      `;
    } else {
      inner = `
        <div class="row-sub">${currentUser ? esc(currentUser.email) : T('localSave')}</div>
        <button class="btn btn-sm" id="expBtn" type="button">JSON Export</button>
      `;
    }
    body.innerHTML = `
      <div class="seg">
        ${[['spaces', T('stSpaces')], ['routines', T('stRoutines')], ['display', T('stDisplay')], ['backup', T('stBackup')]].map(([k, lbl]) => `<button class="seg-btn ${st === k ? 'active' : ''}" data-st="${k}" type="button">${lbl}</button>`).join('')}
      </div>
      ${inner}
    `;
    body.querySelectorAll('[data-st]').forEach(el => el.onclick = () => { state.settingsTab = el.dataset.st; draw(); });
    body.querySelectorAll('[data-fl-sw]').forEach(el => el.onclick = () => {
      const fid = el.dataset.flSw;
      if (isFloorEnabled(fid)) store.config.enabledFloors = store.config.enabledFloors.filter(x => x !== fid);
      else store.config.enabledFloors.push(fid);
      saveConfig(); ctx.render(); draw();
    });
    const rb = document.getElementById('rerunObBtn');
    if (rb) rb.onclick = () => { document.getElementById('settingsModal').classList.remove('open'); openOnboarding(ctx, true); };
    body.querySelectorAll('[data-pin]').forEach(el => el.onclick = () => { const r = store.routines.find(x => x.id === el.dataset.pin); if (r) { r.pinned = !r.pinned; saveConfig(); ctx.render(); draw(); } });
    body.querySelectorAll('[data-l]').forEach(el => el.onclick = () => { ctx.setLang(el.dataset.l); draw(); });
    const sc = document.getElementById('sndCk');
    if (sc) sc.onchange = (e) => { store.config.soundOn = e.target.checked; saveConfig(); };
    const eb = document.getElementById('expBtn');
    if (eb) eb.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' })); a.download = `layerday_${getLocalDateStr()}.json`; a.click(); };
  };
  draw();
  document.getElementById('settingsModal').classList.add('open');
}

export function openNoteModal(ctx, existing = null, preset = {}) {
  const { T, lang } = ctx;
  const tagsPool = ['diary', 'meditation', 'reading', 'thought', 'gratitude'];
  const picked = new Set(existing?.tags || preset.tags || ['diary']);
  const books = Object.values(store.books || {});
  const body = document.getElementById('editorBody');
  document.getElementById('editorModalTitle').textContent = T('mindWriteBtn');
  body.innerHTML = `
    <div class="grid-2">
      <input class="input" id="ntDate" type="date" value="${esc(existing?.date || preset.date || getLocalDateStr())}" />
      <select class="input" id="ntMood">
        <option value="">-</option>
        ${MOODS.map(m => `<option value="${m.id}" ${existing?.mood === m.id ? 'selected' : ''}>${m.icon} ${lang === 'ko' ? m.ko : m.en}</option>`).join('')}
      </select>
    </div>
    <div class="tag-pick">
      ${tagsPool.map(tg => `<button class="tag-btn ${picked.has(tg) ? 'selected' : ''}" data-tg="${tg}" type="button">${esc(chipLabel(tg, store.config.mindMode, lang))}</button>`).join('')}
    </div>
    <div class="chip-bar">
      ${books.map(b => `<button class="chip ${(existing?.bookId || preset.bookId) === b.id ? 'active' : ''}" data-bkpick="${b.id}" type="button">📖 ${esc(b.title)}</button>`).join('')}
    </div>
    <input class="input" id="ntBookTitle" value="${esc(existing?.bookTitle || '')}" placeholder="${lang === 'ko' ? '책 제목 (선택 · 바로 적어도 됨)' : 'Book title (optional)'}" />
    <input class="input" id="ntTitle" value="${esc(existing?.title || '')}" placeholder="${lang === 'ko' ? '제목 (선택)' : 'Title (optional)'}" />
    <textarea class="input" id="ntQuote" style="min-height:54px;" placeholder="${lang === 'ko' ? '기억할 문장·구절 (선택)' : 'Memorable quote (optional)'}">${esc(existing?.verseOrQuote || '')}</textarea>
    <textarea class="input" id="ntBody" style="min-height:120px;" placeholder="${lang === 'ko' ? '오늘의 일기, 묵상, 내 생각을 편하게 적어보세요.' : 'Write freely...'}">${esc(existing?.body || '')}</textarea>
    <textarea class="input" id="ntApply" style="min-height:52px;" placeholder="${lang === 'ko' ? '한 줄 기도·다짐 (선택)' : 'One-line intention (optional)'}">${esc(existing?.apply || '')}</textarea>
    <button class="btn btn-primary" id="ntSave" type="button">${T('save')}</button>
  `;
  let bookId = existing?.bookId || preset.bookId || '';
  body.querySelectorAll('[data-tg]').forEach(el => el.onclick = () => { el.classList.toggle('selected'); });
  body.querySelectorAll('[data-bkpick]').forEach(el => el.onclick = () => {
    bookId = bookId === el.dataset.bkpick ? '' : el.dataset.bkpick;
    document.getElementById('ntBookTitle').value = bookId ? (store.books[bookId]?.title || '') : '';
  });
  document.getElementById('ntSave').onclick = async () => {
    const tags = Array.from(body.querySelectorAll('[data-tg].selected')).map(el => el.dataset.tg);
    const bTitle = document.getElementById('ntBookTitle').value.trim();
    const note = {
      id: existing?.id || genId('nt'),
      date: document.getElementById('ntDate').value || getLocalDateStr(),
      mood: document.getElementById('ntMood').value,
      tags: tags.length ? tags : ['diary'],
      bookId, bookTitle: bTitle,
      title: document.getElementById('ntTitle').value.trim(),
      verseOrQuote: document.getElementById('ntQuote').value.trim(),
      body: document.getElementById('ntBody').value.trim(),
      apply: document.getElementById('ntApply').value.trim(),
      createdAt: existing?.createdAt || Date.now()
    };
    if (!note.title && !note.verseOrQuote && !note.body) return;
    await saveNote(note, existing?.date || null);
    document.getElementById('editorModal').classList.remove('open');
    ctx.render();
  };
  document.getElementById('editorModal').classList.add('open');
}

export function openBookModal(ctx, existing = null) {
  const { T } = ctx;
  const body = document.getElementById('editorBody');
  document.getElementById('editorModalTitle').textContent = T('addBook');
  body.innerHTML = `
    <input class="input" id="bkTitle" value="${esc(existing?.title || '')}" placeholder="${esc(T('bookTitlePh'))}" />
    <input class="input" id="bkAuthor" value="${esc(existing?.author || '')}" placeholder="${esc(T('bookAuthorPh'))}" />
    <select class="input" id="bkStatus">
      <option value="reading" ${existing?.status !== 'done' ? 'selected' : ''}>reading</option>
      <option value="done" ${existing?.status === 'done' ? 'selected' : ''}>done</option>
    </select>
    <textarea class="input" id="bkSummary" placeholder="${esc(T('bookSummaryPh'))}">${esc(existing?.summary || '')}</textarea>
    <button class="btn btn-primary" id="bkSave" type="button">${T('save')}</button>
  `;
  document.getElementById('bkSave').onclick = async () => {
    const title = document.getElementById('bkTitle').value.trim();
    if (!title) return;
    await saveBook({
      id: existing?.id || genId('bk'), title,
      author: document.getElementById('bkAuthor').value.trim(),
      status: document.getElementById('bkStatus').value,
      summary: document.getElementById('bkSummary').value.trim(),
      createdAt: existing?.createdAt || Date.now()
    });
    document.getElementById('editorModal').classList.remove('open');
    ctx.render();
  };
  document.getElementById('editorModal').classList.add('open');
}
