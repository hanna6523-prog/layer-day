export const LANG_KEY = 'manna_today_lang';

export const LANGS = [
  { code: 'ko', label: '한국어' },
  { code: 'en', label: 'English' },
  { code: 'ja', label: '日本語' },
  { code: 'zh', label: '中文' },
  { code: 'es', label: 'Español' }
];

export function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && LANGS.some(l => l.code === saved)) return saved;
  } catch {}
  const nav = (navigator.language || 'ko').toLowerCase();
  if (nav.startsWith('ko')) return 'ko';
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('zh')) return 'zh';
  if (nav.startsWith('es')) return 'es';
  return 'en';
}

export function setLangPref(code) {
  const valid = LANGS.some(l => l.code === code) ? code : 'ko';
  try { localStorage.setItem(LANG_KEY, valid); } catch {}
  document.documentElement.lang = valid;
  return valid;
}

const DICT = {
  ko: {
    appTitle: '🌾 만나투데이',
    appSub: '오늘을 만나고, 하루를 적다',
    days: ['일', '월', '화', '수', '목', '금', '토'],
    inapp: '⚠️ 카카오톡 등 앱 내부 브라우저에서는 구글 로그인이 제한될 수 있습니다. <strong>외부 브라우저(크롬·삼성 인터넷·Safari)</strong>로 열어 주세요.',
    localSave: '로컬 저장', syncing: '동기화 중...', synced: '☁️ 동기화됨', syncErr: '동기화 오류', loading: '불러오는 중...',
    login: '☁️ 구글 로그인', edit: '⚙️ 편집', close: '닫기', save: '저장', cancel: '취소', del: '삭제', add: '추가',
    navDaily: '오늘 체크', navMonthly: '월간·시간표', navLibFaith: '독서·묵상', navLibMind: '독서·성찰', navLibMemo: '독서·메모', navPlan: '목표·버킷',
    all: '전체', today: '오늘', common: '공통(함께)', kidsAll: '아이 전체',
    recOn: '🌿 회복 모드 ON', recOff: '🌿 회복 모드 OFF',
    statO: '완료 O', statT: '최소선 △',
    msgRec: '🌿 오늘은 회복 모드예요. 무리하지 말고 1~2가지만 가볍게 지켜도 충분합니다.',
    msgZero: '가볍게 첫 항목을 눌러 시작해 보세요. (1번: O 완료 · 2번: △ 최소선)',
    msgHigh: '오늘치 분량을 풍성히 채우셨어요! 꾸준한 하루에 박수를 보냅니다.',
    msgMid: '절반 이상 해내셨어요! 흔들리지 않고 아주 잘 가고 있습니다.',
    msgStart: '오늘치 분량 하나만 채워도 충분한 시작입니다.',
    coreSec: '매일 핵심 루틴', flexSec: '요일 순환 · 여유 루틴',
    hintTap: '터치: O → △ → 해제', hintFlex: '컨디션에 따라 가볍게',
    todayRec: '✨ 오늘 추천', autoSave: '자동 저장', savedOk: '저장됨 ✓',
    m1Ph: '1. \n2. \n3. 오늘 감사했던 일이나 지킨 작은 한 가지를 적어보세요.',
    m2Ph: '오늘 떠오른 생각, 배움, 대화 기록을 편하게 남겨두세요.',
    monthlyTbl: '📅 월간 체크표', kidSched: '🗓️ 아이 주간 스케줄', printA4: '🖨️ A4 가로 인쇄',
    sum: '합계', colRoutine: '루틴 항목 (칸을 눌러 바로 체크)',
    libBooks: '📚 독서 관리', libFaith: '🕊️ 묵상 노트', libMind: '✍️ 성찰 노트', libMemos: '🙏 감사·메모',
    addBook: '+ 책 기록 추가', closeForm: '입력창 닫기',
    stReading: '읽는 중', stDone: '완독', stWant: '읽고 싶음',
    planHabits: '🌱 들이고 싶은 습관', planGoals: '🎯 단기·장기 목표', planBuckets: '✨ 버킷리스트',
    setTitle: '⚙️ 나의 루틴 · 아이 · 설정 편집',
    stGeneral: '기본', stKids: '아이', stTabs: '탭', stItems: '항목', stBackup: '앱·백업',
    themeLbl: '🎨 화면 테마 (이 기기에 저장)', thLight: '☀️ 라이트', thDark: '🌙 다크', thSys: '📱 기기 설정',
    langLbl: '🌐 언어 (Language)',
    dietLbl: '건강 · 식단 모드', dietNormal: '🥗 일반 건강식단', dietNormalSub: '혈당·컨디션·균형 식사', dietFocus: '🔥 다이어트 집중', dietFocusSub: '식단 관리·체중 감량',
    mindLbl: '마음 · 내면 관리 방식', mindFaith: '✝️ 신앙 · 묵상 포함', mindFaithSub: '말씀·기도·묵상 노트', mindReflect: '🌿 마음 · 성찰 중심', mindReflectSub: '감사·명상·성찰 노트',
    showRefLbl: '묵상/성찰 노트 탭 표시하기',
    titleLbl: '상단 제목 · 부제목 & 메모 칸 이름', saveGeneral: '기본 설정 저장',
    reopenOb: '✨ 연령대·성별·아이·식단 시작 설정 다시 하기',
    obHeader: '🌾 나에게 맞는 만나투데이 설정',
    obQ0: '어떤 연령대에 속하시나요?', obD0: '연령대에 맞춰 운동, 공부·업무, 취미 루틴을 추천해 드려요.',
    obQ1: '성별을 선택해 주세요', obD1: '운동·스트레칭·컨디션 문구를 세심하게 맞춰 드립니다.',
    obQ2: '아이와 함께하는 가정인가요?', obD2: '아이별 루틴, 주간 학업 스케줄, 아이 독서 기록 기능이 함께 열립니다.',
    obQ3: '함께하는 아이의 수와 연령대를 알려주세요', obD3: '아이별로 루틴과 스케줄, 읽은 책을 구별해 관리할 수 있어요.',
    obQ4: '건강 · 식단은 어떤 방향을 원하시나요?', obD4: '언제든 설정에서 버튼 한 번으로 바꿀 수 있습니다.',
    obQ5: '마음 · 내면 관리는 어떤 방식이 편하신가요?', obD5: '선택에 맞춰 첫 번째 탭과 노트 형식이 구성됩니다.',
    obQ6: '나만의 ‘만나투데이’가 준비되었습니다', obD6: '시작한 뒤에도 ⚙️ 편집에서 모든 탭과 항목을 자유롭게 바꿀 수 있어요.',
    obFemale: '👩 여성', obMale: '👨 남성', obKidsYes: '👨‍👩‍👧‍👦 네, 아이와 함께해요', obKidsNo: '🌿 아니요, 나의 일상에 집중해요',
    obBack: '← 이전', obNext: '다음으로 →', obFinish: '🌾 만나투데이 시작하기',
    ages: { teen: '🎒 10대 (학생)', '20s': '🌱 20대', '30s': '💼 30대', '4050': '🌿 40~50대', '60p': '☀️ 60대 이상' },
    stages: { toddler: '영유아 (0~5세)', early: '유치·초등 저학년 (6~9세)', upper: '초등 고학년 (10~12세)', youth: '중·고등 (13~18세)', adult: '성인 자녀' },
    me: '나', together: '함께',
    installTitle: '📲 앱으로 설치 (PWA)',
    installGuide: '홈 화면에 추가하면 주소창 없는 앱처럼 바로 열 수 있어요.<br>• <strong>안드로이드:</strong> 브라우저 메뉴 → <strong>홈 화면에 추가 / 앱 설치</strong><br>• <strong>아이폰(Safari):</strong> 공유 버튼 → <strong>홈 화면에 추가</strong>',
    installBtn: '📲 이 기기에 앱으로 설치하기',
    backupTitle: '💾 파일 백업 및 복원 (JSON)', exportBtn: '💾 백업 파일 내려받기', importBtn: '📂 백업 파일 불러오기',
    cloudTitle: '☁️ 클라우드 동기화 상태', syncNow: '지금 바로 동기화',
    confirmReset: '선택한 설정으로 기본 탭과 루틴을 재구성할까요? (기존 체크 기록, 독서·묵상 노트, 스케줄, 목표는 그대로 유지됩니다)'
  },
  en: {
    appTitle: '🌾 MannaToday',
    appSub: 'Meet Today, Keep the Day',
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    inapp: '⚠️ Google Sign-In may be restricted in in-app browsers. Please open in <strong>Chrome, Safari, or Samsung Internet</strong>.',
    localSave: 'Local Only', syncing: 'Syncing...', synced: '☁️ Synced', syncErr: 'Sync Error', loading: 'Loading...',
    login: '☁️ Sign in', edit: '⚙️ Edit', close: 'Close', save: 'Save', cancel: 'Cancel', del: 'Delete', add: 'Add',
    navDaily: 'Today', navMonthly: 'Monthly', navLibFaith: 'Books & QT', navLibMind: 'Books & Notes', navLibMemo: 'Books & Memo', navPlan: 'Goals',
    all: 'All', today: 'Today', common: 'Shared', kidsAll: 'All Kids',
    recOn: '🌿 Recovery ON', recOff: '🌿 Recovery OFF',
    statO: 'Done O', statT: 'Min △',
    msgRec: '🌿 Recovery mode is on. Even 1–2 light habits are plenty today.',
    msgZero: 'Tap an item to begin. (1st tap: O Done · 2nd tap: △ Minimum)',
    msgHigh: 'Amazing work! You filled today’s portion faithfully.',
    msgMid: 'Over halfway there! Keep your steady rhythm going.',
    msgStart: 'Even one small checkmark is a meaningful start.',
    coreSec: 'Daily Core Routines', flexSec: 'Flexible / Rotating Routines',
    hintTap: 'Tap: O → △ → Clear', hintFlex: 'Based on energy',
    todayRec: '✨ Today', autoSave: 'Auto-saved', savedOk: 'Saved ✓',
    m1Ph: '1. \n2. \n3. Write 1–3 things you are grateful for today.',
    m2Ph: 'Jot down today’s thoughts, learnings, or conversations.',
    monthlyTbl: '📅 Monthly Grid', kidSched: '🗓️ Kids Weekly Schedule', printA4: '🖨️ Print A4',
    sum: 'Sum', colRoutine: 'Routine (tap cell to toggle)',
    libBooks: '📚 Reading Log', libFaith: '🕊️ Devotional', libMind: '✍️ Reflection', libMemos: '🙏 Gratitude & Memos',
    addBook: '+ Add Book', closeForm: 'Close Form',
    stReading: 'Reading', stDone: 'Finished', stWant: 'Want to Read',
    planHabits: '🌱 Future Habits', planGoals: '🎯 Short & Long Goals', planBuckets: '✨ Bucket List',
    setTitle: '⚙️ Routines · Kids · Settings',
    stGeneral: 'General', stKids: 'Kids', stTabs: 'Tabs', stItems: 'Items', stBackup: 'App & Backup',
    themeLbl: '🎨 Theme (saved on this device)', thLight: '☀️ Light', thDark: '🌙 Dark', thSys: '📱 System',
    langLbl: '🌐 Language',
    dietLbl: 'Health & Diet Mode', dietNormal: '🥗 Balanced Diet', dietNormalSub: 'Energy & steady nutrition', dietFocus: '🔥 Weight Focus', dietFocusSub: 'Fasting & clean meals',
    mindLbl: 'Mind & Inner Life Style', mindFaith: '✝️ Faith & Devotional', mindFaithSub: 'Scripture, prayer & QT', mindReflect: '🌿 Mindfulness & Reflection', mindReflectSub: 'Gratitude & journaling',
    showRefLbl: 'Show Devotional / Reflection Tab',
    titleLbl: 'App Title, Subtitle & Memo Labels', saveGeneral: 'Save General Settings',
    reopenOb: '✨ Re-run Setup Wizard (Age, Kids, Diet)',
    obHeader: '🌾 Personalize MannaToday',
    obQ0: 'Which age group fits you best?', obD0: 'We tailor exercise, study/work, and hobby presets to your stage.',
    obQ1: 'Select your gender', obD1: 'Used to personalize fitness and wellness cues.',
    obQ2: 'Are you raising children at home?', obD2: 'Unlocks per-child routines, weekly schedules, and kids reading logs.',
    obQ3: 'How many children & what age stages?', obD3: 'Track routines, schedules, and books separately for each child.',
    obQ4: 'What is your diet & health focus?', obD4: 'You can switch this anytime in Settings.',
    obQ5: 'How do you prefer inner reflection?', obD5: 'Customizes your first tab and journal format.',
    obQ6: 'Your MannaToday is ready!', obD6: 'You can freely edit any tab or routine anytime in ⚙️ Edit.',
    obFemale: '👩 Female', obMale: '👨 Male', obKidsYes: '👨‍👩‍👧‍👦 Yes, with children', obKidsNo: '🌿 No, focused on my own routine',
    obBack: '← Back', obNext: 'Next →', obFinish: '🌾 Start MannaToday',
    ages: { teen: '🎒 Teens (Student)', '20s': '🌱 20s', '30s': '💼 30s', '4050': '🌿 40s–50s', '60p': '☀️ 60s+' },
    stages: { toddler: 'Toddler (0–5)', early: 'Early Elem (6–9)', upper: 'Upper Elem (10–12)', youth: 'Teen (13–18)', adult: 'Adult Child' },
    me: 'Me', together: 'Together',
    installTitle: '📲 Install as App (PWA)',
    installGuide: 'Add to your home screen for a full-screen app experience.<br>• <strong>Android:</strong> Browser menu → <strong>Add to Home screen / Install app</strong><br>• <strong>iPhone (Safari):</strong> Share button → <strong>Add to Home Screen</strong>',
    installBtn: '📲 Install App on This Device',
    backupTitle: '💾 Backup & Restore (JSON)', exportBtn: '💾 Export Backup', importBtn: '📂 Import Backup',
    cloudTitle: '☁️ Cloud Sync Status', syncNow: 'Sync Now',
    confirmReset: 'Rebuild default tabs and routines with these settings? (Your existing logs, books, notes, schedules, and goals will stay safe.)'
  },
  ja: {
    appTitle: '🌾 マナトゥデイ',
    appSub: '今日に出会い、一日を記す',
    days: ['日', '月', '火', '水', '木', '金', '土'],
    inapp: '⚠️ アプリ内ブラウザではGoogleログインが制限される場合があります。<strong>Chrome・Safari</strong>で開いてください。',
    localSave: 'ローカル保存', syncing: '同期中...', synced: '☁️ 同期済み', syncErr: '同期エラー', loading: '読込中...',
    login: '☁️ Googleログイン', edit: '⚙️ 編集', close: '閉じる', save: '保存', cancel: 'キャンセル', del: '削除', add: '追加',
    navDaily: '今日の記録', navMonthly: '月間・予定', navLibFaith: '読書・黙想', navLibMind: '読書・内省', navLibMemo: '読書・メモ', navPlan: '目標・夢',
    all: 'すべて', today: '今日', common: '共通', kidsAll: '子ども全員',
    recOn: '🌿 回復モード ON', recOff: '🌿 回復モード OFF',
    statO: '完了 O', statT: '最小 △',
    msgRec: '🌿 今日は回復モードです。無理せず1〜2個だけでも十分です。',
    msgZero: '最初の項目をタップして始めましょう。(1回: O 完了 · 2回: △ 最小)',
    msgHigh: '今日の分を豊かに満たしました！素晴らしい一日です。',
    msgMid: '半分以上達成しました！良いリズムで進んでいます。',
    msgStart: '小さな1つのチェックから今日が始まります。',
    coreSec: '毎日の基本ルーティン', flexSec: '曜日別・ゆとりルーティン',
    hintTap: 'タップ: O → △ → 解除', hintFlex: '体調に合わせて',
    todayRec: '✨ 今日のおすすめ', autoSave: '自動保存', savedOk: '保存済 ✓',
    m1Ph: '1. \n2. \n3. 今日感謝したことや守れた小さな一歩を書きましょう。',
    m2Ph: '今日の気づき、学び、会話のメモを残しましょう。',
    monthlyTbl: '📅 月間チェック表', kidSched: '🗓️ 子ども週間予定', printA4: '🖨️ A4横印刷',
    sum: '合計', colRoutine: 'ルーティン (マスを押してチェック)',
    libBooks: '📚 読書記録', libFaith: '🕊️ 黙想ノート', libMind: '✍️ 内省ノート', libMemos: '🙏 感謝・メモ',
    addBook: '+ 本を追加', closeForm: '入力を閉じる',
    stReading: '読書中', stDone: '読了', stWant: '読みたい',
    planHabits: '🌱 身につけたい習慣', planGoals: '🎯 短期・長期目標', planBuckets: '✨ やりたいこと',
    setTitle: '⚙️ ルーティン・子ども・設定',
    stGeneral: '基本', stKids: '子ども', stTabs: 'タブ', stItems: '項目', stBackup: 'アプリ・保存',
    themeLbl: '🎨 テーマ (この端末に保存)', thLight: '☀️ ライト', thDark: '🌙 ダーク', thSys: '📱 端末設定',
    langLbl: '🌐 言語 (Language)',
    dietLbl: '健康・食事モード', dietNormal: '🥗 バランス食', dietNormalSub: '体調・栄養バランス', dietFocus: '🔥 ダイエット集中', dietFocusSub: '食事管理・減量',
    mindLbl: '心・内面のケア', mindFaith: '✝️ 信仰・黙想あり', mindFaithSub: 'みことば・祈り・黙想', mindReflect: '🌿 心・内省中心', mindReflectSub: '感謝・瞑想・内省',
    showRefLbl: '黙想/内省ノートタブを表示',
    titleLbl: 'タイトル・サブタイトル・メモ欄名', saveGeneral: '基本設定を保存',
    reopenOb: '✨ 初期設定ウィザードをやり直す',
    obHeader: '🌾 マナトゥデイの初期設定',
    obQ0: '年代を選んでください', obD0: '年代に合わせて運動・学び・趣味をおすすめします。',
    obQ1: '性別を選んでください', obD1: '運動や体調ケアの表現を調整します。',
    obQ2: 'お子さまと一緒のご家庭ですか？', obD2: '子ども別ルーティン・週間予定・読書記録が使えます。',
    obQ3: 'お子さまの人数と年代を教えてください', obD3: '一人ずつ分けて管理できます。',
    obQ4: '健康・食事の方向性は？', obD4: '設定からいつでも切り替え可能です。',
    obQ5: '心のケアはどちらが合いますか？', obD5: '最初のタブとノート形式が変わります。',
    obQ6: 'あなただけのマナトゥデイが完成しました', obD6: '⚙️ 編集からいつでも自由にカスタマイズできます。',
    obFemale: '👩 女性', obMale: '👨 男性', obKidsYes: '👨‍👩‍👧‍👦 はい、子どもがいます', obKidsNo: '🌿 いいえ、自分の日常に集中',
    obBack: '← 戻る', obNext: '次へ →', obFinish: '🌾 マナトゥデイを始める',
    ages: { teen: '🎒 10代 (学生)', '20s': '🌱 20代', '30s': '💼 30代', '4050': '🌿 40〜50代', '60p': '☀️ 60代以上' },
    stages: { toddler: '乳幼児 (0〜5歳)', early: '幼児・低学年 (6〜9歳)', upper: '高学年 (10〜12歳)', youth: '中高生 (13〜18歳)', adult: '成人' },
    me: '自分', together: '一緒に',
    installTitle: '📲 アプリとして追加 (PWA)',
    installGuide: 'ホーム画面に追加するとアプリのように使えます。<br>• <strong>Android:</strong> メニュー → <strong>ホーム画面に追加</strong><br>• <strong>iPhone(Safari):</strong> 共有 → <strong>ホーム画面に追加</strong>',
    installBtn: '📲 この端末にインストール',
    backupTitle: '💾 バックアップ・復元 (JSON)', exportBtn: '💾 バックアップ保存', importBtn: '📂 バックアップ読込',
    cloudTitle: '☁️ クラウド同期状態', syncNow: '今すぐ同期',
    confirmReset: 'この設定で基本タブとルーティンを再構成しますか？(既存のチェック・読書・ノート・目標は維持されます)'
  },
  zh: {
    appTitle: '🌾 MannaToday',
    appSub: '遇见今天，记录每一天',
    days: ['日', '一', '二', '三', '四', '五', '六'],
    inapp: '⚠️ 应用内浏览器可能限制 Google 登录，请使用 <strong>Chrome 或 Safari</strong> 打开。',
    localSave: '本地保存', syncing: '同步中...', synced: '☁️ 已同步', syncErr: '同步失败', loading: '加载中...',
    login: '☁️ Google 登录', edit: '⚙️ 编辑', close: '关闭', save: '保存', cancel: '取消', del: '删除', add: '添加',
    navDaily: '今日打卡', navMonthly: '月度·日程', navLibFaith: '阅读·灵修', navLibMind: '阅读·反思', navLibMemo: '阅读·随笔', navPlan: '目标·清单',
    all: '全部', today: '今天', common: '共同', kidsAll: '全部孩子',
    recOn: '🌿 恢复模式 ON', recOff: '🌿 恢复模式 OFF',
    statO: '完成 O', statT: '底线 △',
    msgRec: '🌿 今天是恢复模式，轻松完成 1~2 项就很棒。',
    msgZero: '轻点第一项开始今天吧。（点1次: O 完成 · 点2次: △ 底线）',
    msgHigh: '今天的份已经满满当当！为坚持的你点赞。',
    msgMid: '已经完成过半！保持稳稳的节奏。',
    msgStart: '哪怕只完成一件小事，也是很好的开始。',
    coreSec: '每日核心习惯', flexSec: '弹性 · 轮换习惯',
    hintTap: '点击: O → △ → 清除', hintFlex: '按状态轻松完成',
    todayRec: '✨ 今日推荐', autoSave: '自动保存', savedOk: '已保存 ✓',
    m1Ph: '1. \n2. \n3. 记录今天感恩的事或守住的小目标。',
    m2Ph: '随手记录今天的想法、收获或对话。',
    monthlyTbl: '📅 月度打卡表', kidSched: '🗓️ 孩子周计划', printA4: '🖨️ A4 横向打印',
    sum: '合计', colRoutine: '习惯项目（点击格子打卡）',
    libBooks: '📚 阅读记录', libFaith: '🕊️ 灵修笔记', libMind: '✍️ 反思笔记', libMemos: '🙏 感恩·随笔',
    addBook: '+ 添加书籍', closeForm: '收起表单',
    stReading: '在读', stDone: '已读完', stWant: '想读',
    planHabits: '🌱 想养成的习惯', planGoals: '🎯 短期·长期目标', planBuckets: '✨ 人生清单',
    setTitle: '⚙️ 习惯 · 孩子 · 设置',
    stGeneral: '基本', stKids: '孩子', stTabs: '分类', stItems: '项目', stBackup: '应用·备份',
    themeLbl: '🎨 外观主题（保存在本设备）', thLight: '☀️ 浅色', thDark: '🌙 深色', thSys: '📱 跟随系统',
    langLbl: '🌐 语言 (Language)',
    dietLbl: '健康 · 饮食模式', dietNormal: '🥗 均衡健康', dietNormalSub: '血糖与均衡营养', dietFocus: '🔥 减脂专注', dietFocusSub: '控糖与体重管理',
    mindLbl: '心灵 · 内在方式', mindFaith: '✝️ 信仰 · 灵修', mindFaithSub: '经文·祷告·灵修笔记', mindReflect: '🌿 正念 · 反思', mindReflectSub: '感恩·冥想·反思笔记',
    showRefLbl: '显示灵修/反思笔记标签',
    titleLbl: '标题 · 副标题与随笔名称', saveGeneral: '保存基本设置',
    reopenOb: '✨ 重新进行初始向导设置',
    obHeader: '🌾 定制我的 MannaToday',
    obQ0: '您属于哪个年龄段？', obD0: '将为您推荐适合的运动、学习与兴趣习惯。',
    obQ1: '请选择性别', obD1: '用于优化运动与状态管理提示。',
    obQ2: '家里有一起生活的孩子吗？', obD2: '开启后可使用孩子专属习惯、周计划与亲子阅读记录。',
    obQ3: '请填写孩子人数与年龄段', obD3: '可按每个孩子分别记录习惯与书单。',
    obQ4: '希望采用哪种饮食管理方向？', obD4: '随时可在设置中一键切换。',
    obQ5: '您更偏好哪种内在记录方式？', obD5: '将据此配置首个分类与笔记形式。',
    obQ6: '您的专属 MannaToday 已就绪', obD6: '开始后随时可在 ⚙️ 编辑中自由调整。',
    obFemale: '👩 女性', obMale: '👨 男性', obKidsYes: '👨‍👩‍👧‍👦 有孩子一起', obKidsNo: '🌿 专注个人日常',
    obBack: '← 上一步', obNext: '下一步 →', obFinish: '🌾 开始使用 MannaToday',
    ages: { teen: '🎒 青少年 (学生)', '20s': '🌱 20多岁', '30s': '💼 30多岁', '4050': '🌿 40~50多岁', '60p': '☀️ 60岁以上' },
    stages: { toddler: '婴幼儿 (0~5岁)', early: '小学低年级 (6~9岁)', upper: '小学高年级 (10~12岁)', youth: '中学 (13~18岁)', adult: '成年子女' },
    me: '自己', together: '一起',
    installTitle: '📲 安装为应用 (PWA)',
    installGuide: '添加到主屏幕即可全屏使用。<br>• <strong>Android:</strong> 浏览器菜单 → <strong>添加到主屏幕 / 安装应用</strong><br>• <strong>iPhone (Safari):</strong> 分享按钮 → <strong>添加到主屏幕</strong>',
    installBtn: '📲 安装到此设备',
    backupTitle: '💾 备份与恢复 (JSON)', exportBtn: '💾 导出备份', importBtn: '📂 导入备份',
    cloudTitle: '☁️ 云同步状态', syncNow: '立即同步',
    confirmReset: '按当前选择重建默认分类与习惯吗？（已有打卡、书单、笔记与目标都会保留）'
  },
  es: {
    appTitle: '🌾 MannaToday',
    appSub: 'Encuentra tu hoy, registra tu día',
    days: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
    inapp: '⚠️ Google Sign-In puede fallar en navegadores internos. Abre en <strong>Chrome o Safari</strong>.',
    localSave: 'Local', syncing: 'Sincronizando...', synced: '☁️ Sincronizado', syncErr: 'Error sync', loading: 'Cargando...',
    login: '☁️ Entrar', edit: '⚙️ Editar', close: 'Cerrar', save: 'Guardar', cancel: 'Cancelar', del: 'Eliminar', add: 'Añadir',
    navDaily: 'Hoy', navMonthly: 'Mensual', navLibFaith: 'Libros y QT', navLibMind: 'Libros y Notas', navLibMemo: 'Libros y Memo', navPlan: 'Metas',
    all: 'Todo', today: 'Hoy', common: 'Común', kidsAll: 'Todos',
    recOn: '🌿 Modo Descanso ON', recOff: '🌿 Modo Descanso OFF',
    statO: 'Hecho O', statT: 'Mín △',
    msgRec: '🌿 Hoy es día de descanso. Con 1 o 2 hábitos ligeros basta.',
    msgZero: 'Toca un hábito para empezar. (1 toque: O Hecho · 2 toques: △ Mínimo)',
    msgHigh: '¡Excelente! Completaste tu porción de hoy con constancia.',
    msgMid: '¡Más de la mitad lista! Vas con muy buen ritmo.',
    msgStart: 'Un solo paso pequeño ya es un gran comienzo.',
    coreSec: 'Rutinas Diarias', flexSec: 'Rutinas Flexibles',
    hintTap: 'Tocar: O → △ → Borrar', hintFlex: 'Según tu energía',
    todayRec: '✨ Hoy', autoSave: 'Auto', savedOk: 'Guardado ✓',
    m1Ph: '1. \n2. \n3. Escribe 1–3 motivos de gratitud de hoy.',
    m2Ph: 'Anota ideas, aprendizajes o conversaciones del día.',
    monthlyTbl: '📅 Tabla Mensual', kidSched: '🗓️ Horario Semanal', printA4: '🖨️ Imprimir A4',
    sum: 'Total', colRoutine: 'Rutina (toca una celda para marcar)',
    libBooks: '📚 Lectura', libFaith: '🕊️ Devocional', libMind: '✍️ Reflexión', libMemos: '🙏 Gratitud y Notas',
    addBook: '+ Nuevo Libro', closeForm: 'Cerrar',
    stReading: 'Leyendo', stDone: 'Terminado', stWant: 'Quiero leer',
    planHabits: '🌱 Próximos Hábitos', planGoals: '🎯 Metas', planBuckets: '✨ Lista de Deseos',
    setTitle: '⚙️ Rutinas · Hijos · Ajustes',
    stGeneral: 'General', stKids: 'Hijos', stTabs: 'Pestañas', stItems: 'Ítems', stBackup: 'App y Copia',
    themeLbl: '🎨 Tema (en este dispositivo)', thLight: '☀️ Claro', thDark: '🌙 Oscuro', thSys: '📱 Sistema',
    langLbl: '🌐 Idioma (Language)',
    dietLbl: 'Modo Salud y Dieta', dietNormal: '🥗 Equilibrada', dietNormalSub: 'Energía y nutrición', dietFocus: '🔥 Control de Peso', dietFocusSub: 'Ayuno y comidas limpias',
    mindLbl: 'Enfoque Interior', mindFaith: '✝️ Fe y Devocional', mindFaithSub: 'Lectura, oración y notas', mindReflect: '🌿 Calma y Reflexión', mindReflectSub: 'Gratitud y diario',
    showRefLbl: 'Mostrar pestaña Devocional / Reflexión',
    titleLbl: 'Título, Subtítulo y Nombres de Notas', saveGeneral: 'Guardar ajustes',
    reopenOb: '✨ Repetir configuración inicial',
    obHeader: '🌾 Configura tu MannaToday',
    obQ0: '¿Cuál es tu grupo de edad?', obD0: 'Adaptamos rutinas de salud, estudio y tiempo libre.',
    obQ1: 'Selecciona tu género', obD1: 'Personaliza sugerencias de ejercicio y bienestar.',
    obQ2: '¿Vives con hijos en casa?', obD2: 'Activa rutinas, horarios semanales y lectura infantil.',
    obQ3: '¿Cuántos hijos y qué edades tienen?', obD3: 'Gestiona cada perfil por separado.',
    obQ4: '¿Qué enfoque de dieta prefieres?', obD4: 'Puedes cambiarlo luego en Ajustes.',
    obQ5: '¿Cómo prefieres tu espacio interior?', obD5: 'Define tu primera pestaña y formato de notas.',
    obQ6: '¡Tu MannaToday está listo!', obD6: 'Puedes editar todo libremente en ⚙️ Editar.',
    obFemale: '👩 Mujer', obMale: '👨 Hombre', obKidsYes: '👨‍👩‍👧‍👦 Sí, con hijos', obKidsNo: '🌿 No, enfoque personal',
    obBack: '← Atrás', obNext: 'Siguiente →', obFinish: '🌾 Empezar MannaToday',
    ages: { teen: '🎒 Adolescentes', '20s': '🌱 20s', '30s': '💼 30s', '4050': '🌿 40–50s', '60p': '☀️ 60+' },
    stages: { toddler: 'Pequeños (0–5)', early: 'Primaria baja (6–9)', upper: 'Primaria alta (10–12)', youth: 'Jóvenes (13–18)', adult: 'Hijos adultos' },
    me: 'Yo', together: 'Juntos',
    installTitle: '📲 Instalar como App (PWA)',
    installGuide: 'Añádela a tu pantalla de inicio.<br>• <strong>Android:</strong> Menú → <strong>Instalar app / Añadir a inicio</strong><br>• <strong>iPhone (Safari):</strong> Compartir → <strong>Añadir a inicio</strong>',
    installBtn: '📲 Instalar en este dispositivo',
    backupTitle: '💾 Copia de Seguridad (JSON)', exportBtn: '💾 Exportar', importBtn: '📂 Importar',
    cloudTitle: '☁️ Sincronización', syncNow: 'Sincronizar ahora',
    confirmReset: '¿Reconstruir pestañas y rutinas base? (Tus registros, libros, notas y metas se mantienen intactos.)'
  }
};

