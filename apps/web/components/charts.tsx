/**
 * Dependency-free SVG charts.
 *
 * Recharts and similar libraries add ~90KB and hydration cost for what is
 * ultimately a path element. These components render on the server, stay crisp
 * at any width and inherit theme colors through currentColor.
 */

export function SparkArea({
  data,
  height = 56,
  stroke = "var(--color-brand-500)",
  fill = "rgba(99, 102, 241, 0.16)",
}: {
  data: number[];
  height?: number;
  stroke?: string;
  fill?: string;
}) {
  if (data.length < 2) return null;
  const width = 100;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const step = width / (data.length - 1);

  const points = data.map((value, i) => {
    const x = i * step;
    const y = height - ((value - min) / span) * (height - 8) - 4;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  const path = `M${points.join(" L")}`;
  const area = `${path} L${width},${height} L0,${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="h-14 w-full"
      role="img"
      aria-label="Trend"
    >
      <path d={area} fill={fill} />
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function AreaChart({
  points,
  height = 220,
  labels,
}: {
  points: number[];
  height?: number;
  labels?: string[];
}) {
  if (points.length < 2) return null;
  const w = 640;
  const h = height;
  const padX = 8;
  const padY = 16;
  const max = Math.max(...points) * 1.1;
  const min = 0;
  const step = (w - padX * 2) / (points.length - 1);

  const coords = points.map((v, i) => {
    const x = padX + i * step;
    const y = h - padY - ((v - min) / (max - min || 1)) * (h - padY * 2);
    return [x, y] as const;
  });

  const line = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${(padX + (points.length - 1) * step).toFixed(1)},${h - padY} L${padX},${h - padY} Z`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Area chart">
        <defs>
          <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((ratio) => (
          <line
            key={ratio}
            x1={padX}
            x2={w - padX}
            y1={padY + (h - padY * 2) * ratio}
            y2={padY + (h - padY * 2) * ratio}
            stroke="var(--border-subtle)"
            strokeDasharray="3 4"
            strokeWidth="1"
          />
        ))}
        <path d={area} fill="url(#area-fill)" />
        <path d={line} fill="none" stroke="#6366f1" strokeWidth="2.25" strokeLinecap="round" />
        {coords.map(([x, y], i) =>
          i === coords.length - 1 ? (
            <circle key={i} cx={x} cy={y} r="4" fill="#6366f1" stroke="var(--surface-raised)" strokeWidth="2" />
          ) : null,
        )}
      </svg>
      {labels ? (
        <div className="mt-2 flex justify-between text-[10px] text-[var(--text-muted)]">
          {labels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function BarSeries({
  data,
  height = 160,
}: {
  data: Array<{ label: string; value: number }>;
  height?: number;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((item) => (
        <div key={item.label} className="flex flex-1 flex-col items-center gap-2">
          <div className="flex w-full flex-1 items-end">
            <div
              className="w-full rounded-t-md bg-gradient-to-t from-brand-600/70 to-teal-400/80 transition-all"
              style={{ height: `${Math.max(6, (item.value / max) * 100)}%` }}
              title={`${item.label}: ${item.value}`}
            />
          </div>
          <span className="text-[10px] text-[var(--text-muted)]">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({
  segments,
  size = 132,
  centerLabel,
  centerValue,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  size?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const radius = size / 2 - 10;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Donut chart">
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--surface-muted)"
            strokeWidth="12"
          />
          {segments.map((seg) => {
            const length = (seg.value / total) * circumference;
            const dash = `${length} ${circumference - length}`;
            const el = (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="12"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += length;
            return el;
          })}
        </g>
        {centerValue ? (
          <text
            x="50%"
            y="47%"
            textAnchor="middle"
            className="fill-[var(--text-primary)]"
            style={{ fontSize: 18, fontWeight: 600 }}
          >
            {centerValue}
          </text>
        ) : null}
        {centerLabel ? (
          <text
            x="50%"
            y="60%"
            textAnchor="middle"
            className="fill-[var(--text-muted)]"
            style={{ fontSize: 9 }}
          >
            {centerLabel}
          </text>
        ) : null}
      </svg>
      <ul className="space-y-1.5 text-xs">
        {segments.map((seg) => (
          <li key={seg.label} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: seg.color }} />
            <span className="text-[var(--text-secondary)]">{seg.label}</span>
            <span className="font-medium tabular-nums">{seg.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
