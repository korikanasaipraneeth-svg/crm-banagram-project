import React from 'react';

export interface AuthHeroPanelProps {
  variant: 'login' | 'signup';
}

const HERO_CONTENT = {
  login: {
    line1: 'Simplify',
    line2: 'management with',
    accent: 'our dashboard.',
    subtitle:
      'Streamline your sales pipeline, autonomous AI agents, and Customer 360 operations from one unified workspace.',
  },
  signup: {
    line1: 'Scale your',
    line2: 'enterprise with',
    accent: 'our CRM.',
    subtitle:
      'Set up your multi-tenant workspace with explainable AI lead scoring, automated pipelines, and role-based governance.',
  },
} as const;

/**
 * Branded executive left-hand hero panel for Login and Signup pages.
 */
export const AuthHeroPanel: React.FC<AuthHeroPanelProps> = ({ variant }) => {
  const copy = HERO_CONTENT[variant];

  return (
    <aside
      aria-label="Tenant CRM Executive Overview"
      className="relative flex h-full min-h-[440px] w-full flex-col justify-between overflow-hidden rounded-[20px] bg-gradient-to-br from-[#001538] via-[#003a7d] to-[#006be6] p-7 sm:p-8 text-white shadow-inner"
    >
      {/* Subtle atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-[#22d3ee]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 top-12 h-56 w-56 rounded-full bg-[#3b82f6]/15 blur-3xl"
      />

      {/* Headline & Subtitle */}
      <div className="relative z-10 max-w-[310px] space-y-4 pt-1">
        <h2 className="font-heading text-[28px] sm:text-[31px] font-extrabold leading-[1.15] tracking-tight text-white">
          <span className="block">{copy.line1}</span>
          <span className="block">{copy.line2}</span>
          <span className="relative inline-block pb-2">
            {copy.accent}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 14"
              fill="none"
              className="absolute -bottom-0.5 left-0 h-3 w-full"
              preserveAspectRatio="none"
            >
              <path
                d="M3 10.5C58 3.5 148 2.5 217 8.5"
                stroke="#22D3EE"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </h2>

        <p className="text-[13px] leading-relaxed text-slate-200/90">
          {copy.subtitle}
        </p>
      </div>

      {/* Bottom Executive Visual */}
      <div className="relative z-10 mt-6 -mx-7 -mb-7 sm:-mx-8 sm:-mb-8 h-44 sm:h-48 overflow-hidden">
        <img
          src="/login-hero-bg.jpg"
          alt="Tenant CRM Executive Partnership"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          className="h-full w-full object-cover object-center opacity-85 mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#001d4a]/75 via-[#003a7d]/35 to-[#002963]"
        />
      </div>
    </aside>
  );
};

/**
 * Crisp inline vector brand mark replacing the missing /hrx-logo.png image.
 */
export const AuthBrandLogo: React.FC = () => (
  <div className="inline-flex items-center gap-2.5 select-none">
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#002b6b] to-[#0073ea] text-white shadow-sm">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4"
      >
        <path
          d="M4 17L10 7L15 14L20 6"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="6" r="2" fill="#22D3EE" />
      </svg>
    </div>
    <div className="leading-tight">
      <span className="block font-heading text-sm font-extrabold tracking-tight text-slate-900">
        HRX <span className="text-[#0073ea]">Tech</span>
      </span>
      <span className="block text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
        Solutions
      </span>
    </div>
  </div>
);
