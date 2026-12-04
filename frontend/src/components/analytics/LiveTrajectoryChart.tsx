import React, { useState, useMemo } from 'react';
import { TrendingUp, DollarSign, Target, Users, Layers, Activity } from 'lucide-react';
import { SalesGrowthPoint } from '../../services/analyticsService';

interface LiveTrajectoryChartProps {
  data: SalesGrowthPoint[];
  period: string;
  title?: string;
  subtitle?: string;
  isLoading?: boolean;
}

type MetricKey = 'revenue' | 'pipeline' | 'deals' | 'leads';

interface MetricConfig {
  key: MetricKey;
  label: string;
  unit: string;
  color: string;
  gradientStart: string;
  gradientStop: string;
  icon: React.ReactNode;
}

const METRICS: MetricConfig[] = [
  {
    key: 'revenue',
    label: 'Closed Revenue',
    unit: '$',
    color: '#10B981',
    gradientStart: 'rgba(16, 185, 129, 0.45)',
    gradientStop: 'rgba(16, 185, 129, 0.02)',
    icon: <DollarSign className="w-3.5 h-3.5" />,
  },
  {
    key: 'pipeline',
    label: 'Pipeline Value',
    unit: '$',
    color: '#2563EB',
    gradientStart: 'rgba(37, 99, 235, 0.45)',
    gradientStop: 'rgba(37, 99, 235, 0.02)',
    icon: <TrendingUp className="w-3.5 h-3.5" />,
  },
  {
    key: 'deals',
    label: 'Won Deals',
    unit: '',
    color: '#8B5CF6',
    gradientStart: 'rgba(139, 92, 246, 0.45)',
    gradientStop: 'rgba(139, 92, 246, 0.02)',
    icon: <Target className="w-3.5 h-3.5" />,
  },
  {
    key: 'leads',
    label: 'Leads Created',
    unit: '',
    color: '#06B6D4',
    gradientStart: 'rgba(6, 182, 212, 0.45)',
    gradientStop: 'rgba(6, 182, 212, 0.02)',
    icon: <Users className="w-3.5 h-3.5" />,
  },
];

