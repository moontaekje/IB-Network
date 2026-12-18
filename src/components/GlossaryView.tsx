import { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Check, ChevronDown, ChevronUp, LayoutGrid, List, Printer, Search, X } from 'lucide-react';
import { AUDIENCE_META, CATEGORY_LIST } from '../data/mypData';
import type { Audience, GlossaryCategory, GlossaryTerm, SheetSyncState } from '../types';
import { EditorialImage } from './EditorialImage';
import { MypModelDiagram } from './MypModelDiagram';

interface GlossaryViewProps {
  terms: GlossaryTerm[];
  audience: Audience;
  studiedIds: string[];
  sheetSync: SheetSyncState;
  onChangeAudience: (aud: Audience) => void;
  onToggleStudied: (termId: string) => void;
  onOpenTerm: (termId: string) => void;
  onStartQuiz: () => void;
  onOpenDeploy: () => void;
}

export function GlossaryView({
  terms,
  audience,
  studiedIds,
  sheetSync,
  onChangeAudience,
  onToggleStudied,
  onOpenTerm,
  onStartQuiz,
  onOpenDeploy,
}: GlossaryViewProps) {
  const [category, setCategory] = useState<GlossaryCategory | '전체'>('전체');
  const [search, setSearch] = useState('');
  const [layout, setLayout] = useState<'card' | 'list'>('card');
  const [onlyUnstudied, setOnlyUnstudied] = useState(false);
  const [showModel, setShowModel] = useState(true);

  const studiedSet = useMemo(() => new Set(studiedIds), [studiedIds]);
  const studiedCount = useMemo(
    () => terms.filter((t) => studiedSet.has(t.id)).length,
    [terms, studiedSet]
  );
  const progressPct = terms.length > 0 ? Math.round((studiedCount / terms.length) * 100) : 0;

  const filteredTerms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return terms.filter((t) => {
      if (category !== '전체' && t.category !== category) return false;
      if (onlyUnstudied && studiedSet.has(t.id)) return false;
      if (!q) return true;
      return (
        t.ko.toLowerCase().includes(q) ||
        t.en.toLowerCase().includes(q) ||
        t.oneLiner.toLowerCase().includes(q) ||
        t.goodLessonBridge.toLowerCase().includes(q) ||
        t.explanations[audience].toLowerCase().includes(q)
      );
    });
  }, [terms, category, onlyUnstudied, studiedSet, search, audience]);

  const handleSelectCategory = (next: GlossaryCategory | '전체', scrollToList = false) => {
    setCategory(next);
    if (scrollToList) {
      document.getElementById('glossary-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resetFilters = () => {
    setCategory('전체');
    setSearch('');
    setOnlyUnstudied(false);
  };

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Print-only header */}
      <div className="hidden print-only pb-4 mb-6 border-b border-[#111827]">
        <p className="text-xs text-[#556070]">관심학교·인증학교 공동 연구 자료 · {AUDIENCE_META[audience].label}</p>
        <h1 className="font-serif text-2xl font-bold text-[#111827] mt-1">MYP 용어길잡이 — IB MYP 핵심 용어 정리</h1>
      </div>

      {/* Editorial Hero Split */}
      <section className="no-print">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center py-2 lg:py-6">
            <p className="text-xs sm:text-sm text-[#556070] mb-5">
              관심학교·인증학교 공동 연구 자료 · 좋은 수업이 곧 IB
            </p>
            <h1 className="font-serif text-[clamp(2.1rem,3.9vw,3.35rem)] font-bold leading-[1.24] tracking-tight text-[#111827] max-w-xl">
              익숙한 좋은 수업의 언어로 만나는 IB MYP
            </h1>
            <p className="text-[15px] sm:text-base text-[#374151] leading-[1.8] max-w-xl mt-6">
              ‘IB’라는 틀에 얽매이기보다 교실 속 작은 수업·평가 변화에서 출발합니다.
              학생·학부모·교원 눈높이에 맞춰 핵심 용어를 먼저 익힌 뒤, 10문항 퀴즈로 점수를 저장하고 반 전체 순위표를 확인해 보세요.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-8">
              <button
                type="button"
                onClick={onStartQuiz}
                className="inline-flex items-center justify-center gap-2 h-12 px-6 text-sm font-semibold text-white bg-[#1B3B6F] hover:bg-[#142D56] rounded-md transition-colors whitespace-nowrap"
              >
                <span>10문항 퀴즈 풀기</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href="#glossary-catalog"
                className="inline-flex items-center gap-1.5 h-12 px-3 text-sm font-medium text-[#111827] hover:text-[#1B3B6F] transition-colors whitespace-nowrap"
              >
                <span>용어 먼저 공부하기</span>
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <figure className="h-full flex flex-col">
              <div className="flex-1 overflow-hidden rounded-lg border border-[#DCE2EA] bg-[#EEF1F5] aspect-[4/3] lg:aspect-auto lg:min-h-[340px]">
                <EditorialImage
                  src="/src/assets/images/hero_classroom_dialogue_1797598195824.jpg"
                  alt="교실 원탁에서 학생들이 노트를 펼치고 IB MYP 동심원 스케치와 함께 대화하는 모습"
                  fallbackTitle="IB MYP 탐구 수업"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="text-xs text-[#556070] mt-2.5">
                질문과 대화로 개념을 연결하는 일상 속 탐구 수업의 한 장면
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Full-width 4-column operational fact strip below hero split */}
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-6 mt-10 border-y border-[#DCE2EA]">
          <div>
            <dt className="text-xs text-[#556070]">수록 용어</dt>
            <dd className="text-sm sm:text-base font-semibold text-[#111827] mt-1 tabular-nums">
              {terms.length}개 핵심 개념 · 5개 영역
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#556070]">맞춤 눈높이</dt>
            <dd className="text-sm sm:text-base font-semibold text-[#111827] mt-1">
              학생 · 학부모 · 교원 전환
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#556070]">학습 확인</dt>
            <dd className="text-sm sm:text-base font-semibold text-[#111827] mt-1 tabular-nums">
              10문항 랜덤 · 점수·시간 기록
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#556070]">점수 저장 연동</dt>
            <dd className="text-sm sm:text-base font-semibold text-[#111827] mt-1">
              {sheetSync.status === 'connected' ? (
                <span>Google 시트 연결됨</span>
              ) : (
                <button
                  type="button"
                  onClick={onOpenDeploy}
                  className="text-left hover:text-[#1B3B6F] hover:underline underline-offset-4 transition-colors"
                >
                  미리보기 · Apps Script 배포
                </button>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* Interactive MYP Framework Overview */}
      <section className="no-print bg-white border border-[#DCE2EA] rounded-lg p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#556070]">구조 한눈에 보기</p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#111827] mt-1">
              다섯 개의 고리로 이어지는 IB MYP
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowModel((v) => !v)}
            className="inline-flex items-center gap-1 h-10 px-3 text-xs font-medium text-[#556070] hover:text-[#111827] transition-colors whitespace-nowrap"
            aria-expanded={showModel}
          >
            <span>{showModel ? '접기' : '펼치기'}</span>
            {showModel ? <ChevronUp className="w-4 h-4" aria-hidden="true" /> : <ChevronDown className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>

        {showModel && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mt-6 pt-6 border-t border-[#DCE2EA]">
            <div className="lg:col-span-4 flex flex-col items-center">
              <MypModelDiagram
                activeCategory={category}
                onSelectCategory={(cat) => handleSelectCategory(cat, false)}
              />
              <p className="text-xs text-[#556070] mt-3 text-center">
                {category === '전체'
                  ? '원을 클릭하면 해당 영역 용어만 골라 봅니다'
                  : `선택됨: ${category} (다시 누르면 전체 보기)`}
              </p>
            </div>
            <div className="lg:col-span-8 divide-y divide-[#DCE2EA]">
              {CATEGORY_LIST.map((item) => {
                const count = terms.filter((t) => t.category === item.id).length;
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectCategory(active ? '전체' : item.id, true)}
                    className={`w-full py-3.5 px-3 -mx-3 rounded-md text-left flex items-baseline justify-between gap-4 transition-colors ${
                      active ? 'bg-[#ECF1F8]' : 'hover:bg-[#F8F9FB]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 min-w-0">
                      <span className="font-mono text-xs text-[#556070] tabular-nums shrink-0">{item.code}.</span>
                      <span className={`text-sm sm:text-[15px] shrink-0 ${active ? 'font-bold text-[#1B3B6F]' : 'font-semibold text-[#111827]'}`}>
                        {item.id}
                      </span>
                      <span className="text-xs sm:text-sm text-[#556070] truncate">{item.summary}</span>
                    </div>
                    <span className="text-xs font-mono text-[#556070] tabular-nums shrink-0">{count}개</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Main Glossary Catalog */}
      <section id="glossary-catalog" className="scroll-mt-24">
        <div className="no-print space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <p className="text-xs text-[#556070]">눈높이별 핵심 정리</p>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                IB MYP 용어 사전
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Audience switcher */}
              <div className="inline-flex p-1 bg-[#EEF1F5] border border-[#DCE2EA] rounded-md" role="group" aria-label="설명 눈높이 선택">
                {(['student', 'parent', 'teacher'] as Audience[]).map((key) => {
                  const active = audience === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onChangeAudience(key)}
                      className={`px-4 py-2 text-xs sm:text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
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
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-[#374151] bg-white border border-[#DCE2EA] hover:border-[#1B3B6F] hover:text-[#111827] rounded-md transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>인쇄용 유인물</span>
              </button>
            </div>
          </div>

          {/* Search & View controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#556070] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="용어, 영문, 약어 검색 (예: SOI, ATL, 루브릭)"
                aria-label="용어 검색"
                className="w-full h-11 pl-10 pr-9 text-sm bg-white border border-[#DCE2EA] rounded-md text-[#111827] placeholder:text-[#556070]/75 focus:border-[#1B3B6F]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#556070] hover:text-[#111827]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setOnlyUnstudied((v) => !v)}
                aria-pressed={onlyUnstudied}
                className={`h-11 px-3.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  onlyUnstudied
                    ? 'border-[#1B3B6F] bg-[#ECF1F8] text-[#1B3B6F] font-semibold'
                    : 'border-[#DCE2EA] bg-white text-[#374151] hover:text-[#111827]'
                }`}
              >
                미학습만 보기
              </button>

              <div className="inline-flex p-1 bg-[#EEF1F5] border border-[#DCE2EA] rounded-md" role="group" aria-label="보기 방식">
                <button
                  type="button"
                  onClick={() => setLayout('card')}
                  aria-pressed={layout === 'card'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    layout === 'card' ? 'bg-white text-[#111827] font-semibold' : 'text-[#556070] hover:text-[#111827]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>카드</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayout('list')}
                  aria-pressed={layout === 'list'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    layout === 'list' ? 'bg-white text-[#111827] font-semibold' : 'text-[#556070] hover:text-[#111827]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>목록표</span>
                </button>
              </div>
            </div>
          </div>

          {/* Domain underline tabs */}
          <div className="flex items-center gap-6 overflow-x-auto border-b border-[#DCE2EA]" role="tablist" aria-label="영역 필터">
            <button
              type="button"
              role="tab"
              aria-selected={category === '전체'}
              onClick={() => setCategory('전체')}
              className={`pb-3 text-sm border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                category === '전체'
                  ? 'border-[#1B3B6F] text-[#111827] font-semibold'
                  : 'border-transparent text-[#556070] hover:text-[#111827]'
              }`}
            >
              전체 ({terms.length})
            </button>
            {CATEGORY_LIST.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.id)}
                  className={`pb-3 text-sm border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#1B3B6F] text-[#111827] font-semibold'
                      : 'border-transparent text-[#556070] hover:text-[#111827]'
                  }`}
                >
                  {cat.id}
                </button>
              );
            })}
          </div>

          {/* Count + study progress bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#556070]">
            <p className="tabular-nums">
              표시 중 <strong className="font-semibold text-[#111827]">{filteredTerms.length}</strong>개
              {' · '}
              {AUDIENCE_META[audience].label} ({AUDIENCE_META[audience].caption})
            </p>
            <div className="flex items-center gap-3">
              <span className="tabular-nums">
                학습 완료 <strong className="font-semibold text-[#111827]">{studiedCount}</strong> / {terms.length} ({progressPct}%)
              </span>
              <svg className="w-28 h-1.5 hidden sm:block rounded-full overflow-hidden" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
                <rect width="100" height="6" fill="#DCE2EA" rx="3" />
                <rect width={progressPct} height="6" fill="#1B3B6F" rx="3" />
              </svg>
            </div>
          </div>
        </div>

        {/* Terms Grid or Table */}
        {filteredTerms.length === 0 ? (
          <div className="mt-8 py-16 text-center bg-white border border-[#DCE2EA] rounded-lg">
            <p className="text-sm text-[#374151]">조건에 맞는 용어가 없습니다.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 h-10 px-4 text-xs font-semibold text-[#1B3B6F] border border-[#1B3B6F] hover:bg-[#ECF1F8] rounded-md transition-colors"
            >
              필터 초기화
            </button>
          </div>
        ) : layout === 'card' ? (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTerms.map((term) => {
              const done = studiedSet.has(term.id);
              return (
                <article
                  key={term.id}
                  className="print-break-avoid bg-white border border-[#DCE2EA] hover:border-[#1B3B6F]/60 rounded-lg p-6 flex flex-col justify-between transition-colors duration-150"
                >
                  <button
                    type="button"
                    onClick={() => onOpenTerm(term.id)}
                    className="text-left block w-full group"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#556070] mb-3">
                      <span className="tabular-nums truncate">
                        {term.index} · {term.category}
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-[#166534] font-semibold shrink-0">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>완료</span>
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#111827] leading-snug group-hover:text-[#1B3B6F] transition-colors">
                      {term.ko}
                    </h3>
                    <p className="text-xs text-[#556070] mt-1 mb-4">{term.en}</p>
                    <p className="text-sm font-medium text-[#111827] leading-relaxed mb-3">
                      {term.oneLiner}
                    </p>
                    <p className="text-sm text-[#374151] leading-relaxed line-clamp-3">
                      {term.explanations[audience]}
                    </p>
                  </button>

                  <div className="no-print mt-5 pt-4 border-t border-[#DCE2EA] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenTerm(term.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B3B6F] hover:text-[#142D56] py-1 whitespace-nowrap"
                    >
                      <span>자세히 보기</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleStudied(term.id)}
                      className={`text-xs font-medium py-1 whitespace-nowrap transition-colors ${
                        done ? 'text-[#166534]' : 'text-[#556070] hover:text-[#111827]'
                      }`}
                    >
                      {done ? '완료 해제' : '학습 완료 표시'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 bg-white border border-[#DCE2EA] rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE2EA] bg-[#F8F9FB] text-xs text-[#556070]">
                  <th className="py-3 px-4 font-medium w-14">번호</th>
                  <th className="py-3 px-4 font-medium min-w-[190px]">용어</th>
                  <th className="py-3 px-4 font-medium min-w-[130px]">영역</th>
                  <th className="py-3 px-4 font-medium min-w-[300px]">한 줄 핵심</th>
                  <th className="no-print py-3 px-4 font-medium w-28 text-right">학습</th>
                </tr>
              </thead>
              <tbody>
                {filteredTerms.map((term) => {
                  const done = studiedSet.has(term.id);
                  return (
                    <tr
                      key={term.id}
                      onClick={() => onOpenTerm(term.id)}
                      className="border-b border-[#DCE2EA] last:border-b-0 hover:bg-[#F8F9FB] cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-4 font-mono text-xs text-[#556070] tabular-nums align-top">
                        {term.index}
                      </td>
                      <td className="py-4 px-4 align-top">
                        <p className="font-semibold text-[#111827]">{term.ko}</p>
                        <p className="text-xs text-[#556070] mt-0.5">{term.en}</p>
                      </td>
                      <td className="py-4 px-4 text-xs text-[#556070] align-top whitespace-nowrap">
                        {term.category}
                      </td>
                      <td className="py-4 px-4 text-[#374151] leading-relaxed align-top">
                        {term.oneLiner}
                      </td>
                      <td className="no-print py-4 px-4 text-right align-top">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStudied(term.id);
                          }}
                          className={`text-xs font-medium whitespace-nowrap ${
                            done ? 'text-[#166534] font-semibold' : 'text-[#556070] hover:text-[#111827]'
                          }`}
                        >
                          {done ? '완료됨' : '완료 체크'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Workshop & Network Rhythm Section */}
      <section className="no-print pt-12 border-t border-[#DCE2EA] space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 overflow-hidden rounded-lg border border-[#DCE2EA] bg-[#EEF1F5] aspect-[16/9] lg:aspect-auto">
            <EditorialImage
              src="/src/assets/images/editorial_library_study_1797598195754.jpg"
              alt="자연광이 드는 학교 도서관에서 학생들이 함께 자료를 탐색하는 모습"
              fallbackTitle="열린 학습 공간"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 bg-white border border-[#DCE2EA] rounded-lg p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs text-[#556070]">네트워크 운영 철학</p>
              <h2 className="font-serif text-2xl font-bold text-[#111827] leading-snug mt-2">
                좋은 수업을 함께 만들면, 그것이 곧 IB입니다
              </h2>
              <p className="text-sm text-[#374151] leading-[1.8] mt-4">
                학교마다 여건과 출발선은 다릅니다. 관심학교의 솔직한 고민과 인증학교의 실천 사례를 나누며,
                거창한 형식보다 학생의 성장을 돕는 작은 수업·평가 변화부터 함께 쌓아 갑니다.
              </p>
            </div>
            <div className="aspect-[16/9] overflow-hidden rounded bg-[#EEF1F5]">
              <EditorialImage
                src="/src/assets/images/editorial_workshop_notes_1797598196889.jpg"
                alt="교원 연수용 노트와 참고 카드가 정돈된 책상"
                fallbackTitle="연수 참고 자료"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="pt-5 border-t border-[#DCE2EA]">
            <p className="font-mono text-xs text-[#556070]">01 · 15분</p>
            <h3 className="font-serif text-lg font-bold text-[#111827] mt-1.5">학생 수업 · 오리엔테이션</h3>
            <p className="text-sm text-[#374151] leading-relaxed mt-2">
              ‘학생용’으로 전환해 핵심 용어를 10분간 탐색한 뒤, 바로 10문항 퀴즈를 풀고 우리 반 순위표를 함께 확인합니다.
            </p>
          </div>
          <div className="pt-5 border-t border-[#DCE2EA]">
            <p className="font-mono text-xs text-[#556070]">02 · 20분</p>
            <h3 className="font-serif text-lg font-bold text-[#111827] mt-1.5">학부모 설명회 · 연수</h3>
            <p className="text-sm text-[#374151] leading-relaxed mt-2">
              ‘학부모용’ 보기와 ‘인쇄용 유인물’을 활용해 평가 기준 A–D, 최적 적합성 등 궁금증이 많은 개념을 쉽게 안내합니다.
            </p>
          </div>
          <div className="pt-5 border-t border-[#DCE2EA]">
            <p className="font-mono text-xs text-[#556070]">03 · 30분</p>
            <h3 className="font-serif text-lg font-bold text-[#111827] mt-1.5">교원 공동 연구 · 협의회</h3>
            <p className="text-sm text-[#374151] leading-relaxed mt-2">
              용어 상세 창의 ‘세 관점 한눈에 비교’로 표현을 다듬고, Google 시트 ‘용어목록’ 탭에 우리 학교 사례를 직접 덧붙입니다.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom Quiz CTA */}
      <section className="no-print bg-[#1B3B6F] text-white rounded-lg p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-xs text-white/75 tracking-wide">학습 확인 · 10문항</p>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-2">
            이제 10문항 퀴즈로 배운 내용을 확인해 보세요
          </h2>
          <p className="text-sm text-white/85 leading-relaxed mt-2.5">
            5개 영역에서 균형 있게 뽑은 10문항이 무작위로 출제됩니다. 완료하면 점수와 풀이 시간이 저장되어 반 전체 순위표에 반영됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartQuiz}
          className="inline-flex items-center justify-center gap-2 h-12 px-6 text-sm font-semibold text-[#111827] bg-white hover:bg-[#EEF1F5] rounded-md transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
        >
          <span>10문항 퀴즈 시작</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
