import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Clock, RotateCcw, X } from 'lucide-react';
import { PRESET_CLASSES } from '../data/mypData';
import type {
  Audience,
  GlossaryTerm,
  LeaderboardEntry,
  ParticipantRole,
  QuizAnswerRecord,
  QuizQuestion,
  SheetSyncState,
  ShuffledQuizQuestion,
} from '../types';
import {
  buildBalancedQuiz,
  dedupeBestByPerson,
  formatDurationKo,
  formatTimer,
  getScoreFeedback,
} from '../utils/quizHelpers';

interface QuizViewProps {
  terms: GlossaryTerm[];
  quizPool: QuizQuestion[];
  audience: Audience;
  studiedCount: number;
  sheetSync: SheetSyncState;
  leaderboard: LeaderboardEntry[];
  lastRecordId: string | null;
  onSubmitResult: (payload: {
    name: string;
    className: string;
    role: ParticipantRole;
    score: number;
    total: number;
    durationSec: number;
  }) => Promise<{ ok: boolean; message: string; recordId?: string }>;
  onOpenTerm: (termId: string) => void;
  onGoGlossary: () => void;
  onGoLeaderboard: (className?: string) => void;
  onGoDeploy: () => void;
}

const AUDIENCE_TO_ROLE: Record<Audience, ParticipantRole> = {
  student: '학생',
  parent: '학부모',
  teacher: '교원',
};

