window.CC = window.CC || {};

window.CC.TabShelf = (() => {
  const CFG = window.CC.CONFIG;
  const Storage = window.CC.Storage;

  function render(container, state, app) {
    const seasonKey = CFG.getCurrentSeason();
    const seasonProp = CFG.ASSETS.seasonProps[seasonKey];

    const wallMemos = [...state.memos]
      .filter((m) => m.photoId && m.isWallPhoto)
      .reverse()
      .slice(0, 6);

    const unbound = state.memos.filter((m) => !m.bookId);
    const unboundBody = unbound.filter((m) => m.inBook);
    const req = Storage.getNextBookRequirement(state);

    const wallHtml = wallMemos.length > 0
      ? wallMemos.map((m) => `
          <div class="wall-frame" data-wall-memo="${m.id}">
            <img data-photo-id="${m.photoId}" src="${app.getCachedPhoto(m.photoId) || ""}" alt="벽 액자 사진" />
            <span class="wall-frame-date">${app.getDateKey(m.createdAt).slice(5).replace("-", ".")}</span>
          </div>
        `).join("")
      : `<div class="wall-empty">사진 메모에서 '벽에 걸기'를 누르면 이곳에 걸려요.</div>`;

    const booksHtml = state.books.map((b) => {
      const topicInfo = CFG.TOPICS[b.dominantTopic] || CFG.TOPICS.life;
      return `
        <button class="book-spine" data-book-id="${b.id}" type="button" style="background:${topicInfo.color};">
          <span class="spine-num">${b.number}</span>
          <span class="spine-title">${app.escapeHtml(b.title)}</span>
        </button>
      `;
    }).join("");

    const draftHtml = `
      <button class="book-spine draft" id="btn-open-draft" type="button">
        <span class="spine-num">${unbound.length}/${req.pieces}</span>
        <span class="spine-title">엮이는 중</span>
      </button>
    `;

    const remainPieces = Math.max(0, req.pieces - unbound.length);
    const remainBody = Math.max(0, req.minBody - unboundBody.length);
    const progressText = remainPieces > 0
      ? `현재 <strong>${unbound.length}조각</strong> (책 본문 ${unboundBody.length}편)이 모였어요. <strong>${remainPieces}조각</strong>이 더 쌓이면 ${state.books.length + 1}번째 기록집으로 묶여요.`
      : `조각 수는 다 채워졌어요! 책 본문(🔖) 기록이 <strong>${remainBody}편</strong> 더 쌓이면 ${state.books.length + 1}번째 기록집으로 묶여요.`;

    container.innerHTML = `
      <div class="shelf-wrap">
        <div class="shelf-scene">
          <div class="scene-caption">
            <strong>나의 서재 · ${seasonProp.label}</strong>
            <span>사진 ${wallMemos.length} · 기록집 ${state.books.length}권</span>
          </div>

          <div class="photo-wall">${wallHtml}</div>

          <div class="bookshelf-unit">
            <div class="shelf-row-books">
              ${booksHtml}
              ${draftHtml}
              <img class="shelf-prop" src="${seasonProp.src}" alt="${seasonProp.label} 소품" />
            </div>
            <div class="wood-plank"></div>
          </div>
        </div>

        <div class="shelf-actions">
          <button id="btn-save-scene" class="btn-primary" type="button">🖼️ 이 장면 저장하기</button>
          <button id="btn-all-photos" class="btn-secondary" type="button">📷 사진첩 전체</button>
        </div>

        <div class="book-page-box" style="margin-bottom:0;">
          <div class="book-page-label">다음 기록집까지</div>
          <div style="font-size:13.5px;color:var(--ink-sub);">${progressText}</div>
        </div>
      </div>
    `;

    bindEvents(container, state, app, wallMemos);
    app.hydratePhotoElements(container);
  }

  function bindEvents(container, state, app, wallMemos) {
    container.querySelectorAll("[data-wall-memo]").forEach((el) => {
      el.addEventListener("click", () => {
        const memo = state.memos.find((m) => m.id === el.dataset.wallMemo);
        if (memo) openPhotoDetailModal(memo, state, app);
      });
    });

    container.querySelectorAll("[data-book-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const book = state.books.find((b) => b.id === btn.dataset.bookId);
        if (book) openBookModal(book, false, state, app);
      });
    });

    container.querySelector("#btn-open-draft")?.addEventListener("click", () => {
      const unbound = state.memos.filter((m) => !m.bookId);
      const draftBook = buildDraftBook(unbound, state.books.length + 1, app);
      openBookModal(draftBook, true, state, app);
    });

    container.querySelector("#btn-all-photos")?.addEventListener("click", () => {
      openPhotoAlbumModal(state, app);
    });

    container.querySelector("#btn-save-scene")?.addEventListener("click", () => {
      app.openModal(`
        <div class="modal-header">
          <h2 class="modal-title">서재 장면 저장</h2>
          <button class="close-btn" data-close type="button">×</button>
        </div>
        <p style="font-size:13.5px;color:var(--ink-sub);margin:0 0 14px;">
          사생활이 드러나는 본문 없이, 내 책장과 사진 벽만 깔끔한 이미지로 저장합니다.
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button id="exp-with-photos" class="btn-primary" type="button">사진 벽 + 책장 함께 저장</button>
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
    memos.forEach((m) => {
      (m.rhythmTags || []).forEach((t) => { rhythmMap[t] = (rhythmMap[t] || 0) + 1; });
    });
    const rhythmEntries = Object.entries(rhythmMap).sort((a, b) => b[1] - a[1]);

    const rhythmHtml = rhythmEntries.length > 0
      ? rhythmEntries.map(([k, v]) => `
          <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13.5px;border-bottom:1px solid var(--surface-soft);">
            <span>${app.escapeHtml(k)}</span>
            <strong>${v}회</strong>
          </div>
        `).join("")
      : `<div style="font-size:13px;color:var(--ink-muted);">아직 집계된 반복 리듬이 없어요.</div>`;

    const bodyHtml = bodyMemos.length > 0
      ? bodyMemos.map((m) => `
          <div style="padding:10px 0;border-bottom:1px solid var(--border);">
            <div style="font-size:11px;color:var(--ink-muted);margin-bottom:4px;">
              ${app.getDateKey(m.createdAt)} · ${app.formatTime(m.createdAt)}
            </div>
            ${m.question ? `<div class="memo-question-tag" style="margin-bottom:6px;">Q. ${app.escapeHtml(m.question)}</div>` : ""}
            ${m.photoId ? `<img class="memo-photo" data-photo-id="${m.photoId}" src="${app.getCachedPhoto(m.photoId) || ""}" style="margin-bottom:6px;" alt="기록 사진" />` : ""}
            ${m.rawText ? `<div class="memo-text">${app.escapeHtml(m.rawText)}</div>` : ""}
          </div>
        `).join("")
      : `<div style="font-size:13px;color:var(--ink-muted);">책 본문에 담긴 기록이 아직 없어요.</div>`;

    const hiddenHtml = hiddenMemos.length > 0
      ? `
        <details class="book-page-box" style="margin-bottom:0;">
          <summary style="font-size:12.5px;color:var(--ink-sub);cursor:pointer;font-weight:600;">
            횟수·메모로만 남긴 기록 (${hiddenMemos.length}건)
          </summary>
          <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px;">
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
      <div style="font-size:12px;color:var(--ink-muted);margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;">
        <span>${book.startDate} ~ ${book.endDate} · 총 ${memos.length}조각</span>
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
        const nextTitle = prompt("기록집 제목을 입력하세요.", book.title);
        if (nextTitle && nextTitle.trim()) {
          book.title = nextTitle.trim();
          Storage.saveState(state);
          app.refreshAll();
          openBookModal(book, false, state, app);
        }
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

          const refreshedBook = isDraft
            ? buildDraftBook(state.memos.filter((m) => !m.bookId), book.number, app)
            : book;
          openBookModal(refreshedBook, isDraft, state, app);
        });
      });
    });
  }

  function openPhotoDetailModal(memo, state, app) {
    app.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">${app.getDateKey(memo.createdAt)}</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      <img class="memo-photo" data-photo-id="${memo.photoId}" src="${app.getCachedPhoto(memo.photoId) || ""}" style="max-height:360px;margin-bottom:10px;" alt="사진 크게 보기" />
      ${memo.rawText ? `<p class="memo-text" style="margin:0 0 12px;">${app.escapeHtml(memo.rawText)}</p>` : ""}
      <button id="btn-toggle-detail-wall" class="btn-secondary" style="width:100%;" type="button">
        ${memo.isWallPhoto ? "벽 액자에서 내리기" : "서재 벽 액자에 걸기"}
      </button>
    `, (modalEl) => {
      app.hydratePhotoElements(modalEl);
      modalEl.querySelector("#btn-toggle-detail-wall")?.addEventListener("click", () => {
        memo.isWallPhoto = !memo.isWallPhoto;
        Storage.saveState(state);
        app.closeModal();
        app.refreshAll();
      });
    });
  }

  function openPhotoAlbumModal(state, app) {
    const photos = [...state.memos].filter((m) => m.photoId).reverse();
    const gridHtml = photos.length > 0
      ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          ${photos.map((m) => `
            <div style="cursor:pointer;position:relative;" data-album-memo="${m.id}">
              <img data-photo-id="${m.photoId}" src="${app.getCachedPhoto(m.photoId) || ""}" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:8px;border:1px solid var(--border);" alt="앨범 사진" />
              ${m.isWallPhoto ? `<span style="position:absolute;top:4px;right:4px;background:#4A6A52;color:#fff;font-size:10px;padding:1px 5px;border-radius:999px;">벽</span>` : ""}
            </div>
          `).join("")}
        </div>`
      : `<div style="text-align:center;color:var(--ink-muted);padding:24px 0;font-size:13px;">올린 사진이 아직 없어요.</div>`;

    app.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">사진첩 전체 (${photos.length})</h2>
        <button class="close-btn" data-close type="button">×</button>
      </div>
      ${gridHtml}
    `, (modalEl) => {
      app.hydratePhotoElements(modalEl);
      modalEl.querySelectorAll("[data-album-memo]").forEach((el) => {
        el.addEventListener("click", () => {
          const memo = state.memos.find((m) => m.id === el.dataset.albumMemo);
          if (memo) openPhotoDetailModal(memo, state, app);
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
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, cx, startY + idx * lineH);
    });
    ctx.textAlign = "left";
  }

  async function exportShelfImage(state, app, wallMemos, includePhotos) {
    const list = includePhotos ? wallMemos.slice(0, 3) : [];
    const hasPhotos = list.length > 0;
    const W = 900;
    const H = hasPhotos ? 980 : 600;
    const seasonProp = CFG.ASSETS.seasonProps[CFG.getCurrentSeason()];
    const todayKey = app.getTodayKey();

    async function drawScene(withSeasonPng) {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#F7F1E7");
      grad.addColorStop(1, "#EFE6D8");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "#2C2722";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText("층층노트 · 나의 서재", 54, 78);
      ctx.fillStyle = "#6F665D";
      ctx.font = "20px sans-serif";
      ctx.fillText(
        `${todayKey} · ${state.memos.length}조각 · 기록집 ${state.books.length}권`,
        54,
        114
      );

      // 올린 사진 수(1~3장)만큼 중앙 정렬 배치
      if (hasPhotos) {
        const startY = 165;
        const cardW = 240;
        const cardH = 284;
        const gap = 36;
        const totalW = cardW * list.length + gap * (list.length - 1);
        const startX = (W - totalW) / 2;

        for (let i = 0; i < list.length; i++) {
          const x = startX + i * (cardW + gap);
          ctx.fillStyle = "#FFFFFF";
          ctx.shadowColor = "rgba(44,39,34,0.12)";
          ctx.shadowBlur = 16;
          ctx.fillRect(x, startY, cardW, cardH);
          ctx.shadowBlur = 0;

          const memo = list[i];
          const dataUrl = app.getCachedPhoto(memo.photoId) || await Storage.getPhotoDataUrl(memo.photoId);
          const img = await loadImg(dataUrl);
          if (img) {
            const pad = 14;
            const box = cardW - pad * 2;
            const scale = Math.max(box / img.width, box / img.height);
            const sw = box / scale;
            const sh = box / scale;
            const sx = (img.width - sw) / 2;
            const sy = (img.height - sh) / 2;
            ctx.drawImage(img, sx, sy, sw, sh, x + pad, startY + pad, box, box);
          }
          ctx.fillStyle = "#9B9186";
          ctx.font = "16px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(app.getDateKey(memo.createdAt), x + cardW / 2, startY + cardH - 18);
          ctx.textAlign = "left";
        }
      }

      // 원목 선반 & 책등 세로 제목 (최대 7권 + 가제본: 우측 소품과 비겹침 보장)
      const plankY = H - 110;
      let bx = 64;
      const bookH = 230;
      const bookW = 66;
      const bookGap = 12;

      state.books.slice(-7).forEach((b) => {
        const tp = CFG.TOPICS[b.dominantTopic] || CFG.TOPICS.life;
        ctx.fillStyle = tp.color;
        ctx.fillRect(bx, plankY - bookH, bookW, bookH);
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        ctx.fillRect(bx + bookW - 6, plankY - bookH, 6, bookH);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 17px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(b.number), bx + bookW / 2, plankY - bookH + 30);
        ctx.font = "600 16px sans-serif";
        drawVerticalText(ctx, b.title.replace(/\s+/g, ""), bx + bookW / 2, plankY - bookH + 62, 22, 7);
        bx += bookW + bookGap;
      });

      const unbound = state.memos.filter((m) => !m.bookId).length;
      const req = Storage.getNextBookRequirement(state);
      ctx.strokeStyle = "#7A624B";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(bx, plankY - bookH, bookW, bookH);
      ctx.setLineDash([]);
      ctx.fillStyle = "#6F665D";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${unbound}/${req.pieces}`, bx + bookW / 2, plankY - bookH + 30);
      ctx.font = "600 16px sans-serif";
      drawVerticalText(ctx, "엮이는중", bx + bookW / 2, plankY - bookH + 74, 24, 4);

      if (withSeasonPng) {
        const propImg = await loadImg(seasonProp.src);
        if (propImg) {
          ctx.drawImage(propImg, W - 175, plankY - 118, 115, 115);
        }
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
      try {
        url = canvas.toDataURL("image/png");
      } catch (taintErr) {
        canvas = await drawScene(false);
        url = canvas.toDataURL("image/png");
      }
      const a = document.createElement("a");
      a.href = url;
      a.download = `층층노트_서재_${todayKey}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      app.showToast("서재 이미지를 저장했어요.");
    } catch (e) {
      app.showToast("이미지 저장에 실패했어요.");
    }
  }

  return { render };
})();
