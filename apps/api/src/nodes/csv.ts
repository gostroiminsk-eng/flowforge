export interface CSVOptions {
  delimiter?: string;
  quote?: string;
  escape?: string;
  headers?: boolean;
  encoding?: string;
}

export function parseCSV(content: string, options: CSVOptions = {}): Record<string, any>[] {
  const delimiter = options.delimiter || ',';
  const quote = options.quote || '"';
  const hasHeaders = options.headers !== false;

  const lines = content.split(/\r?\n/).filter(l => l.trim());
  if (lines.length === 0) return [];

  const rows: string[][] = [];
  for (const line of lines) {
    const row: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const next = line[i + 1];

      if (inQuotes) {
        if (char === quote && next === quote) {
          current += quote;
          i++;
        } else if (char === quote) {
          inQuotes = false;
        } else {
          current += char;
        }
      } else {
        if (char === quote) {
          inQuotes = true;
        } else if (char === delimiter) {
          row.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
    }
    row.push(current.trim());
    rows.push(row);
  }

  if (!hasHeaders) {
    return rows.map(row => {
      const obj: Record<string, any> = {};
      row.forEach((val, idx) => { obj[`column_${idx}`] = val; });
      return obj;
    });
  }

  const headers = rows[0];
  return rows.slice(1).map(row => {
    const obj: Record<string, any> = {};
    headers.forEach((header, idx) => {
      obj[header] = row[idx] || '';
    });
    return obj;
  });
}

export function toCSV(data: Record<string, any>[], options: CSVOptions = {}): string {
  if (!data || data.length === 0) return '';

  const delimiter = options.delimiter || ',';
  const quote = options.quote || '"';
  const includeHeaders = options.headers !== false;

  const headers = Object.keys(data[0]);
  const lines: string[] = [];

  if (includeHeaders) {
    lines.push(headers.map(h => escapeCSV(h, delimiter, quote)).join(delimiter));
  }

  for (const row of data) {
    const values = headers.map(header => {
      const val = row[header];
      const str = val === null || val === undefined ? '' : String(val);
      return escapeCSV(str, delimiter, quote);
    });
    lines.push(values.join(delimiter));
  }

  return lines.join('\n');
}

function escapeCSV(value: string, delimiter: string, quote: string): string {
  if (value.includes(delimiter) || value.includes(quote) || value.includes('\n')) {
    return quote + value.replace(new RegExp(quote, 'g'), quote + quote) + quote;
  }
  return value;
}

export function validateCSV(content: string, options: CSVOptions = {}): { valid: boolean; errors: string[]; rows: number; columns: number } {
  const errors: string[] = [];
  try {
    const data = parseCSV(content, options);
    if (data.length === 0) {
      errors.push('No data rows found');
    }
    const firstRowKeys = Object.keys(data[0] || {});
    for (let i = 0; i < data.length; i++) {
      const keys = Object.keys(data[i]);
      if (keys.length !== firstRowKeys.length) {
        errors.push(`Row ${i + 1} has ${keys.length} columns, expected ${firstRowKeys.length}`);
      }
    }
    return {
      valid: errors.length === 0,
      errors,
      rows: data.length,
      columns: firstRowKeys.length
    };
  } catch (e: any) {
    return { valid: false, errors: [e.message], rows: 0, columns: 0 };
  }
}