export function t(key, lang = detectLang()) {
  const pack = DICT[lang] || DICT.ko;
  return pack[key] !== undefined ? pack[key] : (DICT.ko[key] ?? key);
}

export function getDays(lang = detectLang()) {
  return (DICT[lang] || DICT.ko).days;
}

export function getAgeLabels(lang = detectLang()) {
  return (DICT[lang] || DICT.ko).ages;
}

export function getChildStageLabels(lang = detectLang()) {
  return (DICT[lang] || DICT.ko).stages;
}

const PRESET_COPY = {
  ko: {
    tabs: { faith: '✨ 영 · 감사', mind: '🌿 마음 · 감사', health: '💪 건강 · 식단', studyTeen: '📚 공부 · 학업', studySr: '📚 독서 · 배움', study: '📚 공부 · 업무', lifeKids: '🏠 아이와 함께', life: '🏠 생활 · 관계', hobby: '🎨 취미 · 즐거움' },
    m1Faith: '🙏 오늘의 감사 3가지', m1Mind: '🌱 오늘의 감사 3가지', m2Kids: '📖 아이 기록 · 대화 노트', m2Gen: '💡 생각 · 배움 · 아이디어',
    sFaith: [['✝️ 말씀', '말씀 묵상·필사 & 한 줄 기도', '매일 마음 중심 잡기 (△: 1구절)'], ['🙏 감사', '오늘의 감사 3가지 기록', '작은 감사로 시선 바꾸기 (△: 1가지)'], ['📵 절제', '마음 돌봄 & 디지털 절제', 'SNS·미디어 시간 제한, 5분 멈춤']],
    sMind: [['🌿 마음', '하루 5분 마음 멈춤 (호흡·명상)', '바쁜 생각 내려놓고 고요함 찾기'], ['🌱 감사', '오늘의 감사 3가지 기록', '작은 감사로 하루 마무리 (△: 1가지)'], ['📵 절제', '감정 돌아보기 & 디지털 절제', 'SNS·미디어 시간 제한, 마음 살피기']],
    dNorm: [['🥗 식단', '채소·단백질 먼저 먹기', '혈당과 컨디션 관리'], ['🥗 식단', '가공식품·단 음료·야식 줄이기', '건강한 간식으로 대체'], ['🍎 영양', '규칙적인 식사 & 영양 챙기기', '제때 균형 잡힌 한 끼']],
    dDiet: [['🔥 식단', '공복 시간 지키기', '저녁 이후 금식 / 간헐적 단식'], ['🔥 식단', '정제 탄수화물·과자 줄이기', '단백질·식이섬유 위주 식사'], ['⚖️ 체크', '식단 기록 & 체중 체크', '매일 몸의 변화 점검']],
    ex: [['🏃 운동', '유산소 운동 30분 (걷기·러닝)', '무리 없는 강도로 꾸준히 (△: 15분)'], ['💪 근력', '근력 · 스트레칭 15~20분', '하체·코어 중심 (△: 5분)'], ['💧 수면', '물 1.5L & 수면 7시간', '취침 1시간 전 스마트폰 내려놓기']],
    st: [['🎯 핵심', '오늘의 핵심 할 일 1가지', '가장 중요한 공부·업무 먼저 끝내기'], ['📖 독서', '집중 독서 · 배움 20분', '책·아티클 읽기 (△: 10분)'], ['🗂️ 정리', '하루 일정 5분 마감 정리', '오늘 점검 및 내일 우선순위']],
    lifeSolo: [['🏠 정리', '공간 정돈 10분', '설거지·빨래·책상 정리'], ['💛 관계', '소중한 사람에게 따뜻한 안부', '가족·친구에게 먼저 연락하기'], ['💰 재정', '소비·가계부 3분 점검', '오늘 지출 가볍게 기록']],
    lifeFam: [['💛 마음', '가족과 감사 나누기 & 응원', '하루 한 번 따뜻한 칭찬과 대화'], ['🏠 생활', '집안일 최소선 & 5분 함께 정리', '싱크대 비우기·물건 정돈']],
    kidBase: [['📖 독서', '함께 책 읽기 15분', '소리 내어 읽거나 나란히 독서'], ['💛 대화', '감정 묻기 & 칭찬 한마디', '눈 맞추고 오늘 하루 이야기 나누기'], ['🎨 활동', '배움·신체·놀이 15분', '영어·수학·산책·미술 중 선택']],
    hobby: [['🎨 취미', '나를 채우는 취미 20분', '음악·미술·글쓰기·운동 등'], ['☕ 휴식', '온전한 휴식·재충전', '산책, 차 한 잔, 여유 즐기기']]
  },
  en: {
    tabs: { faith: '✨ Faith & Gratitude', mind: '🌿 Mind & Gratitude', health: '💪 Health & Diet', studyTeen: '📚 Study & School', studySr: '📚 Reading & Learning', study: '📚 Study & Work', lifeKids: '🏠 With Kids', life: '🏠 Life & Home', hobby: '🎨 Hobby & Rest' },
    m1Faith: '🙏 3 Gratitudes Today', m1Mind: '🌱 3 Gratitudes Today', m2Kids: '📖 Kids Notes & Talks', m2Gen: '💡 Thoughts & Ideas',
    sFaith: [['✝️ Word', 'Scripture reading & 1-line prayer', 'Center your heart (△: 1 verse)'], ['🙏 Thanks', 'Write 3 gratitudes today', 'Shift focus to gratitude (△: 1 item)'], ['📵 Calm', 'Digital boundary & 5-min pause', 'Limit SNS/scrolling, rest your mind']],
    sMind: [['🌿 Pause', '5-min mindful breathing or walk', 'Quiet your thoughts and reset'], ['🌱 Thanks', 'Write 3 gratitudes today', 'End the day with gratitude (△: 1 item)'], ['📵 Calm', 'Check emotions & digital detox', 'Limit screen time before bed']],
    dNorm: [['🥗 Meal', 'Veggies & protein first', 'Steady energy and blood sugar'], ['🥗 Snack', 'Cut sugary drinks & late snacks', 'Choose lighter, whole options'], ['🍎 Care', 'Balanced meals & hydration', 'Eat on time with good nutrients']],
    dDiet: [['🔥 Fast', 'Keep fasting window', 'No late-night eating'], ['🔥 Clean', 'Cut refined carbs & sweets', 'Focus on protein & fiber'], ['⚖️ Track', 'Log meals & morning weight', 'Check progress gently']],
    ex: [['🏃 Cardio', '30-min brisk walk or cardio', 'Move your body daily (△: 15 min)'], ['💪 Strength', '15-min strength & stretch', 'Core & posture care (△: 5 min)'], ['💧 Sleep', 'Drink 1.5L water & sleep 7h', 'Put phone away 1h before bed']],
    st: [['🎯 Focus', 'Complete 1 Top Priority', 'Finish the most important task first'], ['📖 Read', '20-min focused reading/study', 'Book or article (△: 10 min)'], ['🗂️ Plan', '5-min daily wrap-up', 'Review today & set tomorrow’s top 3']],
    lifeSolo: [['🏠 Tidy', '10-min space reset', 'Dishes, desk, quick tidy-up'], ['💛 Care', 'Check in with a loved one', 'Send a warm message or call'], ['💰 Budget', '3-min spending check', 'Log today’s expenses']],
    lifeFam: [['💛 Heart', 'Share 1 gratitude together', 'Warm encouragement at home'], ['🏠 Home', '5-min family tidy-up', 'Clear sink & reset living space']],
    kidBase: [['📖 Read', '15-min reading together', 'Picture books or side-by-side reading'], ['💛 Talk', '10-sec hug & feelings check', 'Listen and encourage warmly'], ['🎨 Play', '15-min learning or active play', 'Reading, math, walk, or art']],
    hobby: [['🎨 Hobby', '20-min creative hobby', 'Music, art, writing, or craft'], ['☕ Rest', 'Intentional rest & recharge', 'Tea, walk, or quiet joy']]
  },
  ja: {
    tabs: { faith: '✨ 信仰・感謝', mind: '🌿 心・感謝', health: '💪 健康・食事', studyTeen: '📚 勉強・学業', studySr: '📚 読書・学び', study: '📚 学び・仕事', lifeKids: '🏠 子どもと一緒に', life: '🏠 生活・つながり', hobby: '🎨 趣味・休息' },
    m1Faith: '🙏 今日の感謝 3つ', m1Mind: '🌱 今日の感謝 3つ', m2Kids: '📖 子どもの記録・会話', m2Gen: '💡 気づき・学びメモ',
    sFaith: [['✝️ 黙想', 'みことばの黙想と一言の祈り', '心の軸を整える (△: 1節)'], ['🙏 感謝', '今日の感謝を3つ書く', '小さな感謝を見つける (△: 1つ)'], ['📵 節制', '心のケアとデジタル節制', 'SNS時間を区切り5分休む']],
    sMind: [['🌿 深呼吸', '1日5分の静かな時間・瞑想', '思考を休めて心を整える'], ['🌱 感謝', '今日の感謝を3つ書く', '小さな幸せを記録 (△: 1つ)'], ['📵 節制', '感情の整理とスマホ節制', '就寝前の画面時間を減らす']],
    dNorm: [['🥗 食事', '野菜・たんぱく質から食べる', '血糖値と体調を安定させる'], ['🥗 間食', '甘い飲み物・夜食を控える', '体に優しいおやつに'], ['🍎 栄養', '規則正しくバランスの良い食事', '栄養と水分をしっかり補給']],
    dDiet: [['🔥 食事', '空腹時間を守る', '夜遅い食事を控える'], ['🔥 食事', '精製糖質・お菓子を控える', 'たんぱく質と食物繊維中心'], ['⚖️ 記録', '食事記録と朝の体重チェック', '毎日の変化を確認']],
    ex: [['🏃 有酸素', 'ウォーキング・有酸素30分', '無理なく続ける (△: 15分)'], ['💪 筋トレ', '筋トレ・ストレッチ15分', '体幹と姿勢を整える (△: 5分)'], ['💧 睡眠', '水1.5L・睡眠7時間', '寝る1時間前にスマホを置く']],
    st: [['🎯 最優先', '今日の大切な1つを完了', '一番大事な仕事・勉強から'], ['📖 読書', '集中読書・学び20分', '本や記事を読む (△: 10分)'], ['🗂️ 整理', '5分で1日の振り返り', '明日の優先順位を決める']],
    lifeSolo: [['🏠 片付け', '10分の空間リセット', '洗い物や机の整理'], ['💛 連絡', '大切な人に温かい一言', '家族や友人に連絡'], ['💰 家計', '3分で支出チェック', '今日の出費を軽く記録']],
    lifeFam: [['💛 会話', '家族で感謝を分かち合う', '温かい言葉とねぎらい'], ['🏠 家事', '最低限の家事と5分片付け', 'シンクを空にして整える']],
    kidBase: [['📖 読書', '一緒に読書15分', '読み聞かせや並んで読書'], ['💛 対話', '気持ちに寄り添い褒める', '目を合わせて今日の話を聞く'], ['🎨 活動', '学び・運動・遊び15分', '英語・算数・散歩・工作など']],
    hobby: [['🎨 趣味', '自分を満たす趣味20分', '音楽・絵・文章・創作など'], ['☕ 休息', 'しっかり休んでリフレッシュ', 'お茶や散歩でリラックス']]
  },
  zh: {
    tabs: { faith: '✨ 信仰·感恩', mind: '🌿 心灵·感恩', health: '💪 健康·饮食', studyTeen: '📚 学习·学业', studySr: '📚 阅读·学习', study: '📚 学习·工作', lifeKids: '🏠 亲子时光', life: '🏠 生活·关系', hobby: '🎨 兴趣·休息' },
    m1Faith: '🙏 今日感恩 3 件事', m1Mind: '🌱 今日感恩 3 件事', m2Kids: '📖 孩子记录·对话', m2Gen: '💡 思考·学习·灵感',
    sFaith: [['✝️ 灵修', '经文默想与一句祷告', '稳固内心方向 (△: 读1节)'], ['🙏 感恩', '记录今天3件感恩的事', '用感恩结束一天 (△: 1件)'], ['📵 节制', '情绪关照与数字节制', '控制刷手机时间，静心5分钟']],
    sMind: [['🌿 静心', '每天5分钟呼吸或冥想', '放下焦虑，找回平静'], ['🌱 感恩', '记录今天3件感恩的事', '发现日常小确幸 (△: 1件)'], ['📵 节制', '觉察情绪与减少刷屏', '睡前减少手机使用']],
    dNorm: [['🥗 饮食', '先吃蔬菜和蛋白质', '稳定血糖与精力'], ['🥗 零食', '减少含糖饮料与夜宵', '用健康零食替代'], ['🍎 营养', '按时均衡饮食', '照顾好三餐与水分']],
    dDiet: [['🔥 轻断食', '保持空腹时间', '晚餐后不再进食'], ['🔥 控糖', '减少精制碳水与甜食', '以优质蛋白和膳食纤维为主'], ['⚖️ 记录', '记录饮食与晨起体重', '温和观察身体变化']],
    ex: [['🏃 有氧', '快走或有氧运动30分钟', '循序渐进坚持 (△: 15分钟)'], ['💪 力量', '力量训练与拉伸15分钟', '核心与体态练习 (△: 5分钟)'], ['💧 睡眠', '喝水1.5L并睡足7小时', '睡前1小时放下手机']],
    st: [['🎯 核心', '完成今日最重要的1件事', '先解决最关键的学习或工作'], ['📖 阅读', '专注阅读或学习20分钟', '看书或好文章 (△: 10分钟)'], ['🗂️ 复盘', '5分钟日终整理', '检查今日进度并定明日重点']],
    lifeSolo: [['🏠 整理', '整理空间10分钟', '洗碗、收桌、保持清爽'], ['💛 联系', '问候关心重要的人', '给家人或朋友发句暖心话'], ['💰 记账', '3分钟查看今日花销', '简单记录消费']],
    lifeFam: [['💛 交流', '全家分享1件感恩的事', '互相肯定与鼓励'], ['🏠 家务', '基础家务与5分钟共同整理', '清空水槽、物归原位']],
    kidBase: [['📖 阅读', '亲子共读15分钟', '讲绘本或各自安静阅读'], ['💛 倾听', '拥抱并聊聊今天的心情', '耐心倾听并给予鼓励'], ['🎨 活动', '学习或户外活动15分钟', '英语、数感、运动或手工']],
    hobby: [['🎨 兴趣', '滋养自己的爱好20分钟', '音乐、画画、写作或运动'], ['☕ 休息', '安心放松与充电', '散步、喝茶、享受片刻宁静']]
  },
  es: {
    tabs: { faith: '✨ Fe y Gratitud', mind: '🌿 Calma y Gratitud', health: '💪 Salud y Dieta', studyTeen: '📚 Estudio', studySr: '📚 Lectura y Saber', study: '📚 Trabajo y Estudio', lifeKids: '🏠 Con Hijos', life: '🏠 Vida y Hogar', hobby: '🎨 Pasatiempo' },
    m1Faith: '🙏 3 Gratitudes de Hoy', m1Mind: '🌱 3 Gratitudes de Hoy', m2Kids: '📖 Notas y Charlas con Hijos', m2Gen: '💡 Ideas y Aprendizajes',
    sFaith: [['✝️ Fe', 'Lectura bíblica y oración breve', 'Centra tu corazón (△: 1 versículo)'], ['🙏 Gracias', 'Escribir 3 gratitudes de hoy', 'Mira lo bueno del día (△: 1)'], ['📵 Calma', 'Pausa de 5 min y límite digital', 'Descansa de pantallas y redes']],
    sMind: [['🌿 Pausa', '5 min de respiración o paseo', 'Calma tu mente y respira'], ['🌱 Gracias', 'Escribir 3 gratitudes de hoy', 'Cierra el día agradeciendo (△: 1)'], ['📵 Calma', 'Cuidar emociones y límite digital', 'Reduce pantallas antes de dormir']],
    dNorm: [['🥗 Comida', 'Verduras y proteína primero', 'Energía estable todo el día'], ['🥗 Hábito', 'Reducir dulces y cenas tardías', 'Elige opciones más limpias'], ['🍎 Salud', 'Comidas equilibradas a tiempo', 'Cuida tu nutrición diaria']],
    dDiet: [['🔥 Ayuno', 'Respetar horas de ayuno', 'Sin comer tarde en la noche'], ['🔥 Dieta', 'Reducir harinas y azúcares', 'Prioriza proteína y fibra'], ['⚖️ Control', 'Registrar comidas y peso', 'Observa tu progreso']],
    ex: [['🏃 Cardio', 'Caminar o cardio 30 min', 'Muévete a tu ritmo (△: 15 min)'], ['💪 Fuerza', 'Fuerza y estiramiento 15 min', 'Cuida postura y espalda (△: 5 min)'], ['💧 Sueño', '1.5L de agua y 7h de sueño', 'Deja el móvil 1h antes']],
    st: [['🎯 Clave', 'Completar 1 tarea prioritaria', 'Empieza por lo más importante'], ['📖 Leer', 'Lectura o estudio 20 min', 'Libro o artículo (△: 10 min)'], ['🗂️ Orden', 'Cierre diario de 5 min', 'Revisa hoy y planea mañana']],
    lifeSolo: [['🏠 Orden', 'Ordenar el espacio 10 min', 'Platos, mesa y limpieza rápida'], ['💛 Vínculo', 'Saludar a alguien querido', 'Un mensaje cálido a tiempo'], ['💰 Gastos', 'Revisar gastos en 3 min', 'Anota tus compras del día']],
    lifeFam: [['💛 Familia', 'Compartir 1 gratitud juntos', 'Palabras de ánimo en casa'], ['🏠 Hogar', 'Orden mínimo de 5 min juntos', 'Cocina limpia y espacio listo']],
    kidBase: [['📖 Leer', 'Leer juntos 15 min', 'Cuentos o lectura compartida'], ['💛 Charla', 'Abrazo y cómo te sentiste hoy', 'Escucha con cariño y anima'], ['🎨 Juego', 'Actividad o juego 15 min', 'Idioma, paseo, deporte o arte']],
    hobby: [['🎨 Hobby', '20 min de pasatiempo', 'Música, arte, escritura o baile'], ['☕ Pausa', 'Descanso real y recarga', 'Un té, paseo o momento tranquilo']]
  }
};

