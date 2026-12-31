// Lightweight Bilingual Localization (English + Korean) for Global & CrazyGames Release
const LANG_KEY = 'toast_drop_lang_v1';

let currentLang = detectInitialLang();

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ko' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  const nav = (navigator.language || 'en').toLowerCase();
  return nav.startsWith('ko') ? 'ko' : 'en';
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === 'ko' ? 'ko' : 'en';
  try {
    localStorage.setItem(LANG_KEY, currentLang);
  } catch {
    // ignore
  }
  return currentLang;
}

export function toggleLang() {
  return setLang(currentLang === 'ko' ? 'en' : 'ko');
}

export const STRINGS = {
  ko: {
    pageTitle: '토스트 드롭 | Toast Drop',
    badge: '🥪 REAL SANDWICH PUZZLE',
    logoTop: '토스트',
    logoBottom: '드롭',
    subtitle: '빵 사이에 토핑을 쌓아 스페셜 토스트를 완성하세요!',
    ruleVert: '⬆️⬇️ 위·아래 빵',
    ruleVertVal: '최고 점수 (×1.5)',
    ruleHoriz: '⬅️➡️ 좌·우 빵',
    ruleHorizVal: '중간 점수 (×0.8)',
    ruleDiag: '↘️↙️ 대각선 빵',
    ruleDiagVal: '낮은 점수 (×0.5)',
    ruleSpecial: '🌟 <b>황금식빵</b>(점수 ×2) · 💥 <b>소스폭탄</b>(가로줄 폭발) · 🔥 <b>버터 피버</b>(12초 ×2)',
    rulePts: '🥓 베이컨(260) > 🍖 햄(180) > 🧀 치즈(150) > 🍳 계란(120) > 🥬 야채(80)',
    bestLabel: '🏆 최고',
    ptsUnit: '점',
    startStageBtn: (n) => `🏆 STAGE ${n} 도전하기`,
    mapBtn: '🗺️ 100스테이지',
    endlessBtn: '♾️ 무한모드',
    bookBtn: '📖 도감',
    privacy: '개인정보처리방침',

    missionTag: '📋 미션',
    skillBread: '🌟 식빵소환',
    skillClear: '🧹 아랫줄청소',
    skillBook: '📖 도감',
    ctrlRotate: '🔄 회전',
    ctrlRotateHint: '↑ / Z / 클릭',
    ctrlDrop: '⬇️ 낙하',

    guideBadge: '⚡ 3초 만에 배우는 규칙',
    guideTitle: '🥪 빵 + 토핑 + 빵 = 완성!',
    guide1Title: '빵과 빵 사이에 토핑을 끼우세요!',
    guide1Desc: '위·아래(×1.5)가 최고점수! 대각선(×0.5)은 위기탈출용',
    guide2Title: '토핑 조합 & 같은 빵이면 점수 폭발!',
    guide2Desc: '베이컨·치즈·계란·야채를 섞고, 황금식빵·소스폭탄을 노리세요',
    guide3Title: '꾹 눌러서 연속 이동 · 탭해서 회전!',
    guide3Desc: '좌우 버튼은 꾹 누르면 쭉 이동! 화면 탭/↑키로 회전',
    guideStartBtn: '바로 시작하기! 🔥',

    mapTitle: '🗺️ 100 스테이지 월드맵',
    closeBtn: '닫기',
    bookTitle: '📖 토스트 레시피 도감',
    bookSub: '특별한 토스트를 완성해 도감을 채워보세요!',
    unlockedTimes: (n) => `완성 ${n}회`,
    lockedRecipe: '미발견',

    pauseTitle: '⏸️ 일시정지',
    resumeBtn: '▶️ 계속하기',
    restartBtn: '🔄 다시 시작',
    quitBtn: '🚪 게임 종료 (타이틀로)',

    clearTitle: (n) => `STAGE ${n} 클리어!`,
    clearSub: (ch, label) => `${ch} · ${label} 달성!`,
    clearScore: '획득 점수',
    clearToasts: '완성 토스트',
    clearChain: '최고 연쇄',
    adStageBonus: '📺 광고 보고 다음 스테이지 황금식빵 2개 받고 시작!',
    adStageBonusSub: '스타트 보너스 스킬 충전',
    stagesShort: '🗺️ 스테이지',
    nextStageBtn: '다음 스테이지 ➡️',
    shareClearBtn: '📤 내 클리어 기록 공유하기',

    overTitle: '영업 종료!',
    overSub: '토스트가 천장까지 쌓였어요.',
    overScore: '최종 점수',
    overMissions: '미션 달성',
    overBest: '최고 기록',
    adReviveBtn: '📺 광고 보고 아랫줄 3줄 비우고 부활!',
    adReviveSub: '현재 점수 그대로 + 스킬 1개씩 충전 (1판 1회)',
    homeBtn: '타이틀',
    retryBtn: '다시 도전 🔄',
    shareOverBtn: '📤 내 점수 기록 공유하기',

    countUnit: '개',
    timesUnit: '회',
    chainUnit: '연쇄',

    // Blocks
    breadTag: '우유빵',
    wheatTag: '통밀빵',
    garlicTag: '갈릭빵',
    goldTag: '★황금',
    burntTag: '🧱탄빵',
    dirVert: '⬆️⬇️ 세로 토스트',
    dirHoriz: '⬅️➡️ 가로 토스트',
    dirDiagR: '↘️ 대각선 토스트',
    dirDiagL: '↙️ 대각선 토스트',
    lowPtsNote: '(낮은 점수)',

    // Recipes
    recFull: '👑 풀 스페셜 토스트!',
    recGarlic: '🧄 갈릭 치즈베이컨!',
    recWheat: '🌾 웰빙 통밀 토스트!',
    recBaconCheese: '🥓 베이컨 치즈!',
    recHamCheeseEgg: '🍖 햄치즈 에그!',
    recMix3: '🌈 3종 믹스 토스트!',
    recGiant: '🥞 자이언트 타워!',
    recGoldPrefix: '🌟 골든 ',
    recBomb: '💥 소스 폭탄 대폭발!',
    chainPrefix: (c) => `🔥 ${c}연쇄! `,
    comboBanner: (c) => `🔥 ${c}연쇄 COMBO!!`,
    feverBannerTitle: '🔥 버터 피버 타임!',
    feverBannerSub: '12초 동안 점수 ×2배!',
    missionClearTitle: '📋 미션 달성!',
    skillBreadTitle: '🌟 황금식빵 세트 예약!',
    skillBreadSub: 'NEXT 블록 교체',
    skillClearTitle: '🧹 아랫줄 1줄 청소!',
    adSimTag: 'AD · 보상형 광고 시뮬레이션',
    adSimSub: '실제 출시 시 CrazyGames / AdMob 보상형 광고가 재생됩니다.',
    adCountdown: (s) => `${s}초 후 보상 지급`,
    adDone: '보상 지급 완료! 🎉',
    adChargeBread: '🌟 황금식빵 소환 충전 중...',
    adChargeClear: '🧹 아랫줄 청소 스킬 충전 중...',
    adReviveLoading: '아랫줄 3줄 청소 & 부활 준비 중...',
    adNextStageLoading: '🌟 다음 스테이지 황금식빵 2개 지급 중...',
    stagePlayNow: '▶ 도전',
  },

  en: {
    pageTitle: 'Toast Drop | Sandwich Puzzle',
    badge: '🥪 REAL SANDWICH PUZZLE',
    logoTop: 'TOAST',
    logoBottom: 'DROP',
    subtitle: 'Stack toppings between two breads to blast delicious toasts!',
    ruleVert: '⬆️⬇️ Top & Bottom Bread',
    ruleVertVal: 'Best Score (×1.5)',
    ruleHoriz: '⬅️➡️ Left & Right Bread',
    ruleHorizVal: 'Mid Score (×0.8)',
    ruleDiag: '↘️↙️ Diagonal Bread',
    ruleDiagVal: 'Low Score (×0.5)',
    ruleSpecial: '🌟 <b>Gold Bread</b>(×2) · 💥 <b>Sauce Bomb</b>(Row Blast) · 🔥 <b>Butter Fever</b>(12s ×2)',
    rulePts: '🥓 Bacon(260) > 🍖 Ham(180) > 🧀 Cheese(150) > 🍳 Egg(120) > 🥬 Veggie(80)',
    bestLabel: '🏆 BEST',
    ptsUnit: '',
    startStageBtn: (n) => `🏆 PLAY STAGE ${n}`,
    mapBtn: '🗺️ 100 Stages',
    endlessBtn: '♾️ Endless',
    bookBtn: '📖 Recipes',
    privacy: 'Privacy Policy',

    missionTag: '📋 GOAL',
    skillBread: '🌟 Gold Bread',
    skillClear: '🧹 Clear Row',
    skillBook: '📖 Book',
    ctrlRotate: '🔄 Rotate',
    ctrlRotateHint: '↑ / Z / Tap',
    ctrlDrop: '⬇️ Drop',

    guideBadge: '⚡ LEARN IN 3 SECONDS',
    guideTitle: '🥪 Bread + Toppings + Bread!',
    guide1Title: 'Trap toppings between two breads!',
    guide1Desc: 'Vertical (×1.5) scores huge! Diagonal (×0.5) saves you in emergencies',
    guide2Title: 'Mix toppings & match breads for multipliers!',
    guide2Desc: 'Combine Bacon, Cheese, Egg & Veggies + Gold Bread & Sauce Bombs',
    guide3Title: 'Hold arrows to slide · Tap to rotate!',
    guide3Desc: 'Hold ◀/▶ for fast glide, tap board or ↑/Z to rotate, Space to drop',
    guideStartBtn: 'LET\'S COOK! 🔥',

    mapTitle: '🗺️ 100-STAGE WORLD MAP',
    closeBtn: 'Close',
    bookTitle: '📖 TOAST RECIPE BOOK',
    bookSub: 'Discover special toast combinations to fill your book!',
    unlockedTimes: (n) => `Made ×${n}`,
    lockedRecipe: 'Locked',

    pauseTitle: '⏸️ PAUSED',
    resumeBtn: '▶️ Resume',
    restartBtn: '🔄 Restart',
    quitBtn: '🚪 Quit to Title',

    clearTitle: (n) => `STAGE ${n} CLEAR!`,
    clearSub: (ch, label) => `${ch} · ${label} Complete!`,
    clearScore: 'Score',
    clearToasts: 'Toasts Made',
    clearChain: 'Max Chain',
    adStageBonus: '📺 Watch Ad: Start Next Stage with +2 Gold Breads!',
    adStageBonusSub: 'Free starter power-up',
    stagesShort: '🗺️ Stages',
    nextStageBtn: 'Next Stage ➡️',
    shareClearBtn: '📤 Share My Clear Result',

    overTitle: 'KITCHEN CLOSED!',
    overSub: 'Toasts stacked all the way to the ceiling.',
    overScore: 'Final Score',
    overMissions: 'Missions Done',
    overBest: 'Best Score',
    adReviveBtn: '📺 Watch Ad: Clear Bottom 3 Rows & Revive!',
    adReviveSub: 'Keep score + refill skills (1x per run)',
    homeBtn: 'Title',
    retryBtn: 'Try Again 🔄',
    shareOverBtn: '📤 Share My Score',

    countUnit: '',
    timesUnit: '',
    chainUnit: 'x Chain',

    // Blocks
    breadTag: 'MILK',
    wheatTag: 'WHEAT',
    garlicTag: 'GARLIC',
    goldTag: '★GOLD',
    burntTag: '🧱BURNT',
    dirVert: '⬆️⬇️ Vertical Toast',
    dirHoriz: '⬅️➡️ Side Toast',
    dirDiagR: '↘️ Diagonal Toast',
    dirDiagL: '↙️ Diagonal Toast',
    lowPtsNote: '(Low Pts)',

    // Recipes
    recFull: '👑 FULL SPECIAL TOAST!',
    recGarlic: '🧄 GARLIC BACON CHEESE!',
    recWheat: '🌾 HEALTHY WHEAT TOAST!',
    recBaconCheese: '🥓 BACON CHEESE!',
    recHamCheeseEgg: '🍖 HAM CHEESE EGG!',
    recMix3: '🌈 TRIPLE MIX TOAST!',
    recGiant: '🥞 GIANT TOWER!',
    recGoldPrefix: '🌟 GOLDEN ',
    recBomb: '💥 SAUCE BOMB BLAST!',
    chainPrefix: (c) => `🔥 ${c}x CHAIN! `,
    comboBanner: (c) => `🔥 ${c}x CHAIN COMBO!!`,
    feverBannerTitle: '🔥 BUTTER FEVER!',
    feverBannerSub: 'DOUBLE SCORE FOR 12s!',
    missionClearTitle: '📋 MISSION CLEAR!',
    skillBreadTitle: '🌟 GOLD BREAD READY!',
    skillBreadSub: 'NEXT piece upgraded',
    skillClearTitle: '🧹 BOTTOM ROW CLEARED!',
    adSimTag: 'AD · REWARDED AD PREVIEW',
    adSimSub: 'Live CrazyGames / AdMob video ads play here after publishing.',
    adCountdown: (s) => `Reward in ${s}s`,
    adDone: 'Reward Granted! 🎉',
    adChargeBread: '🌟 Refilling Gold Bread Skill...',
    adChargeClear: '🧹 Refilling Clear Row Skill...',
    adReviveLoading: 'Clearing bottom 3 rows & reviving...',
    adNextStageLoading: '🌟 Packing +2 Gold Breads for Next Stage...',
    stagePlayNow: '▶ PLAY',
  },
};

export function t(key, ...args) {
  const dict = STRINGS[currentLang] || STRINGS.en;
  const val = dict[key];
  if (typeof val === 'function') return val(...args);
  return val ?? key;
}
