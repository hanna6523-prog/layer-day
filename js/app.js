window.CC = window.CC || {};

window.CC.App = (() => {
  const CFG = window.CC.CONFIG;
  const Hangul = window.CC.Hangul;
  const Storage = window.CC.Storage;

  const BUILD_TAG = "v40.1";
  let state = null;
  let currentTab = "memo";
  const photoCache = {};

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getDateKey(iso) {
    const d = iso ? new Date(iso) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getTodayKey() {
    return getDateKey(new Date().toISOString());
  }

  function formatDateLabel(dateKey) {
    const today = getTodayKey();
    if (dateKey === today) return `오늘 (${dateKey})`;
    return dateKey;
  }

  function formatTime(iso) {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function getCachedPhoto(id) { return photoCache[id] || null; }
  function setCachedPhoto(id, dataUrl) { photoCache[id] = dataUrl; }
  function deleteCachedPhoto(id) { delete photoCache[id]; }
  function clearPhotoCache() {
    Object.keys(photoCache).forEach((k) => delete photoCache[k]);
  }

  async function hydratePhotoElements(root) {
    const imgs = root.querySelectorAll("img[data-photo-id]");
    for (const img of imgs) {
      const id = img.dataset.photoId;
      if (!id) continue;
      if (photoCache[id]) {
        if (img.src !== photoCache[id]) img.src = photoCache[id];
      } else {
        const url = await Storage.getPhotoDataUrl(id);
        if (url) {
          photoCache[id] = url;
          img.src = url;
        }
      }
    }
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
    setTimeout(() => item.remove(), actionLabel ? 4800 : 2600);
  }

  function openModal(html, onBind) {
    const backdrop = document.getElementById("modal-backdrop");
    const content = document.getElementById("modal-content");
    content.innerHTML = html;
    backdrop.classList.remove("hidden");

    content.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", closeModal);
    });
    if (onBind) onBind(content);
  }

  function closeModal() {
    document.getElementById("modal-backdrop")?.classList.add("hidden");
  }

  function markShelfNotice() {
    if (currentTab !== "shelf") {
      document.getElementById("shelf-dot")?.classList.remove("hidden");
    }
  }

  function updateHeader() {
    const badge = document.getElementById("header-piece-badge");
    if (badge) badge.textContent = `${state.memos.length}조각`;

    const hasUnread = state.letters.some((l) => !l.read);
    const mailImg = document.getElementById("img-mailbox");
    const mailDot = document.getElementById("mailbox-dot");
    if (mailImg) mailImg.src = hasUnread ? CFG.ASSETS.mailboxOpen : CFG.ASSETS.mailboxClosed;
    if (mailDot) mailDot.classList.toggle("hidden", !hasUnread);
  }

  function refreshTab(tabName) {
    const api = getPublicApi();
    if (tabName === "memo") {
      window.CC.TabMemo.render(document.getElementById("view-memo"), state, api);
    } else if (tabName === "shelf") {
      window.CC.TabShelf.render(document.getElementById("view-shelf"), state, api);
    } else if (tabName === "drawer") {
      window.CC.TabDrawer.render(document.getElementById("view-drawer"), state, api);
    }
  }

  function refreshAll() {
    updateHeader();
    refreshTab("memo");
    refreshTab("shelf");
    refreshTab("drawer");
  }

  function switchTab(tabName, drawerSegment) {
    const prevTab = currentTab;
    currentTab = tabName;
    if (tabName === "drawer" && drawerSegment) {
      window.CC.TabDrawer.setSegment(drawerSegment);
    }
    if (tabName === "shelf") {
      document.getElementById("shelf-dot")?.classList.add("hidden");
    }
    if (tabName === "memo" && prevTab !== "memo") {
      window.CC.TabMemo.requestScrollBottom();
    }

    document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
    document.getElementById(`view-${tabName}`)?.classList.add("active");

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    refreshTab(tabName);
  }

  // 최초 입주 모달
  function openOnboardingModal() {
    const selected = new Set(["산책", "독서"]);
    const options = [...CFG.DEFAULT_WORD_CHIPS];

    function renderSheet() {
      openModal(`
        <div style="text-align:center;margin-bottom:14px;">
          <img src="${CFG.ASSETS.mascotWink}" alt="층층이" style="width:68px;height:68px;object-fit:contain;" />
          <h2 class="modal-title" style="margin-top:6px;">자주 하는 일 2~4개를 골라주세요.</h2>
          <p style="font-size:12.5px;color:var(--ink-sub);margin:6px 0 0;">
            고른 단어는 메모 상단에 1초 체크 버튼으로 놓여요.
          </p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin-bottom:14px;">
          ${options.map((w) => `
            <button class="word-chip ${selected.has(w) ? "done" : ""}" data-ob-word="${escapeHtml(w)}" type="button">
              ${selected.has(w) ? "✓ " : ""}${escapeHtml(w)}
            </button>
          `).join("")}
        </div>
        <div style="display:flex;gap:6px;margin-bottom:16px;">
          <input id="ob-custom-word" class="composer-input" style="min-height:38px;" placeholder="직접 입력 (예: 피아노, 영어)" />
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
          if (ev.key === "Enter" && !ev.isComposing) {
            ev.preventDefault();
            addCustom();
          }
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
      <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:14px;">
        ${CFG.DEFAULT_WORD_CHIPS.map((w) => `
          <button class="word-chip ${currentLabels.has(w) ? "done" : ""}" data-edit-word="${w}" type="button">
            ${currentLabels.has(w) ? "✓ " : "+ "}${w}
          </button>
        `).join("")}
        ${(state.wordChips || [])
          .filter((w) => !CFG.DEFAULT_WORD_CHIPS.includes(w.label))
          .map((w) => `
            <button class="word-chip done" data-edit-word="${escapeHtml(w.label)}" type="button">
              ✓ ${escapeHtml(w.label)} ×
            </button>
          `).join("")}
      </div>
      <div style="display:flex;gap:6px;">
        <input id="edit-custom-word" class="composer-input" style="min-height:38px;" placeholder="새 단어 직접 추가" />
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

      const addEditWord = () => {
        const val = modalEl.querySelector("#edit-custom-word").value.trim();
        if (!val) return;
        if (!state.wordChips.some((w) => w.label === val)) {
          state.wordChips.push({ id: "w_" + Date.now(), label: val, totalCount: 0, lastCheckedAt: null });
          Storage.saveState(state);
          refreshAll();
        }
        openWordChipModal();
      };

      modalEl.querySelector("#btn-add-edit-word")?.addEventListener("click", addEditWord);
      modalEl.querySelector("#edit-custom-word")?.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && !ev.isComposing) {
          ev.preventDefault();
          addEditWord();
        }
      });
    });
  }

  // 오타 자동 보정 + 초성 검색 모달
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
        if (!q) {
          banner.innerHTML = "";
          list.innerHTML = "";
          return;
        }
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
          <div class="rhythm-row" data-letter-id="${lt.id}" style="cursor:pointer;">
            <span>💌 ${lt.atPiece}조각 회고 편지 ${lt.read ? "" : "<strong style='color:var(--danger);'>NEW</strong>"}</span>
            <span style="font-size:12px;color:var(--ink-muted);">${getDateKey(lt.createdAt)}</span>
          </div>
        `).join("")
      : `<div style="text-align:center;padding:24px 0;color:var(--ink-muted);font-size:13.5px;">
          <img src="${CFG.ASSETS.mascotLetter}" alt="우편함" style="width:64px;height:64px;object-fit:contain;margin-bottom:8px;" /><br/>
          기록이 10조각 쌓일 때마다<br/>회고 편지가 한 통씩 도착해요.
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
        <h2 class="modal-title">${lt.atPiece}조각 편지</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <div class="book-page-box" style="text-align:center;">
        <img src="${CFG.ASSETS.mascotLetter}" alt="편지" style="width:64px;height:64px;object-fit:contain;margin-bottom:6px;" />
        <p style="font-size:14px;margin:0 0 8px;">최근 10조각이 차곡차곡 모였어요.</p>
        <div style="font-size:12.5px;color:var(--ink-sub);margin-bottom:14px;">${escapeHtml(topicLines)}</div>
        ${highlight && highlight.rawText
          ? `<div style="background:var(--surface-soft);padding:12px;border-radius:10px;font-size:13.5px;text-align:left;">
              <div style="font-size:11px;color:var(--ink-muted);margin-bottom:4px;">이 시기의 한 문장</div>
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
      ? dictEntries.map(([kw, tp]) => `
          <button class="badge-pill" data-del-dict="${escapeHtml(kw)}" type="button">
            ${escapeHtml(kw)} → ${CFG.TOPICS[tp]?.label || tp} ×
          </button>
        `).join("")
      : `<span style="font-size:12.5px;color:var(--ink-muted);">아직 학습된 단어가 없어요.</span>`;

    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">설정 <span style="font-size:11px;font-weight:500;color:var(--ink-muted);">${BUILD_TAG}</span></h2>
        <button class="close-btn" data-close type="button">×</button>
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
        <button id="btn-reset-v40" class="badge-pill" style="color:var(--danger);border-color:#E5C2BC;background:#FFF8F7;" type="button">
          v40 데이터 초기화
        </button>
      </div>
    `, (modalEl) => {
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
          clearPhotoCache();
          closeModal();
          window.CC.TabMemo.requestScrollBottom();
          refreshAll();
          showToast("백업 데이터를 복원했어요.");
        } catch (e) {
          showToast(e.message || "복원에 실패했어요.");
        }
      });

      modalEl.querySelector("#btn-reset-v40")?.addEventListener("click", async () => {
        if (!confirm("층층노트(v40) 데이터를 모두 초기화할까요?\n(기존 v10 원본 데이터는 삭제되지 않습니다.)")) return;
        localStorage.removeItem(CFG.STORAGE_KEY);
        await Storage.deletePhotoDB();
        location.reload();
      });
    });
  }

  function getPublicApi() {
    return {
      escapeHtml,
      getDateKey,
      getTodayKey,
      formatDateLabel,
      formatTime,
      getCachedPhoto,
      setCachedPhoto,
      deleteCachedPhoto,
      hydratePhotoElements,
      showToast,
      openModal,
      closeModal,
      markShelfNotice,
      refreshTab,
      refreshAll,
      switchTab,
      openWordChipModal,
      openMailboxModal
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

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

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
    if (!state.onboarded) {
      openOnboardingModal();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
  return { init };
})();
