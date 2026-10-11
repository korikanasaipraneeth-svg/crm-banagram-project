/**
 * ARSP CRM — Enterprise Secure Data Export Helper (CWE-1236 Hardened)
 * 
 * Provides safe CSV serialization with formula-injection defenses,
 * tenant header branding, and audit logging support.
 */

export function sanitizeCsvCell(value: any): string {
  if (value === null || value === undefined) return '""';
  let str: string;
  if (typeof value === 'object') {
    if (value.name) str = String(value.name);
    else if (value.title) str = String(value.title);
    else str = JSON.stringify(value);
  } else {
    str = String(value);
  }

  // CWE-1236: Prevent CSV / Spreadsheet Formula Injection
  // If raw string or trimmed string begins with =, +, -, @, tab, or CR, neutralize with single quote
  const trimmed = str.trim();
  if (/^[=\+\-@\t\r]/.test(str) || /^[=\+\-@\t\r]/.test(trimmed)) {
    str = `'${str}`;
  }

  // Escape inner double quotes by doubling them per RFC 4180
  return `"${str.replace(/"/g, '""')}"`;
}

export function toCsvString(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const lines: string[] = [];
  // Header row
  lines.push(headers.map(sanitizeCsvCell).join(','));
  // Data rows
  for (const row of rows) {
    lines.push(row.map(sanitizeCsvCell).join(','));
  }
  return lines.join('\r\n');
}
