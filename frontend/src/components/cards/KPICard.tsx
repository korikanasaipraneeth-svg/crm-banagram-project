import React from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: React.ReactNode;
  subtitle?: string;
  onClick?: () => void;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  change,
  changeType = 'positive',
  icon,
  subtitle,
  onClick
}) => {
  const changeColors = {
    positive: 'text-brand-teal dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40',
    negative: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40',
    neutral: 'text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40',
  };

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl p-5 transition-all duration-200 border border-slate-200/80 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm hover:shadow-md hover:-translate-y-0.5 ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {title}
        </span>
        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-surface-dark-subtle text-brand-blue dark:text-cyan-400">
          {icon}
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <div className="text-2xl lg:text-3xl font-bold font-heading text-slate-900 dark:text-white tracking-tight">
          {value}
        </div>
        {change && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-md flex items-center ${changeColors[changeType]}`}>
            {change}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate">
          {subtitle}
        </p>
      )}
    </div>
  );
};
