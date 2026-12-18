import type { Audience, GlossaryCategory, GlossaryTerm, LeaderboardEntry, ParticipantRole, QuizQuestion } from '../types';

const STORAGE_KEYS = {
  studied: 'myp_glossary_studied_v1',
  scores: 'myp_glossary_scores_v1',
  scriptUrl: 'myp_glossary_script_url_v1',
  audience: 'myp_glossary_audience_v1',
};

const VALID_CATEGORIES = new Set<GlossaryCategory>([
  '철학과 학습자',
  '수업 설계의 뼈대',
  '배우는 힘과 방법',
  '성장을 돕는 평가',
  '실천과 성장 여정',
]);

const VALID_ROLES = new Set<ParticipantRole>(['학생', '학부모', '교원']);

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https:\/\/script\.google\.com\/(macros\/s|a\/macros\/[^/]+\/s)\/[^/]+\/(exec|dev)$/.test(trimmed);
}

export function loadSavedScriptUrl(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.scriptUrl) ?? '';
  } catch {
    return '';
  }
}

export function saveScriptUrl(url: string): void {
  try {
    if (url.trim()) {
      localStorage.setItem(STORAGE_KEYS.scriptUrl, url.trim());
    } else {
      localStorage.removeItem(STORAGE_KEYS.scriptUrl);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStudiedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.studied);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveStudiedIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.studied, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function loadAudience(): Audience {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.audience);
    if (raw === 'student' || raw === 'parent' || raw === 'teacher') return raw;
    return 'student';
  } catch {
    return 'student';
  }
}

export function saveAudience(audience: Audience): void {
  try {
    localStorage.setItem(STORAGE_KEYS.audience, audience);
  } catch {
    // Ignore
  }
}

export function loadLocalScores(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.scores);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? normalizeLeaderboard(parsed) : [];
  } catch {
    return [];
  }
}

export function saveLocalScores(entries: LeaderboardEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.scores, JSON.stringify(entries.slice(0, 500)));
  } catch {
    // Ignore
  }
}

function normalizeTerms(raw: unknown): GlossaryTerm[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const cat = String(item.category ?? '').trim() as GlossaryCategory;
      const explanations = (item.explanations && typeof item.explanations === 'object'
        ? item.explanations
        : {}) as Record<string, unknown>;
      return {
        id: String(item.id ?? `t${String(idx + 1).padStart(2, '0')}`),
        index: String(item.index ?? String(idx + 1).padStart(2, '0')),
        ko: String(item.ko ?? '').trim(),
        en: String(item.en ?? '').trim(),
        category: VALID_CATEGORIES.has(cat) ? cat : '철학과 학습자',
        oneLiner: String(item.oneLiner ?? '').trim(),
        goodLessonBridge: String(item.goodLessonBridge ?? '').trim(),
        explanations: {
          student: String(explanations.student ?? '').trim(),
          parent: String(explanations.parent ?? '').trim(),
          teacher: String(explanations.teacher ?? '').trim(),
        },
        caseStage: (item.caseStage === '인증학교 사례' ? '인증학교 사례' : '작은 실천') as GlossaryTerm['caseStage'],
        classroomExample: String(item.classroomExample ?? '').trim(),
        conversationPrompt: String(item.conversationPrompt ?? '').trim(),
        checkPoint: String(item.checkPoint ?? '').trim(),
        relatedIds: Array.isArray(item.relatedIds)
          ? item.relatedIds.map((r) => String(r).trim()).filter(Boolean)
          : [],
      };
    })
    .filter((t) => t.ko.length > 0);
}

