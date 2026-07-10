'use client';

import React from 'react';
import { FileSpreadsheet, Eye } from 'lucide-react';

interface CsvPreviewTableProps {
  data: any[];
  headers: string[];
  fileName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isImporting: boolean;
}

export default function CsvPreviewTable({
  data,
  headers,
  fileName,
  onConfirm,
  onCancel,
  isImporting,
}: CsvPreviewTableProps) {
  // Show up to 10 rows as preview to maintain smooth rendering
  const previewRows = data.slice(0, 10);
  const totalRows = data.length;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* File Info Card */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-slate-900/60 border border-slate-800 rounded-2xl gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-slate-200 font-semibold">{fileName}</h3>
            <p className="text-slate-400 text-xs font-medium">
              Parsed successfully • {totalRows} total rows detected
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <button
            onClick={onCancel}
            disabled={isImporting}
            className="flex-1 sm:flex-none px-4 py-2 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-slate-200 text-sm font-medium rounded-xl transition-colors disabled:opacity-50"
          >
            Upload Another
          </button>
          <button
            onClick={onConfirm}
            disabled={isImporting}
            className="flex-1 sm:flex-none px-5 py-2 bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-500/50 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center space-x-2"
          >
            {isImporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Mapping Leads...</span>
              </>
            ) : (
              <span>Confirm & Import Lead Data</span>
            )}
          </button>
        </div>
      </div>

      {/* Preview Table Card */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center space-x-2 px-6 py-4 border-b border-slate-800 bg-slate-900/30">
          <Eye className="w-4 h-4 text-slate-400" />
          <h4 className="text-slate-300 font-medium text-sm">
            Data Preview (Showing first {previewRows.length} of {totalRows} rows)
          </h4>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-900 shadow-sm z-10">
              <tr className="border-b border-slate-850">
                <th className="px-5 py-3 text-slate-400 font-semibold uppercase tracking-wider bg-slate-900 border-r border-slate-800/40">
                  #
                </th>
                {headers.map((header) => (
                  <th
                    key={header}
                    className="px-5 py-3 text-slate-300 font-semibold uppercase tracking-wider bg-slate-900 border-r border-slate-800/40"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 bg-slate-950">
              {previewRows.map((row, index) => (
                <tr key={index} className="hover:bg-slate-900/30 transition-colors">
                  <td className="px-5 py-3 text-slate-500 font-medium border-r border-slate-900 bg-slate-900/10">
                    {index + 1}
                  </td>
                  {headers.map((header) => (
                    <td
                      key={header}
                      className="px-5 py-3 text-slate-400 max-w-xs truncate border-r border-slate-900 font-normal"
                    >
                      {row[header] !== undefined && row[header] !== null
                        ? String(row[header])
                        : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalRows > 10 && (
          <div className="px-6 py-3 border-t border-slate-850 bg-slate-900/10 text-center text-xs text-slate-500 font-medium">
            Showing preview of 10 out of {totalRows} total rows. The entire file will be processed when importing.
          </div>
        )}
      </div>
    </div>
  );
}
