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
    } else if (title && headers && rows) {
      exportToPdf(title, subtitle, headers, rows, filename || 'Export_Data');
    }
  };

  const isDisabled = disabled || (!onExportExcel && !onExportCsv && (!rows || rows.length === 0));

  if (compact) {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        {showCsv && (
          <button
            onClick={handleExportCsv}
            disabled={isDisabled}
            title="Download Raw CSV"
            className="px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-500/10 text-slate-700 dark:text-slate-300 hover:bg-slate-500/20 active:scale-95 border border-slate-500/20 transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        )}

        <button
          onClick={handleExportExcel}
          disabled={isDisabled}
          title="Download Excel / CSV Sheet"
          className="px-2.5 py-1 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 active:scale-95 border border-emerald-500/20 transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Excel</span>
        </button>

        <button
          onClick={handleExportPdf}
          disabled={isDisabled}
          title="Download / Print PDF Report"
          className="px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 active:scale-95 border border-rose-500/20 transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>PDF</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {showCsv && (
        <button
          onClick={handleExportCsv}
          disabled={isDisabled}
          title="Download Raw CSV"
          className={`px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 border transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
            onDark
              ? 'bg-white/95 hover:bg-white text-slate-800 border-white/40 shadow-sm'
              : 'bg-slate-100 hover:bg-slate-200 dark:bg-surface-dark-subtle dark:hover:bg-surface-dark-elevated text-slate-700 dark:text-slate-300 border-slate-200 dark:border-border-dark'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>CSV</span>
        </button>
      )}

      <button
        onClick={handleExportExcel}
        disabled={isDisabled}
        title="Download Excel / CSV Sheet"
        className={`px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 border transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
          onDark
            ? 'bg-emerald-50 hover:bg-white text-emerald-700 border-emerald-200/80 shadow-sm'
            : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/20'
        }`}
      >
        <FileSpreadsheet className="w-4 h-4" />
        <span>Export Excel</span>
      </button>

      <button
        onClick={handleExportPdf}
        disabled={isDisabled}
        title="Download / Print PDF Report"
        className={`px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 border transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
          onDark
            ? 'bg-rose-50 hover:bg-white text-rose-700 border-rose-200/80 shadow-sm'
            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 border-rose-500/20'
        }`}
      >
        <FileText className="w-4 h-4" />
        <span>Export PDF</span>
      </button>
    </div>
  );
};
