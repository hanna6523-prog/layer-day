window.CC = window.CC || {};

window.CC.TabShelf = (() => {
  const CFG = window.CC.CONFIG;
  const Storage = window.CC.Storage;

  function render(container, state, app) {
    const seasonKey = CFG.getCurrentSeason();
    const seasonProp = CFG.ASSETS.seasonProps[seasonKey];

    const wallMemos = [...state.memos]
      .filter((m) => Storage.getMemoPhotoIds(m).length > 0 && m.isWallPhoto)
      .reverse();

    const unbound = state.memos.filter((m) => !m.bookId);
    const unboundBody = unbound.filter((m) => m.inBook);
    const req = Storage.getNextBookRequirement(state);
    const nextBookNum = state.books.length + 1;
    const pct = Math.min(100, Math.round((unbound.length / Math.max(1, req.pieces)) * 100));

    // 현재 엮이는 책 표지 이미지 (최신 벽 사진 or 계절 수채화 소품)
    const coverMemo = wallMemos[0] || [...unbound].reverse().find((m) => Storage.getMemoPhotoIds(m).length > 0);
    const coverPid = coverMemo ? Storage.getMemoPhotoIds(coverMemo)[0] : null;
    const coverImgHtml = coverPid
      ? `<img class="linen-cover-img" data-photo-id="${coverPid}" data-photo-kind="thumb" src="${app.getCachedPhoto(coverPid, "thumb") || ""}" alt="표지 사진" />`
      : `<img class="linen-cover-img prop-mode" src="${seasonProp.src}" alt="${seasonProp.label}" />`;

    const remainPieces = Math.max(0, req.pieces - unbound.length);
    const remainBody = Math.max(0, req.minBody - unboundBody.length);
    const statusLine = remainPieces > 0
      ? `기록 ${unbound.length}/${req.pieces} · 본문 ${unboundBody.length}편 (앞으로 ${remainPieces}개)`
      : `본문(🔖) ${remainBody}편만 더 모이면 책이 완성돼요`;

    // 엽서 사진 걸이 3칸 (빈 칸은 즉시 사진 선별 CTA)
    const top3 = wallMemos.slice(0, 3);
    let wallHtml = "";
    for (let i = 0; i < 3; i++) {
      const m = top3[i];
      if (m) {
        const pid = Storage.getMemoPhotoIds(m)[0];
        wallHtml += `
          <div class="postcard-frame" data-wall-memo="${m.id}" data-wall-pid="${pid}">
            <img data-photo-id="${pid}" data-photo-kind="thumb" src="${app.getCachedPhoto(pid, "thumb") || ""}" alt="엽서 사진" />
            <span class="postcard-date">${app.getDateKey(m.createdAt).slice(5).replace("-", ".")}</span>
          </div>
        `;
      } else if (i === top3.length) {
        wallHtml += `
          <button class="postcard-empty cta" id="btn-wall-pick-photo" type="button">
            <span style="font-size:18px;">+</span>
            <span>오늘의 한 컷<br/>고르기</span>
          </button>
        `;
      } else {
        wallHtml += `
          <button class="postcard-empty" data-wall-add-any type="button">
            <span style="opacity:0.5;">🖼️</span>
            <span>여백</span>
          </button>
        `;
      }
    }

    const booksHtml = state.books.map((b) => {
      const topicInfo = CFG.TOPICS[b.dominantTopic] || CFG.TOPICS.life;
      return `
        <button class="book-spine" data-book-id="${b.id}" type="button" style="background:${topicInfo.color};">
          <span class="spine-num">${b.number}</span>
          <span class="spine-title">${app.escapeHtml(b.title)}</span>
        </button>
      `;
    }).join("");

    const draftSpineHtml = `
      <button class="book-spine draft" id="btn-open-draft-spine" type="button">
        <span class="spine-num">${unbound.length}/${req.pieces}</span>
        <span class="spine-title">엮이는 중</span>
      </button>
    `;

    container.innerHTML = `
      <div class="shelf-wrap">
        <div class="shelf-stage">
          <div class="scene-caption">
            <strong>나의 책장 · ${seasonProp.label}</strong>
            <span>엽서 ${wallMemos.length} · 완성 ${state.books.length}권</span>
          </div>

          <button id="btn-open-draft-cover" class="current-book-card" type="button">
            <div class="linen-cover">
              <div>
                <div class="linen-cover-sub">Vol. ${nextBookNum}</div>
                <div class="linen-cover-title">${nextBookNum}번째<br/>기록집</div>
              </div>
              ${coverImgHtml}
              <div class="linen-cover-sub">${app.getTodayKey().slice(0, 7).replace("-", ".")}</div>
            </div>
            <div class="book-meta-col">
              <span class="book-meta-kicker">지금 엮이는 책 · 눌러서 미리보기</span>
              <div class="book-meta-title">${nextBookNum}번째 기록집</div>
              <div class="book-meta-desc">${statusLine}</div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
            </div>
          </button>

          <div class="postcard-wall">${wallHtml}</div>

          <div class="bookshelf-unit">
            <div class="shelf-row-books">
              ${booksHtml}
              ${draftSpineHtml}
              <img class="shelf-prop" src="${seasonProp.src}" alt="${seasonProp.label} 소품" />
            </div>
            <div class="wood-plank"></div>
          </div>
        </div>

        <div class="shelf-actions">
          <button id="btn-save-scene" class="btn-primary" type="button">🖼️ 책장 카드 저장</button>
          <button id="btn-all-photos" class="btn-secondary" type="button">📷 사진첩 전체</button>
        </div>
      </div>
    `;

    bindEvents(container, state, app, wallMemos);
    app.hydratePhotoElements(container);
  }

  function bindEvents(container, state, app, wallMemos) {
    const openDraft = () => {
      const unbound = state.memos.filter((m) => !m.bookId);
      openBookModal(buildDraftBook(unbound, state.books.length + 1, app), true, state, app);
    };

    container.querySelector("#btn-open-draft-cover")?.addEventListener("click", openDraft);
    container.querySelector("#btn-open-draft-spine")?.addEventListener("click", openDraft);

    const openPicker = () => window.CC.TabMemo.openShelfPhotoPicker(state, app);
    container.querySelector("#btn-wall-pick-photo")?.addEventListener("click", openPicker);
    container.querySelectorAll("[data-wall-add-any]").forEach((el) => el.addEventListener("click", openPicker));

    container.querySelectorAll("[data-wall-memo]").forEach((el) => {
      el.addEventListener("click", () => {
        const memo = state.memos.find((m) => m.id === el.dataset.wallMemo);
        if (memo) app.openPhotoViewerModal(memo, el.dataset.wallPid);
      });
    });

    container.querySelectorAll("[data-book-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const book = state.books.find((b) => b.id === btn.dataset.bookId);
        if (book) openBookModal(book, false, state, app);
      });
    });

    container.querySelector("#btn-all-photos")?.addEventListener("click", () => openPhotoAlbumModal(state, app));

    container.querySelector("#btn-save-scene")?.addEventListener("click", () => {
      app.openModal(`
        <div class="modal-header">
          <h2 class="modal-title">책장 카드 저장</h2>
          <button class="close-btn" data-close type="button">×</button>
        </div>
        <p style="font-size:var(--fs-sub);color:var(--ink-sub);margin:0 0 13px;">
          기록 본문 없이 책장과 사진 엽서만 한 장의 이미지로 저장합니다.
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button id="exp-with-photos" class="btn-primary" type="button">사진 엽서 + 책장 함께 저장</button>
          <button id="exp-books-only" class="btn-secondary" type="button">책장만 저장 (사진 가리기)</button>
        </div>
      `, (modalEl) => {
        modalEl.querySelector("#exp-with-photos")?.addEventListener("click", async () => {
          app.closeModal();
          await exportShelfImage(state, app, wallMemos, true);
        });
        modalEl.querySelector("#exp-books-only")?.addEventListener("click", async () => {
          app.closeModal();
          await exportShelfImage(state, app, [], false);
        });
      });
    });
  }

  function buildDraftBook(unbound, nextNum, app) {
    return {
      id: "draft",
      number: nextNum,
      title: `${nextNum}번째 기록집 (엮이는 중)`,
      startDate: unbound[0] ? app.getDateKey(unbound[0].createdAt) : "-",
      endDate: unbound[unbound.length - 1] ? app.getDateKey(unbound[unbound.length - 1].createdAt) : "-",
      memoIds: unbound.map((m) => m.id)
    };
  }

  function openBookModal(book, isDraft, state, app) {
    const memos = state.memos.filter((m) => book.memoIds.includes(m.id));
    const bodyMemos = memos.filter((m) => m.inBook);
    const hiddenMemos = memos.filter((m) => !m.inBook);

    const rhythmMap = {};
    memos.forEach((m) => (m.rhythmTags || []).forEach((t) => { rhythmMap[t] = (rhythmMap[t] || 0) + 1; }));
    const rhythmEntries = Object.entries(rhythmMap).sort((a, b) => b[1] - a[1]);

    const rhythmHtml = rhythmEntries.length > 0
      ? rhythmEntries.map(([k, v]) => `
          <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:var(--fs-sub);border-bottom:1px solid var(--surface-soft);">
            <span>${app.escapeHtml(k)}</span><strong>${v}회</strong>
          </div>
        `).join("")
      : `<div style="font-size:13px;color:var(--ink-muted);">아직 집계된 반복 리듬이 없어요.</div>`;

    const bodyHtml = bodyMemos.length > 0
      ? bodyMemos.map((m) => {
          const pids = Storage.getMemoPhotoIds(m);
          return `
            <div style="padding:11px 0;border-bottom:1px solid var(--border);display:flex;flex-direction:column;gap:7px;">
              <div style="font-size:11.5px;color:var(--ink-muted);">${app.getDateKey(m.createdAt)} · ${app.formatTime(m.createdAt)}</div>
              ${m.question ? `<div class="memo-question-tag">Q. ${app.escapeHtml(m.question)}</div>` : ""}
              ${pids.length > 0 ? `<div class="memo-photo-grid cnt-${Math.min(4, pids.length)}">${pids.map((pid) => `<img class="memo-photo" data-photo-id="${pid}" data-photo-kind="full" src="${app.getCachedPhoto(pid, "full") || ""}" alt="사진" />`).join("")}</div>` : ""}
              ${m.rawText ? `<div class="memo-text">${app.escapeHtml(m.rawText)}</div>` : ""}
              ${m.reflection ? `<div class="reflection-box"><span class="reflection-prefix">↳ 내 생각</span>${app.escapeHtml(m.reflection)}</div>` : ""}
            </div>
          `;
        }).join("")
      : `<div style="font-size:13px;color:var(--ink-muted);">책 본문에 담긴 기록이 아직 없어요.</div>`;

    const hiddenHtml = hiddenMemos.length > 0
      ? `
        <details class="book-page-box" style="margin-bottom:0;">
          <summary style="font-size:12.5px;color:var(--ink-sub);cursor:pointer;font-weight:600;">
            메모·횟수로만 남긴 기록 (${hiddenMemos.length}건)
          </summary>
          <div style="margin-top:9px;display:flex;flex-direction:column;gap:6px;">
            ${hiddenMemos.map((m) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;">
                <span style="color:var(--ink-sub);">${app.escapeHtml(m.rawText || "사진")}</span>
                <button class="badge-pill" data-promote-id="${m.id}" type="button">🔖 본문 담기</button>
              </div>
            `).join("")}
          </div>
        </details>
      `
      : "";

    app.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">${app.escapeHtml(book.title)}</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <div style="font-size:12px;color:var(--ink-muted);margin-bottom:11px;display:flex;justify-content:space-between;align-items:center;">
        <span>${book.startDate} ~ ${book.endDate} · 총 ${memos.length}건</span>
        ${!isDraft ? `<button id="btn-rename-book" class="badge-pill" type="button">제목 수정</button>` : ""}
      </div>
      <div class="book-page-box">
        <div class="book-page-label">1쪽 · 생활의 리듬</div>
        ${rhythmHtml}
      </div>
      <div class="book-page-box">
        <div class="book-page-label">본문 · 기억할 이야기 (${bodyMemos.length}편)</div>
        ${bodyHtml}
      </div>
      ${hiddenHtml}
    `, (modalEl) => {
      app.hydratePhotoElements(modalEl);

      modalEl.querySelector("#btn-rename-book")?.addEventListener("click", () => {
        app.openPromptModal({
          title: "기록집 제목 수정",
          value: book.title,
          placeholder: "새 제목을 입력하세요",
          onConfirm: (nextTitle) => {
            book.title = nextTitle;
            Storage.saveState(state);
            app.refreshAll();
            openBookModal(book, false, state, app);
          }
        });
      });

      modalEl.querySelectorAll("[data-promote-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = state.memos.find((m) => m.id === btn.dataset.promoteId);
          if (!target) return;
          target.inBook = true;
          const events = Storage.checkMilestones(state);
          Storage.saveState(state);
          app.refreshAll();

          if (isDraft && events.newBook) {
            app.showToast(`${events.newBook.title}이 완성됐어요.`);
            openBookModal(events.newBook, false, state, app);
            return;
          }
          const refreshed = isDraft
            ? buildDraftBook(state.memos.filter((m) => !m.bookId), book.number, app)
            : book;
          openBookModal(refreshed, isDraft, state, app);
        });
      });
    });
  }

  function openPhotoAlbumModal(state, app) {
    const items = [];
    [...state.memos].reverse().forEach((m) => {
      Storage.getMemoPhotoIds(m).forEach((pid) => items.push({ memo: m, pid }));
    });

    const gridHtml = items.length > 0
      ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;">
          ${items.map(({ memo, pid }) => `
            <div style="cursor:pointer;position:relative;" data-album-memo="${memo.id}" data-album-pid="${pid}">
              <img data-photo-id="${pid}" data-photo-kind="thumb" src="${app.getCachedPhoto(pid, "thumb") || ""}" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:8px;border:1px solid var(--border);" alt="앨범" />
              ${memo.isWallPhoto ? `<span style="position:absolute;top:4px;right:4px;background:#3F634C;color:#fff;font-size:10px;padding:1px 5px;border-radius:999px;">엽서</span>` : ""}
            </div>
          `).join("")}
        </div>`
      : `<div style="text-align:center;color:var(--ink-muted);padding:22px 0;font-size:13px;">남긴 사진이 아직 없어요.</div>`;

    app.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">사진첩 전체 (${items.length})</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      ${gridHtml}
    `, (modalEl) => {
      app.hydratePhotoElements(modalEl);
      modalEl.querySelectorAll("[data-album-memo]").forEach((el) => {
        el.addEventListener("click", () => {
          const memo = state.memos.find((m) => m.id === el.dataset.albumMemo);
          if (memo) app.openPhotoViewerModal(memo, el.dataset.albumPid);
        });
      });
    });
  }

  function loadImg(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawVerticalText(ctx, text, cx, startY, lineH, maxChars) {
    const chars = Array.from(String(text || "")).slice(0, maxChars);
    ctx.textAlign = "center";
    chars.forEach((ch, idx) => ctx.fillText(ch, cx, startY + idx * lineH));
    ctx.textAlign = "left";
  }

  async function exportShelfImage(state, app, wallMemos, includePhotos) {
    const list = includePhotos ? wallMemos.slice(0, 3) : [];
    const hasPhotos = list.length > 0;
    const W = 900;
    const H = hasPhotos ? 980 : 600;
    const seasonProp = CFG.ASSETS.seasonProps[CFG.getCurrentSeason()];
    const todayKey = app.getTodayKey();
    const themeObj = CFG.THEMES.find((t) => t.id === (state.prefs && state.prefs.theme)) || CFG.THEMES[0];
    const fontObj = CFG.FONTS.find((f) => f.id === (state.prefs && state.prefs.font)) || CFG.FONTS[0];

    async function drawScene(withSeasonPng) {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, themeObj.canvasTop);
      grad.addColorStop(1, themeObj.canvasBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = themeObj.ink;
      ctx.font = `bold 32px ${fontObj.family}`;
      ctx.fillText("층층노트 · 나의 책장", 54, 80);
      ctx.fillStyle = themeObj.sub;
      ctx.font = "20px sans-serif";
      ctx.fillText(`${todayKey} · 기록 ${state.memos.length} · 완성 ${state.books.length}권`, 54, 114);

      if (hasPhotos) {
        const startY = 165, cardW = 240, cardH = 284, gap = 36;
        const startX = (W - (cardW * list.length + gap * (list.length - 1))) / 2;

        for (let i = 0; i < list.length; i++) {
          const x = startX + i * (cardW + gap);
          ctx.fillStyle = "#FFFFFF";
          ctx.shadowColor = "rgba(0,0,0,0.14)";
          ctx.shadowBlur = 16;
          ctx.fillRect(x, startY, cardW, cardH);
          ctx.shadowBlur = 0;

          const pid = Storage.getMemoPhotoIds(list[i])[0];
          const dataUrl = app.getCachedPhoto(pid, "full") || await Storage.getPhotoDataUrl(pid);
          const img = await loadImg(dataUrl);
          if (img) {
            const pad = 14, box = cardW - pad * 2;
            const scale = Math.max(box / img.width, box / img.height);
            const sw = box / scale, sh = box / scale;
            ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x + pad, startY + pad, box, box);
          }
          ctx.fillStyle = "#8C8277";
          ctx.font = "16px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(app.getDateKey(list[i].createdAt), x + cardW / 2, startY + cardH - 18);
          ctx.textAlign = "left";
        }
      }

      const plankY = H - 110;
      let bx = 64;
      const bookH = 230, bookW = 66, bookGap = 12;

      state.books.slice(-7).forEach((b) => {
        const tp = CFG.TOPICS[b.dominantTopic] || CFG.TOPICS.life;
        ctx.fillStyle = tp.color;
        ctx.fillRect(bx, plankY - bookH, bookW, bookH);
        ctx.fillStyle = "rgba(0,0,0,0.14)";
        ctx.fillRect(bx + bookW - 6, plankY - bookH, 6, bookH);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 17px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(b.number), bx + bookW / 2, plankY - bookH + 30);
        ctx.font = `600 16px ${fontObj.family}`;
        drawVerticalText(ctx, b.title.replace(/\s+/g, ""), bx + bookW / 2, plankY - bookH + 62, 22, 7);
        bx += bookW + bookGap;
      });

      const unbound = state.memos.filter((m) => !m.bookId).length;
      const req = Storage.getNextBookRequirement(state);
      ctx.strokeStyle = themeObj.accent;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(bx, plankY - bookH, bookW, bookH);
      ctx.setLineDash([]);
      ctx.fillStyle = themeObj.sub;
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${unbound}/${req.pieces}`, bx + bookW / 2, plankY - bookH + 30);
      ctx.font = `600 16px ${fontObj.family}`;
      drawVerticalText(ctx, "엮이는중", bx + bookW / 2, plankY - bookH + 74, 24, 4);

      if (withSeasonPng) {
        const propImg = await loadImg(seasonProp.src);
        if (propImg) ctx.drawImage(propImg, W - 175, plankY - 112, 115, 115);
      }

      const woodGrad = ctx.createLinearGradient(0, plankY, 0, plankY + 28);
      woodGrad.addColorStop(0, "#B68F68");
      woodGrad.addColorStop(0.6, "#8E6A47");
      woodGrad.addColorStop(1, "#5C432B");
      ctx.fillStyle = woodGrad;
      ctx.fillRect(46, plankY, W - 92, 28);

      return canvas;
    }

    try {
      let canvas = await drawScene(true);
      let url;
      try { url = canvas.toDataURL("image/png"); }
      catch (e) { canvas = await drawScene(false); url = canvas.toDataURL("image/png"); }
      const a = document.createElement("a");
      a.href = url;
      a.download = `층층노트_책장_${todayKey}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      app.showToast("책장 이미지를 저장했어요.");
    } catch (e) {
      app.showToast("이미지 저장에 실패했어요.");
    }
  }

  return { render };
})();
