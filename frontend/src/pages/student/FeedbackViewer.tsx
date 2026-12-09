import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { StudentEvaluationFeedback, AssessmentSession } from '../../types';
import { percentageToCustomFivePoint, isDecimalScoringRubric, getCriterionFeedbackMeta } from '../../utils/scoring';
import { formatCriterionReasoning } from '../../utils/studentMapping';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';
import {
  ArrowLeft,
  AlertTriangle,
  FileText,
  CheckCircle,
  Award,
  Layers,
  ChevronDown,
  ChevronUp,
  Quote,
} from 'lucide-react';

export const FeedbackViewer: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const querySessionId = searchParams.get('sessionId');

  const [session, setSession] = useState<AssessmentSession | null>(null);
  const [feedbacks, setFeedbacks] = useState<StudentEvaluationFeedback[]>([]);
  const [selectedQuestionIndex, setSelectedQuestionIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Expandable criterion details for student diagnostic inspection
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

  const fetchFeedbackData = async () => {
    try {
      setLoading(true);
      setError(null);
      let sess: AssessmentSession;
      if (querySessionId) {
        const sessionRes = await api.sessions.getById(querySessionId);
        sess = sessionRes.data;
      } else {
        const activeSessionRes = await api.sessions.getActive();
        sess = activeSessionRes.data;
      }
      setSession(sess);

      if (sess.status !== 'SUBMITTED') {
        navigate('/student/assessment');
        return;
      }

      // Backend strictly returns the evaluation authorized by Admin system settings
      const feedbackRes = await api.evaluations.getSessionFeedback(sess.id);
      setFeedbacks(feedbackRes.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load evaluation feedback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbackData();
  }, [querySessionId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 py-8">
        <LoadingSkeleton rows={3} type="card" />
      </div>
    );
  }

  if (error || !session || feedbacks.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <EmptyState
          icon={AlertTriangle}
          title="No evaluation available"
          description={error || 'Please submit an assessment to generate evaluation results.'}
          actionText="Return to dashboard"
          onAction={() => navigate('/student')}
        />
      </div>
    );
  }

  // Sort questions deterministically Q01 -> Q10
  const sortedQuestions = [...session.questions].sort((a, b) => {
    const codeA = a.code || '';
    const codeB = b.code || '';
    return codeA.localeCompare(codeB, undefined, { numeric: true });
  });

  // Calculate Overall Assessment Metrics (SUM of up to 15 question grades)
  const totalQuestions = sortedQuestions.length;
  const isOverallDecimal = feedbacks.some((f: any) => isDecimalScoringRubric(f));
  const overallGradeNum = feedbacks.reduce((sum, f) => {
    if (isOverallDecimal) {
      const s = f.finalScore ?? f.roundedScore ?? (f.weightedPercentage !== undefined ? (f.weightedPercentage / 100) * 5 : (f.numericalScore !== undefined ? (f.numericalScore / 100) * 5 : 0));
      return sum + Number(s);
    }
    return (
      sum +
      (f.roundedScore !== undefined
        ? f.roundedScore
        : percentageToCustomFivePoint(f.weightedPercentage ?? f.numericalScore ?? 0))
    );
  }, 0);
  const overallGrade = isOverallDecimal ? overallGradeNum.toFixed(2) : overallGradeNum;
  const maxPossibleScore = isOverallDecimal
    ? (totalQuestions === 15 ? '75.00' : (totalQuestions * 5).toFixed(2))
    : totalQuestions * 5;

  const currentQuestion = sortedQuestions[selectedQuestionIndex] || sortedQuestions[0];
  const currentFeedback =
    feedbacks.find((f) => f.questionId === currentQuestion?.id) || feedbacks[0];

  const isCurrentDecimal = isDecimalScoringRubric(currentFeedback);
  const currentScorePercentage = currentFeedback?.weightedPercentage ?? currentFeedback?.numericalScore ?? 0;
  const currentFinalGrade = isCurrentDecimal
    ? Number(currentFeedback?.finalScore ?? currentFeedback?.roundedScore ?? ((currentScorePercentage / 100) * 5)).toFixed(2)
    : (currentFeedback?.roundedScore !== undefined
        ? currentFeedback.roundedScore
        : percentageToCustomFivePoint(currentScorePercentage));

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-2">
      {/* Top Header & Overview */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[11px] inline-flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-emerald-600" />
                Assessment Evaluated
              </span>
              <span>
                Submitted {session.submittedAt ? new Date(session.submittedAt).toLocaleDateString() : ''}
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Legal Assessment Results & Feedback
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Comprehensive evaluation and diagnostic feedback by the Lexify Assessment Engine.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/student')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-medium transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
          </div>
        </div>

        {/* Overall Score Banner */}
        <div className="mt-5 p-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-lg shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
              Overall Assessment Score
            </span>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-white font-mono">
                {overallGrade}
              </span>
              <span className="text-xs text-slate-300 font-mono">
                / {maxPossibleScore} Maximum
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Evaluated across all {totalQuestions} problem scenarios under the 5-criterion legal rubric.
            </p>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 sm:border-l border-slate-700 pt-3 sm:pt-0 sm:pl-6">
            <span className="text-[11px] text-slate-400">Scenarios Completed</span>
            <span className="text-sm font-semibold font-mono text-emerald-400">
              {totalQuestions} / {session.questions.length}
            </span>
          </div>
        </div>

        {/* Question Selector Tabs with Question Scores */}
        <div className="mt-5">
          <div className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span>Select Question to Inspect Diagnostic Feedback:</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {sortedQuestions.map((q, idx) => {
              const qFb = feedbacks.find((f) => f.questionId === q.id);
              const qIsDecimal = isDecimalScoringRubric(qFb);
              const qGrade = qFb
                ? (qIsDecimal
                    ? Number(qFb.finalScore ?? qFb.roundedScore ?? (((qFb.weightedPercentage ?? qFb.numericalScore ?? 0) / 100) * 5)).toFixed(2)
                    : (qFb.roundedScore !== undefined
                        ? qFb.roundedScore
                        : percentageToCustomFivePoint(qFb.weightedPercentage ?? qFb.numericalScore ?? 0)))
                : '-';
              const isSelected = idx === selectedQuestionIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => setSelectedQuestionIndex(idx)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition whitespace-nowrap border ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-semibold">{q.code || `Q${idx + 1}`}</span>
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${
                      isSelected
                        ? 'bg-slate-800 text-slate-200'
                        : 'bg-white text-slate-800 border border-slate-200'
                    }`}
                  >
                    {qGrade}/{qIsDecimal ? '5.00' : '5'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Question Header & Score Card */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="text-[11px] font-mono text-slate-500">
              Question #{selectedQuestionIndex + 1} of {session.questions.length} · {currentQuestion.code}
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-0.5">
              {currentQuestion.title}
            </h2>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-right self-start sm:self-auto">
            <span className="text-[10px] uppercase font-semibold text-slate-500 block">
              Question Score
            </span>
            <div className="flex items-baseline justify-end gap-1.5 mt-0.5">
              <span className="text-xl font-bold font-mono text-slate-900">
                {currentFinalGrade}
              </span>
              <span className="text-xs text-slate-500 font-mono">/ {isCurrentDecimal ? '5.00' : '5'}</span>
              <span className="text-xs font-medium text-emerald-700 ml-1">
                ({isCurrentDecimal ? `${currentScorePercentage.toFixed(2)}%` : `Total: ${(currentScorePercentage / 20).toFixed(2)}/5.00 · ${currentScorePercentage.toFixed(1)}%`})
              </span>
            </div>
          </div>
        </div>

        {/* Problem Scenario */}
        <div>
          <div className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            <span>Problem Scenario</span>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-md">
            <p className="text-xs text-slate-800 leading-relaxed font-serif">
              {currentQuestion.scenario}
            </p>
          </div>
        </div>

        {/* Student Submitted Answer */}
        <div>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-700 mb-1.5">
            <span>Your Submitted Written Essay</span>
            <span className="text-slate-400 font-normal">
              {currentQuestion.draftAnswer?.trim().split(/\s+/).length || 0} words
            </span>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-md">
            <p className="text-xs text-slate-800 leading-relaxed font-serif whitespace-pre-wrap">
              {currentQuestion.draftAnswer || 'No response recorded.'}
            </p>
          </div>
        </div>
      </div>

      {/* Rubric Criteria Breakdown */}
      {currentFeedback && currentFeedback.criterionScores && currentFeedback.criterionScores.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-slate-600" />
              <span>Criterion Scoring Breakdown & Diagnostic Analysis</span>
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleAllCriteria(true)}
                className="text-[11px] text-slate-500 hover:text-slate-800 underline"
              >
                Expand All
              </button>
              <span className="text-slate-300">·</span>
              <button
                onClick={() => toggleAllCriteria(false)}
                className="text-[11px] text-slate-500 hover:text-slate-800 underline"
              >
                Collapse All
              </button>
            </div>
          </div>

          {/* 5-Column Quick Glance Summary */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {currentFeedback.criterionScores.map((c, idx) => {
              const max = c.maxPoints || (isCurrentDecimal ? 1.50 : 20);
              const ratio = max > 0 ? (c.score / max) * 100 : 0;

              return (
                <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-md flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-slate-800 block uppercase">
                      {c.criterionName}
                    </span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-lg font-bold font-mono text-slate-900">
                        {isCurrentDecimal ? Number(c.score).toFixed(2) : c.score}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">/ {isCurrentDecimal ? Number(max).toFixed(2) : max}</span>
                    </div>
                  </div>

                  <div className="mt-2 w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        ratio >= 80
                          ? 'bg-emerald-500'
                          : ratio >= 60
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, ratio))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Expandable Criterion Cards */}
          <div className="space-y-3 pt-2">
            <span className="text-xs font-semibold text-slate-700 block">
              Detailed Criterion Diagnostic Inspection:
            </span>
            <div className="space-y-2.5">
              {currentFeedback.criterionScores.map((c, idx) => {
                const key = c.criterionName?.toLowerCase() || `crit_${idx}`;
                const isExpanded = expandedCriteria[key] ?? true;
                const max = c.maxPoints || (isCurrentDecimal ? 1.50 : 20);
                const ratio = max > 0 ? (c.score / max) * 100 : 0;

                return (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-md overflow-hidden bg-white shadow-2xs"
                  >
                    {/* Header */}
                    <div
                      onClick={() => toggleCriterion(key)}
                      className="p-3 bg-slate-50/80 hover:bg-slate-100/80 cursor-pointer flex items-center justify-between transition border-b border-slate-200/60"
                    >
                      <div className="flex items-center gap-2">
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        <span className="font-bold text-slate-900 text-xs">
                          {c.criterionName}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="font-mono font-bold text-slate-900 text-xs">
                            {isCurrentDecimal ? Number(c.score).toFixed(2) : c.score}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            /{isCurrentDecimal ? Number(max).toFixed(2) : max}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono ml-1.5">
                            ({ratio.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="w-14 bg-slate-200 rounded-full h-1.5 hidden sm:block overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              ratio >= 80 ? 'bg-emerald-500' : ratio >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                            }`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Body */}
                    {isExpanded && (
                      <div className="p-3.5 space-y-2.5 bg-white text-xs">
                        {/* Diagnostic Legal Reasoning */}
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                            Diagnostic Legal Reasoning:
                          </span>
                          <p className="text-slate-800 font-serif leading-relaxed bg-slate-50/50 p-2.5 rounded border border-slate-100 text-xs">
                            {formatCriterionReasoning(c.reasoning, c.criterionName, Number(c.score), Number(max))}
                          </p>
                        </div>

                        {/* Supporting Evidence */}
                        {Boolean(c.evidence || (c as any).rawEvidence) && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5 flex items-center gap-1">
                              <Quote className="w-3 h-3 text-slate-400" />
                              Evidence Cited from Your Response:
                            </span>
                            <div className="text-slate-700 font-mono text-[11px] leading-relaxed bg-slate-50 p-2.5 rounded border border-slate-200/80 whitespace-pre-wrap">
                              {c.evidence || (c as any).rawEvidence}
                            </div>
                          </div>
                        )}

                        {/* Criterion Evaluation Notes / Documented Deductions */}
                        {Boolean(c.deficiencies && c.deficiencies !== 'None.' && c.deficiencies !== 'None') && (() => {
                          const meta = getCriterionFeedbackMeta(c.deficiencies);
                          if (!meta.hasFeedback) return null;
                          return (
                            <div>
                              <span className={`text-[10px] font-bold uppercase tracking-wider block mb-0.5 flex items-center gap-1 ${
                                meta.isExplicitDeduction ? 'text-amber-800' : 'text-slate-600'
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
                                  ? 'text-slate-900 bg-amber-50/50 border border-amber-200/70'
                                  : 'text-slate-800 bg-slate-50 border border-slate-200/80'
                              }`}>
                                {c.deficiencies}
                              </p>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Overall Feedback Section */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Overall Feedback</h2>
        </div>

        {/* Evaluation Basis Body */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <p className="text-xs text-slate-800 font-serif leading-relaxed whitespace-pre-line">
            {currentFeedback?.scoringBasis || 'Evaluation rationale recorded.'}
          </p>
        </div>

        {/* Three Uniform Feedback Boxes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* 1. What You Did Well */}
          <div className="p-4 bg-white border border-slate-200 rounded-lg flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-900 block mb-2">
                What You Did Well
              </h3>
              {currentFeedback?.strengths && currentFeedback.strengths.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc list-inside font-serif">
                  {currentFeedback.strengths.map((str, i) => (
                    <li key={i}>{str}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 italic">No specific comments recorded.</p>
              )}
            </div>
          </div>

          {/* 2. What You Missed */}
          <div className="p-4 bg-white border border-slate-200 rounded-lg flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-900 block mb-2">
                What You Missed
              </h3>
              {currentFeedback?.missingElements && currentFeedback.missingElements.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc list-inside font-serif">
                  {currentFeedback.missingElements.map((elem, i) => (
                    <li key={i}>{elem}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 italic">No specific comments recorded.</p>
              )}
            </div>
          </div>

          {/* 3. How You Can Improve */}
          <div className="p-4 bg-white border border-slate-200 rounded-lg flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-900 block mb-2">
                How You Can Improve
              </h3>
              {currentFeedback?.areasForImprovement && currentFeedback.areasForImprovement.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc list-inside font-serif">
                  {currentFeedback.areasForImprovement.map((area, i) => (
                    <li key={i}>{area}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 italic">No specific comments recorded.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
