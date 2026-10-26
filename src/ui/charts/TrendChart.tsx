import { compactAmount } from '../../domain/reports';

export interface TrendDatum {
  key: string;
  label: string;
  income: number;
  expense: number;
  current: boolean;
}

const W_PER = 56;
const H = 160;
const PAD_T = 8;
const PAD_B = 24;

/** 월별 수입(채움) / 지출(빗금) 막대 2개. 동일 값은 별도 수치 표로도 제공된다(A11y). */
export function TrendChart({ data }: { data: TrendDatum[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const width = data.length * W_PER;
  const plot = H - PAD_T - PAD_B;
  const bar = (v: number) => (v / max) * plot;
  return (
    <svg
      role="img"
      aria-label="월별 수입 지출 막대 차트. 같은 값은 아래 표에 있습니다."
      viewBox={`0 0 ${width} ${H}`}
      className="h-auto w-full max-w-full"
      data-testid="trend-chart"
    >
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--color-paper)" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="2" />
        </pattern>
      </defs>
      <g className="text-ink" fill="currentColor">
        {data.map((d, i) => {
          const x = i * W_PER;
          const hi = bar(d.income);
          const he = bar(d.expense);
          return (
            <g key={d.key} data-month={d.key} data-current={d.current ? 'true' : undefined}>
              {d.current && (
                <rect x={x + 3} y={PAD_T} width={W_PER - 6} height={plot} fill="none" stroke="currentColor" strokeDasharray="3 3" opacity={0.5} />
              )}
              {d.income > 0 && <rect data-bar="income" fill="var(--color-primary)" x={x + 10} y={PAD_T + plot - hi} width={16} height={hi} />}
              {d.expense > 0 && (
                <rect data-bar="expense" x={x + 30} y={PAD_T + plot - he} width={16} height={he} fill="url(#hatch)" stroke="currentColor" strokeWidth="1" />
              )}
              <text x={x + W_PER / 2} y={H - 8} textAnchor="middle" fontSize="10" stroke="none">
                {d.label}{d.current ? '*' : ''}
              </text>
            </g>
          );
        })}
      </g>
      <title>{`최대 ${compactAmount(max)}`}</title>
    </svg>
  );
}
