import { SPRITES, preloadAllSprites } from './sprites.js';
import { sfx } from './audio.js';
import { TOTAL_STAGES, CHAPTERS, getStageConfig, getChapterForStage, getChapterText } from './stages.js';
import { initAds, requestRewardedAd, maybeShowInterstitial, notifyGameplayStart, notifyGameplayStop, notifyHappyTime } from './ads.js';
import { getLang, toggleLang, t } from './i18n.js';

const COLS = 8;
const ROWS = 14;
const BEST_KEY = 'toast_drop_best_v1';
const BOOK_KEY = 'toast_drop_recipes_v1';
const STAGE_KEY = 'toast_drop_stage_v1';
const STARS_KEY = 'toast_drop_stage_stars_v1';
const GUIDE_KEY = 'toast_drop_seen_guide_v1';

function loadStageStars() {
  try {
    return JSON.parse(localStorage.getItem(STARS_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveStageStar(stageNum, stars) {
  const prev = stageStars[stageNum] || 0;
  if (stars > prev) {
    stageStars[stageNum] = stars;
    try {
      localStorage.setItem(STARS_KEY, JSON.stringify(stageStars));
    } catch {
      // ignore
    }
  }
}

function getTotalStars() {
  return Object.values(stageStars).reduce((acc, v) => acc + v, 0);
}

const BLOCK_DEFS = {
  bread:      { name: '우유빵',   tag: '우유빵',  pts: 0,   isBread: true,  bg: '#fff7ed', crust: '#b45309', rim: '#ffffff', outerGlow: '#fb923c', pColor: '#fbbf24' },
  wholewheat: { name: '통밀빵',   tag: '통밀빵',  pts: 0,   isBread: true,  bg: '#e7d3b8', crust: '#5c2d0c', rim: '#fde68a', outerGlow: '#d97706', pColor: '#b45309' },
  garlic:     { name: '갈릭빵',   tag: '갈릭빵',  pts: 0,   isBread: true,  bg: '#fef9c3', crust: '#15803d', rim: '#bbf7d0', outerGlow: '#4ade80', pColor: '#86efac' },
  goldbread:  { name: '황금식빵', tag: '★황금',   pts: 0,   isBread: true,  bg: '#fef08a', crust: '#ca8a04', rim: '#ffffff', outerGlow: '#facc15', pColor: '#fef08a' },
  veggie:     { name: '야채',     pts: 80,  isBread: false, bg: 'rgba(22, 28, 24, 0.74)',    border: 'rgba(74, 222, 128, 0.48)', pColor: '#4ade80' },
  egg:        { name: '계란',     pts: 120, isBread: false, bg: 'rgba(28, 24, 20, 0.74)',    border: 'rgba(234, 179, 8, 0.42)',  pColor: '#fde047' },
  cheese:     { name: '치즈',     pts: 150, isBread: false, bg: 'rgba(28, 23, 18, 0.74)',    border: 'rgba(250, 204, 21, 0.42)', pColor: '#facc15' },
  ham:        { name: '햄',       pts: 180, isBread: false, bg: 'rgba(30, 20, 25, 0.74)',    border: 'rgba(244, 114, 182, 0.48)', pColor: '#f472b6' },
  bacon:      { name: '베이컨',   pts: 260, isBread: false, bg: 'rgba(32, 18, 18, 0.74)',    border: 'rgba(239, 68, 68, 0.55)',  pColor: '#f87171' },
  saucebomb:  { name: '소스폭탄', pts: 320, isBread: false, bg: 'rgba(67, 20, 7, 0.85)',     border: '#fb923c', outerGlow: '#ef4444', pColor: '#fb923c' },
  burnt:      { name: '탄방해',   pts: 0,   isBread: false, isBlocker: true, bg: '#1c1917', border: '#57534e', pColor: '#78716c' },
};

const DIRECTIONS = [
  { dr: 1, dc: 0,  type: 'vertical',   mult: 1.5, label: '⬆️⬇️ 세로 토스트' },
  { dr: 0, dc: 1,  type: 'horizontal', mult: 0.8, label: '⬅️➡️ 가로 토스트' },
  { dr: 1, dc: 1,  type: 'diagonal',   mult: 0.5, label: '↘️ 대각선 토스트' },
  { dr: 1, dc: -1, type: 'diagonal',   mult: 0.5, label: '↙️ 대각선 토스트' },
];

const RECIPE_CATALOG = [
  { id: 'full_special', name: { ko: '👑 풀 스페셜 토스트', en: '👑 Full Special Toast' }, desc: { ko: '계란+야채+햄/베이컨+치즈 4종 조합 (×2.5)', en: 'Egg + Veggie + Ham/Bacon + Cheese (×2.5)' } },
  { id: 'bacon_cheese', name: { ko: '🥓 베이컨 치즈 토스트', en: '🥓 Bacon Cheese Toast' }, desc: { ko: '베이컨 + 치즈 조합 완성 (×1.8)', en: 'Bacon + Cheese combo (×1.8)' } },
  { id: 'ham_cheese_egg', name: { ko: '🍖 햄치즈 에그 토스트', en: '🍖 Ham Cheese Egg' }, desc: { ko: '계란 + 햄 + 치즈 조합 완성 (×1.7)', en: 'Egg + Ham + Cheese combo (×1.7)' } },
  { id: 'giant_tower', name: { ko: '🥞 자이언트 타워', en: '🥞 Giant Tower' }, desc: { ko: '빵 사이에 속재료 4칸 이상 쌓기 (×1.5)', en: 'Stack 4+ fillings between breads (×1.5)' } },
  { id: 'golden_toast', name: { ko: '🌟 골든 버터 토스트', en: '🌟 Golden Butter Toast' }, desc: { ko: '황금 식빵으로 토스트 완성 (×2.0)', en: 'Complete any toast with Gold Bread (×2.0)' } },
  { id: 'sauce_bomb', name: { ko: '💥 소스 폭탄 토스트', en: '💥 Sauce Bomb Blast' }, desc: { ko: '소스 폭탄을 끼워 가로줄 폭발!', en: 'Sandwich a Sauce Bomb to blast the row!' } },
];

const MISSION_POOL = [
  { text: { ko: '⬆️⬇️ 세로 토스트 완성하기', en: '⬆️⬇️ Make a Vertical Toast' }, reward: 800, check: (ev) => ev.dirType === 'vertical' },
  { text: { ko: '🥓 베이컨 들어간 토스트 완성', en: '🥓 Make a Bacon Toast' }, reward: 1000, check: (ev) => ev.fillings.includes('bacon') },
  { text: { ko: '🧀 치즈 + 🍳 계란 토스트 완성', en: '🧀 Cheese + 🍳 Egg Toast' }, reward: 950, check: (ev) => ev.fillings.includes('cheese') && ev.fillings.includes('egg') },
  { text: { ko: '속재료 3칸 이상 두꺼운 토스트!', en: 'Stack 3+ Fillings in One Toast!' }, reward: 1200, check: (ev) => ev.fillings.length >= 3 },
  { text: { ko: '🍖 햄 포함 세로 토스트 완성', en: '🍖 Vertical Ham Toast' }, reward: 1000, check: (ev) => ev.dirType === 'vertical' && ev.fillings.includes('ham') },
  { text: { ko: '🔥 2연쇄 이상 콤보 달성', en: '🔥 Trigger a 2x Chain Combo' }, reward: 1500, check: (ev) => ev.chain >= 2 },
  { text: { ko: '🌈 서로 다른 토핑 3종 토스트', en: '🌈 Mix 3 Different Toppings' }, reward: 1300, check: (ev) => new Set(ev.fillings).size >= 3 },
];

const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');
const ctx = canvas.getContext('2d');

const loadedImgs = {};
let unlockedRecipes = loadRecipes();
let stageStars = loadStageStars();
let activeMapChapter = 1;

function loadRecipes() {
  try {
    return JSON.parse(localStorage.getItem(BOOK_KEY) || '{}');
  } catch {
    return {};
  }
}

function unlockRecipe(recipeId) {
  const isNew = !unlockedRecipes[recipeId];
  unlockedRecipes[recipeId] = (unlockedRecipes[recipeId] || 0) + 1;
  try {
    localStorage.setItem(BOOK_KEY, JSON.stringify(unlockedRecipes));
  } catch {
    // ignore
  }
  return isNew;
}

const state = {
  running: false,
  paused: false,
  resolving: false,
  grid: [],
  current: null,
  nextPair: null,
  holdPair: null,
  holdUsedThisTurn: false,

  score: 0,
  displayScore: 0,
  best: Number(localStorage.getItem(BEST_KEY) || 0),
  mode: 'stage', // 'stage' | 'endless'
  savedStage: Number(localStorage.getItem(STAGE_KEY) || 1),
  stageNum: 1,
  stageCfg: null,
  stageTimeLeft: 0,
  verticalCount: 0,
  baconOrGoldCount: 0,
  nextStageBonusBread: 0,

  toasts: 0,
  level: 1,
  maxChain: 1,
  missionsCleared: 0,
  currentMission: null,

  fever: 0,          // 0..100
  feverActive: false,
  feverTimeLeft: 0,  // seconds
  rushCombo: 0,      // Back-to-back speed rush counter!
  rushTimer: 0,      // 5.5s window to keep speed rush alive
  inDanger: false,   // True when blocks stack within top 4 rows
  steamPuffs: [],    // Rising hot griddle steam particles

  skillBread: 1,
  skillClear: 1,
  revivedUsed: false,

  dropAccum: 0,
  flashCells: [],
  flashLines: [],
  particles: [],
  clampAnims: [],    // Active sandwich clamp animations: { cells, midR, midC, type, t, dur, isSpecial }
  shockwaves: [],    // Expanding impact rings: { x, y, r, maxR, color, alpha, lw }
  dropTrails: [],    // Blazing hard-drop motion trails: { c, r1, r2, color, alpha }
  rays: [],          // Radiant starburst rays on clears
  flyingIcons: [],   // Celebratory food emojis arcing across the griddle
  popToasts: [],     // Completed toast bursts flying up: { x, y, vy, scale, alpha, rot }
  squishMap: {},     // 'r,c' -> elapsed seconds (0..0.18) for landing jelly squish
  boardFlash: 0,     // 0..1 screen flash on big clear
  animClock: 0,      // continuous shader/shimmer clock
};

let lastTs = 0;
let rafId = null;

// ==================== HELPERS ====================
function showScreen(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $(`screen-${name}`).classList.add('active');
}

function openModal(id) { $(id).classList.remove('hidden'); }
function closeModal(id) { $(id).classList.add('hidden'); }

function isBreadId(id) {
  return Boolean(BLOCK_DEFS[id]?.isBread);
}

function randomBreadId() {
  const r = Math.random();
  if (r < 0.52) return 'bread';
  if (r < 0.78) return 'wholewheat';
  return 'garlic';
}

function triggerShake(heavy = false) {
  const frame = $('board-frame');
  frame.classList.remove('shake', 'shake-heavy', 'zoom-punch');
  void frame.offsetWidth;
  frame.classList.add(heavy ? 'shake-heavy' : 'shake');
}

function triggerZoomPunch() {
  const frame = $('board-frame');
  frame.classList.remove('zoom-punch');
  void frame.offsetWidth;
  frame.classList.add('zoom-punch');
}

function spawnSteam(r, c, count = 4) {
  const cw = canvas.clientWidth / COLS;
  const ch = canvas.clientHeight / ROWS;
  for (let i = 0; i < count; i++) {
    state.steamPuffs.push({
      x: (c + 0.2 + Math.random() * 0.6) * cw,
      y: (r + 0.3) * ch,
      vx: (Math.random() - 0.5) * 18,
      vy: -32 - Math.random() * 28,
      r: 5 + Math.random() * 7,
      alpha: 0.42,
    });
  }
}

function checkDangerState() {
  let high = false;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < COLS; c++) {
      if (state.grid[r]?.[c] !== null) { high = true; break; }
    }
    if (high) break;
  }
  state.inDanger = high;
  $('board-frame').classList.toggle('danger-glow', high && !state.feverActive);
  $('danger-badge').classList.toggle('hidden', !high);
}

function spawnBigBanner(text) {
  const layer = $('fx-layer');
  const el = document.createElement('div');
  el.className = 'big-banner';
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1080);
}

function randomBlockId(forceBreadBias = false) {
  const r = Math.random();
  const goldChance = state.feverActive ? 0.14 : 0.045;
  const bombChance = 0.038;

  if (r < goldChance) return 'goldbread';
  if (r < goldChance + bombChance) return 'saucebomb';
  if (forceBreadBias && Math.random() < 0.48) return randomBreadId();

  const r2 = Math.random();
  if (r2 < 0.31) return randomBreadId();
  if (r2 < 0.48) return 'veggie';
  if (r2 < 0.65) return 'egg';
  if (r2 < 0.79) return 'cheese';
  if (r2 < 0.90) return 'ham';
  return 'bacon';
}

function createPair() {
  let breads = 0;
  let fillings = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = state.grid[r]?.[c];
      if (isBreadId(v)) breads++;
      else if (v) fillings++;
    }
  }
  const needBread = fillings >= 7 && breads < 2;
  return { a: randomBlockId(needBread), b: randomBlockId(false) };
}

