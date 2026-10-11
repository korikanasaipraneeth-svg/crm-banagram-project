import React from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

interface ExportButtonsProps {
  title?: string;
  subtitle?: string;
  filename?: string;
  headers?: string[];
  rows?: (string | number | boolean)[][];
  onExportExcel?: () => void;
  onExportPdf?: () => void;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
}

export const ExportButtons: React.FC<ExportButtonsProps> = ({
  title,
  subtitle = 'Enterprise Operating System Data Extract',
  filename,
  headers,
  rows,
  onExportExcel,
  onExportPdf,
  disabled = false,
  className = '',
  compact = false,
}) => {
  const handleExportExcel = () => {
    if (onExportExcel) {
      onExportExcel();
    } else if (filename && headers && rows) {
      exportToExcel(filename, headers, rows);
    }
  };

  const handleExportPdf = () => {
    if (onExportPdf) {
      onExportPdf();
    } else if (title && headers && rows) {
      exportToPdf(title, subtitle, headers, rows, filename || 'Export_Data');
    }
  };

  const isDisabled = disabled || (!onExportExcel && (!rows || rows.length === 0));

  if (compact) {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        <button
          onClick={handleExportExcel}
          disabled={isDisabled}
          title="Download Excel / CSV Sheet"
          className="px-2.5 py-1 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Excel</span>
        </button>

        <button
          onClick={handleExportPdf}
          disabled={isDisabled}
          title="Download / Print PDF Report"
          className="px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>PDF</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        onClick={handleExportExcel}
        disabled={isDisabled}
        title="Download Excel / CSV Sheet"
        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <FileSpreadsheet className="w-4 h-4" />
        <span>Export Excel</span>
      </button>

      <button
        onClick={handleExportPdf}
        disabled={isDisabled}
        title="Download / Print PDF Report"
        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <FileText className="w-4 h-4" />
        <span>Export PDF</span>
      </button>
    </div>
  );
};
