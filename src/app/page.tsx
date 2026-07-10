'use client';

import React, { useState } from 'react';
import CsvUpload from '@/components/CsvUpload';
import CsvPreviewTable from '@/components/CsvPreviewTable';
import ImportResults from '@/components/ImportResults';
import { CRMLead, CSVImporterResponse, SkippedRecord } from '@/types/crm';
import { Database, ArrowRight, Upload, CheckCircle2, AlertCircle } from 'lucide-react';

export default function Home() {
  const [step, setStep] = useState<0 | 1 | 2>(0); // 0: Upload, 1: Preview, 2: Results
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [importedLeads, setImportedLeads] = useState<CRMLead[]>([]);
  const [skippedRecords, setSkippedRecords] = useState<SkippedRecord[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDataLoaded = (data: any[], cols: string[], name: string) => {
    setParsedData(data);
    setHeaders(cols);
    setFileName(name);
    setStep(1);
    setError(null);
  };

  const handleConfirmImport = async () => {
    setIsImporting(true);
    setError(null);

    try {
      const response = await fetch('/api/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName,
          leads: parsedData,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: CSVImporterResponse = await response.json();

      if (result.success) {
        setImportedLeads(result.imported || []);
        setSkippedRecords(result.skipped || []);
        setStep(2);
      } else {
        throw new Error(result.message || 'Failed to map and import leads.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during lead import.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleReset = () => {
    setParsedData([]);
    setHeaders([]);
    setFileName('');
    setImportedLeads([]);
    setSkippedRecords([]);
    setStep(0);
    setError(null);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/30 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-100">
                LeadSync AI
              </h1>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                Smart CRM CSV Importer
              </p>
            </div>
          </div>

          {/* Step Indicator */}
          <div className="hidden sm:flex items-center space-x-2 text-xs font-semibold text-slate-400">
            <div className={`flex items-center space-x-1.5 ${step >= 0 ? 'text-indigo-400' : ''}`}>
              <Upload className="w-3.5 h-3.5" />
              <span>Upload</span>
            </div>
            <ArrowRight className="w-3 h-3 text-slate-600" />
            <div className={`flex items-center space-x-1.5 ${step >= 1 ? 'text-indigo-400' : ''}`}>
              <Database className="w-3.5 h-3.5" />
              <span>Preview & Map</span>
            </div>
            <ArrowRight className="w-3 h-3 text-slate-600" />
            <div className={`flex items-center space-x-1.5 ${step >= 2 ? 'text-indigo-400' : ''}`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Imported</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 flex flex-col justify-start">
        {step === 0 && (
          <div className="space-y-8 my-auto animate-in fade-in duration-200">
            <div className="text-center space-y-3 max-w-lg mx-auto">
              <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-slate-100 via-indigo-200 to-indigo-400 bg-clip-text text-transparent">
                Import Leads with AI Precision
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Upload any CSV layout. LeadSync AI will intelligently parse, sanitize, and map your spreadsheet data into your CRM lead fields.
              </p>
            </div>
            <CsvUpload onDataLoaded={handleDataLoaded} />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {error && (
              <div className="flex items-center space-x-3 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-sm">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p className="flex-1 font-medium">{error}</p>
              </div>
            )}
            <CsvPreviewTable
              data={parsedData}
              headers={headers}
              fileName={fileName}
              onConfirm={handleConfirmImport}
              onCancel={handleReset}
              isImporting={isImporting}
            />
          </div>
        )}

        {step === 2 && (
          <ImportResults imported={importedLeads} skipped={skippedRecords} onReset={handleReset} />
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-900/60 bg-slate-950/20 py-6 text-center text-xs text-slate-600 font-medium">
        <p>© 2026 LeadSync AI. All rights reserved.</p>
      </footer>
    </main>
  );
}
