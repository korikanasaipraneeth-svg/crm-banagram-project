import React from 'react';
import { FileSpreadsheet, FileText, Download } from 'lucide-react';
import { exportToCsv, exportToExcel, exportToPdf, setExportFormatOverride } from '../../utils/exportUtils';

export interface ExportButtonsProps {
  title?: string;
  subtitle?: string;
  filename?: string;
  headers?: string[];
  rows?: (string | number | boolean)[][];
  onExportCsv?: () => void | Promise<void>;
  onExportExcel?: () => void | Promise<void>;
  onExportPdf?: () => void | Promise<void>;
  showCsv?: boolean;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
  onDark?: boolean;
}

export const ExportButtons: React.FC<ExportButtonsProps> = ({
  title,
  subtitle = 'Enterprise Operating System Data Extract',
  filename,
  headers,
  rows,
  onExportCsv,
  onExportExcel,
  onExportPdf,
  showCsv = true,
  disabled = false,
  className = '',
  compact = false,
  onDark = false,
}) => {
  const handleExportCsv = async () => {
    if (onExportCsv) {
      await onExportCsv();
    } else if (filename && headers && rows) {
      exportToCsv(filename, headers, rows);
    } else if (onExportExcel) {
      try {
        setExportFormatOverride('csv');
        await onExportExcel();
      } finally {
        setExportFormatOverride(null);
      }
    }
  };

  const handleExportExcel = async () => {
    if (onExportExcel) {
      await onExportExcel();
    } else if (filename && headers && rows) {
      exportToExcel(filename, headers, rows);
    }
  };

  const handleExportPdf = async () => {
    if (onExportPdf) {
      await onExportPdf();
    } else if (headers && rows) {
      exportToPdf(title || filename || 'CRM Data Export', subtitle, headers, rows, filename || 'Export_Data');
    }
  };

  const isDisabled = disabled || (!onExportExcel && !onExportCsv && (!rows || rows.length === 0));

  if (compact) {
    return (
      <div className={`flex flex-nowrap items-center gap-1.5 shrink-0 ${className}`}>
        {showCsv && (
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isDisabled}
            title="Download CSV"
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
              onDark
                ? 'bg-white hover:bg-slate-100 text-slate-800 border border-white/80 shadow-sm'
                : 'bg-slate-500/10 text-slate-700 dark:text-slate-300 hover:bg-slate-500/20 border border-slate-500/20'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleExportPdf}
          disabled={isDisabled}
          title="Download / Print PDF Report"
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
            onDark
              ? 'bg-rose-600 hover:bg-rose-700 text-white border border-rose-500 shadow-sm'
              : 'bg-white text-[#2563EB] border border-[#2563EB]/40 hover:bg-[#F1F5F9] dark:bg-surface-dark-subtle dark:text-cyan-400 dark:border-cyan-500/40 dark:hover:bg-surface-dark-elevated focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>PDF</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`flex flex-nowrap items-center gap-2 shrink-0 ${className}`}>
      {showCsv && (
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={isDisabled}
          title="Download CSV"
          className={`px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
            onDark
              ? 'bg-white hover:bg-slate-100 text-slate-800 border border-white/80 shadow-sm'
              : 'bg-slate-100 hover:bg-slate-200 dark:bg-surface-dark-subtle dark:hover:bg-surface-dark-elevated text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-border-dark'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>CSV</span>
        </button>
      )}

      <button
        type="button"
        onClick={handleExportPdf}
        disabled={isDisabled}
        title="Download / Print PDF Report"
        className={`px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
          onDark
            ? 'bg-rose-600 hover:bg-rose-700 text-white border border-rose-500 shadow-sm'
            : 'bg-white text-[#2563EB] border border-[#2563EB]/40 hover:bg-[#F1F5F9] dark:bg-surface-dark-subtle dark:text-cyan-400 dark:border-cyan-500/40 dark:hover:bg-surface-dark-elevated focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30'
        }`}
      >
        <FileText className="w-4 h-4" />
        <span>Export PDF</span>
      </button>
    </div>
  );
};
