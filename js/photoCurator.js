window.CC = window.CC || {};

window.CC.PhotoCurator = (() => {
  const SCREENSHOT_NAME_RE = /(screenshot|screen_shot|스크린샷|캡처|capture|kakaotalk_20|band_)/i;

  function hammingDist(a, b) {
    let d = 0;
    for (let i = 0; i < a.length && i < b.length; i++) {
      if (a[i] !== b[i]) d++;
    }
    return d;
  }

  function analyzeSingleFile(file, idx) {
    return new Promise((resolve) => {
      const previewUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onerror = () => {
        resolve({
          id: "cur_" + idx,
          file,
          previewUrl,
          width: 0,
          height: 0,
          sharpness: 0,
          score: 50,
          isScreenshot: SCREENSHOT_NAME_RE.test(file.name || ""),
          dhash: "0".repeat(64),
          burstGroup: null,
          recommended: false,
          selected: false
        });
      };

      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;

        // 1. 96x96 분석 캔버스 (선명도·노출·단색 비율)
        const S = 96;
        const c = document.createElement("canvas");
        c.width = S;
        c.height = S;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, S, S);
        const data = ctx.getImageData(0, 0, S, S).data;

        const gray = new Float32Array(S * S);
        let lumSum = 0;
        let clipped = 0;
        let flatPairs = 0;

        for (let i = 0; i < S * S; i++) {
          const r = data[i * 4];
          const g = data[i * 4 + 1];
          const b = data[i * 4 + 2];
          const l = 0.299 * r + 0.587 * g + 0.114 * b;
          gray[i] = l;
          lumSum += l;
          if (l < 12 || l > 246) clipped++;
          if (i > 0 && Math.abs(l - gray[i - 1]) < 1.2) flatPairs++;
        }

        // 중앙 70% 영역 Laplacian 분산으로 초점/흔들림 추정
        const pad = 14;
        let lapSum = 0, lapSqSum = 0, count = 0;
        for (let y = pad; y < S - pad; y++) {
          for (let x = pad; x < S - pad; x++) {
            const k = y * S + x;
            const lap = -4 * gray[k] + gray[k - 1] + gray[k + 1] + gray[k - S] + gray[k + S];
            lapSum += lap;
            lapSqSum += lap * lap;
            count++;
          }
        }
        const meanLap = lapSum / Math.max(1, count);
        const sharpness = Math.max(0, lapSqSum / Math.max(1, count) - meanLap * meanLap);

        // 노출 균형 점수 (적정 밝기 132 부근 + 과다 노출/암부 감점)
        const meanLum = lumSum / (S * S);
        const clipRatio = clipped / (S * S);
        const exposureScore = Math.max(0, 100 - Math.abs(meanLum - 132) * 0.7 - clipRatio * 120);
        const sharpScore = Math.min(100, Math.sqrt(sharpness) * 2.1);

        // 스크린샷·캡처 판별
        const flatRatio = flatPairs / (S * S);
        const ratio = Math.max(w / Math.max(1, h), h / Math.max(1, w));
        const isScreenshot =
          SCREENSHOT_NAME_RE.test(file.name || "") ||
          (ratio >= 1.9 && flatRatio >= 0.48) ||
          flatRatio >= 0.64;

        // 2. 9x8 dHash (유사 연사 그룹화용 지문)
        const hc = document.createElement("canvas");
        hc.width = 9;
        hc.height = 8;
        const hctx = hc.getContext("2d", { willReadFrequently: true });
        hctx.drawImage(img, 0, 0, 9, 8);
        const hd = hctx.getImageData(0, 0, 9, 8).data;
        let dhash = "";
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            const p1 = (y * 9 + x) * 4;
            const p2 = (y * 9 + x + 1) * 4;
            const l1 = hd[p1] + hd[p1 + 1] + hd[p1 + 2];
            const l2 = hd[p2] + hd[p2 + 1] + hd[p2 + 2];
            dhash += l1 > l2 ? "1" : "0";
          }
        }

        const totalScore = Math.round(sharpScore * 0.65 + exposureScore * 0.35 - (isScreenshot ? 35 : 0));

        resolve({
          id: "cur_" + idx,
          file,
          previewUrl,
          width: w,
          height: h,
          sharpness,
          score: totalScore,
          isScreenshot,
          dhash,
          burstGroup: null,
          recommended: false,
          selected: false
        });
      };

      img.src = previewUrl;
    });
  }

  async function analyzeFiles(fileList) {
    const files = Array.from(fileList || []).slice(0, 12);
    const items = await Promise.all(files.map((f, i) => analyzeSingleFile(f, i)));

    // 유사 연사 묶음 판별 (dHash 거리 <= 11)
    let groupSeq = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].burstGroup !== null) continue;
      const mates = [items[i]];
      for (let j = i + 1; j < items.length; j++) {
        if (items[j].burstGroup !== null) continue;
        if (hammingDist(items[i].dhash, items[j].dhash) <= 11) {
          mates.push(items[j]);
        }
      }
      if (mates.length > 1) {
        groupSeq++;
        mates.forEach((m) => { m.burstGroup = groupSeq; });
      }
    }

    // 각 연사 그룹에서 최고점 1장 + 단독 우수 컷 중 상위 최대 3장 자동 추천
    const pickedGroups = new Set();
    const ranked = [...items]
      .filter((it) => !it.isScreenshot)
      .sort((a, b) => b.score - a.score);

    let autoCount = 0;
    ranked.forEach((it) => {
      if (autoCount >= 3) return;
      if (it.burstGroup !== null && pickedGroups.has(it.burstGroup)) return;
      if (it.burstGroup !== null) pickedGroups.add(it.burstGroup);
      it.recommended = true;
      it.selected = true;
      autoCount++;
    });

    // 모두 스크린샷뿐인 경우 첫 1장만 기본 선택
    if (autoCount === 0 && items.length > 0) {
      items[0].selected = true;
    }

    return items;
  }

  function revokeItems(items) {
    (items || []).forEach((it) => {
      if (it && it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    });
  }

  return { analyzeFiles, revokeItems };
})();
