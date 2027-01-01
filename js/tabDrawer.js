window.CC = window.CC || {};

window.CC.TabDrawer = (() => {
  const CFG = window.CC.CONFIG;
  const Storage = window.CC.Storage;

  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth(); // 0~11
  let selectedDate = null;
  let rhythmPeriod = "month";
  let topicFilter = null;
  let pendingFocusId = null;

  function focusSection(sec) {
    if (sec === "todos") pendingFocusId = "drawer-todos";
  }

  function render(container, state, app) {
    const todayKey = app.getTodayKey();
    if (!selectedDate) selectedDate = todayKey;

    // 1. 월간 달력 데이터 집계
    const dayMap = {};
    state.memos.forEach((m) => {
      const k = app.getDateKey(m.createdAt);
      if (!dayMap[k]) dayMap[k] = { total: 0, hasBook: false };
      dayMap[k].total++;
      if (m.inBook) dayMap[k].hasBook = true;
    });

    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
    const monthStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;

    let calCells = ["일","월","화","수","목","금","토"].map((d) => `<div class="cal-dow">${d}</div>`).join("");
    for (let i = 0; i < firstDow; i++) calCells += `<div class="cal-cell empty"></div>`;
    for (let day = 1; day <= lastDay; day++) {
      const key = `${monthStr}-${String(day).padStart(2, "0")}`;
      const info = dayMap[key];
      const cls = [
        "cal-cell",
        key === todayKey ? "today" : "",
        key === selectedDate ? "selected" : ""
      ].filter(Boolean).join(" ");
      const dot = info ? `<span class="cal-dot ${info.hasBook ? "" : "soft"}"></span>` : `<span style="height:5px;"></span>`;
      calCells += `<button class="${cls}" data-cal-day="${key}" type="button"><span>${day}</span>${dot}</button>`;
    }

    const dayMemos = state.memos.filter((m) => app.getDateKey(m.createdAt) === selectedDate);
    const dayPreviewHtml = dayMemos.length > 0
      ? `<div class="drawer-list" style="margin-top:4px;border-top:1px solid var(--border);padding-top:10px;">
          <div style="font-size:12px;font-weight:700;color:var(--accent);">${selectedDate} 기록 (${dayMemos.length}건)</div>
          ${dayMemos.map((m) => {
            const tp = CFG.TOPICS[m.topic] || CFG.TOPICS.life;
            return `
              <div class="memo-card" style="padding:10px 12px;">
                <div class="memo-top-row">
                  <span>${app.formatTime(m.createdAt)}</span>
                  <span style="color:${tp.color};font-weight:700;">${tp.label}${m.inBook ? " · 🔖" : ""}</span>
                </div>
                ${m.rawText ? `<div class="memo-text" style="font-size:var(--fs-sub);">${app.escapeHtml(m.rawText)}</div>` : `<div style="font-size:12.5px;color:var(--ink-muted);">(사진 기록)</div>`}
                ${m.reflection ? `<div class="reflection-box"><span class="reflection-prefix">↳ 내 생각</span>${app.escapeHtml(m.reflection)}</div>` : ""}
              </div>
            `;
          }).join("")}
        </div>`
      : `<div style="font-size:12.5px;color:var(--ink-muted);text-align:center;padding-top:4px;">${selectedDate}에는 아직 기록이 없어요.</div>`;

    // 2. 자동 수집 할 일 (0건일 땐 슬림하게 압축)
    const activeTodoCnt = state.todos.filter((t) => !t.done).length;
    const sortedTodos = [...state.todos].sort((a, b) => Number(a.done) - Number(b.done));
    const todoListHtml = sortedTodos.length > 0
      ? `<div class="drawer-list">
          ${sortedTodos.map((t) => `
            <div class="todo-item ${t.done ? "done" : ""}">
              <input type="checkbox" data-toggle-todo="${t.id}" ${t.done ? "checked" : ""} />
              <span class="todo-text" style="flex:1;font-size:var(--fs-sub);">${app.escapeHtml(t.text)}</span>
              <button class="text-link-btn" data-del-todo="${t.id}" type="button">×</button>
            </div>
          `).join("")}
        </div>`
      : `<div style="font-size:12.5px;color:var(--ink-muted);">메모에 ‘우유 사기’, ‘치과 예약’처럼 남기면 이곳에 자동으로 모여요.</div>`;

    // 3. 생활 리듬 막대
    const thisMonth = todayKey.slice(0, 7);
    const counts = {};
    state.memos.forEach((m) => {
      if (rhythmPeriod === "month" && !app.getDateKey(m.createdAt).startsWith(thisMonth)) return;
      (m.rhythmTags || []).forEach((tag) => { counts[tag] = (counts[tag] || 0) + 1; });
    });
    const rEntries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const maxCnt = rEntries[0] ? rEntries[0][1] : 1;
    const rhythmHtml = rEntries.length > 0
      ? rEntries.slice(0, 8).map(([tag, cnt]) => `
          <div class="rhythm-bar-row">
            <div class="rhythm-bar-top">
              <span>${app.escapeHtml(tag)}</span>
              <span class="rhythm-count">${cnt}회</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${Math.max(12, Math.round((cnt / maxCnt) * 100))}%;"></div></div>
          </div>
        `).join("")
      : `<div style="font-size:12.5px;color:var(--ink-muted);">단어 칩을 누르거나 반복 행동을 남기면 횟수가 쌓여요.</div>`;

    // 4. 주제별 한눈에 보기
    const topicCounts = {};
    state.memos.forEach((m) => { topicCounts[m.topic] = (topicCounts[m.topic] || 0) + 1; });
    const topicPills = Object.values(CFG.TOPICS).map((tp) => `
      <button class="badge-pill ${topicFilter === tp.id ? "active-book" : ""}" data-tfilter="${tp.id}" type="button">
        ${tp.label} ${topicCounts[tp.id] || 0}
      </button>
    `).join("");

    let topicListHtml = "";
    if (topicFilter) {
      const filtered = [...state.memos].filter((m) => m.topic === topicFilter).reverse().slice(0, 30);
      topicListHtml = filtered.length > 0
        ? `<div class="drawer-list" style="margin-top:4px;">
            ${filtered.map((m) => `
              <div class="memo-card" style="padding:10px 12px;">
                <div class="memo-top-row">
                  <span>${app.getDateKey(m.createdAt)} · ${app.formatTime(m.createdAt)}</span>
                  <span>${m.inBook ? "🔖" : ""}</span>
                </div>
                ${m.question ? `<div class="memo-question-tag">Q. ${app.escapeHtml(m.question)}</div>` : ""}
                <div class="memo-text" style="font-size:var(--fs-sub);">${app.escapeHtml(m.rawText || "(사진 기록)")}</div>
                ${m.reflection ? `<div class="reflection-box"><span class="reflection-prefix">↳ 내 생각</span>${app.escapeHtml(m.reflection)}</div>` : ""}
              </div>
            `).join("")}
          </div>`
        : `<div style="font-size:12.5px;color:var(--ink-muted);">이 주제의 기록이 아직 없어요.</div>`;
    }

    container.innerHTML = `
      <div class="drawer-wrap">
        <div class="dash-card">
          <div class="dash-head">
            <h2 class="dash-title">월간 기록 달력</h2>
            <div class="cal-nav">
              <button id="cal-prev" class="cal-arrow" type="button">‹</button>
              <span>${viewYear}. ${String(viewMonth + 1).padStart(2, "0")}</span>
              <button id="cal-next" class="cal-arrow" type="button">›</button>
            </div>
          </div>
          <div class="cal-grid">${calCells}</div>
          ${dayPreviewHtml}
        </div>

        <div id="drawer-todos" class="dash-card">
          <div class="dash-head">
            <h2 class="dash-title">할 일 (${activeTodoCnt})</h2>
          </div>
          <div style="display:flex;gap:6px;">
            <input id="manual-todo-input" class="composer-input" style="min-height:38px;font-size:14px;" placeholder="할 일 직접 추가" />
            <button id="btn-add-todo" class="send-btn" style="height:38px;" type="button">추가</button>
          </div>
          ${todoListHtml}
        </div>

        <div class="dash-card">
          <div class="dash-head">
            <h2 class="dash-title">생활 리듬</h2>
            <div style="display:flex;gap:5px;">
              <button class="badge-pill ${rhythmPeriod === "month" ? "active-book" : ""}" data-period="month" type="button">이번 달</button>
              <button class="badge-pill ${rhythmPeriod === "all" ? "active-book" : ""}" data-period="all" type="button">전체</button>
            </div>
          </div>
          ${rhythmHtml}
        </div>

        <div class="dash-card">
          <div class="dash-head">
            <h2 class="dash-title">주제별 모아보기</h2>
            ${topicFilter ? `<button id="btn-clear-tfilter" class="text-link-btn" type="button">접기</button>` : ""}
          </div>
          <div class="topic-chip-grid">${topicPills}</div>
          ${topicListHtml}
        </div>
      </div>
    `;

    bindEvents(container, state, app);

    if (pendingFocusId) {
      const el = container.querySelector(`#${pendingFocusId}`);
      pendingFocusId = null;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function bindEvents(container, state, app) {
    container.querySelector("#cal-prev")?.addEventListener("click", () => {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      app.refreshTab("drawer");
    });
    container.querySelector("#cal-next")?.addEventListener("click", () => {
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      app.refreshTab("drawer");
    });
    container.querySelectorAll("[data-cal-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedDate = btn.dataset.calDay;
        app.refreshTab("drawer");
      });
    });

    const addTodo = () => {
      const input = container.querySelector("#manual-todo-input");
      const txt = input ? input.value.trim() : "";
      if (!txt) return;
      state.todos.unshift({
        id: "td_" + Date.now(),
        text: txt,
        done: false,
        createdAt: new Date().toISOString(),
        memoId: null
      });
      Storage.saveState(state);
      app.refreshTab("drawer");
    };
    container.querySelector("#btn-add-todo")?.addEventListener("click", addTodo);
    container.querySelector("#manual-todo-input")?.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); addTodo(); }
    });

    container.querySelectorAll("[data-toggle-todo]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const todo = state.todos.find((t) => t.id === chk.dataset.toggleTodo);
        if (!todo) return;
        todo.done = chk.checked;
        Storage.saveState(state);
        app.refreshTab("drawer");
      });
    });

    container.querySelectorAll("[data-del-todo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.todos = state.todos.filter((t) => t.id !== btn.dataset.delTodo);
        Storage.saveState(state);
        app.refreshTab("drawer");
      });
    });

    container.querySelectorAll("[data-period]").forEach((btn) => {
      btn.addEventListener("click", () => {
        rhythmPeriod = btn.dataset.period;
        app.refreshTab("drawer");
      });
    });

    container.querySelectorAll("[data-tfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.tfilter;
        topicFilter = topicFilter === next ? null : next;
        app.refreshTab("drawer");
      });
    });

    container.querySelector("#btn-clear-tfilter")?.addEventListener("click", () => {
      topicFilter = null;
      app.refreshTab("drawer");
    });
  }

  return { render, focusSection };
})();
