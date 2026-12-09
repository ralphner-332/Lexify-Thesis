import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { AssessmentSession, StudentQuestionItem } from '../../types';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import {
  ChevronLeft,
  ChevronRight,
  Save,
  FileCheck,
  CheckCircle,
  AlertCircle,
  BookOpen,
} from 'lucide-react';

export const AssessmentWizard: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const testSetParam = searchParams.get('testSet') || undefined;
  const sessionIdParam = searchParams.get('sessionId') || undefined;
  const qIndexParam = searchParams.get('q');

  const [session, setSession] = useState<AssessmentSession | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [savingStatus, setSavingStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [error, setError] = useState<string | null>(null);

  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load or initialize active assessment session
  const fetchSession = async () => {
    try {
      setLoading(true);
      setError(null);
      let sessionData: AssessmentSession;

      if (sessionIdParam) {
        const res = await api.sessions.getById(sessionIdParam);
        sessionData = res.data;
      } else {
        const res = await api.sessions.getActive(testSetParam);
        sessionData = res.data;
      }

      if (sessionData.status === 'SUBMITTED') {
        navigate(`/student/assessment/feedback?sessionId=${sessionData.id}`);
        return;
      }

      setSession(sessionData);

      // Check if specific question was targeted via query param
      if (qIndexParam !== null) {
        const targetIdx = parseInt(qIndexParam, 10);
        if (!isNaN(targetIdx) && targetIdx >= 0 && targetIdx < sessionData.questions.length) {
          setCurrentIndex(targetIdx);
        }
      }

      const initialAnswers: Record<string, string> = {};
      sessionData.questions.forEach((q) => {
        initialAnswers[q.id] = q.draftAnswer || '';
      });
      setAnswers(initialAnswers);
    } catch (err: any) {
      setError(err.message || 'Failed to load assessment session');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [testSetParam, sessionIdParam]);

  // Server-side draft saver
  const saveDraftToServer = useCallback(
    async (questionId: string, text: string) => {
      if (!session) return;
      try {
        setSavingStatus('saving');
        await api.sessions.saveDraft(session.id, questionId, text);
        setSavingStatus('saved');
      } catch (err: any) {
        console.error('Draft auto-save error:', err);
        setSavingStatus('error');
      }
    },
    [session]
  );

  const handleAnswerChange = (questionId: string, text: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: text }));

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      saveDraftToServer(questionId, text);
    }, 800);
  };

  const goToQuestion = (index: number) => {
    if (!session) return;
    const currentQ = session.questions[currentIndex];
    if (currentQ) {
      saveDraftToServer(currentQ.id, answers[currentQ.id] || '');
    }
    setCurrentIndex(index);
  };

  const handleNext = () => {
    if (!session) return;
    const currentQ = session.questions[currentIndex];
    if (currentQ) {
      saveDraftToServer(currentQ.id, answers[currentQ.id] || '');
    }

    if (currentIndex < session.questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      navigate(`/student/assessment/review?sessionId=${session.id}`);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      goToQuestion(currentIndex - 1);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 py-8">
        <LoadingSkeleton rows={3} type="card" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <ErrorAlert
          title="Unable to load assessment session"
          message={error || 'No active session found.'}
          onRetry={fetchSession}
        />
      </div>
    );
  }

  const currentQuestion: StudentQuestionItem = session.questions[currentIndex];
  const currentAnswer = answers[currentQuestion.id] || '';
  const wordCount = currentAnswer.trim() ? currentAnswer.trim().split(/\s+/).length : 0;
  const answeredTotal = session.questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;

  return (
    <div className="max-w-4xl mx-auto space-y-5 py-2">
      {/* Redesigned Question Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Top Status & Review Action Row */}
        <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-slate-700 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Philippine Partnership Law · Test 1
            </span>
            <span className="text-slate-300">|</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200/80 text-slate-800">
              <span>Answered:</span>
              <span className="font-bold font-mono text-slate-900">
                {answeredTotal} of {session.questions.length}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3.5 self-end sm:self-auto text-xs">
            {/* Autosave Status */}
            <div className="flex items-center text-slate-600 font-medium">
              {savingStatus === 'saved' && (
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Save className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Draft saved</span>
                </span>
              )}
              {savingStatus === 'saving' && (
                <span className="inline-flex items-center gap-1.5 text-amber-700 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  <span>Saving draft...</span>
                </span>
              )}
              {savingStatus === 'error' && (
                <span className="inline-flex items-center gap-1.5 text-rose-700">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>Auto-save retrying</span>
                </span>
              )}
            </div>

            {/* Review All Button */}
            <button
              type="button"
              onClick={() => {
                saveDraftToServer(currentQuestion.id, currentAnswer);
                navigate(`/student/assessment/review?sessionId=${session.id}`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-md shadow-2xs transition"
              title="Review all questions and answers before submission"
            >
              <FileCheck className="w-3.5 h-3.5 text-slate-600" />
              <span>Review All ({answeredTotal}/{session.questions.length})</span>
            </button>
          </div>
        </div>

        {/* Responsive Question Navigation Grid */}
        <div className="p-4 bg-white">
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium mb-2.5">
            <span className="uppercase tracking-wider">Question Navigator</span>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block" />
                <span>Current</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <span>Answered</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" />
                <span>Unanswered</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 sm:gap-2">
            {session.questions.map((q, idx) => {
              const hasAnswer = (answers[q.id] || '').trim().length > 0;
              const isCurrent = idx === currentIndex;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToQuestion(idx)}
                  title={`${q.code}: ${q.title} (${hasAnswer ? 'Answered' : 'Unanswered'})`}
                  aria-label={`Go to Question ${idx + 1}`}
                  className={`relative flex items-center justify-center py-2 px-1 rounded-md text-xs font-semibold transition-all border ${
                    isCurrent
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs ring-2 ring-slate-900/20'
                      : hasAnswer
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 hover:border-emerald-400'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Q{idx + 1}</span>
                    {hasAnswer && (
                      <CheckCircle
                        className={`w-3 h-3 ${isCurrent ? 'text-emerald-400' : 'text-emerald-600'}`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Examination Workspace */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Scenario Header */}
        <div className="border-b border-slate-200 px-6 py-4 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono font-medium text-slate-500 uppercase tracking-wider">
              Scenario #{currentIndex + 1} of {session.questions.length} · {currentQuestion.code}
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-0.5 tracking-tight">
              {currentQuestion.title}
            </h2>
          </div>
          <div className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200 self-start sm:self-auto">
            Maximum: 5 Points
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Factual Scenario */}
          <div className="p-4.5 bg-slate-50/80 border border-slate-200 rounded-lg">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
              <span>Factual Scenario</span>
            </div>
            <p className="text-sm text-slate-900 leading-relaxed font-serif whitespace-pre-wrap select-text">
              {currentQuestion.scenario}
            </p>
          </div>

          {/* Student Essay Writing Area */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label htmlFor="student-answer-input" className="font-bold text-slate-800">
                Your Written Analysis
              </label>
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full font-medium">
                <span>Word count:</span>
                <span className="font-bold font-mono text-slate-900">{wordCount}</span>
              </div>
            </div>

            <textarea
              id="student-answer-input"
              rows={8}
              value={currentAnswer}
              onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
              placeholder="State your categorical answer, identify governing statutory provisions and legal doctrines, apply the facts to each legal element, and state your logical conclusion..."
              className="w-full min-h-[170px] max-h-[600px] resize-y p-4 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 outline-hidden leading-relaxed font-serif shadow-2xs transition"
            />

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
              <span>Format response following IRAC / ARAC (Answer, Rule, Application, Conclusion).</span>
              <span className="text-slate-400">Auto-saved to cloud draft</span>
            </div>
          </div>
        </div>

        {/* Wizard Bottom Bar */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex justify-between items-center">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium transition ${
              currentIndex === 0
                ? 'text-slate-300 bg-slate-50 cursor-not-allowed border border-slate-200/50'
                : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 shadow-2xs'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous Question</span>
          </button>

          <span className="text-xs font-medium text-slate-500">
            Question <span className="font-bold text-slate-800">{currentIndex + 1}</span> of {session.questions.length}
          </span>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-semibold shadow-xs transition"
          >
            <span>
              {currentIndex === session.questions.length - 1 ? 'Review and Submit' : 'Next Question'}
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
