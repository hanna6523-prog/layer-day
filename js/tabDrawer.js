window.CC = window.CC || {};

window.CC.TabDrawer = (() => {
  const CFG = window.CC.CONFIG;
  const Storage = window.CC.Storage;

  let activeSegment = "todos"; // todos | rhythm | topics
  let rhythmPeriod = "month";  // month | all
  let topicFilter = "all";

  function setSegment(seg) {
    if (seg) activeSegment = seg;
  }

  function render(container, state, app) {
    let bodyHtml = "";
    if (activeSegment === "todos") {
      bodyHtml = renderTodos(state, app);
    } else if (activeSegment === "rhythm") {
      bodyHtml = renderRhythm(state, app);
    } else {
      bodyHtml = renderTopics(state, app);
    }

    container.innerHTML = `
      <div class="drawer-wrap">
        <div class="segment-bar">
          <button class="segment-btn ${activeSegment === "todos" ? "active" : ""}" data-seg="todos" type="button">
            할 일 (${state.todos.filter((t) => !t.done).length})
          </button>
          <button class="segment-btn ${activeSegment === "rhythm" ? "active" : ""}" data-seg="rhythm" type="button">
            생활 리듬
          </button>
          <button class="segment-btn ${activeSegment === "topics" ? "active" : ""}" data-seg="topics" type="button">
            주제별
          </button>
        </div>
        ${bodyHtml}
      </div>
    `;

    bindEvents(container, state, app);
  }

  function renderTodos(state, app) {
    const sorted = [...state.todos].sort((a, b) => Number(a.done) - Number(b.done));
    const listHtml = sorted.length > 0
      ? sorted.map((t) => `
          <div class="todo-item ${t.done ? "done" : ""}">
            <input type="checkbox" data-toggle-todo="${t.id}" ${t.done ? "checked" : ""} />
            <span class="todo-text" style="flex:1;font-size:13.5px;">${app.escapeHtml(t.text)}</span>
            <button class="text-link-btn" data-del-todo="${t.id}" type="button">×</button>
          </div>
        `).join("")
      : `<div class="book-page-box" style="text-align:center;color:var(--ink-muted);font-size:13px;">
          메모에 '우유 사기', '치과 예약'처럼 적으면<br/>여기에 자동으로 모여요.
        </div>`;

    return `
      <div style="display:flex;gap:6px;">
        <input id="manual-todo-input" class="composer-input" style="min-height:38px;" placeholder="할 일 직접 추가" />
        <button id="btn-add-todo" class="send-btn" style="height:38px;" type="button">추가</button>
      </div>
      <div class="drawer-list">${listHtml}</div>
    `;
  }

  function renderRhythm(state, app) {
    const thisMonth = app.getTodayKey().slice(0, 7);
    const counts = {};

    state.memos.forEach((m) => {
      if (rhythmPeriod === "month" && !app.getDateKey(m.createdAt).startsWith(thisMonth)) return;
      (m.rhythmTags || []).forEach((tag) => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });

    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const listHtml = entries.length > 0
      ? entries.map(([tag, cnt]) => `
          <div class="rhythm-row">
            <span>${app.escapeHtml(tag)}</span>
            <span class="rhythm-count">${cnt}회</span>
          </div>
        `).join("")
      : `<div class="book-page-box" style="text-align:center;color:var(--ink-muted);font-size:13px;">
          상단 단어 칩을 누르거나 반복 행동을 기록하면<br/>횟수가 이곳에 쌓여요.
        </div>`;

    return `
      <div style="display:flex;gap:6px;">
        <button class="badge-pill ${rhythmPeriod === "month" ? "active-book" : ""}" data-period="month" type="button">이번 달</button>
        <button class="badge-pill ${rhythmPeriod === "all" ? "active-book" : ""}" data-period="all" type="button">전체 누적</button>
      </div>
      <div class="drawer-list">${listHtml}</div>
    `;
  }

  function renderTopics(state, app) {
    const pills = [
      `<button class="badge-pill ${topicFilter === "all" ? "active-book" : ""}" data-tfilter="all" type="button">전체</button>`
    ].concat(
      Object.values(CFG.TOPICS).map((tp) => `
        <button class="badge-pill ${topicFilter === tp.id ? "active-book" : ""}" data-tfilter="${tp.id}" type="button">
          ${tp.label}
        </button>
      `)
    ).join("");

    const filtered = [...state.memos]
      .filter((m) => topicFilter === "all" || m.topic === topicFilter)
      .reverse()
      .slice(0, 80);

    const listHtml = filtered.length > 0
      ? filtered.map((m) => {
          const tp = CFG.TOPICS[m.topic] || CFG.TOPICS.life;
          return `
            <article class="memo-card">
              <div class="memo-top-row">
                <span>${app.getDateKey(m.createdAt)} · ${app.formatTime(m.createdAt)}</span>
                <span style="color:${tp.color};font-weight:600;">${tp.label}${m.inBook ? " · 🔖" : ""}</span>
              </div>
              ${m.question ? `<div class="memo-question-tag">Q. ${app.escapeHtml(m.question)}</div>` : ""}
              <div class="memo-text">${app.escapeHtml(m.rawText || "(사진 기록)")}</div>
            </article>
          `;
        }).join("")
      : `<div class="book-page-box" style="text-align:center;color:var(--ink-muted);font-size:13px;">해당 주제의 기록이 아직 없어요.</div>`;

    return `
      <div style="display:flex;flex-wrap:wrap;gap:6px;">${pills}</div>
      <div class="drawer-list">${listHtml}</div>
    `;
  }

  function bindEvents(container, state, app) {
    container.querySelectorAll("[data-seg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSegment = btn.dataset.seg;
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
      if (ev.key === "Enter" && !ev.isComposing) {
        ev.preventDefault();
        addTodo();
      }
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
        topicFilter = btn.dataset.tfilter;
        app.refreshTab("drawer");
      });
    });
  }

  return { render, setSegment };
})();
