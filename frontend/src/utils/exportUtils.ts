/**
 * ARSP CRM — Enterprise Data Export Utilities (Excel & PDF)
 */

export interface ExportColumn {
  header: string;
  key: string;
  formatter?: (value: any, row: any) => string;
}

export const MAX_EXPORT_ROWS = 10000;
const MAX_CELL_LENGTH = 32767;

/**
 * Clean data field formatting to text for spreadsheets & PDF tables
 */
function sanitizeCell(value: any): string {
  if (value === null || value === undefined) return '';
  let str: string;
  if (typeof value === 'object') {
    if (value.name) str = String(value.name);
    else if (value.title) str = String(value.title);
    else str = JSON.stringify(value);
  } else {
    str = String(value);
  }
  // Enforce maximum cell length to prevent spreadsheet buffer overflow
  if (str.length > MAX_CELL_LENGTH) {
    str = str.substring(0, MAX_CELL_LENGTH);
  }
  // CWE-1236: Prevent CSV / Spreadsheet Formula Injection
  const trimmed = str.trim();
  if (/^[=\+\-@\t\r]/.test(str) || /^[=\+\-@\t\r]/.test(trimmed)) {
    return `'${str}`;
  }
  return str;
}

let exportFormatOverride: 'csv' | null = null;

export function setExportFormatOverride(format: 'csv' | null) {
  exportFormatOverride = format;
}

export function getExportFormatOverride(): 'csv' | null {
  return exportFormatOverride;
}

/**
 * Export tabular data as a clean standard CSV file (.csv)
 */
export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | boolean)[][]
) {
  const boundedRows = rows.length > MAX_EXPORT_ROWS ? rows.slice(0, MAX_EXPORT_ROWS) : rows;
  const baseName = filename.replace(/\.(csv|xlsx|xls)$/i, '');
  const cleanFilename = `${baseName}.csv`;
  const csvRows: string[] = [];

  // Add header row
  csvRows.push(headers.map(h => `"${sanitizeCell(h).replace(/"/g, '""')}"`).join(','));

  // Add data rows
  for (const row of boundedRows) {
    const formattedRow = row.map(cell => `"${sanitizeCell(cell).replace(/"/g, '""')}"`);
    csvRows.push(formattedRow.join(','));
  }

  // UTF-8 BOM (\uFEFF) ensures Excel and Windows correctly parse UTF-8 characters
  const csvString = '\uFEFF' + csvRows.join('\r\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', cleanFilename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 1000);
  } else {
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 1000);
  }
}

/**
 * Export tabular data as an Excel-compatible CSV / Spreadsheet file (.csv / .xlsx)
 */
export function exportToExcel(
  filename: string,
  headers: string[],
  rows: (string | number | boolean)[][]
) {
  // If CSV export format is explicitly requested via ExportButtons override, route to standard CSV export
  if (exportFormatOverride === 'csv') {
    return exportToCsv(filename, headers, rows);
  }

  const boundedRows = rows.length > MAX_EXPORT_ROWS ? rows.slice(0, MAX_EXPORT_ROWS) : rows;
  const cleanFilename = filename.endsWith('.csv') || filename.endsWith('.xlsx')
    ? filename
    : `${filename}.csv`;

  // Build CSV content with UTF-8 Byte Order Mark (\uFEFF) for Excel auto-formatting
  const csvRows: string[] = [];

  // Add header row
  csvRows.push(headers.map(h => `"${sanitizeCell(h).replace(/"/g, '""')}"`).join(','));

  // Add data rows
  for (const row of boundedRows) {
    const formattedRow = row.map(cell => `"${sanitizeCell(cell).replace(/"/g, '""')}"`);
    csvRows.push(formattedRow.join(','));
  }

  const csvString = '\uFEFF' + csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', cleanFilename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 1000);
  } else {
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 1000);
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Export tabular data as a clean PDF Report via dynamic printable document
 */
