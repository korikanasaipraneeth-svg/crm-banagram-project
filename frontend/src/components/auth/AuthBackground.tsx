import React from 'react';

/**
 * Full-bleed geometric faceted backdrop for authentication pages.
 */
export const AuthBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#F8FAFC] dark:bg-[#07111F]"
    >
      <div className="absolute -top-32 -left-32 h-[480px] w-[480px] rounded-full bg-brand-blue/10 blur-3xl dark:bg-brand-blue/15" />
      <div className="absolute -bottom-32 -right-32 h-[520px] w-[520px] rounded-full bg-brand-teal/10 blur-3xl dark:bg-brand-cyan/10" />
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.35] dark:opacity-[0.18]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="auth-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.75"
              className="text-slate-200 dark:text-slate-800"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#auth-grid)" />
      </svg>
    </div>
  );
};
