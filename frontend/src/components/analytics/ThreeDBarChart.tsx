import React, { useState, useMemo } from 'react';
import { BarChart3, Layers } from 'lucide-react';

export interface BarChartItem {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
  category?: string;
}

interface ThreeDBarChartProps {
  data: BarChartItem[];
  title?: string;
  subtitle?: string;
  unit?: string;
  height?: number;
  valueLabel?: string;
}

const DEFAULT_BAR_PALETTE = [
  '#2563EB', // Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
  '#EC4899', // Pink
];

// Helper to lighten/darken hex for isometric facets
function adjustBrightness(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, Math.max(0, (num >> 16) + amt));
  const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const B = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `rgb(${R}, ${G}, ${B})`;
}

export const ThreeDBarChart: React.FC<ThreeDBarChartProps> = ({
  data,
  title,
  subtitle,
  unit = '',
  height = 300,
  valueLabel = 'Revenue',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [is3DMode, setIs3DMode] = useState<boolean>(true);

  const { items, maxValue } = useMemo(() => {
    const valid = (data || []).filter((d) => d && typeof d.value === 'number' && d.value >= 0);
    const max = Math.max(...valid.map((d) => d.value), 1);
    return { items: valid, maxValue: max };
  }, [data]);

  if (items.length === 0 || items.every((i) => i.value === 0)) {
    return (
      <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] text-center min-h-[260px]">
        <BarChart3 className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No records yet</p>
        <p className="text-xs text-slate-400 mt-1">Metrics will appear here as transactions and deals are logged.</p>
      </div>
    );
  }

  const svgWidth = 560;
  const svgHeight = 240;
  const chartBottom = svgHeight - 40;
  const chartHeight = 160;
  const barCount = items.length;
  const availableWidth = svgWidth - 80;
  const colWidth = Math.min(60, Math.max(28, (availableWidth / barCount) * 0.6));
  const spacing = (availableWidth - colWidth * barCount) / (barCount + 1);

  // Isometric 3D offsets
  const depthX = is3DMode ? 14 : 0;
  const depthY = is3DMode ? -10 : 0;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs flex flex-col justify-between">
      {/* Header and Toggle */}
      <div className="flex items-center justify-between mb-4">
        <div>
          {title && (
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-blue" />
              {title}
            </h3>
          )}
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>

        <button
          onClick={() => setIs3DMode(!is3DMode)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
            is3DMode
              ? 'bg-brand-blue/10 border-brand-blue/30 text-brand-blue dark:text-blue-400 shadow-xs'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
          title="Toggle 3D Columns View"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{is3DMode ? '3D Isometric' : '2D Flat'}</span>
        </button>
      </div>

      {/* SVG Container */}
      <div className="relative flex items-center justify-center overflow-visible" style={{ minHeight: height }}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-h-[300px] select-none overflow-visible"
        >
          <defs>
            {/* Grid line pattern */}
            <linearGradient id="barGlow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.1" />
            </linearGradient>
            <filter id="barShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.2" />
            </filter>
          </defs>

          {/* Background horizontal grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
            const y = chartBottom - pct * chartHeight;
            const val = Math.round(pct * maxValue);
            return (
              <g key={`grid-${idx}`}>
                <line
                  x1={40}
                  y1={y}
                  x2={svgWidth - 20}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800/80"
                  strokeDasharray="4 4"
                />
                <text
                  x={32}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {unit}
                  {val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                </text>
              </g>
            );
          })}

          {/* 3D Isometric Columns */}
          {items.map((item, idx) => {
            const isHovered = hoveredIdx === idx;
            const barH = Math.max(8, (item.value / maxValue) * chartHeight);
            const x = 50 + spacing + idx * (colWidth + spacing);
            const y = chartBottom - barH;

            const baseColor = item.color || DEFAULT_BAR_PALETTE[idx % DEFAULT_BAR_PALETTE.length];
            const frontColor = baseColor;
            const topColor = adjustBrightness(baseColor, 35); // Lighter top specular face
            const sideColor = adjustBrightness(baseColor, -35); // Darker side depth facet

            // Elevation offset on hover
            const hoverLift = isHovered ? (is3DMode ? -8 : -4) : 0;

            return (
              <g
                key={`col-${idx}`}
                className="cursor-pointer transition-transform duration-200"
                transform={`translate(0, ${hoverLift})`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* 3D Right Side Facet */}
                {is3DMode && (
                  <polygon
                    points={`
                      ${x + colWidth},${y}
                      ${x + colWidth + depthX},${y + depthY}
                      ${x + colWidth + depthX},${chartBottom + depthY}
                      ${x + colWidth},${chartBottom}
                    `}
                    fill={sideColor}
                    stroke={isHovered ? '#FFFFFF' : 'none'}
                    strokeWidth={isHovered ? 1 : 0}
                    filter="url(#barShadow)"
                  />
                )}

                {/* 3D Top Bevel Facet */}
                {is3DMode && (
                  <polygon
                    points={`
                      ${x},${y}
                      ${x + depthX},${y + depthY}
                      ${x + colWidth + depthX},${y + depthY}
                      ${x + colWidth},${y}
                    `}
                    fill={topColor}
                    stroke={isHovered ? '#FFFFFF' : 'none'}
                    strokeWidth={isHovered ? 1 : 0}
                  />
                )}

                {/* Main Front Face */}
                <rect
                  x={x}
                  y={y}
                  width={colWidth}
                  height={barH}
                  rx={is3DMode ? 1 : 4}
                  fill={frontColor}
                  className="transition-all duration-200"
                />

                {/* Front Face Glass Gradient Overlay */}
                <rect
                  x={x}
                  y={y}
                  width={colWidth}
                  height={barH}
                  rx={is3DMode ? 1 : 4}
                  fill="url(#barGlow)"
                  pointerEvents="none"
                />

                {/* Value text above active hovered bar */}
                {isHovered && (
                  <g pointerEvents="none">
                    <rect
                      x={x + colWidth / 2 - 40}
                      y={y + (is3DMode ? depthY : 0) - 28}
                      width={80}
                      height={22}
                      rx={6}
                      className="fill-slate-900 text-white drop-shadow-md"
                    />
                    <text
                      x={x + colWidth / 2}
                      y={y + (is3DMode ? depthY : 0) - 14}
                      textAnchor="middle"
                      className="fill-white text-[10px] font-bold font-mono"
                    >
                      {unit}
                      {item.value.toLocaleString()}
                    </text>
                  </g>
                )}

                {/* X Axis Label */}
                <text
                  x={x + colWidth / 2 + (is3DMode ? depthX / 2 : 0)}
                  y={chartBottom + 20}
                  textAnchor="middle"
                  className={`text-[11px] font-medium transition-colors ${
                    isHovered
                      ? 'fill-slate-900 dark:fill-white font-bold'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {item.label.length > 12 ? `${item.label.slice(0, 10)}...` : item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 pt-3 border-t border-slate-100 dark:border-slate-800">
        {items.slice(0, 4).map((item, idx) => (
          <div
            key={`footer-${idx}`}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`p-2 rounded-xl border text-xs cursor-pointer transition-all ${
              hoveredIdx === idx
                ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                : 'bg-slate-50/50 dark:bg-slate-900/30 border-transparent hover:border-slate-200 dark:hover:border-slate-800'
            }`}
          >
            <p className="text-slate-500 truncate font-medium">{item.label}</p>
            <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
              {unit}
              {item.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
