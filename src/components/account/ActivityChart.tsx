import { useId } from 'react';

export type ChartRange = 'week' | '14d' | 'month';

export function ActivityChart({ title, points, range, onRange, money = false }: {
  title: string; points: { label: string; value: number }[]; range: ChartRange; onRange: (r: ChartRange) => void; money?: boolean;
}) {
  const id = useId();
  const max = Math.max(1, ...points.map(p => p.value));
  const coords = points.map((p, i) => ({
    x: 42 + i * (496 / Math.max(1, points.length - 1)),
    y: 165 - (p.value / max) * 135,
    label: p.label,
    value: p.value,
  }));
  const line = coords.map(c => `${c.x},${c.y}`).join(' ');
  const step = Math.max(1, Math.floor(points.length / 5));
  const ranges: { id: ChartRange; label: string }[] = [
    { id: 'week', label: 'Week' },
    { id: '14d', label: '14 Days' },
    { id: 'month', label: 'Month' },
  ];
  return <section className="account-card min-w-0 p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="flex items-center gap-1 text-xs font-medium">
        {ranges.map(r => (
          <button
            key={r.id}
            type="button"
            onClick={() => onRange(r.id)}
            className={`rounded-full px-3 py-1 transition-colors ${range === r.id ? 'bg-accent text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
    <svg className="account-chart mt-5 w-full" viewBox="0 0 560 210" role="img" aria-labelledby={id}>
      <title id={id}>{title}: {points.map(p => `${p.label}: ${money ? '$' : ''}${p.value}`).join(', ')}</title>
      {[0, 1, 2, 3, 4].map(i => <g key={i}><line x1="42" x2="538" y1={30 + i * 33.75} y2={30 + i * 33.75} className="account-chart-grid" /><text x="34" y={34 + i * 33.75} textAnchor="end" className="account-chart-label">{money ? '$' : ''}{Number((max * (1 - i / 4)).toFixed(max < 2 ? 1 : 0))}</text></g>)}
      <polyline points={line} fill="none" className="account-chart-line" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {coords.map((c, i) => (c.value > 0 || i === coords.length - 1) ? <circle key={i} cx={c.x} cy={c.y} r="3.5" fill="var(--card)" className="account-chart-line" strokeWidth="2" /> : null)}
      {coords.filter((_, i) => i % step === 0 || i === coords.length - 1).map((c, i) => <text key={i} x={c.x} y="195" textAnchor="middle" className="account-chart-label">{c.label}</text>)}
    </svg>
  </section>;
}