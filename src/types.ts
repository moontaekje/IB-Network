export type Audience = 'student' | 'parent' | 'teacher';

export type ParticipantRole = '학생' | '학부모' | '교원';

export type AppView = 'glossary' | 'quiz' | 'leaderboard' | 'deploy';

export type GlossaryCategory =
  | '철학과 학습자'
  | '수업 설계의 뼈대'
  | '배우는 힘과 방법'
  | '성장을 돕는 평가'
  | '실천과 성장 여정';

export interface GlossaryTerm {
  id: string;
  index: string;
  ko: string;
  en: string;
  category: GlossaryCategory;
  oneLiner: string;
  goodLessonBridge: string;
  explanations: {
    student: string;
    parent: string;
    teacher: string;
  };
  caseStage: '작은 실천' | '인증학교 사례';
  classroomExample: string;
  conversationPrompt: string;
  checkPoint: string;
  relatedIds: string[];
}

export interface QuizQuestion {
  id: string;
  category: GlossaryCategory;
  termId: string;
  prompt: string;
  options: [string, string, string, string];
  /** 0-based index of the correct option */
  answerIndex: number;
  explanation: string;
}

export interface ShuffledQuizQuestion {
  id: string;
  category: GlossaryCategory;
  termId: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface LeaderboardEntry {
  recordId: string;
  timestamp: string;
  name: string;
  className: string;
  role: ParticipantRole;
  score: number;
  total: number;
  durationSec: number;
  accuracy: number;
  isSample?: boolean;
}

export interface QuizAnswerRecord {
  question: ShuffledQuizQuestion;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface SheetSyncState {
  scriptUrl: string;
  status: 'local' | 'connecting' | 'connected' | 'error';
  lastSyncedAt: string | null;
  errorMessage: string | null;
}