function getPieceCells(piece) {
  const offsets = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];
  const [dr, dc] = offsets[piece.rot];
  return [
    { r: piece.r, c: piece.c, id: piece.a },
    { r: piece.r + dr, c: piece.c + dc, id: piece.b },
  ];
}

function canPlace(piece) {
  for (const cell of getPieceCells(piece)) {
    if (cell.c < 0 || cell.c >= COLS || cell.r >= ROWS) return false;
    if (cell.r >= 0 && state.grid[cell.r][cell.c] !== null) return false;
  }
  return true;
}

function spawnFloatScore(title, ptsText, gridR, gridC, extraClass = '') {
  const layer = $('fx-layer');
  const el = document.createElement('div');
  el.className = `float-score ${extraClass}`;
  el.style.left = `${Math.max(22, Math.min(78, ((gridC + 0.5) / COLS) * 100))}%`;
  el.style.top = `${Math.max(10, Math.min(82, ((gridR + 0.5) / ROWS) * 100))}%`;
  el.innerHTML = `<span class="fs-title">${title}</span>${ptsText ? `<span class="fs-pts">${ptsText}</span>` : ''}`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1280);
}

function spawnParticlesAt(r, c, color, count = 14, burstPower = 1.0) {
  const cw = canvas.clientWidth / COLS;
  const ch = canvas.clientHeight / ROWS;
  const cx = (c + 0.5) * cw;
  const cy = (r + 0.5) * ch;
  const shapes = ['circle', 'star', 'confetti'];

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (60 + Math.random() * 190) * burstPower;
    state.particles.push({
      x: cx + (Math.random() - 0.5) * cw * 0.4,
      y: cy + (Math.random() - 0.5) * ch * 0.4,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 70 * burstPower,
      size: 3.5 + Math.random() * 5.5,
      color: Math.random() < 0.25 ? '#fef08a' : color,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 14,
      life: 0.65 + Math.random() * 0.4,
      maxLife: 1.05,
    });
  }
}

function spawnShockwave(gridR, gridC, color, maxRadius = 110) {
  const cw = canvas.clientWidth / COLS;
  const ch = canvas.clientHeight / ROWS;
  state.shockwaves.push({
    x: (gridC + 0.5) * cw,
    y: (gridR + 0.5) * ch,
    r: 10,
    maxR: maxRadius,
    color,
    alpha: 0.95,
    lw: 7,
  });
}

function spawnPopToast(gridR, gridC, isSpecial = false) {
  const cw = canvas.clientWidth / COLS;
  const ch = canvas.clientHeight / ROWS;
  state.popToasts.push({
    x: (gridC + 0.5) * cw,
    y: (gridR + 0.5) * ch,
    vy: -95,
    scale: isSpecial ? 1.35 : 1.05,
    alpha: 1,
    rot: (Math.random() - 0.5) * 0.35,
    isSpecial,
  });
}

// ==================== MISSIONS & FEVER ====================
function pickNextMission() {
  const pool = MISSION_POOL.filter((m) => m !== state.currentMission);
  state.currentMission = pool[Math.floor(Math.random() * pool.length)];
  renderMissionBar();
}

function renderMissionBar() {
  if (!state.currentMission) return;
  const lang = getLang();
  $('mission-text').textContent = state.currentMission.text[lang] || state.currentMission.text.en;
  $('mission-reward').textContent = `+${state.currentMission.reward}`;
}

function addFever(amount) {
  if (state.feverActive) return;
  state.fever = Math.min(100, state.fever + amount);
  if (state.fever >= 100) {
    state.feverActive = true;
    state.feverTimeLeft = 12.0;
    $('board-frame').classList.add('fever-glow');
    $('fever-label').classList.add('active');
    $('fever-fill').classList.add('active');
    sfx.playRushBell();
    sfx.startBgm(true);
    notifyHappyTime();
    triggerShake(true);
    spawnFloatScore(t('feverBannerTitle'), t('feverBannerSub'), 4.5, 3.5, 'fever');
  }
  renderFeverBar();
}

function renderFeverBar() {
  const fill = $('fever-fill');
  const pctEl = $('fever-pct');
  const label = $('fever-label');
  if (state.feverActive) {
    const pct = Math.max(0, (state.feverTimeLeft / 12) * 100);
    fill.style.width = `${pct}%`;
    pctEl.textContent = `${Math.ceil(state.feverTimeLeft)}s`;
    label.textContent = '🔥 FEVER ×2!';
  } else {
    fill.style.width = `${state.fever}%`;
    pctEl.textContent = `${Math.round(state.fever)}%`;
    label.textContent = '🔥 FEVER';
  }
}

function applyLanguageToUI() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = t('pageTitle');

  $('btn-lang-toggle').textContent = lang === 'ko' ? '🌐 English' : '🌐 한국어';
  $('ui-badge').textContent = t('badge');
  $('ui-logo-top').textContent = t('logoTop');
  $('ui-logo-bottom').textContent = t('logoBottom');
  $('ui-subtitle').textContent = t('subtitle');
  $('ui-rule-vert').textContent = t('ruleVert');
  $('ui-rule-vert-val').textContent = t('ruleVertVal');
  $('ui-rule-horiz').textContent = t('ruleHoriz');
  $('ui-rule-horiz-val').textContent = t('ruleHorizVal');
  $('ui-rule-diag').textContent = t('ruleDiag');
  $('ui-rule-diag-val').textContent = t('ruleDiagVal');
  $('ui-rule-special').innerHTML = t('ruleSpecial');
  $('ui-rule-pts').textContent = t('rulePts');
  $('ui-best-lbl').textContent = t('bestLabel');
  $('ui-pts-unit').textContent = t('ptsUnit');
  $('btn-open-map-title').textContent = t('mapBtn');
  $('btn-start').textContent = t('endlessBtn');
  $('btn-open-book-title').textContent = t('bookBtn');
  $('ui-privacy-link').textContent = t('privacy');

  document.querySelector('.mission-tag').textContent = t('missionTag');
  $('skill-bread').querySelector('span').textContent = t('skillBread');
  $('skill-clear').querySelector('span').textContent = t('skillClear');
  $('btn-open-book-game').querySelector('span').textContent = t('skillBook');
  $('ctrl-rotate').innerHTML = `${t('ctrlRotate')}<small>${t('ctrlRotateHint')}</small>`;
  $('ctrl-drop').innerHTML = `${t('ctrlDrop')}<small>Space</small>`;

  const guideCard = document.querySelector('.guide-card');
  guideCard.querySelector('.badge').textContent = t('guideBadge');
  guideCard.querySelector('h2').textContent = t('guideTitle');
  const gSteps = guideCard.querySelectorAll('.guide-step');
  gSteps[0].querySelector('strong').textContent = t('guide1Title');
  gSteps[0].querySelector('small').textContent = t('guide1Desc');
  gSteps[1].querySelector('strong').textContent = t('guide2Title');
  gSteps[1].querySelector('small').textContent = t('guide2Desc');
  gSteps[2].querySelector('strong').textContent = t('guide3Title');
  gSteps[2].querySelector('small').textContent = t('guide3Desc');
  $('btn-close-guide').textContent = t('guideStartBtn');

  document.querySelector('#modal-map h2').textContent = t('mapTitle');
  $('btn-close-map').textContent = t('closeBtn');
  document.querySelector('#modal-book h2').textContent = t('bookTitle');
  document.querySelector('#modal-book .over-sub').textContent = t('bookSub');
  $('btn-close-book').textContent = t('closeBtn');

  document.querySelector('#modal-pause h2').textContent = t('pauseTitle');
  $('btn-resume').textContent = t('resumeBtn');
  $('btn-restart-pause').textContent = t('restartBtn');
  $('btn-home-pause').textContent = t('quitBtn');

  $('btn-ad-stage-bonus').querySelector('span').textContent = t('adStageBonus');
  $('btn-ad-stage-bonus').querySelector('small').textContent = t('adStageBonusSub');
  $('btn-open-map-clear').textContent = t('stagesShort');
  $('btn-next-stage').textContent = t('nextStageBtn');
  $('btn-share-clear').textContent = t('shareClearBtn');

  document.querySelector('#modal-gameover h2').textContent = t('overTitle');
  document.querySelector('#modal-gameover .over-sub').textContent = t('overSub');
  $('btn-ad-revive').querySelector('span').textContent = t('adReviveBtn');
  $('btn-ad-revive').querySelector('small').textContent = t('adReviveSub');
  $('btn-home-over').textContent = t('homeBtn');
  $('btn-retry').textContent = t('retryBtn');
  $('btn-share-over').textContent = t('shareOverBtn');

  document.querySelector('#modal-ad-sim .ad-tag').textContent = t('adSimTag');
  document.querySelector('#modal-ad-sim .over-sub').textContent = t('adSimSub');

  updateTitleStats();
  if (state.currentMission) renderMissionBar();
  if (state.mode === 'stage' && state.stageCfg) {
    state.stageCfg = getStageConfig(state.stageNum);
    renderStageBar();
  }
}

