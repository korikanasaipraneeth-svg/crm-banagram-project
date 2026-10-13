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
      className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 lg:p-6 transition-all duration-300 border border-brand-gold/30 bg-gradient-to-br from-brand-navy via-brand-navy-deep to-[#0A182F] text-white shadow-lg hover:shadow-gold-glow hover:-translate-y-0.5 ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      {/* Decorative Gold Radial Glow */}
      <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-brand-gold/10 blur-2xl pointer-events-none" />

      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-brand-gold" />
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-brand-gold">
            {badgeText}
          </span>
        </div>
        <div className="p-2 sm:p-2.5 rounded-xl bg-white/10 text-brand-gold backdrop-blur-sm border border-brand-gold/20 shrink-0">
          {icon}
        </div>
      </div>

      <div className="text-xs text-slate-300 font-medium mb-1 truncate" title={title}>{title}</div>
      <div className="text-2xl sm:text-3xl font-bold font-heading text-white tracking-tight">
        {value}
      </div>

      {subtitle && (
        <div className="mt-2.5 sm:mt-3 flex items-center gap-2 text-xs text-slate-300/90 pt-2.5 sm:pt-3 border-t border-white/10">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-pulse shrink-0" />
          <span className="line-clamp-2 leading-snug" title={subtitle}>{subtitle}</span>
        </div>
      )}
    </div>
  );
};
