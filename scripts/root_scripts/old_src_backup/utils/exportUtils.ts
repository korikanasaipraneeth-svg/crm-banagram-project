/**
 * ARSP CRM — Enterprise Data Export Utilities (Excel & PDF)
 */

export interface ExportColumn {
  header: string;
  key: string;
  formatter?: (value: any, row: any) => string;
}

/**
 * Clean data field formatting to text for spreadsheets & PDF tables
 */
function sanitizeCell(value: any): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    if (value.name) return value.name;
    if (value.title) return value.title;
    return JSON.stringify(value);
  }
  return String(value).trim();
}

/**
 * Export tabular data as an Excel-compatible CSV / Spreadsheet file (.csv / .xlsx)
 */
export function exportToExcel(
  filename: string,
  headers: string[],
  rows: (string | number | boolean)[][]
) {
  const cleanFilename = filename.endsWith('.csv') || filename.endsWith('.xlsx')
    ? filename
    : `${filename}.csv`;

  // Build CSV content with UTF-8 Byte Order Mark (\uFEFF) for Excel auto-formatting
  const csvRows: string[] = [];

  // Add header row
  csvRows.push(headers.map(h => `"${sanitizeCell(h).replace(/"/g, '""')}"`).join(','));

  // Add data rows
  for (const row of rows) {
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
    URL.revokeObjectURL(url);
  }
}

/**
 * Export tabular data as a clean PDF Report via dynamic printable document
 */
export function exportToPdf(
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number | boolean)[][],
  filename: string = 'arsp_export_report'
) {
  // Create print window with styled enterprise layout
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate the PDF report.');
    return;
  }

  const dateStr = new Date().toLocaleString();
  const tableHeadersHtml = headers.map(h => `<th style="padding: 10px 12px; border-bottom: 2px solid #0F172A; text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569; background-color: #F8FAFC;">${sanitizeCell(h)}</th>`).join('');

  const tableRowsHtml = rows.map((row, idx) => {
    const bg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
    const cellsHtml = row.map(cell => `<td style="padding: 9px 12px; border-bottom: 1px solid #E2E8F0; font-size: 11px; color: #1E293B;">${sanitizeCell(cell)}</td>`).join('');
    return `<tr style="background-color: ${bg};">${cellsHtml}</tr>`;
  }).join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title} — ARSP CRM Report</title>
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
            <span class="meta-badge">ARSP Enterprise CRM</span>
            <h1>${title}</h1>
            <p>${subtitle}</p>
          </div>
          <div class="meta-area">
            <div><strong>Generated:</strong> ${dateStr}</div>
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
          <div>Confidential &bull; ARSP CRM Enterprise Operating System</div>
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

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
