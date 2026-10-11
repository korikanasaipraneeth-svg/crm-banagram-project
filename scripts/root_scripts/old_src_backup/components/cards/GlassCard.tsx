import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'ai' | 'clay';
  onClick?: () => void;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  variant = 'default',
  onClick,
}) => {
  const variantStyles = {
    default: 'bg-white/80 dark:bg-surface-dark/80 backdrop-blur-md border border-slate-200/80 dark:border-border-dark/80 shadow-sm',
    ai: 'bg-gradient-to-br from-[#0B1F3A]/90 to-[#0F1C2E]/90 backdrop-blur-xl border border-cyan-500/20 text-white shadow-ai-glow',
    clay: 'bg-white dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark shadow-clay-sm dark:shadow-clay-dark',
  };

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl p-6 transition-all duration-200 ${variantStyles[variant]} ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
