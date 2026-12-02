import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export interface AuthCardNavbarProps {
  /** Retained for backwards compatibility with callers */
  variant?: 'login' | 'signup';
}

/**
 * Compact, enterprise-grade Back button pill aligned to the right end
 * of the authentication card header.
 */
export const AuthCardNavbar: React.FC<AuthCardNavbarProps> = () => {
  const navigate = useNavigate();

  const handleBack = () => {
    const hasInAppHistory =
      typeof window !== 'undefined' &&
      typeof window.history?.state?.idx === 'number' &&
      window.history.state.idx > 0;

    if (hasInAppHistory) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <nav aria-label="Card navigation" className="inline-flex items-center">
      <button
        type="button"
        onClick={handleBack}
        aria-label="Go back"
        title="Go back"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/85 hover:bg-white border border-slate-200/80 hover:border-slate-300 text-[11.5px] font-semibold text-slate-600 hover:text-[#0052cc] shadow-[0_1px_3px_rgba(15,23,42,0.05)] hover:shadow-xs backdrop-blur-sm transition-all duration-150 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back</span>
      </button>
    </nav>
  );
};
