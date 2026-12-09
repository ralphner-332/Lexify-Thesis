import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { AdminEvaluation, Question } from '../../types';
import { roundToCustomFivePoint, isDecimalScoringRubric } from '../../utils/scoring';
import { Search, Users, Sparkles, FileSpreadsheet, BarChart3 } from 'lucide-react';

interface QuestionRow {
  key: string;
  questionId: string;
  questionCode: string;
  questionTitle: string;
  orderIndex: number;
  modelA?: AdminEvaluation;
  modelB?: AdminEvaluation;
  modelC?: AdminEvaluation;
}

interface StudentGroup {
  key: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  sessionId: string;
  isDemo: boolean;
  agentVersionTag: string;
  questions: QuestionRow[];
  llamaWeightedScore: number;
  phiWeightedScore: number;
  gemmaWeightedScore: number;
}

const HISTORICAL_CALIBRATION_SESSION_IDS = new Set([
  '04dfe4e4-0dc9-42f1-b97b-b412378ae243',
  'preliminary-calibration-test1',
  'preliminary-calibration-run-v2',
]);

const isCalibrationRecord = (st: {
  studentId?: string;
  sessionId?: string;
  studentName?: string;
  testNumber?: number;
  testSet?: string;
  researchVersion?: string;
  datasetType?: string;
  answerSource?: string;
}) =>
  HISTORICAL_CALIBRATION_SESSION_IDS.has(st.sessionId || '') ||
  st.studentId === 'attorney-ground-truth-calibration' ||
  st.testNumber === 0 ||
  st.testSet === 'TEST_0' ||
  st.researchVersion === 'V0' ||
  st.datasetType === 'PRELIMINARY_CALIBRATION' ||
  st.answerSource === 'ATTORNEY_REFERENCE' ||
  Boolean(st.studentName && st.studentName.toLowerCase().includes('attorney ground truth'));

