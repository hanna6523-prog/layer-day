window.CC = window.CC || {};

window.CC.Storage = (() => {
  const CFG = window.CC.CONFIG;
  let dbPromise = null;

  function getLocalDateKey(iso) {
    const d = iso ? new Date(iso) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function requestPersistence() {
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  }

  function createEmptyState() {
    return {
      version: CFG.VERSION,
      onboarded: false,
      legacyMigrated: false,
      wordChips: [],
      memos: [],
      todos: [],
      books: [],
      letters: [],
      personalDict: {
        keywordToTopic: {},
        correctionCounts: {},
        autoRhythmFreq: {}
      },
      flags: {
        seenTodoNotice: false
      }
    };
  }

  function normalizeState(raw) {
    const base = createEmptyState();
    const state = Object.assign(base, raw || {});
    state.wordChips = Array.isArray(state.wordChips) ? state.wordChips : [];
    state.memos = Array.isArray(state.memos) ? state.memos : [];
    state.todos = Array.isArray(state.todos) ? state.todos : [];
    state.books = Array.isArray(state.books) ? state.books : [];
    state.letters = Array.isArray(state.letters) ? state.letters : [];
    state.personalDict = Object.assign(
      { keywordToTopic: {}, correctionCounts: {}, autoRhythmFreq: {} },
      state.personalDict || {}
    );
    state.flags = Object.assign({ seenTodoNotice: false }, state.flags || {});
    return state;
  }

  function loadState() {
    requestPersistence();
    let parsed = null;
    try {
      const raw = localStorage.getItem(CFG.STORAGE_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch (e) {
      parsed = null;
    }

    const state = normalizeState(parsed);
    if (!state.legacyMigrated) {
      migrateFromLegacyV10(state);
      saveState(state);
    }
    return state;
  }

  function saveState(state) {
    try {
      localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("상태 저장 실패:", e);
    }
  }

  // 기존 layer_day_v10 원본은 건드리지 않고 읽기만 수행
  function migrateFromLegacyV10(state) {
    state.legacyMigrated = true;
    try {
      const raw = localStorage.getItem(CFG.LEGACY_KEY);
      if (!raw) return;
      const legacy = JSON.parse(raw);
      const imported = [];

      if (Array.isArray(legacy.gratitudes)) {
        legacy.gratitudes.forEach((g, idx) => {
          const txt = typeof g === "string" ? g : (g.text || g.content || "");
          if (!txt.trim()) return;
          const d = g && g.date ? new Date(g.date) : new Date();
          const createdAt = Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
          imported.push({
            id: "leg_g_" + idx + "_" + Date.now(),
            createdAt,
            inputType: "text",
            question: null,
            rawText: txt.trim(),
            photoId: null,
            isWallPhoto: false,
            topic: "mind",
            topicSource: "legacy",
            rhythmTags: [],
            extractedTodos: [],
            inBook: true,
            bookId: null
          });
        });
      }

      if (Array.isArray(legacy.todos)) {
        legacy.todos.forEach((t, idx) => {
          const txt = typeof t === "string" ? t : (t.text || t.title || "");
          if (!txt.trim()) return;
          state.todos.push({
            id: "leg_t_" + idx + "_" + Date.now(),
            text: txt.trim(),
            done: Boolean(t && t.done),
            createdAt: new Date().toISOString(),
            memoId: null
          });
        });
      }

      if (imported.length > 0) {
        state.memos = imported.concat(state.memos);
        state.onboarded = true;
      }
    } catch (e) {
      console.warn("기존 v10 데이터 확인 중 예외(원본 유지됨):", e);
    }
  }

  // IndexedDB 사진 저장소
  function openPhotoDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("IndexedDB 미지원"));
      const req = indexedDB.open(CFG.PHOTO_DB_NAME, 1);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(CFG.PHOTO_STORE)) {
          db.createObjectStore(CFG.PHOTO_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function deletePhotoDB() {
    try {
      if (dbPromise) {
        const db = await dbPromise.catch(() => null);
        if (db) db.close();
        dbPromise = null;
      }
      if (!window.indexedDB) return;
      await new Promise((resolve) => {
        const req = indexedDB.deleteDatabase(CFG.PHOTO_DB_NAME);
        req.onsuccess = resolve;
        req.onerror = resolve;
        req.onblocked = resolve;
      });
    } catch (e) {
      // 무시
    }
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const MAX = 1080;
          let { width, height } = img;
          if (width > MAX || height > MAX) {
            if (width >= height) {
              height = Math.round((height * MAX) / width);
              width = MAX;
            } else {
              width = Math.round((width * MAX) / height);
              height = MAX;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function savePhoto(file) {
    const dataUrl = await compressImageFile(file);
    const id = "ph_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    const db = await openPhotoDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(CFG.PHOTO_STORE, "readwrite");
      tx.objectStore(CFG.PHOTO_STORE).put({ id, dataUrl, createdAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    return { id, dataUrl };
  }

  async function deletePhoto(photoId) {
    if (!photoId) return;
    try {
      const db = await openPhotoDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(CFG.PHOTO_STORE, "readwrite");
        tx.objectStore(CFG.PHOTO_STORE).delete(photoId);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {
      // 삭제 실패는 치명적이지 않음
    }
  }

  async function getPhotoDataUrl(photoId) {
    if (!photoId) return null;
    try {
      const db = await openPhotoDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(CFG.PHOTO_STORE, "readonly");
        const req = tx.objectStore(CFG.PHOTO_STORE).get(photoId);
        req.onsuccess = () => resolve(req.result ? req.result.dataUrl : null);
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return null;
    }
  }

  async function getAllPhotosMap() {
    try {
      const db = await openPhotoDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(CFG.PHOTO_STORE, "readonly");
        const req = tx.objectStore(CFG.PHOTO_STORE).getAll();
        req.onsuccess = () => {
          const map = {};
          (req.result || []).forEach((item) => { map[item.id] = item.dataUrl; });
          resolve(map);
        };
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return {};
    }
  }

  async function putRawPhotosMap(photosMap) {
    if (!photosMap || typeof photosMap !== "object") return;
    const db = await openPhotoDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(CFG.PHOTO_STORE, "readwrite");
      const store = tx.objectStore(CFG.PHOTO_STORE);
      Object.keys(photosMap).forEach((id) => {
        store.put({ id, dataUrl: photosMap[id], createdAt: Date.now() });
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  function getNextBookRequirement(state) {
    const isFirst = state.books.length === 0;
    return {
      pieces: isFirst ? CFG.FIRST_BOOK_PIECES : CFG.NEXT_BOOK_PIECES,
      minBody: isFirst ? CFG.FIRST_BOOK_MIN_BODY : CFG.NEXT_BOOK_MIN_BODY
    };
  }

  // 마일스톤 점검: 10조각 편지 / 조각 수 + 본문 최소 편수 충족 시 자동 제본
  function checkMilestones(state) {
    const events = { newLetter: null, newBook: null };
    const total = state.memos.length;

    const expectedLetters = Math.floor(total / CFG.LETTER_INTERVAL);
    if (expectedLetters > state.letters.length) {
      const targetAt = (state.letters.length + 1) * CFG.LETTER_INTERVAL;
      const slice = state.memos.slice(Math.max(0, total - CFG.LETTER_INTERVAL));
      const topicCounts = {};
      slice.forEach((m) => { topicCounts[m.topic] = (topicCounts[m.topic] || 0) + 1; });
      const highlight = [...slice].reverse().find((m) => m.inBook && m.rawText) || slice[slice.length - 1];
      const letter = {
        id: "lt_" + Date.now(),
        atPiece: targetAt,
        createdAt: new Date().toISOString(),
        read: false,
        topicCounts,
        highlightMemoId: highlight ? highlight.id : null
      };
      state.letters.push(letter);
      events.newLetter = letter;
    }

    const unbound = state.memos.filter((m) => !m.bookId);
    const unboundBody = unbound.filter((m) => m.inBook);
    const req = getNextBookRequirement(state);

    if (unbound.length >= req.pieces && unboundBody.length >= req.minBody) {
      const batch = unbound;
      const bookNum = state.books.length + 1;
      const bookId = "book_" + bookNum + "_" + Date.now();
      const topicCounts = {};
      const rhythmSummary = {};
      let coverPhotoId = null;

      batch.forEach((m) => {
        m.bookId = bookId;
        topicCounts[m.topic] = (topicCounts[m.topic] || 0) + 1;
        (m.rhythmTags || []).forEach((t) => {
          rhythmSummary[t] = (rhythmSummary[t] || 0) + 1;
        });
        if (m.photoId && (m.isWallPhoto || !coverPhotoId)) {
          coverPhotoId = m.photoId;
        }
      });

      const dominantTopic = Object.entries(topicCounts)
        .sort((a, b) => b[1] - a[1])[0]?.[0] || "life";

      const book = {
        id: bookId,
        number: bookNum,
        title: `${bookNum}번째 기록집`,
        dominantTopic,
        season: CFG.getCurrentSeason(),
        coverPhotoId,
        startDate: getLocalDateKey(batch[0].createdAt),
        endDate: getLocalDateKey(batch[batch.length - 1].createdAt),
        memoIds: batch.map((m) => m.id),
        rhythmSummary
      };
      state.books.push(book);
      events.newBook = book;
    }

    return events;
  }

  async function exportBackup(state, includePhotos) {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: CFG.VERSION,
      state,
      photos: includePhotos ? await getAllPhotosMap() : null
    };
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateTag = getLocalDateKey();
    a.href = url;
    a.download = includePhotos
      ? `층층노트_전체백업_${dateTag}.json`
      : `층층노트_텍스트백업_${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importBackup(file) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const incomingRaw = parsed && parsed.state ? parsed.state : parsed;
    if (!incomingRaw || !Array.isArray(incomingRaw.memos)) {
      throw new Error("올바른 층층노트 백업 파일이 아닙니다.");
    }
    const normalized = normalizeState(incomingRaw);
    normalized.legacyMigrated = true;
    saveState(normalized);
    if (parsed && parsed.photos) {
      await putRawPhotosMap(parsed.photos);
    }
    return normalized;
  }

  return {
    loadState,
    saveState,
    savePhoto,
    deletePhoto,
    deletePhotoDB,
    getPhotoDataUrl,
    getAllPhotosMap,
    getNextBookRequirement,
    checkMilestones,
    exportBackup,
    importBackup
  };
})();
