import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../api/client';
import { Question, SystemSettings } from '../../types';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Eye,
  Search,
  Layers,
  Check,
  Copy,
  Archive,
  ArrowRight,
  BookOpen,
  AlertTriangle,
  FolderPlus,
  ListPlus,
  ChevronDown,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { getHistoricalQuestionMapping } from '../../utils/questionMapping';

export const QuestionManager: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [_settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Tab State: 'TEST_1' (official research questions), 'BANK' (all reusable questions)
  const [selectedTab, setSelectedTab] = useState<'BANK' | 'TEST_1'>('TEST_1');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [bankFilter, setBankFilter] = useState<'ALL' | 'UNASSIGNED' | 'ASSIGNED'>('ALL');

  // Modals
  const [isCreateDropdownOpen, setIsCreateDropdownOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);
  const [assigningQuestion, setAssigningQuestion] = useState<Question | null>(null);

  // Form State
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Philippine Partnership Law');
  const [topic, setTopic] = useState('Partnership');
  const [testSet, setTestSet] = useState<string>('UNASSIGNED');
  const [scenario, setScenario] = useState('');
  const [modelAnswer, setModelAnswer] = useState('');
  const [answerComponent, setAnswerComponent] = useState('');
  const [ruleComponent, setRuleComponent] = useState('');
  const [applicationComponent, setApplicationComponent] = useState('');
  const [conclusionComponent, setConclusionComponent] = useState('');
  const [elementsText, setElementsText] = useState('');
  const [provisionsText, setProvisionsText] = useState('');
  const [caseCitationsText, setCaseCitationsText] = useState('');
  const [variationsText, setVariationsText] = useState('');
  const [approvalStatus, setApprovalStatus] = useState<string>('APPROVED');
  const [isActive, setIsActive] = useState(true);
  const [orderIndex, setOrderIndex] = useState(1);
  const [saving, setSaving] = useState(false);
  const [updatingActiveSet, setUpdatingActiveSet] = useState(false);

  // Assign Modal State
  const [targetTestSet, setTargetTestSet] = useState<'TEST_1' | 'TEST_2' | 'TEST_3'>('TEST_1');
  const [assignOrder, setAssignOrder] = useState<number>(1);
  const [assigning, setAssigning] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const isQuestionLocked = Boolean(editingQuestion && editingQuestion.usageCount && editingQuestion.usageCount > 0);

  const loadQuestionsAndSettings = async () => {
    setLoading(true);
    try {
      const [qRes, sRes] = await Promise.all([
        api.questions.list({ activeOnly: false, includeArchived: true }),
        api.models.getSettings(),
      ]);
      setQuestions(qRes.data || []);
      setSettings(sRes.data || null);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load question bank data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestionsAndSettings();
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCreateDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePublishTestSet = async (testSetId: 'TEST_1' | 'TEST_2' | 'TEST_3') => {
    setUpdatingActiveSet(true);
    setSuccessMessage(null);
    setError(null);
    try {
      const res = await api.models.publishTestSet(testSetId);
      setSettings(res.data);
      const testName = testSetId === 'TEST_1' ? 'Test 1' : testSetId === 'TEST_2' ? 'Test 2' : 'Test 3';
      setSuccessMessage(`${testName} published successfully. New student assessments will receive this test set.`);
    } catch (err: any) {
      setError(err.message || 'Failed to publish test');
    } finally {
      setUpdatingActiveSet(false);
    }
  };

  const handleArchiveTestSet = async (testSetId: 'TEST_1' | 'TEST_2' | 'TEST_3') => {
    setUpdatingActiveSet(true);
    setSuccessMessage(null);
    setError(null);
    try {
      const res = await api.models.archiveTestSet(testSetId);
      setSettings(res.data);
      const testName = testSetId === 'TEST_1' ? 'Test 1' : testSetId === 'TEST_2' ? 'Test 2' : 'Test 3';
      setSuccessMessage(`${testName} archived successfully.`);
    } catch (err: any) {
      setError(err.message || 'Failed to archive test');
    } finally {
      setUpdatingActiveSet(false);
    }
  };

  // Choice 1: Create and save directly to Question Bank
  const openCreateQuestionBankModal = () => {
    setIsCreateDropdownOpen(false);
    setEditingQuestion(null);
    const codeNum = String(questions.length + 1).padStart(2, '0');
    setCode(`BANK-Q${codeNum}`);
    setTitle('');
    setSubject('Philippine Partnership Law');
    setTopic('Partnership');
    setTestSet('UNASSIGNED');
    setScenario('');
    setModelAnswer('');
    setAnswerComponent('');
    setRuleComponent('');
    setApplicationComponent('');
    setConclusionComponent('');
    setElementsText('');
    setProvisionsText('');
    setCaseCitationsText('');
    setVariationsText('');
    setApprovalStatus('DRAFT');
    setIsActive(true);
    setOrderIndex(0);
    setIsEditorOpen(true);
  };

  // Choice 2: Select an existing question from Question Bank to assign to test
  const openSelectFromBankModal = () => {
    setIsCreateDropdownOpen(false);
    // Find first active unassigned question or first active question
    const defaultQ = questions.find((q) => !q.testSet && !q.isArchived) || questions.find((q) => !q.isArchived) || null;
    setAssigningQuestion(defaultQ);
    const target = selectedTab !== 'BANK' ? selectedTab : 'TEST_1';
    setTargetTestSet(target);
    const countInTarget = questions.filter((q) => q.testSet === target && !q.isArchived).length;
    setAssignOrder(countInTarget + 1);
    setIsAssignModalOpen(true);
  };

  const openEditModal = (q: Question) => {
    setEditingQuestion(q);
    setCode(q.code);
    setTitle(q.title);
    setSubject(q.subject || 'Philippine Partnership Law');
    setTopic(q.topic || 'Partnership');
    setTestSet(q.testSet || 'UNASSIGNED');
    setScenario(q.scenario);
    setModelAnswer(q.modelAnswer || '');
    setAnswerComponent(q.answerComponent || '');
    setRuleComponent(q.ruleComponent || '');
    setApplicationComponent(q.applicationComponent || '');
    setConclusionComponent(q.conclusionComponent || '');
    setElementsText((q.statutoryElements || []).join('\n'));
    setProvisionsText((q.relevantProvisions || []).join('\n'));
    setCaseCitationsText((q.caseCitations || []).join('\n'));
    setVariationsText((q.conceptVariations || []).join('\n'));
    setApprovalStatus(q.approvalStatus || 'APPROVED');
    setIsActive(q.isActive);
    setOrderIndex(q.orderIndex || 0);
    setIsEditorOpen(true);
  };

  const openPreview = (q: Question) => {
    setPreviewQuestion(q);
    setIsPreviewOpen(true);
  };

  const openAssignModalForQuestion = (q: Question) => {
    setAssigningQuestion(q);
    const target = (q.testSet as 'TEST_1' | 'TEST_2' | 'TEST_3') || 'TEST_1';
    setTargetTestSet(target);
    const countInTarget = questions.filter((x) => x.testSet === target && x.id !== q.id).length;
    setAssignOrder(q.orderIndex > 0 ? q.orderIndex : countInTarget + 1);
    setIsAssignModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMessage(null);

    const payload: Partial<Question> = {
      code: code.trim().toUpperCase(),
      title: title.trim(),
      subject: subject.trim(),
      topic: topic.trim(),
      testSet: testSet === 'UNASSIGNED' ? null : testSet,
      scenario: scenario.trim(),
      modelAnswer: modelAnswer.trim(),
      answerComponent: answerComponent.trim(),
      ruleComponent: ruleComponent.trim(),
      applicationComponent: applicationComponent.trim(),
      conclusionComponent: conclusionComponent.trim(),
      statutoryElements: elementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      relevantProvisions: provisionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      caseCitations: caseCitationsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      conceptVariations: variationsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      approvalStatus,
      isActive,
      orderIndex: Number(orderIndex) || 0,
    };

    try {
      if (editingQuestion) {
        await api.questions.update(editingQuestion.id, payload);
        setSuccessMessage(`Question ${payload.code} updated successfully.`);
      } else {
        await api.questions.create(payload);
        setSuccessMessage(`New question ${payload.code} saved to Question Bank.`);
      }
      setIsEditorOpen(false);
      await loadQuestionsAndSettings();
    } catch (err: any) {
      setError(err.message || 'Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (q: Question) => {
    try {
      setSuccessMessage(null);
      setError(null);
      const res = await api.questions.duplicate(q.id);
      setSuccessMessage(
        `Created revision ${res.data.code} in Question Bank from ${q.code}.`
      );
      await loadQuestionsAndSettings();
    } catch (err: any) {
      setError(err.message || 'Failed to duplicate question');
    }
  };

  const handleCreateRevisedCopy = async (sourceQ: Question) => {
    try {
      setSaving(true);
      setError(null);
      setSuccessMessage(null);
      const res = await api.questions.duplicate(sourceQ.id);
      const newQuestion = res.data;
      await loadQuestionsAndSettings();
      setSuccessMessage(
        `Created revised copy ${newQuestion.code} in Question Bank (DRAFT status). Original question ${sourceQ.code} and its historical evaluations remain locked and untouched.`
      );
      // Automatically open the new revision in the editor so the administrator can input approved corrections
      openEditModal(newQuestion);
    } catch (err: any) {
      setError(err.message || 'Failed to create revised copy');
    } finally {
      setSaving(false);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningQuestion) return;
    setAssigning(true);
    setError(null);
    setSuccessMessage(null);

    try {
      await api.questions.assignToTest(
        assigningQuestion.id,
        targetTestSet,
        Number(assignOrder) || undefined
      );
      const targetLabel = targetTestSet === 'TEST_1' ? 'Test 1' : targetTestSet === 'TEST_2' ? 'Test 2' : 'Test 3';
      setSuccessMessage(
        `Assigned question ${assigningQuestion.code} to ${targetLabel} (Position ${assignOrder}).`
      );
      setIsAssignModalOpen(false);
      await loadQuestionsAndSettings();
    } catch (err: any) {
      setError(err.message || 'Failed to assign question');
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveFromTest = async (q: Question) => {
    if (
      !window.confirm(
        `Remove question ${q.code} from ${q.testSet}? The question will remain safely stored in the Question Bank without affecting historical research evaluations.`
      )
    ) {
      return;
    }
    try {
      setSuccessMessage(null);
      setError(null);
      await api.questions.removeFromTest(q.id);
      setSuccessMessage(`Question ${q.code} returned to unassigned Question Bank.`);
      await loadQuestionsAndSettings();
    } catch (err: any) {
      setError(err.message || 'Failed to remove question from test');
    }
  };

  const handleToggleArchive = async (q: Question) => {
    const willArchive = !q.isArchived;
    const actionText = willArchive ? 'archive' : 'restore';
    if (!window.confirm(`Are you sure you want to ${actionText} question ${q.code}?`)) {
      return;
    }
    try {
      setSuccessMessage(null);
      setError(null);
      await api.questions.archive(q.id, willArchive);
      setSuccessMessage(`Question ${q.code} ${willArchive ? 'archived' : 'restored'} successfully.`);
      await loadQuestionsAndSettings();
    } catch (err: any) {
      setError(err.message || `Failed to ${actionText} question`);
    }
  };

  const handleDelete = async (q: Question) => {
    if (q.usageCount && q.usageCount > 0) {
      alert(
        `Question ${q.code} cannot be deleted because it is referenced by ${q.usageCount} historical student evaluations. Archive it instead to maintain academic research data integrity.`
      );
      return;
    }
    if (!window.confirm(`Are you sure you want to permanently delete unused question ${q.code}?`)) {
      return;
    }
    try {
      setSuccessMessage(null);
      setError(null);
      await api.questions.delete(q.id);
      setSuccessMessage(`Question ${q.code} deleted permanently.`);
      await loadQuestionsAndSettings();
    } catch (err: any) {
      setError(err.message || 'Failed to delete question');
    }
  };

  // Counts & Derived Sets
  const activeQuestions = questions.filter((q) => !q.isArchived);
  const test1Questions = questions.filter((q) => q.testSet === 'TEST_1' && !q.isArchived);
  const assignedQuestions = questions.filter((q) => Boolean(q.testSet) && !q.isArchived);
  const unassignedQuestions = questions.filter((q) => !q.testSet && !q.isArchived);
  const archivedQuestions = questions.filter((q) => q.isArchived);

  // Filtered list
  const filteredQuestions = questions.filter((q) => {
    // Tab filter (only active test questions in test tabs)
    if (selectedTab === 'TEST_1' && (q.testSet !== 'TEST_1' || q.isArchived)) return false;

    // Normal active bank view excludes archived unless statusFilter is specifically 'ARCHIVED'
    if (statusFilter === 'ARCHIVED') {
      if (!q.isArchived) return false;
    } else {
      if (q.isArchived) return false;
      if (statusFilter !== 'ALL' && q.approvalStatus !== statusFilter) return false;
    }

    // Sub-filter inside Question Bank tab
    if (selectedTab === 'BANK') {
      if (bankFilter === 'UNASSIGNED' && q.testSet) return false;
      if (bankFilter === 'ASSIGNED' && !q.testSet) return false;
    }

    // Search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const codeMatch = q.code.toLowerCase().includes(query);
      const titleMatch = q.title.toLowerCase().includes(query);
      const scenarioMatch = q.scenario.toLowerCase().includes(query);
      const topicMatch = (q.topic || '').toLowerCase().includes(query);
      const subjectMatch = (q.subject || '').toLowerCase().includes(query);
      if (!codeMatch && !titleMatch && !scenarioMatch && !topicMatch && !subjectMatch) {
        return false;
      }
    }

    return true;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto py-2">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Official Research Questions & Question Bank
          </h1>
        </div>

        {/* Create Question Two-Choice Action Dropdown */}
        <div className="relative shrink-0" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsCreateDropdownOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-semibold shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Question</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-300 ml-1" />
          </button>

          {isCreateDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-xl py-1 z-30 text-xs">
              <button
                type="button"
                onClick={openCreateQuestionBankModal}
                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-start gap-2.5 transition"
              >
                <FolderPlus className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Create & Save to Bank</div>
                  <div className="text-[11px] text-slate-500">
                    Draft a new legal scenario and save to Question Bank without test assignment
                  </div>
                </div>
              </button>

              <div className="border-t border-slate-100 my-1" />

              <button
                type="button"
                onClick={openSelectFromBankModal}
                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-start gap-2.5 transition"
              >
                <ListPlus className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Select Existing Question</div>
                  <div className="text-[11px] text-slate-500">
                    Pick a question from Question Bank and assign to Test 1, Test 2, or Test 3
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Success / Error Messages */}
      {successMessage && (
        <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-700 hover:text-rose-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Official Assessment Questions Overview (15 Hypo Questions) */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Official Research Questions · Test 1 (15 Questions)</h2>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            ACTIVE & FROZEN
          </span>
        </div>
        <div className="text-xs text-slate-600 font-medium bg-slate-50 px-3 py-2 rounded-md border border-slate-200 shrink-0 text-right">
          <div>Assigned Test Questions: <span className="font-bold text-slate-900">{test1Questions.length} / 15</span></div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">✓ Complete Dataset (105 Student Answers)</div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
        {/* Navigation Tabs Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          {/* Main Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setSelectedTab('TEST_1')}
              className={`px-3 py-1.5 rounded-md font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer ${
                selectedTab === 'TEST_1'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>Official Research Questions</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${selectedTab === 'TEST_1' ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-600'}`}>
                {test1Questions.length}/15
              </span>
            </button>

            <button
              onClick={() => setSelectedTab('BANK')}
              className={`px-3 py-1.5 rounded-md font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer ${
                selectedTab === 'BANK'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Question Bank (All Reusable)</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${selectedTab === 'BANK' ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-600'}`}>
                {activeQuestions.length}
              </span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search code, title, topic, or scenario..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        {/* Sub-Filters Toolbar (for Question Bank view) */}
        {selectedTab === 'BANK' && (
          <div className="px-4 py-2.5 bg-slate-100/60 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Assignment:</span>
              <div className="inline-flex rounded-md shadow-2xs bg-white p-0.5 border border-slate-200">
                {(['ALL', 'UNASSIGNED', 'ASSIGNED'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setBankFilter(filter)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition ${
                      bankFilter === filter
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {filter === 'ALL'
                      ? `All (${activeQuestions.length})`
                      : filter === 'UNASSIGNED'
                      ? `Unassigned (${unassignedQuestions.length})`
                      : `Assigned (${assignedQuestions.length})`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Approval Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPROVED">Lawyer-Approved</option>
                <option value="PENDING">Pending Review</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived ({archivedQuestions.length})</option>
              </select>
            </div>
          </div>
        )}

        {/* Table View */}
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading questions...</div>
        ) : filteredQuestions.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <p className="font-semibold text-slate-700 text-sm">No questions found.</p>
            <p className="text-slate-400 mt-1">Try adjusting your search query or status filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-3.5 w-12 text-center">#</th>
                  <th className="py-3 px-3.5 w-32">Question Code</th>
                  <th className="py-3 px-3 w-28">Test Set</th>
                  <th className="py-3 px-4">Title & Problem Scenario</th>
                  <th className="py-3 px-3.5 w-28">Status</th>
                  <th className="py-3 px-4 w-28 text-center">Official Evals</th>
                  <th className="py-3 px-4 text-right w-44">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredQuestions.map((q, idx) => (
                  <tr key={q.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-3.5 font-mono text-slate-400 font-medium text-center">
                      {q.testSet ? q.orderIndex || idx + 1 : '—'}
                    </td>
                    <td className="py-3.5 px-3.5">
                      <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-xs">
                        {q.code}
                      </span>
                      {getHistoricalQuestionMapping(q.code) && (
                        <span
                          className="text-[10px] text-slate-500 font-mono block mt-0.5"
                          title={`Attorney Draft Questionnaire #${getHistoricalQuestionMapping(q.code)?.attorneyDraftNumber} (${getHistoricalQuestionMapping(q.code)?.attorneyDraftCode})`}
                        >
                          Draft #{getHistoricalQuestionMapping(q.code)?.attorneyDraftNumber}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      {q.testSet ? (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[11px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200">
                          {q.testSet.replace('_', ' ')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200">
                          BANK ONLY
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <span>{q.title}</span>
                        {q.topic && (
                          <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                            {q.topic}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-600 line-clamp-2 mt-0.5 font-serif leading-relaxed text-xs">
                        {q.scenario}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                        {q.answerComponent && <span className="text-emerald-700 font-medium">✓ ARAC Components</span>}
                        <span>Elements: {q.statutoryElements?.length || 0}</span>
                        <span>•</span>
                        <span>Provisions: {q.relevantProvisions?.length || 0}</span>
                        {q.caseCitations && q.caseCitations.length > 0 && (
                          <>
                            <span>•</span>
                            <span>Citations: {q.caseCitations.length}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5">
                      {q.isArchived ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-300">
                          ARCHIVED
                        </span>
                      ) : q.approvalStatus === 'APPROVED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>APPROVED</span>
                        </span>
                      ) : q.approvalStatus === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          PENDING
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          DRAFT
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono text-xs">
                      {q.officialCount && q.officialCount > 0 ? (
                        <div>
                          <span
                            className="font-bold inline-block bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200"
                            title="Active Official Evaluations (7 Students × 3 Models × 3 Iterations = 63)"
                          >
                            {q.officialCount} Official
                          </span>
                          {q.usageCount && q.usageCount > q.officialCount && (
                            <span
                              className="text-[10px] text-slate-400 block mt-0.5 font-sans"
                              title={`Includes ${q.usageCount - q.officialCount} preliminary calibration, demo, or superseded records`}
                            >
                              ({q.usageCount} total DB)
                            </span>
                          )}
                        </div>
                      ) : q.usageCount && q.usageCount > 0 ? (
                        <div>
                          <span className="text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            0 Official
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5 font-sans">
                            ({q.usageCount} test/draft)
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                      {/* View Preview */}
                      <button
                        onClick={() => openPreview(q)}
                        className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition"
                        title="View Full Question & Model Answer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => openEditModal(q)}
                        className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition"
                        title="Edit Question"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Duplicate as Revision */}
                      <button
                        onClick={() => handleDuplicate(q)}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition"
                        title="Create Revised Copy for Attorney Correction"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      {/* Assign / Remove Test Assignment */}
                      {q.testSet ? (
                        <button
                          onClick={() => handleRemoveFromTest(q)}
                          className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-md transition"
                          title={`Remove from ${q.testSet} (Keep in Bank)`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => openAssignModalForQuestion(q)}
                          className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-md transition"
                          title="Assign to Test 1, 2, or 3"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Archive / Restore */}
                      <button
                        onClick={() => handleToggleArchive(q)}
                        className={`p-1.5 rounded-md transition ${
                          q.isArchived
                            ? 'text-emerald-600 hover:bg-emerald-50'
                            : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                        }`}
                        title={q.isArchived ? 'Restore Question' : 'Archive Question'}
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => handleDelete(q)}
                        disabled={Boolean(q.usageCount && q.usageCount > 0)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition disabled:opacity-30 disabled:hover:bg-transparent"
                        title={
                          q.usageCount && q.usageCount > 0
                            ? 'Cannot delete: referenced in research evaluations'
                            : 'Delete Question'
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Test-Level Controls Bar for individual Test views */}
        {selectedTab !== 'BANK' && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="text-slate-600">
              Showing questions currently assigned to{' '}
              <span className="font-bold text-slate-900">
                {selectedTab === 'TEST_1' ? 'Test 1' : selectedTab === 'TEST_2' ? 'Test 2' : 'Test 3'}
              </span>
              . Only questions in active tests appear in student assessments.
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={updatingActiveSet}
                onClick={() => handleArchiveTestSet(selectedTab)}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md font-semibold transition disabled:opacity-50"
              >
                Archive Test
              </button>

              <button
                type="button"
                disabled={updatingActiveSet}
                onClick={() => handlePublishTestSet(selectedTab)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md font-semibold transition disabled:opacity-50 shadow-xs"
              >
                Publish Test to Students
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail / Preview Modal */}
      {isPreviewOpen && previewQuestion && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                  {previewQuestion.code}
                </span>
                <h3 className="font-bold text-base text-slate-900">{previewQuestion.title}</h3>
              </div>
              <button
                onClick={() => setIsPreviewOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Meta tags */}
              <div className="flex flex-wrap items-center gap-2 pb-2">
                <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded font-medium">
                  Subject: {previewQuestion.subject || 'Philippine Partnership Law'}
                </span>
                {previewQuestion.topic && (
                  <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded font-medium">
                    Topic: {previewQuestion.topic}
                  </span>
                )}
                <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded font-mono font-bold">
                  {previewQuestion.testSet ? previewQuestion.testSet.replace('_', ' ') : 'QUESTION BANK ONLY'}
                </span>
                <span className="bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded font-bold font-mono">
                  {previewQuestion.approvalStatus || 'APPROVED'}
                </span>
                {previewQuestion.officialCount !== undefined ? (
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded font-medium">
                    Official Research Evaluations: <strong>{previewQuestion.officialCount}</strong>
                    {previewQuestion.usageCount && previewQuestion.usageCount > previewQuestion.officialCount && (
                      <span className="text-xs text-emerald-600 ml-1.5 font-normal">
                        ({previewQuestion.usageCount} total database records)
                      </span>
                    )}
                  </span>
                ) : previewQuestion.usageCount !== undefined && (
                  <span className="bg-blue-50 text-blue-800 px-2.5 py-1 rounded font-medium">
                    Historical Evaluations: {previewQuestion.usageCount}
                  </span>
                )}
              </div>

              {/* Factual Scenario */}
              <div>
                <span className="text-slate-700 font-bold uppercase tracking-wider block mb-1">
                  Factual Legal Scenario
                </span>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md font-serif text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {previewQuestion.scenario}
                </div>
              </div>

              {/* Lawyer-Approved Reference Answer */}
              <div>
                <span className="text-slate-700 font-bold uppercase tracking-wider block mb-1">
                  Lawyer-Approved Model Reference Answer
                </span>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md font-serif text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {previewQuestion.modelAnswer || 'No model answer specified.'}
                </div>
              </div>

              {/* ARAC Breakdown Components */}
              {(previewQuestion.answerComponent ||
                previewQuestion.ruleComponent ||
                previewQuestion.applicationComponent ||
                previewQuestion.conclusionComponent) && (
                <div className="space-y-2">
                  <span className="text-slate-700 font-bold uppercase tracking-wider block">
                    Structured ARAC Reference Breakdown
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {previewQuestion.answerComponent && (
                      <div className="p-3 bg-amber-50/50 border border-amber-200 rounded-md">
                        <span className="font-bold text-amber-900 block mb-1">Answer Component (15%)</span>
                        <p className="font-serif text-slate-800 whitespace-pre-wrap">{previewQuestion.answerComponent}</p>
                      </div>
                    )}
                    {previewQuestion.ruleComponent && (
                      <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-md">
                        <span className="font-bold text-blue-900 block mb-1">Rule Component (30%)</span>
                        <p className="font-serif text-slate-800 whitespace-pre-wrap">{previewQuestion.ruleComponent}</p>
                      </div>
                    )}
                    {previewQuestion.applicationComponent && (
                      <div className="p-3 bg-emerald-50/50 border border-emerald-200 rounded-md">
                        <span className="font-bold text-emerald-900 block mb-1">Application Component (30%)</span>
                        <p className="font-serif text-slate-800 whitespace-pre-wrap">{previewQuestion.applicationComponent}</p>
                      </div>
                    )}
                    {previewQuestion.conclusionComponent && (
                      <div className="p-3 bg-purple-50/50 border border-purple-200 rounded-md">
                        <span className="font-bold text-purple-900 block mb-1">Conclusion Component (10%)</span>
                        <p className="font-serif text-slate-800 whitespace-pre-wrap">{previewQuestion.conclusionComponent}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Statutory Elements & Legal Provisions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <span className="font-bold text-slate-800 block mb-1.5">Required Statutory Elements</span>
                  {previewQuestion.statutoryElements && previewQuestion.statutoryElements.length > 0 ? (
                    <ul className="space-y-1 list-disc list-inside text-slate-700 font-serif">
                      {previewQuestion.statutoryElements.map((elem, i) => (
                        <li key={i}>{elem}</li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-slate-400">None specified</span>
                  )}
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <span className="font-bold text-slate-800 block mb-1.5">Relevant Legal Provisions</span>
                  {previewQuestion.relevantProvisions && previewQuestion.relevantProvisions.length > 0 ? (
                    <ul className="space-y-1 list-disc list-inside text-slate-700 font-serif">
                      {previewQuestion.relevantProvisions.map((prov, i) => (
                        <li key={i}>{prov}</li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-slate-400">None specified</span>
                  )}
                </div>
              </div>

              {/* Citations & Acceptable Variations */}
              {previewQuestion.caseCitations && previewQuestion.caseCitations.length > 0 && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <span className="font-bold text-slate-800 block mb-1.5">Supporting Case Citations</span>
                  <ul className="space-y-1 list-disc list-inside text-slate-700 font-serif">
                    {previewQuestion.caseCitations.map((cite, i) => (
                      <li key={i}>{cite}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                onClick={() => setIsPreviewOpen(false)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-md text-xs font-semibold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign to Test Modal */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <ListPlus className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  Assign Question to Assessment Test
                </h3>
              </div>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Selected Question</label>
                <select
                  value={assigningQuestion?.id || ''}
                  onChange={(e) => {
                    const found = questions.find((q) => q.id === e.target.value);
                    setAssigningQuestion(found || null);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white text-slate-800 font-medium"
                >
                  {activeQuestions.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.code} — {q.title} {q.testSet ? `(Currently in ${q.testSet})` : '(Unassigned)'}
                    </option>
                  ))}
                </select>
              </div>

              {assigningQuestion && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-slate-600 font-serif leading-relaxed line-clamp-3">
                  {assigningQuestion.scenario}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Assessment Test</label>
                  <select
                    value={targetTestSet}
                    onChange={(e) => {
                      const newTarget = e.target.value as 'TEST_1' | 'TEST_2' | 'TEST_3';
                      setTargetTestSet(newTarget);
                      const countInTarget = questions.filter(
                        (x) => x.testSet === newTarget && x.id !== assigningQuestion?.id
                      ).length;
                      setAssignOrder(countInTarget + 1);
                    }}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white font-medium"
                  >
                    <option value="TEST_1">Test 1 (Formation & Personality)</option>
                    <option value="TEST_2">Test 2 (Types & Obligations)</option>
                    <option value="TEST_3">Test 3 (Management & Contributions)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Order Index (1–15)</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    required
                    value={assignOrder}
                    onChange={(e) => setAssignOrder(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-md text-indigo-900 text-[11px] leading-relaxed">
                Assigning this question makes it visible to students taking{' '}
                <span className="font-bold">
                  {targetTestSet === 'TEST_1' ? 'Test 1' : targetTestSet === 'TEST_2' ? 'Test 2' : 'Test 3'}
                </span>
                . The question remains permanently preserved in the Question Bank.
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-3.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning || !assigningQuestion}
                  className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md font-semibold transition disabled:opacity-50"
                >
                  {assigning ? 'Assigning...' : 'Confirm Test Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Question Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <h3 className="font-bold text-base text-slate-900">
                  {editingQuestion ? 'Question Details & Reference Answer' : 'Create Question Bank Entry'}
                </h3>
                {editingQuestion && (
                  <span className="px-2.5 py-0.5 font-mono text-xs font-bold bg-slate-900 text-white rounded border border-slate-700 shadow-2xs">
                    {editingQuestion.code}
                  </span>
                )}
              </div>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Historical Attorney Draft Mapping Indicator */}
            {editingQuestion && getHistoricalQuestionMapping(editingQuestion.code) && (
              <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-md flex items-center justify-between gap-2 text-xs text-blue-900">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <span className="font-bold">Historical Attorney Draft Mapping: </span>
                    <span>
                      Questionnaire #{getHistoricalQuestionMapping(editingQuestion.code)?.attorneyDraftNumber} (Draft Code:{' '}
                      <span className="font-mono font-semibold">
                        {getHistoricalQuestionMapping(editingQuestion.code)?.attorneyDraftCode}
                      </span>
                      ) · {getHistoricalQuestionMapping(editingQuestion.code)?.topicSummary}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Immutability Warning & Create Revised Copy Action */}
            {isQuestionLocked && editingQuestion && (
              <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <div className="font-bold flex items-center gap-2">
                      <span>Model Reference Answer Locked for Research Integrity</span>
                      <span className="bg-amber-200/80 text-amber-900 font-mono text-[10px] px-1.5 py-0.2 rounded font-bold">
                        {editingQuestion.usageCount} Historical Evals Attached
                      </span>
                    </div>
                    <div className="text-[11px] leading-relaxed text-amber-800">
                      This question is referenced by submitted student evaluations. The scenario and lawyer-approved model reference answer are
                      permanently locked to preserve academic research reproducibility. To prepare corrections for review, create a
                      revised copy.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreateRevisedCopy(editingQuestion)}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-amber-800 hover:bg-amber-900 text-white rounded font-semibold text-xs transition shadow-xs shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Create Revised Copy</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSaveQuestion} className="space-y-4 text-xs">
              {/* Row 1: Code, Subject, Topic */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Question Code {editingQuestion && <span className="text-slate-400 font-normal">(Locked)</span>}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingQuestion)}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="e.g. BANK-Q01 or TEST1-Q01"
                    className={`w-full px-3 py-1.5 border border-slate-300 rounded-md font-mono text-slate-900 font-semibold ${
                      editingQuestion ? 'bg-slate-100 cursor-not-allowed text-slate-500' : 'bg-white'
                    }`}
                  />
                  {editingQuestion && (
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      Question code is immutable to preserve foreign key linkages and evaluation lineage.
                    </span>
                  )}
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Philippine Partnership Law"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Legal Topic</label>
                  <input
                    type="text"
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Formation & Juridical Personality"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
              </div>

              {/* Row 2: Title */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Question Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Essential Requisites of a Valid Partnership"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-slate-900 font-medium"
                />
              </div>

              {/* Row 3: Assignment & Approval */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assessment Test Assignment</label>
                  <select
                    value={testSet}
                    onChange={(e) => setTestSet(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white text-slate-800 font-medium"
                  >
                    <option value="UNASSIGNED">Unassigned (Question Bank Only)</option>
                    <option value="TEST_1">Test 1 (Formation & Personality)</option>
                    <option value="TEST_2">Test 2 (Types & Obligations)</option>
                    <option value="TEST_3">Test 3 (Management & Contributions)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Order Index in Test</label>
                  <input
                    type="number"
                    min="0"
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Lawyer Approval Status</label>
                  <select
                    value={approvalStatus}
                    onChange={(e) => setApprovalStatus(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md bg-white text-slate-800 font-medium"
                  >
                    <option value="APPROVED">Approved by Legal Expert</option>
                    <option value="PENDING">Pending Expert Review</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>
              </div>

              {/* Factual Scenario */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 block">
                    Factual Scenario (Problem Presented to Student)
                  </label>
                  {isQuestionLocked && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                      <Lock className="w-3 h-3 text-amber-700" /> Locked Ground Truth
                    </span>
                  )}
                </div>
                <textarea
                  rows={4}
                  required
                  readOnly={isQuestionLocked}
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value)}
                  placeholder="Enter the problem scenario facts presented to the student..."
                  className={`w-full p-3 border border-slate-300 rounded-md font-serif text-slate-800 text-xs ${
                    isQuestionLocked ? 'bg-slate-50 cursor-not-allowed text-slate-600' : 'bg-white'
                  }`}
                />
              </div>

              {/* Lawyer-Approved Reference Answer */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 block">
                    Lawyer-Approved Model Reference Answer
                  </label>
                  {isQuestionLocked && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                      <Lock className="w-3 h-3 text-amber-700" /> Locked Ground Truth
                    </span>
                  )}
                </div>
                <textarea
                  rows={4}
                  required
                  readOnly={isQuestionLocked}
                  value={modelAnswer}
                  onChange={(e) => setModelAnswer(e.target.value)}
                  placeholder="Enter authoritative model answer for semantic grounding..."
                  className={`w-full p-3 border border-slate-300 rounded-md font-serif text-slate-800 text-xs ${
                    isQuestionLocked ? 'bg-slate-50 cursor-not-allowed text-slate-600' : 'bg-white'
                  }`}
                />
                {isQuestionLocked && (
                  <p className="text-[11px] text-amber-800 mt-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>
                      Model reference answer is locked because historical evaluations depend on it. Use{' '}
                      <strong>Create Revised Copy</strong> above to author an updated reference answer.
                    </span>
                  </p>
                )}
              </div>

              {/* ARAC Breakdown Components */}
              <div className="space-y-2 border border-slate-200 rounded-md p-3.5 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 block text-xs">
                    Structured ARAC Component Breakdown (Recommended for AI Rubric Alignment)
                  </span>
                  {isQuestionLocked && (
                    <span className="text-[10px] text-slate-500 font-medium">Locked for Research Integrity</span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Answer Component (15%)</label>
                    <textarea
                      rows={2}
                      readOnly={isQuestionLocked}
                      value={answerComponent}
                      onChange={(e) => setAnswerComponent(e.target.value)}
                      placeholder="Direct categorical answer to the legal issue..."
                      className={`w-full p-2 border border-slate-300 rounded-md font-serif text-xs ${
                        isQuestionLocked ? 'bg-slate-50 cursor-not-allowed text-slate-600' : 'bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Rule Component (30%)</label>
                    <textarea
                      rows={2}
                      readOnly={isQuestionLocked}
                      value={ruleComponent}
                      onChange={(e) => setRuleComponent(e.target.value)}
                      placeholder="Relevant statutory rules and legal doctrines..."
                      className={`w-full p-2 border border-slate-300 rounded-md font-serif text-xs ${
                        isQuestionLocked ? 'bg-slate-50 cursor-not-allowed text-slate-600' : 'bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Application Component (30%)</label>
                    <textarea
                      rows={2}
                      readOnly={isQuestionLocked}
                      value={applicationComponent}
                      onChange={(e) => setApplicationComponent(e.target.value)}
                      placeholder="Application of statutory rule to the scenario facts..."
                      className={`w-full p-2 border border-slate-300 rounded-md font-serif text-xs ${
                        isQuestionLocked ? 'bg-slate-50 cursor-not-allowed text-slate-600' : 'bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Conclusion Component (10%)</label>
                    <textarea
                      rows={2}
                      readOnly={isQuestionLocked}
                      value={conclusionComponent}
                      onChange={(e) => setConclusionComponent(e.target.value)}
                      placeholder="Final legal resolution and conclusion..."
                      className={`w-full p-2 border border-slate-300 rounded-md font-serif text-xs ${
                        isQuestionLocked ? 'bg-slate-50 cursor-not-allowed text-slate-600' : 'bg-white'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Elements & Provisions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Required Statutory Elements (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={elementsText}
                    onChange={(e) => setElementsText(e.target.value)}
                    placeholder="e.g. Agreement to contribute money, property, or industry&#10;Intention to divide profits among partners"
                    className="w-full p-2.5 border border-slate-300 rounded-md font-serif text-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Relevant Provisions / Citations (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={provisionsText}
                    onChange={(e) => setProvisionsText(e.target.value)}
                    placeholder="e.g. Article 1767, Civil Code&#10;Article 1769, Civil Code"
                    className="w-full p-2.5 border border-slate-300 rounded-md font-mono text-slate-800 text-xs"
                  />
                </div>
              </div>

              {/* Citations & Concept Variations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Supporting Case Citations (optional, one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={caseCitationsText}
                    onChange={(e) => setCaseCitationsText(e.target.value)}
                    placeholder="e.g. Pascual v. CIR, 166 SCRA 560&#10;Heirs of Tan Eng Kee v. CA, 341 SCRA 740"
                    className="w-full p-2 border border-slate-300 rounded-md font-serif text-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Acceptable Phrasing Variations (optional, one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={variationsText}
                    onChange={(e) => setVariationsText(e.target.value)}
                    placeholder="e.g. Valid partnership formed&#10;Parties intended to divide profits"
                    className="w-full p-2 border border-slate-300 rounded-md font-serif text-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveCheck"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                />
                <label htmlFor="isActiveCheck" className="text-slate-800 font-semibold cursor-pointer">
                  Active (Eligible for assignment & assessment)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-3.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md font-semibold transition"
                >
                  {saving ? 'Saving...' : editingQuestion ? 'Update Question' : 'Save to Question Bank'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
