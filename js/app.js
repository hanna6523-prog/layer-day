import {
  FONTS, escapeHtml, openModal, closeModal, showToast,
} from './config.js';
import { store } from './storage.js';
import { renderMemoTab } from './tabMemo.js';
import { renderHouseTab, resetHouseView } from './tabDrawer.js';
import { renderObservatoryTab } from './tabShelf.js';

let currentTab = 'memo'; // memo | house | observatory
const viewport = document.getElementById('app-viewport');

function navigate(tab) {
  if (tab === 'house' && currentTab === 'house') {
    // '우리 집' 탭을 한 번 더 누르면 방 안에서 5층 단면도로 복귀
    resetHouseView();
  }
  currentTab = tab;
  document.querySelectorAll('#tab-bar .tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  viewport.scrollTop = 0;
  renderCurrentTab();
}

function renderCurrentTab() {
  if (!viewport) return;
  if (currentTab === 'memo') {
    renderMemoTab(viewport, { openSettings: openSettingsModal });
  } else if (currentTab === 'house') {
    renderHouseTab(viewport, { navigate });
  } else {
    renderObservatoryTab(viewport);
  }
}

function openOnboardingModal(startStep = 0) {
  let step = startStep;

  function renderStep() {
    const { fontKey } = store.getState();

    let contentHtml = '';
    if (step === 0) {
      contentHtml = `
        <h2 style="margin:0; font-size:20px; line-height:1.45;">로비에 가볍게 내려놓으세요</h2>
        <p style="margin:12px 0 0; font-size:15px; color:var(--ink-2); line-height:1.7;">
          분류 고민 없이 로비 메모장에 한 줄만 적으면, 내용에 맞는 5개의 방(일상·대화·배움·작업·생각)으로 자동 추천돼요.
        </p>`;
    } else if (step === 1) {
      contentHtml = `
        <h2 style="margin:0; font-size:20px; line-height:1.45;">쌓인 기록이 앨범과 책이 돼요</h2>
        <p style="margin:12px 0 0; font-size:15px; color:var(--ink-2); line-height:1.7;">
          우리 집 5개 방에 모인 메모와 베스트 사진은 꼭대기 전망대에서 폴라로이드 사진첩과 월간 에세이 기록집으로 완성됩니다.
        </p>`;
    } else {
      contentHtml = `
        <h2 style="margin:0 0 12px; font-size:20px;">어울리는 글씨체를 골라보세요</h2>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${FONTS.map(
            (f) => `
              <button type="button" class="option-row ${fontKey === f.key ? 'active' : ''}" data-onb-font="${f.key}">
                <div>
                  <strong style="display:block; font-size:15px; font-family:${f.family};">${f.name}</strong>
                  <span style="display:block; font-size:13px; color:var(--muted); font-family:${f.family}; margin-top:2px;">${f.sample}</span>
                </div>
                <strong style="font-size:18px;">${fontKey === f.key ? '✓' : ''}</strong>
              </button>`
          ).join('')}
        </div>`;
    }

    openModal(
      `
      <div class="dialog-card">
        <div style="font-size:12px; font-weight:800; color:var(--warm); margin-bottom:10px;">
          Layer-Day 시작 안내 (${step + 1} / 3)
        </div>
        ${contentHtml}
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:22px;">
          <button type="button" class="close-btn" id="btn-onb-prev">
            ${step > 0 ? '이전' : '건너뛰기'}
          </button>
          <button type="button" class="save-btn" id="btn-onb-next" style="height:42px; padding:0 20px;">
            ${step < 2 ? '다음' : '기록 시작하기'}
          </button>
        </div>
      </div>
      `,
      {
        center: true,
        onMount(root) {
          root.querySelectorAll('[data-onb-font]').forEach((btn) => {
            btn.addEventListener('click', () => {
              store.setFont(btn.dataset.onbFont);
              renderStep();
            });
          });
          root.querySelector('#btn-onb-prev')?.addEventListener('click', () => {
            if (step > 0) {
              step -= 1;
              renderStep();
            } else {
              store.completeOnboarding();
              closeModal();
            }
          });
          root.querySelector('#btn-onb-next')?.addEventListener('click', () => {
            if (step < 2) {
              step += 1;
              renderStep();
            } else {
              store.completeOnboarding();
              closeModal();
            }
          });
        },
      }
    );
  }

  renderStep();
}

function openSettingsModal() {
  const { fontKey, vipTier, monthlyFreeAiLeft, purchasedAiCredits } = store.getState();
  const isVip = store.hasProAccess();

  openModal(
    `
    <div class="sheet">
      <div class="sheet-head">
        <h3>⚙️ 설정</h3>
        <button type="button" class="close-btn" data-close-modal>닫기</button>
      </div>

      <div class="sheet-body">
        <div class="card">
          <strong style="font-size:15px; display:block; margin-bottom:10px;">글씨체 선택</strong>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${FONTS.map(
              (f) => `
                <button type="button" class="option-row ${fontKey === f.key ? 'active' : ''}" data-set-font="${f.key}">
                  <div>
                    <strong style="display:block; font-size:15px; font-family:${f.family};">${f.name}</strong>
                    <span style="display:block; font-size:12px; color:var(--muted); margin-top:2px;">${f.desc}</span>
                  </div>
                  <strong style="font-size:18px;">${fontKey === f.key ? '✓' : ''}</strong>
                </button>`
            ).join('')}
          </div>
        </div>

        <div class="card">
          <strong style="font-size:15px; display:block; margin-bottom:10px;">이용 등급</strong>
          ${
            isVip
              ? `<div style="background:var(--warm-bg); border:1px solid #F0DEC8; border-radius:14px; padding:13px;">
                   <strong style="font-size:14px; color:#6E4B2E;">✨ Layer-Day 평생 무료 VIP (${escapeHtml(vipTier)})</strong>
                   <p style="margin:4px 0 0; font-size:13px; color:#7A5A3E; line-height:1.55;">
                     모든 방 테마, 에세이 미리보기, 사진 정리함을 제한 없이 이용 중이에요.
                   </p>
                 </div>`
              : `<p style="margin:0; font-size:14px; color:var(--ink-2);">
                   기본 기록·5개 방·사진첩은 평생 무료입니다. (남은 AI 횟수: ${monthlyFreeAiLeft + purchasedAiCredits}회)
                 </p>`
          }
        </div>

        <div class="card">
          <strong style="font-size:15px; display:block; margin-bottom:8px;">데이터 백업 · 관리</strong>
          <button type="button" class="menu-row" id="btn-export-json">
            <span>💾 내 기록 파일로 백업 (JSON)</span><span>›</span>
          </button>
          <div class="divider"></div>
          <input type="file" id="import-json-input" accept=".json,application/json" hidden />
          <button type="button" class="menu-row" id="btn-import-json">
            <span>📂 백업 파일 불러오기</span><span>›</span>
          </button>
          <div class="divider"></div>
          <button type="button" class="menu-row" id="btn-reopen-onb">
            <span>📖 3단계 사용 안내 다시 보기</span><span>›</span>
          </button>
          <div class="divider"></div>
          <button type="button" class="menu-row danger" id="btn-reset-all">
            <span>🗑️ 모든 기록 및 데이터 초기화</span><span>›</span>
          </button>
        </div>

        <div style="text-align:center; font-size:12px; color:var(--muted-2); padding-bottom:6px;">
          Layer-Day (층층) Web Edition v2.0
        </div>
      </div>
    </div>
    `,
    {
      onMount(root) {
        root.querySelectorAll('[data-set-font]').forEach((btn) => {
          btn.addEventListener('click', () => {
            store.setFont(btn.dataset.setFont);
            openSettingsModal();
          });
        });

        root.querySelector('#btn-export-json')?.addEventListener('click', () => {
          const blob = new Blob([store.exportJson()], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `layer-day-backup-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast('백업 파일이 다운로드되었어요.');
        });

        const importInput = root.querySelector('#import-json-input');
        root.querySelector('#btn-import-json')?.addEventListener('click', () => {
          importInput?.click();
        });
        importInput?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          try {
            const text = await file.text();
            store.importJson(text);
            showToast('백업 데이터를 복원했어요.');
            closeModal();
          } catch {
            showToast('올바른 Layer-Day 백업 파일이 아니에요.');
          }
        });

        root.querySelector('#btn-reopen-onb')?.addEventListener('click', () => {
          store.reopenOnboarding();
          openOnboardingModal(0);
        });

        root.querySelector('#btn-reset-all')?.addEventListener('click', () => {
          if (window.confirm('정말 모든 기록을 삭제하고 초기화할까요? 복구할 수 없습니다.')) {
            store.resetAll();
            showToast('모든 데이터가 초기화되었어요.');
            closeModal();
          }
        });
      },
    }
  );
}

function init() {
  document.body.dataset.font = store.getState().fontKey || 'gothic';

  document.querySelectorAll('#tab-bar .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.tab));
  });

  // 상태 변경 시 현재 열려 있는 탭 화면을 자동 동기화
  store.subscribe(() => {
    renderCurrentTab();
  });

  renderCurrentTab();

  if (!store.getState().hasSeenOnboarding) {
    openOnboardingModal(0);
  }
}

init();
