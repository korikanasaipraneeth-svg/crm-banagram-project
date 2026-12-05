import React from 'react';
import { Sparkles } from 'lucide-react';

interface PremiumKPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  badgeText?: string;
  onClick?: () => void;
}

export const PremiumKPICard: React.FC<PremiumKPICardProps> = ({
  title,
  value,
  subtitle,
  icon,
  badgeText = 'Executive Priority',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 lg:p-6 transition-all duration-300 border border-[#E5E7EB] dark:border-border-dark bg-white dark:bg-surface-dark text-[#172B4D] dark:text-white shadow-sm hover:shadow-md hover:-translate-y-0.5 ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            {badgeText}
          </span>
        </div>
        <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-border-dark shrink-0">
          {icon}
        </div>
      </div>

      <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1 truncate" title={title}>{title}</div>
      <div className="text-2xl sm:text-3xl font-bold font-heading text-[#172B4D] dark:text-white tracking-tight">
        {value}
      </div>

      {subtitle && (
        <div className="mt-2.5 sm:mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2.5 sm:pt-3 border-t border-slate-100 dark:border-slate-800">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
          <span className="line-clamp-2 leading-snug" title={subtitle}>{subtitle}</span>
        </div>
      )}
    </div>
  );
};
