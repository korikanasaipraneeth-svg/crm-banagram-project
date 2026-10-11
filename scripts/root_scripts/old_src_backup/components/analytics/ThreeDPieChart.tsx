import React, { useState, useMemo } from 'react';
import { Layers, Eye } from 'lucide-react';

export interface PieChartItem {
  label: string;
  value: number;
  color?: string;
  sublabel?: string;
}

interface ThreeDPieChartProps {
  data: PieChartItem[];
  title?: string;
  subtitle?: string;
  unit?: string;
  height?: number;
  centerLabel?: string;
}

const DEFAULT_PALETTE = [
  '#2563EB', // Royal Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#14B8A6', // Teal
];

// Helper to darken a hex color for 3D depth extrusion
function darkenColor(hex: string, percent: number = 30): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, (num >> 16) - amt);
  const G = Math.max(0, ((num >> 8) & 0x00ff) - amt);
  const B = Math.max(0, (num & 0x0000ff) - amt);
  return `rgb(${R}, ${G}, ${B})`;
}

export const ThreeDPieChart: React.FC<ThreeDPieChartProps> = ({
  data,
  title,
  subtitle,
  unit = '',
  height = 320,
  centerLabel = 'Total Value',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [is3DMode, setIs3DMode] = useState<boolean>(true);

  // Compute total and slice angles
  const { total, slices } = useMemo(() => {
    const validItems = data.filter((d) => d.value > 0);
    const sum = validItems.reduce((acc, curr) => acc + curr.value, 0);

    let cumulativeAngle = 0;
    const computed = validItems.map((item, index) => {
      const sliceAngle = sum > 0 ? (item.value / sum) * 360 : 0;
      const startAngle = cumulativeAngle;
      const endAngle = cumulativeAngle + sliceAngle;
      cumulativeAngle = endAngle;

      const color = item.color || DEFAULT_PALETTE[index % DEFAULT_PALETTE.length];
      const darkColor = darkenColor(color, 35);
      const percentage = sum > 0 ? Math.round((item.value / sum) * 1000) / 10 : 0;

      return {
        ...item,
        index,
        color,
        darkColor,
        startAngle,
        endAngle,
        percentage,
      };
    });

    return { total: sum, slices: computed };
  }, [data]);

  // Polar to Cartesian coordinate converter for SVG Donut
  const polarToCartesian = (
    centerX: number,
    centerY: number,
    radiusX: number,
    radiusY: number,
    angleInDegrees: number
  ) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: centerX + radiusX * Math.cos(angleInRadians),
      y: centerY + radiusY * Math.sin(angleInRadians),
    };
  };

  // Generate SVG path for a 2D/3D slice segment
  const createSlicePath = (
    centerX: number,
    centerY: number,
    outerRx: number,
    outerRy: number,
    innerRx: number,
    innerRy: number,
    startAngle: number,
    endAngle: number
  ) => {
    // Avoid full circle 360 SVG rendering glitch by capping slightly
    const adjustedEnd = endAngle - startAngle >= 360 ? startAngle + 359.99 : endAngle;
    const startOuter = polarToCartesian(centerX, centerY, outerRx, outerRy, startAngle);
    const endOuter = polarToCartesian(centerX, centerY, outerRx, outerRy, adjustedEnd);
    const startInner = polarToCartesian(centerX, centerY, innerRx, innerRy, adjustedEnd);
    const endInner = polarToCartesian(centerX, centerY, innerRx, innerRy, startAngle);

    const largeArcFlag = adjustedEnd - startAngle <= 180 ? 0 : 1;

    return [
      `M ${startOuter.x} ${startOuter.y}`,
      `A ${outerRx} ${outerRy} 0 ${largeArcFlag} 1 ${endOuter.x} ${endOuter.y}`,
      `L ${startInner.x} ${startInner.y}`,
      `A ${innerRx} ${innerRy} 0 ${largeArcFlag} 0 ${endInner.x} ${endInner.y}`,
      'Z',
    ].join(' ');
  };

  // SVG Geometry Dimensions
  const svgWidth = 420;
  const svgHeight = 280;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2 - (is3DMode ? 8 : 0);
  const outerRx = 140;
  const outerRy = is3DMode ? 84 : 140;
  const innerRx = 75;
  const innerRy = is3DMode ? 45 : 75;
  const depth = is3DMode ? 26 : 0;

  if (slices.length === 0 || total === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] text-center min-h-[260px]">
        <Layers className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No records yet</p>
        <p className="text-xs text-slate-400 mt-1">Data will populate automatically as CRM records are created.</p>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs flex flex-col justify-between">
      {/* Header & 3D Toggle */}
      <div className="flex items-center justify-between mb-2">
        <div>
          {title && (
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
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
          title="Toggle 3D Depth Isometric View"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{is3DMode ? '3D Isometric' : '2D Classic'}</span>
        </button>
      </div>

      {/* Main SVG Visualization */}
      <div className="relative flex items-center justify-center overflow-visible" style={{ minHeight: height }}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-full max-h-[300px] select-none overflow-visible"
        >
          <defs>
            {/* Filter for realistic soft bottom shadow */}
            <filter id="pie3DShadow" x="-20%" y="-20%" width="140%" height="160%">
              <feDropShadow dx="0" dy="16" stdDeviation="12" floodColor="#0F172A" floodOpacity="0.28" />
            </filter>
            {/* Linear highlights for 3D metallic feel */}
            <linearGradient id="sliceHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.15" />
            </linearGradient>
          </defs>

          {/* Under-cylinder extrusion (3D Depth Rim) */}
          {is3DMode && (
            <g filter="url(#pie3DShadow)">
              {slices.map((slice) => {
                const isHovered = hoveredIdx === slice.index;
                const offsetY = isHovered ? -6 : 0;
                // Draw stacked depth layers for smooth extruded surface
                return Array.from({ length: depth }).map((_, step) => (
                  <path
                    key={`depth-${slice.index}-${step}`}
                    d={createSlicePath(
                      centerX,
                      centerY + step + offsetY,
                      outerRx,
                      outerRy,
                      innerRx,
                      innerRy,
                      slice.startAngle,
                      slice.endAngle
                    )}
                    fill={slice.darkColor}
                    opacity={0.35}
                  />
                ));
              })}
            </g>
          )}

          {/* Top Face Slices */}
          <g>
            {slices.map((slice) => {
              const isHovered = hoveredIdx === slice.index;
              const offsetY = isHovered ? (is3DMode ? -8 : -4) : 0;

              return (
                <g
                  key={`top-${slice.index}`}
                  transform={`translate(0, ${offsetY})`}
                  className="transition-transform duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(slice.index)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <path
                    d={createSlicePath(
                      centerX,
                      centerY,
                      outerRx,
                      outerRy,
                      innerRx,
                      innerRy,
                      slice.startAngle,
                      slice.endAngle
                    )}
                    fill={slice.color}
                    stroke={isHovered ? '#FFFFFF' : 'rgba(255,255,255,0.2)'}
                    strokeWidth={isHovered ? 2 : 1}
                    className="transition-all duration-200 drop-shadow-xs"
                  />
                  {/* Subtle specular sheen */}
                  <path
                    d={createSlicePath(
                      centerX,
                      centerY,
                      outerRx,
                      outerRy,
                      innerRx,
                      innerRy,
                      slice.startAngle,
                      slice.endAngle
                    )}
                    fill="url(#sliceHighlight)"
                    pointerEvents="none"
                  />
                </g>
              );
            })}
          </g>

          {/* Center Donut Hole & Real Metric Aggregation */}
          <g pointerEvents="none">
            <ellipse
              cx={centerX}
              cy={centerY}
              rx={innerRx - 4}
              ry={innerRy - (is3DMode ? 4 : 2)}
              className="fill-white dark:fill-[#0B1628] drop-shadow-inner"
            />
            <text
              x={centerX}
              y={centerY - 6}
              textAnchor="middle"
              className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono uppercase tracking-wider font-semibold"
            >
              {hoveredIdx !== null ? slices[hoveredIdx]?.label : centerLabel}
            </text>
            <text
              x={centerX}
              y={centerY + 14}
              textAnchor="middle"
              className="fill-slate-900 dark:fill-white text-base font-extrabold font-mono"
            >
              {unit}
              {(hoveredIdx !== null ? slices[hoveredIdx]?.value : total).toLocaleString()}
            </text>
            {hoveredIdx !== null && (
              <text
                x={centerX}
                y={centerY + 28}
                textAnchor="middle"
                className="fill-emerald-600 dark:fill-emerald-400 text-[11px] font-bold font-mono"
              >
                {slices[hoveredIdx]?.percentage}% of total
              </text>
            )}
          </g>
        </svg>
      </div>

      {/* Interactive Legend with Real Metrics */}
      <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
        {slices.map((slice) => {
          const isHovered = hoveredIdx === slice.index;
          return (
            <div
              key={`legend-${slice.index}`}
              onMouseEnter={() => setHoveredIdx(slice.index)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between text-xs ${
                isHovered
                  ? 'bg-slate-100 dark:bg-slate-800/90 border-slate-300 dark:border-slate-700 shadow-xs'
                  : 'bg-slate-50/50 dark:bg-slate-900/30 border-transparent hover:border-slate-200 dark:hover:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 truncate pr-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{slice.label}</span>
              </div>
              <div className="text-right shrink-0">
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {unit}
                  {slice.value.toLocaleString()}
                </span>
                <span className="ml-1 text-[10px] text-slate-400 font-mono">({slice.percentage}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