// ==================== UI, 100-STAGE MAP & RECIPE BOOK ====================
function updateTitleStats() {
  $('title-best').textContent = state.best.toLocaleString();
  $('title-stars').textContent = `${getTotalStars()}/${TOTAL_STAGES * 3}`;
  const stNum = Math.min(TOTAL_STAGES, state.savedStage);
  $('btn-start-stage').textContent = t('startStageBtn', stNum);
  const count = Object.keys(unlockedRecipes).length;
  $('title-recipes').textContent = `${count}/${RECIPE_CATALOG.length}`;
}

function openStageMap() {
  activeMapChapter = getChapterForStage(Math.min(TOTAL_STAGES, state.savedStage)).id;
  renderStageMap();
  openModal('modal-map');
}

function renderStageMap() {
  $('map-total-stars').textContent = getTotalStars();

  const tabs = $('chapter-tabs');
  tabs.innerHTML = '';
  for (const ch of CHAPTERS) {
    const btn = document.createElement('button');
    btn.className = `chapter-tab ${ch.id === activeMapChapter ? 'active' : ''}`;
    btn.textContent = `Ch.${ch.id}`;
    btn.addEventListener('click', () => {
      activeMapChapter = ch.id;
      renderStageMap();
    });
    tabs.appendChild(btn);
  }

  const ch = CHAPTERS.find((c) => c.id === activeMapChapter) || CHAPTERS[0];
  const chTxt = getChapterText(ch);
  $('chapter-info').innerHTML = `<strong>${chTxt.name} (STAGE ${ch.range[0]}~${ch.range[1]})</strong><small>${chTxt.desc}</small>`;

  const grid = $('stage-grid');
  grid.innerHTML = '';
  for (let s = ch.range[0]; s <= ch.range[1]; s++) {
    const stars = stageStars[s] || 0;
    const unlocked = s <= state.savedStage;
    const isCurrent = s === state.savedStage;
    const isBoss = s % 5 === 0;

    const btn = document.createElement('button');
    btn.className = `stage-node ${isBoss ? 'boss' : ''} ${stars > 0 ? 'cleared' : ''} ${isCurrent ? 'current' : ''} ${!unlocked ? 'locked' : ''}`;
    btn.innerHTML = `
      <span class="stage-node-num">${isBoss ? '👑' : ''}${s}</span>
      <span class="stage-node-stars">${!unlocked ? '🔒' : stars > 0 ? '⭐'.repeat(stars) : isCurrent ? t('stagePlayNow') : '☆☆☆'}</span>
    `;
    if (unlocked) {
      btn.addEventListener('click', () => {
        closeModal('modal-map');
        startGame('stage', s);
      });
    }
    grid.appendChild(btn);
  }
}

function getStageProgress() {
  if (!state.stageCfg) return { cur: 0, target: 1, pct: 0 };
  const c = state.stageCfg;
  const cur =
    c.goalType === 'toasts' ? state.toasts :
    c.goalType === 'vertical' ? state.verticalCount :
    c.goalType === 'bacon_or_gold' ? state.baconOrGoldCount :
    state.score;
  return { cur, target: c.target, pct: Math.min(100, (cur / c.target) * 100) };
}

function renderStageBar() {
  const bar = $('stage-goal-bar');
  if (state.mode !== 'stage' || !state.stageCfg) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  const prog = getStageProgress();
  const chip = $('hud-stage-chip');
  chip.textContent = `${state.stageCfg.isBoss ? '👑' : ''}ST.${state.stageNum}`;
  chip.classList.toggle('boss', state.stageCfg.isBoss);
  $('hud-stage-goal').textContent = `${state.stageCfg.label} (${Math.min(prog.cur, prog.target).toLocaleString()}/${prog.target.toLocaleString()})`;
  $('stage-mini-fill').style.width = `${prog.pct}%`;

  const timerEl = $('hud-stage-timer');
  if (state.stageCfg.timeLimit > 0) {
    timerEl.classList.remove('hidden');
    timerEl.textContent = `⏱️${Math.ceil(state.stageTimeLeft)}s`;
  } else {
    timerEl.classList.add('hidden');
  }
}

function renderMiniPreview(el, pair) {
  el.innerHTML = '';
  if (!pair) {
    el.innerHTML = '<span>-</span>';
    return;
  }
  [pair.b, pair.a].forEach((id) => {
    if (SPRITES[id]) {
      const img = document.createElement('img');
      img.src = SPRITES[id];
      img.alt = BLOCK_DEFS[id].name;
      el.appendChild(img);
    }
  });
}

function updateHud() {
  $('hud-score').textContent = Math.round(state.displayScore).toLocaleString();
  $('hud-level').textContent = state.level;
  $('hud-toasts').textContent = `${state.toasts}🥪`;
  renderStageBar();
  renderMiniPreview($('next-preview'), state.nextPair);
  renderMiniPreview($('hold-preview'), state.holdPair);
  $('btn-hold').classList.toggle('used', state.holdUsedThisTurn);

  // Skills
  const bBtn = $('skill-bread');
  const cBtn = $('skill-clear');
  $('skill-bread-cnt').textContent = state.skillBread > 0 ? state.skillBread : '📺AD';
  $('skill-clear-cnt').textContent = state.skillClear > 0 ? state.skillClear : '📺AD';
  bBtn.classList.toggle('empty', state.skillBread <= 0);
  cBtn.classList.toggle('empty', state.skillClear <= 0);

  $('hud-book-cnt').textContent = `${Object.keys(unlockedRecipes).length}/${RECIPE_CATALOG.length}`;
}

function openRecipeBook() {
  if (state.running) {
    state.paused = true;
    notifyGameplayStop();
  }
  const lang = getLang();
  const list = $('recipe-list');
  list.innerHTML = '';
  for (const r of RECIPE_CATALOG) {
    const cnt = unlockedRecipes[r.id] || 0;
    const item = document.createElement('div');
    item.className = `recipe-item ${cnt > 0 ? 'unlocked' : ''}`;
    item.innerHTML = `
      <div>
        <strong>${r.name[lang] || r.name.en}</strong>
        <small>${r.desc[lang] || r.desc.en}</small>
      </div>
      <span class="recipe-badge">${cnt > 0 ? t('unlockedTimes', cnt) : t('lockedRecipe')}</span>
    `;
    list.appendChild(item);
  }
  openModal('modal-book');
}

// ==================== GAME LIFECYCLE ====================
function startGame(mode = state.mode, specificStage = null) {
  sfx.init();
  closeModal('modal-pause');
  closeModal('modal-gameover');
  closeModal('modal-stage-clear');
  closeModal('modal-book');
  closeModal('modal-map');
  showScreen('game');

  state.mode = mode;
  state.stageNum = specificStage || Math.min(TOTAL_STAGES, state.savedStage);
  state.stageCfg = mode === 'stage' ? getStageConfig(state.stageNum) : null;
  state.stageTimeLeft = state.stageCfg?.timeLimit || 0;
  state.verticalCount = 0;
  state.baconOrGoldCount = 0;

  state.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

  // Spawn burnt blocker obstacles at bottom for stages that feature them!
  if (state.stageCfg && state.stageCfg.burntBlocks > 0) {
    let placed = 0;
    let attempts = 0;
    while (placed < state.stageCfg.burntBlocks && attempts < 80) {
      attempts++;
      const c = Math.floor(Math.random() * COLS);
      const r = ROWS - 1 - Math.floor(Math.random() * 2);
      if (state.grid[r][c] === null) {
        state.grid[r][c] = 'burnt';
        placed++;
      }
    }
    applyGravityImmediate(false);
  }

  state.score = 0;
  state.displayScore = 0;
  state.toasts = 0;
  state.level = state.stageCfg ? state.stageCfg.startLevel : 1;
  state.maxChain = 1;
  state.missionsCleared = 0;
  state.holdPair = null;
  state.holdUsedThisTurn = false;
  state.fever = 0;
  state.feverActive = false;
  state.feverTimeLeft = 0;
  state.rushCombo = 0;
  state.rushTimer = 0;
  state.inDanger = false;
  state.steamPuffs = [];
  $('rush-badge').classList.add('hidden');
  $('danger-badge').classList.add('hidden');
  $('board-frame').classList.remove('danger-glow');
  state.skillBread = 1 + state.nextStageBonusBread;
  state.nextStageBonusBread = 0;
  state.skillClear = 1;
  state.revivedUsed = false;

  state.running = true;
  state.paused = false;
  state.resolving = false;
  state.flashCells = [];
  state.flashLines = [];
  state.particles = [];
  state.clampAnims = [];
  state.shockwaves = [];
  state.dropTrails = [];
  state.rays = [];
  state.flyingIcons = [];
  state.popToasts = [];
  state.squishMap = {};
  state.boardFlash = 0;
  state.dropAccum = 0;

  $('board-frame').classList.remove('fever-glow');
  $('fever-label').classList.remove('active');
  $('fever-fill').classList.remove('active');

  pickNextMission();
  renderFeverBar();
  state.nextPair = createPair();
  spawnNextPiece();
  resizeCanvas();
  updateHud();
  sfx.startBgm(false);

  // Show 3-second visual quick guide on very first play
  if (!localStorage.getItem(GUIDE_KEY)) {
    state.paused = true;
    openModal('modal-guide');
  } else {
    notifyGameplayStart();
  }

  lastTs = performance.now();
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
}

