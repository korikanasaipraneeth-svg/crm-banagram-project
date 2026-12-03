import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

/**
 * Shared top navigation bar for public informational pages.
 * Uses normal document flow (not fixed) with a light translucent surface
 * so page content is never covered or obscured underneath.
 */
export const PublicNavbar: React.FC = () => {
  return (
    <header className="relative z-30 bg-white/55 dark:bg-slate-900/55 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <picture>
            <source srcSet="/hrx-logo.webp" type="image/webp" />
            <img
              src="/hrx-logo.png"
              alt="HRX Tech Solutions"
              width={320}
              height={109}
              decoding="async"
              className="h-9 sm:h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03] dark:bg-white/95 dark:px-2 dark:py-1 dark:rounded-lg"
            />
          </picture>
        </Link>

        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};