function mapList(arr, tabId, extra = {}) {
  return arr.map((x, idx) => ({
    id: `${extra.prefix || tabId}_${idx + 1}`,
    tabId, area: x[0], label: x[1], sub: x[2],
    type: extra.type || 'core', days: extra.days || [],
    ...(extra.tag ? { tag: extra.tag } : {}),
    ...(extra.childId ? { childId: extra.childId } : {})
  }));
}

export function getSpiritRoutines(mindMode, lang = detectLang()) {
  const p = PRESET_COPY[lang] || PRESET_COPY.ko;
  return mapList(mindMode === 'mind' ? p.sMind : p.sFaith, 'spirit', { prefix: 's', tag: 'mind' });
}

export function getDietRoutines(dietMode, ageGroup = '30s', lang = detectLang()) {
  const p = PRESET_COPY[lang] || PRESET_COPY.ko;
  return mapList(dietMode === 'diet' ? p.dDiet : p.dNorm, 'health', { prefix: 'hd', tag: 'diet' });
}

export function buildChildRoutinesForChild(child, mindMode, lang = detectLang()) {
  const p = PRESET_COPY[lang] || PRESET_COPY.ko;
  return p.kidBase.map((x, idx) => ({
    id: `c_${child.id}_${Date.now().toString(36)}_${idx}`,
    tabId: 'life', childId: child.id, area: x[0],
    label: `[${child.name}] ${x[1]}`, sub: x[2],
    type: idx < 2 ? 'core' : 'flex', days: idx < 2 ? [] : [1, 3, 5, 6]
  }));
}