export const ModelComparisonDashboard: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTestSetParam = searchParams.get('testSet');
  const initialTestSet: 'TEST_1' | 'TEST_2' | 'TEST_3' =
    rawTestSetParam === 'TEST_2' || rawTestSetParam === 'TEST_3' ? rawTestSetParam : 'TEST_1';
  const targetStudentId = searchParams.get('studentId');
  const targetSessionId = searchParams.get('sessionId');

  const [selectedTestSet, setSelectedTestSet] = useState<'TEST_1' | 'TEST_2' | 'TEST_3'>(initialTestSet);
  const selectedDataset = 'OFFICIAL';
  const [selectedVersion, setSelectedVersion] = useState<string>('V1');
  const [activeSessionFilter, setActiveSessionFilter] = useState<string | null>(targetSessionId);
  const [evaluations, setEvaluations] = useState<AdminEvaluation[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [rubricAssignments, setRubricAssignments] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [highlightedStudentId, setHighlightedStudentId] = useState<string | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      const blob = await api.exports.getClassRecordExcel({
        testSet: selectedTestSet,
        iteration: selectedVersion,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const datasetSuffix = `_OFFICIAL_${selectedVersion}`;
      link.download = `Lexify_CLASS_RECORD_${selectedTestSet}${datasetSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert('Failed to export Excel: ' + (err.message || 'Unknown error'));
    } finally {
      setExportingExcel(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedVersion, selectedTestSet]);

  // Update selected test set if query param changes
  useEffect(() => {
    const testSetParam = searchParams.get('testSet');
    if (testSetParam === 'TEST_2' || testSetParam === 'TEST_3') {
      setSelectedTestSet(testSetParam);
    } else if (testSetParam === 'TEST_1') {
      setSelectedTestSet('TEST_1');
    } else if (testSetParam === 'TEST_0') {
      // Gracefully redirect legacy TEST_0 queries to official TEST_1
      setSelectedTestSet('TEST_1');
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        p.set('testSet', 'TEST_1');
        return p;
      });
    }
    const sessParam = searchParams.get('sessionId');
    if (sessParam) {
      setActiveSessionFilter(sessParam);
    }
    const verParam = searchParams.get('version') || searchParams.get('agentVersionTag');
    if (verParam && ['ALL', 'V0', 'V1', 'V2', 'V3'].includes(verParam)) {
      setSelectedVersion(verParam);
    }
  }, [searchParams]);

  async function loadData() {
    setLoading(true);
    try {
      const iterationTag = selectedVersion === 'ALL' ? 'V1' : selectedVersion;
      const [evalRes, qRes, assignA, assignB, assignC] = await Promise.all([
        api.evaluations.getAdminList({
          limit: 2000,
          testSet: selectedTestSet,
          dataset: 'RESEARCH',
        }),
        api.questions.list(false),
        api.rubrics.getAssignment('MODEL_A', iterationTag).catch(() => null),
        api.rubrics.getAssignment('MODEL_B', iterationTag).catch(() => null),
        api.rubrics.getAssignment('MODEL_C', iterationTag).catch(() => null),
      ]);
      setEvaluations(evalRes.data?.evaluations || []);
      setQuestions(qRes.data || []);
      setRubricAssignments({
        MODEL_A: assignA?.data,
        MODEL_B: assignB?.data,
        MODEL_C: assignC?.data,
      });
    } catch (err) {
      console.error('Failed to load comparison data:', err);
    } finally {
      setLoading(false);
    }
  }

  const extractCriterion = (ev?: AdminEvaluation, name?: string): number => {
    if (!ev || !ev.criterionScores) return 0;
    const item = ev.criterionScores.find((c: any) =>
      c.criterionName?.toLowerCase().includes(name?.toLowerCase() || '')
    );
    return item?.score ?? 0;
  };

  const computeModelScores = (ev?: AdminEvaluation) => {
    if (!ev) {
      return {
        form: '-',
        answer: '-',
        rule: '-',
        application: '-',
        conclusion: '-',
        total: '-',
        rounded: '-',
        weightedTotal: '-',
        finalScore: '-',
        roundedNum: 0,
        rawPercentage: 0,
        isDecimal: false,
      };
    }

    const form = extractCriterion(ev, 'form');
    const answer = extractCriterion(ev, 'answer');
    const rule = extractCriterion(ev, 'rule');
    const application = extractCriterion(ev, 'app');
    const conclusion = extractCriterion(ev, 'conc');

    const isDecimal = isDecimalScoringRubric(ev);

    if (isDecimal) {
      const finalScore = Number((form + answer + rule + application + conclusion).toFixed(2));
      const weightedPercentage = Number(((finalScore / 5.00) * 100).toFixed(2));
      return {
        form: form.toFixed(2),
        answer: answer.toFixed(2),
        rule: rule.toFixed(2),
        application: application.toFixed(2),
        conclusion: conclusion.toFixed(2),
        total: `${weightedPercentage.toFixed(2)}%`,
        weightedTotal: `${weightedPercentage.toFixed(2)}%`,
        rounded: finalScore.toFixed(2),
        finalScore: finalScore.toFixed(2),
        roundedNum: finalScore,
        rawPercentage: weightedPercentage,
        isDecimal: true,
      };
    }

    // Historical 0-100 percentage and rounded 5-point scale
    const rawWeightedPercentage = form + answer + rule + application + conclusion;
    const scoreOutOfFive = (rawWeightedPercentage / 100) * 5;
    const roundedNum = roundToCustomFivePoint(scoreOutOfFive);

    return {
      form: form.toFixed(2),
      answer: answer.toFixed(2),
      rule: rule.toFixed(2),
      application: application.toFixed(2),
      conclusion: conclusion.toFixed(2),
      total: scoreOutOfFive.toFixed(2),
      weightedTotal: scoreOutOfFive.toFixed(2),
      rounded: String(roundedNum),
      finalScore: String(roundedNum),
      roundedNum,
      rawPercentage: rawWeightedPercentage,
      isDecimal: false,
    };
  };

  // Group and sort data: Scoped by Session -> Test Set -> Students A-Z -> Questions (Q01-Q15 for Test 1) -> Weighted Score
  const studentGroups: StudentGroup[] = React.useMemo(() => {
    // 1. Filter evaluations strictly by selectedVersion, excluding calibration, demo, and superseded records
    const relevantEvals = evaluations.filter((e) => {
      const isCalib = isCalibrationRecord(e);
      // Test 1, 2, 3 must NEVER include preliminary calibration records or demo testing records
      if (isCalib || e.isDemo) return false;
      if (e.isSuperseded) return false;

      // Test 1, 2, 3 are strictly reserved for genuine official student testing
      if (
        (e.datasetType !== 'OFFICIAL_STUDENT_EVALUATION' && e.datasetType !== 'OFFICIAL_STUDENT_RETEST') ||
        e.answerSource !== 'STUDENT_SUBMISSION'
      ) {
        return false;
      }

      // Filter by selected iteration / version
      const v = (e.researchVersion || 'V1').toUpperCase();
      if (selectedVersion === 'V1') {
        if (v !== 'V1' && v !== 'V1.0' && v !== 'V1.0_RETEST') return false;
      } else if (selectedVersion === 'V2') {
        if (v !== 'V2' && v !== 'V2.0') return false;
      } else if (selectedVersion === 'V3') {
        if (v !== 'V3' && v !== 'V3.0') return false;
      }

      const q = questions.find((item) => item.id === e.questionId);
      const qSet = q?.testSet || e.questionSnapshot?.testSet;
      const qCode = q?.code || e.questionSnapshot?.code || '';
      const prefix = selectedTestSet.replace('_', ''); // e.g. TEST1, TEST2, TEST3

      if (e.testSet) {
        return e.testSet === selectedTestSet;
      }
      if (e.testNumber !== undefined && e.testNumber !== null) {
        const expectedNum = parseInt(selectedTestSet.replace('TEST_', ''), 10);
        return e.testNumber === expectedNum;
      }
      return qSet === selectedTestSet || qCode.startsWith(prefix);
    });

    // 2. Group evaluations by exact sessionId (or fallback to studentId if sessionId missing)
    const sessionMap = new Map<string, {
      key: string;
      studentId: string;
      studentName: string;
      studentEmail: string;
      sessionId: string;
      isDemo: boolean;
      agentVersionTag: string;
      questionMap: Map<string, QuestionRow>;
    }>();

    relevantEvals.forEach((e) => {
      const q = questions.find((item) => item.id === e.questionId);
      const qCode = q?.code || e.questionSnapshot?.code || 'Q01';
      const qTitle = q?.title || e.questionSnapshot?.title || '';
      const orderIndex = q?.orderIndex ?? e.questionSnapshot?.orderIndex ?? 0;
      const sessionKey = e.sessionId || e.studentId || 'unknown-session';
      const isCalib = isCalibrationRecord(e);

      if (!sessionMap.has(sessionKey)) {
        sessionMap.set(sessionKey, {
          key: sessionKey,
          studentId: e.studentId,
          studentName: isCalib ? 'Attorney Ground Truth Calibration' : (e.studentName || 'Student'),
          studentEmail: isCalib ? 'attorney.calibration@lexify.local' : (e.studentEmail || ''),
          sessionId: e.sessionId || '',
          isDemo: e.isDemo,
          agentVersionTag: isCalib ? 'V0' : (e.agentVersionTag || 'V1'),
          questionMap: new Map(),
        });
      }

      const st = sessionMap.get(sessionKey)!;
      if (!st.questionMap.has(qCode)) {
        st.questionMap.set(qCode, {
          key: `${sessionKey}_${qCode}`,
          questionId: e.questionId,
          questionCode: qCode,
          questionTitle: qTitle,
          orderIndex,
          modelA: undefined,
          modelB: undefined,
          modelC: undefined,
        });
      }

      const qRow = st.questionMap.get(qCode)!;
      const shouldAssign = (currentEval: any, newEval: any) => {
        if (!currentEval) return true;
        const newIsRetest = newEval.datasetType === 'OFFICIAL_STUDENT_RETEST';
        const currentIsRetest = currentEval.datasetType === 'OFFICIAL_STUDENT_RETEST';
        // Retest evaluations take precedence over historical evaluations in official retest view
        if (newIsRetest && !currentIsRetest) {
          return true;
        }
        // If both are retest, newer evaluation (e.g. Q6 erratum) supersedes older retest
        if (newIsRetest && currentIsRetest) {
          return new Date(newEval.createdAt).getTime() > new Date(currentEval.createdAt).getTime();
        }
        return false;
      };

      if (e.modelSlot === 'MODEL_A' || (!e.modelSlot && !qRow.modelA)) {
        if (shouldAssign(qRow.modelA, e)) qRow.modelA = e;
      } else if (e.modelSlot === 'MODEL_B') {
        if (shouldAssign(qRow.modelB, e)) qRow.modelB = e;
      } else if (e.modelSlot === 'MODEL_C') {
        if (shouldAssign(qRow.modelC, e)) qRow.modelC = e;
      }
    });

    // 3. Assemble and sort each student's questions Q01 to Q10
    let groups: StudentGroup[] = Array.from(sessionMap.values()).map((st) => {
      const questionsList = Array.from(st.questionMap.values()).sort((a, b) => {
        if (a.orderIndex !== b.orderIndex) {
          return a.orderIndex - b.orderIndex;
        }
        return a.questionCode.localeCompare(b.questionCode, undefined, { numeric: true });
      });

      // Calculate Weighted Scores independently per model (Sum of normalized /5 question scores, max 75 for Test 1 or 50 for 10-question tests)
      let llamaSum = 0;
      let phiSum = 0;
      let gemmaSum = 0;

      questionsList.forEach((q) => {
        const aScores = computeModelScores(q.modelA);
        const bScores = computeModelScores(q.modelB);
        const cScores = computeModelScores(q.modelC);
        llamaSum += aScores.roundedNum;
        phiSum += bScores.roundedNum;
        gemmaSum += cScores.roundedNum;
      });

      llamaSum = Math.round(llamaSum * 100) / 100;
      phiSum = Math.round(phiSum * 100) / 100;
      gemmaSum = Math.round(gemmaSum * 100) / 100;

      return {
        key: st.key,
        studentId: st.studentId,
        studentName: st.studentName,
        studentEmail: st.studentEmail,
        sessionId: st.sessionId,
        isDemo: st.isDemo,
        agentVersionTag: st.agentVersionTag,
        questions: questionsList,
        llamaWeightedScore: llamaSum,
        phiWeightedScore: phiSum,
        gemmaWeightedScore: gemmaSum,
      };
    });

    // 4. Exclude calibration and demo records
    groups = groups.filter((g) => !isCalibrationRecord(g) && !g.isDemo);

    // 5. Apply Agent Version filter based on stored agentVersionTag
    if (selectedVersion !== 'ALL') {
      groups = groups.filter((g) => g.agentVersionTag === selectedVersion);
    }

    // 6. Apply active session filter if specified
    if (activeSessionFilter) {
      const matched = groups.filter((g) => g.sessionId === activeSessionFilter);
      if (matched.length > 0) {
        groups = matched;
      }
    }

    // 7. Sort students alphabetically A-Z
    groups.sort((a, b) =>
      a.studentName.localeCompare(b.studentName, undefined, { sensitivity: 'base' })
    );

    // 8. Apply search filter if query is present
    if (!searchQuery.trim()) return groups;
    const q = searchQuery.toLowerCase();
    return groups.filter(
      (g) =>
        g.studentName.toLowerCase().includes(q) ||
        g.studentEmail.toLowerCase().includes(q) ||
        g.sessionId.toLowerCase().includes(q) ||
        g.questions.some((qRow) => qRow.questionCode.toLowerCase().includes(q))
    );
  }, [evaluations, questions, selectedTestSet, searchQuery, selectedDataset, selectedVersion, activeSessionFilter]);

  const isTestDecimal = React.useMemo(() => {
    return studentGroups.some((g) =>
      g.questions.some(
        (q) =>
          (q.modelA && isDecimalScoringRubric(q.modelA)) ||
          (q.modelB && isDecimalScoringRubric(q.modelB)) ||
          (q.modelC && isDecimalScoringRubric(q.modelC))
      )
    );
  }, [studentGroups]);

  // Deep link automatic scroll & highlight to target student/session
  useEffect(() => {
    if (!loading && (targetStudentId || targetSessionId) && studentGroups.length > 0) {
      const targetGroup = studentGroups.find(
        (g) =>
          (targetSessionId && g.sessionId === targetSessionId) ||
          (targetStudentId && g.studentId === targetStudentId)
      );

      if (targetGroup) {
        setHighlightedStudentId(targetGroup.sessionId || targetGroup.studentId);

        const scrollTimer = setTimeout(() => {
          const container = containerRef.current;
          const element =
            document.getElementById(`student-group-${targetGroup.sessionId}`) ||
            document.getElementById(`student-group-${targetGroup.studentId}`);

          if (container && element) {
            if (studentGroups[0]?.sessionId === targetGroup.sessionId) {
              container.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              const thead = container.querySelector('thead');
              const theadHeight = thead ? thead.offsetHeight : 72;
              const elementRect = element.getBoundingClientRect();
              const containerRect = container.getBoundingClientRect();
              const relativeTop = elementRect.top - containerRect.top;
              const targetScrollTop = container.scrollTop + relativeTop - theadHeight - 4;

              container.scrollTo({
                top: Math.max(0, targetScrollTop),
                behavior: 'smooth',
              });
            }

            container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 150);

        const timer = setTimeout(() => {
          setHighlightedStudentId(null);
        }, 4000);

        return () => {
          clearTimeout(scrollTimer);
          clearTimeout(timer);
        };
      }
    }
  }, [loading, targetStudentId, targetSessionId, studentGroups]);

  const testName =
    selectedTestSet === 'TEST_1'
      ? 'Test 1'
      : selectedTestSet === 'TEST_2'
      ? 'Test 2'
      : 'Test 3';

  const totalQuestionsCount = studentGroups.reduce((acc, g) => acc + g.questions.length, 0);

  return (
    <div className="space-y-4 w-full py-1">
      {/* Header & Controls: Unified and streamlined */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="p-2 rounded-lg bg-indigo-50 text-indigo-700 shrink-0">
            <BarChart3 className="w-5 h-5" />
          </span>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Empirical Multi-LLM Evaluation · Official Student Testing
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Three-Model Legal Assessment Analytics
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Side-by-side legal evaluations across LLAMA 3.2, PHI-4 MINI, and GEMMA 2 with per-student weighted score summaries.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Research Iteration Selector: Iteration 1 (V1) | Iteration 2 (V2) | Iteration 3 (V3) */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            {[
              { id: 'V1', label: 'Iteration 1 (V1)' },
              { id: 'V2', label: 'Iteration 2 (V2)' },
              { id: 'V3', label: 'Iteration 3 (V3)' },
            ].map((it) => (
              <button
                key={it.id}
                onClick={() => {
                  setSelectedVersion(it.id);
                  setSearchParams((prev) => {
                    const p = new URLSearchParams(prev);
                    p.set('version', it.id);
                    return p;
                  });
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  selectedVersion === it.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                {it.label}
              </button>
            ))}
          </div>

          {/* Test Set Selector: Test 1 | Test 2 | Test 3 */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            {[
              { id: 'TEST_1' as const, label: 'Test 1' },
              { id: 'TEST_2' as const, label: 'Test 2' },
              { id: 'TEST_3' as const, label: 'Test 3' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setSelectedTestSet(t.id);
                  setSearchParams((prev) => {
                    const p = new URLSearchParams(prev);
                    p.set('testSet', t.id);
                    return p;
                  });
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  selectedTestSet === t.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Dynamic Evaluator Version Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs bg-slate-100 border border-slate-300 text-slate-700">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              {selectedVersion === 'V2'
                ? 'V2.0 (Lexical, Semantic & Contradiction Pipeline)'
                : selectedVersion === 'V3'
                ? 'V3.0 (Post-Refinement)'
                : 'V1.0 (Official Attorney ARAC Scoring)'}
            </span>
          </div>

          {/* Search bar */}
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search student or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400"
            />
          </div>

          {/* Export to Excel button */}
          <button
            onClick={handleExportExcel}
            disabled={exportingExcel}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-md text-xs font-semibold transition shadow-xs cursor-pointer whitespace-nowrap"
            title={`Export ${testName} Evaluation Matrix to Excel spreadsheet (.xlsx)`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{exportingExcel ? 'Exporting...' : 'Export to Excel'}</span>
          </button>
        </div>
      </div>


      {/* Scoped Session Focus Banner */}
      {activeSessionFilter && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 flex items-center justify-between text-xs text-indigo-900 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="font-extrabold uppercase px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px]">
              Scoped Session
            </span>
            <span>
              Showing exact assessment session: <span className="font-mono font-bold">{activeSessionFilter}</span>
            </span>
          </div>
          <button
            onClick={() => {
              setActiveSessionFilter(null);
              setSearchParams({ testSet: selectedTestSet });
            }}
            className="px-2.5 py-1 bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-300 rounded font-semibold transition"
          >
            Show All Sessions
          </button>
        </div>
      )}

      {/* Main Comparative Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
        {/* Table Sub-header */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between sm:items-center gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-500" />
            <span className="font-bold text-slate-900">
              {`${testName} Evaluation Matrix (${studentGroups.length} Students · ${totalQuestionsCount} Question Rows)`}
            </span>
          </div>
          <span className="text-slate-500 text-[11px]">
            {`Hierarchy: ${testName} → Students A–Z → Questions ${selectedTestSet === 'TEST_1' ? 'Q01–Q15' : 'Q01–Q10'} → Weighted Score (/${selectedTestSet === 'TEST_1' ? '75' : '50'})`}
          </span>
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-400 text-xs">Loading comparison matrix...</div>
        ) : studentGroups.length === 0 ? (
          <div className="p-16 text-center text-slate-500 text-xs space-y-1">
            <p className="text-sm font-bold text-slate-700">
              {selectedVersion === 'V1'
                ? 'No official student evaluations yet'
                : `No official Iteration ${selectedVersion === 'V2' ? '2 (V2)' : '3 (V3)'} evaluations recorded yet.`}
            </p>
            <p className="text-slate-400 mt-1">
              {selectedVersion === 'V1'
                ? `${testName} is reserved for future official student testing.`
                : `Run the official ${selectedVersion} evaluation pipeline to populate this comparison.`}
            </p>
          </div>
        ) : (
          <div ref={containerRef} className="max-h-[78vh] overflow-y-auto relative w-full overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                {/* HEADER ROW 1: Sticky Top 0 */}
                <tr className="sticky top-0 z-30 bg-slate-100 border-b border-slate-400 text-slate-800 font-bold uppercase tracking-wider text-[11px] shadow-xs">
                  <th className="py-2 px-3 border-r border-slate-300 bg-slate-100 sticky left-0 z-40 w-36 sm:w-44">
                    Student Name
                  </th>
                  <th className="py-2 px-2 border-r-2 border-slate-400 bg-slate-100 text-center w-20">
                    Question
                  </th>
                  <th className="py-1.5 px-1 text-center border-r-2 border-slate-400 bg-blue-100 text-blue-950 font-bold" colSpan={7}>
                    <div className="flex items-center justify-center gap-1.5">
                      <span>LLAMA 3.2</span>
                      <span className="text-[9px] font-mono font-medium px-1.5 py-0.5 bg-blue-200/90 text-blue-900 rounded border border-blue-300">
                        {rubricAssignments?.MODEL_A?.version || 'V1.0'}
                      </span>
                    </div>
                  </th>
                  <th className="py-1.5 px-1 text-center border-r-2 border-slate-400 bg-purple-100 text-purple-950 font-bold" colSpan={7}>
                    <div className="flex items-center justify-center gap-1.5">
                      <span>PHI-4 MINI</span>
                      <span className="text-[9px] font-mono font-medium px-1.5 py-0.5 bg-purple-200/90 text-purple-900 rounded border border-purple-300">
                        {rubricAssignments?.MODEL_B?.version || 'V1.0'}
                      </span>
                    </div>
                  </th>
                  <th className="py-1.5 px-1 text-center bg-emerald-100 text-emerald-950 font-bold" colSpan={7}>
                    <div className="flex items-center justify-center gap-1.5">
                      <span>GEMMA 2</span>
                      <span className="text-[9px] font-mono font-medium px-1.5 py-0.5 bg-emerald-200/90 text-emerald-900 rounded border border-emerald-300">
                        {rubricAssignments?.MODEL_C?.version || 'V1.0'}
                      </span>
                    </div>
                  </th>
                </tr>

                {/* HEADER ROW 2: Sticky Top 32px */}
                <tr className="sticky top-[32px] z-30 bg-slate-100 border-b-2 border-slate-400 text-[10px] font-semibold text-slate-600 text-center shadow-xs">
                  <th className="py-1 px-3 bg-slate-100 border-r border-slate-300 sticky left-0 z-40 text-left font-sans text-slate-600">
                    Question Description
                  </th>
                  <th className="py-1 px-2 bg-slate-100 border-r-2 border-slate-400 text-center text-slate-700 font-bold">
                    Code
                  </th>

                  {/* Llama 3.2 Sub-columns */}
                  <th className="py-1 px-1 bg-blue-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Form</div>
                    <div className="text-[8.5px] font-semibold text-blue-700 leading-tight">{isTestDecimal ? '/0.75' : '15%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-blue-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Answer</div>
                    <div className="text-[8.5px] font-semibold text-blue-700 leading-tight">{isTestDecimal ? '/0.75' : '15%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-blue-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Rule</div>
                    <div className="text-[8.5px] font-semibold text-blue-700 leading-tight">{isTestDecimal ? '/1.50' : '30%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-blue-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Application</div>
                    <div className="text-[8.5px] font-semibold text-blue-700 leading-tight">{isTestDecimal ? '/1.50' : '30%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-blue-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Conclusion</div>
                    <div className="text-[8.5px] font-semibold text-blue-700 leading-tight">{isTestDecimal ? '/0.50' : '10%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-blue-100/60 font-bold text-blue-950 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">{isTestDecimal ? 'Weighted Total' : 'Total'}</div>
                    <div className="text-[8.5px] font-semibold text-blue-800 leading-tight">{isTestDecimal ? '(%)' : '/5.00'}</div>
                  </th>
                  <th className="py-1 px-1.5 bg-blue-200/90 font-bold text-blue-950 border-r-2 border-slate-400 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">{isTestDecimal ? 'Final Score' : 'Rounded'}</div>
                    <div className="text-[8.5px] font-semibold text-blue-900 leading-tight">{isTestDecimal ? '/5.00' : '/5'}</div>
                  </th>

                  {/* Phi-4 Mini Sub-columns */}
                  <th className="py-1 px-1 bg-purple-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Form</div>
                    <div className="text-[8.5px] font-semibold text-purple-700 leading-tight">{isTestDecimal ? '/0.75' : '15%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-purple-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Answer</div>
                    <div className="text-[8.5px] font-semibold text-purple-700 leading-tight">{isTestDecimal ? '/0.75' : '15%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-purple-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Rule</div>
                    <div className="text-[8.5px] font-semibold text-purple-700 leading-tight">{isTestDecimal ? '/1.50' : '30%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-purple-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Application</div>
                    <div className="text-[8.5px] font-semibold text-purple-700 leading-tight">{isTestDecimal ? '/1.50' : '30%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-purple-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Conclusion</div>
                    <div className="text-[8.5px] font-semibold text-purple-700 leading-tight">{isTestDecimal ? '/0.50' : '10%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-purple-100/60 font-bold text-purple-950 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">{isTestDecimal ? 'Weighted Total' : 'Total'}</div>
                    <div className="text-[8.5px] font-semibold text-purple-800 leading-tight">{isTestDecimal ? '(%)' : '/5.00'}</div>
                  </th>
                  <th className="py-1 px-1.5 bg-purple-200/90 font-bold text-purple-950 border-r-2 border-slate-400 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">{isTestDecimal ? 'Final Score' : 'Rounded'}</div>
                    <div className="text-[8.5px] font-semibold text-purple-900 leading-tight">{isTestDecimal ? '/5.00' : '/5'}</div>
                  </th>

                  {/* Gemma 2 Sub-columns */}
                  <th className="py-1 px-1 bg-emerald-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Form</div>
                    <div className="text-[8.5px] font-semibold text-emerald-700 leading-tight">{isTestDecimal ? '/0.75' : '15%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-emerald-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Answer</div>
                    <div className="text-[8.5px] font-semibold text-emerald-700 leading-tight">{isTestDecimal ? '/0.75' : '15%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-emerald-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Rule</div>
                    <div className="text-[8.5px] font-semibold text-emerald-700 leading-tight">{isTestDecimal ? '/1.50' : '30%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-emerald-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Application</div>
                    <div className="text-[8.5px] font-semibold text-emerald-700 leading-tight">{isTestDecimal ? '/1.50' : '30%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-emerald-50/80 text-slate-800 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">Conclusion</div>
                    <div className="text-[8.5px] font-semibold text-emerald-700 leading-tight">{isTestDecimal ? '/0.50' : '10%'}</div>
                  </th>
                  <th className="py-1 px-1 bg-emerald-100/60 font-bold text-emerald-950 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">{isTestDecimal ? 'Weighted Total' : 'Total'}</div>
                    <div className="text-[8.5px] font-semibold text-emerald-800 leading-tight">{isTestDecimal ? '(%)' : '/5.00'}</div>
                  </th>
                  <th className="py-1 px-1.5 bg-emerald-200/90 font-bold text-emerald-950 text-center whitespace-nowrap">
                    <div className="font-bold text-[9.5px] leading-tight">{isTestDecimal ? 'Final Score' : 'Rounded'}</div>
                    <div className="text-[8.5px] font-semibold text-emerald-900 leading-tight">{isTestDecimal ? '/5.00' : '/5'}</div>
                  </th>
                </tr>
              </thead>

              <tbody className="font-mono text-[11px]">
                {studentGroups.map((group) => {
                  const isHighlighted =
                    highlightedStudentId === group.sessionId ||
                    highlightedStudentId === group.studentId;

                  return (
                    <React.Fragment key={group.key || `${group.studentId}_${group.sessionId}`}>
                      {/* Student Section Header */}
                      <tr
                        id={`student-group-${group.sessionId || group.studentId}`}
                        className={`border-t-4 border-t-slate-500 border-b-2 border-b-slate-400 transition-colors duration-500 ${
                          isHighlighted ? 'bg-amber-100 ring-2 ring-amber-400' : 'bg-slate-200/90'
                        }`}
                      >
                        <td
                          colSpan={23}
                          className="py-2.5 px-4 font-sans font-bold sticky left-0 z-10 bg-inherit shadow-xs"
                        >
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="text-[10px] uppercase tracking-wider font-extrabold bg-slate-800 text-white px-2 py-0.5 rounded shadow-xs">
                                STUDENT
                              </span>
                              <span className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight">
                                {group.studentName}
                              </span>
                              <span className="text-xs font-normal text-slate-600 font-mono">
                                ({group.studentEmail})
                              </span>
                              {group.sessionId && (
                                <span className="text-[11px] font-mono text-slate-600 bg-white/80 px-2 py-0.5 rounded border border-slate-300">
                                  Session: {group.sessionId.slice(0, 8)}...
                                </span>
                              )}
                              {group.isDemo ? (
                                <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                                  DEMO · Agent Version {group.agentVersionTag}
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  OFFICIAL RETEST · Agent Version {group.agentVersionTag}
                                </span>
                              )}
                            </div>
                            {isHighlighted && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 bg-amber-300 px-2 py-0.5 rounded shadow-xs">
                                <Sparkles className="w-3.5 h-3.5 text-amber-800" />
                                <span>Target Focus</span>
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Student's Question Rows (Q01 to Q10) */}
                      {group.questions.map((row) => {
                        const aScores = computeModelScores(row.modelA);
                        const bScores = computeModelScores(row.modelB);
                        const cScores = computeModelScores(row.modelC);

                        return (
                          <tr key={row.key} className="hover:bg-slate-50/80 transition border-b border-slate-200">
                            <td className="py-1.5 px-2.5 font-sans font-normal text-slate-700 border-r border-slate-200 truncate max-w-[150px] sm:max-w-[200px] xl:max-w-[260px] sticky left-0 z-10 bg-white">
                              <span className="text-[11px] text-slate-700" title={row.questionTitle}>
                                {row.questionTitle || group.studentName}
                              </span>
                            </td>
                            <td className="py-1.5 px-1.5 text-center border-r-2 border-slate-400 font-bold text-slate-800 bg-white text-[10.5px]">
                              {row.questionCode}
                            </td>

                            {/* Llama 3.2: 7 Columns */}
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-blue-50/20 text-[10.5px]">{aScores.form}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-blue-50/20 text-[10.5px]">{aScores.answer}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-blue-50/20 text-[10.5px]">{aScores.rule}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-blue-50/20 text-[10.5px]">{aScores.application}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-blue-50/20 text-[10.5px]">{aScores.conclusion}</td>
                            <td
                              className="py-1.5 px-1 text-center font-medium text-blue-900 bg-blue-50/40 text-[10.5px]"
                              title={`Raw Weighted Percentage: ${aScores.rawPercentage.toFixed(2)}%`}
                            >
                              {aScores.total}
                            </td>
                            <td className="py-1.5 px-1 text-center font-bold text-blue-950 bg-blue-100/70 border-r-2 border-slate-400 text-[10.5px]">
                              {aScores.rounded}
                            </td>

                            {/* Phi-4 Mini: 7 Columns */}
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-purple-50/20 text-[10.5px]">{bScores.form}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-purple-50/20 text-[10.5px]">{bScores.answer}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-purple-50/20 text-[10.5px]">{bScores.rule}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-purple-50/20 text-[10.5px]">{bScores.application}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-purple-50/20 text-[10.5px]">{bScores.conclusion}</td>
                            <td
                              className="py-1.5 px-1 text-center font-medium text-purple-900 bg-purple-50/40 text-[10.5px]"
                              title={`Raw Weighted Percentage: ${bScores.rawPercentage.toFixed(2)}%`}
                            >
                              {bScores.total}
                            </td>
                            <td className="py-1.5 px-1 text-center font-bold text-purple-950 bg-purple-100/70 border-r-2 border-slate-400 text-[10.5px]">
                              {bScores.rounded}
                            </td>

                            {/* Gemma 2: 7 Columns */}
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-emerald-50/20 text-[10.5px]">{cScores.form}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-emerald-50/20 text-[10.5px]">{cScores.answer}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-emerald-50/20 text-[10.5px]">{cScores.rule}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-emerald-50/20 text-[10.5px]">{cScores.application}</td>
                            <td className="py-1.5 px-0.5 sm:px-1 text-center text-slate-700 bg-emerald-50/20 text-[10.5px]">{cScores.conclusion}</td>
                            <td
                              className="py-1.5 px-1 text-center font-medium text-emerald-900 bg-emerald-50/40 text-[10.5px]"
                              title={`Raw Weighted Percentage: ${cScores.rawPercentage.toFixed(2)}%`}
                            >
                              {cScores.total}
                            </td>
                            <td className="py-1.5 px-1 text-center font-bold text-emerald-950 bg-emerald-100/70 text-[10.5px]">
                              {cScores.rounded}
                            </td>
                          </tr>
                        );
                      })}

                      {/* Student's Weighted Score Row (immediately after Q15 for Test 1, or Q10) */}
                      {(() => {
                        const isTest1 = selectedTestSet === 'TEST_1' || group.questions.length === 15;
                        const isGroupDecimal = group.questions.some(
                          (q) =>
                            (q.modelA && isDecimalScoringRubric(q.modelA)) ||
                            (q.modelB && isDecimalScoringRubric(q.modelB)) ||
                            (q.modelC && isDecimalScoringRubric(q.modelC))
                        );
                        const maxWeightedScore = isGroupDecimal
                          ? (isTest1 ? '75.00' : (group.questions.length * 5).toFixed(2))
                          : (isTest1 ? 75 : (group.questions.length > 0 ? group.questions.length * 5 : 50));
                        const sumLabel = isTest1 ? '(SUM OF Q01-Q15)' : '(SUM OF Q01-Q10)';

                        return (
                          <tr className="bg-slate-100 font-bold border-t-2 border-t-slate-400 border-b-4 border-b-slate-500 text-[11px]">
                            <td
                              colSpan={2}
                              className="py-2.5 px-3 font-sans uppercase text-slate-900 border-r-2 border-slate-400 sticky left-0 z-10 bg-slate-100 shadow-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-extrabold text-xs tracking-tight text-slate-900">Weighted Score</span>
                                <span className="text-[10px] text-slate-500 font-semibold font-sans">
                                  {sumLabel}
                                </span>
                              </div>
                            </td>

                            {/* Llama 3.2 Weighted Score */}
                            <td colSpan={6} className="bg-blue-50/40 border-r border-blue-200"></td>
                            <td className="py-2 px-1 text-center bg-blue-200/90 text-blue-950 font-extrabold border-r-2 border-slate-400 text-xs">
                              {isGroupDecimal ? Number(group.llamaWeightedScore).toFixed(2) : group.llamaWeightedScore}/{maxWeightedScore}
                            </td>

                            {/* Phi-4 Mini Weighted Score */}
                            <td colSpan={6} className="bg-purple-50/40 border-r border-purple-200"></td>
                            <td className="py-2 px-1 text-center bg-purple-200/90 text-purple-950 font-extrabold border-r-2 border-slate-400 text-xs">
                              {isGroupDecimal ? Number(group.phiWeightedScore).toFixed(2) : group.phiWeightedScore}/{maxWeightedScore}
                            </td>

                            {/* Gemma 2 Weighted Score */}
                            <td colSpan={6} className="bg-emerald-50/40 border-r border-emerald-200"></td>
                            <td className="py-2 px-1 text-center bg-emerald-200/90 text-emerald-950 font-extrabold text-xs">
                              {isGroupDecimal ? Number(group.gemmaWeightedScore).toFixed(2) : group.gemmaWeightedScore}/{maxWeightedScore}
                            </td>
                          </tr>
                        );
                      })()}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