export const LiveTrajectoryChart: React.FC<LiveTrajectoryChartProps> = ({
  data,
  period,
  title = 'Sales & Revenue Growth Trajectory',
  subtitle = 'Real-time aggregated sales velocity, pipeline progression, and lead conversion velocity',
  isLoading = false,
}) => {
  const [activeMetric, setActiveMetric] = useState<MetricKey>('revenue');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const activeConfig = METRICS.find((m) => m.key === activeMetric)!;

  const { points, maxValue, totalMetricValue } = useMemo(() => {
    const raw = Array.isArray(data) ? data : [];
    const values = raw.map((d) => Number(d?.[activeMetric] || 0));
    const max = Math.max(...values, 1);
    const sum = values.reduce((a, b) => a + b, 0);

    return {
      points: raw.map((d, index) => ({
        label: d?.month || `M${index + 1}`,
        value: Number(d?.[activeMetric] || 0),
        raw: d,
        index,
      })),
      maxValue: max,
      totalMetricValue: sum,
    };
  }, [data, activeMetric]);

  // SVG Geometry Dimensions
  const svgWidth = 680;
  const svgHeight = 260;
  const paddingLeft = 55;
  const paddingRight = 30;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartW = svgWidth - paddingLeft - paddingRight;
  const chartH = svgHeight - paddingTop - paddingBottom;

  // Compute coordinate points
  const coords = useMemo(() => {
    if (points.length === 0) return [];
    const stepX = chartW / Math.max(1, points.length - 1);
    return points.map((p, idx) => {
      const x = paddingLeft + idx * stepX;
      const y = paddingTop + chartH - (p.value / maxValue) * chartH;
      return { x, y, ...p };
    });
  }, [points, chartW, chartH, maxValue]);

  // Construct smooth cubic bezier curve
  const { pathD, areaD } = useMemo(() => {
    if (coords.length === 0) return { pathD: '', areaD: '' };
    if (coords.length === 1) {
      const c = coords[0];
      return {
        pathD: `M ${c.x} ${c.y} L ${c.x + 10} ${c.y}`,
        areaD: `M ${c.x} ${c.y} L ${c.x + 10} ${c.y} L ${c.x + 10} ${paddingTop + chartH} L ${c.x} ${paddingTop + chartH} Z`,
      };
    }

    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const cpX = (curr.x + next.x) / 2;
      d += ` C ${cpX} ${curr.y}, ${cpX} ${next.y}, ${next.x} ${next.y}`;
    }

    const first = coords[0];
    const last = coords[coords.length - 1];
    const bottomY = paddingTop + chartH;
    const aD = `${d} L ${last.x} ${bottomY} L ${first.x} ${bottomY} Z`;

    return { pathD: d, areaD: aD };
  }, [coords, chartH]);

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs animate-pulse space-y-4">
        <div className="h-6 w-1/3 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-4 w-1/2 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-56 bg-slate-100 dark:bg-slate-800/40 rounded-xl" />
      </div>
    );
  }

  if (coords.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] text-center min-h-[180px] sm:min-h-[220px]">
        <TrendingUp className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No trajectory records for this range</p>
        <p className="text-xs text-slate-400 mt-0.5">Switch date range or refresh live pipeline data.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-4 sm:p-5 shadow-xs space-y-3.5 sm:space-y-4 text-left">
      {/* Header and Metric Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-blue" />
              {title}
            </h2>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-500/20">
              Live Stream
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        {/* Metric Switcher Pills */}
        <div className="flex items-center overflow-x-auto max-w-full bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs scrollbar-none shrink-0">
          {METRICS.map((metric) => {
            const isActive = activeMetric === metric.key;
            return (
              <button
                key={metric.key}
                onClick={() => {
                  setActiveMetric(metric.key);
                  setHoveredIdx(null);
                }}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap text-xs ${
                  isActive
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span style={{ color: metric.color }}>{metric.icon}</span>
                <span>{metric.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Chart */}
      <div className="relative w-full overflow-hidden select-none">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="xMidYMid meet" className="w-full h-auto overflow-visible">
          <defs>
            {/* Area Fill Gradient */}
            <linearGradient id="trajectoryAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={activeConfig.gradientStart} />
              <stop offset="100%" stopColor={activeConfig.gradientStop} />
            </linearGradient>

            {/* Glowing Stroke Filter */}
            <filter id="lineGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor={activeConfig.color} floodOpacity="0.35" />
            </filter>
          </defs>

          {/* Horizontal Grid Lines & Y-axis labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
            const y = paddingTop + chartH - pct * chartH;
            const val = Math.round(pct * maxValue);
            return (
              <g key={`ygrid-${idx}`}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={svgWidth - paddingRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800/80"
                  strokeDasharray="4 4"
                />
                <text
                  x={paddingLeft - 10}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {activeConfig.unit}
                  {val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                </text>
              </g>
            );
          })}

          {/* Area under curve */}
          <path d={areaD} fill="url(#trajectoryAreaGrad)" />

          {/* Line Curve */}
          <path
            d={pathD}
            fill="none"
            stroke={activeConfig.color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#lineGlow)"
          />

          {/* X Axis Labels */}
          {coords.map((c, i) => (
            <text
              key={`x-label-${i}`}
              x={c.x}
              y={paddingTop + chartH + 20}
              textAnchor="middle"
              className={`text-[11px] transition-colors ${
                hoveredIdx === i
                  ? 'fill-slate-900 dark:fill-white font-bold'
                  : 'fill-slate-400 dark:fill-slate-500'
              }`}
            >
              {c.label}
            </text>
          ))}

          {/* Hover Crosshair and Data Points */}
          {coords.map((c, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g key={`point-${idx}`}>
                {/* Vertical Cursor Guide */}
                {isHovered && (
                  <line
                    x1={c.x}
                    y1={paddingTop}
                    x2={c.x}
                    y2={paddingTop + chartH}
                    stroke={activeConfig.color}
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    className="opacity-70"
                  />
                )}

                {/* Point Beacon */}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isHovered ? 6 : 4}
                  fill="#FFFFFF"
                  stroke={activeConfig.color}
                  strokeWidth={isHovered ? 3 : 2}
                  className="transition-all duration-150 drop-shadow-sm cursor-pointer"
                />

                {/* Invisible hover trigger zone */}
                <rect
                  x={c.x - chartW / (coords.length * 2)}
                  y={paddingTop}
                  width={chartW / coords.length}
                  height={chartH + 25}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}

          {/* Floating Data Tooltip */}
          {hoveredIdx !== null && coords[hoveredIdx] && (
            <g pointerEvents="none">
              <rect
                x={Math.min(svgWidth - 190, Math.max(10, coords[hoveredIdx].x - 90))}
                y={Math.max(10, coords[hoveredIdx].y - 50)}
                width={180}
                height={42}
                rx={8}
                strokeWidth={1}
                className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700 drop-shadow-xl"
              />
              <text
                x={Math.min(svgWidth - 190, Math.max(10, coords[hoveredIdx].x - 90)) + 90}
                y={Math.max(10, coords[hoveredIdx].y - 50) + 16}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono uppercase"
              >
                {coords[hoveredIdx].label}
              </text>
              <text
                x={Math.min(svgWidth - 190, Math.max(10, coords[hoveredIdx].x - 90)) + 90}
                y={Math.max(10, coords[hoveredIdx].y - 50) + 32}
                textAnchor="middle"
                className="fill-slate-900 dark:fill-white text-xs font-bold font-mono"
              >
                {activeConfig.unit}
                {coords[hoveredIdx].value.toLocaleString()} {activeConfig.label}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Summary Stat Footer */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
          <span className="text-slate-500 text-[11px]">Period Total</span>
          <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
            {activeConfig.unit}
            {totalMetricValue.toLocaleString()}
          </p>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
          <span className="text-slate-500 text-[11px]">Peak Interval</span>
          <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
            {activeConfig.unit}
            {maxValue.toLocaleString()}
          </p>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
          <span className="text-slate-500 text-[11px]">Active Points</span>
          <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5">
            {coords.length} Data Buckets
          </p>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
          <span className="text-slate-500 text-[11px]">Reporting Window</span>
          <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-0.5 uppercase">
            {period}
          </p>
        </div>
      </div>
    </div>
  );
};
