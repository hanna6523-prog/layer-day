import { FLOORS, MOODS, FLOOR_MAP, buildPreset, chipLabel, floorLabel } from './config.js';
import {
  store, currentUser, esc, genId, getLocalDateStr, getYM, getDayRec,
  saveConfig, saveNote, saveBook, deleteBook, replaceFullStore, importLegacyLocal, isFloorEnabled
} from './store.js';

export function openElevator(ctx) {
  const { state, T, lang } = ctx;
  const body = document.getElementById('elevatorBody');
  const dateStr = state.selectedDate;
  const ym = getYM(dateStr);
  const rec = getDayRec(dateStr);
  const todoLeft = (rec.todos || []).filter(td => !td.done).length;
  const noteCnt = Object.values(store.notesByMonth[ym] || {}).filter(n => n.date === dateStr).length;

  const activeFloors = FLOORS.filter(f => isFloorEnabled(f.id));
  body.innerHTML = `
    <div class="elev-grid">
      ${activeFloors.map(f => {
        const info = floorLabel(f.id, lang);
        let sub = '';
        if (f.id === '1F') sub = lang === 'ko' ? `할 일 ${todoLeft}개` : `${todoLeft} to-do left`;
        else if (f.id === '2F') sub = lang === 'ko' ? `오늘 기록 ${noteCnt}건` : `${noteCnt} note(s)`;
        else if (f.id === 'B1') sub = rec.digitalLog?.bedtimeOk ? `✓ ${T('statusOk')}` : info.desc.split('·')[0];
        else sub = `${(store.routines || []).filter(r => r.floorId === f.id).length} ${lang === 'ko' ? '루틴' : 'items'}`;
        return `
          <button class="elev-btn ${state.floor === f.id ? 'active' : ''}" data-go-floor="${f.id}" type="button">
            <div class="elev-btn-top">
              <span class="floor-num" style="background:${f.accent};">${f.id}</span>
              <span style="font-size:1.1rem;">${f.icon}</span>
            </div>
            <div class="elev-name">${esc(info.name)}</div>
            <div class="elev-sub">${esc(sub)}</div>
          </button>
        `;
      }).join('')}
    </div>
    <button class="btn btn-soft" id="elevToSettingsBtn" type="button" style="width:100%;">⚙️ ${T('setTitle')}</button>
  `;
  body.querySelectorAll('[data-go-floor]').forEach(el => el.onclick = () => {
    state.floor = el.dataset.goFloor;
    document.getElementById('elevatorModal').classList.remove('open');
    ctx.render();
  });
  document.getElementById('elevToSettingsBtn').onclick = () => {
    document.getElementById('elevatorModal').classList.remove('open');
    ctx.openSettings('spaces');
  };
  document.getElementById('elevatorModal').classList.add('open');
}