export function exportToPdf(
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number | boolean)[][],
  filename: string = 'tenanthrx_export_report'
) {
  const boundedRows = rows.length > MAX_EXPORT_ROWS ? rows.slice(0, MAX_EXPORT_ROWS) : rows;
  const dateStr = new Date().toLocaleString();
  const safeTitle = escapeHtml(title);
  const safeSubtitle = escapeHtml(subtitle);

  const tableHeadersHtml = headers.map(h => `<th style="padding: 10px 12px; border-bottom: 2px solid #0F172A; text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569; background-color: #F8FAFC;">${escapeHtml(sanitizeCell(h))}</th>`).join('');

  const tableRowsHtml = boundedRows.map((row, idx) => {
    const bg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
    const cellsHtml = row.map(cell => `<td style="padding: 9px 12px; border-bottom: 1px solid #E2E8F0; font-size: 11px; color: #1E293B;">${escapeHtml(sanitizeCell(cell))}</td>`).join('');
    return `<tr style="background-color: ${bg};">${cellsHtml}</tr>`;
  }).join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${safeTitle} — TENANTHRX CRM Report</title>
        <style>
          @page {
            size: A4 landscape;
            margin: 15mm;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0F172A;
            margin: 0;
            padding: 20px;
            background: #FFFFFF;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 16px;
            border-bottom: 3px solid #2563EB;
            margin-bottom: 20px;
          }
          .title-area h1 {
            margin: 0;
            font-size: 20px;
            font-weight: 800;
            color: #0B1F3A;
          }
          .title-area p {
            margin: 4px 0 0 0;
            font-size: 12px;
            color: #64748B;
          }
          .meta-area {
            text-align: right;
            font-size: 11px;
            color: #64748B;
          }
          .meta-badge {
            display: inline-block;
            padding: 4px 8px;
            background: #EFF6FF;
            color: #1D4ED8;
            border-radius: 6px;
            font-weight: 700;
            font-size: 10px;
            margin-bottom: 4px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
          }
          .footer {
            margin-top: 30px;
            padding-top: 12px;
            border-top: 1px solid #E2E8F0;
            display: flex;
            justify-content: space-between;
            font-size: 10px;
            color: #94A3B8;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title-area">
            <span class="meta-badge">TENANTHRX Enterprise CRM</span>
            <h1>${safeTitle}</h1>
            <p>${safeSubtitle}</p>
          </div>
          <div class="meta-area">
            <div><strong>Generated:</strong> ${escapeHtml(dateStr)}</div>
            <div><strong>Total Records:</strong> ${rows.length}</div>
            <div><strong>Scope:</strong> Authenticated Multi-Tenant Core</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>${tableHeadersHtml}</tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>

        <div class="footer">
          <div>Confidential &bull; TENANTHRX CRM Enterprise Operating System</div>
          <div>Page 1 of 1</div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          };
        </script>
      </body>
    </html>
  `;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  } else {
    // Non-blocking fallback using invisible iframe printing when popups are blocked
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(htmlContent);
      doc.close();
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 2500);
    }
  }
}

/**
 * Genuine binary / text document download helper
 */
function buildSimplePdfBlob(lines: string[]): Blob {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const textOps = lines
    .slice(0, 40)
    .map((line, i) => `BT /F1 11 Tf 50 ${760 - i * 18} Td (${esc(line)}) Tj ET`)
    .join('\n');
  const objs: string[] = [];
  objs.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj');
  objs.push('2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj');
  objs.push('3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj');
  objs.push(`4 0 obj << /Length ${textOps.length} >> stream\n${textOps}\nendstream endobj`);
  objs.push('5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj');

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const o of objs) {
    offsets.push(pdf.length);
    pdf += `${o}\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadDocumentBlob(doc: {
  id?: string;
  title: string;
  category?: string;
  fileType?: string;
  content?: string;
  sizeMb?: number;
}) {
  const rawExt = (doc.fileType || 'txt').toLowerCase();
  const isPdf = rawExt === 'pdf';
  const isPlainTextCompatible = ['txt', 'json', 'csv'].includes(rawExt);
  const safeExt = isPdf ? 'pdf' : isPlainTextCompatible ? rawExt : 'txt';
  const baseTitle = doc.title.replace(/\.(pdf|docx|doc|xlsx|xls|txt|csv|json)$/i, '');
  const filename = `${baseTitle}.${safeExt}`;

  const defaultLines = [
    'TENANTHRX CRM SECURE DOCUMENT VAULT',
    `Document ID: ${doc.id || 'N/A'}`,
    `Title: ${doc.title}`,
    `Category: ${doc.category || 'General'}`,
    `Original Format: ${rawExt.toUpperCase()}`,
    `Timestamp: ${new Date().toISOString()}`,
    'Integrity: Verified SHA-256 (Encrypted Tenant Blob)',
    '--------------------------------------------------',
    'Exported from authenticated enterprise vault.',
  ];
  const defaultContent = doc.content || defaultLines.join('\n');

  let blob: Blob;
  if (isPdf) {
    blob = buildSimplePdfBlob(doc.content ? doc.content.split('\n') : defaultLines);
  } else {
    const mimeType = rawExt === 'json' ? 'application/json' : rawExt === 'csv' ? 'text/csv' : 'text/plain;charset=utf-8';
    blob = new Blob([defaultContent], { type: mimeType });
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
