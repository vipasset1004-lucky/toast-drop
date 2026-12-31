// 100-Stage Progression System across 5 Themed Chapters (Bilingual EN / KO)
import { getLang } from './i18n.js';

export const TOTAL_STAGES = 100;

export const CHAPTERS = [
  {
    id: 1,
    range: [1, 20],
    name: { ko: '🏪 골목길 포장마차', en: '🏪 Street Toast Stall' },
    desc: { ko: '토스트 쌓기의 기본을 마스터하세요!', en: 'Master the basics of stacking delicious toasts!' },
  },
  {
    id: 2,
    range: [21, 40],
    name: { ko: '🚌 출근길 지하철역', en: '🚌 Rush-Hour Subway' },
    desc: { ko: '탄 방해 블록을 깨뜨리며 돌파하세요!', en: 'Crack burnt blocker tiles with nearby clears!' },
  },
  {
    id: 3,
    range: [41, 60],
    name: { ko: '🏖️ 해운대 푸드트럭', en: '🏖️ Beach Food Truck' },
    desc: { ko: '제한 시간 안에 빠르게 토스트를 완성!', en: 'Beat the clock in high-speed time attacks!' },
  },
  {
    id: 4,
    range: [61, 80],
    name: { ko: '🌃 강남 야시장', en: '🌃 Neon Night Market' },
    desc: { ko: '고난도 연쇄와 특수 빵 조합의 향연!', en: 'Trigger mega chains and artisan bread combos!' },
  },
  {
    id: 5,
    range: [81, 100],
    name: { ko: '👑 미슐랭 토스트 성', en: '👑 Grand Toast Castle' },
    desc: { ko: '최고 난이도 마스터 셰프 도전!', en: 'Ultimate Master Chef 100-stage gauntlet!' },
  },
];

export function getChapterText(ch) {
  const lang = getLang();
  return {
    name: ch.name[lang] || ch.name.en,
    desc: ch.desc[lang] || ch.desc.en,
  };
}

export function getChapterForStage(stageNum) {
  return CHAPTERS.find((c) => stageNum >= c.range[0] && stageNum <= c.range[1]) || CHAPTERS[CHAPTERS.length - 1];
}

export function getStageConfig(stageNum) {
  const s = Math.max(1, stageNum);
  const chapter = getChapterForStage(s);
  const isBoss = s % 5 === 0;
  const ko = getLang() === 'ko';

  if (s === 1) {
    return {
      stage: 1, chapter, isBoss: false,
      goalType: 'toasts', target: 4,
      label: ko ? '토스트 4개 완성' : 'Make 4 Toasts',
      star2: 2000, star3: 3400, startLevel: 1, burntBlocks: 0, timeLimit: 0,
    };
  }
  if (s === 2) {
    return {
      stage: 2, chapter, isBoss: false,
      goalType: 'score', target: 3200,
      label: ko ? '점수 3,200점 달성' : 'Score 3,200 pts',
      star2: 4500, star3: 6200, startLevel: 1, burntBlocks: 0, timeLimit: 0,
    };
  }
  if (s === 3) {
    return {
      stage: 3, chapter, isBoss: false,
      goalType: 'vertical', target: 3,
      label: ko ? '세로 토스트 3회 완성' : '3 Vertical Toasts',
      star2: 3600, star3: 5400, startLevel: 2, burntBlocks: 0, timeLimit: 0,
    };
  }
  if (s === 4) {
    return {
      stage: 4, chapter, isBoss: false,
      goalType: 'toasts', target: 6,
      label: ko ? '토스트 6개 완성' : 'Make 6 Toasts',
      star2: 4600, star3: 6800, startLevel: 2, burntBlocks: 2, timeLimit: 0,
    };
  }
  if (s === 5) {
    return {
      stage: 5, chapter, isBoss: true,
      goalType: 'score', target: 5800,
      label: ko ? '👑 BOSS: 5,800점 달성' : '👑 BOSS: Score 5,800',
      star2: 7500, star3: 9800, startLevel: 3, burntBlocks: 4, timeLimit: 110,
    };
  }

  const cycle = s % 5;
  const scale = 1 + (s - 1) * 0.14;
  const startLevel = Math.min(11, 1 + Math.floor(s / 8) + (isBoss ? 1 : 0));

  let burntBlocks = 0;
  if (isBoss) burntBlocks = Math.min(12, 4 + Math.floor(s / 10) * 2);
  else if (s >= 21 && s % 2 === 0) burntBlocks = Math.min(10, 3 + Math.floor((s - 20) / 12));
  else if (s >= 8 && s % 3 === 0) burntBlocks = Math.min(6, 2 + Math.floor(s / 15));

  let timeLimit = 0;
  if (isBoss) timeLimit = Math.max(75, 115 - Math.floor(s / 20) * 8);
  else if (s >= 41 && s % 2 === 1) timeLimit = Math.max(70, 105 - Math.floor((s - 40) / 15) * 6);
  else if (s >= 12 && s % 4 === 0) timeLimit = 105;

  let goalType = 'score';
  let target = 0;
  let label = '';

  if (isBoss) {
    goalType = 'score';
    target = Math.round((4500 * scale) / 500) * 500;
    label = ko ? `👑 BOSS: ${target.toLocaleString()}점 돌파` : `👑 BOSS: Score ${target.toLocaleString()}`;
  } else if (cycle === 1) {
    goalType = 'toasts';
    target = Math.min(26, 5 + Math.floor(s / 3));
    label = ko ? `토스트 ${target}개 완성` : `Make ${target} Toasts`;
  } else if (cycle === 2) {
    goalType = 'vertical';
    target = Math.min(16, 3 + Math.floor(s / 5));
    label = ko ? `⬆️⬇️ 세로 토스트 ${target}회` : `⬆️⬇️ ${target} Vertical Toasts`;
  } else if (cycle === 3) {
    goalType = 'bacon_or_gold';
    target = Math.min(10, 2 + Math.floor(s / 10));
    label = ko ? `🥓 베이컨/🌟황금 토스트 ${target}회` : `🥓 Bacon / 🌟 Gold ×${target}`;
  } else {
    goalType = 'score';
    target = Math.round((3600 * scale) / 500) * 500;
    label = ko ? `점수 ${target.toLocaleString()}점 달성` : `Score ${target.toLocaleString()} pts`;
  }

  const baseStarRef = goalType === 'score' ? target : Math.round((3400 * scale) / 500) * 500;
  return {
    stage: s,
    chapter,
    isBoss,
    goalType,
    target,
    label,
    star2: Math.round((baseStarRef * 1.25) / 100) * 100,
    star3: Math.round((baseStarRef * 1.6) / 100) * 100,
    startLevel,
    burntBlocks,
    timeLimit,
  };
}