async function shareMyResult(isStageClear) {
  const stars = state.stageCfg
    ? (state.score >= state.stageCfg.star3 ? '⭐⭐⭐' : state.score >= state.stageCfg.star2 ? '⭐⭐' : '⭐')
    : '';
  const text = isStageClear
    ? `🥪 [토스트 드롭] STAGE ${state.stageNum} 클리어! ${stars}\n🏆 점수: ${state.score.toLocaleString()}점 | 완성 토스트: ${state.toasts}개 | 최고 ${state.maxChain}연쇄!\n나보다 높이 쌓을 수 있어?`
    : `🥪 [토스트 드롭] 도전 기록!\n🏆 최종 점수: ${state.score.toLocaleString()}점 | 완성 토스트: ${state.toasts}개 | 최고 ${state.maxChain}연쇄!\n빵 사이에 토핑 쌓아봐!`;

  if (navigator.share) {
    try {
      await navigator.share({ title: '토스트 드롭 (Toast Drop)', text, url: location.href });
      return;
    } catch {
      // user cancelled or unsupported -> fallback to clipboard
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${location.href}`);
    alert('✅ 기록이 복사되었어요! 카톡이나 메신저에 바로 붙여넣어 공유해 보세요.');
  } catch {
    alert(text);
  }
}

function triggerStageClear() {
  state.running = false;
  state.current = null;
  cancelAnimationFrame(rafId);
  sfx.stopBgm();
  notifyGameplayStop();
  notifyHappyTime();
  sfx.playBigClear(4, true);

  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem(BEST_KEY, String(state.best));
  }

  const cfg = state.stageCfg;
  const starCount = state.score >= cfg.star3 ? 3 : state.score >= cfg.star2 ? 2 : 1;
  saveStageStar(state.stageNum, starCount);

  $('clear-stars').textContent = '⭐'.repeat(starCount);
  $('clear-title').textContent = t('clearTitle', state.stageNum);
  $('clear-sub').textContent = t('clearSub', getChapterText(cfg.chapter).name, cfg.label);
  $('clear-score').textContent = state.score.toLocaleString();
  $('clear-toasts').textContent = `${state.toasts}${t('countUnit')}`;
  $('clear-chain').textContent = `${state.maxChain}${t('chainUnit')}`;

  if (state.stageNum >= state.savedStage) {
    state.savedStage = Math.min(TOTAL_STAGES, state.stageNum + 1);
    localStorage.setItem(STAGE_KEY, String(state.savedStage));
  }

  $('btn-ad-stage-bonus').disabled = false;
  $('btn-ad-stage-bonus').classList.remove('hidden');
  openModal('modal-stage-clear');
}

function spawnNextPiece() {
  const pair = state.nextPair;
  state.nextPair = createPair();
  state.holdUsedThisTurn = false;
  const piece = { r: 1, c: Math.floor(COLS / 2) - 1, rot: 0, a: pair.a, b: pair.b };

  if (!canPlace(piece)) {
    triggerGameOver();
    return;
  }
  state.current = piece;
  state.dropAccum = 0;
  updateHud();
}

function triggerGameOver() {
  state.running = false;
  state.current = null;
  cancelAnimationFrame(rafId);
  sfx.stopBgm();
  notifyGameplayStop();
  sfx.playBurn();

  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem(BEST_KEY, String(state.best));
  }

  $('over-score').textContent = state.score.toLocaleString();
  $('over-toasts').textContent = `${state.toasts}${t('countUnit')}`;
  $('over-missions').textContent = `${state.missionsCleared}${t('timesUnit')}`;
  $('over-chain').textContent = `${state.maxChain}${t('chainUnit')}`;
  $('over-best').textContent = state.best.toLocaleString();
  $('btn-ad-revive').classList.toggle('hidden', state.revivedUsed);

  openModal('modal-gameover');
}

function loop(ts) {
  if (!state.running) return;
  const dt = Math.min(0.1, (ts - lastTs) / 1000);
  lastTs = ts;

  if (!state.paused) {
    state.animClock += dt;

    // Smooth rolling arcade score display
    if (state.displayScore < state.score) {
      const diff = state.score - state.displayScore;
      state.displayScore = Math.min(state.score, state.displayScore + Math.max(15, diff * dt * 11));
      $('hud-score').textContent = Math.round(state.displayScore).toLocaleString();
    }

    // Update landing jelly squish map
    for (const key of Object.keys(state.squishMap)) {
      state.squishMap[key] += dt;
      if (state.squishMap[key] >= 0.19) delete state.squishMap[key];
    }

    // Stage Time-Attack countdown
    if (state.mode === 'stage' && state.stageCfg?.timeLimit > 0 && !state.resolving) {
      state.stageTimeLeft -= dt;
      if (state.stageTimeLeft <= 0) {
        state.stageTimeLeft = 0;
        renderStageBar();
        triggerGameOver();
        return;
      }
      renderStageBar();
    }

    // Update Speed Rush back-to-back combo timer
    if (state.rushTimer > 0) {
      state.rushTimer -= dt;
      if (state.rushTimer <= 0) {
        state.rushCombo = 0;
        $('rush-badge').classList.add('hidden');
      } else if (state.rushCombo >= 2) {
        $('rush-badge').classList.remove('hidden');
        $('rush-badge').textContent = `🔥 ${state.rushCombo}x RUSH (${state.rushTimer.toFixed(1)}s)`;
      }
    }

    // Update rising hot griddle steam puffs
    for (let i = state.steamPuffs.length - 1; i >= 0; i--) {
      const sp = state.steamPuffs[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.r += dt * 14;
      sp.alpha -= dt * 0.45;
      if (sp.alpha <= 0) state.steamPuffs.splice(i, 1);
    }

    // Update Fever timer
    if (state.feverActive) {
      state.feverTimeLeft -= dt;
      if (state.feverTimeLeft <= 0) {
        state.feverActive = false;
        state.fever = 0;
        state.feverTimeLeft = 0;
        $('board-frame').classList.remove('fever-glow');
        $('fever-label').classList.remove('active');
        $('fever-fill').classList.remove('active');
        sfx.startBgm(false);
      }
      renderFeverBar();
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 380 * dt;
      p.rot += p.vrot * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Update sandwich clamp animations
    for (let i = state.clampAnims.length - 1; i >= 0; i--) {
      const a = state.clampAnims[i];
      a.t += dt;
      if (a.t >= a.dur) state.clampAnims.splice(i, 1);
    }

    // Update shockwaves, drop trails, starburst rays & flying food icons
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 11);
      sw.alpha -= dt * 2.3;
      sw.lw = Math.max(1, sw.lw - dt * 12);
      if (sw.alpha <= 0) state.shockwaves.splice(i, 1);
    }
    for (let i = state.dropTrails.length - 1; i >= 0; i--) {
      state.dropTrails[i].alpha -= dt * 4.2;
      if (state.dropTrails[i].alpha <= 0) state.dropTrails.splice(i, 1);
    }
    for (let i = state.rays.length - 1; i >= 0; i--) {
      const ray = state.rays[i];
      ray.alpha -= dt * 3.0;
      ray.len += dt * 90;
      ray.rot += dt * 1.8;
      if (ray.alpha <= 0) state.rays.splice(i, 1);
    }
    for (let i = state.flyingIcons.length - 1; i >= 0; i--) {
      const fi = state.flyingIcons[i];
      fi.life -= dt;
      fi.x += fi.vx * dt;
      fi.y += fi.vy * dt;
      fi.vy += 420 * dt;
      fi.rot += fi.vrot * dt;
      if (fi.life <= 0) state.flyingIcons.splice(i, 1);
    }

    // Update flying completed toast popups
    for (let i = state.popToasts.length - 1; i >= 0; i--) {
      const pt = state.popToasts[i];
      pt.y += pt.vy * dt;
      pt.vy *= 0.95;
      pt.alpha -= dt * 1.35;
      pt.scale += dt * 0.45;
      if (pt.alpha <= 0) state.popToasts.splice(i, 1);
    }

    if (state.boardFlash > 0) {
      state.boardFlash = Math.max(0, state.boardFlash - dt * 3.8);
    }

    // Gravity drop (livelier arcade pace!)
    if (!state.resolving && state.current) {
      const dropInterval = Math.max(0.18, 0.68 - (state.level - 1) * 0.055);
      state.dropAccum += dt;
      if (state.dropAccum >= dropInterval) {
        state.dropAccum = 0;
        stepDown();
      }
    }
  }

  draw();
  rafId = requestAnimationFrame(loop);
}

// ==================== PLAYER CONTROLS & SKILLS ====================
function movePiece(dc) {
  if (!state.running || state.paused || state.resolving || !state.current) return;
  const next = { ...state.current, c: state.current.c + dc };
  if (canPlace(next)) {
    state.current = next;
    sfx.playPop(420);
  }
}

function rotatePiece() {
  if (!state.running || state.paused || state.resolving || !state.current) return;
  const nextRot = (state.current.rot + 1) % 4;
  for (const kick of [0, -1, 1]) {
    const candidate = { ...state.current, rot: nextRot, c: state.current.c + kick };
    if (canPlace(candidate)) {
      state.current = candidate;
      sfx.playPop(580);
      return;
    }
  }
}

function holdCurrentPiece() {
  if (!state.running || state.paused || state.resolving || !state.current || state.holdUsedThisTurn) return;
  const curPair = { a: state.current.a, b: state.current.b };
  if (state.holdPair) {
    const swap = state.holdPair;
    state.holdPair = curPair;
    state.current = { r: 1, c: Math.floor(COLS / 2) - 1, rot: 0, a: swap.a, b: swap.b };
  } else {
    state.holdPair = curPair;
    const pair = state.nextPair;
    state.nextPair = createPair();
    state.current = { r: 1, c: Math.floor(COLS / 2) - 1, rot: 0, a: pair.a, b: pair.b };
  }
  state.holdUsedThisTurn = true;
  state.dropAccum = 0;
  sfx.playPop(700);
  updateHud();
}

function useSkillBread() {
  if (!state.running || state.paused || state.resolving) return;
  if (state.skillBread > 0) {
    state.skillBread--;
    state.nextPair = { a: 'bread', b: 'goldbread' };
    sfx.playPerfectDing();
    spawnFloatScore('🌟 황금식빵 세트 예약!', 'NEXT 블록 교체', 3.0, 3.5, 'fever');
    updateHud();
  } else {
    showRewardedAd('🌟 황금식빵 소환 충전 중...', () => {
      state.skillBread = 1;
      updateHud();
    });
  }
}

function useSkillClearBottom() {
  if (!state.running || state.paused || state.resolving) return;
  if (state.skillClear > 0) {
    state.skillClear--;
    for (let c = 0; c < COLS; c++) {
      if (state.grid[ROWS - 1][c]) {
        spawnParticlesAt(ROWS - 1, c, BLOCK_DEFS[state.grid[ROWS - 1][c]].pColor, 8);
      }
      state.grid[ROWS - 1][c] = null;
    }
    applyGravityImmediate();
    triggerShake();
    sfx.playServe(2);
    spawnFloatScore('🧹 아랫줄 1줄 청소!', '+300', ROWS - 1.5, 3.5);
    state.score += 300;
    updateHud();
    resolveSandwiches(1);
  } else {
    showRewardedAd('🧹 아랫줄 청소 스킬 충전 중...', () => {
      state.skillClear = 1;
      updateHud();
    });
  }
}

function stepDown() {
  if (!state.current) return;
  const next = { ...state.current, r: state.current.r + 1 };
  if (canPlace(next)) {
    state.current = next;
  } else {
    lockCurrentPiece();
  }
}

function hardDrop() {
  if (!state.running || state.paused || state.resolving || !state.current) return;
  const startCells = getPieceCells(state.current);
  let dropped = 0;
  while (canPlace({ ...state.current, r: state.current.r + 1 })) {
    state.current.r++;
    dropped++;
  }
  if (dropped >= 2) {
    const endCells = getPieceCells(state.current);
    endCells.forEach((ec, idx) => {
      state.dropTrails.push({
        c: ec.c,
        r1: Math.max(0, startCells[idx].r),
        r2: ec.r,
        color: BLOCK_DEFS[ec.id]?.pColor || '#fde047',
        alpha: 0.85,
      });
      spawnParticlesAt(ec.r, ec.c, BLOCK_DEFS[ec.id]?.pColor || '#fde047', 6, 0.75);
    });
    triggerShake(false);
  }
  sfx.playSizzle();
  lockCurrentPiece();
}

function lockCurrentPiece() {
  const cells = getPieceCells(state.current);
  for (const cell of cells) {
    if (cell.r >= 0 && cell.r < ROWS) {
      state.grid[cell.r][cell.c] = cell.id;
    }
  }
  state.current = null;
  applyGravityImmediate(true);
  cells.forEach((cell) => { if (cell.r >= 0) spawnSteam(cell.r, cell.c, 2); });
  checkDangerState();
  sfx.playLand();
  resolveSandwiches(1);
}

// ==================== GRAVITY & SANDWICH CLEAR ENGINE ====================
function applyGravityImmediate(recordSquish = false) {
  for (let c = 0; c < COLS; c++) {
    let writeR = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (state.grid[r][c] !== null) {
        const val = state.grid[r][c];
        state.grid[r][c] = null;
        state.grid[writeR][c] = val;
        if (recordSquish && writeR >= r) {
          state.squishMap[`${writeR},${c}`] = 0;
        }
        writeR--;
      }
    }
  }
}

function findAllSandwichesOn(grid) {
  const found = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isBreadId(grid[r][c])) continue;

      for (const dir of DIRECTIONS) {
        const fillings = [];
        const cells = [{ r, c, id: grid[r][c] }];
        let nr = r + dir.dr;
        let nc = c + dir.dc;

        while (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
          const val = grid[nr][nc];
          if (val === null || val === 'burnt') break;
          if (isBreadId(val)) {
            if (fillings.length >= 1) {
              cells.push({ r: nr, c: nc, id: val });
              found.push({ dir, cells, fillings });
            }
            break;
          }
          fillings.push(val);
          cells.push({ r: nr, c: nc, id: val });
          nr += dir.dr;
          nc += dir.dc;
        }
      }
    }
  }
  return found;
}

function findAllSandwiches() {
  return findAllSandwichesOn(state.grid);
}

function evaluateSandwich(sw, chain) {
  let baseSum = 0;
  for (const f of sw.fillings) {
    baseSum += BLOCK_DEFS[f]?.pts || 80;
  }

  const u = new Set(sw.fillings);
  const startBread = sw.cells[0].id;
  const endBread = sw.cells[sw.cells.length - 1].id;
  const hasGold = startBread === 'goldbread' || endBread === 'goldbread';
  const sameBreadMatch = startBread === endBread && !hasGold;
  const hasWholewheat = startBread === 'wholewheat' || endBread === 'wholewheat';
  const hasGarlic = startBread === 'garlic' || endBread === 'garlic';
  const hasBomb = sw.fillings.includes('saucebomb');

  let recipeMult = 1.0;
  let title = sw.dir.type === 'vertical' ? t('dirVert') : sw.dir.type === 'horizontal' ? t('dirHoriz') : sw.dir.dc > 0 ? t('dirDiagR') : t('dirDiagL');

  if (u.has('egg') && u.has('veggie') && (u.has('ham') || u.has('bacon')) && u.has('cheese')) {
    recipeMult = 2.5;
    title = t('recFull');
    unlockRecipe('full_special');
  } else if (hasGarlic && (u.has('cheese') || u.has('bacon'))) {
    recipeMult = 2.0;
    title = t('recGarlic');
  } else if (hasWholewheat && u.has('veggie') && u.has('egg')) {
    recipeMult = 1.75;
    title = t('recWheat');
  } else if (u.has('bacon') && u.has('cheese')) {
    recipeMult = 1.8;
    title = t('recBaconCheese');
    unlockRecipe('bacon_cheese');
  } else if (u.has('egg') && u.has('ham') && u.has('cheese')) {
    recipeMult = 1.7;
    title = t('recHamCheeseEgg');
    unlockRecipe('ham_cheese_egg');
  } else if (u.size >= 3) {
    recipeMult = 1.5;
    title = t('recMix3');
  }

  if (sameBreadMatch) {
    recipeMult *= 1.3;
  }

  if (sw.fillings.length >= 4) {
    recipeMult = Math.max(recipeMult, 1.5);
    if (recipeMult === 1.5) title = t('recGiant');
    unlockRecipe('giant_tower');
  }

  if (hasGold) {
    recipeMult *= 2.0;
    title = `${t('recGoldPrefix')}${title}`;
    unlockRecipe('golden_toast');
  }

  if (hasBomb) {
    title = t('recBomb');
    unlockRecipe('sauce_bomb');
  }

  const thickBonus = 1 + (sw.fillings.length - 1) * 0.25;
  const chainMult = 1 + (chain - 1) * 0.5;
  const feverMult = state.feverActive ? 2.0 : 1.0;

  const pts = Math.max(
    50,
    Math.round((baseSum * thickBonus * recipeMult * sw.dir.mult * chainMult * feverMult) / 10) * 10
  );

  if (chain >= 2) {
    title = `${t('chainPrefix', chain)}${title}`;
  } else if (sw.dir.type === 'diagonal' && recipeMult === 1.0) {
    title = `${title} ${t('lowPtsNote')}`;
  }

  return { pts, title, hasBomb, hasGold };
}

function resolveSandwiches(chain) {
  const sandwiches = findAllSandwiches();
  if (sandwiches.length === 0) {
    state.resolving = false;
    // Check Stage Clear condition after all chains settle!
    if (state.mode === 'stage' && state.stageCfg) {
      const prog = getStageProgress();
      if (prog.cur >= prog.target) {
        triggerStageClear();
        return;
      }
    }
    spawnNextPiece();
    return;
  }

  state.resolving = true;
  if (chain > state.maxChain) state.maxChain = chain;

  const toClear = new Set();
  const bombRows = new Set();
  state.flashCells = [];
  state.flashLines = [];

  let missionTriggered = false;
  let isHeavyHit = chain >= 2;
  let bannerText = null;
  const burstCenters = [];

  // Stage 1: Immediate clamp-together whoosh sound + Speed Rush Combo + Clutch Save!
  sfx.playClamp();
  state.rushCombo = state.rushTimer > 0 ? state.rushCombo + 1 : 1;
  state.rushTimer = 5.5;
  if (state.rushCombo >= 2) {
    const rushBonus = state.rushCombo * 250;
    state.score += rushBonus;
    $('rush-badge').classList.remove('hidden');
    $('rush-badge').textContent = `🔥 ${state.rushCombo}x RUSH (${state.rushTimer.toFixed(1)}s)`;
    triggerZoomPunch();
  }
  if (state.inDanger) {
    state.score += 500;
    spawnFloatScore('⚡ CLUTCH SAVE!', '+500', 2.2, 3.5, 'fever');
    triggerZoomPunch();
  }

  for (const sw of sandwiches) {
    const { pts, title, hasBomb, hasGold } = evaluateSandwich(sw, chain);
    state.score += pts;
    state.toasts += 1;
    if (sw.dir.type === 'vertical') state.verticalCount += 1;
    if (hasGold || sw.fillings.includes('bacon')) state.baconOrGoldCount += 1;

    const isSpecial = sw.fillings.length >= 3 || hasBomb || hasGold || title.includes('👑') || title.includes('🥓') || title.includes('🍖');
    if (isSpecial) {
      isHeavyHit = true;
      bannerText = title;
    }

    // Fever gain
    const feverGain = (sw.dir.type === 'vertical' ? 18 : 11) + sw.fillings.length * 4 + (chain - 1) * 12;
    addFever(feverGain);

    // Check VIP Mission
    if (
      !missionTriggered &&
      state.currentMission &&
      state.currentMission.check({ dirType: sw.dir.type, fillings: sw.fillings, chain })
    ) {
      missionTriggered = true;
      const bonus = state.currentMission.reward;
      state.score += bonus;
      state.missionsCleared++;
      addFever(32);
      $('mission-bar').classList.add('complete-flash');
      setTimeout(() => $('mission-bar').classList.remove('complete-flash'), 500);
      spawnFloatScore('📋 미션 달성!', `+${bonus.toLocaleString()}`, 1.8, 3.5, 'fever');
      pickNextMission();
    }

    const first = sw.cells[0];
    const last = sw.cells[sw.cells.length - 1];
    const midR = (first.r + last.r) / 2;
    const midC = (first.c + last.c) / 2;

    const cls = hasBomb || hasGold ? 'fever' : chain >= 2 ? 'chain' : sw.dir.type === 'diagonal' ? 'diag' : '';
    spawnFloatScore(title, `+${pts.toLocaleString()}`, midR, midC, cls);

    // Queue physical sandwich clamp animation!
    state.clampAnims.push({
      cells: sw.cells.map((cell) => ({ r: cell.r, c: cell.c, id: cell.id })),
      midR,
      midC,
      type: sw.dir.type,
      t: 0,
      dur: 0.27,
      isSpecial,
    });

    burstCenters.push({ midR, midC, type: sw.dir.type, isSpecial });

    // Radiant starburst rays + flying food emojis on every sandwich clear!
    const cw = canvas.clientWidth / COLS;
    const ch = canvas.clientHeight / ROWS;
    const bx = (midC + 0.5) * cw;
    const by = (midR + 0.5) * ch;
    state.rays.push({
      x: bx, y: by,
      len: isSpecial ? 78 : 50,
      color: sw.dir.type === 'vertical' ? '#fde047' : '#4ade80',
      alpha: 0.95,
      rot: Math.random() * Math.PI,
    });
    spawnSteam(midR, midC, isSpecial ? 7 : 4);
    if (isSpecial) triggerZoomPunch();
    const icons = isSpecial ? ['🥪', '🥓', '🧀', '🔥', '✨'] : ['🥪', '✨', '🍳'];
    const icCount = isSpecial ? 6 : 3;
    for (let k = 0; k < icCount; k++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 150 + Math.random() * 190;
      state.flyingIcons.push({
        x: bx, y: by,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 45,
        rot: (Math.random() - 0.5) * 0.4, vrot: (Math.random() - 0.5) * 8,
        size: isSpecial ? 22 : 17,
        icon: icons[Math.floor(Math.random() * icons.length)],
        life: 0.85, maxLife: 0.85,
      });
    }

    state.flashLines.push({ r1: first.r, c1: first.c, r2: last.r, c2: last.c, type: sw.dir.type });
    for (const cell of sw.cells) {
      toClear.add(`${cell.r},${cell.c}`);
      state.flashCells.push({ r: cell.r, c: cell.c, type: sw.dir.type });
      if (cell.id === 'saucebomb') bombRows.add(cell.r);
    }
  }

  // Adjacent Burnt Blocker tiles shatter when any neighboring sandwich cell clears!
  const clearedSnapshot = Array.from(toClear);
  const dirs4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const key of clearedSnapshot) {
    const [r, c] = key.split(',').map(Number);
    for (const [dr, dc] of dirs4) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && state.grid[nr][nc] === 'burnt') {
        toClear.add(`${nr},${nc}`);
        state.score += 150;
      }
    }
  }

  // Sauce Bomb detonates full horizontal row!
  for (const br of bombRows) {
    for (let c = 0; c < COLS; c++) {
      if (state.grid[br][c]) {
        toClear.add(`${br},${c}`);
        state.flashCells.push({ r: br, c, type: 'vertical' });
      }
    }
  }

  if (chain >= 2 && !bannerText) {
    bannerText = `🔥 ${chain}연쇄 COMBO!!`;
  }

  state.level = 1 + Math.floor(state.toasts / 6);
  updateHud();

  // Stage 2 (260ms): IMPACT EXPLOSION! Shockwave + Confetti + Pop Toast + Shake + Big Chord!
  setTimeout(() => {
    if (!state.running) return;

    sfx.playBigClear(chain + (bombRows.size > 0 ? 2 : 0), isHeavyHit);
    triggerShake(isHeavyHit);
    state.boardFlash = isHeavyHit ? 0.42 : 0.2;

    if (bannerText) spawnBigBanner(bannerText);

    for (const bc of burstCenters) {
      const waveColor =
        bc.type === 'vertical' ? '#fde047' : bc.type === 'horizontal' ? '#4ade80' : '#60a5fa';
      spawnShockwave(bc.midR, bc.midC, waveColor, bc.isSpecial ? 155 : 95);
      if (bc.isSpecial) {
        spawnShockwave(bc.midR, bc.midC, '#fb923c', 115);
      }
      spawnPopToast(bc.midR, bc.midC, bc.isSpecial);
    }

    for (const key of toClear) {
      const [r, c] = key.split(',').map(Number);
      const id = state.grid[r][c];
      if (id) {
        spawnParticlesAt(r, c, BLOCK_DEFS[id].pColor, isHeavyHit ? 16 : 11, isHeavyHit ? 1.25 : 1.0);
      }
      state.grid[r][c] = null;
    }
    state.flashCells = [];
    state.flashLines = [];
    applyGravityImmediate();

    // Brief beat to enjoy the explosion before chain gravity resolves
    setTimeout(() => {
      if (!state.running) return;
      resolveSandwiches(chain + 1);
    }, 180);
  }, 260);
}

// ==================== PRODUCTION AD INTEGRATION (AdSense H5 / AdMob / Portal SDKs) ====================
function runSimulatedAdModal(title, onComplete) {
  const wasRunning = state.running;
  if (wasRunning) {
    state.paused = true;
    sfx.stopBgm();
  }

  $('ad-sim-title').textContent = title;
  $('ad-bar-fill').style.width = '0%';
  $('ad-timer-text').textContent = '3초 후 보상 지급';
  openModal('modal-ad-sim');

  const start = performance.now();
  const dur = 2400;

  const tick = (now) => {
    const pct = Math.min(100, ((now - start) / dur) * 100);
    $('ad-bar-fill').style.width = `${pct}%`;
    const left = Math.ceil((dur - (now - start)) / 1000);
    $('ad-timer-text').textContent = left > 0 ? `${left}초 후 보상 지급` : '보상 지급 완료! 🎉';

    if (now - start < dur) {
      requestAnimationFrame(tick);
    } else {
      setTimeout(() => {
        closeModal('modal-ad-sim');
        if (wasRunning) {
          state.paused = false;
          sfx.startBgm(state.feverActive);
          lastTs = performance.now();
        }
        sfx.playServe(3);
        onComplete?.();
      }, 200);
    }
  };
  requestAnimationFrame(tick);
}

function showRewardedAd(title, onComplete, placementName = 'reward') {
  const wasRunning = state.running;
  requestRewardedAd({
    name: placementName,
    title,
    onBeforeAd: () => {
      if (wasRunning) state.paused = true;
      sfx.stopBgm();
    },
    onAfterAd: () => {
      if (wasRunning) {
        state.paused = false;
        sfx.startBgm(state.feverActive);
        lastTs = performance.now();
      }
    },
    onReward: () => {
      sfx.playServe(3);
      onComplete?.();
    },
    onSimFallback: runSimulatedAdModal,
  });
}

function reviveViaAd() {
  state.revivedUsed = true;
  closeModal('modal-gameover');
  showRewardedAd('아랫줄 3줄 청소 & 부활 준비 중...', () => {
    for (let r = ROWS - 3; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) state.grid[r][c] = null;
    }
    applyGravityImmediate();
    if (state.mode === 'stage' && state.stageCfg?.timeLimit > 0) {
      state.stageTimeLeft = Math.max(state.stageTimeLeft, 35);
    }
    state.skillBread = Math.max(1, state.skillBread);
    state.skillClear = Math.max(1, state.skillClear);
    state.running = true;
    state.paused = false;
    state.resolving = false;
    spawnNextPiece();
    updateHud();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  });
}

// ==================== CANVAS RENDERING ====================
function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// Draw iconic domed loaf-of-bread (식빵) silhouette path so Bread is 100% unmistakable!
function traceBreadLoafPath(ctx, rx, ry, rw, rh) {
  const domeH = rh * 0.34;
  const shoulderInset = rw * 0.09;
  ctx.beginPath();
  ctx.moveTo(rx + shoulderInset, ry + rh - 3);
  ctx.lineTo(rx + shoulderInset, ry + domeH);
  ctx.bezierCurveTo(
    rx - 1, ry + domeH * 0.85,
    rx, ry + 1,
    rx + rw * 0.34, ry + 1
  );
  ctx.quadraticCurveTo(rx + rw * 0.5, ry - 1, rx + rw * 0.66, ry + 1);
  ctx.bezierCurveTo(
    rx + rw, ry + 1,
    rx + rw + 1, ry + domeH * 0.85,
    rx + rw - shoulderInset, ry + domeH
  );
  ctx.lineTo(rx + rw - shoulderInset, ry + rh - 3);
  ctx.quadraticCurveTo(rx + rw - shoulderInset, ry + rh, rx + rw - shoulderInset - 4, ry + rh);
  ctx.lineTo(rx + shoulderInset + 4, ry + rh);
  ctx.quadraticCurveTo(rx + shoulderInset, ry + rh, rx + shoulderInset, ry + rh - 3);
  ctx.closePath();
}

function drawTileAtXY(x, y, w, h, id, alpha = 1, scaleX = 1, scaleY = scaleX) {
  const def = BLOCK_DEFS[id];
  ctx.save();
  ctx.globalAlpha = alpha;
  if (scaleX !== 1 || scaleY !== 1) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(scaleX, scaleY);
    ctx.translate(-(x + w / 2), -(y + h / 2));
  }

  const pad = def.isBread ? 2 : 2.5;
  const rx = x + pad;
  const ry = y + pad;
  const rw = w - pad * 2;
  const rh = h - pad * 2;

  if (def.isBread) {
    // 1. Bright outer glow halo + Iconic domed 식빵 loaf silhouette!
    if (alpha > 0.5) {
      ctx.shadowColor = def.outerGlow;
      ctx.shadowBlur = id === 'goldbread' ? 13 + Math.sin(state.animClock * 7) * 4 : 7;
    }
    traceBreadLoafPath(ctx, rx, ry, rw, rh);
    ctx.fillStyle = def.bg;
    ctx.fill();
    ctx.shadowBlur = 0;

    // 2. Clip real photorealistic bread texture inside the loaf silhouette
    const img = loadedImgs[id];
    if (img && img.complete) {
      ctx.save();
      traceBreadLoafPath(ctx, rx + 2, ry + 2, rw - 4, rh - 4);
      ctx.clip();
      ctx.drawImage(img, rx + 1, ry + 1, rw - 2, rh - 2);
      ctx.restore();
    }

    // 3. Animated shimmer on Golden Bread
    if (id === 'goldbread' && alpha > 0.5) {
      const sweep = ((state.animClock * 1.4) % 2.2) - 0.5;
      if (sweep >= 0 && sweep <= 1) {
        ctx.save();
        traceBreadLoafPath(ctx, rx, ry, rw, rh);
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.translate(rx + sweep * rw * 1.6 - rw * 0.3, ry);
        ctx.rotate(0.45);
        ctx.fillRect(0, -10, 8, rh + 24);
        ctx.restore();
      }
    }

    // 4. Bold, unmistakable CRUST BORDER (thick bright rim + deep toasted crust stroke!)
    traceBreadLoafPath(ctx, rx, ry, rw, rh);
    ctx.strokeStyle = def.rim;
    ctx.lineWidth = 4.6;
    ctx.stroke();

    traceBreadLoafPath(ctx, rx + 1.2, ry + 1.2, rw - 2.4, rh - 2.4);
    ctx.strokeStyle = def.crust;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // 5. Crisp bread-type pill label at bottom (localized)
    if (alpha > 0.5) {
      const bw = Math.min(rw - 4, 34);
      const bh = 11.5;
      const bx = x + (w - bw) / 2;
      const by = y + h - bh - 1.5;
      const tagMap = { bread: t('breadTag'), wholewheat: t('wheatTag'), garlic: t('garlicTag'), goldbread: t('goldTag') };
      ctx.fillStyle = def.crust;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 7.6px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagMap[id] || def.tag, x + w / 2, by + bh / 2 + 0.5);
    }

    ctx.restore();
    return;
  }

  // ===== BURNT BLOCKER TILE (Crack by clearing adjacent toast!) =====
  if (id === 'burnt') {
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 6);
    ctx.fill();
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crack lines
    ctx.strokeStyle = '#a8a29e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx + 6, ry + 6);
    ctx.lineTo(rx + rw * 0.45, ry + rh * 0.48);
    ctx.lineTo(rx + rw - 6, ry + rh * 0.35);
    ctx.moveTo(rx + rw * 0.45, ry + rh * 0.48);
    ctx.lineTo(rx + rw * 0.62, ry + rh - 6);
    ctx.stroke();

    ctx.fillStyle = '#d6d3d1';
    ctx.font = '900 8.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('burntTag'), x + w / 2, y + h / 2);
    ctx.restore();
    return;
  }

  // ===== FILLING TILES (Clean dark-slate rounded square so Bread pops out!) =====
  ctx.fillStyle = def.bg;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 6);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.roundRect(rx, ry + rh - 4, rw, 4, [0, 0, 6, 6]);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(rx + 2, ry + 1.5, rw - 4, rh * 0.25, [5, 5, 2, 2]);
  ctx.fill();

  ctx.strokeStyle = def.border;
  ctx.lineWidth = id === 'saucebomb' ? 2.5 : 1.2;
  if (id === 'saucebomb') {
    ctx.shadowColor = '#fb923c';
    ctx.shadowBlur = 8 + Math.sin(state.animClock * 7) * 4;
  }
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 6);
  ctx.stroke();
  ctx.shadowBlur = 0;

  const img = loadedImgs[id];
  if (img && img.complete) {
    const imgPad = id === 'saucebomb' ? 2 : 4.5;
    ctx.drawImage(img, x + imgPad, y + imgPad, w - imgPad * 2, h - imgPad * 2);
  } else {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.name, x + w / 2, y + h / 2);
  }

  ctx.restore();
}

function drawTile(r, c, id, alpha = 1) {
  const w = canvas.clientWidth / COLS;
  const h = canvas.clientHeight / ROWS;
  let sx = 1;
  let sy = 1;
  const sq = state.squishMap[`${r},${c}`];
  if (sq !== undefined) {
    const k = Math.sin((sq / 0.19) * Math.PI);
    sx = 1 + k * 0.15;
    sy = 1 - k * 0.13;
  }
  drawTileAtXY(c * w, r * h, w, h, id, alpha, sx, sy);
}

function draw() {
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  const cw = W / COLS;
  const ch = H / ROWS;

  ctx.clearRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cw, 0);
    ctx.lineTo(c * cw, H);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * ch);
    ctx.lineTo(W, r * ch);
    ctx.stroke();
  }

  // Danger line
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(0, ch * 1.1);
  ctx.lineTo(W, ch * 1.1);
  ctx.stroke();
  ctx.setLineDash([]);

  // Track cells currently animating in clampAnims so we don't double-draw them statically
  const clampingSet = new Set();
  for (const a of state.clampAnims) {
    for (const cell of a.cells) clampingSet.add(`${cell.r},${cell.c}`);
  }

  // Placed tiles
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (state.grid[r][c] && !clampingSet.has(`${r},${c}`)) {
        drawTile(r, c, state.grid[r][c], 1);
      }
    }
  }

  // Ghost + Live Match Anticipation Preview + Active piece
  if (state.current) {
    const ghost = { ...state.current };
    while (canPlace({ ...ghost, r: ghost.r + 1 })) ghost.r++;
    const ghostCells = getPieceCells(ghost);

    // Simulate landing to highlight if this drop will immediately complete a toast!
    const simGrid = state.grid.map((row) => row.slice());
    for (const gc of ghostCells) {
      if (gc.r >= 0 && gc.r < ROWS) simGrid[gc.r][gc.c] = gc.id;
    }
    const previewMatches = findAllSandwichesOn(simGrid);
    if (previewMatches.length > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(state.animClock * 10);
      for (const pm of previewMatches) {
        const f = pm.cells[0];
        const l = pm.cells[pm.cells.length - 1];
        ctx.save();
        ctx.strokeStyle = pm.dir.type === 'vertical' ? '#fde047' : pm.dir.type === 'horizontal' ? '#4ade80' : '#93c5fd';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.45 + pulse * 0.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo((f.c + 0.5) * cw, (f.r + 0.5) * ch);
        ctx.lineTo((l.c + 0.5) * cw, (l.r + 0.5) * ch);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const cell of ghostCells) {
      if (cell.r >= 0) drawTile(cell.r, cell.c, cell.id, previewMatches.length > 0 ? 0.42 : 0.24);
    }
    for (const cell of getPieceCells(state.current)) {
      if (cell.r >= 0) drawTile(cell.r, cell.c, cell.id, 1);
    }
  }

  // Sandwich Clamp Animation (Tiles physically compress inward into the sandwich center!)
  for (const a of state.clampAnims) {
    const p = Math.min(1, a.t / a.dur);
    // Ease-in-cubic clamp pull
    const ease = p * p * p;
    const glowColor = a.type === 'vertical' ? '#fde047' : a.type === 'horizontal' ? '#4ade80' : '#60a5fa';

    // Glowing energy beam between first and last bread
    const first = a.cells[0];
    const last = a.cells[a.cells.length - 1];
    ctx.save();
    ctx.strokeStyle = glowColor;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 6 + p * 8;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo((first.c + 0.5) * cw, (first.r + 0.5) * ch);
    ctx.lineTo((last.c + 0.5) * cw, (last.r + 0.5) * ch);
    ctx.stroke();
    ctx.restore();

    for (const cell of a.cells) {
      const curC = cell.c + (a.midC - cell.c) * ease;
      const curR = cell.r + (a.midR - cell.r) * ease;
      const scale = 1 + Math.sin(p * Math.PI) * 0.25;
      drawTileAtXY(curC * cw, curR * ch, cw, ch, cell.id, 1, scale);
    }
  }

  // Blazing Hard-Drop Speed Trails
  for (const tr of state.dropTrails) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, tr.r1 * ch, 0, (tr.r2 + 1) * ch);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(1, tr.color);
    ctx.globalAlpha = Math.max(0, tr.alpha * 0.55);
    ctx.fillStyle = grad;
    ctx.fillRect(tr.c * cw + 3, tr.r1 * ch, cw - 6, (tr.r2 - tr.r1 + 1) * ch);
    ctx.restore();
  }

  // Radiant Starburst Rays (Additive Bloom)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const ray of state.rays) {
    ctx.save();
    ctx.translate(ray.x, ray.y);
    ctx.rotate(ray.rot);
    ctx.globalAlpha = Math.max(0, ray.alpha);
    ctx.strokeStyle = ray.color;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * ray.len, Math.sin(a) * ray.len);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Shockwave impact rings
  for (const sw of state.shockwaves) {
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.shadowColor = sw.color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = sw.lw;
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Flying Completed Photorealistic Toast Medallions
  for (const pt of state.popToasts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha);
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.scale(pt.scale, pt.scale);

    const rad = pt.isSpecial ? 26 : 21;
    ctx.shadowColor = pt.isSpecial ? '#facc15' : '#fb923c';
    ctx.shadowBlur = 16;

    // Circular clipped real hero toast photo
    const heroImg = loadedImgs.heroToast;
    if (heroImg && heroImg.complete) {
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.drawImage(heroImg, -rad, -rad, rad * 2, rad * 2);
      ctx.restore();

      ctx.strokeStyle = pt.isSpecial ? '#fef08a' : '#fdba74';
      ctx.lineWidth = pt.isSpecial ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🥪', 0, 0);
    }
    ctx.restore();
  }

  // Rich Particles (stars, confetti squares, crumbs)
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;

    if (p.shape === 'confetti') {
      ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
    } else if (p.shape === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(ang) * p.size * 1.4, Math.sin(ang) * p.size * 1.4);
        ctx.lineTo(Math.cos(ang + Math.PI / 4) * p.size * 0.45, Math.sin(ang + Math.PI / 4) * p.size * 0.45);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Rising hot griddle steam puffs
  for (const sp of state.steamPuffs) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sp.alpha);
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Flying Celebratory Food Emojis
  for (const fi of state.flyingIcons) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, fi.life / fi.maxLife);
    ctx.translate(fi.x, fi.y);
    ctx.rotate(fi.rot);
    ctx.font = `${fi.size}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fi.icon, 0, 0);
    ctx.restore();
  }

  // Brief golden-white screen flash on impact
  if (state.boardFlash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 248, 210, ${state.boardFlash})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ==================== INPUT BINDINGS ====================
function bindInputs() {
  $('btn-lang-toggle').addEventListener('click', () => {
    toggleLang();
    applyLanguageToUI();
  });
  $('btn-start-stage').addEventListener('click', () => startGame('stage', Math.min(TOTAL_STAGES, state.savedStage)));
  $('btn-open-map-title').addEventListener('click', openStageMap);
  $('btn-open-map-clear').addEventListener('click', () => {
    closeModal('modal-stage-clear');
    openStageMap();
  });
  $('btn-close-map').addEventListener('click', () => closeModal('modal-map'));
  $('btn-start').addEventListener('click', () => startGame('endless'));
  $('btn-retry').addEventListener('click', () => {
    maybeShowInterstitial({
      reason: 'retry',
      onBeforeAd: () => sfx.stopBgm(),
      onAfterAd: () => startGame(state.mode, state.mode === 'stage' ? state.stageNum : null),
    });
  });
  $('btn-restart-pause').addEventListener('click', () => startGame(state.mode, state.mode === 'stage' ? state.stageNum : null));
  $('btn-next-stage').addEventListener('click', () => {
    maybeShowInterstitial({
      reason: 'next_stage',
      onBeforeAd: () => sfx.stopBgm(),
      onAfterAd: () => startGame('stage', Math.min(TOTAL_STAGES, state.stageNum + 1)),
    });
  });
  $('btn-ad-stage-bonus').addEventListener('click', () => {
    showRewardedAd('🌟 다음 스테이지 황금식빵 2개 지급 중...', () => {
      state.nextStageBonusBread = 2;
      $('btn-ad-stage-bonus').classList.add('hidden');
      startGame('stage', Math.min(TOTAL_STAGES, state.stageNum + 1));
    });
  });

  $('btn-open-book-title').addEventListener('click', openRecipeBook);
  $('btn-open-book-game').addEventListener('click', openRecipeBook);
  $('btn-close-book').addEventListener('click', () => {
    closeModal('modal-book');
    if (state.running) {
      state.paused = false;
      lastTs = performance.now();
    }
    updateTitleStats();
  });

  $('btn-home-pause').addEventListener('click', () => {
    state.running = false;
    sfx.stopBgm();
    closeModal('modal-pause');
    updateTitleStats();
    showScreen('title');
  });
  $('btn-home-over').addEventListener('click', () => {
    sfx.stopBgm();
    closeModal('modal-gameover');
    updateTitleStats();
    showScreen('title');
  });

  $('btn-bgm').addEventListener('click', () => {
    const on = sfx.toggleBgm();
    $('btn-bgm').classList.toggle('off', !on);
  });
  $('btn-sound').addEventListener('click', () => {
    const on = sfx.toggle();
    $('btn-sound').textContent = on ? '🔊' : '🔇';
    if (on && state.running && !state.paused) sfx.startBgm(state.feverActive);
  });
  $('btn-pause').addEventListener('click', () => {
    if (!state.running) return;
    state.paused = true;
    sfx.stopBgm();
    openModal('modal-pause');
  });
  $('btn-resume').addEventListener('click', () => {
    state.paused = false;
    closeModal('modal-pause');
    sfx.startBgm(state.feverActive);
    lastTs = performance.now();
  });

  $('btn-hold').addEventListener('click', holdCurrentPiece);
  $('skill-bread').addEventListener('click', useSkillBread);
  $('skill-clear').addEventListener('click', useSkillClearBottom);
  $('btn-ad-revive').addEventListener('click', reviveViaAd);

  $('btn-close-guide').addEventListener('click', () => {
    localStorage.setItem(GUIDE_KEY, '1');
    closeModal('modal-guide');
    state.paused = false;
    notifyGameplayStart();
    lastTs = performance.now();
  });

  $('btn-share-clear').addEventListener('click', () => shareMyResult(true));
  $('btn-share-over').addEventListener('click', () => shareMyResult(false));

  // Mobile buttons with smooth DAS (hold-to-repeat) for Left/Right!
  const bindHoldRepeat = (btnEl, actionFn) => {
    let delayTimer = null;
    let repeatTimer = null;

    const stop = () => {
      clearTimeout(delayTimer);
      clearInterval(repeatTimer);
      delayTimer = null;
      repeatTimer = null;
    };

    const start = (e) => {
      e.preventDefault();
      stop();
      actionFn();
      delayTimer = setTimeout(() => {
        repeatTimer = setInterval(actionFn, 65);
      }, 165);
    };

    btnEl.addEventListener('pointerdown', start);
    btnEl.addEventListener('pointerup', stop);
    btnEl.addEventListener('pointerleave', stop);
    btnEl.addEventListener('pointercancel', stop);
  };

  bindHoldRepeat($('ctrl-left'), () => movePiece(-1));
  bindHoldRepeat($('ctrl-right'), () => movePiece(1));
  $('ctrl-rotate').addEventListener('click', rotatePiece);
  $('ctrl-drop').addEventListener('click', hardDrop);

  // Live continuous thumb drag-to-slide + tap-to-rotate + swipe-down-to-slam on canvas!
  let touchStartX = 0;
  let touchStartY = 0;
  let dragLastX = 0;
  let didDragMove = false;
  let lastTouchTs = 0;
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    dragLastX = t.clientX;
    didDragMove = false;
    lastTouchTs = performance.now();
  }, { passive: true });

  canvas.addEventListener('touchmove', (e) => {
    if (!state.running || state.paused || state.resolving || !state.current) return;
    const t = e.touches[0];
    const colW = Math.max(24, canvas.clientWidth / COLS);
    const deltaX = t.clientX - dragLastX;
    if (Math.abs(deltaX) >= colW * 0.78) {
      movePiece(deltaX > 0 ? 1 : -1);
      dragLastX = t.clientX;
      didDragMove = true;
    }
  }, { passive: true });

  canvas.addEventListener('touchend', (e) => {
    lastTouchTs = performance.now();
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (!didDragMove && Math.abs(dx) < 16 && Math.abs(dy) < 16) rotatePiece();
    else if (dy > 38 && Math.abs(dy) > Math.abs(dx)) hardDrop();
  }, { passive: true });

  // Mouse click on canvas rotates (ignored right after touch to prevent double-rotate)
  canvas.addEventListener('click', () => {
    if (performance.now() - lastTouchTs < 450) return;
    rotatePiece();
  });

  // Keyboard controls (intuitive rotate keys: ↑ / W / Z / X / R, ESC to pause/resume)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.running) {
      e.preventDefault();
      if (state.paused) {
        state.paused = false;
        closeModal('modal-pause');
        sfx.startBgm(state.feverActive);
        lastTs = performance.now();
      } else {
        state.paused = true;
        sfx.stopBgm();
        openModal('modal-pause');
      }
      return;
    }
    if (!state.running || state.paused) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); movePiece(-1); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); movePiece(1); }
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'z' || e.key === 'Z' || e.key === 'x' || e.key === 'X' || e.key === 'r' || e.key === 'R') { e.preventDefault(); rotatePiece(); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); stepDown(); }
    else if (e.key === ' ') { e.preventDefault(); hardDrop(); }
    else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') { e.preventDefault(); holdCurrentPiece(); }
  });

  window.addEventListener('resize', () => {
    if (state.running) resizeCanvas();
  });
}

// ==================== BOOT ====================
initAds();
bindInputs();
applyLanguageToUI();
const heroImg = new Image();
heroImg.src = './assets/hero-toast.jpg';
loadedImgs.heroToast = heroImg;

preloadAllSprites().then(() => {
  for (const [id, dataUrl] of Object.entries(SPRITES)) {
    if (!dataUrl) continue;
    const img = new Image();
    img.src = dataUrl;
    loadedImgs[id] = img;
  }
});
