'use client';

import React, { useState } from 'react';
import { CheckCircle2, User, Mail, Phone, MapPin, Tag, Database, ClipboardList, Code, AlertTriangle, AlertCircle } from 'lucide-react';
import { CRMLead, CRMStatus, SkippedRecord } from '@/types/crm';

interface ImportResultsProps {
  imported: CRMLead[];
  skipped: SkippedRecord[];
  onReset: () => void;
}

const statusBadges: Record<CRMStatus, { text: string; bg: string; textCol: string }> = {
  GOOD_LEAD_FOLLOW_UP: { text: 'Good Lead', bg: 'bg-emerald-500/10 border-emerald-500/20', textCol: 'text-emerald-400' },
  DID_NOT_CONNECT: { text: 'Did Not Connect', bg: 'bg-amber-500/10 border-amber-500/20', textCol: 'text-amber-400' },
  BAD_LEAD: { text: 'Bad Lead', bg: 'bg-rose-500/10 border-rose-500/20', textCol: 'text-rose-400' },
  SALE_DONE: { text: 'Sale Done', bg: 'bg-indigo-500/10 border-indigo-500/20', textCol: 'text-indigo-400' },
};

export default function ImportResults({ imported, skipped, onReset }: ImportResultsProps) {
  const [activeTab, setActiveTab] = useState<'imported' | 'skipped' | 'json'>('imported');

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-200">
      {/* Summary Banner */}
      <div className="flex flex-col md:flex-row items-center justify-between p-6 bg-slate-900/60 border border-slate-800 rounded-2xl gap-4">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-400">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Process Completed</h2>
            <p className="text-slate-400 text-sm">
              Successfully mapped <span className="text-emerald-400 font-bold">{imported.length}</span> leads. 
              Skipped <span className="text-rose-400 font-bold">{skipped.length}</span> records.
            </p>
          </div>
        </div>
        <button
          onClick={onReset}
          className="w-full md:w-auto px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-indigo-500/25"
        >
          Import Another File
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 p-1 bg-slate-900/60 border border-slate-800 rounded-xl max-w-sm">
        <button
          onClick={() => setActiveTab('imported')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center space-x-2 ${
            activeTab === 'imported'
              ? 'bg-indigo-500 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Mapped ({imported.length})</span>
        </button>
        {skipped.length > 0 && (
          <button
            onClick={() => setActiveTab('skipped')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center space-x-2 ${
              activeTab === 'skipped'
                ? 'bg-rose-500 text-white shadow'
                : 'text-slate-400 hover:text-rose-400'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Skipped ({skipped.length})</span>
          </button>
        )}
        <button
          onClick={() => setActiveTab('json')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center space-x-2 ${
            activeTab === 'json'
              ? 'bg-indigo-500 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Code className="w-3.5 h-3.5" />
          <span>Raw JSON</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'imported' && (
        imported.length === 0 ? (
          <div className="p-8 text-center bg-slate-950 border border-slate-900 rounded-2xl text-slate-500">
            No leads were successfully imported.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {imported.map((lead, idx) => {
              const badge = statusBadges[lead.crm_status as CRMStatus] || {
                text: lead.crm_status || 'Open',
                bg: 'bg-slate-500/10 border-slate-500/20',
                textCol: 'text-slate-400',
              };

              return (
                <div
                  key={idx}
                  className="bg-slate-950 border border-slate-850 hover:border-slate-800 p-5 rounded-2xl shadow-xl flex flex-col justify-between space-y-4 hover:shadow-2xl transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
                          <User className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-slate-200 font-bold">{lead.name || 'N/A'}</h3>
                          {lead.company && (
                            <p className="text-slate-500 text-xs">{lead.company}</p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 border text-[10px] font-bold rounded-full ${badge.bg} ${badge.textCol}`}
                      >
                        {badge.text}
                      </span>
                    </div>

                    <hr className="border-slate-900" />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-400">
                      <div className="flex items-center space-x-2">
                        <Mail className="w-3.5 h-3.5 text-slate-500" />
                        <span className="truncate">{lead.email || 'N/A'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Phone className="w-3.5 h-3.5 text-slate-550" />
                        <span>
                          {lead.country_code} {lead.mobile_without_country_code || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 col-span-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-550" />
                        <span className="truncate">
                          {[lead.city, lead.state, lead.country].filter(Boolean).join(', ') || 'Location N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-900/60 flex items-center justify-between text-[10px] text-slate-500">
                    <div className="flex items-center space-x-1">
                      <Database className="w-3 h-3 text-slate-650" />
                      <span>Source: {lead.data_source || 'Unknown'}</span>
                    </div>
                    {lead.crm_note && (
                      <div className="flex items-center space-x-1 max-w-[180px] truncate">
                        <Tag className="w-3 h-3 text-slate-650" />
                        <span className="truncate" title={lead.crm_note}>{lead.crm_note}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {activeTab === 'skipped' && (
        <div className="space-y-3">
          {skipped.map((item, idx) => (
            <div
              key={idx}
              className="bg-slate-950 border border-slate-850 p-4 rounded-xl flex items-start space-x-3 shadow-md"
            >
              <div className="p-2 bg-rose-500/10 rounded-lg text-rose-400 mt-0.5">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between">
                  <h4 className="text-slate-300 font-semibold text-xs">
                    Row Data: {JSON.stringify(item.record).substring(0, 100)}...
                  </h4>
                  <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20 mt-1 sm:mt-0">
                    {item.reason}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'json' && (
        <div className="bg-slate-950 border border-slate-850 p-6 rounded-2xl shadow-xl overflow-x-auto max-h-[500px]">
          <pre className="text-xs text-slate-300 font-mono leading-relaxed">
            {JSON.stringify({ imported, skipped }, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
