window.CC = window.CC || {};

window.CC.TabMemo = (() => {
  const CFG = window.CC.CONFIG;
  const Storage = window.CC.Storage;
  const Classifier = window.CC.Classifier;

  let pendingPhotoFile = null;
  let pendingPhotoPreviewUrl = null;
  let pendingWallChecked = true;
  let showQuickChips = false;
  let activeQuestion = null;
  let openTopicPickerId = null;
  let visibleLimit = 50;
  let nextScrollMode = "bottom"; // "bottom" | "preserve"
  let placeholderIndex = Math.floor(Math.random() * CFG.PLACEHOLDERS.length);

  function requestScrollBottom() {
    nextScrollMode = "bottom";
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

    let feedHtml = "";
    if (state.memos.length === 0) {
      feedHtml = CFG.SAMPLE_BUBBLES.map((s) => `
        <article class="memo-card sample-card">
          <div class="memo-top-row"><span>${app.escapeHtml(s.label)}</span><span>샘플</span></div>
          <div class="memo-text">${app.escapeHtml(s.text)}</div>
          <div class="memo-badges">
            ${s.badges.map((b) => `<span class="badge-pill">${app.escapeHtml(b)}</span>`).join("")}
          </div>
          <div class="memo-hint">→ ${app.escapeHtml(s.hint)}</div>
        </article>
      `).join("") + `
        <div class="quick-start-grid">
          <button class="quick-start-btn" id="qs-photo" type="button"><span>📷</span><span>사진 올리기</span></button>
          <button class="quick-start-btn" id="qs-chip" type="button"><span>⚡</span><span>1초 기록</span></button>
          <button class="quick-start-btn" id="qs-write" type="button"><span>✏️</span><span>한 줄 적기</span></button>
        </div>
      `;
    } else {
      const hiddenCount = Math.max(0, state.memos.length - visibleLimit);
      const visibleMemos = hiddenCount > 0 ? state.memos.slice(hiddenCount) : state.memos;

      if (hiddenCount > 0) {
        feedHtml += `<button id="btn-load-older" class="load-more-btn" type="button">이전 기록 더 보기 (${hiddenCount}건)</button>`;
      }

      let lastDate = "";
      feedHtml += visibleMemos.map((m) => {
        const dateKey = app.getDateKey(m.createdAt);
        const divider = dateKey !== lastDate
          ? `<div class="date-divider">${app.formatDateLabel(dateKey)}</div>`
          : "";
        lastDate = dateKey;

        const topicInfo = CFG.TOPICS[m.topic] || CFG.TOPICS.life;
        const photoUrl = m.photoId ? app.getCachedPhoto(m.photoId) : null;
        const rhythmHtml = (m.rhythmTags || [])
          .map((t) => `<span class="badge-pill">✓ ${app.escapeHtml(t)}</span>`)
          .join("");
        const todoHtml = (m.extractedTodos || []).length > 0
          ? `<button class="badge-pill todo-pill" data-action="goto-todos" type="button">📋 할 일 ${m.extractedTodos.length}</button>`
          : "";
        const wallBtnHtml = m.photoId
          ? `<button class="badge-pill ${m.isWallPhoto ? "active-wall" : ""}" data-action="toggle-wall" data-id="${m.id}" type="button">🖼️ ${m.isWallPhoto ? "벽 액자" : "벽에 걸기"}</button>`
          : "";
        const bookBtnHtml = `
          <button class="badge-pill ${m.inBook ? "active-book" : ""}" data-action="toggle-book" data-id="${m.id}" type="button">
            ${m.inBook ? "🔖 책 수록" : "횟수·메모만"}
          </button>
        `;
        const questionHtml = m.question
          ? `<div class="memo-question-tag">Q. ${app.escapeHtml(m.question)}</div>`
          : "";

        const pickerHtml = openTopicPickerId === m.id
          ? `<div class="topic-picker-inline">
              ${Object.values(CFG.TOPICS).map((tp) => `
                <button class="badge-pill ${tp.id === m.topic ? "active-book" : ""}" data-action="set-topic" data-id="${m.id}" data-topic="${tp.id}" type="button">
                  ${tp.label}
                </button>
              `).join("")}
            </div>`
          : "";

        const canEdit = m.inputType !== "wordChip" && m.inputType !== "chip";

        return `
          ${divider}
          <article class="memo-card" data-memo-id="${m.id}">
            <div class="memo-top-row">
              <span>${app.formatTime(m.createdAt)}</span>
              <div class="memo-top-actions">
                ${canEdit ? `<button class="text-link-btn" data-action="edit-memo" data-id="${m.id}" type="button">수정</button>` : ""}
                <button class="text-link-btn" data-action="delete-memo" data-id="${m.id}" type="button">×</button>
              </div>
            </div>
            ${questionHtml}
            ${m.photoId ? `<img class="memo-photo" data-photo-id="${m.photoId}" src="${photoUrl || ""}" alt="기록 사진" />` : ""}
            ${m.rawText ? `<div class="memo-text">${app.escapeHtml(m.rawText)}</div>` : ""}
            <div class="memo-badges">
              <button class="badge-pill" data-action="open-topic" data-id="${m.id}" type="button" style="border-color:${topicInfo.color};color:${topicInfo.color};background:#fff;">
                ${topicInfo.label} ▾
              </button>
              ${rhythmHtml}
              ${todoHtml}
              ${wallBtnHtml}
              ${bookBtnHtml}
            </div>
            ${pickerHtml}
          </article>
        `;
      }).join("");
    }

    const photoPreviewHtml = pendingPhotoPreviewUrl
      ? `
        <div class="photo-preview-bar">
          <img src="${pendingPhotoPreviewUrl}" alt="미리보기" />
          <label style="flex:1;display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input id="chk-pending-wall" type="checkbox" ${pendingWallChecked ? "checked" : ""} />
            <span>서재 벽 액자에 걸기</span>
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
      ? `
        <div class="quick-chips-tray">
          ${CFG.QUICK_CHIPS.map((c) => `
            <button class="word-chip" data-quick-id="${c.id}" type="button">${c.label}</button>
          `).join("")}
        </div>
      `
      : "";

    container.innerHTML = `
      <div class="word-chip-bar">
        ${wordChipsHtml}
        <button id="btn-edit-words" class="word-chip add-chip" type="button">+ 단어 편집</button>
      </div>
      <div id="memo-feed" class="memo-feed">${feedHtml}</div>
      <div class="composer-dock">
        ${photoPreviewHtml}
        ${questionBannerHtml}
        ${quickTrayHtml}
        <div class="composer-tools">
          <input id="file-photo-input" type="file" accept="image/*" class="hidden" />
          <button id="btn-pick-photo" class="tool-btn" type="button">📷 사진</button>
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

    // 스크롤 복원 또는 최신 글로 이동
    const feedEl = container.querySelector("#memo-feed");
    if (feedEl) {
      if (nextScrollMode === "bottom") {
        feedEl.scrollTop = feedEl.scrollHeight;
      } else {
        feedEl.scrollTop = savedScrollTop;
      }
      nextScrollMode = "preserve";
    }
  }

  function bindEvents(container, state, app) {
    // 상단 단어 칩 체크 / 해제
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
          if (idx !== -1) {
            state.memos.splice(state.memos.length - 1 - idx, 1);
          }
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

    container.querySelector("#btn-edit-words")?.addEventListener("click", () => {
      app.openWordChipModal();
    });

    container.querySelector("#btn-load-older")?.addEventListener("click", () => {
      visibleLimit += 50;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    // 첫 화면 빠른 시작 버튼 3개
    container.querySelector("#qs-photo")?.addEventListener("click", () => {
      container.querySelector("#file-photo-input")?.click();
    });
    container.querySelector("#qs-chip")?.addEventListener("click", () => {
      showQuickChips = true;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });
    container.querySelector("#qs-write")?.addEventListener("click", () => {
      container.querySelector("#memo-input")?.focus();
    });

    // 피드 배지 / 수정 / 삭제
    const feed = container.querySelector("#memo-feed");
    feed?.addEventListener("click", async (ev) => {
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

      if (action === "open-topic") {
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
          app.showToast(
            `'${suggestion.token}'은 앞으로 [${label}]에 넣을까요?`,
            "예",
            () => {
              Classifier.confirmPersonalDict(state, suggestion.token, suggestion.topic);
              Storage.saveState(state);
              app.showToast(`'${suggestion.token}' → [${label}]로 기억했어요.`);
            }
          );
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
          app.showToast(memo.inBook ? "기록집에 담았어요." : "횟수·메모로만 남겼어요.");
        }
      } else if (action === "toggle-wall") {
        memo.isWallPhoto = !memo.isWallPhoto;
        Storage.saveState(state);
        nextScrollMode = "preserve";
        app.refreshAll();
        app.showToast(memo.isWallPhoto ? "서재 벽 액자에 걸었어요." : "벽 액자에서 내렸어요.");
      } else if (action === "edit-memo") {
        openEditMemoModal(memo, state, app);
      } else if (action === "delete-memo") {
        if (!confirm("이 기록을 삭제할까요?")) return;
        await deleteMemoCompletely(memo, state, app);
      }
    });

    // 입력 독 이벤트
    const fileInput = container.querySelector("#file-photo-input");
    container.querySelector("#btn-pick-photo")?.addEventListener("click", () => fileInput.click());
    fileInput?.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (pendingPhotoPreviewUrl) URL.revokeObjectURL(pendingPhotoPreviewUrl);
      pendingPhotoFile = file;
      pendingPhotoPreviewUrl = URL.createObjectURL(file);
      pendingWallChecked = true;
      nextScrollMode = "preserve";
      app.refreshTab("memo");
    });

    container.querySelector("#chk-pending-wall")?.addEventListener("change", (ev) => {
      pendingWallChecked = ev.target.checked;
    });
    container.querySelector("#btn-clear-photo")?.addEventListener("click", () => {
      clearPendingPhoto();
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
      const pool = CFG.QUESTIONS.filter((q) => q !== activeQuestion);
      activeQuestion = pool[Math.floor(Math.random() * pool.length)];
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
      if (!text && !pendingPhotoFile) return;

      let photoId = null;
      let isWallPhoto = false;
      if (pendingPhotoFile) {
        try {
          const saved = await Storage.savePhoto(pendingPhotoFile);
          photoId = saved.id;
          app.setCachedPhoto(saved.id, saved.dataUrl);
          isWallPhoto = pendingWallChecked;
        } catch (e) {
          app.showToast("사진 저장 중 문제가 생겼어요.");
          return;
        }
      }

      const usedQuestion = activeQuestion;
      input.value = "";
      clearPendingPhoto();
      activeQuestion = null;
      placeholderIndex = (placeholderIndex + 1) % CFG.PLACEHOLDERS.length;

      addMemoRecord(
        text,
        {
          inputType: photoId && !text ? "photo" : "text",
          photoId,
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
        if (!nextText && !memo.photoId) return;

        const res = Classifier.classifyMemo(
          nextText,
          { inputType: memo.inputType, photoId: memo.photoId, question: memo.question, isEdit: true },
          state
        );
        memo.rawText = res.cleanText;
        memo.rhythmTags = res.rhythmTags;
        memo.extractedTodos = res.extractedTodos;
        if (memo.topicSource !== "user") {
          memo.topic = res.topic;
        }
        // 연결된 미완료 할 일 갱신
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

    // 1. 사진 DB 정리
    if (memo.photoId) {
      await Storage.deletePhoto(memo.photoId);
      app.deleteCachedPhoto(memo.photoId);
    }

    // 2. 연결된 미완료 할 일 정리
    state.todos = state.todos.filter((t) => !(t.memoId === memo.id && !t.done));

    // 3. 오늘 단어 칩 상태 복구
    if (memo.inputType === "wordChip" && app.getDateKey(memo.createdAt) === todayStr) {
      const chip = state.wordChips.find((w) => w.label === memo.rawText);
      const stillHasToday = state.memos.some(
        (m) => m.inputType === "wordChip" && m.rawText === memo.rawText && app.getDateKey(m.createdAt) === todayStr
      );
      if (chip && !stillHasToday) {
        chip.lastCheckedAt = null;
        chip.totalCount = Math.max(0, (chip.totalCount || 1) - 1);
      }
    }

    Storage.saveState(state);
    nextScrollMode = "preserve";
    app.refreshAll();
    app.showToast("기록을 삭제했어요.");
  }

  function clearPendingPhoto() {
    if (pendingPhotoPreviewUrl) URL.revokeObjectURL(pendingPhotoPreviewUrl);
    pendingPhotoFile = null;
    pendingPhotoPreviewUrl = null;
    pendingWallChecked = true;
  }

  function addMemoRecord(rawText, opts, state, app, isChip) {
    const result = Classifier.classifyMemo(rawText, opts, state);
    const nowIso = new Date().toISOString();
    const memo = {
      id: "m_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5),
      createdAt: nowIso,
      inputType: opts.inputType || "text",
      question: opts.question || null,
      rawText: result.cleanText,
      photoId: opts.photoId || null,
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
      app.showToast(`${events.newBook.title}과 편지가 도착했어요.`, "보기", () => app.switchTab("shelf"));
    } else if (events.newLetter) {
      app.showToast(`${events.newLetter.atPiece}조각 편지가 우편함에 도착했어요.`, "열기", () => app.openMailboxModal());
    } else if (result.extractedTodos.length > 0 && !state.flags.seenTodoNotice) {
      state.flags.seenTodoNotice = true;
      Storage.saveState(state);
      app.showToast("할 일은 '서랍'에 따로 모았어요.", "보기", () => app.switchTab("drawer", "todos"));
    } else if (state.memos.length === 1) {
      app.markShelfNotice();
      app.showToast("첫 조각이 서재에 꽂혔어요.", "서재 보기", () => app.switchTab("shelf"));
    } else if (isChip) {
      app.showToast(`✓ ${rawText} 기록했어요.`);
    }
  }

  return { render, requestScrollBottom };
})();
