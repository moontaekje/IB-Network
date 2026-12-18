import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { AUDIENCE_META } from '../data/mypData';
import type { Audience, GlossaryTerm } from '../types';

interface TermDrawerProps {
  term: GlossaryTerm | null;
  allTerms: GlossaryTerm[];
  audience: Audience;
  isStudied: boolean;
  onChangeAudience: (aud: Audience) => void;
  onToggleStudied: (termId: string) => void;
  onSelectTerm: (termId: string) => void;
  onClose: () => void;
}

export function TermDrawer({
  term,
  allTerms,
  audience,
  isStudied,
  onChangeAudience,
  onToggleStudied,
  onSelectTerm,
  onClose,
}: TermDrawerProps) {
  const [compareAll, setCompareAll] = useState(false);

  useEffect(() => {
    setCompareAll(false);
  }, [term?.id]);

  useEffect(() => {
    if (!term) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [term, onClose]);

  if (!term) return null;

  const currentIdx = allTerms.findIndex((t) => t.id === term.id);
  const prevTerm = currentIdx > 0 ? allTerms[currentIdx - 1] : null;
  const nextTerm = currentIdx >= 0 && currentIdx < allTerms.length - 1 ? allTerms[currentIdx + 1] : null;
  const relatedTerms = term.relatedIds
    .map((id) => allTerms.find((t) => t.id === id))
    .filter((t): t is GlossaryTerm => Boolean(t));

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="drawer-term-title">
      <div
        className="fixed inset-0 bg-[#111827]/35 transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-2xl h-full bg-white border-l border-[#DCE2EA] overflow-y-auto flex flex-col">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#DCE2EA] px-6 sm:px-8 h-16 flex items-center justify-between gap-4 shrink-0">
          <p className="text-xs text-[#556070] tabular-nums truncate">
            {term.index} · {term.category}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleStudied(term.id)}
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                isStudied
                  ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                  : 'border-[#DCE2EA] bg-white text-[#374151] hover:border-[#1B3B6F] hover:text-[#111827]'
              }`}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isStudied ? '학습 완료됨' : '학습 완료 표시'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="상세 창 닫기"
              className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#556070] hover:text-[#111827] hover:bg-[#EEF1F5] transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 py-8 space-y-8 flex-1">
          <div>
            <h2 id="drawer-term-title" className="font-serif text-3xl font-bold text-[#111827] leading-tight">
              {term.ko}
            </h2>
            <p className="text-sm text-[#556070] mt-1.5">{term.en}</p>
            <p className="text-base font-medium text-[#111827] leading-relaxed mt-5">
              {term.oneLiner}
            </p>
          </div>

          <section className="pt-6 border-t border-[#DCE2EA]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="inline-flex p-1 bg-[#EEF1F5] border border-[#DCE2EA] rounded-md" role="group" aria-label="눈높이 선택">
                {(['student', 'parent', 'teacher'] as Audience[]).map((key) => {
                  const active = !compareAll && audience === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        onChangeAudience(key);
                        setCompareAll(false);
                      }}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        active ? 'bg-[#1B3B6F] text-white font-semibold' : 'text-[#374151] hover:text-[#111827]'
                      }`}
                    >
                      {AUDIENCE_META[key].label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setCompareAll((v) => !v)}
                className="text-xs font-semibold text-[#1B3B6F] hover:underline underline-offset-4 whitespace-nowrap"
              >
                {compareAll ? '한 관점씩 보기' : '세 관점 한눈에 비교'}
              </button>
            </div>

            {compareAll ? (
              <div className="divide-y divide-[#DCE2EA]">
                {(['student', 'parent', 'teacher'] as Audience[]).map((key) => (
                  <div key={key} className="py-4 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold text-[#1B3B6F] mb-1.5">
                      {AUDIENCE_META[key].label} · {AUDIENCE_META[key].caption}
                    </p>
                    <p className="text-[15px] text-[#374151] leading-[1.8]">{term.explanations[key]}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[15px] text-[#374151] leading-[1.85]">{term.explanations[audience]}</p>
            )}
          </section>

          <section className="p-5 sm:p-6 bg-[#F8F9FB] border border-[#DCE2EA] rounded-lg space-y-2">
            <h3 className="font-sans text-xs font-semibold text-[#111827]">우리 교실의 출발점</h3>
            <p className="text-sm text-[#374151] leading-[1.75]">{term.goodLessonBridge}</p>
          </section>

          <section className="space-y-2">
            <p className="text-xs text-[#556070]">교실 실천 사례 · {term.caseStage}</p>
            <p className="text-[15px] text-[#374151] leading-[1.75]">{term.classroomExample}</p>
          </section>

          <section className="py-5 border-y border-[#DCE2EA] space-y-2">
            <h3 className="font-sans text-xs font-semibold text-[#111827]">퀴즈 핵심 포인트</h3>
            <p className="text-sm text-[#374151] leading-[1.75]">{term.checkPoint}</p>
          </section>

          <section className="space-y-2">
            <p className="text-xs text-[#556070]">함께 나누는 질문</p>
            <p className="font-serif text-lg text-[#111827] leading-relaxed">“{term.conversationPrompt}”</p>
          </section>

          {relatedTerms.length > 0 && (
            <section className="pt-5 border-t border-[#DCE2EA]">
              <p className="text-xs text-[#556070] mb-3">연결된 용어</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                {relatedTerms.map((rt, idx) => (
                  <span key={rt.id} className="inline-flex items-center gap-3">
                    {idx > 0 && <span className="text-[#DCE2EA]" aria-hidden="true">/</span>}
                    <button
                      type="button"
                      onClick={() => onSelectTerm(rt.id)}
                      className="text-[#1B3B6F] font-medium hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      {rt.ko}
                    </button>
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="px-6 sm:px-8 py-4 border-t border-[#DCE2EA] bg-[#F8F9FB] flex items-center justify-between gap-4 text-sm shrink-0">
          {prevTerm ? (
            <button
              type="button"
              onClick={() => onSelectTerm(prevTerm.id)}
              className="inline-flex items-center gap-1.5 text-[#374151] hover:text-[#111827] transition-colors truncate"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{prevTerm.ko}</span>
            </button>
          ) : (
            <span />
          )}
          {nextTerm ? (
            <button
              type="button"
              onClick={() => onSelectTerm(nextTerm.id)}
              className="inline-flex items-center gap-1.5 text-[#374151] hover:text-[#111827] transition-colors truncate text-right"
            >
              <span className="truncate">{nextTerm.ko}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <span />
          )}
        </div>
      </aside>
    </div>
  );
}