export function buildPresetConfig({ ageGroup = '30s', gender = 'female', hasChildren = false, children = [], dietMode = 'normal', mindMode = 'faith' } = {}, lang = detectLang()) {
  const p = PRESET_COPY[lang] || PRESET_COPY.ko;
  const isTeen = ageGroup === 'teen';
  const finalHasKids = isTeen ? false : Boolean(hasChildren);
  const defKidName = lang === 'ko' ? '첫째' : lang === 'ja' ? '上の子' : lang === 'zh' ? '老大' : lang === 'es' ? 'Hijo 1' : 'Kid 1';
  const finalKids = finalHasKids ? (children.length ? children : [{ id: 'ch1', name: defKidName, stage: 'early' }]) : [];

  const tabs = [
    { id: 'spirit', name: mindMode === 'faith' ? p.tabs.faith : p.tabs.mind },
    { id: 'health', name: p.tabs.health },
    { id: 'study', name: isTeen ? p.tabs.studyTeen : ageGroup === '60p' ? p.tabs.studySr : p.tabs.study },
    { id: 'life', name: finalHasKids ? p.tabs.lifeKids : p.tabs.life },
    { id: 'hobby', name: p.tabs.hobby }
  ];

  const lifeList = finalHasKids
    ? [...mapList(p.lifeFam, 'life', { prefix: 'lf', childId: 'common' }), ...finalKids.flatMap(c => buildChildRoutinesForChild(c, mindMode, lang))]
    : mapList(p.lifeSolo, 'life', { prefix: 'ls' });

  const routines = [
    ...getSpiritRoutines(mindMode, lang),
    ...mapList(p.ex, 'health', { prefix: 'hx' }),
    ...getDietRoutines(dietMode, ageGroup, lang),
    ...mapList(p.st, 'study', { prefix: 'st' }),
    ...lifeList,
    ...mapList(p.hobby, 'hobby', { prefix: 'hb', type: 'flex', days: [1, 3, 5, 6] })
  ];

  return {
    appTitle: t('appTitle', lang),
    appSubtitle: t('appSub', lang),
    ageGroup, gender, hasChildren: finalHasKids, children: finalKids, dietMode, mindMode,
    showReflectionTab: true, onboarded: false,
    memoTitles: { m1: mindMode === 'faith' ? p.m1Faith : p.m1Mind, m2: finalHasKids ? p.m2Kids : p.m2Gen },
    tabs, routines
  };
}

