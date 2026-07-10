'use client';

import React, { useState, useCallback, useRef } from 'react';
import Papa from 'papaparse';
import { Upload, FileSpreadsheet, AlertCircle, X } from 'lucide-react';

interface CsvUploadProps {
  onDataLoaded: (data: any[], headers: string[], fileName: string) => void;
}

export default function CsvUpload({ onDataLoaded }: CsvUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (!file) return;

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      setError('Please upload a valid CSV file.');
      return;
    }

    setError(null);
    setLoading(true);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        setLoading(false);
        if (results.errors.length > 0 && results.data.length === 0) {
          setError('Failed to parse CSV. Please check the file format.');
          return;
        }

        const headers = results.meta.fields || [];
        if (headers.length === 0) {
          setError('The CSV file does not contain any headers.');
          return;
        }

        onDataLoaded(results.data, headers, file.name);
      },
      error: (err) => {
        setLoading(false);
        setError(`Error parsing CSV: ${err.message}`);
      },
    });
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={triggerFileSelect}
        className={`relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300 ${
          isDragActive
            ? 'border-indigo-500 bg-indigo-500/5 shadow-lg shadow-indigo-500/5 scale-[1.01]'
            : 'border-slate-700 bg-slate-900/50 hover:border-slate-600 hover:bg-slate-900/70'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileInput}
          className="hidden"
        />

        {loading ? (
          <div className="flex flex-col items-center space-y-4">
            <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
            <p className="text-slate-400 text-sm font-medium">Parsing CSV file...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center p-6 space-y-4">
            <div className="p-4 bg-indigo-500/10 rounded-2xl text-indigo-400">
              <Upload className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-slate-200 font-semibold text-lg">
                Drag and drop your CSV file here
              </p>
              <p className="text-slate-400 text-sm">
                or <span className="text-indigo-400 font-medium hover:underline">browse your computer</span>
              </p>
            </div>
            <p className="text-xs text-slate-500">Supports .csv files up to 10MB</p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center space-x-3 p-4 mt-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-sm animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="flex-1 font-medium">{error}</p>
          <button onClick={() => setError(null)} className="p-1 hover:bg-rose-500/10 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
