import React, { useState } from 'react';
import { api } from '../../api/client';
import { CANONICAL_STUDENT_REGISTRY } from '../../utils/studentMapping';
import {
  Download,
  AlertCircle,
  CheckCircle,
  FileSpreadsheet,
  Users,
} from 'lucide-react';

export const ResearchExportReportPortal: React.FC = () => {
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedIteration, setSelectedIteration] = useState<'V1' | 'V2' | 'V3'>('V3');
  const [selectedStudentForPdf, setSelectedStudentForPdf] = useState<string>('ALL');
  const [isExportingStudentPdf, setIsExportingStudentPdf] = useState<boolean>(false);

  const handleDownloadClassRecordExcel = async () => {
    try {
      setError(null);
      setDownloadStatus(`Generating Class Record Excel export (Test 1 · Iteration ${selectedIteration})...`);
      const blob = await api.exports.getClassRecordExcel({ testSet: 'TEST_1', iteration: selectedIteration });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      link.download = `Lexify_CLASS_RECORD_TEST_1_${selectedIteration}_${dateStr}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      setDownloadStatus(`Class Record Excel (Test 1 · ${selectedIteration}) downloaded successfully.`);
      setTimeout(() => setDownloadStatus(null), 3500);
    } catch (err: any) {
      setError('Failed to download Class Record Excel: ' + (err.message || 'Unknown error'));
      setDownloadStatus(null);
    }
  };

  const handleDownloadClassRecordCSV = async () => {
    try {
      setError(null);
      setDownloadStatus(`Generating Class Record CSV export (Test 1 · Iteration ${selectedIteration})...`);
      const csvContent = await api.exports.getClassRecordCSV({ testSet: 'TEST_1', iteration: selectedIteration });
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      link.download = `Lexify_CLASS_RECORD_TEST_1_${selectedIteration}_${dateStr}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      setDownloadStatus(`Class Record CSV (Test 1 · ${selectedIteration}) downloaded successfully.`);
      setTimeout(() => setDownloadStatus(null), 3000);
    } catch (err: any) {
      setError('Failed to download Class Record CSV: ' + (err.message || 'Unknown error'));
      setDownloadStatus(null);
    }
  };

  const handleDownloadStudentAnswersPDF = async () => {
    try {
      setError(null);
      setIsExportingStudentPdf(true);
      const studentId = selectedStudentForPdf === 'ALL' ? undefined : selectedStudentForPdf;
      const studentObj = CANONICAL_STUDENT_REGISTRY.find((s) => s.studentId === studentId);
      const studentLabel = studentObj ? `${studentObj.code} (${studentObj.name})` : 'All 7 Students';
      setDownloadStatus(`Generating Student Written Answers PDF (${studentLabel})...`);

      const blob = await api.exports.getStudentAnswersPDF({
        testSet: 'TEST_1',
        studentId: studentId || undefined,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      const suffix = studentObj ? `_${studentObj.code}` : '_ALL_STUDENTS';
      link.download = `Lexify_STUDENT_ANSWERS_TEST_1${suffix}_${dateStr}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      setDownloadStatus(`Student Answers PDF downloaded successfully (${studentLabel}).`);
      setTimeout(() => setDownloadStatus(null), 3500);
    } catch (err: any) {
      setError('Failed to download Student Answers PDF: ' + (err.message || 'Unknown error'));
      setDownloadStatus(null);
    } finally {
      setIsExportingStudentPdf(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto py-2">
      {/* Top Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Research Exports Portal
          </h1>
        </div>
      </div>

      {downloadStatus && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-2 text-emerald-900 text-xs">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{downloadStatus}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-md flex items-center gap-2 text-rose-800 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Official Exports Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Class Record Export */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-6 shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                Excel (.xlsx) / CSV
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Multi-Model Class Records
              </h2>
            </div>

            {/* Research Iteration Selection */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 block">
                Select Research Iteration:
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
                {(['V1', 'V2', 'V3'] as const).map((it) => {
                  const isSelected = selectedIteration === it;
                  return (
                    <button
                      key={it}
                      type="button"
                      onClick={() => setSelectedIteration(it)}
                      className={`py-1.5 px-1 text-center rounded text-[11px] font-bold transition cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-transparent text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {it === 'V1' ? 'Iteration 1 (V1)' : it === 'V2' ? 'Iteration 2 (V2)' : 'Iteration 3 (V3)'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Locked Test Set Indicator */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 block">
                Research Dataset Scope:
              </label>
              <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 flex items-center justify-between">
                <span className="font-semibold">Official Test 1 (15 Questions · 105 Submissions)</span>
                <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                  75.00 MAX PTS
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <button
              onClick={handleDownloadClassRecordExcel}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export to Excel (.xlsx) — Test 1 ({selectedIteration})</span>
            </button>
            <button
              onClick={handleDownloadClassRecordCSV}
              className="w-full text-center text-[11px] text-slate-500 hover:text-slate-800 font-medium py-1 transition cursor-pointer"
            >
              Or export Test 1 dataset as CSV ({selectedIteration})
            </button>
          </div>
        </div>

        {/* 2. Original Student Answers PDF Export */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-6 shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                PDF Document (.pdf)
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Student Written Essay Answers
              </h2>
            </div>

            {/* Student Selection */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 block">
                Select Export Scope:
              </label>
              <select
                value={selectedStudentForPdf}
                onChange={(e) => setSelectedStudentForPdf(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="ALL">All 7 Students (105 Essay Submissions)</option>
                {CANONICAL_STUDENT_REGISTRY.map((st) => (
                  <option key={st.studentId} value={st.studentId}>
                    {st.code} — {st.name} ({st.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700">
              <span className="font-semibold block text-[11px] text-slate-900">Document Contents:</span>
              <span className="text-[11px] text-slate-500">Includes student details, problem scenarios, full essay text, word counts, and submission timestamps.</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <button
              onClick={handleDownloadStudentAnswersPDF}
              disabled={isExportingStudentPdf}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-md text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {isExportingStudentPdf ? 'Generating PDF...' : 'Export Student Answers to PDF'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
