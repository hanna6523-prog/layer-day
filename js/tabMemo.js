window.CC = window.CC || {};

window.CC.TabMemo = (() => {
  const CFG = window.CC.CONFIG;
  const Storage = window.CC.Storage;
  const Classifier = window.CC.Classifier;
  const Curator = window.CC.PhotoCurator;

  let pendingPhotos = []; // [{ file, previewUrl, isScreenshot }]
  let pendingWallChecked = true;
  let showQuickChips = false;
  let activeQuestion = null;
  let openTopicPickerId = null;
  let visibleLimit = 50;
  let nextScrollMode = "bottom";
  let promptIdx = new Date().getDate() % CFG.QUESTIONS.length;
  let revisitOffset = 0;
  let placeholderIndex = Math.floor(Math.random() * CFG.PLACEHOLDERS.length);

  function requestScrollBottom() {
    nextScrollMode = "bottom";
  }

  function getTodayHeaderDate() {
    const d = new Date();
    const days = ["일", "월", "화", "수", "목", "금", "토"];
    return `${d.getFullYear()}. ${String(d.getMonth() + 1).padStart(2, "0")}. ${String(d.getDate()).padStart(2, "0")} (${days[d.getDay()]})`;
  }

  function getRevisitCandidate(state, app) {
    const today = app.getTodayKey();
    const bookMemos = state.memos.filter((m) => m.inBook && m.rawText);
    if (bookMemos.length < 3) return null;
    const past = bookMemos.filter((m) => app.getDateKey(m.createdAt) !== today);
    const pool = past.length > 0 ? past : bookMemos.slice(0, -1);
    return pool.length ? pool[pool.length - 1 - (revisitOffset % pool.length)] : null;
  }

  function render(container, state, app) {
    const prevFeed = container.querySelector("#memo-feed");
    const savedScrollTop = prevFeed ? prevFeed.scrollTop : 0;
    const draftText = container.querySelector("#memo-input")?.value || "";
    const todayStr = app.getTodayKey();

    const wordChipsHtml = (state.wordChips || [])
      .map((chip) => {
        const doneToday = chip.lastCheckedAt && app.getDateKey(chip.lastCheckedAt) === todayStr;
        return `
          <button class="word-chip ${doneToday ? "done" : ""}" data-word-id="${chip.id}" type="button">
            <span>${doneToday ? "✓" : "+"}</span>
            <span>${app.escapeHtml(chip.label)}</span>
          </button>
        `;
      })
      .join("");

    // 접이식 오늘의 질문 카드
    const curQ = CFG.QUESTIONS[promptIdx % CFG.QUESTIONS.length];
    const unbound = state.memos.filter((m) => !m.bookId);
    const req = Storage.getNextBookRequirement(state);
    const collapsed = Boolean(state.prefs && state.prefs.heroCollapsed);
    const hr = new Date().getHours();
    const wxSrc = hr >= 6 && hr < 19 ? CFG.ASSETS.wxSun : CFG.ASSETS.wxNight;

    const mastheadHtml = collapsed
      ? `
        <div class="today-masthead collapsed">
          <div class="masthead-top">
            <span>${getTodayHeaderDate()} · ${unbound.length}/${req.pieces}</span>
            <button id="btn-toggle-masthead" class="masthead-toggle" type="button">질문 펼치기 ▾</button>
          </div>
        </div>
      `
      : `
        <div class="today-masthead">
          <img class="masthead-art" src="${wxSrc}" alt="" onerror="this.style.display='none'" />
          <div class="masthead-top">
            <span>${getTodayHeaderDate()}</span>
            <div class="masthead-right">
              <span class="masthead-pill">${curQ.tag} · ${unbound.length}/${req.pieces}</span>
              <button id="btn-toggle-masthead" class="masthead-toggle" type="button">접기 ▴</button>
            </div>
          </div>
          <div class="masthead-prompt">${app.escapeHtml(curQ.text)}</div>
          <div class="masthead-actions">
            <button id="btn-answer-masthead" class="masthead-btn primary" type="button">이 질문에 답하기</button>
            <button id="btn-next-masthead" class="masthead-btn" type="button">다른 질문 ↻</button>
          </div>
        </div>
      `;

    const revisitMemo = !collapsed ? getRevisitCandidate(state, app) : null;
    const revisitHtml = revisitMemo
      ? `
        <div class="revisit-strip">
          <div class="revisit-label">
            <span>🔁 다시 보기 · ${app.getDateKey(revisitMemo.createdAt)}</span>
            <div style="display:flex;gap:8px;">
              <button class="text-link-btn" data-action="edit-reflection" data-id="${revisitMemo.id}" type="button" style="color:var(--accent);font-weight:700;">+ 내 생각</button>
              <button id="btn-next-revisit" class="text-link-btn" type="button">다음 ↻</button>
            </div>
          </div>
          <div class="revisit-text">“${app.escapeHtml(revisitMemo.rawText)}”</div>
          ${revisitMemo.reflection ? `<div style="font-size:12px;color:var(--ink-sub);">↳ ${app.escapeHtml(revisitMemo.reflection)}</div>` : ""}
        </div>
      `
      : "";

    let feedHtml = mastheadHtml + revisitHtml;

    if (state.memos.length === 0) {
      feedHtml += CFG.SAMPLE_BUBBLES.map((s) => `
        <article class="memo-card ${s.kind === "compact" ? "compact-log" : "sample-card"}">
          <div class="memo-top-row"><span>${app.escapeHtml(s.label)}</span><span>예시</span></div>
          <div class="memo-text">${app.escapeHtml(s.text)}</div>
          ${s.reflection ? `<div class="reflection-box"><span class="reflection-prefix">↳ 내 생각</span>${app.escapeHtml(s.reflection)}</div>` : ""}
          <div class="memo-badges">
            ${s.badges.map((b) => `<span class="badge-pill">${app.escapeHtml(b)}</span>`).join("")}
          </div>
          <div class="memo-hint">→ ${app.escapeHtml(s.hint)}</div>
        </article>
      `).join("");
    } else {
      const hiddenCount = Math.max(0, state.memos.length - visibleLimit);
      const visibleMemos = hiddenCount > 0 ? state.memos.slice(hiddenCount) : state.memos;
      if (hiddenCount > 0) {
        feedHtml += `<button id="btn-load-older" class="load-more-btn" type="button">이전 기록 더 보기 (${hiddenCount}건)</button>`;
      }

      let lastDate = "";
      feedHtml += visibleMemos.map((m) => {
        const dateKey = app.getDateKey(m.createdAt);
        const divider = dateKey !== lastDate ? `<div class="date-divider">${app.formatDateLabel(dateKey)}</div>` : "";
        lastDate = dateKey;

        const topicInfo = CFG.TOPICS[m.topic] || CFG.TOPICS.life;
        const pids = Storage.getMemoPhotoIds(m);
        const isCompact = !m.inBook && pids.length === 0 && !m.reflection && (m.inputType === "wordChip" || m.inputType === "chip");
        const cardClass = isCompact ? "memo-card compact-log" : (m.inBook ? "memo-card essay-card" : "memo-card");

        const photosHtml = pids.length > 0
          ? `<div class="memo-photo-grid cnt-${Math.min(4, pids.length)}">
              ${pids.map((pid) => `<img class="memo-photo" data-photo-id="${pid}" data-photo-kind="thumb" data-action="view-photo" data-id="${m.id}" data-pid="${pid}" src="${app.getCachedPhoto(pid, "thumb") || ""}" alt="기록 사진" />`).join("")}
            </div>`
          : "";

        const rhythmHtml = (m.rhythmTags || []).map((t) => `<span class="badge-pill">✓ ${app.escapeHtml(t)}</span>`).join("");
        const todoHtml = (m.extractedTodos || []).length > 0
          ? `<button class="badge-pill todo-pill" data-action="goto-todos" type="button">📋 할 일 ${m.extractedTodos.length}</button>`
          : "";
        const wallBtnHtml = pids.length > 0
          ? `<button class="badge-pill ${m.isWallPhoto ? "active-wall" : ""}" data-action="toggle-wall" data-id="${m.id}" type="button">🖼️ ${m.isWallPhoto ? "엽서 걸림" : "책장에 걸기"}</button>`
          : "";
        const bookBtnHtml = `
          <button class="badge-pill ${m.inBook ? "active-book" : ""}" data-action="toggle-book" data-id="${m.id}" type="button">
            ${m.inBook ? "🔖 책 수록" : "메모만"}
          </button>
        `;
        const reflectBtnHtml = !isCompact
          ? `<button class="badge-pill reflect-btn" data-action="edit-reflection" data-id="${m.id}" type="button">${m.reflection ? "✎ 생각 수정" : "+ 내 생각"}</button>`
          : "";
        const questionHtml = m.question ? `<div class="memo-question-tag">Q. ${app.escapeHtml(m.question)}</div>` : "";
        const reflectionHtml = m.reflection
          ? `<div class="reflection-box" data-action="edit-reflection" data-id="${m.id}"><span class="reflection-prefix">↳ 내 생각</span>${app.escapeHtml(m.reflection)}</div>`
          : "";

        const pickerHtml = openTopicPickerId === m.id
          ? `<div class="topic-picker-inline">
              ${Object.values(CFG.TOPICS).map((tp) => `
                <button class="badge-pill ${tp.id === m.topic ? "active-book" : ""}" data-action="set-topic" data-id="${m.id}" data-topic="${tp.id}" type="button">${tp.label}</button>
              `).join("")}
            </div>`
          : "";

        const canEdit = m.inputType !== "wordChip" && m.inputType !== "chip";

        return `
          ${divider}
          <article class="${cardClass}" data-memo-id="${m.id}" style="--topic-color:${topicInfo.color};">
            <div class="memo-top-row">
              <span>${app.formatTime(m.createdAt)}</span>
              <div class="memo-top-actions">
                ${canEdit ? `<button class="text-link-btn" data-action="edit-memo" data-id="${m.id}" type="button">수정</button>` : ""}
                <button class="text-link-btn" data-action="delete-memo" data-id="${m.id}" type="button">×</button>
              </div>
            </div>
            ${questionHtml}
            ${photosHtml}
            ${m.rawText ? `<div class="memo-text">${app.escapeHtml(m.rawText)}</div>` : ""}
            ${reflectionHtml}
            <div class="memo-badges">
              <button class="badge-pill" data-action="open-topic" data-id="${m.id}" type="button" style="border-color:${topicInfo.color};color:${topicInfo.color};background:var(--surface);">
                ${topicInfo.label} ▾
              </button>
              ${rhythmHtml}
              ${todoHtml}
              ${wallBtnHtml}
              ${bookBtnHtml}
              ${reflectBtnHtml}
            </div>
            ${pickerHtml}
          </article>
        `;
      }).join("");
    }

    const photoPreviewHtml = pendingPhotos.length > 0
      ? `
        <div class="photo-preview-bar">
          <div class="preview-thumbs">
            ${pendingPhotos.map((p) => `<img src="${p.previewUrl}" alt="첨부" />`).join("")}
          </div>
          <label style="flex:1;display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input id="chk-pending-wall" type="checkbox" ${pendingWallChecked ? "checked" : ""} />
            <span>책장 엽서 걸기 (${pendingPhotos.length}장)</span>
          </label>
          <button id="btn-clear-photo" class="badge-pill" type="button">취소</button>
        </div>
      `
      : "";

    const questionBannerHtml = activeQuestion
      ? `
        <div class="photo-preview-bar" style="justify-content:space-between;">
          <span>🎲 ${app.escapeHtml(activeQuestion)}</span>
          <button id="btn-clear-question" class="badge-pill" type="button">×</button>
        </div>
      `
      : "";

    const quickTrayHtml = showQuickChips
      ? `<div class="quick-chips-tray">
          ${CFG.QUICK_CHIPS.map((c) => `<button class="word-chip" data-quick-id="${c.id}" type="button">${c.label}</button>`).join("")}
        </div>`
      : "";

    container.innerHTML = `
      <div class="word-chip-bar">
        ${wordChipsHtml}
        <button id="btn-edit-words" class="word-chip add-chip" type="button">+ 편집</button>
      </div>
      <div id="memo-feed" class="memo-feed">${feedHtml}</div>
      <div class="composer-dock">
        ${photoPreviewHtml}
        ${questionBannerHtml}
        ${quickTrayHtml}
        <div class="composer-tools">
          <input id="file-photo-input" type="file" accept="image/*" multiple class="hidden" />
          <button id="btn-pick-photo" class="tool-btn" type="button">📷 사진 선별</button>
          <button id="btn-toggle-quick" class="tool-btn" type="button">⚡ 1초 기록</button>
          <button id="btn-pick-question" class="tool-btn" type="button">🎲 질문</button>
        </div>
        <div class="composer-row">
          <textarea id="memo-input" class="composer-input" rows="1" placeholder="${app.escapeHtml(CFG.PLACEHOLDERS[placeholderIndex])}">${app.escapeHtml(draftText)}</textarea>
          <button id="btn-send-memo" class="send-btn" type="button">기록</button>
        </div>
      </div>
    `;

    bindEvents(container, state, app);
    app.hydratePhotoElements(container);

    const feedEl = container.querySelector("#memo-feed");
    if (feedEl) {
      if (state.memos.length === 0) feedEl.scrollTop = 0;
      else if (nextScrollMode === "bottom") feedEl.scrollTop = feedEl.scrollHeight;
      else feedEl.scrollTop = savedScrollTop;
      nextScrollMode = "preserve";
    }
  }

  function bindEvents(container, state, app) {
    container.querySelector("#btn-toggle-masthead")?.addEventListener("click", () => {
      state.prefs.heroCollapsed = !state.prefs.heroCollapsed;
      Storage.saveState(state);
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    container.querySelector("#btn-answer-masthead")?.addEventListener("click", () => {
      activeQuestion = CFG.QUESTIONS[promptIdx % CFG.QUESTIONS.length].text;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
      container.querySelector("#memo-input")?.focus();
    });

    container.querySelector("#btn-next-masthead")?.addEventListener("click", () => {
      promptIdx = (promptIdx + 1) % CFG.QUESTIONS.length;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    container.querySelector("#btn-next-revisit")?.addEventListener("click", () => {
      revisitOffset += 1;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    container.querySelectorAll("[data-word-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chip = state.wordChips.find((w) => w.id === btn.dataset.wordId);
        if (!chip) return;
        const todayStr = app.getTodayKey();
        const isDone = chip.lastCheckedAt && app.getDateKey(chip.lastCheckedAt) === todayStr;

        if (isDone) {
          chip.lastCheckedAt = null;
          chip.totalCount = Math.max(0, (chip.totalCount || 1) - 1);
          const idx = [...state.memos].reverse().findIndex(
            (m) => m.inputType === "wordChip" && m.rawText === chip.label && app.getDateKey(m.createdAt) === todayStr && !m.bookId
          );
          if (idx !== -1) state.memos.splice(state.memos.length - 1 - idx, 1);
          Storage.saveState(state);
          nextScrollMode = "preserve";
          app.refreshAll();
          app.showToast(`${chip.label} 체크를 해제했어요.`);
        } else {
          chip.lastCheckedAt = new Date().toISOString();
          chip.totalCount = (chip.totalCount || 0) + 1;
          addMemoRecord(chip.label, { inputType: "wordChip", topic: "life", tag: chip.label }, state, app, true);
        }
      });
    });

    container.querySelector("#btn-edit-words")?.addEventListener("click", () => app.openWordChipModal());
    container.querySelector("#btn-load-older")?.addEventListener("click", () => {
      visibleLimit += 50;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    const feed = container.querySelector("#memo-feed");
    feed?.addEventListener("click", (ev) => {
      const target = ev.target.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;
      const id = target.dataset.id;

      if (action === "goto-todos") {
        app.switchTab("drawer", "todos");
        return;
      }

      const memo = state.memos.find((m) => m.id === id);
      if (!memo) return;

      if (action === "view-photo") {
        app.openPhotoViewerModal(memo, target.dataset.pid);
      } else if (action === "open-topic") {
        openTopicPickerId = openTopicPickerId === id ? null : id;
        nextScrollMode = "preserve";
        app.refreshTab("memo");
      } else if (action === "set-topic") {
        const newTopic = target.dataset.topic;
        openTopicPickerId = null;
        const suggestion = Classifier.trackCorrection(state, memo, newTopic);
        Storage.saveState(state);
        nextScrollMode = "preserve";
        app.refreshAll();
        const label = CFG.TOPICS[newTopic]?.label || "일상";
        if (suggestion) {
          app.showToast(`'${suggestion.token}'은 앞으로 [${label}]에 넣을까요?`, "예", () => {
            Classifier.confirmPersonalDict(state, suggestion.token, suggestion.topic);
            Storage.saveState(state);
            app.showToast(`'${suggestion.token}' → [${label}]로 기억했어요.`);
          });
        } else {
          app.showToast(`[${label}]으로 옮겼어요.`);
        }
      } else if (action === "toggle-book") {
        memo.inBook = !memo.inBook;
        const events = Storage.checkMilestones(state);
        Storage.saveState(state);
        nextScrollMode = "preserve";
        app.refreshAll();
        if (events.newBook) {
          app.markShelfNotice();
          app.showToast(`${events.newBook.title}이 완성됐어요.`, "보기", () => app.switchTab("shelf"));
        } else {
          app.showToast(memo.inBook ? "기록집에 담았어요." : "메모로만 남겼어요.");
        }
      } else if (action === "toggle-wall") {
        memo.isWallPhoto = !memo.isWallPhoto;
        Storage.saveState(state);
        nextScrollMode = "preserve";
        app.refreshAll();
        app.showToast(memo.isWallPhoto ? "책장 엽서 걸이에 걸었어요." : "엽서 걸이에서 내렸어요.");
      } else if (action === "edit-reflection") {
        openReflectionModal(memo, state, app);
      } else if (action === "edit-memo") {
        openEditMemoModal(memo, state, app);
      } else if (action === "delete-memo") {
        app.openConfirmModal({
          title: "기록 삭제",
          message: "이 기록을 삭제할까요? 연결된 사진도 함께 정리돼요.",
          confirmLabel: "삭제",
          danger: true,
          onConfirm: () => deleteMemoCompletely(memo, state, app)
        });
      }
    });

    // 사진 다중 선택 & 후보 선별 시트
    const fileInput = container.querySelector("#file-photo-input");
    container.querySelector("#btn-pick-photo")?.addEventListener("click", () => fileInput.click());
    fileInput?.addEventListener("change", async () => {
      if (!fileInput.files || fileInput.files.length === 0) return;
      const files = Array.from(fileInput.files);
      fileInput.value = "";
      await handleSelectedFiles(files, state, app, false);
    });

    container.querySelector("#chk-pending-wall")?.addEventListener("change", (ev) => {
      pendingWallChecked = ev.target.checked;
    });
    container.querySelector("#btn-clear-photo")?.addEventListener("click", () => {
      clearPendingPhotos();
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    container.querySelector("#btn-toggle-quick")?.addEventListener("click", () => {
      showQuickChips = !showQuickChips;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    container.querySelectorAll("[data-quick-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chip = CFG.QUICK_CHIPS.find((c) => c.id === btn.dataset.quickId);
        if (!chip) return;
        showQuickChips = false;
        addMemoRecord(chip.label, { inputType: "chip", topic: chip.topic, tag: chip.tag }, state, app, true);
      });
    });

    container.querySelector("#btn-pick-question")?.addEventListener("click", () => {
      const texts = CFG.QUESTIONS.map((q) => q.text).filter((t) => t !== activeQuestion);
      activeQuestion = texts[Math.floor(Math.random() * texts.length)];
      nextScrollMode = "preserve";
      app.refreshTab("memo");
      container.querySelector("#memo-input")?.focus();
    });

    container.querySelector("#btn-clear-question")?.addEventListener("click", () => {
      activeQuestion = null;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    const input = container.querySelector("#memo-input");
    const sendBtn = container.querySelector("#btn-send-memo");

    async function handleSend() {
      const text = input.value.trim();
      if (!text && pendingPhotos.length === 0) return;

      const photoIds = [];
      let allScreenshots = pendingPhotos.length > 0;
      if (pendingPhotos.length > 0) {
        try {
          for (const item of pendingPhotos) {
            const saved = await Storage.savePhoto(item.file);
            photoIds.push(saved.id);
            app.setCachedPhoto(saved.id, saved.thumbUrl, saved.dataUrl);
            if (!item.isScreenshot) allScreenshots = false;
          }
        } catch (e) {
          app.showToast("사진 저장 중 문제가 생겼어요.");
          return;
        }
      }

      const isWallPhoto = photoIds.length > 0 && pendingWallChecked;
      const usedQuestion = activeQuestion;
      input.value = "";
      clearPendingPhotos();
      activeQuestion = null;
      placeholderIndex = (placeholderIndex + 1) % CFG.PLACEHOLDERS.length;

      addMemoRecord(
        text,
        {
          inputType: photoIds.length > 0 && !text ? "photo" : "text",
          photoIds,
          hasPhoto: photoIds.length > 0,
          isScreenshotOnly: allScreenshots,
          isWallPhoto,
          question: usedQuestion
        },
        state,
        app,
        false
      );
    }

    sendBtn?.addEventListener("click", handleSend);
    input?.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        handleSend();
      }
    });
  }

  async function handleSelectedFiles(files, state, app, directFromShelf) {
    app.showToast("사진 후보를 살피는 중이에요...");
    const analyzed = await Curator.analyzeFiles(files);

    // 1장만 고른 경우(메모 탭): 스크린샷 여부만 반영해 즉시 첨부
    if (analyzed.length === 1 && !directFromShelf) {
      clearPendingPhotos();
      const only = analyzed[0];
      pendingPhotos = [{ file: only.file, previewUrl: only.previewUrl, isScreenshot: only.isScreenshot }];
      pendingWallChecked = !only.isScreenshot;
      if (only.isScreenshot) app.showToast("캡처 이미지라 책장 엽서 체크를 꺼두었어요.");
      nextScrollMode = "preserve";
      app.refreshTab("memo");
      return;
    }

    openCuratorModal(analyzed, state, app, directFromShelf);
  }

  function openCuratorModal(items, state, app, directFromShelf) {
    let hangOnWall = items.some((it) => it.selected && !it.isScreenshot);
    let caption = "";

    function drawSheet() {
      const picked = items.filter((it) => it.selected);
      const gridHtml = items.map((it) => `
        <div class="curator-card ${it.selected ? "picked" : ""}" data-cur-id="${it.id}">
          <img src="${it.previewUrl}" alt="후보 사진" />
          <span class="curator-check">${it.selected ? "✓" : ""}</span>
          <div class="curator-tag-bar">
            ${it.recommended ? `<span class="cur-pill best">✨ 베스트</span>` : ""}
            ${it.isScreenshot ? `<span class="cur-pill warn">캡처 감지</span>` : ""}
            ${it.burstGroup ? `<span class="cur-pill burst">비슷한 컷 ${it.burstGroup}</span>` : ""}
            ${!it.recommended && !it.isScreenshot && !it.burstGroup ? `<span>후보</span>` : ""}
          </div>
        </div>
      `).join("");

      app.openModal(`
        <div class="modal-header">
          <h2 class="modal-title">잘 나온 사진 선별 (${picked.length}/4)</h2>
          <button class="close-btn" id="btn-cur-cancel" type="button">×</button>
        </div>
        <p style="font-size:12.5px;color:var(--ink-sub);margin:0 0 10px;">
          선명도와 노출이 좋은 컷을 먼저 골라두었어요. 원하는 사진을 눌러 바꿀 수 있어요.
        </p>
        <div class="curator-grid">${gridHtml}</div>
        ${directFromShelf
          ? `<input id="cur-caption" class="composer-input" style="width:100%;margin-bottom:10px;" placeholder="사진과 함께 남길 한 줄 (선택)" value="${app.escapeHtml(caption)}" />`
          : ""}
        <label style="display:flex;align-items:center;gap:7px;font-size:13px;color:var(--ink-sub);margin-bottom:12px;cursor:pointer;">
          <input id="cur-wall-chk" type="checkbox" ${hangOnWall ? "checked" : ""} />
          <span>책장 엽서 걸이에 함께 걸기</span>
        </label>
        <div style="display:flex;gap:8px;">
          <button id="btn-cur-close" class="btn-secondary" type="button">취소</button>
          <button id="btn-cur-apply" class="btn-primary" type="button">${directFromShelf ? "책장에 바로 걸기" : `선택 완료 (${picked.length}장)`}</button>
        </div>
      `, (modalEl) => {
        const cancelAll = () => {
          Curator.revokeItems(items);
          app.closeModal();
        };
        modalEl.querySelector("#btn-cur-cancel")?.addEventListener("click", cancelAll);
        modalEl.querySelector("#btn-cur-close")?.addEventListener("click", cancelAll);

        modalEl.querySelector("#cur-caption")?.addEventListener("input", (ev) => {
          caption = ev.target.value;
        });
        modalEl.querySelector("#cur-wall-chk")?.addEventListener("change", (ev) => {
          hangOnWall = ev.target.checked;
        });

        modalEl.querySelectorAll("[data-cur-id]").forEach((card) => {
          card.addEventListener("click", () => {
            const target = items.find((x) => x.id === card.dataset.curId);
            if (!target) return;
            if (target.selected) {
              target.selected = false;
            } else {
              const curPicked = items.filter((x) => x.selected).length;
              if (curPicked >= 4) {
                app.showToast("한 기록에는 최대 4장까지 고를 수 있어요.");
                return;
              }
              target.selected = true;
            }
            hangOnWall = items.some((x) => x.selected && !x.isScreenshot);
            drawSheet();
          });
        });

        modalEl.querySelector("#btn-cur-apply")?.addEventListener("click", async () => {
          const chosen = items.filter((x) => x.selected);
          if (chosen.length === 0) {
            app.showToast("사진을 1장 이상 선택해 주세요.");
            return;
          }

          if (directFromShelf) {
            const photoIds = [];
            let allShot = true;
            for (const c of chosen) {
              const saved = await Storage.savePhoto(c.file);
              photoIds.push(saved.id);
              app.setCachedPhoto(saved.id, saved.thumbUrl, saved.dataUrl);
              if (!c.isScreenshot) allShot = false;
            }
            Curator.revokeItems(items);
            app.closeModal();
            addMemoRecord(
              caption.trim(),
              {
                inputType: caption.trim() ? "text" : "photo",
                photoIds,
                hasPhoto: true,
                isScreenshotOnly: allShot,
                isWallPhoto: hangOnWall
              },
              state,
              app,
              false
            );
            app.showToast("고른 사진을 책장 엽서에 걸었어요.");
          } else {
            // 선택되지 않은 URL만 해제하고 선택된 것은 composer로 이동
            items.forEach((x) => { if (!x.selected) URL.revokeObjectURL(x.previewUrl); });
            clearPendingPhotos();
            pendingPhotos = chosen.map((c) => ({
              file: c.file,
              previewUrl: c.previewUrl,
              isScreenshot: c.isScreenshot
            }));
            pendingWallChecked = hangOnWall;
            app.closeModal();
            nextScrollMode = "preserve";
            app.refreshTab("memo");
          }
        });
      });
    }
    drawSheet();
  }

  // 책장 탭의 '+ 오늘의 한 컷 고르기'에서 직접 호출
  function openShelfPhotoPicker(state, app) {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/*";
    picker.multiple = true;
    picker.onchange = async () => {
      if (picker.files && picker.files.length > 0) {
        await handleSelectedFiles(Array.from(picker.files), state, app, true);
      }
    };
    picker.click();
  }

  function openReflectionModal(memo, state, app) {
    app.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">내 생각 한 줄 덧붙이기</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <div style="font-size:13px;color:var(--ink-sub);background:var(--surface-soft);padding:10px 12px;border-radius:10px;margin-bottom:10px;">
        ${app.escapeHtml(memo.rawText || "(사진 기록)")}
      </div>
      <textarea id="reflection-input" class="composer-input" rows="3" style="width:100%;margin-bottom:9px;" placeholder="이 기록을 보고 든 내 생각이나 다음 행동을 한 줄로 남겨보세요.">${app.escapeHtml(memo.reflection || "")}</textarea>
      <p style="font-size:12px;color:var(--ink-muted);margin:0 0 11px;">내 생각을 덧붙이면 자동으로 기록집 본문(🔖)에 실려요.</p>
      <div style="display:flex;gap:8px;">
        <button class="btn-secondary" data-close type="button">취소</button>
        <button id="btn-save-reflection" class="btn-primary" type="button">저장</button>
      </div>
    `, (modalEl) => {
      const ta = modalEl.querySelector("#reflection-input");
      ta.focus();
      modalEl.querySelector("#btn-save-reflection")?.addEventListener("click", () => {
        const val = ta.value.trim();
        memo.reflection = val || null;
        if (val) memo.inBook = true;
        const events = Storage.checkMilestones(state);
        Storage.saveState(state);
        app.closeModal();
        nextScrollMode = "preserve";
        app.refreshAll();
        if (events.newBook) {
          app.markShelfNotice();
          app.showToast(`${events.newBook.title}이 완성됐어요.`, "보기", () => app.switchTab("shelf"));
        } else {
          app.showToast(val ? "내 생각을 함께 담았어요." : "꼬리 생각을 비웠어요.");
        }
      });
    });
  }

  function openEditMemoModal(memo, state, app) {
    app.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">기록 수정</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <textarea id="edit-memo-text" class="composer-input" rows="4" style="width:100%;max-height:220px;margin-bottom:12px;">${app.escapeHtml(memo.rawText || "")}</textarea>
      <div style="display:flex;gap:8px;">
        <button class="btn-secondary" data-close type="button">취소</button>
        <button id="btn-save-edit-memo" class="btn-primary" type="button">저장</button>
      </div>
    `, (modalEl) => {
      const ta = modalEl.querySelector("#edit-memo-text");
      ta.focus();
      modalEl.querySelector("#btn-save-edit-memo")?.addEventListener("click", () => {
        const nextText = ta.value.trim();
        const pids = Storage.getMemoPhotoIds(memo);
        if (!nextText && pids.length === 0) return;

        const res = Classifier.classifyMemo(
          nextText,
          { inputType: memo.inputType, photoIds: pids, question: memo.question, isEdit: true },
          state
        );
        memo.rawText = res.cleanText;
        memo.rhythmTags = res.rhythmTags;
        memo.extractedTodos = res.extractedTodos;
        if (memo.topicSource !== "user") memo.topic = res.topic;

        state.todos = state.todos.filter((t) => !(t.memoId === memo.id && !t.done));
        res.extractedTodos.forEach((todoText, i) => {
          state.todos.unshift({
            id: "td_" + Date.now() + "_" + i,
            text: todoText,
            done: false,
            createdAt: new Date().toISOString(),
            memoId: memo.id
          });
        });

        Storage.saveState(state);
        app.closeModal();
        nextScrollMode = "preserve";
        app.refreshAll();
        app.showToast("기록을 수정했어요.");
      });
    });
  }

  async function deleteMemoCompletely(memo, state, app) {
    const todayStr = app.getTodayKey();
    state.memos = state.memos.filter((m) => m.id !== memo.id);

    const pids = Storage.getMemoPhotoIds(memo);
    for (const pid of pids) {
      await Storage.deletePhoto(pid);
      app.deleteCachedPhoto(pid);
    }

    state.todos = state.todos.filter((t) => !(t.memoId === memo.id && !t.done));

    if (memo.inputType === "wordChip" && app.getDateKey(memo.createdAt) === todayStr) {
      const chip = state.wordChips.find((w) => w.label === memo.rawText);
      const stillHas = state.memos.some(
        (m) => m.inputType === "wordChip" && m.rawText === memo.rawText && app.getDateKey(m.createdAt) === todayStr
      );
      if (chip && !stillHas) {
        chip.lastCheckedAt = null;
        chip.totalCount = Math.max(0, (chip.totalCount || 1) - 1);
      }
    }

    Storage.saveState(state);
    nextScrollMode = "preserve";
    app.refreshAll();
    app.showToast("기록을 삭제했어요.");
  }

  function clearPendingPhotos() {
    pendingPhotos.forEach((p) => { if (p.previewUrl) URL.revokeObjectURL(p.previewUrl); });
    pendingPhotos = [];
    pendingWallChecked = true;
  }

  function addMemoRecord(rawText, opts, state, app, isChip) {
    const result = Classifier.classifyMemo(rawText, opts, state);
    const nowIso = new Date().toISOString();
    const pids = opts.photoIds || (opts.photoId ? [opts.photoId] : []);
    const memo = {
      id: "m_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5),
      createdAt: nowIso,
      inputType: opts.inputType || "text",
      question: opts.question || null,
      rawText: result.cleanText,
      reflection: null,
      photoId: pids[0] || null,
      photoIds: pids,
      isWallPhoto: Boolean(opts.isWallPhoto),
      topic: result.topic,
      topicSource: result.topicSource,
      rhythmTags: result.rhythmTags,
      extractedTodos: result.extractedTodos,
      inBook: result.inBook,
      bookId: null
    };

    const todayStr = app.getTodayKey();
    (result.matchedWordChips || []).forEach((chipId) => {
      const chip = state.wordChips.find((w) => w.id === chipId);
      if (chip && (!chip.lastCheckedAt || app.getDateKey(chip.lastCheckedAt) !== todayStr)) {
        chip.lastCheckedAt = nowIso;
        chip.totalCount = (chip.totalCount || 0) + 1;
      }
    });

    if (result.extractedTodos.length > 0) {
      result.extractedTodos.forEach((todoText, i) => {
        state.todos.unshift({
          id: "td_" + Date.now() + "_" + i,
          text: todoText,
          done: false,
          createdAt: nowIso,
          memoId: memo.id
        });
      });
    }

    state.memos.push(memo);
    const events = Storage.checkMilestones(state);
    Storage.saveState(state);
    nextScrollMode = "bottom";
    app.refreshAll();

    if (events.newBook) {
      app.markShelfNotice();
      app.showToast(`${events.newBook.title}이 완성됐어요.`, "책장 보기", () => app.switchTab("shelf"));
    } else if (events.newLetter) {
      app.showToast(`${events.newLetter.atPiece}개 회고 편지가 도착했어요.`, "열기", () => app.openMailboxModal());
    } else if (result.extractedTodos.length > 0 && !state.flags.seenTodoNotice) {
      state.flags.seenTodoNotice = true;
      Storage.saveState(state);
      app.showToast("할 일은 '정리' 탭에 따로 모았어요.", "보기", () => app.switchTab("drawer", "todos"));
    } else if (state.memos.length === 1) {
      app.markShelfNotice();
      app.showToast("첫 기록이 책장에 쌓였어요.", "책장 보기", () => app.switchTab("shelf"));
    } else if (isChip) {
      app.showToast(`✓ ${rawText} 기록했어요.`);
    }
  }

  return { render, requestScrollBottom, openShelfPhotoPicker };
})();
