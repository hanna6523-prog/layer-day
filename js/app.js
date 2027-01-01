window.CC = window.CC || {};

window.CC.App = (() => {
  const CFG = window.CC.CONFIG;
  const Hangul = window.CC.Hangul;
  const Storage = window.CC.Storage;

  const BUILD_TAG = "v42.0";
  let state = null;
  let currentTab = "memo";
  const photoCache = { thumb: {}, full: {} };
  const loadedFonts = new Set(["batang", "sans"]);

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getDateKey(iso) { return Storage.getLocalDateKey(iso); }
  function getTodayKey() { return Storage.getLocalDateKey(); }
  function formatDateLabel(dateKey) { return dateKey === getTodayKey() ? `오늘 (${dateKey})` : dateKey; }
  function formatTime(iso) {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function ensureFontLoaded(fontId) {
    if (loadedFonts.has(fontId)) return;
    const f = CFG.FONTS.find((x) => x.id === fontId);
    if (!f || !f.googleUrl) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = f.googleUrl;
    document.head.appendChild(link);
    loadedFonts.add(fontId);
  }

  function applyAppearance(prefs) {
    const p = prefs || { font: "batang", size: "md", theme: "paper", bgArt: true };
    ensureFontLoaded(p.font || "batang");
    document.documentElement.dataset.font = p.font || "batang";
    document.documentElement.dataset.size = p.size || "md";
    document.documentElement.dataset.theme = p.theme || "paper";
    document.documentElement.dataset.bgart = p.bgArt === false ? "off" : "on";

    const themeObj = CFG.THEMES.find((t) => t.id === p.theme) || CFG.THEMES[0];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && themeObj) meta.setAttribute("content", themeObj.meta);
  }

  function getCachedPhoto(id, kind) {
    const bucket = kind === "full" ? photoCache.full : photoCache.thumb;
    return bucket[id] || photoCache.full[id] || photoCache.thumb[id] || null;
  }
  function setCachedPhoto(id, thumbUrl, fullUrl) {
    if (thumbUrl) photoCache.thumb[id] = thumbUrl;
    if (fullUrl) photoCache.full[id] = fullUrl;
  }
  function deleteCachedPhoto(id) {
    delete photoCache.thumb[id];
    delete photoCache.full[id];
  }
  function clearPhotoCache() {
    photoCache.thumb = {};
    photoCache.full = {};
  }

  // 병렬 로딩으로 스크롤 깜빡임 제거
  async function hydratePhotoElements(root) {
    const imgs = Array.from(root.querySelectorAll("img[data-photo-id]"));
    await Promise.all(imgs.map(async (img) => {
      const id = img.dataset.photoId;
      const kind = img.dataset.photoKind === "full" ? "full" : "thumb";
      if (!id) return;
      const cached = photoCache[kind][id];
      if (cached) {
        if (img.src !== cached) img.src = cached;
        return;
      }
      const url = await Storage.getPhoto(id, kind);
      if (url) {
        photoCache[kind][id] = url;
        img.src = url;
      }
    }));
  }

  function showToast(message, actionLabel, onAction) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const item = document.createElement("div");
    item.className = "toast-item";
    item.innerHTML = `
      <span>${escapeHtml(message)}</span>
      ${actionLabel ? `<button class="toast-action" type="button">${escapeHtml(actionLabel)}</button>` : ""}
    `;
    if (actionLabel && onAction) {
      item.querySelector(".toast-action").addEventListener("click", () => {
        item.remove();
        onAction();
      });
    }
    root.appendChild(item);
    setTimeout(() => item.remove(), actionLabel ? 4600 : 2500);
  }

  function openModal(html, onBind) {
    const backdrop = document.getElementById("modal-backdrop");
    const content = document.getElementById("modal-content");
    content.innerHTML = html;
    backdrop.classList.remove("hidden");
    content.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", closeModal));
    if (onBind) onBind(content);
  }

  function closeModal() {
    document.getElementById("modal-backdrop")?.classList.add("hidden");
  }

  // 브라우저 confirm() 대체 인앱 확인 모달
  function openConfirmModal({ title, message, confirmLabel = "확인", danger = false, onConfirm }) {
    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">${escapeHtml(title)}</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <p style="font-size:var(--fs-sub);color:var(--ink-sub);margin:0 0 15px;white-space:pre-line;">${escapeHtml(message)}</p>
      <div style="display:flex;gap:8px;">
        <button class="btn-secondary" data-close type="button">취소</button>
        <button id="btn-confirm-ok" class="btn-primary" style="${danger ? "background:var(--danger);" : ""}" type="button">${escapeHtml(confirmLabel)}</button>
      </div>
    `, (modalEl) => {
      modalEl.querySelector("#btn-confirm-ok")?.addEventListener("click", async () => {
        closeModal();
        if (onConfirm) await onConfirm();
      });
    });
  }

  // 브라우저 prompt() 대체 인앱 입력 모달
  function openPromptModal({ title, value = "", placeholder = "", onConfirm }) {
    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">${escapeHtml(title)}</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <input id="prompt-input" class="composer-input" style="width:100%;margin-bottom:13px;" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" />
      <div style="display:flex;gap:8px;">
        <button class="btn-secondary" data-close type="button">취소</button>
        <button id="btn-prompt-ok" class="btn-primary" type="button">저장</button>
      </div>
    `, (modalEl) => {
      const inp = modalEl.querySelector("#prompt-input");
      inp.focus();
      const submit = () => {
        const val = inp.value.trim();
        if (!val) return;
        closeModal();
        if (onConfirm) onConfirm(val);
      };
      modalEl.querySelector("#btn-prompt-ok")?.addEventListener("click", submit);
      inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.isComposing) submit(); });
    });
  }

  function openPhotoViewerModal(memo, photoId) {
    const pid = photoId || Storage.getMemoPhotoIds(memo)[0];
    if (!pid) return;
    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">${getDateKey(memo.createdAt)}</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <img class="memo-photo" data-photo-id="${pid}" data-photo-kind="full" src="${getCachedPhoto(pid, "full") || ""}" style="max-height:380px;margin-bottom:10px;" alt="사진 보기" />
      ${memo.rawText ? `<p class="memo-text" style="margin:0 0 10px;">${escapeHtml(memo.rawText)}</p>` : ""}
      ${memo.reflection ? `<div class="reflection-box" style="margin-bottom:12px;"><span class="reflection-prefix">↳ 내 생각</span>${escapeHtml(memo.reflection)}</div>` : ""}
      <button id="btn-toggle-detail-wall" class="btn-secondary" style="width:100%;" type="button">
        ${memo.isWallPhoto ? "책장 엽서에서 내리기" : "책장 엽서에 걸기"}
      </button>
    `, (modalEl) => {
      hydratePhotoElements(modalEl);
      modalEl.querySelector("#btn-toggle-detail-wall")?.addEventListener("click", () => {
        memo.isWallPhoto = !memo.isWallPhoto;
        Storage.saveState(state);
        closeModal();
        refreshAll();
      });
    });
  }

  function markShelfNotice() {
    if (currentTab !== "shelf") document.getElementById("shelf-dot")?.classList.remove("hidden");
  }

  function updateHeader() {
    const badge = document.getElementById("header-piece-badge");
    if (badge) badge.textContent = `기록 ${state.memos.length}`;

    const hasUnread = state.letters.some((l) => !l.read);
    const mailImg = document.getElementById("img-mailbox");
    const mailDot = document.getElementById("mailbox-dot");
    if (mailImg) mailImg.src = hasUnread ? CFG.ASSETS.mailboxOpen : CFG.ASSETS.mailboxClosed;
    if (mailDot) mailDot.classList.toggle("hidden", !hasUnread);
  }

  function refreshTab(tabName) {
    const api = getPublicApi();
    if (tabName === "memo") window.CC.TabMemo.render(document.getElementById("view-memo"), state, api);
    else if (tabName === "shelf") window.CC.TabShelf.render(document.getElementById("view-shelf"), state, api);
    else if (tabName === "drawer") window.CC.TabDrawer.render(document.getElementById("view-drawer"), state, api);
  }

  function refreshAll() {
    updateHeader();
    refreshTab("memo");
    refreshTab("shelf");
    refreshTab("drawer");
  }

  function switchTab(tabName, drawerSection) {
    const prevTab = currentTab;
    currentTab = tabName;
    if (tabName === "drawer" && drawerSection) window.CC.TabDrawer.focusSection(drawerSection);
    if (tabName === "shelf") document.getElementById("shelf-dot")?.classList.add("hidden");
    if (tabName === "memo" && prevTab !== "memo") window.CC.TabMemo.requestScrollBottom();

    document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
    document.getElementById(`view-${tabName}`)?.classList.add("active");
    document.querySelectorAll(".nav-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === tabName));
    refreshTab(tabName);
  }

  function openStyleModal() {
    // 스타일 창을 열 때 선택지 미리보기 폰트 준비
    CFG.FONTS.forEach((f) => ensureFontLoaded(f.id));
    const p = state.prefs;

    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">글꼴 · 화면 분위기</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>

      <div class="book-page-box">
        <div class="book-page-label">글자 크기</div>
        <div class="size-seg-row">
          ${CFG.FONT_SIZES.map((s) => `
            <button class="style-card-btn ${p.size === s.id ? "selected" : ""}" data-pick-size="${s.id}" type="button" style="text-align:center;align-items:center;">
              <strong style="font-size:14.5px;">${s.label}</strong>
              <span style="font-size:11px;color:var(--ink-muted);">${s.desc}</span>
            </button>
          `).join("")}
        </div>
      </div>

      <div class="book-page-box">
        <div class="book-page-label">글꼴 선택 (5종)</div>
        <div class="style-option-grid">
          ${CFG.FONTS.map((f) => `
            <button class="style-card-btn ${p.font === f.id ? "selected" : ""}" data-pick-font="${f.id}" type="button">
              <strong style="font-size:12.5px;">${f.label}</strong>
              <span style="font-family:${f.family};font-size:14.5px;color:var(--ink-sub);">${f.sample}</span>
            </button>
          `).join("")}
        </div>
      </div>

      <div class="book-page-box">
        <div class="book-page-label">종이 분위기 (4종)</div>
        <div class="style-option-grid">
          ${CFG.THEMES.map((t) => `
            <button class="style-card-btn ${p.theme === t.id ? "selected" : ""}" data-pick-theme="${t.id}" type="button">
              <div class="style-swatch-row">
                <span class="swatch-dot" style="background:${t.bg};"></span>
                <span class="swatch-dot" style="background:${t.accent};"></span>
                <span>${t.label}</span>
              </div>
            </button>
          `).join("")}
        </div>
      </div>

      <div class="book-page-box" style="margin-bottom:0;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:13.5px;font-weight:700;">은은한 수채화 배경 일러스트</div>
          <div style="font-size:11.5px;color:var(--ink-muted);">편지지·책장 배경 그림 켜기/끄기</div>
        </div>
        <button id="btn-toggle-bgart" class="word-chip ${p.bgArt !== false ? "done" : ""}" type="button">
          ${p.bgArt !== false ? "켜짐" : "꺼짐"}
        </button>
      </div>
    `, (modalEl) => {
      modalEl.querySelectorAll("[data-pick-size]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.prefs.size = btn.dataset.pickSize;
          applyAppearance(state.prefs);
          Storage.saveState(state);
          openStyleModal();
        });
      });
      modalEl.querySelectorAll("[data-pick-font]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.prefs.font = btn.dataset.pickFont;
          applyAppearance(state.prefs);
          Storage.saveState(state);
          openStyleModal();
        });
      });
      modalEl.querySelectorAll("[data-pick-theme]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.prefs.theme = btn.dataset.pickTheme;
          applyAppearance(state.prefs);
          Storage.saveState(state);
          openStyleModal();
        });
      });
      modalEl.querySelector("#btn-toggle-bgart")?.addEventListener("click", () => {
        state.prefs.bgArt = state.prefs.bgArt === false;
        applyAppearance(state.prefs);
        Storage.saveState(state);
        openStyleModal();
      });
    });
  }

  function openOnboardingModal() {
    const selected = new Set(["산책", "독서"]);
    const options = [...CFG.DEFAULT_WORD_CHIPS];

    function renderSheet() {
      openModal(`
        <div style="text-align:center;margin-bottom:13px;">
          <img src="${CFG.ASSETS.mascotWink}" alt="층층이" style="width:64px;height:64px;object-fit:contain;" />
          <h2 class="modal-title" style="margin-top:5px;">자주 하는 일 2~4개를 골라주세요.</h2>
          <p style="font-size:13px;color:var(--ink-sub);margin:5px 0 0;">고른 단어는 기록 상단에 1초 체크 버튼으로 놓여요.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:13px;">
          ${options.map((w) => `
            <button class="word-chip ${selected.has(w) ? "done" : ""}" data-ob-word="${escapeHtml(w)}" type="button">
              ${selected.has(w) ? "✓ " : ""}${escapeHtml(w)}
            </button>
          `).join("")}
        </div>
        <div style="display:flex;gap:6px;margin-bottom:14px;">
          <input id="ob-custom-word" class="composer-input" style="min-height:38px;" placeholder="직접 입력 (예: 러닝, 글쓰기, 요리)" />
          <button id="ob-add-custom" class="btn-secondary" style="flex:0 0 auto;" type="button">추가</button>
        </div>
        <div style="display:flex;gap:8px;">
          <button id="ob-skip" class="btn-secondary" type="button">건너뛰기</button>
          <button id="ob-start" class="btn-primary" type="button">시작하기</button>
        </div>
      `, (modalEl) => {
        modalEl.querySelectorAll("[data-ob-word]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const w = btn.dataset.obWord;
            if (selected.has(w)) selected.delete(w);
            else selected.add(w);
            renderSheet();
          });
        });

        const addCustom = () => {
          const val = modalEl.querySelector("#ob-custom-word").value.trim();
          if (!val) return;
          selected.add(val);
          if (!options.includes(val)) options.push(val);
          renderSheet();
        };
        modalEl.querySelector("#ob-add-custom")?.addEventListener("click", addCustom);
        modalEl.querySelector("#ob-custom-word")?.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); addCustom(); }
        });

        modalEl.querySelector("#ob-skip")?.addEventListener("click", () => {
          state.onboarded = true;
          Storage.saveState(state);
          closeModal();
          refreshAll();
        });
        modalEl.querySelector("#ob-start")?.addEventListener("click", () => {
          state.wordChips = Array.from(selected).map((label, i) => ({
            id: "w_" + Date.now() + "_" + i,
            label,
            totalCount: 0,
            lastCheckedAt: null
          }));
          state.onboarded = true;
          Storage.saveState(state);
          closeModal();
          refreshAll();
        });
      });
    }
    renderSheet();
  }

  function openWordChipModal() {
    const currentLabels = new Set((state.wordChips || []).map((w) => w.label));
    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">상단 단어 칩 편집</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:13px;">
        ${CFG.DEFAULT_WORD_CHIPS.map((w) => `
          <button class="word-chip ${currentLabels.has(w) ? "done" : ""}" data-edit-word="${w}" type="button">
            ${currentLabels.has(w) ? "✓ " : "+ "}${w}
          </button>
        `).join("")}
        ${(state.wordChips || [])
          .filter((w) => !CFG.DEFAULT_WORD_CHIPS.includes(w.label))
          .map((w) => `<button class="word-chip done" data-edit-word="${escapeHtml(w.label)}" type="button">✓ ${escapeHtml(w.label)} ×</button>`)
          .join("")}
      </div>
      <div style="display:flex;gap:6px;">
        <input id="edit-custom-word" class="composer-input" style="min-height:38px;" placeholder="새 단어 직접 추가 (예: 러닝, 글쓰기)" />
        <button id="btn-add-edit-word" class="btn-primary" style="flex:0 0 auto;" type="button">추가</button>
      </div>
    `, (modalEl) => {
      modalEl.querySelectorAll("[data-edit-word]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const label = btn.dataset.editWord;
          const idx = state.wordChips.findIndex((w) => w.label === label);
          if (idx !== -1) state.wordChips.splice(idx, 1);
          else state.wordChips.push({ id: "w_" + Date.now(), label, totalCount: 0, lastCheckedAt: null });
          Storage.saveState(state);
          refreshAll();
          openWordChipModal();
        });
      });

      const addWord = () => {
        const val = modalEl.querySelector("#edit-custom-word").value.trim();
        if (!val) return;
        if (!state.wordChips.some((w) => w.label === val)) {
          state.wordChips.push({ id: "w_" + Date.now(), label: val, totalCount: 0, lastCheckedAt: null });
          Storage.saveState(state);
          refreshAll();
        }
        openWordChipModal();
      };
      modalEl.querySelector("#btn-add-edit-word")?.addEventListener("click", addWord);
      modalEl.querySelector("#edit-custom-word")?.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); addWord(); }
      });
    });
  }

  function openSearchModal() {
    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">기록 검색</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <input id="search-query" class="composer-input" style="width:100%;margin-bottom:10px;" placeholder="단어, 초성(ㅅㅊ), 오타도 자동 검색" />
      <div id="search-banner-slot"></div>
      <div id="search-results" class="drawer-list"></div>
    `, (modalEl) => {
      const input = modalEl.querySelector("#search-query");
      const banner = modalEl.querySelector("#search-banner-slot");
      const list = modalEl.querySelector("#search-results");
      input.focus();

      input.addEventListener("input", () => {
        const q = input.value.trim();
        if (!q) { banner.innerHTML = ""; list.innerHTML = ""; return; }
        const res = Hangul.searchMemos(state.memos, q);
        if (res.correctedTerm) {
          banner.innerHTML = `<div class="search-banner">‘<strong>${escapeHtml(res.correctedTerm)}</strong>’(으)로 자동 보정해 찾았어요.</div>`;
        } else if (res.mode === "choseong") {
          banner.innerHTML = `<div class="search-banner">초성 <strong>${escapeHtml(q)}</strong> 검색 결과예요.</div>`;
        } else {
          banner.innerHTML = "";
        }

        list.innerHTML = res.items.length > 0
          ? res.items.map((m) => `
              <div class="memo-card">
                <div class="memo-top-row">
                  <span>${getDateKey(m.createdAt)}</span>
                  <span>${CFG.TOPICS[m.topic]?.label || "일상"}</span>
                </div>
                ${m.question ? `<div class="memo-question-tag">Q. ${escapeHtml(m.question)}</div>` : ""}
                <div class="memo-text">${escapeHtml(m.rawText || "(사진 기록)")}</div>
                ${m.reflection ? `<div class="reflection-box"><span class="reflection-prefix">↳ 내 생각</span>${escapeHtml(m.reflection)}</div>` : ""}
              </div>
            `).join("")
          : `<div style="text-align:center;color:var(--ink-muted);font-size:13px;padding:18px 0;">검색 결과가 없어요.</div>`;
      });
    });
  }

  function openMailboxModal() {
    const letters = [...state.letters].reverse();
    const listHtml = letters.length > 0
      ? letters.map((lt) => `
          <div class="dash-card" data-letter-id="${lt.id}" style="cursor:pointer;flex-direction:row;justify-content:space-between;align-items:center;padding:11px 13px;">
            <span>💌 ${lt.atPiece}개 회고 편지 ${lt.read ? "" : "<strong style='color:var(--danger);'>NEW</strong>"}</span>
            <span style="font-size:12px;color:var(--ink-muted);">${getDateKey(lt.createdAt)}</span>
          </div>
        `).join("")
      : `<div style="text-align:center;padding:22px 0;color:var(--ink-muted);font-size:13.5px;">
          <img src="${CFG.ASSETS.mascotLetter}" alt="우편함" style="width:62px;height:62px;object-fit:contain;margin-bottom:8px;" /><br/>
          기록이 10개 쌓일 때마다<br/>회고 편지가 한 통씩 도착해요.
        </div>`;

    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">우편함</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <div class="drawer-list">${listHtml}</div>
    `, (modalEl) => {
      modalEl.querySelectorAll("[data-letter-id]").forEach((row) => {
        row.addEventListener("click", () => {
          const lt = state.letters.find((x) => x.id === row.dataset.letterId);
          if (!lt) return;
          lt.read = true;
          Storage.saveState(state);
          updateHeader();
          openSingleLetterModal(lt);
        });
      });
    });
  }

  function openSingleLetterModal(lt) {
    const highlight = state.memos.find((m) => m.id === lt.highlightMemoId);
    const topicLines = Object.entries(lt.topicCounts || {})
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${CFG.TOPICS[k]?.label || "일상"} ${v}건`)
      .join(" · ");

    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">${lt.atPiece}개 기록 편지</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <div class="book-page-box" style="text-align:center;">
        <img src="${CFG.ASSETS.mascotLetter}" alt="편지" style="width:62px;height:62px;object-fit:contain;margin-bottom:6px;" />
        <p style="font-size:var(--fs-body);margin:0 0 8px;">최근 10개의 기록이 차곡차곡 모였어요.</p>
        <div style="font-size:12.5px;color:var(--ink-sub);margin-bottom:13px;">${escapeHtml(topicLines)}</div>
        ${highlight && highlight.rawText
          ? `<div style="background:var(--surface-soft);padding:12px;border-radius:10px;font-family:var(--font-main);font-size:var(--fs-sub);text-align:left;">
              <div style="font-family:var(--font-ui);font-size:11px;color:var(--ink-muted);margin-bottom:4px;">이 시기의 한 문장</div>
              “${escapeHtml(highlight.rawText)}”
            </div>`
          : ""}
      </div>
      <button class="btn-primary" style="width:100%;" data-close type="button">닫기</button>
    `);
  }

  function openSettingsModal() {
    const dictEntries = Object.entries(state.personalDict.keywordToTopic || {});
    const dictHtml = dictEntries.length > 0
      ? dictEntries.map(([kw, tp]) => `<button class="badge-pill" data-del-dict="${escapeHtml(kw)}" type="button">${escapeHtml(kw)} → ${CFG.TOPICS[tp]?.label || tp} ×</button>`).join("")
      : `<span style="font-size:12.5px;color:var(--ink-muted);">아직 학습된 단어가 없어요.</span>`;

    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">설정 <span style="font-size:11.5px;font-weight:500;color:var(--ink-muted);">${BUILD_TAG}</span></h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>

      <div class="book-page-box">
        <div class="book-page-label">화면 및 글꼴</div>
        <button id="btn-open-style-from-settings" class="btn-secondary" style="width:100%;" type="button">Aa 글꼴 · 글자 크기 · 종이 테마 · 배경 일러스트</button>
      </div>

      <div class="book-page-box">
        <div class="book-page-label">기억 중인 내 단어 분류</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${dictHtml}</div>
      </div>

      <div class="book-page-box">
        <div class="book-page-label">데이터 백업 및 복원</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button id="btn-exp-text" class="btn-secondary" type="button">가벼운 텍스트 백업 (.json)</button>
          <button id="btn-exp-full" class="btn-secondary" type="button">사진 포함 전체 백업 (.json)</button>
          <input id="file-import-backup" type="file" accept=".json" class="hidden" />
          <button id="btn-imp-backup" class="btn-primary" type="button">백업 파일 불러오기</button>
        </div>
      </div>

      <div style="text-align:right;">
        <button id="btn-reset-v40" class="badge-pill" style="color:var(--danger);border-color:#E5C2BC;background:transparent;" type="button">데이터 초기화</button>
      </div>
    `, (modalEl) => {
      modalEl.querySelector("#btn-open-style-from-settings")?.addEventListener("click", openStyleModal);

      modalEl.querySelectorAll("[data-del-dict]").forEach((btn) => {
        btn.addEventListener("click", () => {
          delete state.personalDict.keywordToTopic[btn.dataset.delDict];
          Storage.saveState(state);
          openSettingsModal();
        });
      });

      modalEl.querySelector("#btn-exp-text")?.addEventListener("click", () => {
        Storage.exportBackup(state, false);
        showToast("텍스트 백업 파일을 내려받았어요.");
      });
      modalEl.querySelector("#btn-exp-full")?.addEventListener("click", () => {
        Storage.exportBackup(state, true);
        showToast("사진 포함 전체 백업을 내려받았어요.");
      });

      const fileInp = modalEl.querySelector("#file-import-backup");
      modalEl.querySelector("#btn-imp-backup")?.addEventListener("click", () => fileInp.click());
      fileInp?.addEventListener("change", async () => {
        const f = fileInp.files && fileInp.files[0];
        if (!f) return;
        try {
          state = await Storage.importBackup(f);
          applyAppearance(state.prefs);
          clearPhotoCache();
          closeModal();
          window.CC.TabMemo.requestScrollBottom();
          refreshAll();
          showToast("백업 데이터를 복원했어요.");
        } catch (e) {
          showToast(e.message || "복원에 실패했어요.");
        }
      });

      modalEl.querySelector("#btn-reset-v40")?.addEventListener("click", () => {
        openConfirmModal({
          title: "데이터 초기화",
          message: "층층노트 데이터를 모두 초기화할까요?\n(기존 v10 원본 데이터는 유지됩니다.)",
          confirmLabel: "초기화",
          danger: true,
          onConfirm: async () => {
            localStorage.removeItem(CFG.STORAGE_KEY);
            await Storage.deletePhotoDB();
            location.reload();
          }
        });
      });
    });
  }

  function getPublicApi() {
    return {
      escapeHtml, getDateKey, getTodayKey, formatDateLabel, formatTime,
      getCachedPhoto, setCachedPhoto, deleteCachedPhoto, hydratePhotoElements,
      showToast, openModal, closeModal, openConfirmModal, openPromptModal,
      openPhotoViewerModal, markShelfNotice, refreshTab, refreshAll, switchTab,
      openWordChipModal, openMailboxModal
    };
  }

  function cleanupLegacyServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations()
        .then((regs) => regs.forEach((reg) => reg.unregister()))
        .catch(() => {});
    }
  }

  function init() {
    cleanupLegacyServiceWorker();
    state = Storage.loadState();
    applyAppearance(state.prefs);

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    document.getElementById("btn-style")?.addEventListener("click", openStyleModal);
    document.getElementById("btn-search")?.addEventListener("click", openSearchModal);
    document.getElementById("btn-mailbox")?.addEventListener("click", openMailboxModal);
    document.getElementById("btn-settings")?.addEventListener("click", openSettingsModal);

    document.getElementById("modal-backdrop")?.addEventListener("click", (ev) => {
      if (ev.target.id === "modal-backdrop") closeModal();
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") closeModal();
    });

    window.CC.TabMemo.requestScrollBottom();
    refreshAll();
    if (!state.onboarded) openOnboardingModal();
  }

  document.addEventListener("DOMContentLoaded", init);
  return { init };
})();
