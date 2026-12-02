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

      {/* Bottom Executive Partnership Illustration */}
      <div className="relative z-10 mt-5 -mx-7 -mb-7 sm:-mx-8 sm:-mb-8 flex items-end justify-center pt-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 h-40 w-40 rounded-full bg-sky-400/20 blur-2xl"
        />
        <picture className="relative z-10 flex items-end justify-center">
          <source srcSet="/executive-partnership.webp" type="image/webp" />
          <img
            src="/executive-partnership.png"
            alt="Tenant CRM Executive Partnership"
            width={640}
            height={622}
            fetchPriority="high"
            decoding="async"
            className="max-h-[210px] sm:max-h-[235px] w-auto object-contain object-bottom drop-shadow-[0_14px_24px_rgba(0,12,36,0.35)] select-none"
          />
        </picture>
      </div>
    </aside>
  );
};

/**
 * HRX Tech Solutions brand logo using the uploaded /hrx-logo.png asset.
 */
export const AuthBrandLogo: React.FC = () => (
  <picture>
    <source srcSet="/hrx-logo.webp" type="image/webp" />
    <img
      src="/hrx-logo.png"
      alt="HRX Tech Solutions"
      width={320}
      height={109}
      decoding="async"
      className="h-9 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
    />
  </picture>
);
