import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../api/client';
import {
  Scale,
  Save,
  Copy,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  Info,
  Layers,
  GitFork,
  X,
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
  category?: string;
  status: string;
  isLocked: boolean;
  isBaseline: boolean;
  isExperimental?: boolean;
  isOfficialIteration?: boolean;
  isHistoricalResearch?: boolean;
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
  const [showUnsavedModal, setShowUnsavedModal] = useState<boolean>(false);
  const [showArchiveModal, setShowArchiveModal] = useState<boolean>(false);
  const [showIterationModal, setShowIterationModal] = useState<boolean>(false);
  const [activeIterationTab, setActiveIterationTab] = useState<'V1' | 'V2' | 'V3'>('V3');
  const [expandedCriteria, setExpandedCriteria] = useState<Record<string, boolean>>({});
  const [expandedModalCriteria, setExpandedModalCriteria] = useState<Record<string, boolean>>({});
  const [isRefinementExpanded, setIsRefinementExpanded] = useState<boolean>(false);

  const toggleCriterionExpanded = (key: string) => {
    setExpandedCriteria((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const [isArchiving, setIsArchiving] = useState<boolean>(false);
  const [pendingRubricId, setPendingRubricId] = useState<string | null>(null);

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

  const researchIterationRubrics = useMemo(() => {
    const researchIds = ['attorney-arac-v1-official', 'attorney-arac-v2-official', 'attorney-arac-v3-official'];
    return rubrics.filter((r) => researchIds.includes(r.id) || r.isOfficialIteration);
  }, [rubrics]);

  const adminSharedRubrics = useMemo(() => {
    const researchIds = ['attorney-arac-v1-official', 'attorney-arac-v2-official', 'attorney-arac-v3-official'];
    return rubrics.filter(
      (r) => !r.isBaseline && r.id !== 'default-criminal-law-rubric' && !researchIds.includes(r.id) && !r.isOfficialIteration
    );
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

  const isCurrentLocked = Boolean(
    currentRubric?.isLocked ||
      currentRubric?.isBaseline ||
      currentRubric?.isHistoricalResearch ||
      currentRubric?.isOfficialIteration ||
      ['attorney-arac-v1-official', 'attorney-arac-v2-official', 'attorney-arac-v3-official', 'default-criminal-law-rubric'].includes(
        currentRubric?.id || ''
      )
  );

  const getRubricIterationDisplay = (r: SharedRubricSummary): string => {
    if (r.id === 'default-criminal-law-rubric' || r.isBaseline) return 'V0';
    if (r.id === 'attorney-arac-v1-official') return 'V1';
    if (r.id === 'attorney-arac-v2-official') return 'V2';
    if (r.id === 'attorney-arac-v3-official') return 'V3';
    return r.targetIteration || 'Custom';
  };

  const getRubricStatusDisplay = (r: SharedRubricSummary): string => {
    if (r.id === 'default-criminal-law-rubric' || r.isBaseline) {
      return 'Original Locked Baseline (V0)';
    }
    if (r.id === 'attorney-arac-v1-official') {
      return 'Frozen Official (V1)';
    }
    if (r.id === 'attorney-arac-v2-official') {
      return 'Frozen Official (V2)';
    }
    if (r.id === 'attorney-arac-v3-official') {
      return 'Frozen Official (V3)';
    }
    if (r.isOfficialIteration) {
      return `Frozen Official (${r.targetIteration || 'Research'})`;
    }
    if (r.isLocked) {
      return 'Locked';
    }
    return r.status === 'ACTIVE' || r.status === 'PUBLISHED' ? 'Active' : (r.status || 'Draft');
  };

  return (
    <div className="bg-slate-50/70 min-h-screen py-8 px-4 md:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Workspace Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
              <Scale className="w-6 h-6 text-indigo-600" />
              Shared Rubrics Management
            </h1>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
            <button
              type="button"
              onClick={() => {
                setExpandedModalCriteria({});
                setIsRefinementExpanded(false);
                setShowIterationModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-700 shadow-sm transition-colors cursor-pointer"
              title="Compare authoritative grading criteria and instructions across iterations V1, V2, and V3"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              <span>Iteration Rubrics (V1 / V2 / V3)</span>
            </button>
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
                <optgroup label="Original Official Baseline (V0)">
                  {baselineRubrics.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.customLabel} · Rubric Version: {r.version} [Research Phase: V0 · Locked Baseline]
                    </option>
                  ))}
                </optgroup>
                {researchIterationRubrics.length > 0 && (
                  <optgroup label="Official Research Iteration Rubrics (Frozen / Authorized)">
                    {researchIterationRubrics.map((r) => {
                      const badge =
                        r.id === 'attorney-arac-v1-official'
                          ? '[V1 Official · 315 Evaluations · Frozen]'
                          : r.id === 'attorney-arac-v2-official'
                          ? '[V2 Official · 315 Evaluations · Frozen]'
                          : '[V3 Official · 315 Evaluations · Frozen]';
                      return (
                        <option key={r.id} value={r.id}>
                          {r.customLabel} (Version {r.version}) {badge}
                        </option>
                      );
                    })}
                  </optgroup>
                )}
                {adminSharedRubrics.length > 0 && (
                  <optgroup label="Administrator Custom Shared Rubrics">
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

        {/* SECTION B: RUBRIC INFORMATION */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-4 h-4 text-indigo-500" />
              B. Rubric Information
            </span>
            {currentRubric && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Research Iteration:</span>
                  <span className="font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    {getRubricIterationDisplay(currentRubric)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Rubric Version:</span>
                  <span className="font-mono font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    {currentRubric.version}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Status:</span>
                  <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    {getRubricStatusDisplay(currentRubric)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="rubric-label" className="text-xs font-bold text-slate-700 block">
                Rubric Label:
              </label>
              <input
                id="rubric-label"
                type="text"
                value={rubricLabel}
                onChange={(e) => setRubricLabel(e.target.value)}
                placeholder="Enter custom label"
                disabled={isCurrentLocked}
                className="w-full text-sm font-semibold rounded-lg p-2.5 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 bg-white disabled:bg-slate-50 disabled:text-slate-600 disabled:cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="change-description" className="text-xs font-bold text-slate-700 block">
                Change Description (Optional):
              </label>
              <input
                id="change-description"
                type="text"
                value={changeDescription}
                onChange={(e) => setChangeDescription(e.target.value)}
                placeholder="e.g. Improved Form and Answer clarity for threshold stance"
                disabled={isCurrentLocked}
                className="w-full text-sm rounded-lg p-2.5 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 bg-white disabled:bg-slate-50 disabled:text-slate-600 disabled:cursor-not-allowed"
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
                {isCurrentLocked ? `Rubric Criteria (${criteria.length})` : `Editable Criteria (${criteria.length})`}
              </span>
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
              {!isCurrentLocked && (
                <button
                  type="button"
                  onClick={handleAddCriterion}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Criterion</span>
                </button>
              )}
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
              const criterionKey = item.id || `criterion-${idx}`;
              const isExpanded = Boolean(expandedCriteria[criterionKey]);

              if (isCurrentLocked) {
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden transition-all"
                  >
                    {/* Collapsed / Summary Row */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-400 font-mono w-6">#{idx + 1}</span>
                        <span className="text-sm font-bold text-slate-900">{item.name}</span>
                      </div>

                      <div className="flex items-center gap-3 justify-end flex-wrap">
                        <span className="text-xs font-medium text-slate-600">
                          Weight: <span className="font-bold font-mono text-slate-900">{item.weightPercent}%</span>
                        </span>
                        <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200 font-mono whitespace-nowrap">
                          Max {((Number(item.weightPercent || 0) / 100) * 5).toFixed(2)} pts
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleCriterionExpanded(criterionKey)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors cursor-pointer"
                        >
                          <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <div className="p-4 border-t border-slate-200 space-y-3 bg-white">
                        <div className="space-y-1">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            Description (Primary Sentence Evaluated by AI Models):
                          </div>
                          <div className="text-xs text-slate-800 leading-relaxed p-3 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap font-sans">
                            {item.description || (
                              <span className="text-slate-400 italic">No description provided.</span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            Detailed Scoring Instructions:
                          </div>
                          <div className="text-xs text-slate-800 leading-relaxed p-3 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap font-sans">
                            {item.detailedInstructions || (
                              <span className="text-slate-400 italic">No detailed scoring instructions provided.</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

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
                        disabled={isCurrentLocked}
                        className="text-sm font-bold text-slate-900 bg-white border border-slate-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full sm:w-64 disabled:bg-slate-50 disabled:text-slate-700 disabled:cursor-not-allowed"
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
                          disabled={isCurrentLocked}
                          className="w-full text-sm font-bold text-right font-mono pr-7 py-1.5 pl-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white disabled:bg-slate-50 disabled:text-slate-700 disabled:cursor-not-allowed"
                        />
                        <span className="absolute right-2.5 top-1.5 text-xs text-slate-400 font-bold">%</span>
                      </div>
                      <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded border border-indigo-200 font-mono whitespace-nowrap">
                        Max {((Number(item.weightPercent || 0) / 100) * 5).toFixed(2)} pts
                      </span>

                      {/* Remove Button */}
                      {!isCurrentLocked && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCriterion(idx)}
                          title="Remove Criterion"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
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
                      disabled={isCurrentLocked}
                      className="w-full text-xs rounded-lg p-2.5 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-900 leading-relaxed disabled:bg-slate-50 disabled:text-slate-700 disabled:cursor-not-allowed"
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
                      disabled={isCurrentLocked}
                      className="w-full text-xs rounded-lg p-2.5 border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-900 leading-relaxed font-sans disabled:bg-slate-50 disabled:text-slate-700 disabled:cursor-not-allowed"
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
              Scoring Metric: <strong>Total = (Raw % / 100) × 5.00 pts</strong> (Continuous Decimal) · Agreement Scale Rounding:{' '}
              <strong>≤ 0.50 down, &gt; 0.50 up</strong> · Max Test 1: <strong>75.00 pts</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5 justify-end flex-wrap">
            {isCurrentLocked ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
                <span>Frozen Research Rubric (Read-Only)</span>
              </div>
            ) : (
              <>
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
                  disabled={isSaving || !isWeightValid || !hasUnsavedChanges}
                  className="px-5 py-2 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-indigo-600/20 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save Rubric'}</span>
                </button>
              </>
            )}
          </div>
        </div>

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

        {/* MODAL 5: OFFICIAL RESEARCH RUBRIC LINEAGE & TRANSPARENCY (V1 / V2 / V3) */}
        {showIterationModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <h3 className="text-lg font-bold text-slate-900">
                  Iteration Rubrics (V1 / V2 / V3)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIterationModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Close Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Three Selectable Iteration Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    id: 'V1',
                    name: 'Iteration 1 (V1)',
                    version: 'Version 1.0',
                    evalCount: 315,
                    statusText: 'Locked',
                  },
                  {
                    id: 'V2',
                    name: 'Iteration 2 (V2)',
                    version: 'Version 2.0',
                    evalCount: 315,
                    statusText: 'Frozen',
                  },
                  {
                    id: 'V3',
                    name: 'Iteration 3 (V3)',
                    version: 'Version 3.0',
                    evalCount: 315,
                    statusText: 'Frozen',
                  },
                ].map((item) => {
                  const isSelected = activeIterationTab === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setActiveIterationTab(item.id as 'V1' | 'V2' | 'V3');
                        setExpandedModalCriteria({});
                        setIsRefinementExpanded(false);
                      }}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-slate-50 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900 text-sm">
                        <span>{item.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            isSelected
                              ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {item.statusText}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-slate-600 flex items-center justify-between">
                        <span className="font-medium text-slate-700">{item.version}</span>
                        <span className="font-mono text-slate-500">{item.evalCount} Official Evaluations</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tab Content Body */}
              {(() => {
                const targetId =
                  activeIterationTab === 'V1'
                    ? 'attorney-arac-v1-official'
                    : activeIterationTab === 'V2'
                    ? 'attorney-arac-v2-official'
                    : 'attorney-arac-v3-official';
                const rubric = rubrics.find(
                  (r) =>
                    r.id === targetId ||
                    (r.targetIteration === activeIterationTab &&
                      ['ATTORNEY_REFERENCE', 'HISTORICAL_RESEARCH', 'ADMIN_SHARED'].includes(r.category as any)) ||
                    r.version === (activeIterationTab === 'V1' ? '1.0' : activeIterationTab === 'V2' ? '2.0' : '3.0')
                );

                return (
                  <div className="overflow-y-auto space-y-4 pr-1 flex-1 text-xs">
                    {/* Compact Rubric Summary Card */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-3 mb-3">
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {rubric?.customLabel || rubric?.name || `Iteration ${activeIterationTab} Official Rubric`}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-200/80 text-slate-700">
                            Research Iteration: <strong className="text-slate-900">{rubric?.targetIteration || activeIterationTab}</strong>
                          </span>
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-200/80 text-slate-700">
                            Version: <strong className="font-mono text-slate-900">{rubric?.version || (activeIterationTab === 'V1' ? '1.0' : activeIterationTab === 'V2' ? '2.0' : '3.0')}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-slate-500">Criteria:</span>{' '}
                          <strong className="text-slate-800">{rubric?.criteria?.length || 5} Criteria (ARAC)</strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Maximum Score:</span>{' '}
                          <strong className="text-slate-800">5.00 points</strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Total Weight:</span>{' '}
                          <strong className="text-slate-800 font-mono">
                            {rubric?.criteria ? rubric.criteria.reduce((s, c) => s + (c.weightPercent || 0), 0) : 100}%
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Collapsible Refinement Details Card */}
                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/60 shadow-sm transition-all">
                      <div
                        onClick={() => setIsRefinementExpanded(!isRefinementExpanded)}
                        className="p-3.5 bg-slate-50 hover:bg-slate-100/70 cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 text-xs">Refinement Details</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 text-slate-700">
                            {activeIterationTab === 'V1'
                              ? 'V1 Baseline'
                              : activeIterationTab === 'V2'
                              ? 'V2 Refinements (REF-01 – REF-06)'
                              : 'V3 Refinements (REF-07 – REF-11)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <span>{isRefinementExpanded ? 'Hide Details' : 'View Details'}</span>
                          {isRefinementExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </div>
                      </div>

                      {isRefinementExpanded && (
                        <div className="p-4 border-t border-slate-200 bg-white">
                          {activeIterationTab === 'V3' && (
                            <div className="space-y-2 text-xs text-slate-700">
                              <p className="font-semibold text-slate-900">
                                Iteration 3 (V3) Refinement Contract Highlights:
                              </p>
                              <ul className="list-disc list-inside space-y-1.5 text-slate-600 pl-1">
                                <li>
                                  <strong className="text-slate-800">Form Calibration (REF-08/REF-11):</strong> Differentiates 4-paragraph ARAC structure from single continuous paragraphs with proportional partial credit; applies subtle fluency/typo deductions isolated exclusively to Form without rigid numerical bands.
                                </li>
                                <li>
                                  <strong className="text-slate-800">Rule Scale Clarity & No Caps (REF-07/REF-09):</strong> Completely removes rigid caps; enforces 1.50 max point scale clarity so models do not treat 0.75 as full credit; audits statutory elements proportionally.
                                </li>
                                <li>
                                  <strong className="text-slate-800">Application Syllogism Depth (REF-10):</strong> Differentiates complete factual syllogisms from generic narrative restatements, eliminating the Phi-4-mini leniency ceiling.
                                </li>
                                <li>
                                  <strong className="text-slate-800">Qualitative Unbanded Scoring (REF-11):</strong> Prompts and schemas use flexible qualitative evaluation within criterion maximums, preventing artificial score clustering.
                                </li>
                                <li>
                                  <strong className="text-slate-800">Gemma 2 Scale Clarity:</strong> Explicit schema instructions and scale ranges prevent discrete mode collapse at 3.50.
                                </li>
                              </ul>
                            </div>
                          )}

                          {activeIterationTab === 'V2' && (
                            <div className="space-y-2 text-xs text-slate-700">
                              <p className="font-semibold text-slate-900">
                                Iteration 2 (V2) Refinement Framework (REF-01 through REF-06):
                              </p>
                              <ul className="list-disc list-inside space-y-1.5 text-slate-600 pl-1">
                                <li>
                                  <strong className="text-slate-800">REF-01 (Negation-Aware Contradiction Engine):</strong> Prevents false penalties on refutational legal phrasing while maintaining robust error detection for erroneous stances.
                                </li>
                                <li>
                                  <strong className="text-slate-800">REF-02 (Verified Evidence Extraction & Recovery):</strong> Extracts verbatim ARAC spans across dense paragraphs and single continuous responses without empty extractions.
                                </li>
                                <li>
                                  <strong className="text-slate-800">REF-03 (Flexible Criterion-Based Scoring):</strong> Removes rigid score caps (0.25/0.50), evaluating each criterion independently on substantive merits.
                                </li>
                                <li>
                                  <strong className="text-slate-800">REF-04 (Shared Scoring Instructions & Continuous Decimals):</strong> Standardizes prompt payloads across all three models and enables continuous decimal scoring distributions.
                                </li>
                                <li>
                                  <strong className="text-slate-800">REF-05 (Score-Feedback Consistency):</strong> Aligns dynamic feedback explanations directly with awarded criterion deductions.
                                </li>
                                <li>
                                  <strong className="text-slate-800">REF-06 (Legal Attribution & Substance Over Citation):</strong> Credits accurate statutory doctrine even when explicit Civil Code article citation numbers are omitted.
                                </li>
                              </ul>
                            </div>
                          )}

                          {activeIterationTab === 'V1' && (
                            <div className="space-y-2 text-xs text-slate-700">
                              <p className="font-semibold text-slate-900">
                                Iteration 1 (V1) Baseline Specification:
                              </p>
                              <ul className="list-disc list-inside space-y-1.5 text-slate-600 pl-1">
                                <li>
                                  <strong className="text-slate-800">Initial Research Baseline:</strong> Controlling double-blind expert attorney ARAC decimal scoring standard establishing the empirical benchmark for Philippine Partnership Law (RA 386).
                                </li>
                                <li>
                                  <strong className="text-slate-800">Standard 5-Criterion ARAC Structure:</strong> Form (15%, 0.75 max), Answer (15%, 0.75 max), Rule (30%, 1.50 max), Application (30%, 1.50 max), and Conclusion (10%, 0.50 max) totaling 5.00 points per question.
                                </li>
                                <li>
                                  <strong className="text-slate-800">Fixed Anchor Scoring:</strong> Historical baseline evaluation engine utilizing 5-point discrete grading anchors prior to V2/V3 unbanded continuous calibration.
                                </li>
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Criteria Cards */}
                    <div className="space-y-3">
                      <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between border-b border-slate-100 pb-2">
                        <span>Rubric Criteria ({rubric?.criteria?.length || 5})</span>
                        <span className="text-slate-400 font-normal lowercase">click to expand/collapse</span>
                      </div>

                      {(rubric?.criteria || []).map((crit: any, idx: number) => {
                        const critKey = crit.id || crit.name || `modal-crit-${idx}`;
                        const isExpanded = Boolean(expandedModalCriteria[critKey]);
                        const maxPt = crit.maxPoints ?? ((Number(crit.weightPercent || 0) / 100) * 5.00);

                        return (
                          <div
                            key={critKey}
                            className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden transition-all"
                          >
                            {/* Summary Row */}
                            <div
                              onClick={() =>
                                setExpandedModalCriteria((prev) => ({
                                  ...prev,
                                  [critKey]: !isExpanded,
                                }))
                              }
                              className="p-3.5 bg-slate-50/50 hover:bg-slate-100/50 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-xs font-bold text-slate-400 font-mono w-5">#{idx + 1}</span>
                                <span className="font-bold text-slate-900 text-sm">{crit.name}</span>
                              </div>

                              <div className="flex items-center gap-3 justify-end flex-wrap">
                                <span className="text-xs font-medium text-slate-600">
                                  Weight: <span className="font-bold font-mono text-slate-900">{crit.weightPercent}%</span>
                                </span>
                                <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200 font-mono whitespace-nowrap">
                                  Max {maxPt.toFixed(2)} pts
                                </span>
                                <div className="inline-flex items-center gap-1 text-xs text-slate-500">
                                  <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Expanded Details */}
                            {isExpanded && (
                              <div className="p-4 border-t border-slate-200 space-y-3 bg-white text-xs">
                                <div className="space-y-1">
                                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                    Description:
                                  </div>
                                  <div className="text-xs text-slate-800 leading-relaxed p-3 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap font-sans">
                                    {crit.description || (
                                      <span className="text-slate-400 italic">No description provided.</span>
                                    )}
                                  </div>
                                </div>

                                {crit.detailedInstructions && (
                                  <div className="space-y-1">
                                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                      Detailed Scoring Instructions:
                                    </div>
                                    <div className="text-xs text-slate-800 leading-relaxed p-3 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap font-sans font-mono text-[11px]">
                                      {crit.detailedInstructions}
                                    </div>
                                  </div>
                                )}

                                {crit.fullCreditReq && (
                                  <div className="space-y-1">
                                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                      Full Credit Standard:
                                    </div>
                                    <div className="text-xs text-slate-800 leading-relaxed p-2.5 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap font-sans">
                                      {crit.fullCreditReq}
                                    </div>
                                  </div>
                                )}

                                {crit.partialCreditReq && (
                                  <div className="space-y-1">
                                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                      Partial Credit Conditions:
                                    </div>
                                    <div className="text-xs text-slate-800 leading-relaxed p-2.5 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap font-sans">
                                      {crit.partialCreditReq}
                                    </div>
                                  </div>
                                )}

                                {crit.zeroCreditCond && (
                                  <div className="space-y-1">
                                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                      Zero Credit Conditions:
                                    </div>
                                    <div className="text-xs text-slate-800 leading-relaxed p-2.5 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap font-sans">
                                      {crit.zeroCreditCond}
                                    </div>
                                  </div>
                                )}

                                {crit.examples && (
                                  <div className="space-y-1">
                                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                      Scoring Benchmark Examples:
                                    </div>
                                    <div className="text-xs text-slate-700 italic leading-relaxed p-2.5 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap font-sans">
                                      {crit.examples}
                                    </div>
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
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between bg-white">
                <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  Read-only research record
                </span>
                <button
                  type="button"
                  onClick={() => setShowIterationModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white transition-colors shadow-sm cursor-pointer"
                >
                  Close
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
