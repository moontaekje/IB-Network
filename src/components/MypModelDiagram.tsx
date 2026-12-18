import type { GlossaryCategory } from '../types';

interface MypModelDiagramProps {
  activeCategory: GlossaryCategory | '전체';
  onSelectCategory: (cat: GlossaryCategory | '전체') => void;
}

const RINGS: {
  r: number;
  category: GlossaryCategory;
  label: string;
  labelY: number;
  fill: string;
  isCenter?: boolean;
}[] = [
  { r: 124, category: '실천과 성장 여정', label: '05 실천 · 여정', labelY: 22, fill: '#F4F6FA' },
  { r: 101, category: '성장을 돕는 평가', label: '04 평가 A–D', labelY: 45, fill: '#EAEFF7' },
  { r: 78, category: '배우는 힘과 방법', label: '03 ATL · ATT', labelY: 68, fill: '#DEE6F2' },
  { r: 55, category: '수업 설계의 뼈대', label: '02 개념 · 맥락', labelY: 91, fill: '#CCD8EC' },
  { r: 32, category: '철학과 학습자', label: '학습자', labelY: 136, fill: '#1B3B6F', isCenter: true },
];

export function MypModelDiagram({ activeCategory, onSelectCategory }: MypModelDiagramProps) {
  const handleToggle = (cat: GlossaryCategory) => {
    onSelectCategory(activeCategory === cat ? '전체' : cat);
  };

  return (
    <svg
      viewBox="0 0 272 272"
      className="w-full max-w-[260px] h-auto select-none"
      role="group"
      aria-label="IB MYP 5개 영역 동심원 구조도. 영역을 선택하면 해당 용어만 표시됩니다."
    >
      {RINGS.map((ring) => {
        const isActive = activeCategory === ring.category;
        return (
          <g
            key={ring.category}
            role="button"
            tabIndex={0}
            aria-pressed={isActive}
            aria-label={`${ring.category} 용어 보기`}
            onClick={() => handleToggle(ring.category)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleToggle(ring.category);
              }
            }}
            className="cursor-pointer outline-none group"
          >
            <circle
              cx="136"
              cy="136"
              r={ring.r}
              fill={ring.fill}
              stroke={isActive ? '#1B3B6F' : '#B5C2D4'}
              strokeWidth={isActive ? 2.4 : 1}
              className="transition-colors duration-150 group-hover:stroke-[#1B3B6F]"
            />
            <text
              x="136"
              y={ring.labelY}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={ring.isCenter ? 11 : 10.5}
              fontWeight={isActive || ring.isCenter ? 700 : 500}
              fill={ring.isCenter ? '#FFFFFF' : '#1B3B6F'}
              className="pointer-events-none"
            >
              {ring.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