export function openOnboarding(ctx, isReset = false) {
  const { state, T, lang } = ctx;
  const ob = state.ob || { preset: 'minimal', mindMode: store.config.mindMode || 'mind', hasChildren: Boolean(store.config.hasChildren) };
  state.ob = ob;
  document.getElementById('closeOnboardX').style.display = isReset ? 'inline-flex' : 'none';

  const draw = () => {
    const body = document.getElementById('onboardingBody');
    const pText = T('presets');
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span style="font-size:0.8rem;color:var(--text-muted);">${T('obSubtitle')}</span>
        <button class="btn btn-sm btn-soft" id="obLangBtn" type="button">${lang === 'ko' ? 'EN' : '한국어'}</button>
      </div>
      <div class="form-group">
        <label>${T('obPresetLbl')}</label>
        <div class="choice-stack">
          ${Object.entries(pText).map(([k, v]) => `
            <button class="choice-card ${ob.preset === k ? 'selected' : ''}" data-ob-preset="${k}" type="button">
              <strong>${v.title}</strong><span>${v.desc}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="form-group">
        <label>${T('obMindLbl')}</label>
        <div class="choice-grid">
          <button class="choice-card ${ob.mindMode === 'faith' ? 'selected' : ''}" data-ob-mind="faith" type="button"><strong>${T('mindFaith')}</strong><span>${T('mindFaithSub')}</span></button>
          <button class="choice-card ${ob.mindMode === 'mind' ? 'selected' : ''}" data-ob-mind="mind" type="button"><strong>${T('mindReflect')}</strong><span>${T('mindReflectSub')}</span></button>
        </div>
      </div>
      <div class="form-group">
        <label>${T('obKidsLbl')}</label>
        <div class="choice-grid">
          <button class="choice-card compact ${!ob.hasChildren ? 'selected' : ''}" data-ob-kids="no" type="button"><strong>${T('obKidsNo')}</strong></button>
          <button class="choice-card compact ${ob.hasChildren ? 'selected' : ''}" data-ob-kids="yes" type="button"><strong>${T('obKidsYes')}</strong></button>
        </div>
      </div>
      <button class="btn btn-primary" id="obFinishBtn" type="button" style="width:100%;padding:11px;">${T('obStart')}</button>
    `;
    document.getElementById('obLangBtn').onclick = () => { ctx.toggleLang(); openOnboarding(ctx, isReset); };
    body.querySelectorAll('[data-ob-preset]').forEach(el => el.onclick = () => { ob.preset = el.dataset.obPreset; if (ob.preset === 'family') ob.hasChildren = true; draw(); });
    body.querySelectorAll('[data-ob-mind]').forEach(el => el.onclick = () => { ob.mindMode = el.dataset.obMind; draw(); });
    body.querySelectorAll('[data-ob-kids]').forEach(el => el.onclick = () => { ob.hasChildren = el.dataset.obKids === 'yes'; draw(); });
    document.getElementById('obFinishBtn').onclick = () => {
      const built = buildPreset(ob.preset, ob.mindMode, ob.hasChildren, ctx.lang);
      if (isReset) {
        store.config.preset = ob.preset;
        store.config.mindMode = ob.mindMode;
        store.config.hasChildren = ob.hasChildren;
        store.config.enabledFloors = built.config.enabledFloors;
        store.config.enabledChips = built.config.enabledChips;
      } else {
        store.config = built.config;
        store.routines = built.routines;
        store.digitalRules = built.digitalRules;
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
  if (!state.expandedFloors) state.expandedFloors = new Set(['2F']);

  const draw = () => {
    const body = document.getElementById('settingsBody');
    const st = state.settingsTab;
    const onCount = FLOORS.filter(f => isFloorEnabled(f.id)).length;
    const meterText = onCount <= 3 ? T('meterLight') : onCount <= 4 ? T('meterMid') : T('meterFull');
    let content = '';

    if (st === 'spaces') {
      content = `
        <div class="meter-box"><span>${T('meterCount')(onCount)}</span><span>${meterText}</span></div>
        <div class="list">
          ${FLOORS.map(f => {
            const on = isFloorEnabled(f.id);
            const info = floorLabel(f.id, lang);
            const expanded = state.expandedFloors.has(f.id) && f.chips.length > 0;
            const enChips = store.config.enabledChips[f.id] || f.chips.map(c => c.id);
            return `
              <div class="acc-row ${on ? '' : 'off'}">
                <div class="acc-head" data-acc-tog="${f.id}">
                  <span class="floor-num" style="background:${f.accent};">${f.id}</span>
                  <div class="acc-info">
                    <div class="acc-name">${f.icon} ${esc(info.name)} ${f.chips.length ? `<span style="font-size:0.75rem;color:var(--text-muted);">${expanded ? '▾' : '▸'}</span>` : ''}</div>
                    <div class="acc-desc">${esc(info.desc)}</div>
                  </div>
                  ${f.alwaysOn
                    ? `<span class="pill pill-accent">${T('alwaysOn')}</span>`
                    : `<button class="switch ${on ? 'on' : ''}" data-fl-sw="${f.id}" type="button" aria-label="${esc(info.name)}"></button>`}
                </div>
                ${expanded ? `
                  <div class="acc-body">
                    ${f.chips.map(c => {
                      const active = enChips.includes(c.id);
                      return `<button class="tag-btn ${active ? 'selected' : ''}" data-ch-sw="${f.id}:${c.id}" type="button">${c.icon} ${esc(chipLabel(c.id, store.config.mindMode, lang))} ${active ? '✓' : ''}</button>`;
                    }).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
        <div style="font-size:0.74rem;color:var(--text-muted);">${T('hideSafeNote')}</div>
        <button class="btn btn-soft" id="rerunObBtn" type="button">${T('rerunOb')}</button>
      `;
    } else if (st === 'routines') {
      const fOpts = FLOORS.map(f => `<option value="${f.id}">${f.id} ${esc(floorLabel(f.id, lang).name)}</option>`).join('');
      const selF = state.rtManageFloor || '2F';
      const curChips = FLOOR_MAP[selF]?.chips || [];
      const rtList = (store.routines || []).filter(r => r.floorId === selF);
      content = `
        <div class="chip-bar">${FLOORS.filter(f => f.id !== '1F').map(f => `<button class="chip ${selF === f.id ? 'active' : ''}" data-rmf="${f.id}" type="button">${f.id}</button>`).join('')}</div>
        <div class="list">
          ${rtList.map(r => `
            <div class="todo-row">
              <div class="row-main">
                <div class="row-title">${esc(r.label)}</div>
                <div class="row-sub">${esc(chipLabel(r.chipId, store.config.mindMode, lang))}</div>
              </div>
              <button class="btn btn-sm ${r.pinned ? 'btn-primary' : 'btn-soft'}" data-pin-rt="${esc(r.id)}" type="button" title="${T('pinLbl')}">${r.pinned ? '★' : '☆'}</button>
              <button class="btn btn-sm btn-danger" data-del-rt="${esc(r.id)}" type="button">${T('del')}</button>
            </div>
          `).join('')}
        </div>
        <div class="edit-row">
          <input class="input" id="newRtLbl" placeholder="${esc(T('addRoutinePh'))}" />
          <div class="grid-2">
            <select class="input" id="newRtChip">${curChips.map(c => `<option value="${c.id}">${esc(chipLabel(c.id, store.config.mindMode, lang))}</option>`).join('')}</select>
            <label style="display:flex;align-items:center;gap:6px;font-size:0.8rem;font-weight:700;"><input type="checkbox" id="newRtPin" /> ${T('pinLbl')}</label>
          </div>
          <button class="btn btn-primary btn-sm" id="addRtBtn" type="button" style="align-self:flex-end;">${T('add')}</button>
        </div>
        ${store.config.hasChildren ? `
          <div class="form-group">
            <label>${T('kidsTitle')}</label>
            <div class="tag-pick">${(store.config.children || []).map(c => `<span class="pill pill-amber">🐣 ${esc(c.name)} <button data-del-kid="${esc(c.id)}" type="button" style="border:none;background:none;color:inherit;cursor:pointer;padding:0;">✕</button></span>`).join('')}</div>
            <div class="inline-add"><input class="input" id="newKidIn" placeholder="${esc(T('addChildPh'))}" /><button class="btn btn-sm" id="addKidBtn" type="button">${T('add')}</button></div>
          </div>
        ` : ''}
      `;
    } else if (st === 'display') {
      const tp = ctx.getThemePref();
      content = `
        <div class="form-group">
          <label>${T('langLbl')}</label>
          <div class="seg">
            <button class="seg-btn ${lang === 'ko' ? 'active' : ''}" data-set-lang="ko" type="button">한국어</button>
            <button class="seg-btn ${lang === 'en' ? 'active' : ''}" data-set-lang="en" type="button">English</button>
          </div>
        </div>
        <div class="form-group">
          <label>${T('themeLbl')}</label>
          <div class="choice-grid-3">
            <button class="choice-card compact ${tp === 'light' ? 'selected' : ''}" data-tp="light" type="button"><strong>${T('thLight')}</strong></button>
            <button class="choice-card compact ${tp === 'dark' ? 'selected' : ''}" data-tp="dark" type="button"><strong>${T('thDark')}</strong></button>
            <button class="choice-card compact ${tp === 'system' ? 'selected' : ''}" data-tp="system" type="button"><strong>${T('thSys')}</strong></button>
          </div>
        </div>
        <div class="form-group">
          <label>${T('obMindLbl')}</label>
          <div class="choice-grid">
            <button class="choice-card compact ${store.config.mindMode === 'faith' ? 'selected' : ''}" data-mm="faith" type="button"><strong>${T('mindFaith')}</strong></button>
            <button class="choice-card compact ${store.config.mindMode === 'mind' ? 'selected' : ''}" data-mm="mind" type="button"><strong>${T('mindReflect')}</strong></button>
          </div>
        </div>
        <label class="todo-row" style="cursor:pointer;">
          <span class="row-main row-title">${T('blurDefaultLbl')}</span>
          <input type="checkbox" id="cfgBlurDef" ${store.config.privacyBlurDefault ? 'checked' : ''} style="width:18px;height:18px;" />
        </label>
        <label class="todo-row" style="cursor:pointer;">
          <span class="row-main row-title">${T('showEventsLbl')}</span>
          <input type="checkbox" id="cfgShowEv" ${store.config.showEventsOnLobby !== false ? 'checked' : ''} style="width:18px;height:18px;" />
        </label>
        <div class="form-group">
          <label>${T('titleLbl')}</label>
          <input class="input" id="cfgTitleIn" value="${esc(store.config.appTitle)}" />
          <input class="input" id="cfgSubIn" value="${esc(store.config.appSubtitle)}" />
          <button class="btn btn-primary btn-sm" id="saveDisplayBtn" type="button" style="align-self:flex-end;">${T('save')}</button>
        </div>
      `;
    } else {
      content = `
        <div class="form-group">
          <label>${T('installTitle')}</label>
          <div class="edit-row">
            <div style="font-size:0.8rem;color:var(--text-muted);">${T('installGuide')}</div>
            <button class="btn btn-primary btn-sm" id="pwaInstBtn" type="button" style="display:${ctx.hasInstallPrompt() ? 'inline-flex' : 'none'};align-self:flex-start;">${T('installBtn')}</button>
          </div>
        </div>
        <div class="form-group">
          <label>${T('cloudTitle')}</label>
          <div class="edit-row">
            <div style="font-size:0.82rem;">${currentUser ? esc(currentUser.displayName || currentUser.email) : T('localSave')}</div>
            ${currentUser ? `<button class="btn btn-primary btn-sm" id="syncNowBtn" type="button" style="align-self:flex-start;">${T('syncNow')}</button>` : ''}
          </div>
        </div>
        <div class="form-group">
          <label>${T('backupTitle')}</label>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button class="btn btn-sm" id="expJsonBtn" type="button">${T('exportBtn')}</button>
            <label class="btn btn-sm" style="cursor:pointer;">${T('importBtn')}<input type="file" id="impJsonIn" accept=".json" style="display:none;" /></label>
          </div>
        </div>
        <div class="form-group">
          <label>${T('legacyTitle')}</label>
          <button class="btn btn-soft btn-sm" id="migLegBtn" type="button" style="align-self:flex-start;">${T('legacyBtn')}</button>
        </div>
      `;
    }

    body.innerHTML = `
      <div class="seg">
        <button class="seg-btn ${st === 'spaces' ? 'active' : ''}" data-stab="spaces" type="button">${T('stSpaces')}</button>
        <button class="seg-btn ${st === 'routines' ? 'active' : ''}" data-stab="routines" type="button">${T('stRoutines')}</button>
        <button class="seg-btn ${st === 'display' ? 'active' : ''}" data-stab="display" type="button">${T('stDisplay')}</button>
        <button class="seg-btn ${st === 'backup' ? 'active' : ''}" data-stab="backup" type="button">${T('stBackup')}</button>
      </div>
      ${content}
    `;

    body.querySelectorAll('[data-stab]').forEach(el => el.onclick = () => { state.settingsTab = el.dataset.stab; draw(); });

    if (st === 'spaces') {
      body.querySelectorAll('[data-acc-tog]').forEach(el => el.onclick = (e) => {
        if (e.target.closest('[data-fl-sw]')) return;
        const fid = el.dataset.accTog;
        if (state.expandedFloors.has(fid)) state.expandedFloors.delete(fid);
        else state.expandedFloors.add(fid);
        draw();
      });
      body.querySelectorAll('[data-fl-sw]').forEach(el => el.onclick = () => {
        const fid = el.dataset.flSw;
        const on = isFloorEnabled(fid);
        if (on) {
          store.config.enabledFloors = store.config.enabledFloors.filter(x => x !== fid);
          if (state.floor === fid) state.floor = '1F';
        } else {
          store.config.enabledFloors.push(fid);
          state.expandedFloors.add(fid);
        }
        saveConfig();
        ctx.render();
        draw();
      });
      body.querySelectorAll('[data-ch-sw]').forEach(el => el.onclick = () => {
        const [fid, cid] = el.dataset.chSw.split(':');
        if (!Array.isArray(store.config.enabledChips[fid])) store.config.enabledChips[fid] = FLOOR_MAP[fid].chips.map(c => c.id);
        const arr = store.config.enabledChips[fid];
        if (arr.includes(cid)) store.config.enabledChips[fid] = arr.filter(x => x !== cid);
        else store.config.enabledChips[fid].push(cid);
        saveConfig();
        ctx.render();
        draw();
      });
      document.getElementById('rerunObBtn').onclick = () => {
        document.getElementById('settingsModal').classList.remove('open');
        openOnboarding(ctx, true);
      };
    } else if (st === 'routines') {
      body.querySelectorAll('[data-rmf]').forEach(el => el.onclick = () => { state.rtManageFloor = el.dataset.rmf; draw(); });
      body.querySelectorAll('[data-pin-rt]').forEach(el => el.onclick = () => {
        const rt = store.routines.find(x => x.id === el.dataset.pinRt);
        if (rt) { rt.pinned = !rt.pinned; saveConfig(); ctx.render(); draw(); }
      });
      body.querySelectorAll('[data-del-rt]').forEach(el => el.onclick = () => {
        store.routines = store.routines.filter(x => x.id !== el.dataset.delRt);
        saveConfig(); ctx.render(); draw();
      });
      document.getElementById('addRtBtn').onclick = () => {
        const lbl = document.getElementById('newRtLbl').value.trim();
        if (!lbl) return;
        const fid = state.rtManageFloor || '2F';
        store.routines.push({
          id: genId('rt'), floorId: fid,
          chipId: document.getElementById('newRtChip').value,
          label: lbl, sub: '', type: 'core',
          pinned: document.getElementById('newRtPin').checked, days: []
        });
        saveConfig(); ctx.render(); draw();
      };
      const ak = document.getElementById('addKidBtn');
      if (ak) {
        ak.onclick = () => {
          const nm = document.getElementById('newKidIn').value.trim();
          if (!nm) return;
          store.config.children.push({ id: genId('ch'), name: nm });
          saveConfig(); draw();
        };
        body.querySelectorAll('[data-del-kid]').forEach(el => el.onclick = () => {
          store.config.children = store.config.children.filter(c => c.id !== el.dataset.delKid);
          saveConfig(); draw();
        });
      }
    } else if (st === 'display') {
      body.querySelectorAll('[data-set-lang]').forEach(el => el.onclick = () => { ctx.setLang(el.dataset.setLang); draw(); });
      body.querySelectorAll('[data-tp]').forEach(el => el.onclick = () => { ctx.setTheme(el.dataset.tp); draw(); });
      body.querySelectorAll('[data-mm]').forEach(el => el.onclick = () => { store.config.mindMode = el.dataset.mm; saveConfig(); ctx.render(); draw(); });
      document.getElementById('cfgBlurDef').onchange = (e) => {
        store.config.privacyBlurDefault = e.target.checked;
        state.privacyBlur = e.target.checked;
        saveConfig(); ctx.render();
      };
      document.getElementById('cfgShowEv').onchange = (e) => {
        store.config.showEventsOnLobby = e.target.checked;
        saveConfig(); ctx.render();
      };
      document.getElementById('saveDisplayBtn').onclick = () => {
        store.config.appTitle = document.getElementById('cfgTitleIn').value.trim() || T('appTitle');
        store.config.appSubtitle = document.getElementById('cfgSubIn').value.trim();
        saveConfig(); ctx.render();
      };
    } else {
      const pi = document.getElementById('pwaInstBtn');
      if (pi) pi.onclick = () => ctx.triggerInstall();
      const sn = document.getElementById('syncNowBtn');
      if (sn) sn.onclick = () => saveConfig({ immediate: true });
      document.getElementById('expJsonBtn').onclick = () => {
        const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
        const u = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = u;
        a.download = `layerday_backup_${getLocalDateStr()}.json`;
        a.click();
        URL.revokeObjectURL(u);
      };
      document.getElementById('impJsonIn').onchange = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          try {
            const p = JSON.parse(rd.result);
            if (!p.config) throw 0;
            replaceFullStore(p);
            ctx.render();
            draw();
          } catch { alert('Invalid JSON'); }
        };
        rd.readAsText(f);
      };
      document.getElementById('migLegBtn').onclick = () => {
        alert(importLegacyLocal() ? T('legacyDone') : T('legacyNone'));
        ctx.render();
      };
    }
  };
  draw();
  document.getElementById('settingsModal').classList.add('open');
}

/* ==================== UNIFIED MIND NOTE EDITOR ==================== */
export function openNoteModal(ctx, existing = null, preset = {}) {
  const { T, lang } = ctx;
  const mindMode = store.config.mindMode || 'mind';
  const tagsPool = ['diary', 'meditation', 'reading', 'thought', 'gratitude'];
  const selectedTags = new Set(existing?.tags || preset.tags || ['diary']);
  let pickedMood = existing?.mood || '';
  const books = Object.values(store.books || {});

  document.getElementById('editorModalTitle').textContent = existing ? T('noteEditTitle') : T('noteNewTitle');
  const body = document.getElementById('editorBody');
  const renderEditor = () => {
    const showBookSel = selectedTags.has('reading') || Boolean(existing?.bookId || preset.bookId);
    const showQuote = selectedTags.has('reading') || selectedTags.has('meditation');
    body.innerHTML = `
      <div class="grid-2">
        <div class="form-group">
          <label>Date</label>
          <input class="input" id="ntDate" type="date" value="${esc(existing?.date || preset.date || getLocalDateStr())}" />
        </div>
        <div class="form-group">
          <label>${T('todayMoodLbl')}</label>
          <select class="input" id="ntMood">
            <option value="">-</option>
            ${MOODS.map(m => `<option value="${m.id}" ${pickedMood === m.id ? 'selected' : ''}>${m.icon} ${lang === 'ko' ? m.ko : m.en}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>${T('tagPickLbl')}</label>
        <div class="tag-pick">
          ${tagsPool.map(tg => `<button class="tag-btn ${selectedTags.has(tg) ? 'selected' : ''}" data-nt-tg="${tg}" type="button">${esc(chipLabel(tg, mindMode, lang))}</button>`).join('')}
        </div>
      </div>
      ${showBookSel ? `
        <div class="form-group">
          <label>${T('bookLinkLbl')}</label>
          <select class="input" id="ntBook">
            <option value="">${T('noBook')}</option>
            ${books.map(b => `<option value="${esc(b.id)}" ${(existing?.bookId || preset.bookId) === b.id ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}
          </select>
        </div>
      ` : ''}
      <input class="input" id="ntTitle" value="${esc(existing?.title || '')}" placeholder="${esc(T('noteTitlePh'))}" />
      ${showQuote ? `<textarea class="input" id="ntQuote" style="min-height:58px;" placeholder="${esc(mindMode === 'faith' ? T('quotePhFaith') : T('quotePhMind'))}">${esc(existing?.verseOrQuote || '')}</textarea>` : ''}
      <textarea class="input" id="ntBody" style="min-height:130px;" placeholder="${esc(T('bodyPh'))}">${esc(existing?.body || '')}</textarea>
      <textarea class="input" id="ntApply" style="min-height:56px;" placeholder="${esc(mindMode === 'faith' ? T('applyPhFaith') : T('applyPhMind'))}">${esc(existing?.apply || '')}</textarea>
      <div style="display:flex;justify-content:flex-end;gap:6px;">
        <button class="btn" id="ntCancelBtn" type="button">${T('cancel')}</button>
        <button class="btn btn-primary" id="ntSaveBtn" type="button">${T('save')}</button>
      </div>
    `;
    body.querySelectorAll('[data-nt-tg]').forEach(el => el.onclick = () => {
      const tg = el.dataset.ntTg;
      const snapshot = {
        date: document.getElementById('ntDate').value,
        mood: document.getElementById('ntMood').value,
        title: document.getElementById('ntTitle').value,
        quote: document.getElementById('ntQuote')?.value || '',
        body: document.getElementById('ntBody').value,
        apply: document.getElementById('ntApply').value
      };
      if (selectedTags.has(tg) && selectedTags.size > 1) selectedTags.delete(tg);
      else selectedTags.add(tg);
      pickedMood = snapshot.mood;
      renderEditor();
      document.getElementById('ntDate').value = snapshot.date;
      document.getElementById('ntTitle').value = snapshot.title;
      const qEl = document.getElementById('ntQuote'); if (qEl) qEl.value = snapshot.quote;
      document.getElementById('ntBody').value = snapshot.body;
      document.getElementById('ntApply').value = snapshot.apply;
    });
    document.getElementById('ntCancelBtn').onclick = () => document.getElementById('editorModal').classList.remove('open');
    document.getElementById('ntSaveBtn').onclick = async () => {
      const txt = document.getElementById('ntBody').value.trim();
      const qTxt = (document.getElementById('ntQuote')?.value || '').trim();
      const titleTxt = document.getElementById('ntTitle').value.trim();
      if (!txt && !qTxt && !titleTxt) return;
      const bkId = document.getElementById('ntBook')?.value || '';
      const bk = bkId ? store.books[bkId] : null;
      const payload = {
        id: existing?.id || genId('nt'),
        date: document.getElementById('ntDate').value || getLocalDateStr(),
        mood: document.getElementById('ntMood').value || '',
        tags: Array.from(selectedTags),
        title: titleTxt,
        verseOrQuote: qTxt,
        body: txt,
        apply: document.getElementById('ntApply').value.trim(),
        bookId: bkId,
        bookTitle: bk ? bk.title : '',
        createdAt: existing?.createdAt || Date.now()
      };
      await saveNote(payload, existing?.date || null);
      document.getElementById('editorModal').classList.remove('open');
      ctx.render();
    };
  };
  renderEditor();
  document.getElementById('editorModal').classList.add('open');
}

/* ==================== BOOK EDITOR ==================== */
export function openBookModal(ctx, existing = null) {
  const { T } = ctx;
  document.getElementById('editorModalTitle').textContent = existing ? T('bookEditTitle') : T('bookNewTitle');
  const body = document.getElementById('editorBody');
  body.innerHTML = `
    <input class="input" id="bkTitle" value="${esc(existing?.title || '')}" placeholder="${esc(T('bookTitlePh'))}" />
    <div class="grid-2">
      <input class="input" id="bkAuthor" value="${esc(existing?.author || '')}" placeholder="${esc(T('bookAuthorPh'))}" />
      <select class="input" id="bkStatus">
        <option value="reading" ${(existing?.status || 'reading') === 'reading' ? 'selected' : ''}>${T('stReading')}</option>
        <option value="done" ${existing?.status === 'done' ? 'selected' : ''}>${T('stDone')}</option>
        <option value="want" ${existing?.status === 'want' ? 'selected' : ''}>${T('stWant')}</option>
      </select>
    </div>
    <select class="input" id="bkRating">
      <option value="0">★</option>
      ${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${Number(existing?.rating) === n ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}
    </select>
    <textarea class="input" id="bkSummary" placeholder="${esc(T('bookSummaryPh'))}">${esc(existing?.summary || '')}</textarea>
    <div style="display:flex;justify-content:space-between;gap:6px;">
      ${existing ? `<button class="btn btn-danger" id="bkDelBtn" type="button">${T('del')}</button>` : '<span></span>'}
      <div style="display:flex;gap:6px;">
        <button class="btn" id="bkCancelBtn" type="button">${T('cancel')}</button>
        <button class="btn btn-primary" id="bkSaveBtn" type="button">${T('save')}</button>
      </div>
    </div>
  `;
  document.getElementById('bkCancelBtn').onclick = () => document.getElementById('editorModal').classList.remove('open');
  const dBtn = document.getElementById('bkDelBtn');
  if (dBtn) dBtn.onclick = async () => {
    if (!confirm(T('confirmDel'))) return;
    await deleteBook(existing.id);
    document.getElementById('editorModal').classList.remove('open');
    ctx.render();
  };
  document.getElementById('bkSaveBtn').onclick = async () => {
    const title = document.getElementById('bkTitle').value.trim();
    if (!title) return;
    const status = document.getElementById('bkStatus').value;
    await saveBook({
      id: existing?.id || genId('bk'),
      title,
      author: document.getElementById('bkAuthor').value.trim(),
      status,
      rating: Number(document.getElementById('bkRating').value || 0),
      summary: document.getElementById('bkSummary').value.trim(),
      doneDate: status === 'done' ? (existing?.doneDate || getLocalDateStr()) : '',
      createdAt: existing?.createdAt || Date.now()
    });
    document.getElementById('editorModal').classList.remove('open');
    ctx.render();
  };
  document.getElementById('editorModal').classList.add('open');
}