function normalizeQuizzes(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const cat = String(item.category ?? '').trim() as GlossaryCategory;
      const opts = Array.isArray(item.options) ? item.options.map((o) => String(o ?? '').trim()) : [];
      const ans = Number(item.answerIndex);
      return {
        id: String(item.id ?? `q${String(idx + 1).padStart(2, '0')}`),
        category: VALID_CATEGORIES.has(cat) ? cat : '철학과 학습자',
        termId: String(item.termId ?? '').trim(),
        prompt: String(item.prompt ?? '').trim(),
        options: [opts[0] ?? '', opts[1] ?? '', opts[2] ?? '', opts[3] ?? ''] as [string, string, string, string],
        answerIndex: Number.isInteger(ans) && ans >= 0 && ans < 4 ? ans : 0,
        explanation: String(item.explanation ?? '').trim(),
      };
    })
    .filter((q) => q.prompt.length > 0 && q.options.every((o) => o.length > 0));
}

export function normalizeLeaderboard(raw: unknown): LeaderboardEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const role = String(item.role ?? '학생').trim() as ParticipantRole;
      const score = Math.max(0, Math.min(20, Math.round(Number(item.score) || 0)));
      const total = Math.max(1, Math.min(20, Math.round(Number(item.total) || 10)));
      const durationSec = Math.max(0, Math.min(7200, Math.round(Number(item.durationSec) || 0)));
      return {
        recordId: String(item.recordId ?? `rec-${idx}`),
        timestamp: String(item.timestamp ?? ''),
        name: String(item.name ?? '').trim(),
        className: String(item.className ?? '').trim(),
        role: VALID_ROLES.has(role) ? role : '학생',
        score,
        total,
        durationSec,
        accuracy: Math.round((score / total) * 100),
        isSample: Boolean(item.isSample),
      };
    })
    .filter((e) => e.name.length > 0 && e.className.length > 0);
}

export async function fetchSheetInit(scriptUrl: string): Promise<{
  terms: GlossaryTerm[];
  quizzes: QuizQuestion[];
  leaderboard: LeaderboardEntry[];
  updatedAt: string;
}> {
  const endpoint = `${scriptUrl.trim()}?action=init&_t=${Date.now()}`;
  const res = await fetch(endpoint, { method: 'GET', redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`응답 오류 (HTTP ${res.status})`);
  }
  const data = await res.json();
  if (!data || data.ok !== true) {
    throw new Error(data?.error || 'Google 시트에서 올바른 응답을 받지 못했습니다.');
  }
  return {
    terms: normalizeTerms(data.terms),
    quizzes: normalizeQuizzes(data.quizzes),
    leaderboard: normalizeLeaderboard(data.leaderboard),
    updatedAt: String(data.updatedAt ?? ''),
  };
}

export async function fetchSheetLeaderboard(scriptUrl: string): Promise<LeaderboardEntry[]> {
  const endpoint = `${scriptUrl.trim()}?action=leaderboard&_t=${Date.now()}`;
  const res = await fetch(endpoint, { method: 'GET', redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`응답 오류 (HTTP ${res.status})`);
  }
  const data = await res.json();
  if (!data || data.ok !== true) {
    throw new Error(data?.error || '순위표를 불러오지 못했습니다.');
  }
  return normalizeLeaderboard(data.leaderboard);
}

export async function submitScoreToSheet(
  scriptUrl: string,
  payload: {
    name: string;
    className: string;
    role: ParticipantRole;
    score: number;
    total: number;
    durationSec: number;
  }
): Promise<{ record: LeaderboardEntry; leaderboard: LeaderboardEntry[] }> {
  // Using text/plain avoids CORS preflight OPTIONS requests on Google Apps Script web apps.
  const res = await fetch(scriptUrl.trim(), {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'submitScore', ...payload }),
  });
  if (!res.ok) {
    throw new Error(`저장 응답 오류 (HTTP ${res.status})`);
  }
  const data = await res.json();
  if (!data || data.ok !== true) {
    throw new Error(data?.error || 'Google 시트에 점수를 저장하지 못했습니다.');
  }
  const normalizedList = normalizeLeaderboard(data.leaderboard);
  const [record] = normalizeLeaderboard([data.record]);
  return {
    record: record ?? normalizedList[0],
    leaderboard: normalizedList,
  };
}
