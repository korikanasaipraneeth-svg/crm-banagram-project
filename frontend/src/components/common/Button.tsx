import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'neutral' | 'premium' | 'ai' | 'danger' | 'ghost' | 'outline';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  children: React.ReactNode;
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  disabled,
  loading = false,
  ...props
}) => {
  const base = 'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none';

  const sizeStyles = {
    xs: 'text-[11px] px-2.5 py-1 gap-1',
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2 gap-2',
    lg: 'text-base px-6 py-2.5 gap-2.5',
  };

  const variantStyles: Record<ButtonVariant, string> = {
    primary: 'bg-brand-blue hover:bg-brand-blue-hover text-white shadow-sm focus:ring-brand-blue',
    secondary: 'bg-white dark:bg-surface-dark-subtle text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-border-dark hover:bg-slate-50 dark:hover:bg-surface-dark-elevated focus:ring-slate-400',
    neutral: 'bg-white dark:bg-surface-dark-subtle text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-border-dark hover:bg-slate-50 dark:hover:bg-surface-dark-elevated focus:ring-slate-400',
    premium: 'bg-brand-blue hover:bg-brand-blue-hover dark:bg-brand-navy dark:hover:bg-brand-navy-deep text-white border border-brand-blue/30 dark:border-brand-gold/40 shadow-sm dark:shadow-gold-glow dark:hover:border-brand-gold focus:ring-brand-blue dark:focus:ring-brand-gold',
    ai: 'bg-gradient-to-r from-blue-600 via-purple-600 to-cyan-500 hover:from-blue-700 hover:via-purple-700 hover:to-cyan-600 text-white shadow-ai-glow focus:ring-purple-400',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm focus:ring-rose-500',
    ghost: 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-surface-dark-subtle focus:ring-slate-400',
    outline: 'bg-transparent border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-surface-dark-subtle focus:ring-slate-400',
  };

  return (
    <button
      className={`${base} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
      ) : (
        icon && <span className="flex-shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
};
