import React from 'react';

export function BarChart({ data, height = 140, format = (v) => v, series = ['value'] }) {
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => Number(d[s]) || 0)));
  const bw = 100 / Math.max(1, data.length);
  return (
    <div className="w-full">
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2="100" y1={height * g} y2={height * g} stroke="var(--border)" strokeWidth="0.4" />
        ))}
        {data.map((d, i) => {
          const groupW = bw * 0.62;
          const each = groupW / series.length;
          return series.map((s, si) => {
            const v = Number(d[s]) || 0;
            const h = (v / max) * (height - 8);
            return (
              <rect
                key={s + i}
                x={i * bw + (bw - groupW) / 2 + si * each + each * 0.12}
                y={height - h}
                width={each * 0.76}
                height={Math.max(0, h)}
                rx="0.9"
                fill={si === 0 ? 'var(--accent)' : 'var(--surface-3)'}
                stroke={si === 1 ? 'var(--border-strong)' : 'none'}
                strokeWidth="0.3"
              >
                <title>{`${d.label}: ${format(v)}`}</title>
              </rect>
            );
          });
        })}
      </svg>
      <div className="flex justify-between mt-1.5">
        {data.map((d, i) => (
          <span key={i} className="text-[10.5px] muted flex-1 text-center truncate">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function LineChart({ data, height = 120, color = 'var(--accent)' }) {
  if (!data.length) return null;
  const max = Math.max(1, ...data.map((d) => Number(d.value) || 0));
  const step = 100 / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => [i * step, height - 6 - ((Number(d.value) || 0) / max) * (height - 14)]);
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ');
  const area = `${path} L100,${height} L0,${height} Z`;
  return (
    <div>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#lg)" />
        <path d={path} fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r="1.4" fill={color} />
        ))}
      </svg>
      <div className="flex justify-between mt-1">
        {data.map((d, i) => (
          <span key={i} className="text-[10px] muted flex-1 text-center truncate">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Donut({ segments, size = 128, thickness = 14, centerLabel, centerValue }) {
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={thickness} />
          {total > 0 &&
            segments.map((s, i) => {
              const len = ((Number(s.value) || 0) / total) * c;
              const el = (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={thickness}
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                />
              );
              offset += len;
              return el;
            })}
        </g>
        {centerValue ? (
          <text x="50%" y="47%" textAnchor="middle" fill="var(--text)" fontSize="15" fontWeight="700">
            {centerValue}
          </text>
        ) : null}
        {centerLabel ? (
          <text x="50%" y="60%" textAnchor="middle" fill="var(--muted)" fontSize="9">
            {centerLabel}
          </text>
        ) : null}
      </svg>
      <div className="flex flex-col gap-1.5 min-w-0">
        {segments.map((s, i) => (
          <div key={i} className="flex items-center gap-2 text-[12px]">
            <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: s.color }} />
            <span className="truncate">{s.label}</span>
            <span className="muted tabular-nums ms-auto">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Ring({ value = 0, size = 64, thickness = 7, color = 'var(--accent)', label }) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeDasharray={`${(v / 100) * c} ${c}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray .5s ease' }}
        />
      </svg>
      <span className="absolute text-[12px] font-bold tabular-nums">{label ?? `${Math.round(v)}%`}</span>
    </div>
  );
}

export function Heatmap({ days = [], color = 'var(--accent)' }) {
  return (
    <div className="flex gap-1.5">
      {days.map((d, i) => (
        <div key={i} className="flex-1">
          <div
            className="h-7 rounded-md"
            style={{ background: d.on ? color : 'var(--surface-3)', opacity: d.on ? 0.9 : 1 }}
            title={d.label}
          />
          <div className="text-[10px] muted text-center mt-1">{d.short}</div>
        </div>
      ))}
    </div>
  );
}
