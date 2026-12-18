import type { GlossaryCategory, LeaderboardEntry, QuizQuestion, ShuffledQuizQuestion } from '../types';

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleOptions(question: QuizQuestion): ShuffledQuizQuestion {
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.answerIndex,
  }));
  const shuffled = shuffleArray(indexed);
  const nextAnswerIndex = shuffled.findIndex((item) => item.isCorrect);
  return {
    id: question.id,
    category: question.category,
    termId: question.termId,
    prompt: question.prompt,
    options: shuffled.map((item) => item.text),
    answerIndex: nextAnswerIndex >= 0 ? nextAnswerIndex : 0,
    explanation: question.explanation,
  };
}

/**
 * Draws a balanced 10-question set covering all 5 MYP domains fairly (up to 2 per domain),
 * filling any remaining slots from the leftover pool, then shuffling order and options.
 */
export function buildBalancedQuiz(pool: QuizQuestion[], count = 10): ShuffledQuizQuestion[] {
  if (pool.length === 0) return [];
  const target = Math.min(count, pool.length);

  const byCategory = new Map<GlossaryCategory, QuizQuestion[]>();
  for (const q of pool) {
    const list = byCategory.get(q.category) ?? [];
    list.push(q);
    byCategory.set(q.category, list);
  }

  const chosen: QuizQuestion[] = [];
  const chosenIds = new Set<string>();
  const categories = shuffleArray(Array.from(byCategory.keys()));
  const perCategory = Math.max(1, Math.floor(target / Math.max(1, categories.length)));

  for (const cat of categories) {
    const items = shuffleArray(byCategory.get(cat) ?? []);
    for (const item of items.slice(0, perCategory)) {
      if (chosen.length < target && !chosenIds.has(item.id)) {
        chosen.push(item);
        chosenIds.add(item.id);
      }
    }
  }

  if (chosen.length < target) {
    const remaining = shuffleArray(pool.filter((q) => !chosenIds.has(q.id)));
    for (const item of remaining) {
      if (chosen.length >= target) break;
      chosen.push(item);
      chosenIds.add(item.id);
    }
  }

  return shuffleArray(chosen).map(shuffleOptions);
}

export function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.durationSec !== b.durationSec) return a.durationSec - b.durationSec;
    return a.timestamp.localeCompare(b.timestamp);
  });
}

export function dedupeBestByPerson(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const sorted = sortLeaderboard(entries);
  const seen = new Set<string>();
  const result: LeaderboardEntry[] = [];
  for (const entry of sorted) {
    const key = `${entry.className.trim()}::${entry.name.trim()}::${entry.role}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(entry);
    }
  }
  return result;
}

export function formatTimer(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationKo(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}초`;
  return `${mins}분 ${String(secs).padStart(2, '0')}초`;
}

export function formatShortTimestamp(ts: string): string {
  if (!ts) return '-';
  // "2026-03-18 14:12:08" -> "03.18 14:12"
  const match = ts.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (match) {
    return `${match[2]}.${match[3]} ${match[4]}:${match[5]}`;
  }
  return ts;
}

export function formatNowKst(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export function getScoreFeedback(score: number, total: number): { heading: string; message: string } {
  const ratio = total > 0 ? score / total : 0;
  if (ratio === 1) {
    return {
      heading: '모든 핵심 개념을 정확히 연결했습니다',
      message: 'IB MYP의 철학부터 수업 설계와 평가 원칙까지 흔들림 없이 이해하고 있습니다. 이제 동료·친구들과 우리 교실의 이야기로 자연스럽게 나누어 보세요.',
    };
  }
  if (ratio >= 0.8) {
    return {
      heading: '탐구의 뼈대가 탄탄하게 자리 잡았습니다',
      message: '대부분의 핵심 용어를 정확히 짚어 내셨습니다. 아래에서 헷갈렸던 문항의 관련 용어만 한 번 더 확인하면 수업과 연수에서 바로 활용하실 수 있습니다.',
    };
  }
  if (ratio >= 0.6) {
    return {
      heading: '좋은 출발입니다, 절반 이상을 익히셨어요',
      message: '낯선 용어에 차근차근 익숙해지고 있는 단계입니다. 틀린 문항의 해설을 읽고 ‘우리 교실의 출발점’과 연결해 본 뒤 한 번 더 도전해 보세요.',
    };
  }
  return {
    heading: '처음이니 낯선 것이 당연합니다',
    message: 'IB 용어는 한 번에 외우기보다 교실 사례와 함께 볼 때 비로소 와닿습니다. 용어 정리에서 아래 관련 용어를 천천히 살펴본 뒤 다시 도전해 보세요.',
  };
}