export function buildDefaultPlanning(lang = detectLang()) {
  if (lang === 'ko') {
    return {
      habits: [{ id: 'hb1', title: '아침 기상 후 물 한 잔 + 5분 스트레칭', horizon: 'short', tabId: 'health', note: '익숙해지면 오늘 루틴으로 옮기기', done: false, doneDate: '' }],
      goals: [{ id: 'gl1', title: '한 달에 책 2권 완독하고 핵심 문장 남기기', horizon: 'short', area: '독서', deadline: '이번 분기', status: 'doing', note: '짧은 생각 3줄 기록', doneDate: '' }],
      buckets: [{ id: 'bk1', title: '매일 쌓인 기록으로 나만의 에세이 엮기', category: '창작', note: '감사·생각 메모 모으기', done: false, doneDate: '', reflection: '' }]
    };
  }
  return {
    habits: [{ id: 'hb1', title: 'Morning water + 5-min stretch', horizon: 'short', tabId: 'health', note: 'Promote to daily routine once steady', done: false, doneDate: '' }],
    goals: [{ id: 'gl1', title: 'Finish 2 books this month & note key quotes', horizon: 'short', area: 'Reading', deadline: 'This Quarter', status: 'doing', note: '3 lines of reflection', doneDate: '' }],
    buckets: [{ id: 'bk1', title: 'Turn my daily notes into a personal journal book', category: 'Creative', note: 'Collect gratitude & thoughts', done: false, doneDate: '', reflection: '' }]
  };
}
