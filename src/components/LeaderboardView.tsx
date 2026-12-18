import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import type { LeaderboardEntry, ParticipantRole, SheetSyncState } from '../types';
import { dedupeBestByPerson, formatShortTimestamp, formatTimer, sortLeaderboard } from '../utils/quizHelpers';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  sheetSync: SheetSyncState;
  lastRecordId: string | null;
  initialClassFilter: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onGoQuiz: () => void;
  onLoadSampleData: () => void;
  onClearSampleData: () => void;
  onGoDeploy: () => void;
}

export function LeaderboardView({
  entries,
  sheetSync,
  lastRecordId,
  initialClassFilter,
  isRefreshing,
  onRefresh,
  onGoQuiz,
  onLoadSampleData,
  onClearSampleData,
  onGoDeploy,
}: LeaderboardViewProps) {
  const [classFilter, setClassFilter] = useState<string>(initialClassFilter || '전체');
  const [roleFilter, setRoleFilter] = useState<ParticipantRole | '전체'>('전체');
  const [bestOnly, setBestOnly] = useState(true);

  useEffect(() => {
    if (initialClassFilter) setClassFilter(initialClassFilter);
  }, [initialClassFilter]);

  const classOptions = useMemo(() => {
    const unique = new Set<string>();
    entries.forEach((e) => unique.add(e.className));
    return ['전체', ...Array.from(unique).sort((a, b) => a.localeCompare(b, 'ko'))];
  }, [entries]);

  // If selected class disappears (e.g. sample cleared), fall back to 전체
  const activeClassFilter = classOptions.includes(classFilter) ? classFilter : '전체';

  const hasSampleData = useMemo(() => entries.some((e) => e.isSample), [entries]);

  const rows = useMemo(() => {
    const filtered = entries.filter((e) => {
      if (activeClassFilter !== '전체' && e.className !== activeClassFilter) return false;
      if (roleFilter !== '전체' && e.role !== roleFilter) return false;
      return true;
    });
    return bestOnly ? dedupeBestByPerson(filtered) : sortLeaderboard(filtered);
  }, [entries, activeClassFilter, roleFilter, bestOnly]);

  const stats = useMemo(() => {
    if (rows.length === 0) return { count: 0, avgScore: '0.0', avgSec: 0 };
    const sumScore = rows.reduce((acc, r) => acc + r.score, 0);
    const sumSec = rows.reduce((acc, r) => acc + r.durationSec, 0);
    return {
      count: rows.length,
      avgScore: (sumScore / rows.length).toFixed(1),
      avgSec: Math.round(sumSec / rows.length),
    };
  }, [rows]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DCE2EA]">
        <div>
          <p className="text-xs text-[#556070]">
            정답 수 우선 · 동점 시 풀이 시간 짧은 순 ·{' '}
            {sheetSync.status === 'connected' ? 'Google 시트 실시간' : '브라우저 미리보기'}
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#111827] mt-2">반 전체 순위표</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {sheetSync.status !== 'connected' && hasSampleData && (
            <button
              type="button"
              onClick={onClearSampleData}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-[#556070] bg-white border border-[#DCE2EA] hover:border-[#991B1B] hover:text-[#991B1B] rounded-md transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>예시 기록 지우기</span>
            </button>
          )}
          {sheetSync.status !== 'connected' && !hasSampleData && (
            <button
              type="button"
              onClick={onLoadSampleData}
              className="h-10 px-3.5 text-xs font-medium text-[#374151] bg-white border border-[#DCE2EA] hover:border-[#1B3B6F] hover:text-[#111827] rounded-md transition-colors whitespace-nowrap"
            >
              연수 시연용 예시 6건 보기
            </button>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-semibold text-[#111827] bg-white border border-[#DCE2EA] hover:border-[#1B3B6F] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isRefreshing ? '불러오는 중' : '새로고침'}</span>
          </button>
        </div>
      </div>

      {/* Filter controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="sr-only" htmlFor="leaderboard-class-filter">
            반 / 소속 필터
          </label>
          <select
            id="leaderboard-class-filter"
            value={activeClassFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="h-10 px-3.5 text-sm bg-white border border-[#DCE2EA] rounded-md text-[#111827] focus:border-[#1B3B6F]"
          >
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                {cls === '전체' ? '전체 반 · 소속' : cls}
              </option>
            ))}
          </select>

          <div className="inline-flex p-1 bg-[#EEF1F5] border border-[#DCE2EA] rounded-md text-xs" role="group" aria-label="참여자 구분 필터">
            {(['전체', '학생', '학부모', '교원'] as const).map((r) => {
              const active = roleFilter === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap ${
                    active ? 'bg-white text-[#111827] font-semibold' : 'text-[#556070] hover:text-[#111827]'
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setBestOnly((v) => !v)}
          aria-pressed={bestOnly}
          className={`h-10 px-3.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap self-start md:self-auto ${
            bestOnly
              ? 'border-[#1B3B6F] bg-[#ECF1F8] text-[#1B3B6F] font-semibold'
              : 'border-[#DCE2EA] bg-white text-[#374151] hover:text-[#111827]'
          }`}
        >
          {bestOnly ? '최고 기록만 보기 (1인 1기록)' : '전체 응시 기록 보기'}
        </button>
      </div>

      {/* Summary metrics strip */}
      <dl className="grid grid-cols-3 gap-6 py-5 border-y border-[#DCE2EA]">
        <div>
          <dt className="text-xs text-[#556070]">표시 인원</dt>
          <dd className="text-base sm:text-lg font-semibold text-[#111827] mt-1 tabular-nums">{stats.count}명</dd>
        </div>
        <div>
          <dt className="text-xs text-[#556070]">평균 점수</dt>
          <dd className="text-base sm:text-lg font-semibold text-[#111827] mt-1 tabular-nums">{stats.avgScore} / 10</dd>
        </div>
        <div>
          <dt className="text-xs text-[#556070]">평균 풀이 시간</dt>
          <dd className="text-base sm:text-lg font-semibold text-[#111827] mt-1 font-mono tabular-nums">
            {formatTimer(stats.avgSec)}
          </dd>
        </div>
      </dl>

      {/* Top 3 Honors */}
      {rows.length >= 3 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {rows.slice(0, 3).map((entry, idx) => (
            <div
              key={entry.recordId}
              className={`bg-white border rounded-lg p-5 ${
                idx === 0 ? 'border-[#1B3B6F]' : 'border-[#DCE2EA]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <span className={`font-serif text-2xl font-bold tabular-nums ${idx === 0 ? 'text-[#1B3B6F]' : 'text-[#556070]'}`}>
                  0{idx + 1}
                </span>
                <span className="font-mono text-sm font-semibold text-[#111827] tabular-nums">
                  {entry.score} / {entry.total} · {formatTimer(entry.durationSec)}
                </span>
              </div>
              <p className="text-base font-bold text-[#111827] truncate">{entry.name}</p>
              <p className="text-xs text-[#556070] mt-1">
                {entry.className} · {entry.role}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Full Table or Empty State */}
      {rows.length === 0 ? (
        <div className="py-16 px-6 text-center bg-white border border-[#DCE2EA] rounded-lg space-y-4">
          <p className="font-serif text-xl font-bold text-[#111827]">아직 등록된 기록이 없습니다</p>
          <p className="text-sm text-[#556070] max-w-md mx-auto leading-relaxed">
            10문항 퀴즈를 풀면 점수가 바로 순위표에 표시됩니다.
            {sheetSync.status !== 'connected' && ' 실제 반 전체 순위를 함께 모으려면 배포 코드 탭에서 Google 시트를 연결해 주세요.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onGoQuiz}
              className="h-11 px-5 text-sm font-semibold text-white bg-[#1B3B6F] hover:bg-[#142D56] rounded-md transition-colors whitespace-nowrap"
            >
              10문항 퀴즈 풀기
            </button>
            {sheetSync.status !== 'connected' && (
              <button
                type="button"
                onClick={onLoadSampleData}
                className="h-11 px-5 text-sm font-medium text-[#111827] bg-white border border-[#DCE2EA] hover:border-[#1B3B6F] rounded-md transition-colors whitespace-nowrap"
              >
                시연용 예시 6건 불러오기
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE2EA] rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DCE2EA] bg-[#F8F9FB] text-xs text-[#556070]">
                <th className="py-3 px-4 font-medium w-16">순위</th>
                <th className="py-3 px-4 font-medium">이름</th>
                <th className="py-3 px-4 font-medium">반 / 소속</th>
                <th className="py-3 px-4 font-medium">구분</th>
                <th className="py-3 px-4 font-medium text-right">점수</th>
                <th className="py-3 px-4 font-medium text-right">풀이 시간</th>
                <th className="py-3 px-4 font-medium text-right">제출 시각</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry, idx) => {
                const isMine = Boolean(lastRecordId && entry.recordId === lastRecordId);
                return (
                  <tr
                    key={entry.recordId}
                    className={`border-b border-[#DCE2EA] last:border-b-0 ${isMine ? 'bg-[#ECF1F8]' : ''}`}
                  >
                    <td className={`py-3.5 px-4 font-mono text-xs font-semibold tabular-nums ${idx < 3 ? 'text-[#1B3B6F]' : 'text-[#556070]'}`}>
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#111827] whitespace-nowrap">
                      <span>{entry.name}</span>
                      {isMine && <span className="text-xs font-semibold text-[#1B3B6F] ml-2">내 기록</span>}
                    </td>
                    <td className="py-3.5 px-4 text-[#374151] whitespace-nowrap">{entry.className}</td>
                    <td className="py-3.5 px-4 text-xs text-[#556070] whitespace-nowrap">{entry.role}</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#111827] text-right tabular-nums whitespace-nowrap">
                      {entry.score} / {entry.total}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#374151] text-right tabular-nums whitespace-nowrap">
                      {formatTimer(entry.durationSec)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#556070] text-right tabular-nums whitespace-nowrap">
                      {formatShortTimestamp(entry.timestamp)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {sheetSync.status !== 'connected' && (
        <p className="text-xs text-[#556070] flex flex-wrap items-center justify-between gap-2 pt-2">
          <span>미리보기 모드에서는 이 브라우저에 저장된 기록만 보입니다.</span>
          <button
            type="button"
            onClick={onGoDeploy}
            className="font-semibold text-[#1B3B6F] hover:underline underline-offset-4 whitespace-nowrap"
          >
            Google 시트 배포 방법 보기
          </button>
        </p>
      )}
    </section>
  );
}
