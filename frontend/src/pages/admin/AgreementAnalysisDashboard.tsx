import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { Scale, BookOpen, Info } from 'lucide-react';

export const AgreementAnalysisDashboard: React.FC = () => {
  const [iteration, setIteration] = useState<'V1' | 'V2' | 'V3'>('V1');
  const [mode, setMode] = useState<'BASELINE' | 'MODEL_SPECIFIC'>('BASELINE');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.agreementAnalysis.get({ iteration, mode });
      if (res.success) {
        setData(res.data);
      } else {
        setError('Failed to load agreement analysis.');
      }
    } catch (err: any) {
      setError(err.message || 'Error fetching agreement analysis');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [iteration, mode]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" />
                Empirical Research Analytics
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                Preliminary System Testing
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-2">
              Expert vs. LLM Grading Agreement Analysis
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Evaluates agreement between attorney expert evaluations and AI-generated scores across the 3 local language models.
            </p>
          </div>

          {/* Mode & Iteration Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                onClick={() => setMode('BASELINE')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition ${
                  mode === 'BASELINE'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Common Baseline
              </button>
              <button
                onClick={() => setMode('MODEL_SPECIFIC')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition ${
                  mode === 'MODEL_SPECIFIC'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Model-Specific Refinement
              </button>
            </div>

            <select
              value={iteration}
              onChange={(e) => setIteration(e.target.value as any)}
              className="bg-white border border-slate-300 text-slate-800 text-xs font-bold rounded-lg px-3 py-2 shadow-2xs focus:ring-1 focus:ring-indigo-500"
            >
              <option value="V1">Iteration V1 (Baseline)</option>
              <option value="V2">Iteration V2 (1st Refinement)</option>
              <option value="V3">Iteration V3 (2nd Refinement)</option>
            </select>
          </div>
        </div>

        {/* Comparison Mode Description Banner */}
        <div className="mt-5 p-3 rounded-lg bg-indigo-50/60 border border-indigo-100 flex items-start gap-2.5 text-xs text-indigo-900">
          <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold">Active Comparison Standard: </span>
            {mode === 'BASELINE'
              ? 'Common Baseline Comparison: Controlled evaluation where all three models are evaluated under identical baseline rubric weights (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%).'
              : 'Model-Specific Refinement Comparison: Measures the combined grading efficacy of each model paired with its tailored rubric instructions and custom weights.'}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-xs text-rose-800 font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center text-xs text-slate-500 border border-slate-200">
          Loading agreement statistics and attorney calibration benchmarks...
        </div>
      ) : data?.models ? (
        <>
          {/* Summary Metric Cards (3 Models Side-by-Side) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.models.map((m: any) => (
              <div
                key={m.modelSlot}
                className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden flex flex-col"
              >
                <div className={`p-4 border-b ${
                  m.modelSlot === 'MODEL_A' ? 'bg-blue-50/70 border-blue-100' :
                  m.modelSlot === 'MODEL_B' ? 'bg-purple-50/70 border-purple-100' :
                  'bg-emerald-50/70 border-emerald-100'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider uppercase text-slate-500">
                      {m.modelSlot}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-white text-slate-700 border border-slate-200">
                      Rubric: {m.rubricVersion}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">{m.modelName}</h3>
                  <div className="text-[11px] text-slate-600 font-mono mt-0.5">
                    Weights: F:{m.rubricWeights?.form}% A:{m.rubricWeights?.answer}% R:{m.rubricWeights?.rule}% App:{m.rubricWeights?.application}% C:{m.rubricWeights?.conclusion}%
                  </div>
                </div>

                <div className="p-4 space-y-4 flex-1">
                  {/* Primary Score */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div>
                      <div className="text-[11px] font-bold text-slate-500 uppercase">Weighted Score</div>
                      <div className="text-lg font-extrabold text-slate-900">
                        {m.totalLlmWeightedScore} <span className="text-xs text-slate-500 font-normal">/ 75</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-bold text-slate-500 uppercase">Expert Benchmark</div>
                      <div className="text-lg font-extrabold text-indigo-700">
                        {m.totalExpertWeightedScore} <span className="text-xs text-slate-500 font-normal">/ 75</span>
                      </div>
                    </div>
                  </div>

                  {/* Core Agreement Metrics */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">MAE (0 - 5 Scale)</span>
                      <div className="text-base font-bold text-slate-800 mt-0.5">
                        {m.meanAbsoluteError.toFixed(3)} pts
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Mean Bias</span>
                      <div className={`text-base font-bold mt-0.5 ${
                        m.meanBias > 0 ? 'text-amber-600' : m.meanBias < 0 ? 'text-blue-600' : 'text-slate-800'
                      }`}>
                        {m.meanBias > 0 ? `+${m.meanBias.toFixed(3)}` : m.meanBias.toFixed(3)} pts
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Exact Agreement</span>
                      <div className="text-base font-bold text-slate-800 mt-0.5">
                        {m.exactAgreementRate}%
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Tol ≤ 0.50 pts</span>
                      <div className="text-base font-bold text-emerald-700 mt-0.5">
                        {m.toleranceHalfPointRate}%
                      </div>
                    </div>
                  </div>

                  {/* Criterion-Level MAE */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Criterion-Level MAE</div>
                    <div className="grid grid-cols-5 gap-1 text-[10px] font-mono text-center">
                      <div className="p-1 rounded bg-slate-100">
                        <div className="text-slate-500">Form</div>
                        <div className="font-bold text-slate-800">{m.criterionMAE?.form}</div>
                      </div>
                      <div className="p-1 rounded bg-slate-100">
                        <div className="text-slate-500">Ans</div>
                        <div className="font-bold text-slate-800">{m.criterionMAE?.answer}</div>
                      </div>
                      <div className="p-1 rounded bg-slate-100">
                        <div className="text-slate-500">Rule</div>
                        <div className="font-bold text-slate-800">{m.criterionMAE?.rule}</div>
                      </div>
                      <div className="p-1 rounded bg-slate-100">
                        <div className="text-slate-500">App</div>
                        <div className="font-bold text-slate-800">{m.criterionMAE?.application}</div>
                      </div>
                      <div className="p-1 rounded bg-slate-100">
                        <div className="text-slate-500">Concl</div>
                        <div className="font-bold text-slate-800">{m.criterionMAE?.conclusion}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Question-Level Comparison Matrix (Test 1) */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Test 1 Item-Level Agreement Matrix (15 Questions)</h3>
                <p className="text-[11px] text-slate-500">
                  Detailed comparison between reference attorney expert evaluations and AI model evaluations.
                </p>
              </div>
              <span className="text-xs bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded font-bold font-mono">
                15 / 15 Questions
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Question</th>
                    <th className="p-3">Expert Score (/5)</th>
                    <th className="p-3 bg-blue-50/50">Llama Score (/5)</th>
                    <th className="p-3 bg-blue-50/50">Llama Delta</th>
                    <th className="p-3 bg-purple-50/50">Phi Score (/5)</th>
                    <th className="p-3 bg-purple-50/50">Phi Delta</th>
                    <th className="p-3 bg-emerald-50/50">Gemma Score (/5)</th>
                    <th className="p-3 bg-emerald-50/50">Gemma Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Array.from({ length: 15 }).map((_, idx) => {
                    const qCode = `TEST1-Q${String(idx + 1).padStart(2, '0')}`;
                    const llamaItem = data.models.find((m: any) => m.modelSlot === 'MODEL_A')?.comparisonItems?.[idx];
                    const phiItem = data.models.find((m: any) => m.modelSlot === 'MODEL_B')?.comparisonItems?.[idx];
                    const gemmaItem = data.models.find((m: any) => m.modelSlot === 'MODEL_C')?.comparisonItems?.[idx];
                    const expertScore = llamaItem?.expertScore ?? phiItem?.expertScore ?? gemmaItem?.expertScore ?? 0;
                    const expertRounded = llamaItem?.expertRounded ?? phiItem?.expertRounded ?? gemmaItem?.expertRounded ?? 0;

                    const renderDelta = (item: any) => {
                      if (!item) return <span className="text-slate-400">-</span>;
                      const d = item.signedDelta;
                      return (
                        <span className={`font-mono font-bold ${
                          Math.abs(d) <= 0.50 ? 'text-emerald-700' : Math.abs(d) <= 1.00 ? 'text-amber-700' : 'text-rose-700'
                        }`}>
                          {d > 0 ? `+${d.toFixed(2)}` : d.toFixed(2)}
                        </span>
                      );
                    };

                    return (
                      <tr key={qCode} className="hover:bg-slate-50/80">
                        <td className="p-3 font-bold text-slate-900 font-mono">{qCode}</td>
                        <td className="p-3 font-mono font-bold text-indigo-900">
                          {expertScore.toFixed(2)} <span className="text-[10px] text-slate-500 font-normal">({expertRounded})</span>
                        </td>

                        {/* Llama */}
                        <td className="p-3 font-mono bg-blue-50/30">
                          {llamaItem?.llmScore?.toFixed(2)} <span className="text-[10px] text-slate-500 font-normal">({llamaItem?.llmRounded})</span>
                        </td>
                        <td className="p-3 bg-blue-50/30">{renderDelta(llamaItem)}</td>

                        {/* Phi */}
                        <td className="p-3 font-mono bg-purple-50/30">
                          {phiItem?.llmScore?.toFixed(2)} <span className="text-[10px] text-slate-500 font-normal">({phiItem?.llmRounded})</span>
                        </td>
                        <td className="p-3 bg-purple-50/30">{renderDelta(phiItem)}</td>

                        {/* Gemma */}
                        <td className="p-3 font-mono bg-emerald-50/30">
                          {gemmaItem?.llmScore?.toFixed(2)} <span className="text-[10px] text-slate-500 font-normal">({gemmaItem?.llmRounded})</span>
                        </td>
                        <td className="p-3 bg-emerald-50/30">{renderDelta(gemmaItem)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Research Rigor & Methodology Notice */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <BookOpen className="w-4 h-4 text-indigo-600" />
              <span>Research Rigor & Evaluation Integrity Guidelines (Tasks 7 & 8)</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-[11px] leading-relaxed text-slate-600">
              <li>
                <span className="font-semibold text-slate-800">Reference Ground Truth:</span> Independently assigned attorney grades serve as the objective reference standard. Perfect-score model answers are never assumed to indicate accurate partial-credit grading.
              </li>
              <li>
                <span className="font-semibold text-slate-800">45-Sample Attorney Benchmark Dataset:</span> Analysis utilizes 45 attorney-graded reference archetypes representing Excellent (Correct), Partial, and Incorrect answers across all 15 questions.
              </li>
              <li>
                <span className="font-semibold text-slate-800">Dual Comparison Modes:</span> Common Baseline Comparison keeps rubric weights identical to fairly compare model architectures. Model-Specific Refinement Comparison evaluates iterative rubric tuning without confounding the two modes.
              </li>
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
};
