import React, { useState, useEffect } from 'react';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import { api } from '../../api/client';
import { AdminEvaluation, Question } from '../../types';
import { percentageToCustomFivePoint, isDecimalScoringRubric, getCriterionFeedbackMeta } from '../../utils/scoring';
import { getCanonicalStudentOrder, naturalQuestionSort } from '../../utils/studentMapping';
import {
  FileText,
  Cpu,
  ChevronDown,
  ChevronUp,
  Sliders,
  X,
  Clock,
  Sparkles,
  CheckCircle2,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Flag,
  Award,
  ShieldCheck,
  Quote,
} from 'lucide-react';

interface GroupedSubmission {
  sessionId: string;
  studentName: string;
  studentEmail: string;
  questionId: string;
  questionCode: string;
  questionTitle?: string;
  studentAnswer: string;
  createdAt: string;
  modelA?: AdminEvaluation;
  modelB?: AdminEvaluation;
  modelC?: AdminEvaluation;
}

export const MultiModelSubmissionsExplorer: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { evaluationId: routeEvalId } = useParams<{ evaluationId?: string }>();
  const targetEvalId = searchParams.get('evalId') || routeEvalId;
  const targetSessionId = searchParams.get('sessionId');
  const targetQuestionId = searchParams.get('questionId');
  const targetSlot = searchParams.get('slot') as 'MODEL_A' | 'MODEL_B' | 'MODEL_C' | null;

  const [evaluations, setEvaluations] = useState<AdminEvaluation[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuestionCode, setSelectedQuestionCode] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  // Detail Modal State
  const [inspectItem, setInspectItem] = useState<{
    submission: GroupedSubmission;
    initialModelSlot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C';
    selectedEvalId?: string;
  } | null>(null);
  const [selectedModalSlot, setSelectedModalSlot] = useState<'MODEL_A' | 'MODEL_B' | 'MODEL_C'>('MODEL_A');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [evalRes, qRes] = await Promise.all([
        api.evaluations.getAdminList({ dataset: 'RESEARCH', limit: 2000 }),
        api.questions.list(true),
      ]);
      setEvaluations(evalRes.data?.evaluations || []);
      setQuestions(qRes.data || []);
    } catch (err) {
      console.error('Failed to load evaluations:', err);
    } finally {
      setLoading(false);
    }
  }

  // Group evaluations by session & question
  const groupedSubmissions: GroupedSubmission[] = React.useMemo(() => {
    const map = new Map<string, GroupedSubmission>();

    evaluations.forEach((e) => {
      // Exclude calibration or demo records
      if (e.isDemo) return;
      const dt = (e.datasetType || '').toUpperCase();
      if (dt.includes('CALIBRATION') || dt.includes('DEMO') || dt.includes('PRELIMINARY')) return;
      if (e.testSet === 'TEST_0' || e.testNumber === 0 || e.researchVersion === 'V0') return;

      const q = questions.find((item) => item.id === e.questionId);
      const qCode = q?.code || e.questionSnapshot?.code || 'COMM-Q01';
      const qTitle = q?.title || e.questionSnapshot?.title || '';
      const key = `${e.sessionId}_${e.questionId}`;

      if (!map.has(key)) {
        map.set(key, {
          sessionId: e.sessionId,
          studentName: e.studentName || 'Student',
          studentEmail: e.studentEmail || 'student@example.com',
          questionId: e.questionId,
          questionCode: qCode,
          questionTitle: qTitle,
          studentAnswer: e.studentAnswer,
          createdAt: String(e.createdAt),
        });
      }

      const entry = map.get(key)!;
      const shouldAssign = (current: any, candidate: any) => {
        if (!current) return true;
        const candidateIsRetest = (candidate.datasetType || '').toUpperCase() === 'OFFICIAL_STUDENT_RETEST';
        const currentIsRetest = (current.datasetType || '').toUpperCase() === 'OFFICIAL_STUDENT_RETEST';
        if (candidateIsRetest && !currentIsRetest) return true;
        if (candidateIsRetest && currentIsRetest) {
          return new Date(candidate.createdAt).getTime() > new Date(current.createdAt).getTime();
        }
        return false;
      };

      if (e.modelSlot === 'MODEL_A' || (!e.modelSlot && !entry.modelA)) {
        if (shouldAssign(entry.modelA, e)) {
          entry.modelA = e;
        }
      } else if (e.modelSlot === 'MODEL_B') {
        if (shouldAssign(entry.modelB, e)) {
          entry.modelB = e;
        }
      } else if (e.modelSlot === 'MODEL_C') {
        if (shouldAssign(entry.modelC, e)) {
          entry.modelC = e;
        }
      }
    });

    return Array.from(map.values())
      .filter((item) => {
        if (selectedQuestionCode !== 'ALL' && item.questionCode !== selectedQuestionCode) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = item.studentName.toLowerCase().includes(q);
          const matchEmail = item.studentEmail.toLowerCase().includes(q);
          const matchAnswer = item.studentAnswer.toLowerCase().includes(q);
          if (!matchName && !matchEmail && !matchAnswer) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const orderA = getCanonicalStudentOrder(undefined, a.sessionId, a.studentName);
        const orderB = getCanonicalStudentOrder(undefined, b.sessionId, b.studentName);
        if (orderA !== orderB) return orderA - orderB;
        return naturalQuestionSort(a.questionCode, b.questionCode);
      });
  }, [evaluations, questions, selectedQuestionCode, searchQuery]);

  // Deep-link auto-open when evalId, sessionId, or questionId is passed
  useEffect(() => {
    if (!loading && groupedSubmissions.length > 0) {
      if (targetEvalId) {
        const found = groupedSubmissions.find(
          (sub) =>
            sub.modelA?.id === targetEvalId ||
            sub.modelB?.id === targetEvalId ||
            sub.modelC?.id === targetEvalId
        );
        if (found) {
          const slot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C' =
            found.modelA?.id === targetEvalId
              ? 'MODEL_A'
              : found.modelB?.id === targetEvalId
              ? 'MODEL_B'
              : found.modelC?.id === targetEvalId
              ? 'MODEL_C'
              : targetSlot || 'MODEL_A';

          setInspectItem({ submission: found, initialModelSlot: slot, selectedEvalId: targetEvalId });
          setSelectedModalSlot(slot);
          setExpandedRow(`${found.sessionId}_${found.questionId}`);
        }
      } else if (targetSessionId && targetQuestionId) {
        const found = groupedSubmissions.find(
          (sub) => sub.sessionId === targetSessionId && sub.questionId === targetQuestionId
        );
        if (found) {
          const slot = targetSlot || 'MODEL_A';
          setInspectItem({ submission: found, initialModelSlot: slot });
          setSelectedModalSlot(slot);
          setExpandedRow(`${found.sessionId}_${found.questionId}`);
        }
      }
    }
  }, [loading, groupedSubmissions, targetEvalId, targetSessionId, targetQuestionId, targetSlot]);

  const openInspector = (sub: GroupedSubmission, slot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C') => {
    const selectedEval = slot === 'MODEL_A' ? sub.modelA : slot === 'MODEL_B' ? sub.modelB : sub.modelC;
    setInspectItem({ submission: sub, initialModelSlot: slot, selectedEvalId: selectedEval?.id });
    setSelectedModalSlot(slot);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto py-2">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 font-medium mb-1">
            Commercial Law Research Evaluation
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Three-Model Submissions & Comparison Explorer
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Side-by-side independent evaluations across Meta Llama 3.2 3B, Microsoft Phi-4-mini, and Google Gemma 2 2B.
          </p>
        </div>

        {/* Filter Controls & Navigation */}
        <div className="flex items-center gap-2 self-start md:self-auto text-xs">
          <Link
            to="/admin/submissions"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-medium transition"
          >
            <span>Standard View</span>
          </Link>

          <input
            type="text"
            placeholder="Search student or text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 font-medium placeholder:text-slate-400"
          />

          <select
            value={selectedQuestionCode}
            onChange={(e) => setSelectedQuestionCode(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 font-medium"
          >
            <option value="ALL">All questions</option>
            {questions.map((q) => (
              <option key={q.id} value={q.code}>
                {q.code}: {q.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Submissions Comparative Table */}
      {loading ? (
        <div className="bg-white rounded-lg p-12 text-center border border-slate-200 text-slate-500 text-xs">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-slate-900 mx-auto mb-2"></div>
          Loading submissions and model evaluations...
        </div>
      ) : groupedSubmissions.length === 0 ? (
        <div className="bg-white rounded-lg p-12 text-center border border-slate-200 text-slate-500 text-xs">
          <p className="font-medium text-slate-700">No submissions found matching filter.</p>
          <p className="text-slate-400 mt-1">Submitted student assessments will appear here for review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSubmissions.map((sub) => {
            const key = `${sub.sessionId}_${sub.questionId}`;
            const isExpanded = expandedRow === key;

            const getModelScore = (e?: AdminEvaluation) => {
              if (!e) return null;
              if (isDecimalScoringRubric(e)) {
                return Number(e.finalScore ?? (e.numericalScore !== undefined && e.numericalScore <= 5 ? e.numericalScore : 0));
              }
              return e.roundedScore !== undefined ? e.roundedScore : percentageToCustomFivePoint(e.numericalScore ?? 0);
            };

            const modelScores = [
              getModelScore(sub.modelA),
              getModelScore(sub.modelB),
              getModelScore(sub.modelC),
            ].filter((g) => g !== null) as number[];

            const maxDelta =
              modelScores.length >= 2
                ? Math.round((Math.max(...modelScores) - Math.min(...modelScores)) * 100) / 100
                : 0;

            return (
              <div
                key={key}
                className="bg-white rounded-lg border border-slate-200 overflow-hidden"
              >
                {/* Row Header */}
                <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-medium bg-slate-200 text-slate-800">
                        {sub.questionCode}
                      </span>
                      <span className="font-semibold text-slate-900">{sub.studentName}</span>
                      <span className="text-slate-400 font-mono">{sub.studentEmail}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Session: <span className="font-mono">{sub.sessionId.slice(0, 8)}...</span> · Submitted: {new Date(sub.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">Model delta</span>
                      <span className={`font-mono font-semibold ${maxDelta > 0.75 ? 'text-amber-700' : 'text-slate-700'}`}>
                        {maxDelta.toFixed(2)} pts
                      </span>
                    </div>

                    <button
                      onClick={() => setExpandedRow(isExpanded ? null : key)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-medium"
                    >
                      <span>{isExpanded ? 'Hide response' : 'View response'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expandable Student Answer */}
                {isExpanded && (
                  <div className="p-4 bg-white border-b border-slate-200 text-xs">
                    <div className="text-[11px] font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span>Student submitted response</span>
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-md font-serif text-slate-800 leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                      {sub.studentAnswer}
                    </div>
                  </div>
                )}

                {/* Triple-Model Comparison Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-white">
                  <ModelColumn
                    researchName="Llama 3.2 3B"
                    exactModel="llama3.2:3b"
                    evalRecord={sub.modelA}
                    onInspect={() => openInspector(sub, 'MODEL_A')}
                  />
                  <ModelColumn
                    researchName="Phi-4-mini 3.8B"
                    exactModel="phi4-mini:3.8b"
                    evalRecord={sub.modelB}
                    onInspect={() => openInspector(sub, 'MODEL_B')}
                  />
                  <ModelColumn
                    researchName="Gemma 2 2B"
                    exactModel="gemma2:2b"
                    evalRecord={sub.modelC}
                    onInspect={() => openInspector(sub, 'MODEL_C')}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Evaluation Inspection Modal */}
      {inspectItem && (
        <DetailedEvaluationModal
          inspectItem={inspectItem}
          selectedSlot={selectedModalSlot}
          onSelectSlot={setSelectedModalSlot}
          onClose={() => setInspectItem(null)}
        />
      )}
    </div>
  );
};

interface ModelColumnProps {
  researchName: string;
  exactModel: string;
  evalRecord?: AdminEvaluation;
  onInspect: () => void;
}

const ModelColumn: React.FC<ModelColumnProps> = ({
  researchName,
  exactModel,
  evalRecord,
  onInspect,
}) => {
  if (!evalRecord) {
    return (
      <div className="p-4 text-center text-slate-400 text-xs space-y-1">
        <Cpu className="w-5 h-5 mx-auto text-slate-300" />
        <div className="font-medium text-slate-600">{researchName}</div>
        <p className="text-[11px]">Evaluation pending</p>
      </div>
    );
  }

  const criteria = evalRecord.criterionScores || [];
  const formScore = evalRecord.formScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'form')?.score ?? 0;
  const answerScore = evalRecord.answerScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'answer')?.score ?? 0;
  const ruleScore = evalRecord.ruleScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'rule')?.score ?? 0;
  const applicationScore = evalRecord.applicationScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'application')?.score ?? 0;
  const conclusionScore = evalRecord.conclusionScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'conclusion')?.score ?? 0;

  const isDecimal = isDecimalScoringRubric(evalRecord);
  const formMax = isDecimal ? '0.75' : '15';
  const answerMax = isDecimal ? '0.75' : '15';
  const ruleMax = isDecimal ? '1.50' : '30';
  const applicationMax = isDecimal ? '1.50' : '30';
  const conclusionMax = isDecimal ? '0.50' : '10';

  const rawScore = evalRecord.numericalScore;
  const finalScore = isDecimal
    ? (evalRecord.finalScore !== undefined ? evalRecord.finalScore : evalRecord.roundedScore)
    : (evalRecord.roundedScore !== undefined
        ? evalRecord.roundedScore
        : percentageToCustomFivePoint(rawScore));
  const finalScoreDisplay = isDecimal ? Number(finalScore).toFixed(2) : String(finalScore);
  const scoreOutOfFiveDisplay = isDecimal ? '/ 5.00' : '/ 5';
  const pctDisplay = isDecimal
    ? `${Number(evalRecord.weightedPercentage ?? evalRecord.rawPercentage ?? ((Number(finalScore) / 5) * 100)).toFixed(2)}%`
    : `${rawScore}%`;

  return (
    <div className="p-4 space-y-3 text-xs flex flex-col justify-between">
      <div className="space-y-3">
        {/* Model Header */}
        <div className="flex items-center justify-between">
          <div>
            <span className="font-semibold text-slate-900">{researchName}</span>
            <span className="text-[10px] text-slate-400 font-mono block">{exactModel}</span>
          </div>
          <div className="text-right">
            <span className="text-sm font-bold text-slate-900">{finalScoreDisplay}</span>
            <span className="text-[10px] text-slate-400 block">{scoreOutOfFiveDisplay} ({pctDisplay})</span>
          </div>
        </div>

        {/* Criteria Breakdown Table */}
        <div className="border border-slate-200 rounded-md overflow-hidden text-[11px]">
          <div className="grid grid-cols-5 bg-slate-50 border-b border-slate-200 p-1.5 text-center text-slate-500 font-medium">
            <span>Form</span>
            <span>Ans</span>
            <span>Rule</span>
            <span>App</span>
            <span>Conc</span>
          </div>
          <div className="grid grid-cols-5 p-1.5 text-center font-medium text-slate-800">
            <span>{isDecimal ? Number(formScore).toFixed(2) : formScore}<span className="text-slate-400 text-[10px]">/{formMax}</span></span>
            <span>{isDecimal ? Number(answerScore).toFixed(2) : answerScore}<span className="text-slate-400 text-[10px]">/{answerMax}</span></span>
            <span>{isDecimal ? Number(ruleScore).toFixed(2) : ruleScore}<span className="text-slate-400 text-[10px]">/{ruleMax}</span></span>
            <span>{isDecimal ? Number(applicationScore).toFixed(2) : applicationScore}<span className="text-slate-400 text-[10px]">/{applicationMax}</span></span>
            <span>{isDecimal ? Number(conclusionScore).toFixed(2) : conclusionScore}<span className="text-slate-400 text-[10px]">/{conclusionMax}</span></span>
          </div>
        </div>

        {/* Qualitative Basis Snippet */}
        <div className="pt-2 border-t border-slate-100">
          <span className="text-[10px] text-slate-400 font-medium block mb-1">Evaluation basis:</span>
          <p className="text-[11px] text-slate-600 font-serif leading-relaxed line-clamp-3">
            "{evalRecord.scoringBasis}"
          </p>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 flex justify-end">
        <button
          onClick={onInspect}
          className="text-[11px] font-medium text-slate-700 hover:text-slate-900 underline"
        >
          Inspect full analysis →
        </button>
      </div>
    </div>
  );
};

interface DetailedModalProps {
  inspectItem: {
    submission: GroupedSubmission;
    initialModelSlot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C';
    selectedEvalId?: string;
  };
  selectedSlot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C';
  onSelectSlot: (slot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C') => void;
  onClose: () => void;
}

const DetailedEvaluationModal: React.FC<DetailedModalProps> = ({
  inspectItem,
  selectedSlot,
  onSelectSlot,
  onClose,
}) => {
  const { submission, initialModelSlot, selectedEvalId } = inspectItem;
  const currentEval =
    selectedSlot === 'MODEL_A'
      ? submission.modelA
      : selectedSlot === 'MODEL_B'
      ? submission.modelB
      : submission.modelC;

  const isInitiallySelected = selectedSlot === initialModelSlot || (selectedEvalId && currentEval?.id === selectedEvalId);

  const modelMeta = {
    MODEL_A: { name: 'Meta Llama 3.2 3B', tag: 'llama3.2:3b' },
    MODEL_B: { name: 'Microsoft Phi-4-mini', tag: 'phi4-mini:3.8b' },
    MODEL_C: { name: 'Google Gemma 2 2B', tag: 'gemma2:2b' },
  }[selectedSlot];

  const criteria = currentEval?.criterionScores || [];
  const formScore = currentEval?.formScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'form')?.score ?? 0;
  const answerScore = currentEval?.answerScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'answer')?.score ?? 0;
  const ruleScore = currentEval?.ruleScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'rule')?.score ?? 0;
  const applicationScore = currentEval?.applicationScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'application')?.score ?? 0;
  const conclusionScore = currentEval?.conclusionScore ?? criteria.find((c) => c.criterionName?.toLowerCase() === 'conclusion')?.score ?? 0;

  const isCurrentDecimal = currentEval ? isDecimalScoringRubric(currentEval) : false;
  const formMax = isCurrentDecimal ? '0.75' : '15';
  const answerMax = isCurrentDecimal ? '0.75' : '15';
  const ruleMax = isCurrentDecimal ? '1.50' : '30';
  const applicationMax = isCurrentDecimal ? '1.50' : '30';
  const conclusionMax = isCurrentDecimal ? '0.50' : '10';

  const rawWeightedPct = currentEval
    ? isCurrentDecimal
      ? currentEval.weightedPercentage ?? currentEval.rawPercentage ?? Number(((Number(currentEval.finalScore ?? currentEval.numericalScore) / 5) * 100).toFixed(2))
      : currentEval.numericalScore
    : 0;
  const calculatedFinal = currentEval
    ? isCurrentDecimal
      ? currentEval.finalScore ?? currentEval.roundedScore ?? currentEval.numericalScore
      : currentEval.roundedScore ?? percentageToCustomFivePoint(rawWeightedPct)
    : 0;

  const lexical = currentEval?.lexicalAnalysis || {};
  const semantic = currentEval?.semanticAnalysis || {};

  // Criterion expansion state (defaults to all expanded for full research visibility)
  const [expandedCriteria, setExpandedCriteria] = useState<Record<string, boolean>>({
    form: true,
    answer: true,
    rule: true,
    application: true,
    conclusion: true,
  });

  const toggleCriterion = (key: string) => {
    setExpandedCriteria((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllCriteria = (expand: boolean) => {
    setExpandedCriteria({
      form: expand,
      answer: expand,
      rule: expand,
      application: expand,
      conclusion: expand,
    });
  };

  const getCriterionData = (name: string) => {
    return criteria.find((c) => c.criterionName?.toLowerCase() === name.toLowerCase());
  };

  const formCrit = getCriterionData('form');
  const answerCrit = getCriterionData('answer');
  const ruleCrit = getCriterionData('rule');
  const applicationCrit = getCriterionData('application');
  const conclusionCrit = getCriterionData('conclusion');

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-4xl w-full my-8 border border-slate-200 shadow-xl overflow-hidden text-xs">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-semibold bg-slate-200 px-2 py-0.5 rounded text-slate-800">
                {submission.questionCode}
              </span>
              <span className="font-bold text-slate-900 text-sm">{submission.studentName}</span>
              <span className="text-slate-400 font-mono text-[11px]">({submission.studentEmail})</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Session: <span className="font-mono">{submission.sessionId}</span> · Submitted: {new Date(submission.createdAt).toLocaleString()}
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Evaluation Identification Box */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/50 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="bg-slate-900 text-white font-mono text-[11px] font-bold px-2.5 py-1 rounded uppercase tracking-wider">
                MODEL EVALUATION
              </span>
              {isInitiallySelected && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded uppercase tracking-wider">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  SELECTED EVALUATION
                </span>
              )}
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 mr-2">Stored Score:</span>
              <span className="font-mono font-bold text-base text-slate-900">
                {isCurrentDecimal ? Number(calculatedFinal).toFixed(2) : calculatedFinal} / {isCurrentDecimal ? '5.00' : '5'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Student</span>
              <span className="font-semibold text-slate-900 block">{submission.studentName}</span>
              <span className="text-[10px] font-mono text-slate-400 truncate block">{submission.studentEmail}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Question</span>
              <span className="font-mono font-semibold text-slate-900 block">{submission.questionCode}</span>
              <span className="text-[10px] text-slate-500 block truncate">{submission.questionTitle || 'Partnership Scenario'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Model</span>
              <span className="font-semibold text-slate-900 block">{modelMeta.name}</span>
              <span className="text-[10px] font-mono text-slate-400 block">{modelMeta.tag}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">Evaluation ID</span>
              <span className="font-mono text-[10px] text-slate-700 block truncate" title={currentEval?.id || 'N/A'}>
                {currentEval?.id ? `${currentEval.id.slice(0, 14)}...` : 'Pending'}
              </span>
              <span className="text-[10px] text-slate-500 block">
                Slot: <span className="font-mono font-semibold">{selectedSlot}</span>
              </span>
            </div>
          </div>

          {/* Review Flags Badge Container */}
          <div className="flex items-center flex-wrap gap-2 pt-1">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Flag className="w-3 h-3 text-slate-400" />
              Review Flags:
            </span>
            {currentEval?.reviewFlags && currentEval.reviewFlags.length > 0 ? (
              currentEval.reviewFlags.map((flag, idx) => (
                <span
                  key={idx}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase tracking-wider inline-flex items-center gap-1 ${
                    flag === 'LIVE_LOCAL_MODEL'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : flag.includes('CONCORDANCE') || flag.includes('AUDIT')
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-purple-50 text-purple-700 border border-purple-200'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  {flag}
                </span>
              ))
            ) : (
              <span className="text-[10px] text-slate-400 italic">No active flags recorded</span>
            )}
          </div>

          {/* Quick-Glance Criterion Summary Bar */}
          <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
            <div className="px-3.5 py-1.5 bg-slate-100/70 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-700">
              <span>Authoritative 5-Criterion Score Summary</span>
              <span className="text-[10px] font-mono text-slate-600 font-normal">
                Weighted: <strong className="text-slate-900">{Number(rawWeightedPct).toFixed(2)}%</strong> · Total: <strong className="text-slate-900">{isCurrentDecimal ? Number(calculatedFinal).toFixed(2) : calculatedFinal} / {isCurrentDecimal ? '5.00' : '5'}</strong>
              </span>
            </div>
            <div className="grid grid-cols-5 divide-x divide-slate-200 text-center text-xs">
              <div className="p-2">
                <span className="text-[10px] text-slate-400 block mb-0.5">Form</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{isCurrentDecimal ? Number(formScore).toFixed(2) : formScore}</span>
                <span className="text-[10px] text-slate-400">/{formMax}</span>
              </div>
              <div className="p-2">
                <span className="text-[10px] text-slate-400 block mb-0.5">Answer</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{isCurrentDecimal ? Number(answerScore).toFixed(2) : answerScore}</span>
                <span className="text-[10px] text-slate-400">/{answerMax}</span>
              </div>
              <div className="p-2">
                <span className="text-[10px] text-slate-400 block mb-0.5">Rule</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{isCurrentDecimal ? Number(ruleScore).toFixed(2) : ruleScore}</span>
                <span className="text-[10px] text-slate-400">/{ruleMax}</span>
              </div>
              <div className="p-2">
                <span className="text-[10px] text-slate-400 block mb-0.5">Application</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{isCurrentDecimal ? Number(applicationScore).toFixed(2) : applicationScore}</span>
                <span className="text-[10px] text-slate-400">/{applicationMax}</span>
              </div>
              <div className="p-2">
                <span className="text-[10px] text-slate-400 block mb-0.5">Conclusion</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{isCurrentDecimal ? Number(conclusionScore).toFixed(2) : conclusionScore}</span>
                <span className="text-[10px] text-slate-400">/{conclusionMax}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Model Comparison Selector Tabs */}
        <div className="px-5 pt-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-2">Compare all models:</span>
            {(['MODEL_A', 'MODEL_B', 'MODEL_C'] as const).map((slot) => {
              const isSelected = selectedSlot === slot;
              const evalForSlot =
                slot === 'MODEL_A' ? submission.modelA : slot === 'MODEL_B' ? submission.modelB : submission.modelC;
              const slotName = slot === 'MODEL_A' ? 'Llama 3.2 3B' : slot === 'MODEL_B' ? 'Phi-4-mini 3.8B' : 'Gemma 2 2B';
              const isOrig = slot === initialModelSlot;

              return (
                <button
                  key={slot}
                  onClick={() => onSelectSlot(slot)}
                  className={`px-3 py-2 text-xs font-semibold rounded-t-md border-t border-x transition flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-white border-slate-200 text-slate-900 -mb-[1px]'
                      : 'bg-transparent border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>{slotName}</span>
                  <span className="font-mono text-[11px]">
                    {evalForSlot
                      ? `(${isDecimalScoringRubric(evalForSlot) ? Number(evalForSlot.finalScore ?? (evalForSlot.numericalScore !== undefined && evalForSlot.numericalScore <= 5 ? evalForSlot.numericalScore : evalForSlot.roundedScore)).toFixed(2) : (evalForSlot.roundedScore ?? percentageToCustomFivePoint(evalForSlot.numericalScore))})`
                      : '(N/A)'}
                  </span>
                  {isOrig && (
                    <span className="text-[9px] bg-slate-200 text-slate-700 px-1 py-0.2 rounded uppercase">
                      Origin
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5 max-h-[60vh] overflow-y-auto">
          {/* Verbatim Student Answer */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                Student Submitted Response:
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {submission.studentAnswer.trim().split(/\s+/).length} words
              </span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md font-serif text-slate-800 whitespace-pre-wrap leading-relaxed text-xs">
              {submission.studentAnswer}
            </div>
          </div>

          {currentEval ? (
            <div className="space-y-5">
              {/* Detailed Criterion Breakdown Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <Award className="w-4 h-4 text-slate-600" />
                    ARAC Criterion Analysis & Grounded Evidence
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleAllCriteria(true)}
                      className="text-[10px] text-slate-500 hover:text-slate-800 underline"
                    >
                      Expand All
                    </button>
                    <span className="text-slate-300">·</span>
                    <button
                      onClick={() => toggleAllCriteria(false)}
                      className="text-[10px] text-slate-500 hover:text-slate-800 underline"
                    >
                      Collapse All
                    </button>
                  </div>
                </div>

                {/* 5 Criterion Cards */}
                <div className="space-y-2.5">
                  {[
                    {
                      key: 'form',
                      name: 'Form (Structure & Clarity)',
                      score: formScore,
                      max: formMax,
                      data: formCrit,
                      desc: 'Paragraph organization, ARAC formatting, and grammatical precision.',
                    },
                    {
                      key: 'answer',
                      name: 'Answer (Legal Stance)',
                      score: answerScore,
                      max: answerMax,
                      data: answerCrit,
                      desc: 'Categorical legal position directly resolving the threshold inquiry.',
                    },
                    {
                      key: 'rule',
                      name: 'Rule (Governing Legal Provisions)',
                      score: ruleScore,
                      max: ruleMax,
                      data: ruleCrit,
                      desc: 'Accurate articulation of governing Civil Code articles and elements.',
                    },
                    {
                      key: 'application',
                      name: 'Application (Fact-Rule Synthesis)',
                      score: applicationScore,
                      max: applicationMax,
                      data: applicationCrit,
                      desc: 'Connecting scenario facts to statutory requisites and doctrinal principles.',
                    },
                    {
                      key: 'conclusion',
                      name: 'Conclusion (Final Legal Resolution)',
                      score: conclusionScore,
                      max: conclusionMax,
                      data: conclusionCrit,
                      desc: 'Direct, unambiguous resolution of the ultimate call of the problem.',
                    },
                  ].map((critItem) => {
                    const isExpanded = expandedCriteria[critItem.key] ?? true;
                    const maxNum = Number(critItem.max) || 1;
                    const scoreNum = Number(critItem.score) || 0;
                    const pct = Math.min(100, Math.max(0, (scoreNum / maxNum) * 100));

                    return (
                      <div
                        key={critItem.key}
                        className="border border-slate-200 rounded-md overflow-hidden bg-white shadow-2xs"
                      >
                        {/* Criterion Header */}
                        <div
                          onClick={() => toggleCriterion(critItem.key)}
                          className="p-3 bg-slate-50/80 hover:bg-slate-100/80 cursor-pointer flex items-center justify-between transition border-b border-slate-200/60"
                        >
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                            )}
                            <div>
                              <span className="font-bold text-slate-900 block">{critItem.name}</span>
                              <span className="text-[10px] text-slate-400 block">{critItem.desc}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <span className="font-mono font-bold text-slate-900 text-sm">
                                {isCurrentDecimal ? scoreNum.toFixed(2) : scoreNum}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                /{isCurrentDecimal ? Number(critItem.max).toFixed(2) : critItem.max}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono ml-1.5">
                                ({pct.toFixed(0)}%)
                              </span>
                            </div>
                            <div className="w-16 bg-slate-200 rounded-full h-1.5 hidden sm:block overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Criterion Expanded Details */}
                        {isExpanded && (
                          <div className="p-3.5 space-y-2.5 bg-white text-xs">
                            {/* Reasoning */}
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                                Diagnostic Legal Reasoning:
                              </span>
                              <p className="text-slate-800 font-serif leading-relaxed bg-slate-50/50 p-2.5 rounded border border-slate-100">
                                {critItem.data?.reasoning || 'Not recorded'}
                              </p>
                            </div>

                            {/* Supporting Evidence */}
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5 flex items-center gap-1">
                                <Quote className="w-3 h-3 text-slate-400" />
                                Supporting Evidence Cited from Student Answer:
                              </span>
                              <div className="text-slate-700 font-mono text-[11px] leading-relaxed bg-slate-50 p-2.5 rounded border border-slate-200/80 whitespace-pre-wrap">
                                {critItem.data?.evidence || (critItem.data as any)?.rawEvidence || 'Not recorded'}
                              </div>
                            </div>

                            {/* Criterion Notes / Deductions */}
                            {Boolean(critItem.data?.deficiencies && critItem.data.deficiencies !== 'None.' && critItem.data.deficiencies !== 'None') && (() => {
                              const meta = getCriterionFeedbackMeta(critItem.data?.deficiencies);
                              if (!meta.hasFeedback) return null;
                              return (
                                <div>
                                  <span className={`text-[10px] font-bold uppercase tracking-wider block mb-0.5 flex items-center gap-1 ${
                                    meta.isExplicitDeduction ? 'text-amber-800' : 'text-slate-500'
                                  }`}>
                                    {meta.isExplicitDeduction ? (
                                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                                    ) : (
                                      <FileText className="w-3 h-3 text-slate-400" />
                                    )}
                                    {meta.label}
                                  </span>
                                  <p className={`leading-relaxed p-2.5 rounded text-xs ${
                                    meta.isExplicitDeduction
                                      ? 'text-slate-800 bg-amber-50/40 border border-amber-200/60'
                                      : 'text-slate-800 bg-slate-50 border border-slate-200/80'
                                  }`}>
                                    {critItem.data?.deficiencies}
                                  </p>
                                </div>
                              );
                            })()}

                            {/* Grounding Status */}
                            {(critItem.data as any)?.isGroundingValid !== undefined && (
                              <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                                <span className="text-slate-400">Grounding Verification:</span>
                                {(critItem.data as any).isGroundingValid ? (
                                  <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                                    <CheckCircle className="w-3 h-3 text-emerald-600" /> Grounded in Student Answer
                                  </span>
                                ) : (
                                  <span className="text-rose-700 font-semibold inline-flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3 text-rose-600" /> Grounding Unresolved / Review Required
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Lexical Analysis */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
                <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-slate-500" />
                  Lexical Analysis Findings
                </span>
                <div className="text-slate-700 leading-relaxed space-y-1 text-xs">
                  <div>
                    Word Count: <span className="font-mono font-medium">{lexical.wordCount ?? submission.studentAnswer.split(/\s+/).length}</span> words · Sentences: <span className="font-mono font-medium">{lexical.sentenceCount ?? 3}</span>
                  </div>
                  {lexical.recognizedConcepts && (
                    <div>
                      Recognized Concepts: <span className="font-medium text-slate-900">{Array.isArray(lexical.recognizedConcepts) ? lexical.recognizedConcepts.join(', ') : JSON.stringify(lexical.recognizedConcepts)}</span>
                    </div>
                  )}
                  {lexical.missingConcepts && (
                    <div>
                      Missing Concepts: <span className="font-medium text-slate-900">{Array.isArray(lexical.missingConcepts) ? lexical.missingConcepts.join(', ') : JSON.stringify(lexical.missingConcepts)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Semantic Analysis & Evaluation Basis */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-1.5">
                <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                  Overall Evaluation Basis & Rationale ({modelMeta.name})
                </span>
                {semantic && Object.keys(semantic).length > 0 && (
                  <div className="text-[11px] text-slate-600 mb-2 font-sans">
                    Legal Reasoning & Doctrinal Alignment: <span className="font-medium text-slate-800">{semantic.legalReasoning || semantic.reasoning || 'Evaluated'}</span>
                  </div>
                )}
                <p className="text-slate-800 font-serif leading-relaxed whitespace-pre-line text-xs">
                  {currentEval.scoringBasis || 'Evaluation basis recorded.'}
                </p>
              </div>

              {/* Substantive Feedback: 3 Distinct Categories */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* 1. Strengths */}
                <div className="p-3.5 bg-emerald-50/50 border border-emerald-200 rounded-md flex flex-col justify-between">
                  <div>
                    <span className="font-semibold text-emerald-900 block mb-1.5 flex items-center gap-1 text-xs">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      Identified Legal Strengths
                    </span>
                    {currentEval.strengths && currentEval.strengths.length > 0 ? (
                      <ul className="space-y-1 text-emerald-950 list-disc list-inside font-serif text-[11px]">
                        {currentEval.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-emerald-700/70 italic">None recorded</p>
                    )}
                  </div>
                </div>

                {/* 2. Missing Elements */}
                <div className="p-3.5 bg-amber-50/50 border border-amber-200 rounded-md flex flex-col justify-between">
                  <div>
                    <span className="font-semibold text-amber-900 block mb-1.5 flex items-center gap-1 text-xs">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Omitted Statutory Elements
                    </span>
                    {currentEval.missingElements && currentEval.missingElements.length > 0 ? (
                      <ul className="space-y-1 text-amber-950 list-disc list-inside font-serif text-[11px]">
                        {currentEval.missingElements.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-amber-700/70 italic">None recorded</p>
                    )}
                  </div>
                </div>

                {/* 3. Areas for Improvement */}
                <div className="p-3.5 bg-sky-50/50 border border-sky-200 rounded-md flex flex-col justify-between">
                  <div>
                    <span className="font-semibold text-sky-900 block mb-1.5 flex items-center gap-1 text-xs">
                      <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                      Actionable Areas for Improvement
                    </span>
                    {currentEval.areasForImprovement && currentEval.areasForImprovement.length > 0 ? (
                      <ul className="space-y-1 text-sky-950 list-disc list-inside font-serif text-[11px]">
                        {currentEval.areasForImprovement.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-sky-700/70 italic">None recorded</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Provenance Metadata Footer */}
              <div className="p-3.5 bg-slate-100 border border-slate-200 rounded-md text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    Research Version: <span className="font-mono font-bold text-slate-800">{currentEval.researchVersion || currentEval.agentVersionTag || 'V1'}</span>
                  </div>
                  <span className="text-slate-300">|</span>
                  <div>
                    Exact Model: <span className="font-mono font-semibold text-slate-800">{currentEval.exactModelId || modelMeta.tag}</span>
                  </div>
                  <span className="text-slate-300">|</span>
                  <div>
                    Dataset: <span className="font-medium text-slate-700">{currentEval.datasetType || 'OFFICIAL_STUDENT_EVALUATION'}</span>
                  </div>
                  <span className="text-slate-300">|</span>
                  <div>
                    Rubric: <span className="font-mono text-slate-700">{(currentEval.rubricSnapshot && (currentEval.rubricSnapshot.name || currentEval.rubricSnapshot.version)) || (isCurrentDecimal ? 'attorney-arac-v3-official' : 'arac-standard-five-point')}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Evaluated: {new Date(currentEval.createdAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-400">
              Evaluation record unavailable for {modelMeta.name}.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
