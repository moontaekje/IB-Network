import { type FormEvent, useMemo, useState } from 'react';
import { Check, Copy, Download, Link2, Unlink } from 'lucide-react';
import codeGsRaw from '../apps-script/Code.gs?raw';
import indexHtmlRaw from '../apps-script/index.html?raw';
import type { SheetSyncState } from '../types';
import { isValidAppsScriptUrl } from '../utils/sheetsClient';

interface DeployViewProps {
  sheetSync: SheetSyncState;
  termCount: number;
  quizCount: number;
  onConnect: (url: string) => Promise<void>;
  onDisconnect: () => void;
  onNotify: (msg: string) => void;
}

const DEPLOY_STEPS = [
  {
    num: '01',
    title: '새 Google 스프레드시트 만들기',
    detail: 'Google 드라이브에서 새 스프레드시트를 만들고 제목을 입력합니다. (예: 2026 IB MYP 용어집 및 퀴즈)',
  },
  {
    num: '02',
    title: 'Apps Script 편집기 열기',
    detail: '스프레드시트 상단 메뉴에서 [확장 프로그램] → [Apps Script]를 클릭합니다.',
  },
  {
    num: '03',
    title: 'Code.gs 코드 붙여넣기',
    detail: '기본으로 열려 있는 Code.gs의 기존 내용을 모두 지우고, 아래에서 복사한 Code.gs 전체를 붙여넣은 뒤 저장(Ctrl+S)합니다.',
  },
  {
    num: '04',
    title: 'index.html 파일 추가하기',
    detail: '왼쪽 [파일] 옆의 [+] → [HTML]을 선택하고 파일명을 정확히 index로 입력합니다. 생성된 index.html의 기본 코드를 모두 지우고 아래 index.html 전체를 붙여넣어 저장합니다.',
  },
  {
    num: '05',
    title: '초기 시트 생성 및 권한 승인',
    detail: '상단 실행 함수 목록에서 setupSheets를 선택하고 [실행]을 누릅니다. 권한 검토 창이 뜨면 본인 계정을 선택한 뒤 [고급] → [(안전하지 않음)(으)로 이동] → [허용]을 누릅니다. 시트에 용어목록·퀴즈문항·퀴즈기록 3개 탭이 자동 생성됩니다.',
  },
  {
    num: '06',
    title: '웹 앱 배포 및 학생·학부모 공유',
    detail: '우측 상단 [배포] → [새 배포] → 유형 [웹 앱]을 선택합니다. 다음 사용자 권한으로 실행은 [나], 액세스 권한이 있는 사용자는 [모든 사용자]로 설정한 뒤 [배포]를 누릅니다. 발급된 웹 앱 URL을 링크나 QR코드로 바로 공유하세요.',
  },
];

