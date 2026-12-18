import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { DeployView } from './components/DeployView';
import { GlossaryView } from './components/GlossaryView';
import { LeaderboardView } from './components/LeaderboardView';
import { QuizView } from './components/QuizView';
import { TermDrawer } from './components/TermDrawer';
import { DEFAULT_QUIZZES, DEFAULT_TERMS, SAMPLE_WORKSHOP_LEADERBOARD } from './data/mypData';
import type {
  AppView,
  Audience,
  GlossaryTerm,
  LeaderboardEntry,
  ParticipantRole,
  QuizQuestion,
  SheetSyncState,
} from './types';
import { formatNowKst, sortLeaderboard } from './utils/quizHelpers';
import {
  fetchSheetInit,
  fetchSheetLeaderboard,
  isValidAppsScriptUrl,
  loadAudience,
  loadLocalScores,
  loadSavedScriptUrl,
  loadStudiedIds,
  saveAudience,
  saveLocalScores,
  saveScriptUrl,
  saveStudiedIds,
  submitScoreToSheet,
} from './utils/sheetsClient';

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'glossary', label: '용어 정리' },
  { id: 'quiz', label: '10문항 퀴즈' },
  { id: 'leaderboard', label: '반 순위표' },
  { id: 'deploy', label: '배포 코드' },
];

