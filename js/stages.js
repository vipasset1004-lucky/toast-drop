// 100-Stage Progression System across 5 Themed Chapters (with Boss Stages every 5 stages)

export const TOTAL_STAGES = 100;

export const CHAPTERS = [
  { id: 1, name: '🏪 골목길 포장마차', range: [1, 20],  desc: '토스트 쌓기의 기본을 마스터하세요!' },
  { id: 2, name: '🚌 출근길 지하철역', range: [21, 40], desc: '탄 방해 블록을 깨뜨리며 돌파하세요!' },
  { id: 3, name: '🏖️ 해운대 푸드트럭', range: [41, 60], desc: '제한 시간 안에 빠르게 토스트를 완성!' },
  { id: 4, name: '🌃 강남 야시장',     range: [61, 80], desc: '고난도 연쇄와 특수 빵 조합의 향연!' },
  { id: 5, name: '👑 미슐랭 토스트 성', range: [81, 100], desc: '최고 난이도 마스터 셰프 도전!' },
];

export function getChapterForStage(stageNum) {
  return CHAPTERS.find((c) => stageNum >= c.range[0] && stageNum <= c.range[1]) || CHAPTERS[CHAPTERS.length - 1];
}

export function getStageConfig(stageNum) {
  const s = Math.max(1, stageNum);
  const chapter = getChapterForStage(s);
  const isBoss = s % 5 === 0;

  // Hand-crafted early onboarding stages (1..6)
  if (s === 1) {
    return {
      stage: 1, chapter, isBoss: false,
      goalType: 'toasts', target: 4, label: '토스트 4개 완성',
      star2: 2000, star3: 3400, startLevel: 1, burntBlocks: 0, timeLimit: 0,
    };
  }
  if (s === 2) {
    return {
      stage: 2, chapter, isBoss: false,
      goalType: 'score', target: 3200, label: '점수 3,200점 달성',
      star2: 4500, star3: 6200, startLevel: 1, burntBlocks: 0, timeLimit: 0,
    };
  }
  if (s === 3) {
    return {
      stage: 3, chapter, isBoss: false,
      goalType: 'vertical', target: 3, label: '세로 토스트 3회 완성',
      star2: 3600, star3: 5400, startLevel: 2, burntBlocks: 0, timeLimit: 0,
    };
  }
  if (s === 4) {
    return {
      stage: 4, chapter, isBoss: false,
      goalType: 'toasts', target: 6, label: '토스트 6개 완성',
      star2: 4600, star3: 6800, startLevel: 2, burntBlocks: 2, timeLimit: 0,
    };
  }
  if (s === 5) {
    return {
      stage: 5, chapter, isBoss: true,
      goalType: 'score', target: 5800, label: '👑 BOSS: 5,800점 달성',
      star2: 7500, star3: 9800, startLevel: 3, burntBlocks: 4, timeLimit: 110,
    };
  }

  // Procedural rich variety across all 100 stages!
  const cycle = s % 5;
  const scale = 1 + (s - 1) * 0.14;
  const startLevel = Math.min(11, 1 + Math.floor(s / 8) + (isBoss ? 1 : 0));

  // Burnt blockers appear regularly from Ch.2+ and on Boss stages
  let burntBlocks = 0;
  if (isBoss) burntBlocks = Math.min(12, 4 + Math.floor(s / 10) * 2);
  else if (s >= 21 && s % 2 === 0) burntBlocks = Math.min(10, 3 + Math.floor((s - 20) / 12));
  else if (s >= 8 && s % 3 === 0) burntBlocks = Math.min(6, 2 + Math.floor(s / 15));

  // Time-attack stages appear from Ch.3+ and on Boss stages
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
    label = `👑 BOSS: ${target.toLocaleString()}점 돌파`;
  } else if (cycle === 1) {
    goalType = 'toasts';
    target = Math.min(26, 5 + Math.floor(s / 3));
    label = `토스트 ${target}개 완성`;
  } else if (cycle === 2) {
    goalType = 'vertical';
    target = Math.min(16, 3 + Math.floor(s / 5));
    label = `⬆️⬇️ 세로 토스트 ${target}회`;
  } else if (cycle === 3) {
    goalType = 'bacon_or_gold';
    target = Math.min(10, 2 + Math.floor(s / 10));
    label = `🥓 베이컨/🌟황금 토스트 ${target}회`;
  } else {
    goalType = 'score';
    target = Math.round((3600 * scale) / 500) * 500;
    label = `점수 ${target.toLocaleString()}점 달성`;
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
