import React from 'react';
import { PublicNavbar } from './PublicNavbar';
import { EnterpriseFooter } from './EnterpriseFooter';

interface PublicPageLayoutProps {
  children: React.ReactNode;
  maxWidthClass?: string;
}

/**
 * Shared layout shell for public informational and security pages.
 */
export const PublicPageLayout: React.FC<PublicPageLayoutProps> = ({
  children,
  maxWidthClass = 'max-w-7xl',
}) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white transition-colors overflow-x-clip font-sans flex flex-col">
      <PublicNavbar />

      <main className={`flex-1 pt-14 sm:pt-16 pb-24 px-4 ${maxWidthClass} w-full mx-auto`}>
        {children}
      </main>

      <EnterpriseFooter />
    </div>
  );
};