export default function App() {
  const [view, setView] = useState<AppView>('glossary');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [terms, setTerms] = useState<GlossaryTerm[]>(DEFAULT_TERMS);
  const [quizzes, setQuizzes] = useState<QuizQuestion[]>(DEFAULT_QUIZZES);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => sortLeaderboard(loadLocalScores()));

  const [audience, setAudience] = useState<Audience>(() => loadAudience());
  const [studiedIds, setStudiedIds] = useState<string[]>(() => loadStudiedIds());
  const [drawerTermId, setDrawerTermId] = useState<string | null>(null);
  const [lastRecordId, setLastRecordId] = useState<string | null>(null);
  const [lbInitialClass, setLbInitialClass] = useState<string>('전체');
  const [isRefreshingLb, setIsRefreshingLb] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [sheetSync, setSheetSync] = useState<SheetSyncState>(() => ({
    scriptUrl: loadSavedScriptUrl(),
    status: 'local',
    lastSyncedAt: null,
    errorMessage: null,
  }));

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  const connectSheet = useCallback(async (url: string, silent = false) => {
    setSheetSync((prev) => ({ ...prev, scriptUrl: url, status: 'connecting', errorMessage: null }));
    try {
      const data = await fetchSheetInit(url);
      if (data.terms.length > 0) setTerms(data.terms);
      if (data.quizzes.length > 0) setQuizzes(data.quizzes);
      setLeaderboard(sortLeaderboard(data.leaderboard));
      saveScriptUrl(url);
      setSheetSync({
        scriptUrl: url,
        status: 'connected',
        lastSyncedAt: data.updatedAt || formatNowKst(),
        errorMessage: null,
      });
      if (!silent) notify('Google 시트에 연결했습니다.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '알 수 없는 연결 오류';
      setSheetSync({
        scriptUrl: url,
        status: 'error',
        lastSyncedAt: null,
        errorMessage: msg,
      });
      if (!silent) notify('Google 시트 연결에 실패했습니다.');
    }
  }, [notify]);

  // Auto-reconnect if the user previously saved a valid Apps Script URL
  useEffect(() => {
    const saved = loadSavedScriptUrl();
    if (saved && isValidAppsScriptUrl(saved)) {
      void connectSheet(saved, true);
    }
  }, [connectSheet]);

  const handleDisconnectSheet = () => {
    saveScriptUrl('');
    setTerms(DEFAULT_TERMS);
    setQuizzes(DEFAULT_QUIZZES);
    setLeaderboard(sortLeaderboard(loadLocalScores()));
    setSheetSync({ scriptUrl: '', status: 'local', lastSyncedAt: null, errorMessage: null });
    notify('Google 시트 연결을 해제하고 미리보기 모드로 전환했습니다.');
  };

  const handleChangeAudience = (next: Audience) => {
    setAudience(next);
    saveAudience(next);
  };

  const handleToggleStudied = (termId: string) => {
    setStudiedIds((prev) => {
      const next = prev.includes(termId) ? prev.filter((id) => id !== termId) : [...prev, termId];
      saveStudiedIds(next);
      return next;
    });
  };

  const navigate = (nextView: AppView, classFilter?: string) => {
    if (classFilter) setLbInitialClass(classFilter);
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRefreshLeaderboard = async () => {
    if (sheetSync.status === 'connected' && sheetSync.scriptUrl) {
      setIsRefreshingLb(true);
      try {
        const latest = await fetchSheetLeaderboard(sheetSync.scriptUrl);
        setLeaderboard(sortLeaderboard(latest));
        setSheetSync((prev) => ({ ...prev, lastSyncedAt: formatNowKst() }));
        notify('Google 시트 최신 순위표를 불러왔습니다.');
      } catch (err) {
        notify(err instanceof Error ? err.message : '순위표 새로고침에 실패했습니다.');
      } finally {
        setIsRefreshingLb(false);
      }
      return;
    }
    setLeaderboard(sortLeaderboard(loadLocalScores()));
    notify('순위표를 새로고침했습니다.');
  };

  const handleSubmitQuizResult = async (payload: {
    name: string;
    className: string;
    role: ParticipantRole;
    score: number;
    total: number;
    durationSec: number;
  }): Promise<{ ok: boolean; message: string; recordId?: string }> => {
    if (sheetSync.status === 'connected' && sheetSync.scriptUrl) {
      try {
        const res = await submitScoreToSheet(sheetSync.scriptUrl, payload);
        setLeaderboard(sortLeaderboard(res.leaderboard));
        if (res.record?.recordId) setLastRecordId(res.record.recordId);
        return {
          ok: true,
          message: 'Google 시트(퀴즈기록)에 점수가 저장되었습니다.',
          recordId: res.record?.recordId,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Google 시트 저장 중 오류가 발생했습니다.',
        };
      }
    }

    const record: LeaderboardEntry = {
      recordId: `L-${Date.now()}`,
      timestamp: formatNowKst(),
      name: payload.name,
      className: payload.className,
      role: payload.role,
      score: payload.score,
      total: payload.total,
      durationSec: payload.durationSec,
      accuracy: Math.round((payload.score / payload.total) * 100),
    };
    setLeaderboard((prev) => {
      const next = sortLeaderboard([record, ...prev]);
      saveLocalScores(next);
      return next;
    });
    setLastRecordId(record.recordId);
    return {
      ok: true,
      message: '이 브라우저에 임시 저장되었습니다. (Google 시트 연결 시 전체 공유 가능)',
      recordId: record.recordId,
    };
  };

  const handleLoadSampleData = () => {
    setLeaderboard((prev) => {
      const existingIds = new Set(prev.map((e) => e.recordId));
      const additions = SAMPLE_WORKSHOP_LEADERBOARD.filter((s) => !existingIds.has(s.recordId));
      const next = sortLeaderboard([...prev, ...additions]);
      saveLocalScores(next);
      return next;
    });
    notify('연수 시연용 예시 기록 6건을 불러왔습니다.');
  };

  const handleClearSampleData = () => {
    setLeaderboard((prev) => {
      const next = prev.filter((e) => !e.isSample);
      saveLocalScores(next);
      return next;
    });
    notify('시연용 예시 기록을 지웠습니다.');
  };

  const activeTerm = useMemo(
    () => (drawerTermId ? terms.find((t) => t.id === drawerTermId) ?? null : null),
    [drawerTermId, terms]
  );

  const studiedCount = useMemo(() => {
    const set = new Set(studiedIds);
    return terms.filter((t) => set.has(t.id)).length;
  }, [terms, studiedIds]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#111827]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#DCE2EA]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('glossary')}
            className="font-serif text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          >
            MYP 용어길잡이
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#556070]" aria-label="주요 메뉴">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#1B3B6F] text-[#111827] font-semibold'
                      : 'border-transparent hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate(view === 'quiz' ? 'glossary' : 'quiz')}
              className="h-10 px-4 text-xs sm:text-sm font-semibold text-white bg-[#1B3B6F] hover:bg-[#142D56] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {view === 'quiz' ? '용어 보기' : '퀴즈 시작'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-md border border-[#DCE2EA] text-[#111827]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#DCE2EA] bg-white px-5 py-3" aria-label="모바일 메뉴">
            <div className="flex flex-col">
              {NAV_ITEMS.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`py-3 text-left text-sm border-b border-[#EEF1F5] last:border-b-0 ${
                      active ? 'font-semibold text-[#1B3B6F]' : 'text-[#374151]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {view === 'glossary' && (
          <GlossaryView
            terms={terms}
            audience={audience}
            studiedIds={studiedIds}
            sheetSync={sheetSync}
            onChangeAudience={handleChangeAudience}
            onToggleStudied={handleToggleStudied}
            onOpenTerm={setDrawerTermId}
            onStartQuiz={() => navigate('quiz')}
            onOpenDeploy={() => navigate('deploy')}
          />
        )}

        {view === 'quiz' && (
          <QuizView
            terms={terms}
            quizPool={quizzes}
            audience={audience}
            studiedCount={studiedCount}
            sheetSync={sheetSync}
            leaderboard={leaderboard}
            lastRecordId={lastRecordId}
            onSubmitResult={handleSubmitQuizResult}
            onOpenTerm={setDrawerTermId}
            onGoGlossary={() => navigate('glossary')}
            onGoLeaderboard={(cls) => navigate('leaderboard', cls)}
            onGoDeploy={() => navigate('deploy')}
          />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView
            entries={leaderboard}
            sheetSync={sheetSync}
            lastRecordId={lastRecordId}
            initialClassFilter={lbInitialClass}
            isRefreshing={isRefreshingLb}
            onRefresh={() => void handleRefreshLeaderboard()}
            onGoQuiz={() => navigate('quiz')}
            onLoadSampleData={handleLoadSampleData}
            onClearSampleData={handleClearSampleData}
            onGoDeploy={() => navigate('deploy')}
          />
        )}

        {view === 'deploy' && (
          <DeployView
            sheetSync={sheetSync}
            termCount={terms.length}
            quizCount={quizzes.length}
            onConnect={connectSheet}
            onDisconnect={handleDisconnectSheet}
            onNotify={notify}
          />
        )}
      </main>

      <TermDrawer
        term={activeTerm}
        allTerms={terms}
        audience={audience}
        isStudied={Boolean(activeTerm && studiedIds.includes(activeTerm.id))}
        onChangeAudience={handleChangeAudience}
        onToggleStudied={handleToggleStudied}
        onSelectTerm={setDrawerTermId}
        onClose={() => setDrawerTermId(null)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 text-sm font-medium text-white bg-[#111827] rounded-md shadow-lg max-w-[90vw] text-center"
        >
          {toast}
        </div>
      )}

      <footer className="no-print border-t border-[#DCE2EA] bg-white mt-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#556070]">
          <p>
            MYP 용어길잡이 · ‘좋은 수업을 함께 만들어가다 보면 그것이 곧 IB’ · IB MYP 관심학교·인증학교 공동 연구 자료
          </p>
          <p className="whitespace-nowrap">
            {sheetSync.status === 'connected' ? 'Google 시트 연동 중' : '브라우저 미리보기 모드'}
          </p>
        </div>
      </footer>
    </div>
  );
}
