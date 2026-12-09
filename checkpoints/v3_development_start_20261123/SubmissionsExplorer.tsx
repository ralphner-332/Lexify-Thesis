import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { AdminEvaluation, SystemSettings } from '../../types';
import { percentageToCustomFivePoint, isDecimalScoringRubric } from '../../utils/scoring';
import {
  Search,
  ArrowRight,
  Eye,
  CheckCircle,
  ExternalLink,
  Layers,
  X,
  AlertTriangle,
  Loader2,
  Download,
  FileText,
} from 'lucide-react';

interface SubmissionGroup {
  sessionId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  submittedAt: string;
  evaluations: AdminEvaluation[];
}

/**
 * Validates whether an evaluation record belongs to a verified official student submission.
 * Strictly excludes:
 * - PRELIMINARY_CALIBRATION, DEMO_TESTING, PRELIMINARY_TESTING
 * - DEMO sessions (isDemo: true)
 * - TEST_0, testNumber = 0
 * - V0 preliminary research version
 * - Non-student answer sources (ATTORNEY_REFERENCE, DEMO_STUDENT, TESTING_PARTICIPANT)
 * - Technical testing sessions
 */
export const isOfficialStudentSubmission = (item: {
  datasetType?: string | null;
  answerSource?: string | null;
  testSet?: string | null;
  testNumber?: number | null;
  researchVersion?: string | null;
  isDemo?: boolean | null;
}): boolean => {
  // 1. Exclude demo records (do NOT assume isDemo === false alone makes it official)
  if (item.isDemo) return false;

  // 2. Exclude preliminary calibration, demo, or preliminary testing
  const dt = (item.datasetType || '').toUpperCase();
  if (
    !dt ||
    dt.includes('CALIBRATION') ||
    dt.includes('DEMO') ||
    dt.includes('PRELIMINARY') ||
    (dt !== 'OFFICIAL_STUDENT_EVALUATION' && dt !== 'OFFICIAL_STUDENT_RETEST')
  ) {
    return false;
  }

  // 3. Exclude non-student answer sources
  const as = (item.answerSource || '').toUpperCase();
  if (
    !as ||
    as.includes('ATTORNEY') ||
    as.includes('DEMO') ||
    as.includes('PARTICIPANT') ||
    as !== 'STUDENT_SUBMISSION'
  ) {
    return false;
  }

  // 4. Exclude Test 0 or testNumber = 0
  if (item.testSet === 'TEST_0' || item.testNumber === 0) {
    return false;
  }

  // 5. Exclude preliminary evaluator version V0
  const rv = (item.researchVersion || '').toUpperCase();
  if (rv === 'V0') {
    return false;
  }

  // 6. Test sets must be reserved official student test sets (TEST_1, TEST_2, TEST_3)
  if (item.testSet && !['TEST_1', 'TEST_2', 'TEST_3'].includes(item.testSet)) {
    return false;
  }

  return true;
};

