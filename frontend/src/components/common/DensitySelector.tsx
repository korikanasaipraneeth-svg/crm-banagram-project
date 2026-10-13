import React, { useState, useRef, useEffect } from 'react';
import { useDensity, DensityMode } from '../../context/DensityContext';
import { Sliders, Check, Monitor, Sparkles, ZoomIn } from 'lucide-react';

export const DensitySelector: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { mode, effectiveDensity, zoomLevel, viewportWidth, viewportHeight, setMode } = useDensity();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const options: { id: DensityMode; label: string; desc: string; badge?: string }[] = [
    {
      id: 'auto',
      label: 'Auto Adaptive',
      desc: `Auto-tunes to zoom (${zoomLevel}%) & screen (${viewportWidth}x${viewportHeight})`,
      badge: 'Smart',
    },
    {
      id: 'compact',
      label: 'Compact Mode',
      desc: 'High density for zoom-in & smaller laptop screens',
    },
    {
      id: 'normal',
      label: 'Standard Mode',
      desc: 'Balanced spacing for standard desktop displays',
    },
    {
      id: 'spacious',
      label: 'Spacious Mode',
      desc: 'Generous padding for 2K/4K ultra-wide monitors',
    },
  ];

  return (
    <div className={`relative ${className}`} ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200/90 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle hover:bg-slate-100 dark:hover:bg-surface-dark-elevated text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all flex items-center gap-1.5 shadow-2xs group"
        title={`Interface Density: ${effectiveDensity.toUpperCase()} (Zoom: ${zoomLevel}%). Click to adjust.`}
      >
        <Sliders className="w-3.5 h-3.5 text-brand-blue dark:text-cyan-400 shrink-0 group-hover:rotate-45 transition-transform" />
        <span className="hidden sm:inline text-[11px] font-bold text-slate-800 dark:text-slate-200">
          {mode === 'auto' ? (
            <span className="flex items-center gap-1">
              <span>{zoomLevel}%</span>
              <span className="text-[10px] text-slate-400 capitalize">({effectiveDensity})</span>
            </span>
          ) : (
            <span className="capitalize">{mode}</span>
          )}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-2xl p-2.5 z-50 animate-in fade-in slide-in-from-top-2 text-left">
          <div className="px-2.5 py-2 border-b border-slate-100 dark:border-border-dark mb-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-brand-blue dark:text-cyan-400" />
                Display & Zoom Density
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-brand-blue/10 text-brand-blue dark:text-cyan-400 font-bold">
                {zoomLevel}% Zoom
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              Viewport: {viewportWidth} &times; {viewportHeight}px &bull; Active: <strong className="text-brand-blue dark:text-cyan-400 uppercase">{effectiveDensity}</strong>
            </p>
          </div>

          <div className="space-y-1">
            {options.map((opt) => {
              const isSelected = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => {
                    setMode(opt.id);
                    setIsOpen(false);
                  }}
                  className={`w-full p-2 rounded-xl text-left transition-all flex items-start justify-between gap-2 ${
                    isSelected
                      ? 'bg-brand-blue/10 dark:bg-cyan-500/15 text-slate-900 dark:text-white border border-brand-blue/20 dark:border-cyan-500/30'
                      : 'hover:bg-slate-50 dark:hover:bg-surface-dark-subtle text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold">{opt.label}</span>
                      {opt.badge && (
                        <span className="text-[9px] font-extrabold uppercase px-1 py-0.2 rounded bg-gradient-to-r from-brand-blue/20 to-purple-500/20 text-brand-blue dark:text-cyan-300">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {opt.desc}
                    </p>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-brand-blue dark:text-cyan-400 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
