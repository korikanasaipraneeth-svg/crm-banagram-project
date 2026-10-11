import React from 'react';
import { ShieldAlert, ArrowLeft, LayoutDashboard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from './Button';

interface AccessRestrictedProps {
  requiredRoles?: string[];
  moduleName?: string;
}

export const AccessRestricted: React.FC<AccessRestrictedProps> = ({
  requiredRoles,
  moduleName,
}) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="max-w-md w-full rounded-3xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#0d1829] shadow-2xl p-8 text-center flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-5 shadow-lg shadow-rose-500/10">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 mb-3 border border-rose-200 dark:border-rose-800">
          HTTP 403 Forbidden
        </span>

        <h2 className="text-xl font-bold font-heading text-slate-900 dark:text-white">
          Access Restricted
        </h2>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
          Your current enterprise role (
          <strong className="text-slate-900 dark:text-white font-mono">
            {currentUser?.role || 'Guest'}
          </strong>
          ) is not authorized to access {moduleName ? `the ${moduleName} module` : 'this workspace'}.
        </p>

        {requiredRoles && requiredRoles.length > 0 && (
          <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 w-full text-left">
            <span className="font-semibold block text-slate-700 dark:text-slate-300 mb-1">
              Authorized Roles:
            </span>
            <div className="flex flex-wrap gap-1">
              {requiredRoles.map((role) => (
                <span
                  key={role}
                  className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px]"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-3 mt-6 w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
          >
            Go Back
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/app/dashboard')}
            icon={<LayoutDashboard className="w-3.5 h-3.5" />}
            className="bg-brand-blue hover:bg-blue-600 text-white"
          >
            My Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
};
