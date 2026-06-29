import React, { useState, useRef, useCallback } from 'react';
import { Upload, Download, FileText, X, Check, AlertCircle, Table } from 'lucide-react';

const API = 'http://localhost:3001';

interface CSVPreview {
  headers: string[];
  rows: number;
  preview: Record<string, any>[];
}

export default function CSVManager() {
  const [mode, setMode] = useState<'import' | 'export'>('import');
  const [csvContent, setCsvContent] = useState('');
  const [delimiter, setDelimiter] = useState(',');
  const [hasHeaders, setHasHeaders] = useState(true);
  const [preview, setPreview] = useState<CSVPreview | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [exportData, setExportData] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      setError('Please select a CSV file');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setCsvContent(content);
      parseCSV(content);
    };
    reader.readAsText(file);
  }, [delimiter, hasHeaders]);

  const parseCSV = async (content: string) => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/api/csv/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, delimiter, hasHeaders })
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        setPreview(null);
      } else {
        setPreview({
          headers: data.headers,
          rows: data.rows,
          preview: data.preview
        });
      }
    } catch (err: any) {
      setError(err.message);
    }
    setIsLoading(false);
  };

  const handleExport = async () => {
    if (!exportData.trim()) {
      setError('Please enter JSON data to export');
      return;
    }
    try {
      const parsed = JSON.parse(exportData);
      if (!Array.isArray(parsed)) {
        setError('Data must be a JSON array');
        return;
      }
      const csv = parsed.map((row: any) => {
        const values = Object.values(row);
        return values.map(v => String(v).includes(',') ? `"${v}"` : v).join(delimiter);
      });
      const headers = Object.keys(parsed[0] || {});
      const csvContent = [headers.join(delimiter), ...csv].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'export.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError('Invalid JSON: ' + err.message);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setCsvContent(content);
        parseCSV(content);
      };
      reader.readAsText(file);
    }
  }, [delimiter, hasHeaders]);

  return (
    <div className="flex flex-col h-full bg-dark-950">
      <div className="flex items-center justify-between px-4 py-3 bg-dark-900 border-b border-dark-700">
        <h2 className="text-sm font-semibold text-dark-100">CSV Import / Export</h2>
        <div className="flex gap-1">
          <button onClick={() => setMode('import')} className={`px-3 py-1 text-xs rounded ${mode === 'import' ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-300 hover:bg-dark-700'}`}>
            <Upload size={12} className="inline mr-1" />Import
          </button>
          <button onClick={() => setMode('export')} className={`px-3 py-1 text-xs rounded ${mode === 'export' ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-300 hover:bg-dark-700'}`}>
            <Download size={12} className="inline mr-1" />Export
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Settings */}
        <div className="flex gap-4">
          <div>
            <label className="text-xs text-dark-400 mb-1 block">Delimiter</label>
            <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className="bg-dark-800 border border-dark-600 rounded px-2 py-1 text-sm text-dark-100">
              <option value=",">Comma (,)</option>
              <option value=";">Semicolon (;)</option>
              <option value={"\t"}>Tab</option>
              <option value="|">Pipe (|)</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={hasHeaders} onChange={(e) => setHasHeaders(e.target.checked)} className="rounded" />
              <span className="text-xs text-dark-300">Has Headers</span>
            </label>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg">
            <AlertCircle size={14} className="text-red-400" />
            <span className="text-xs text-red-400">{error}</span>
            <button onClick={() => setError('')} className="ml-auto"><X size={12} className="text-red-400" /></button>
          </div>
        )}

        {mode === 'import' ? (
          <>
            {/* File Upload */}
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-dark-600 rounded-xl p-8 text-center cursor-pointer hover:border-primary-500 transition-colors"
            >
              <Upload size={32} className="mx-auto text-dark-500 mb-2" />
              <p className="text-sm text-dark-300">Drop CSV file here or click to upload</p>
              <p className="text-xs text-dark-500 mt-1">Supports .csv files</p>
              <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </div>

            {/* Paste Content */}
            <div>
              <label className="text-xs text-dark-400 mb-1 block">Or paste CSV content:</label>
              <textarea
                value={csvContent}
                onChange={(e) => { setCsvContent(e.target.value); if (e.target.value.trim()) parseCSV(e.target.value); }}
                placeholder="name,email,age&#10;John,john@example.com,30&#10;Jane,jane@example.com,25"
                rows={6}
                className="w-full bg-dark-800 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 font-mono focus:outline-none focus:border-primary-500 resize-none"
              />
            </div>

            {/* Preview */}
            {preview && (
              <div className="bg-dark-900 border border-dark-700 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-dark-800 border-b border-dark-700">
                  <div className="flex items-center gap-2">
                    <Check size={14} className="text-green-400" />
                    <span className="text-xs text-dark-200">Preview</span>
                  </div>
                  <span className="text-xs text-dark-400">{preview.rows} rows, {preview.headers.length} columns</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-dark-800">
                        {preview.headers.map((h, i) => (
                          <th key={i} className="px-3 py-2 text-left text-dark-300 font-medium border-b border-dark-700">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.preview.map((row, i) => (
                        <tr key={i} className="border-b border-dark-800">
                          {preview.headers.map((h, j) => (
                            <td key={j} className="px-3 py-2 text-dark-200">{row[h]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {preview.rows > 5 && (
                  <div className="px-4 py-2 text-xs text-dark-500 bg-dark-800">
                    ...and {preview.rows - 5} more rows
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            {/* Export */}
            <div>
              <label className="text-xs text-dark-400 mb-1 block">Paste JSON array to export as CSV:</label>
              <textarea
                value={exportData}
                onChange={(e) => setExportData(e.target.value)}
                placeholder='[{"name":"John","email":"john@example.com"},{"name":"Jane","email":"jane@example.com"}]'
                rows={8}
                className="w-full bg-dark-800 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 font-mono focus:outline-none focus:border-primary-500 resize-none"
              />
            </div>
            <button onClick={handleExport} className="w-full py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Download size={14} className="inline mr-2" />Export to CSV
            </button>
          </>
        )}
      </div>
    </div>
  );
}