const SHEET_SCHEMAS = [
  {
    name: '용어목록',
    purpose: '24개 기본 용어가 자동 입력됩니다. 행을 수정·추가하면 웹앱에 즉시 반영됩니다.',
    columns: 'ID · 번호 · 국문용어 · 영문용어 · 영역 · 한줄요약 · 좋은수업연결 · 학생설명 · 학부모설명 · 교원설명 · 사례단계 · 교실사례 · 대화질문 · 핵심포인트 · 관련용어ID',
  },
  {
    name: '퀴즈문항',
    purpose: '24개 기본 문항이 자동 입력됩니다. 정답번호는 1~4 숫자로 편하게 수정할 수 있습니다.',
    columns: 'ID · 영역 · 관련용어ID · 질문 · 보기1 · 보기2 · 보기3 · 보기4 · 정답번호(1~4) · 해설',
  },
  {
    name: '퀴즈기록',
    purpose: '학생·학부모·교원이 10문항을 제출할 때마다 자동 누적됩니다(동시 제출 잠금 보호 포함).',
    columns: '제출시각 · 이름 · 반소속 · 구분 · 점수 · 총문항 · 풀이시간초 · 정답률 · 기록ID',
  },
];

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function DeployView({
  sheetSync,
  termCount,
  quizCount,
  onConnect,
  onDisconnect,
  onNotify,
}: DeployViewProps) {
  const [activeFile, setActiveFile] = useState<'code' | 'html'>('code');
  const [copiedFile, setCopiedFile] = useState<'code' | 'html' | null>(null);
  const [urlInput, setUrlInput] = useState(sheetSync.scriptUrl);
  const [urlError, setUrlError] = useState('');

  const fileMeta = useMemo(() => {
    const codeLines = codeGsRaw.split('\n').length;
    const htmlLines = indexHtmlRaw.split('\n').length;
    const codeKb = Math.round(new Blob([codeGsRaw]).size / 1024);
    const htmlKb = Math.round(new Blob([indexHtmlRaw]).size / 1024);
    return { codeLines, htmlLines, codeKb, htmlKb };
  }, []);

  const currentContent = activeFile === 'code' ? codeGsRaw : indexHtmlRaw;
  const currentFilename = activeFile === 'code' ? 'Code.gs' : 'index.html';

  const handleCopy = async (which: 'code' | 'html') => {
    const text = which === 'code' ? codeGsRaw : indexHtmlRaw;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedFile(which);
    onNotify(`${which === 'code' ? 'Code.gs' : 'index.html'} 전체 코드를 복사했습니다.`);
    window.setTimeout(() => setCopiedFile((prev) => (prev === which ? null : prev)), 2500);
  };

  const handleConnectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!isValidAppsScriptUrl(trimmed)) {
      setUrlError('https://script.google.com/macros/s/.../exec 형식의 웹 앱 URL을 입력해 주세요.');
      return;
    }
    setUrlError('');
    await onConnect(trimmed);
  };

  return (
    <div className="space-y-12">
      <section className="pb-6 border-b border-[#DCE2EA]">
        <p className="text-xs text-[#556070]">Google 스프레드시트 · Apps Script</p>
        <h1 className="font-serif text-3xl font-bold text-[#111827] mt-2">
          배포 코드 및 순서 안내
        </h1>
        <p className="text-sm sm:text-[15px] text-[#374151] leading-[1.8] max-w-2xl mt-3">
          별도 서버나 로그인 없이 학교의 Google 스프레드시트만으로 운영할 수 있도록
          서버 코드(<span className="font-mono text-xs">Code.gs</span>)와 화면 코드(<span className="font-mono text-xs">index.html</span>)를 따로 준비했습니다.
          아래 6단계를 따라 배포하면 즉시 학생·학부모에게 공유할 수 있습니다.
        </p>
      </section>

      {/* Step-by-step Guide */}
      <section className="space-y-6">
        <h2 className="font-serif text-2xl font-bold text-[#111827]">6단계 배포 순서</h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {DEPLOY_STEPS.map((step) => (
            <li key={step.num} className="bg-white border border-[#DCE2EA] rounded-lg p-6">
              <p className="font-mono text-xs font-medium text-[#1B3B6F] tabular-nums">{step.num}단계</p>
              <h3 className="font-serif text-lg font-bold text-[#111827] mt-1.5">{step.title}</h3>
              <p className="text-sm text-[#374151] leading-[1.75] mt-2.5">{step.detail}</p>
            </li>
          ))}
        </ol>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 text-xs sm:text-sm text-[#374151]">
          <div className="pt-4 border-t border-[#DCE2EA]">
            <p className="font-semibold text-[#111827] mb-1.5">용어·퀴즈를 수정할 때</p>
            <p className="leading-relaxed">
              시트의 ‘용어목록’이나 ‘퀴즈문항’ 셀을 수정하면 별도로 재배포하지 않아도 새로고침 즉시 반영됩니다.
            </p>
          </div>
          <div className="pt-4 border-t border-[#DCE2EA]">
            <p className="font-semibold text-[#111827] mb-1.5">코드를 수정한 뒤 반영할 때</p>
            <p className="leading-relaxed">
              [새 배포] 대신 [배포] → [배포 관리] → 연필 아이콘 → 버전을 [새 버전]으로 저장해야 기존 URL이 유지됩니다.
            </p>
          </div>
          <div className="pt-4 border-t border-[#DCE2EA]">
            <p className="font-semibold text-[#111827] mb-1.5">‘모든 사용자’가 보이지 않을 때</p>
            <p className="leading-relaxed">
              학교 Google Workspace 보안 정책 때문입니다. 학생용은 [조직 내 모든 사용자]로, 학부모 공유용은 개인 Gmail로 배포하세요.
            </p>
          </div>
        </div>
      </section>

      {/* Code Viewer (Code.gs & index.html separately) */}
      <section id="source-code-viewer" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#111827]">분리된 소스 코드</h2>
            <p className="text-xs sm:text-sm text-[#556070] mt-1">
              24개 IB MYP 용어와 24개 퀴즈 문항 초기 데이터가 <span className="font-mono">Code.gs</span> 안에 모두 포함되어 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadTextFile('Code.gs', codeGsRaw, 'text/javascript;charset=utf-8')}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-[#111827] bg-white border border-[#DCE2EA] hover:border-[#1B3B6F] rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Code.gs 저장</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile('index.html', indexHtmlRaw, 'text/html;charset=utf-8')}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-medium text-[#111827] bg-white border border-[#DCE2EA] hover:border-[#1B3B6F] rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>index.html 저장</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
          <div className="px-4 sm:px-6 py-3 bg-[#F8F9FB] border-b border-[#DCE2EA] flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 bg-[#EEF1F5] border border-[#DCE2EA] rounded-md" role="tablist" aria-label="코드 파일 선택">
              <button
                type="button"
                role="tab"
                aria-selected={activeFile === 'code'}
                onClick={() => setActiveFile('code')}
                className={`px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
                  activeFile === 'code' ? 'bg-white text-[#111827] font-semibold' : 'text-[#556070] hover:text-[#111827]'
                }`}
              >
                Code.gs ({fileMeta.codeLines}줄 · {fileMeta.codeKb}KB)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeFile === 'html'}
                onClick={() => setActiveFile('html')}
                className={`px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
                  activeFile === 'html' ? 'bg-white text-[#111827] font-semibold' : 'text-[#556070] hover:text-[#111827]'
                }`}
              >
                index.html ({fileMeta.htmlLines}줄 · {fileMeta.htmlKb}KB)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy(activeFile)}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1B3B6F] hover:bg-[#142D56] rounded-md transition-colors whitespace-nowrap"
              >
                {copiedFile === activeFile ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{currentFilename} 복사됨</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{currentFilename} 전체 복사</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <pre className="p-4 sm:p-6 text-xs font-mono leading-relaxed text-[#111827] bg-white overflow-auto max-h-[460px]">
            <code>{currentContent}</code>
          </pre>
        </div>
      </section>

      {/* Sheet Schema Summary */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-[#111827]">자동 생성되는 Google 시트 구성</h2>
        <div className="bg-white border border-[#DCE2EA] rounded-lg divide-y divide-[#DCE2EA]">
          {SHEET_SCHEMAS.map((sheet) => (
            <div key={sheet.name} className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6">
              <div className="md:col-span-3">
                <p className="font-semibold text-[#111827] text-sm">{sheet.name}</p>
              </div>
              <div className="md:col-span-9 space-y-1.5">
                <p className="text-sm text-[#374151]">{sheet.purpose}</p>
                <p className="text-xs text-[#556070] leading-relaxed">{sheet.columns}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Optional Live URL Connection for Preview */}
      <section className="bg-white border border-[#DCE2EA] rounded-lg p-6 sm:p-8 space-y-4">
        <div>
          <p className="text-xs text-[#556070]">선택 사항 · 이 화면에서 바로 연동 테스트</p>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#111827] mt-1">
            배포한 웹 앱 URL 연결하기
          </h2>
          <p className="text-sm text-[#374151] leading-relaxed mt-2">
            배포 완료 후 발급된 <span className="font-mono text-xs">/exec</span> 주소는 그 자체로 독립 웹앱이지만,
            아래에 입력해 두면 지금 보고 계신 이 화면에서도 선생님의 Google 시트 데이터(용어·퀴즈·순위표)를 실시간으로 읽고 저장할 수 있습니다.
          </p>
        </div>

        <form onSubmit={handleConnectSubmit} className="flex flex-col sm:flex-row gap-3 pt-1">
          <label htmlFor="gas-url-input" className="sr-only">
            Google Apps Script 웹 앱 URL
          </label>
          <input
            id="gas-url-input"
            type="url"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (urlError) setUrlError('');
            }}
            placeholder="https://script.google.com/macros/s/AKfycb.../exec"
            className="flex-1 h-11 px-3.5 text-sm font-mono bg-[#F8F9FB] border border-[#DCE2EA] rounded-md text-[#111827] placeholder:font-sans placeholder:text-[#556070]/70 focus:border-[#1B3B6F]"
          />
          <button
            type="submit"
            disabled={sheetSync.status === 'connecting'}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-5 text-sm font-semibold text-white bg-[#1B3B6F] hover:bg-[#142D56] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
            <span>{sheetSync.status === 'connecting' ? '연결 확인 중' : '연결 및 테스트'}</span>
          </button>
          {sheetSync.status === 'connected' && (
            <button
              type="button"
              onClick={() => {
                setUrlInput('');
                onDisconnect();
              }}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-4 text-sm font-medium text-[#374151] bg-white border border-[#DCE2EA] hover:border-[#991B1B] hover:text-[#991B1B] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Unlink className="w-4 h-4" aria-hidden="true" />
              <span>연결 해제</span>
            </button>
          )}
        </form>

        {urlError && <p className="text-xs font-semibold text-[#991B1B]">{urlError}</p>}
        {sheetSync.status === 'connected' && (
          <p className="text-xs font-semibold text-[#166534] tabular-nums">
            Google 시트에 연결되었습니다 · 용어 {termCount}개, 퀴즈 {quizCount}문항
            {sheetSync.lastSyncedAt ? ` · 최근 동기화 ${sheetSync.lastSyncedAt}` : ''}
          </p>
        )}
        {sheetSync.status === 'error' && sheetSync.errorMessage && (
          <p className="text-xs font-semibold text-[#991B1B]">
            연결 실패: {sheetSync.errorMessage} (배포 액세스 권한이 ‘모든 사용자’인지 확인해 주세요.)
          </p>
        )}
      </section>
    </div>
  );
}