export function QuizView({
  terms,
  quizPool,
  audience,
  studiedCount,
  sheetSync,
  leaderboard,
  lastRecordId,
  onSubmitResult,
  onOpenTerm,
  onGoGlossary,
  onGoLeaderboard,
  onGoDeploy,
}: QuizViewProps) {
  const [phase, setPhase] = useState<'lobby' | 'active' | 'result'>('lobby');
  const [role, setRole] = useState<ParticipantRole>(AUDIENCE_TO_ROLE[audience]);
  const [classPreset, setClassPreset] = useState<string>(() => {
    if (audience === 'teacher') return '교원 연수';
    if (audience === 'parent') return '학부모 연수';
    return '1학년 1반';
  });
  const [classCustom, setClassCustom] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const [questions, setQuestions] = useState<ShuffledQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState('');
  const [reviewOnlyWrong, setReviewOnlyWrong] = useState(false);

  // Sync default class preset when user picks parent/teacher role (only if still on a default student class)
  const handleSelectRole = (nextRole: ParticipantRole) => {
    setRole(nextRole);
    if (nextRole === '교원') setClassPreset('교원 연수');
    else if (nextRole === '학부모') setClassPreset('학부모 연수');
    else if (classPreset === '교원 연수' || classPreset === '학부모 연수') setClassPreset('1학년 1반');
  };

  // Timer ticks only while actively thinking (paused while reviewing the explanation)
  useEffect(() => {
    if (phase !== 'active' || selectedOption !== null) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, selectedOption]);

  const resolvedClassName = classPreset === '__custom__' ? classCustom.trim() : classPreset;
  const currentQuestion = questions[currentIdx];

  const handleStart = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('이름을 입력해 주세요.');
      return;
    }
    if (!resolvedClassName) {
      setFormError('반 또는 소속을 입력해 주세요.');
      return;
    }
    if (quizPool.length === 0) {
      setFormError('출제할 퀴즈 문항이 없습니다. Google 시트의 퀴즈문항 탭을 확인해 주세요.');
      return;
    }
    setFormError('');
    const set = buildBalancedQuiz(quizPool, 10);
    setQuestions(set);
    setCurrentIdx(0);
    setSelectedOption(null);
    setAnswers([]);
    setElapsedSec(0);
    setSaveState('idle');
    setSaveMessage('');
    setReviewOnlyWrong(false);
    setPhase('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOption = (optionIndex: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optionIndex);
    setAnswers((prev) => [
      ...prev,
      {
        question: currentQuestion,
        selectedIndex: optionIndex,
        isCorrect: optionIndex === currentQuestion.answerIndex,
      },
    ]);
  };

  const persistScore = async (finalAnswers: QuizAnswerRecord[], finalDuration: number) => {
    const score = finalAnswers.filter((a) => a.isCorrect).length;
    setSaveState('saving');
    setSaveMessage(
      sheetSync.status === 'connected'
        ? 'Google 시트에 점수를 저장하고 있습니다...'
        : '점수를 저장하고 있습니다...'
    );
    const res = await onSubmitResult({
      name: name.trim(),
      className: resolvedClassName,
      role,
      score,
      total: finalAnswers.length || 10,
      durationSec: finalDuration,
    });
    if (res.ok) {
      setSaveState('saved');
      setSaveMessage(res.message);
    } else {
      setSaveState('error');
      setSaveMessage(res.message);
    }
  };

  const handleNext = () => {
    if (selectedOption === null) return;
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedOption(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPhase('result');
      void persistScore(answers, elapsedSec);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Keyboard shortcuts (1-4 to pick, Enter to continue)
  useEffect(() => {
    if (phase !== 'active') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('[role="dialog"]')) return;
      if (selectedOption === null && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (currentQuestion && idx < currentQuestion.options.length) {
          handleSelectOption(idx);
        }
      } else if (selectedOption !== null && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const score = useMemo(() => answers.filter((a) => a.isCorrect).length, [answers]);
  const total = answers.length || 10;

  const classRank = useMemo(() => {
    if (phase !== 'result' || !resolvedClassName) return null;
    const classRows = dedupeBestByPerson(
      leaderboard.filter((e) => e.className === resolvedClassName)
    );
    const idx = classRows.findIndex(
      (r) => (lastRecordId && r.recordId === lastRecordId) || (r.name === name.trim() && r.role === role)
    );
    return idx >= 0 ? { rank: idx + 1, total: classRows.length } : null;
  }, [phase, leaderboard, resolvedClassName, lastRecordId, name, role]);

  if (phase === 'lobby') {
    return (
      <section className="max-w-2xl mx-auto">
        <div className="bg-white border border-[#DCE2EA] rounded-lg p-6 sm:p-10">
          <p className="text-xs text-[#556070]">
            학습 확인 · {sheetSync.status === 'connected' ? 'Google 시트 자동 저장' : '이 브라우저에 임시 저장'}
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#111827] mt-2">
            IB MYP 10문항 퀴즈
          </h1>
          <p className="text-sm sm:text-[15px] text-[#374151] leading-[1.8] mt-3">
            5개 영역에서 골고루 뽑은 10문항이 무작위로 출제됩니다.
            정답 수가 높은 순, 동점일 경우 풀이 시간이 짧은 순으로 반 전체 순위표에 반영되며
            해설을 읽는 동안에는 시계가 잠시 멈춥니다.
          </p>

          <div className="mt-6 py-4 px-5 bg-[#F8F9FB] rounded-md flex flex-wrap items-center justify-between gap-3 text-xs text-[#374151]">
            <span className="tabular-nums">
              현재 학습 완료 용어: <strong className="font-semibold text-[#111827]">{studiedCount} / {terms.length}</strong>
              {studiedCount < 5 && ' · 용어를 먼저 훑어보면 훨씬 수월합니다'}
            </span>
            <button
              type="button"
              onClick={onGoGlossary}
              className="font-semibold text-[#1B3B6F] hover:underline underline-offset-4 whitespace-nowrap"
            >
              용어 정리 먼저 보기
            </button>
          </div>

          <form onSubmit={handleStart} className="mt-7 space-y-5" noValidate>
            <div>
              <span className="block text-xs font-semibold text-[#111827] mb-2">참여자 구분</span>
              <div className="grid grid-cols-3 gap-2.5">
                {(['학생', '학부모', '교원'] as ParticipantRole[]).map((item) => {
                  const active = role === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleSelectRole(item)}
                      aria-pressed={active}
                      className={`h-11 text-sm font-medium rounded-md border transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#1B3B6F] bg-[#1B3B6F] text-white font-semibold'
                          : 'border-[#DCE2EA] bg-white text-[#374151] hover:border-[#1B3B6F] hover:text-[#111827]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="quiz-class-select" className="block text-xs font-semibold text-[#111827] mb-2">
                반 / 소속
              </label>
              <select
                id="quiz-class-select"
                value={classPreset}
                onChange={(e) => setClassPreset(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-white border border-[#DCE2EA] rounded-md text-[#111827] focus:border-[#1B3B6F]"
              >
                {PRESET_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
                <option value="__custom__">직접 입력</option>
              </select>
              {classPreset === '__custom__' && (
                <input
                  type="text"
                  maxLength={20}
                  value={classCustom}
                  onChange={(e) => setClassCustom(e.target.value)}
                  placeholder="예: 2학년 4반 또는 ○○중학교"
                  aria-label="반 또는 소속 직접 입력"
                  className="mt-2.5 w-full h-11 px-3.5 text-sm bg-white border border-[#DCE2EA] rounded-md text-[#111827] placeholder:text-[#556070]/70 focus:border-[#1B3B6F]"
                />
              )}
            </div>

            <div>
              <label htmlFor="quiz-player-name" className="block text-xs font-semibold text-[#111827] mb-2">
                이름 (또는 번호·이름)
              </label>
              <input
                id="quiz-player-name"
                type="text"
                maxLength={20}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="예: 김하늘"
                className="w-full h-11 px-3.5 text-sm bg-white border border-[#DCE2EA] rounded-md text-[#111827] placeholder:text-[#556070]/70 focus:border-[#1B3B6F]"
              />
            </div>

            {formError && (
              <p className="text-xs font-semibold text-[#991B1B]" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1B3B6F] hover:bg-[#142D56] rounded-md transition-colors mt-2"
            >
              <span>10문항 퀴즈 시작</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          {sheetSync.status !== 'connected' && (
            <p className="mt-5 pt-5 border-t border-[#DCE2EA] text-xs text-[#556070] flex flex-wrap items-center justify-between gap-2">
              <span>현재 미리보기 모드입니다. 반 전체 점수를 함께 모으려면 Google 시트를 연결하세요.</span>
              <button
                type="button"
                onClick={onGoDeploy}
                className="font-semibold text-[#1B3B6F] hover:underline underline-offset-4 whitespace-nowrap"
              >
                연결·배포 안내
              </button>
            </p>
          )}
        </div>
      </section>
    );
  }

  if (phase === 'active' && currentQuestion) {
    const answered = selectedOption !== null;
    const isCorrect = answered && selectedOption === currentQuestion.answerIndex;
    const progressPct = Math.round(((currentIdx + (answered ? 1 : 0)) / questions.length) * 100);
    const relatedTerm = terms.find((t) => t.id === currentQuestion.termId);

    return (
      <section className="max-w-3xl mx-auto">
        <div className="bg-white border border-[#DCE2EA] rounded-lg p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#556070] mb-3">
            <span className="font-mono font-medium text-[#111827] tabular-nums">
              문항 {String(currentIdx + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
            </span>
            <span>{currentQuestion.category}</span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#111827]">
              <Clock className="w-3.5 h-3.5 text-[#556070]" aria-hidden="true" />
              <span>{formatTimer(elapsedSec)}</span>
              {answered && <span className="font-sans text-[#556070]">· 일시정지</span>}
            </span>
          </div>

          <svg className="w-full h-1.5 mb-8 rounded-full overflow-hidden" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
            <rect width="100" height="6" fill="#EEF1F5" rx="3" />
            <rect width={progressPct} height="6" fill="#1B3B6F" rx="3" />
          </svg>

          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#111827] leading-[1.55] mb-8">
            {currentQuestion.prompt}
          </h2>

          <div className="space-y-3" role="group" aria-label="보기 선택">
            {currentQuestion.options.map((opt, idx) => {
              let stateClass = 'border-[#DCE2EA] bg-white text-[#111827] hover:border-[#1B3B6F]';
              let statusLabel: ReactNode = null;
              if (answered) {
                if (idx === currentQuestion.answerIndex) {
                  stateClass = 'border-[#166534] bg-[#F0FDF4] text-[#111827] font-medium';
                  statusLabel = (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] ml-auto shrink-0">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>정답</span>
                    </span>
                  );
                } else if (idx === selectedOption) {
                  stateClass = 'border-[#991B1B] bg-[#FEF2F2] text-[#111827]';
                  statusLabel = (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B] ml-auto shrink-0">
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>내 선택</span>
                    </span>
                  );
                } else {
                  stateClass = 'border-[#DCE2EA] bg-[#F8F9FB] text-[#556070]';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-${idx}`}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full min-h-[54px] px-4 py-3.5 text-left text-sm sm:text-[15px] leading-relaxed border rounded-md flex items-start gap-3.5 transition-colors duration-150 ${stateClass}`}
                >
                  <span className="font-mono text-xs font-medium mt-1 shrink-0 tabular-nums">{idx + 1}.</span>
                  <span className="flex-1">{opt}</span>
                  {statusLabel}
                </button>
              );
            })}
          </div>

          {answered ? (
            <div className="mt-8 space-y-6">
              <div className="p-5 sm:p-6 bg-[#F8F9FB] rounded-md space-y-2.5">
                <p className={`text-sm font-semibold ${isCorrect ? 'text-[#166534]' : 'text-[#991B1B]'}`}>
                  {isCorrect ? '정답입니다' : '다시 확인해 보세요'}
                </p>
                <p className="text-sm text-[#374151] leading-[1.75]">{currentQuestion.explanation}</p>
                {relatedTerm && (
                  <p className="text-xs text-[#556070] pt-1">
                    관련 용어:{' '}
                    <button
                      type="button"
                      onClick={() => onOpenTerm(relatedTerm.id)}
                      className="font-semibold text-[#1B3B6F] hover:underline underline-offset-4"
                    >
                      {relatedTerm.ko} ({relatedTerm.en})
                    </button>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-[#556070] hidden sm:inline">Enter 키로도 다음으로 이동할 수 있습니다.</span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="ml-auto inline-flex items-center justify-center gap-2 h-12 px-6 text-sm font-semibold text-white bg-[#1B3B6F] hover:bg-[#142D56] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>{currentIdx + 1 === questions.length ? '결과 확인 및 점수 저장' : '다음 문항'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-7 flex items-center justify-between gap-4 text-xs text-[#556070]">
              <span>보기를 클릭하거나 숫자 키 1–4를 눌러 선택하세요.</span>
              <button
                type="button"
                onClick={() => setPhase('lobby')}
                className="hover:text-[#111827] underline-offset-4 hover:underline whitespace-nowrap"
              >
                처음으로
              </button>
            </div>
          )}
        </div>
      </section>
    );
  }

  // Result view
  const accuracy = Math.round((score / total) * 100);
  const feedback = getScoreFeedback(score, total);
  const reviewItems = reviewOnlyWrong
    ? answers.map((a, idx) => ({ a, idx })).filter((item) => !item.a.isCorrect)
    : answers.map((a, idx) => ({ a, idx }));

  return (
    <section className="max-w-3xl mx-auto space-y-8">
      <div className="bg-white border border-[#DCE2EA] rounded-lg p-6 sm:p-10">
        <p className="text-xs text-[#556070]">
          {resolvedClassName} · {name.trim()} · {role}
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111827] mt-2">
          {feedback.heading}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#374151] leading-[1.8] mt-3">
          {feedback.message}
        </p>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-6 mt-7 border-y border-[#DCE2EA]">
          <div>
            <dt className="text-xs text-[#556070]">점수</dt>
            <dd className="font-serif text-3xl font-bold text-[#111827] mt-1 tabular-nums">
              {score} <span className="font-sans text-sm font-normal text-[#556070]">/ {total}</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#556070]">정답률</dt>
            <dd className="font-serif text-3xl font-bold text-[#111827] mt-1 tabular-nums">{accuracy}%</dd>
          </div>
          <div>
            <dt className="text-xs text-[#556070]">풀이 시간</dt>
            <dd className="font-serif text-2xl sm:text-3xl font-bold text-[#111827] mt-1 tabular-nums">
              {formatDurationKo(elapsedSec)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#556070]">{resolvedClassName} 순위</dt>
            <dd className="font-serif text-2xl sm:text-3xl font-bold text-[#1B3B6F] mt-1 tabular-nums">
              {classRank ? (
                <>
                  {classRank.rank}위{' '}
                  <span className="font-sans text-xs font-normal text-[#556070]">/ {classRank.total}명</span>
                </>
              ) : (
                '-'
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p
            className={
              saveState === 'error'
                ? 'text-[#991B1B] font-semibold'
                : saveState === 'saved'
                ? 'text-[#166534] font-semibold'
                : 'text-[#556070]'
            }
          >
            {saveMessage}
          </p>
          {saveState === 'error' && (
            <button
              type="button"
              onClick={() => void persistScore(answers, elapsedSec)}
              className="font-semibold text-[#1B3B6F] hover:underline underline-offset-4"
            >
              다시 저장 시도
            </button>
          )}
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onGoLeaderboard(resolvedClassName)}
            className="inline-flex items-center justify-center gap-2 h-12 px-6 text-sm font-semibold text-white bg-[#1B3B6F] hover:bg-[#142D56] rounded-md transition-colors whitespace-nowrap"
          >
            <span>반 순위표 보기</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setPhase('lobby')}
            className="inline-flex items-center justify-center gap-2 h-12 px-5 text-sm font-medium text-[#111827] bg-white border border-[#DCE2EA] hover:border-[#1B3B6F] rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>새 10문항 다시 풀기</span>
          </button>
        </div>
      </div>

      {/* Question-by-question review */}
      <div className="bg-white border border-[#DCE2EA] rounded-lg p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#DCE2EA]">
          <h2 className="font-serif text-xl font-bold text-[#111827]">문항별 해설 및 오답 확인</h2>
          <div className="inline-flex p-1 bg-[#EEF1F5] border border-[#DCE2EA] rounded-md text-xs">
            <button
              type="button"
              onClick={() => setReviewOnlyWrong(false)}
              className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                !reviewOnlyWrong ? 'bg-white text-[#111827] font-semibold' : 'text-[#556070]'
              }`}
            >
              전체 ({total})
            </button>
            <button
              type="button"
              onClick={() => setReviewOnlyWrong(true)}
              className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                reviewOnlyWrong ? 'bg-white text-[#111827] font-semibold' : 'text-[#556070]'
              }`}
            >
              오답만 ({total - score})
            </button>
          </div>
        </div>

        {reviewItems.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#556070]">틀린 문항이 없습니다.</p>
        ) : (
          <div className="divide-y divide-[#DCE2EA]">
            {reviewItems.map(({ a, idx }) => {
              const related = terms.find((t) => t.id === a.question.termId);
              return (
                <div key={`${a.question.id}-${idx}`} className="py-5 first:pt-5 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#556070] tabular-nums">
                      문항 {String(idx + 1).padStart(2, '0')} · {a.question.category}
                    </span>
                    <span className={`font-semibold ${a.isCorrect ? 'text-[#166534]' : 'text-[#991B1B]'}`}>
                      {a.isCorrect ? '정답' : '오답'}
                    </span>
                  </div>
                  <p className="text-sm sm:text-[15px] font-semibold text-[#111827] leading-relaxed">
                    {a.question.prompt}
                  </p>
                  {!a.isCorrect && (
                    <p className="text-xs text-[#991B1B]">
                      내 선택: {a.question.options[a.selectedIndex]}
                    </p>
                  )}
                  <p className="text-xs text-[#166534]">
                    정답: {a.question.options[a.question.answerIndex]}
                  </p>
                  <p className="text-xs sm:text-sm text-[#374151] leading-relaxed pt-1">
                    {a.question.explanation}
                  </p>
                  {related && (
                    <button
                      type="button"
                      onClick={() => onOpenTerm(related.id)}
                      className="text-xs font-semibold text-[#1B3B6F] hover:underline underline-offset-4 pt-0.5"
                    >
                      관련 용어 보기: {related.ko}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
