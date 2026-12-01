import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Crisp inline brand mark for HRX Tech Solutions / ARSP CRM on Auth pages.
 */
export const AuthBrandLogo: React.FC = () => {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 shrink-0 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#021d49] via-[#004599] to-[#0073ea] text-white shadow-sm transition-transform duration-200 group-hover:scale-[1.04]">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            d="M4 17L10.5 6.5L14 12.5L16.8 8.5L20 17H4Z"
            fill="currentColor"
            fillOpacity="0.95"
          />
          <circle cx="17.5" cy="6.5" r="2" fill="#38BDF8" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="font-heading text-sm font-extrabold tracking-tight text-slate-900">
          HRX <span className="text-[#0073ea]">Tech</span>
        </div>
        <div className="text-[10px] font-medium tracking-wide text-slate-400">
          Solutions • CRM
        </div>
      </div>
    </Link>
  );
};
