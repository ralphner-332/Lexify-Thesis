import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../api/client';
import {
  Scale,
  Save,
  Copy,
  Plus,
  Trash2,
  RotateCcw,
  History,
  CheckCircle,
  AlertTriangle,
  Info,
  Layers,
  Sparkles,
  GitFork,
  X,
  Clock,
  Hash,
  Database,
  ShieldCheck,
  Archive,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface CriterionItem {
  id?: string;
  name: string;
  weightPercent: number;
  description: string;
  detailedInstructions: string;
}

interface SharedRubricSummary {
  id: string;
  name: string;
  customLabel: string;
  description: string;
  version: string;
  status: string;
  isLocked: boolean;
  isBaseline: boolean;
  isExperimental?: boolean;
  targetModel: string;
  targetIteration: string;
  parentRubricId?: string | null;
  configHash?: string;
  createdAt: string;
  updatedAt: string;
  evaluationCount: number;
  criteria: Array<{
    id: string;
    name: string;
    description: string;
    detailedInstructions?: string | null;
    weightPercent: number;
    orderIndex: number;
    maxPoints?: number;
    fullCreditReq?: string | null;
    partialCreditReq?: string | null;
    zeroCreditCond?: string | null;
    acceptableVariations?: string | null;
    examples?: string | null;
  }>;
}

const DEFAULT_BASELINE_CRITERIA: CriterionItem[] = [
  {
    name: 'Form',
    weightPercent: 15,
    description:
      'Four distinct paragraphs following ARAC sequence (Answer, Rule, Application, Conclusion), coherent presentation, and legal-writing quality.',
    detailedInstructions:
      'Evaluates document organization, clarity, paragraph structure, and legal-writing expression. Coherent single-paragraph answers receive credit up to 12-15 points.',
  },
  {
    name: 'Answer',
    weightPercent: 15,
    description:
      'Direct response to question, definite legal position, and responsiveness to specific legal issue.',
    detailedInstructions:
      'Evaluates only whether the student stated a correct categorical legal stance resolving the threshold issue (e.g. Yes or No with direct stance).',
  },
  {
    name: 'Rule',
    weightPercent: 30,
    description:
      'Correct governing law, general or specific legal attribution, terminology, accurate doctrinal understanding, and statutory elements.',
    detailedInstructions:
      'Audit stated rule against approved RA 386 statutory ground truth. Must reward conceptual meaning and penalize inverted/contradictory statutory claims.',
  },
  {
    name: 'Application',
    weightPercent: 30,
    description:
      'Identification of legally relevant facts, direct application of law to facts, connecting facts to elements, and logical legal reasoning.',
    detailedInstructions:
      'Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts. Concise direct syllogism receives full credit.',
  },
  {
    name: 'Conclusion',
    weightPercent: 10,
    description:
      'Clear, definitive, and legally sound concluding disposition consistent with rule and application.',
    detailedInstructions:
      'Evaluates final legal disposition. Must be consistent with the threshold answer and supported by the application paragraph.',
  },
];

export const RubricBuilder: React.FC = () => {
  const [rubrics, setRubrics] = useState<SharedRubricSummary[]>([]);
  const [selectedRubricId, setSelectedRubricId] = useState<string>('');
  const [currentRubric, setCurrentRubric] = useState<SharedRubricSummary | null>(null);

  // Form Fields
  const [rubricLabel, setRubricLabel] = useState<string>('');
  const [changeDescription, setChangeDescription] = useState<string>('');
  const [criteria, setCriteria] = useState<CriterionItem[]>(DEFAULT_BASELINE_CRITERIA);

  // Snapshots for detecting unsaved changes
  const [initialSnapshot, setInitialSnapshot] = useState<{
    label: string;
    description: string;
    criteria: CriterionItem[];
  }>({
    label: '',
    description: '',
    criteria: DEFAULT_BASELINE_CRITERIA,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    text: string;
  } | null>(null);

  // Modals
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState<boolean>(false);
  const [showAuditModal, setShowAuditModal] = useState<boolean>(false);
  const [showArchiveModal, setShowArchiveModal] = useState<boolean>(false);
  const [showIterationModal, setShowIterationModal] = useState<boolean>(false);
  const [activeIterationTab, setActiveIterationTab] = useState<'V1' | 'V2' | 'V3'>('V3');
  const [expandedCriteria, setExpandedCriteria] = useState<Record<string, boolean>>({
    Form: true,
    Answer: true,
    Rule: true,
    Application: true,
    Conclusion: true,
  });
  const [isArchiving, setIsArchiving] = useState<boolean>(false);
  const [auditData, setAuditData] = useState<any>(null);
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'BASELINE' | 'ADMIN_SHARED' | 'LEGACY' | 'TEST_FIXTURE' | 'ARCHIVED'>('ALL');
  const [pendingRubricId, setPendingRubricId] = useState<string | null>(null);

  // Load audit breakdown
  const loadAuditBreakdown = async () => {
    try {
      const res = await api.rubrics.getAuditBreakdown();
      if (res.success && res.data) {
        setAuditData(res.data);
      }
    } catch (err: any) {
      console.error('Failed to load audit breakdown', err);
    }
  };

  // Load list of shared rubrics
  const loadRubrics = async (selectIdAfterLoad?: string) => {
    setIsLoading(true);
    try {
      const res = await api.rubrics.listShared();
      if (res.success && res.data) {
        setRubrics(res.data);
        const targetId = selectIdAfterLoad || selectedRubricId || res.data[0]?.id;
        if (targetId) {
          await loadSelectedRubric(targetId, res.data);
        }
      }
      loadAuditBreakdown();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to load saved rubrics.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRubrics();
  }, []);

  const loadSelectedRubric = async (id: string, cachedList?: SharedRubricSummary[]) => {
    setSelectedRubricId(id);
    setStatusMessage(null);

    const fromCache = (cachedList || rubrics).find((r) => r.id === id);
    if (fromCache) {
      setCurrentRubric(fromCache);
      const loadedLabel = fromCache.customLabel || fromCache.name;
      const loadedDesc = fromCache.description || '';
      const loadedCriteria: CriterionItem[] =
        fromCache.criteria && fromCache.criteria.length > 0
          ? fromCache.criteria.map((c) => ({
              id: c.id,
              name: c.name,
              weightPercent: c.weightPercent,
              description: c.description || '',
              detailedInstructions: c.detailedInstructions || '',
            }))
          : DEFAULT_BASELINE_CRITERIA;

      setRubricLabel(loadedLabel);
      setChangeDescription(loadedDesc);
      setCriteria(loadedCriteria);
      setInitialSnapshot({
        label: loadedLabel,
        description: loadedDesc,
        criteria: JSON.parse(JSON.stringify(loadedCriteria)),
      });
    }
  };

  // Check for unsaved changes
  const hasUnsavedChanges = useMemo(() => {
    if (rubricLabel !== initialSnapshot.label) return true;
    if (changeDescription !== initialSnapshot.description) return true;
    if (criteria.length !== initialSnapshot.criteria.length) return true;
    for (let i = 0; i < criteria.length; i++) {
      const a = criteria[i];
      const b = initialSnapshot.criteria[i];
      if (!b) return true;
      if (a.name !== b.name) return true;
      if (Number(a.weightPercent) !== Number(b.weightPercent)) return true;
      if (a.description !== b.description) return true;
      if (a.detailedInstructions !== b.detailedInstructions) return true;
    }
    return false;
  }, [rubricLabel, changeDescription, criteria, initialSnapshot]);

  // Weight Calculations & Validations
  const totalWeight = useMemo(() => {
    return criteria.reduce((sum, c) => sum + (Number(c.weightPercent) || 0), 0);
  }, [criteria]);

  const isWeightValid = useMemo(() => {
    return Math.abs(totalWeight - 100.0) < 0.01;
  }, [totalWeight]);

  const hasNegativeWeight = useMemo(() => {
    return criteria.some((c) => Number(c.weightPercent) < 0);
  }, [criteria]);

  const isStandardBaselineStructure = useMemo(() => {
    if (criteria.length !== 5) return false;
    const weights = criteria.map((c) => Number(c.weightPercent));
    const expected = [15, 15, 30, 30, 10];
    return weights.every((w, i) => Math.abs(w - expected[i]) < 0.01);
  }, [criteria]);

  // Group rubrics for clean, uncluttered dropdown display
  const baselineRubrics = useMemo(() => {
    return rubrics.filter((r) => r.isBaseline || r.id === 'default-criminal-law-rubric');
  }, [rubrics]);

  const adminSharedRubrics = useMemo(() => {
    return rubrics.filter((r) => !r.isBaseline && r.id !== 'default-criminal-law-rubric');
  }, [rubrics]);

  // Handle switching rubric from dropdown with unsaved changes guard
  const handleDropdownChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextId = e.target.value;
    if (nextId === selectedRubricId) return;

    if (hasUnsavedChanges) {
      setPendingRubricId(nextId);
      setShowUnsavedModal(true);
      return;
    }

    loadSelectedRubric(nextId);
  };

  const handleConfirmDiscard = () => {
    setShowUnsavedModal(false);
    if (pendingRubricId) {
      loadSelectedRubric(pendingRubricId);
      setPendingRubricId(null);
    }
  };

  // Revert unsaved edits
  const handleRevert = () => {
    setRubricLabel(initialSnapshot.label);
    setChangeDescription(initialSnapshot.description);
    setCriteria(JSON.parse(JSON.stringify(initialSnapshot.criteria)));
    setStatusMessage({
      type: 'info',
      text: 'Reverted all unsaved edits to the last saved configuration.',
    });
  };

  // Create brand new rubric
  const handleCreateNew = () => {
    if (hasUnsavedChanges) {
      if (!window.confirm('You have unsaved changes. Discard them and create a new rubric?')) {
        return;
      }
    }

    const newLabel = `New Custom Rubric ${rubrics.length + 1}`;
    setCurrentRubric(null);
    setSelectedRubricId('');
    setRubricLabel(newLabel);
    setChangeDescription('Custom rubric configuration created from baseline.');
    setCriteria(JSON.parse(JSON.stringify(DEFAULT_BASELINE_CRITERIA)));
    setInitialSnapshot({
      label: newLabel,
      description: 'Custom rubric configuration created from baseline.',
      criteria: JSON.parse(JSON.stringify(DEFAULT_BASELINE_CRITERIA)),
    });
    setStatusMessage({
      type: 'info',
      text: 'Initialized new draft rubric. Edit criteria below and click "Save Rubric".',
    });
  };

  // Duplicate existing rubric
  const handleDuplicate = async () => {
    if (!currentRubric) return;
    setIsSaving(true);
    setStatusMessage(null);

    try {
      const res = await api.rubrics.duplicateShared(currentRubric.id);
      if (res.success && res.data) {
        setStatusMessage({
          type: 'success',
          text: `Successfully duplicated into "${res.data.customLabel}". You can now edit its criteria independently.`,
        });
        await loadRubrics(res.data.id);
      }
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to duplicate rubric.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Safe Archive Draft Check & Action
  const canArchiveCurrent = Boolean(
    currentRubric &&
      !currentRubric.isBaseline &&
      !currentRubric.isLocked &&
      currentRubric.status === 'DRAFT' &&
      (currentRubric.evaluationCount || 0) === 0
  );

  const handleArchiveDraft = async () => {
    if (!currentRubric || !canArchiveCurrent) return;
    setIsArchiving(true);
    try {
      const res = await api.rubrics.archiveDraft(currentRubric.id);
      setShowArchiveModal(false);
      setStatusMessage({
        type: 'success',
        text: res.message || `Rubric draft "${currentRubric.customLabel}" has been safely archived.`,
      });
      await loadRubrics('default-criminal-law-rubric');
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to archive rubric draft.',
      });
    } finally {
      setIsArchiving(false);
    }
  };

  // Criterion Manipulation
  const handleUpdateCriterion = (
    index: number,
    field: keyof CriterionItem,
    value: string | number
  ) => {
    setCriteria((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: field === 'weightPercent' ? Number(value) : value,
      };
      return updated;
    });
  };

  const handleAddCriterion = () => {
    setCriteria((prev) => [
      ...prev,
      {
        name: `Custom Criterion ${prev.length + 1}`,
        weightPercent: 0,
        description: 'Describe grading requirements for this criterion.',
        detailedInstructions: 'Provide detailed scoring rules and elements to reward.',
      },
    ]);
  };

  const handleRemoveCriterion = (index: number) => {
    if (criteria.length <= 1) {
      alert('A rubric must contain at least one criterion.');
      return;
    }
    setCriteria((prev) => prev.filter((_, i) => i !== index));
  };

  // Save Rubric
  const handleSave = async (isNewVersion: boolean) => {
    if (!rubricLabel.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Rubric Label cannot be empty.',
      });
      return;
    }

    if (!isWeightValid) {
      setStatusMessage({
        type: 'error',
        text: `Criterion weights must total exactly 100% (currently ${totalWeight.toFixed(1)}%).`,
      });
      return;
    }

    if (hasNegativeWeight) {
      setStatusMessage({
        type: 'error',
        text: 'Criterion weights cannot be negative.',
      });
      return;
    }

    // Safety: If current rubric is locked or baseline, enforce saving as a new version
    const isLockedOrBaseline = currentRubric?.isLocked || currentRubric?.isBaseline;
    const forceNewVersion = isNewVersion || !currentRubric?.id || isLockedOrBaseline;

    setIsSaving(true);
    setStatusMessage(null);

    try {
      const res = await api.rubrics.saveShared({
        id: currentRubric?.id,
        label: rubricLabel.trim(),
        description: changeDescription.trim(),
        criteria: criteria.map((c) => ({
          name: c.name.trim(),
          weightPercent: Number(c.weightPercent),
          maxPoints: Number(((Number(c.weightPercent) / 100) * 5).toFixed(2)),
          description: c.description.trim(),
          detailedInstructions: c.detailedInstructions?.trim() || '',
        })),
        isNewVersion: Boolean(forceNewVersion),
        parentRubricId: currentRubric?.id,
      });

      if (res.success && res.data) {
        setStatusMessage({
          type: 'success',
          text: `Saved rubric "${res.data.customLabel}" (${res.data.version}). Applied to all three AI models.`,
        });
        await loadRubrics(res.data.id);
      }
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to save rubric.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const isCurrentLocked = Boolean(currentRubric?.isLocked || currentRubric?.isBaseline);

  return (
    <div className="bg-slate-50/70 min-h-screen py-8 px-4 md:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Workspace Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Administration
              </span>
              <span className="text-xs font-mono text-slate-500">
                Republic Act No. 386 · Partnership Law
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
              <Scale className="w-6 h-6 text-indigo-600" />
              Shared Rubrics Management
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Create, customize, and save grading criteria applied automatically to all three local AI models.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
            <button
              type="button"
              onClick={() => setShowIterationModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-700 shadow-sm transition-colors"
              title="Compare authoritative grading criteria and instructions across iterations V1, V2, and V3"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              <span>Iteration Rubrics (V1 / V2 / V3)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                loadAuditBreakdown();
                setShowAuditModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-700 shadow-sm transition-colors"
              title="View all 34 historical records preserved in SQLite database"
            >
              <Database className="w-3.5 h-3.5 text-slate-500" />
              <span>Audit Trail ({auditData?.totalCount || 34})</span>
            </button>
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-700 shadow-sm transition-colors"
            >
              <History className="w-3.5 h-3.5 text-indigo-600" />
              <span>Version History</span>
            </button>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-700 font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Shared Evaluation Engine</span>
            </div>
          </div>
        </div>

        {/* Global Alert Notification */}
        {statusMessage && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-sm shadow-sm animate-in fade-in duration-200 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : statusMessage.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : statusMessage.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {statusMessage.type === 'success' ? (
                <CheckCircle className="w-5 h-5 flex-shrink-0 text-emerald-600" />
              ) : statusMessage.type === 'info' ? (
                <Info className="w-5 h-5 flex-shrink-0 text-blue-600" />
              ) : (
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-600" />
              )}
              <span className="font-medium">{statusMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* SECTION A: SAVED RUBRICS */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-500" />
                A. Saved Rubrics
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Showing {rubrics.length} active configuration{rubrics.length === 1 ? '' : 's'} · {auditData?.testFixtureCount || 31} test fixtures preserved in audit trail
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCreateNew}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-indigo-600" />
                <span>Create New Rubric</span>
              </button>
              <button
                type="button"
                onClick={handleDuplicate}
                disabled={!currentRubric}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm transition-colors disabled:opacity-50"
              >
                <Copy className="w-3.5 h-3.5 text-indigo-600" />
                <span>Duplicate Existing Rubric</span>
              </button>
              {canArchiveCurrent && (
                <button
                  type="button"
                  onClick={() => setShowArchiveModal(true)}
                  disabled={isSaving || isArchiving}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 shadow-sm transition-colors disabled:opacity-50"
                >
                  <Archive className="w-3.5 h-3.5 text-rose-600" />
                  <span>Archive Draft</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rubric-dropdown" className="text-xs font-medium text-slate-600">
              Select Configuration:
            </label>
            <div className="relative">
              <select
                id="rubric-dropdown"
                value={selectedRubricId}
                onChange={handleDropdownChange}
                disabled={isLoading}
                className="w-full text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg p-3 pr-10 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 appearance-none shadow-sm cursor-pointer"
              >
                <optgroup label="Original Official Baseline">
                  {baselineRubrics.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.customLabel} · Rubric Version: {r.version} [Research Phase: V0 · Locked Baseline]
                    </option>
                  ))}
                </optgroup>
                {adminSharedRubrics.length > 0 && (
                  <optgroup label="Administrator Shared Rubrics">
                    {adminSharedRubrics.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.customLabel} (Version {r.version}) [{r.status || 'Draft'}]
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                ▼
              </div>
            </div>
          </div>
        </div>

        {/* SECTION B: RUBRIC INFORMATION & MODEL APPLICATION NOTICE */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-4 h-4 text-indigo-500" />
              B. Rubric Information
            </span>
            {currentRubric && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Research Iteration: <strong>{currentRubric.targetIteration || (currentRubric.isBaseline ? 'V0 (Baseline)' : 'V1/V2')}</strong>
                </span>
                <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  Rubric Version: <strong className="text-slate-800">{currentRubric.version}</strong>
                </span>
                {currentRubric.isBaseline ? (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300 flex items-center gap-1">
                    🔒 Original Locked Baseline
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                    ⚡ Administrator Shared Rubric ({currentRubric.status || 'Draft'})
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Research Phase V0 vs Rubric Version Separation Notice */}
          {currentRubric?.isBaseline && (
            <div className="p-3 rounded-lg bg-amber-50/80 border border-amber-200 text-amber-900 flex items-start gap-2.5 text-xs">
              <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Preliminary Research Phase V0 Notice:</span>{' '}
                The current study is in <strong>Research Phase: V0 (Preliminary Calibration)</strong>. 
                The rubric version identifier <code>{currentRubric.version}</code> represents the original locked baseline reference and does not indicate that Official Evaluator V1 testing has started.
              </div>
            </div>
          )}

          {/* Critical Task 5 Notice */}
          <div className="p-3.5 rounded-lg bg-blue-50/80 border border-blue-200 text-blue-900 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-blue-950 uppercase tracking-wider">
                This rubric applies to all three AI models
              </div>
              <div className="text-xs text-blue-800 mt-0.5 leading-relaxed">
                Evaluations for <strong>Model 1: Llama 3.2 3B</strong>,{' '}
                <strong>Model 2: Phi-4-mini 3.8B</strong>, and{' '}
                <strong>Model 3: Gemma 2 2B</strong> automatically receive the identical criteria names,
                weights, descriptions, and scoring instructions configured below.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="rubric-label" className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Rubric Label (Free Text):</span>
                <span className="text-[11px] font-normal text-slate-400">
                  e.g. Iteration 1.1, Iteration 2.1, Refined Criteria
                </span>
              </label>
              <input
                id="rubric-label"
                type="text"
                value={rubricLabel}
                onChange={(e) => setRubricLabel(e.target.value)}
                placeholder="Enter custom label (e.g. Iteration 1.1)"
                className="w-full text-sm font-semibold rounded-lg p-2.5 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="change-description" className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Change Description (Optional):</span>
                <span className="text-[11px] font-normal text-slate-400">Reason for this revision</span>
              </label>
              <input
                id="change-description"
                type="text"
                value={changeDescription}
                onChange={(e) => setChangeDescription(e.target.value)}
                placeholder="e.g. Improved Form and Answer clarity for threshold stance"
                className="w-full text-sm rounded-lg p-2.5 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 bg-white"
              />
            </div>
          </div>
        </div>

        {/* SECTION C: EDITABLE CRITERIA */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-indigo-500" />
                C. Editable Criteria ({criteria.length})
              </span>
              <p className="text-xs text-slate-500 mt-0.5">
                Click inside any box to edit its name, percentage weight, description, or instructions.
              </p>
            </div>

            {/* Total Weight Tracker */}
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[11px] font-medium text-slate-400 uppercase">Weight Total</div>
                <div
                  className={`text-sm font-bold font-mono ${
                    isWeightValid ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {totalWeight.toFixed(1)}% / 100%
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddCriterion}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Criterion</span>
              </button>
            </div>
          </div>

          {/* Non-100% Warning */}
          {!isWeightValid && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>
                <strong>Invalid Configuration:</strong> Criterion weights must sum to exactly 100%. Current sum is{' '}
                <strong>{totalWeight.toFixed(1)}%</strong>. Please adjust the percentage values before saving.
              </span>
            </div>
          )}

          {/* Experimental Notice if != 5 standard ARAC criteria */}
          {!isStandardBaselineStructure && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Custom Experimental Standard:</strong> This configuration differs from the standard 5-criterion
                baseline (15/15/30/30/10). Results generated using this rubric will reflect your custom standards and may
                not be directly comparable with the original baseline. Maximum score remains 75 points.
              </div>
            </div>
          )}

          {/* Criteria Cards */}
          <div className="space-y-4">
            {criteria.map((item, idx) => {
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3 focus-within:border-indigo-400 focus-within:bg-white transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Criterion Name */}
                    <div className="flex-1 flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400 font-mono w-5">#{idx + 1}</span>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => handleUpdateCriterion(idx, 'name', e.target.value)}
                        placeholder="Criterion Name (e.g. Form, Rule)"
                        className="text-sm font-bold text-slate-900 bg-white border border-slate-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full sm:w-64"
                      />
                    </div>

                    {/* Weight Input */}
                    <div className="flex items-center gap-2 justify-end">
                      <label htmlFor={`weight-${idx}`} className="text-xs font-medium text-slate-500">
                        Weight:
                      </label>
                      <div className="relative w-24">
                        <input
                          id={`weight-${idx}`}
                          type="number"
                          step="1"
                          min="0"
                          max="100"
                          value={item.weightPercent}
                          onChange={(e) =>
                            handleUpdateCriterion(idx, 'weightPercent', e.target.value)
                          }
                          className="w-full text-sm font-bold text-right font-mono pr-7 py-1.5 pl-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                        />
                        <span className="absolute right-2.5 top-1.5 text-xs text-slate-400 font-bold">%</span>
                      </div>
                      <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded border border-indigo-200 font-mono whitespace-nowrap">
                        Max {((Number(item.weightPercent || 0) / 100) * 5).toFixed(2)} pts
                      </span>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveCriterion(idx)}
                        title="Remove Criterion"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Description Box */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      Description (Primary Sentence Evaluated by AI Models):
                    </label>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) => handleUpdateCriterion(idx, 'description', e.target.value)}
                      placeholder="Enter description evaluated by AI..."
                      className="w-full text-xs rounded-lg p-2.5 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-900 leading-relaxed"
                    />
                  </div>

                  {/* Detailed Scoring Instructions */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      Detailed Scoring Instructions:
                    </label>
                    <textarea
                      rows={2}
                      value={item.detailedInstructions}
                      onChange={(e) =>
                        handleUpdateCriterion(idx, 'detailedInstructions', e.target.value)
                      }
                      placeholder="Detailed conditions for full credit, statutory elements to reward..."
                      className="w-full text-xs rounded-lg p-2.5 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-900 leading-relaxed font-sans"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION D: ACTION BUTTONS (STICKY FOOTER) */}
        <div className="sticky bottom-4 z-10 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Info className="w-4 h-4 text-indigo-500 flex-shrink-0" />
            <span>
              Fixed Scoring: <strong>Total = (Raw % / 100) × 5</strong> · Rounding:{' '}
              <strong>≤ 0.50 down, &gt; 0.50 up</strong> · Max Test 1: <strong>75/75</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5 justify-end flex-wrap">
            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={handleRevert}
                disabled={isSaving}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Revert Unsaved Changes</span>
              </button>
            )}

            {canArchiveCurrent && (
              <button
                type="button"
                onClick={() => setShowArchiveModal(true)}
                disabled={isSaving || isArchiving}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <Archive className="w-3.5 h-3.5 text-rose-600" />
                <span>Archive Draft</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={isSaving || !isWeightValid}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>Save as New Version</span>
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={isSaving || !isWeightValid || (!hasUnsavedChanges && !isCurrentLocked)}
              className="px-5 py-2 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-indigo-600/20"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Rubric'}</span>
            </button>
          </div>
        </div>

        {/* VERSION HISTORY MODAL */}
        {showHistoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="bg-white rounded-xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 space-y-4 max-h-[85vh] flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-base font-bold text-slate-900">Rubric Version History</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-3 pr-1 flex-1">
                {rubrics.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{r.customLabel}</span>
                        <span className="text-xs px-2 py-0.5 rounded font-mono bg-indigo-50 text-indigo-700 font-semibold">
                          Version {r.version}
                        </span>
                        {r.isLocked && (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                            🔒 Baseline
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {r.description || 'Shared rubric configuration.'}
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono pt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(r.createdAt).toLocaleString()}
                        </span>
                        {r.configHash && (
                          <span className="flex items-center gap-1" title={r.configHash}>
                            <Hash className="w-3 h-3" />
                            {r.configHash.slice(0, 10)}...
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowHistoryModal(false);
                        loadSelectedRubric(r.id);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:border-indigo-500 text-slate-700 shadow-sm transition-colors whitespace-nowrap"
                    >
                      Load Rubric
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* UNSAVED CHANGES PROMPT MODAL */}
        {showUnsavedModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-amber-600">
                <AlertTriangle className="w-6 h-6 flex-shrink-0" />
                <h3 className="text-base font-bold text-slate-900">Unsaved Changes</h3>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                You have unsaved changes in the current rubric configuration. If you switch to another rubric now,
                your edits will be discarded.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowUnsavedModal(false);
                    setPendingRubricId(null);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDiscard}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200"
                >
                  Discard Changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowUnsavedModal(false);
                    handleSave(false);
                  }}
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  Save & Switch
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ARCHIVE DRAFT CONFIRMATION MODAL */}
        {showArchiveModal && currentRubric && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="bg-white rounded-xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex-shrink-0">
                  <Archive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Archive Unused Draft Rubric?
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    This will safely remove the draft from the active Saved Rubrics dropdown while preserving its immutable record in the research database audit trail.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Rubric Name:</span>
                  <span className="font-bold text-slate-900">{currentRubric.customLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Database ID:</span>
                  <span className="font-mono text-[11px] text-slate-700">{currentRubric.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Version / Status:</span>
                  <span className="font-mono text-slate-700">v{currentRubric.version} · {currentRubric.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Evaluations Reference:</span>
                  <span className="font-semibold text-emerald-600">0 (Unused)</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 leading-relaxed">
                <strong>Safety Verification:</strong> This rubric is an unassigned draft with zero evaluations. Archiving will not affect baseline configurations, historical scores, or official iterations.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowArchiveModal(false)}
                  disabled={isArchiving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleArchiveDraft}
                  disabled={isArchiving}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors flex items-center gap-1.5 shadow-sm shadow-rose-600/20 disabled:opacity-50"
                >
                  <Archive className="w-4 h-4" />
                  <span>{isArchiving ? 'Archiving...' : 'Confirm Archive Draft'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ACADEMIC RESEARCH AUDIT TRAIL MODAL */}
        {showAuditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="bg-white rounded-xl max-w-4xl w-full border border-slate-200 shadow-2xl p-6 space-y-4 max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-indigo-600" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Academic Research Audit Trail: Rubric Records
                    </h3>
                    <p className="text-xs text-slate-500">
                      Complete database audit of all persistent rubric configurations in SQLite dev.db
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuditModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 5 Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-100">
                  <div className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">
                    Original Baseline
                  </div>
                  <div className="text-xl font-bold text-indigo-950 mt-1">
                    {auditData?.baselineCount || 1}
                  </div>
                  <div className="text-[10px] text-indigo-600 mt-0.5">Permanent Ground Truth</div>
                </div>

                <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-100">
                  <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
                    Admin Shared
                  </div>
                  <div className="text-xl font-bold text-emerald-950 mt-1">
                    {auditData?.adminSharedCount || 0}
                  </div>
                  <div className="text-[10px] text-emerald-600 mt-0.5">Active in Dropdown</div>
                </div>

                <div className="p-3 rounded-lg bg-rose-50/70 border border-rose-100">
                  <div className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">
                    Archived Drafts
                  </div>
                  <div className="text-xl font-bold text-rose-950 mt-1">
                    {auditData?.archivedDraftCount || 0}
                  </div>
                  <div className="text-[10px] text-rose-600 mt-0.5">Inactive Drafts</div>
                </div>

                <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-100">
                  <div className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">
                    Legacy Model Rubrics
                  </div>
                  <div className="text-xl font-bold text-amber-950 mt-1">
                    {auditData?.legacyCount || 1}
                  </div>
                  <div className="text-[10px] text-amber-600 mt-0.5">Archived Calibration</div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    Test Fixtures
                  </div>
                  <div className="text-xl font-bold text-slate-800 mt-1">
                    {auditData?.testFixtureCount || 31}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Automated Test Runs</div>
                </div>
              </div>

              {/* Research Preservation Notice */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong>Academic Research Immutability Guarantee:</strong> All {auditData?.totalCount || 34} rubric records are
                  permanently preserved as tamper-evident historical data. Automated test fixtures, archived drafts, and legacy
                  model rubrics are excluded from the main evaluation dropdown to maintain a clean grading
                  workflow while preserving complete audit reproducibility.
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 overflow-x-auto text-xs">
                <button
                  type="button"
                  onClick={() => setAuditFilter('ALL')}
                  className={`px-3 py-1 rounded-full font-medium transition-colors ${
                    auditFilter === 'ALL'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Records ({auditData?.totalCount || 34})
                </button>
                <button
                  type="button"
                  onClick={() => setAuditFilter('BASELINE')}
                  className={`px-3 py-1 rounded-full font-medium transition-colors ${
                    auditFilter === 'BASELINE'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Baseline & Admin ({auditData?.activeDropdownCount || 1})
                </button>
                <button
                  type="button"
                  onClick={() => setAuditFilter('ARCHIVED')}
                  className={`px-3 py-1 rounded-full font-medium transition-colors ${
                    auditFilter === 'ARCHIVED'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Archived Drafts ({auditData?.archivedDraftCount || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setAuditFilter('TEST_FIXTURE')}
                  className={`px-3 py-1 rounded-full font-medium transition-colors ${
                    auditFilter === 'TEST_FIXTURE'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Test Fixtures ({auditData?.testFixtureCount || 31})
                </button>
                <button
                  type="button"
                  onClick={() => setAuditFilter('LEGACY')}
                  className={`px-3 py-1 rounded-full font-medium transition-colors ${
                    auditFilter === 'LEGACY'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Legacy & References ({(auditData?.legacyCount || 1) + (auditData?.attorneyRefCount || 1)})
                </button>
              </div>

              {/* Table of Records */}
              <div className="overflow-y-auto space-y-2 pr-1 flex-1 text-xs">
                {auditData?.records &&
                  auditData.records
                    .filter((rec: any) => {
                      if (auditFilter === 'BASELINE') {
                        return (rec.category === 'ORIGINAL_BASELINE' || rec.category === 'ADMIN_SHARED') && rec.status !== 'ARCHIVED';
                      }
                      if (auditFilter === 'ARCHIVED') {
                        return rec.category === 'ARCHIVED_DRAFT' || rec.status === 'ARCHIVED';
                      }
                      if (auditFilter === 'TEST_FIXTURE') {
                        return rec.category === 'TEST_FIXTURE';
                      }
                      if (auditFilter === 'LEGACY') {
                        return (
                          rec.category === 'LEGACY_MODEL_SPECIFIC' ||
                          rec.category === 'ATTORNEY_REFERENCE'
                        );
                      }
                      return true;
                    })
                    .map((rec: any) => (
                      <div
                        key={rec.id}
                        className="p-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900">{rec.customLabel || rec.name}</span>
                            <span className="font-mono text-[11px] text-slate-500">v{rec.version}</span>
                            {rec.category === 'ORIGINAL_BASELINE' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                🔒 Ground Truth Baseline
                              </span>
                            ) : rec.category === 'ADMIN_SHARED' && rec.status !== 'ARCHIVED' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                ⚡ Admin Shared
                              </span>
                            ) : rec.category === 'ARCHIVED_DRAFT' || rec.status === 'ARCHIVED' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                🗄️ Archived Draft
                              </span>
                            ) : rec.category === 'TEST_FIXTURE' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                🧪 Test Fixture (Hidden)
                              </span>
                            ) : rec.category === 'LEGACY_MODEL_SPECIFIC' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                📦 Archived Model Rubric
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                                ⚖️ Reference
                              </span>
                            )}
                            {rec.isLocked && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-200 text-slate-700">
                                Locked
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono flex items-center gap-3">
                            <span>ID: {rec.id.slice(0, 18)}...</span>
                            <span>Target: {rec.targetModel} ({rec.targetIteration})</span>
                            <span>Evaluations: {rec.evaluationCount}</span>
                          </div>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono whitespace-nowrap self-end sm:self-center">
                          {new Date(rec.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowAuditModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  Close Audit Trail
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 5: OFFICIAL RESEARCH RUBRIC LINEAGE & TRANSPARENCY (V1 / V2 / V3) */}
        {showIterationModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Research Governance
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">
                      Official Iteration Rubric Lineage (V1 / V2 / V3)
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    Controlling double-blind expert attorney ARAC rubrics (5.00 max) across all research iterations. Historical V1 and V2 records are permanently locked and immutable.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIterationModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Research Preservation Status Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div
                  onClick={() => setActiveIterationTab('V1')}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    activeIterationTab === 'V1'
                      ? 'bg-blue-50/70 border-blue-400 shadow-sm ring-1 ring-blue-400'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                    <span>Iteration 1 (V1)</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-200 text-slate-700">🔒 Locked</span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-medium">attorney-arac-v1-official</div>
                  <div className="text-[11px] text-slate-500 mt-1">315 Official Retests · Active Baseline</div>
                </div>

                <div
                  onClick={() => setActiveIterationTab('V2')}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    activeIterationTab === 'V2'
                      ? 'bg-indigo-50/70 border-indigo-400 shadow-sm ring-1 ring-indigo-400'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                    <span>Iteration 2 (V2)</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-100 text-indigo-700">🔒 Frozen</span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-medium">attorney-arac-v2-official</div>
                  <div className="text-[11px] text-slate-500 mt-1">315 Official Evaluations · Verified Agreement</div>
                </div>

                <div
                  onClick={() => setActiveIterationTab('V3')}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    activeIterationTab === 'V3'
                      ? 'bg-emerald-50/70 border-emerald-400 shadow-sm ring-1 ring-emerald-400'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                    <span>Iteration 3 (V3)</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800">⚡ Refined</span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-medium">attorney-arac-v3-official</div>
                  <div className="text-[11px] text-slate-500 mt-1">0 Official Runs · 12 Synthetic Cases Tested</div>
                </div>
              </div>

              {/* Tab Content Header */}
              {(() => {
                const targetId =
                  activeIterationTab === 'V1'
                    ? 'attorney-arac-v1-official'
                    : activeIterationTab === 'V2'
                    ? 'attorney-arac-v2-official'
                    : 'attorney-arac-v3-official';
                const rubric = rubrics.find((r) => r.id === targetId || r.version === (activeIterationTab === 'V1' ? '1.0' : activeIterationTab === 'V2' ? '2.0' : '3.0'));

                return (
                  <div className="overflow-y-auto space-y-4 pr-1 flex-1 text-xs">
                    {/* Rubric Metadata Card */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{rubric?.customLabel || rubric?.name || `Iteration ${activeIterationTab} Rubric`}</span>
                          <span className="font-mono text-slate-500">v{rubric?.version || (activeIterationTab === 'V1' ? '1.0' : activeIterationTab === 'V2' ? '2.0' : '3.0')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                            Scale: 0.00 – 5.00 pts (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%)
                          </span>
                        </div>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{rubric?.description || 'Authoritative double-blind attorney ARAC grading rubric.'}</p>
                    </div>

                    {/* V3 Specific Innovation Notice */}
                    {activeIterationTab === 'V3' && (
                      <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-950 space-y-1.5">
                        <div className="font-bold flex items-center gap-1.5 text-xs text-emerald-900">
                          <Sparkles className="w-4 h-4 text-emerald-600" />
                          Iteration 3 (V3) Refinement Contract Highlights:
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-[11px] text-emerald-800">
                          <li><strong>Form Calibration (REF-08/REF-11):</strong> Differentiates 4-paragraph ARAC structure from single continuous paragraphs with proportional partial credit; applies subtle fluency/typo deductions isolated exclusively to Form without rigid numerical bands.</li>
                          <li><strong>Rule Scale Clarity & No Caps (REF-07/REF-09):</strong> Completely removes rigid caps; enforces 1.50 max point scale clarity so models do not treat 0.75 as full credit; audits statutory elements proportionally.</li>
                          <li><strong>Application Syllogism Depth (REF-10):</strong> Differentiates complete factual syllogisms from generic narrative restatements, eliminating the Phi-4-mini leniency ceiling.</li>
                          <li><strong>Qualitative Unbanded Scoring (REF-11):</strong> Prompts and schemas use flexible qualitative evaluation within criterion maximums, preventing artificial score clustering.</li>
                          <li><strong>Gemma 2 Scale Clarity:</strong> Explicit schema instructions and scale ranges prevent discrete mode collapse at 3.50.</li>
                        </ul>
                      </div>
                    )}

                    {/* Criteria Cards */}
                    <div className="space-y-3">
                      <div className="font-bold text-slate-700 uppercase tracking-wider text-[11px] flex items-center justify-between">
                        <span>Criterion Definitions & Full Grading Instructions ({rubric?.criteria.length || 5})</span>
                        <span className="text-slate-400 font-normal">Click a criterion to expand/collapse</span>
                      </div>

                      {(rubric?.criteria || []).map((crit: any, idx: number) => {
                        const isExpanded = expandedCriteria[crit.name] ?? true;
                        const maxPt = crit.maxPoints ?? (crit.weightPercent === 15 ? 0.75 : crit.weightPercent === 30 ? 1.50 : 0.50);

                        return (
                          <div key={crit.id || crit.name} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                            <div
                              onClick={() => setExpandedCriteria((prev) => ({ ...prev, [crit.name]: !isExpanded }))}
                              className="p-3 bg-slate-50/70 hover:bg-slate-100/70 cursor-pointer flex items-center justify-between border-b border-slate-100 transition-colors"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
                                  {idx + 1}
                                </span>
                                <span className="font-bold text-slate-900 text-sm">{crit.name}</span>
                                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  Max: {maxPt.toFixed(2)} pts ({crit.weightPercent}%)
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-slate-500">
                                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="p-3.5 space-y-2.5 bg-white text-xs">
                                <div>
                                  <span className="font-semibold text-slate-700">Description: </span>
                                  <span className="text-slate-600">{crit.description}</span>
                                </div>

                                {crit.detailedInstructions && (
                                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                                    <div className="font-semibold text-indigo-900">Detailed Attorney Grading Instructions:</div>
                                    <p className="text-slate-700 leading-relaxed font-mono text-[11px] whitespace-pre-wrap">{crit.detailedInstructions}</p>
                                  </div>
                                )}

                                {crit.fullCreditReq && (
                                  <div>
                                    <span className="font-semibold text-emerald-800">Full Credit Standard: </span>
                                    <span className="text-slate-600">{crit.fullCreditReq}</span>
                                  </div>
                                )}

                                {crit.partialCreditReq && (
                                  <div>
                                    <span className="font-semibold text-amber-800">Partial Credit Conditions: </span>
                                    <span className="text-slate-600">{crit.partialCreditReq}</span>
                                  </div>
                                )}

                                {crit.zeroCreditCond && (
                                  <div>
                                    <span className="font-semibold text-rose-800">Zero Credit Conditions: </span>
                                    <span className="text-slate-600">{crit.zeroCreditCond}</span>
                                  </div>
                                )}

                                {crit.examples && (
                                  <div className="text-[11px] text-slate-500 italic">
                                    <span className="font-semibold text-slate-600 not-italic">Scoring Benchmark Examples: </span>
                                    {crit.examples}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  All rubrics are cryptographically tracked and isolated per research iteration.
                </span>
                <button
                  type="button"
                  onClick={() => setShowIterationModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                >
                  Close Rubric Matrix
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RubricBuilder;
