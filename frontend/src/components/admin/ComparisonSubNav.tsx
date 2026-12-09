import React from 'react';
import { BarChart3 } from 'lucide-react';

interface ComparisonSubNavProps {
  currentTestSet?: string;
}

export const ComparisonSubNav: React.FC<ComparisonSubNavProps> = () => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs mb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
              <BarChart3 className="w-5 h-5" />
            </span>
            Three-Model Legal Assessment Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Empirical multi-level comparison across Meta Llama 3.2 3B, Microsoft Phi-4-mini 3.8B, and Google Gemma 2 2B
          </p>
        </div>
      </div>
    </div>
  );
};