export const SubmissionsExplorer: React.FC = () => {
  const navigate = useNavigate();
  const [evaluations, setEvaluations] = useState<AdminEvaluation[]>([]);
  const [settings, setSettings] = useState<SystemSettings>({
    studentDisplayModel: 'MODEL_A',
    accuracyLevel: 'STANDARD',
  });
  const [loading, setLoading] = useState(true);
  const [selectedIteration, setSelectedIteration] = useState<'V1' | 'V2' | 'V3'>('V1');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionGroup | null>(null);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);

  // Export Student Answers to PDF state
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportTestSet, setExportTestSet] = useState<'TEST_1' | 'TEST_2'>('TEST_1');
  const [exportScope, setExportScope] = useState<'ALL' | 'SINGLE'>('ALL');
  const [exportStudentId, setExportStudentId] = useState<string>('');
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [evalRes, settingsRes] = await Promise.all([
        api.evaluations.getAdminList({ dataset: 'RESEARCH', limit: 2000 }),
        api.models.getSettings(),
      ]);
      const rawEvals = evalRes.data?.evaluations || [];
      const officialEvals = rawEvals.filter((e) => isOfficialStudentSubmission(e));
      setEvaluations(officialEvals);
      if (settingsRes.data) {
        setSettings(settingsRes.data);
      }
    } catch (err) {
      console.error('Failed to load submissions:', err);
    } finally {
      setLoading(false);
    }
  }

  // Group by session for the selected research iteration
  const sessionGroups: SubmissionGroup[] = React.useMemo(() => {
    // 1. Partition evaluations strictly by selectedIteration to avoid cross-iteration collision
    const filteredEvals = evaluations.filter((e) => {
      if (!isOfficialStudentSubmission(e)) return false;
      const v = (e.researchVersion || 'V1').toUpperCase();
      if (selectedIteration === 'V1') {
        return (v === 'V1' || v === 'V1.0' || v === 'V1.0_RETEST') && !e.isSuperseded;
      }
      if (selectedIteration === 'V2') {
        return (v === 'V2' || v === 'V2.0') && !e.isSuperseded;
      }
      if (selectedIteration === 'V3') {
        return (v === 'V3' || v === 'V3.0') && !e.isSuperseded;
      }
      return false;
    });

    const map = new Map<string, {
      group: SubmissionGroup;
      evals: AdminEvaluation[];
    }>();

    filteredEvals.forEach((e) => {
      if (!map.has(e.sessionId)) {
        map.set(e.sessionId, {
          group: {
            sessionId: e.sessionId,
            studentId: e.studentId,
            studentName: e.studentName || 'Student',
            studentEmail: e.studentEmail || 'student@example.com',
            submittedAt: e.createdAt,
            evaluations: [],
          },
          evals: [],
        });
      }
      map.get(e.sessionId)!.evals.push(e);
    });

    const groups: SubmissionGroup[] = [];
    map.forEach(({ group, evals }) => {
      // Prioritize retest evaluations over historical uncalibrated evaluations
      const retests = evals.filter((e) => (e.datasetType || '').toUpperCase() === 'OFFICIAL_STUDENT_RETEST');
      const targetEvals = retests.length > 0 ? retests : evals;
      // Deduplicate by questionId and modelSlot keeping the latest evaluation
      const sortedEvals = [...targetEvals].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const deduplicated: AdminEvaluation[] = [];
      const seenSlots = new Set<string>();
      for (const ev of sortedEvals) {
        const key = `${ev.questionId}_${ev.modelSlot || 'MODEL_A'}`;
        if (!seenSlots.has(key)) {
          seenSlots.add(key);
          deduplicated.push(ev);
        }
      }
      group.evaluations = deduplicated;
      groups.push(group);
    });

    return groups
      .filter((group) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          group.studentName.toLowerCase().includes(q) ||
          group.studentEmail.toLowerCase().includes(q) ||
          group.sessionId.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const nameCmp = a.studentName.localeCompare(b.studentName, undefined, { sensitivity: 'base' });
        if (nameCmp !== 0) return nameCmp;
        return a.studentEmail.localeCompare(b.studentEmail, undefined, { sensitivity: 'base' });
      });
  }, [evaluations, selectedIteration, searchQuery]);

  // Unique original students for individual export dropdown
  const originalStudents = React.useMemo(() => {
    const map = new Map<string, { id: string; name: string; email: string }>();
    sessionGroups.forEach((g) => {
      if (!map.has(g.studentId)) {
        map.set(g.studentId, { id: g.studentId, name: g.studentName, email: g.studentEmail });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [sessionGroups]);

  const handleDownloadPdf = async (testSet: 'TEST_1' | 'TEST_2', studentId?: string, sessionId?: string) => {
    if (sessionGroups.length === 0) {
      alert('No official student submissions available to export.');
      return;
    }
    try {
      setExportingPdf(true);
      const blob = await api.exports.getStudentAnswersPDF({
        testSet,
        studentId: studentId || undefined,
        sessionId: sessionId || undefined,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const studentSuffix = studentId
        ? `_STUDENT_${studentId.slice(0, 8)}`
        : sessionId
        ? `_SESSION_${sessionId.slice(0, 8)}`
        : '_ALL_STUDENTS';
      link.download = `Lexify_STUDENT_ANSWERS_${testSet}${studentSuffix}_${new Date().toISOString().slice(0, 10)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      setExportModalOpen(false);
    } catch (err: any) {
      alert('Failed to export student answers PDF: ' + (err.message || 'Unknown error'));
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportSingle = async (sub: SubmissionGroup) => {
    const testSet =
      sub.evaluations[0]?.questionSnapshot?.testSet ||
      (sub.evaluations[0]?.questionSnapshot?.code?.startsWith('TEST2')
        ? 'TEST_2'
        : 'TEST_1');
    await handleDownloadPdf(testSet as 'TEST_1' | 'TEST_2', sub.studentId, sub.sessionId);
  };

  const openInspect = (sub: SubmissionGroup) => {
    setSelectedSubmission(sub);
    setInspectModalOpen(true);
  };

  const displaySlot = settings.studentDisplayModel || 'MODEL_A';

  return (
    <div className="space-y-6 max-w-6xl mx-auto py-2">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 font-medium mb-1">
            Student Assessment Sessions · Submissions Management
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Student Submissions
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review completed student assessment submissions and inspect student-facing evaluation results.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search student or session..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (sessionGroups.length === 0) {
                alert('No official student submissions available to export.');
                return;
              }
              setExportModalOpen(true);
            }}
            disabled={sessionGroups.length === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold text-xs transition shadow-xs ${
              sessionGroups.length === 0
                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
            }`}
            title={
              sessionGroups.length === 0
                ? 'No official student submissions available to export.'
                : 'Export original student answers for TEST 1 and TEST 2 to PDF'
            }
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Student Answers to PDF</span>
          </button>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* Research Iteration Selector Tabs */}
        <div className="p-3 border-b border-slate-200 bg-slate-100/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Research Iteration:</span>
            <div className="inline-flex rounded-md shadow-xs bg-white p-0.5 border border-slate-200">
              {(['V1', 'V2', 'V3'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelectedIteration(v)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition cursor-pointer ${
                    selectedIteration === v
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {v === 'V1' ? 'Iteration 1 (V1)' : v === 'V2' ? 'Iteration 2 (V2)' : 'Iteration 3 (V3)'}
                </button>
              ))}
            </div>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Active Dataset:{' '}
            <span className="font-semibold text-slate-800">
              {selectedIteration === 'V1'
                ? 'Official V1 Baseline (315 Evaluations)'
                : selectedIteration === 'V2'
                ? 'Official V2 Refined (Ready for Execution)'
                : 'Official V3 Post-Refinement'}
            </span>
          </div>
        </div>

        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center text-xs">
          <span className="font-bold text-slate-900">
            Recorded Submissions ({sessionGroups.length})
          </span>
          <span className="text-slate-500 text-[11px]">
            Student-Facing Display Model: <span className="font-bold text-slate-800">{displaySlot}</span>
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading submissions...</div>
        ) : sessionGroups.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs space-y-1">
            <p className="font-semibold text-slate-700 text-sm">
              {selectedIteration === 'V1'
                ? 'No official student submissions yet.'
                : selectedIteration === 'V2'
                ? 'No official Iteration 2 (V2) evaluations recorded yet.'
                : 'No official Iteration 3 (V3) evaluations recorded yet.'}
            </p>
            <p className="text-slate-500">
              {selectedIteration === 'V1'
                ? 'Student submissions will appear here once official testing begins.'
                : `Run the official ${selectedIteration} evaluation pipeline to populate student evaluations.`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Session Reference</th>
                  <th className="py-3 px-4">Completion</th>
                  <th className="py-3 px-4">Display Score ({displaySlot})</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessionGroups.map((sub) => {
                  // Get questions evaluated under the student display model slot
                  const displayEvals = sub.evaluations.filter(
                    (e) => e.modelSlot === displaySlot || (!e.modelSlot && displaySlot === 'MODEL_A')
                  );
                  const uniqueQuestionsCount = new Set(sub.evaluations.map((e) => e.questionId)).size;
                  const isSubDecimal = displayEvals.some((e: any) => isDecimalScoringRubric(e));

                  // Overall Assessment Score = SUM of final question grades
                  const totalOverallScore = displayEvals.reduce(
                    (sum, e) => {
                      if (isSubDecimal) {
                        const s = e.finalScore ?? (e.numericalScore !== undefined && e.numericalScore <= 5 ? e.numericalScore : (e.numericalScore ? (e.numericalScore / 100) * 5 : 0));
                        return sum + Number(s);
                      }
                      return (
                        sum +
                        (e.roundedScore !== undefined
                          ? e.roundedScore
                          : percentageToCustomFivePoint(e.numericalScore ?? 0))
                      );
                    },
                    0
                  );

                  return (
                    <tr key={sub.sessionId} className="hover:bg-slate-50/60 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{sub.studentName}</div>
                        <div className="text-slate-400 font-mono text-[11px]">{sub.studentEmail}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-slate-700 text-[11px] block">
                          {sub.sessionId.slice(0, 13)}...
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(sub.submittedAt).toLocaleDateString()} {new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 font-mono font-medium text-slate-800">
                          <Layers className="w-3 h-3 text-slate-400" />
                          {uniqueQuestionsCount} Questions Evaluated
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          3 Model Evaluations per Q ({sub.evaluations.length} total)
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-baseline gap-1 font-mono">
                          <span className="text-base font-bold text-slate-900">
                            {isSubDecimal ? totalOverallScore.toFixed(2) : totalOverallScore}
                          </span>
                          <span className="text-xs text-slate-400">
                            / {isSubDecimal
                              ? (uniqueQuestionsCount === 15 ? '75.00' : (uniqueQuestionsCount * 5).toFixed(2))
                              : (uniqueQuestionsCount > 0 ? uniqueQuestionsCount * 5 : 50)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          Submitted
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right space-x-2 whitespace-nowrap">
                        {sub.evaluations[0]?.isDemo && (
                          <span className="inline-flex items-center text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                            Demo Session
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleExportSingle(sub)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md font-medium text-[11px] transition shadow-xs"
                          title="Export this student's original submitted answers to PDF"
                        >
                          <FileText className="w-3 h-3 text-indigo-600" />
                          <span>PDF</span>
                        </button>

                        <button
                          onClick={() => openInspect(sub)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md font-medium text-[11px] transition"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Inspect</span>
                        </button>
                        <button
                          onClick={() => {
                            const testSet =
                              sub.evaluations[0]?.questionSnapshot?.testSet ||
                              (sub.evaluations[0]?.questionSnapshot?.code?.startsWith('TEST2')
                                ? 'TEST_2'
                                : sub.evaluations[0]?.questionSnapshot?.code?.startsWith('TEST3')
                                ? 'TEST_3'
                                : sub.evaluations[0]?.questionSnapshot?.code?.startsWith('TEST4')
                                ? 'TEST_4'
                                : 'TEST_1');
                            navigate(
                              `/admin/comparisons?studentId=${encodeURIComponent(sub.studentId)}&sessionId=${encodeURIComponent(sub.sessionId)}&testSet=${testSet}`
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md font-medium text-[11px] transition"
                          title="View three-model comparative matrix"
                        >
                          <span>Compare 3 Models</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect Submission Modal */}
      {inspectModalOpen && selectedSubmission && (() => {
        const displayEvals = selectedSubmission.evaluations.filter(
          (e) => e.modelSlot === displaySlot || (!e.modelSlot && displaySlot === 'MODEL_A')
        );
        const isModalDecimal = displayEvals.some((e: any) => isDecimalScoringRubric(e));
        const modalOverallScore = displayEvals.reduce(
          (sum, e) => {
            if (isModalDecimal) {
              const s = e.finalScore ?? (e.numericalScore !== undefined && e.numericalScore <= 5 ? e.numericalScore : (e.numericalScore ? (e.numericalScore / 100) * 5 : 0));
              return sum + Number(s);
            }
            return (
              sum +
              (e.roundedScore !== undefined
                ? e.roundedScore
                : percentageToCustomFivePoint(e.numericalScore ?? 0))
            );
          },
          0
        );

        // Sort questions deterministically Q01 -> Q10
        const sortedQuestionIds = Array.from(new Set(selectedSubmission.evaluations.map((e) => e.questionId))).sort((a, b) => {
          const evalA = selectedSubmission.evaluations.find((e) => e.questionId === a);
          const evalB = selectedSubmission.evaluations.find((e) => e.questionId === b);
          const codeA = evalA?.questionSnapshot?.code || '';
          const codeB = evalB?.questionSnapshot?.code || '';
          return codeA.localeCompare(codeB, undefined, { numeric: true });
        });

        return (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 border border-slate-200 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500 uppercase">Submission Details</span>
                    <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      Session: {selectedSubmission.sessionId.slice(0, 12)}...
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900 mt-1">
                    {selectedSubmission.studentName} ({selectedSubmission.studentEmail})
                  </h3>
                </div>

                <div className="flex items-center gap-5">
                  <div className="text-right bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-md">
                    <div className="text-[10px] uppercase font-bold text-slate-500">
                      Overall Score ({displaySlot})
                    </div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {isModalDecimal ? modalOverallScore.toFixed(2) : modalOverallScore}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        / {isModalDecimal ? (sortedQuestionIds.length === 15 ? '75.00' : (sortedQuestionIds.length * 5).toFixed(2)) : (sortedQuestionIds.length === 15 ? 75 : 50)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExportSingle(selectedSubmission)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition shadow-xs"
                    title="Export this student's answers to PDF"
                  >
                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Export PDF</span>
                  </button>

                  <button
                    onClick={() => setInspectModalOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Questions Evaluated in this Session */}
              <div className="space-y-4">
                {sortedQuestionIds.map((qId, idx) => {
                  const qEvals = selectedSubmission.evaluations.filter((e) => e.questionId === qId);
                  const displayEval = qEvals.find((e) => e.modelSlot === displaySlot) || qEvals[0];
                  const qSnap = displayEval?.questionSnapshot || {};
                  const criteria = displayEval?.criterionScores || [];
                  const isEvalDecimal = isDecimalScoringRubric(displayEval);
                  const questionGrade = isEvalDecimal
                    ? Number(displayEval?.finalScore ?? (displayEval?.numericalScore !== undefined && displayEval.numericalScore <= 5 ? displayEval.numericalScore : ((displayEval?.numericalScore || 0) / 100) * 5)).toFixed(2)
                    : (displayEval?.roundedScore !== undefined
                        ? displayEval.roundedScore
                        : percentageToCustomFivePoint(displayEval?.numericalScore || 0));
                  const questionPct = isEvalDecimal
                    ? Number(((Number(questionGrade) / 5) * 100)).toFixed(2)
                    : (displayEval?.numericalScore || 0);

                  return (
                    <div key={qId} className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                        <div>
                          <span className="font-mono font-bold text-xs bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded mr-2">
                            {qSnap.code || `Q${idx + 1}`}
                          </span>
                          <span className="font-bold text-slate-900 text-xs">
                            {qSnap.title || 'Commercial Law Assessment Scenario'}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-mono">
                          <span>
                            Score ({displaySlot}): <strong className="text-slate-900">{questionGrade} / {isEvalDecimal ? '5.00' : '5'}</strong> ({questionPct}%)
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                          Student Written Essay:
                        </span>
                        <div className="p-3 bg-white border border-slate-200 rounded-md font-serif text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                          {displayEval?.studentAnswer || 'No response recorded.'}
                        </div>
                      </div>

                      {/* Criteria breakdown */}
                      {criteria.length > 0 && (
                        <div className="grid grid-cols-5 gap-2 pt-1 text-xs">
                          {criteria.map((c: any, i: number) => (
                            <div key={i} className="p-2 bg-white border border-slate-200 rounded text-center">
                              <div className="text-[10px] text-slate-500 font-bold uppercase">{c.criterionName}</div>
                              <div className="font-mono font-bold text-slate-900 mt-0.5">
                                {isEvalDecimal ? Number(c.score).toFixed(2) : c.score} / {isEvalDecimal ? Number(c.maxPoints).toFixed(2) : c.maxPoints}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                          Evaluation Rationale ({displaySlot}):
                        </span>
                        <div className="p-3 bg-white border border-slate-200 rounded-md text-xs text-slate-700 leading-relaxed font-serif">
                          {displayEval?.scoringBasis}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                <button
                  onClick={() => {
                    setInspectModalOpen(false);
                    navigate(`/admin/comparisons?sessionId=${selectedSubmission.sessionId}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium"
                >
                  <span>Open in Model Comparison</span>
                  <ExternalLink className="w-3 h-3" />
                </button>

                <button
                  onClick={() => setInspectModalOpen(false)}
                  className="px-4 py-1.5 bg-slate-900 text-white rounded-md text-xs font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Export Student Answers to PDF Modal */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Export Student Answers to PDF
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Generate clean, uncorrected student submission records for thesis review
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition p-1 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Disclaimer Callout Box */}
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs space-y-1">
              <div className="font-bold text-red-900 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 flex-shrink-0" />
                <span>MOCKUP / SIMULATED DATA — NOT ACTUAL STUDENT RESEARCH RESPONSES</span>
              </div>
              <p className="text-[11px] text-red-700 leading-relaxed">
                Exports strictly display students' exact submitted answers alongside frozen question snapshots. AI grades, criterion rubric scores, AI feedback, model identities, and reference answers are excluded.
              </p>
            </div>

            {/* Test Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                1. Select Question Test Set
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setExportTestSet('TEST_1')}
                  className={`p-3 rounded-lg border text-left font-medium transition ${
                    exportTestSet === 'TEST_1'
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-900 ring-1 ring-indigo-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs">TEST 1</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Formation & General Provisions</div>
                  <div className="text-[10px] text-indigo-600 font-semibold mt-1">Questions Q01–Q15</div>
                </button>

                <button
                  type="button"
                  onClick={() => setExportTestSet('TEST_2')}
                  className={`p-3 rounded-lg border text-left font-medium transition ${
                    exportTestSet === 'TEST_2'
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-900 ring-1 ring-indigo-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs">TEST 2</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Obligations & Relations</div>
                  <div className="text-[10px] text-indigo-600 font-semibold mt-1">Questions Q11–Q20</div>
                </button>
              </div>
            </div>

            {/* Export Scope Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                2. Export Scope
              </label>
              <div className="space-y-2 text-xs">
                <label className="flex items-start gap-2.5 p-2.5 border rounded-lg cursor-pointer transition hover:bg-slate-50">
                  <input
                    type="radio"
                    name="exportScope"
                    checked={exportScope === 'ALL'}
                    onChange={() => setExportScope('ALL')}
                    className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="font-bold text-slate-800">All Students (Bulk PDF)</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Export all original student submissions in one grouped document, ordered by participant.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-2.5 border rounded-lg cursor-pointer transition hover:bg-slate-50">
                  <input
                    type="radio"
                    name="exportScope"
                    checked={exportScope === 'SINGLE'}
                    onChange={() => {
                      setExportScope('SINGLE');
                      if (!exportStudentId && originalStudents.length > 0) {
                        setExportStudentId(originalStudents[0].id);
                      }
                    }}
                    className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-slate-800">Individual Student</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Export an individual student's answers for the selected test.
                    </p>
                    {exportScope === 'SINGLE' && (
                      <div className="mt-2.5">
                        <select
                          value={exportStudentId}
                          onChange={(e) => setExportStudentId(e.target.value)}
                          className="w-full text-xs border border-slate-300 rounded-md p-1.5 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 font-medium"
                        >
                          {originalStudents.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name} ({st.email})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </label>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                disabled={exportingPdf}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownloadPdf(
                    exportTestSet,
                    exportScope === 'SINGLE' ? exportStudentId : undefined
                  )
                }
                disabled={exportingPdf || (exportScope === 'SINGLE' && !exportStudentId)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-md shadow-xs transition"
              >
                {exportingPdf ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
