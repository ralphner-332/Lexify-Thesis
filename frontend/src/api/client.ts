import {
  User,
  Question,
  Rubric,
  AgentVersion,
  AuditLog,
  AssessmentSession,
  SessionReviewChecklist,
  StudentEvaluationFeedback,
  AdminEvaluation,
  ExpertQueueItem,
  ExpertSubmissionDetail,
  ComparisonItem,
  ComparisonSummary,
  RefinementLog,
  V3ReviewQueueItem,
  V3EvaluationReviewDetail,
  FinalEvaluationRecord,
  SurveyQuestionnaire,
  SurveyResponse,
  SurveySummaryMetrics,
  ProgressionAnalytics,
  AcademicReportData,
  SystemSettings,
  RubricAssignment,
  IterationEvaluationHistoryItem,
} from '../types';

const API_BASE = '/api';

class ApiClient {
  private getToken(): string | null {
    return localStorage.getItem('lexify_token') || localStorage.getItem('yawa_token');
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const text = await response.text();
    let data: any = {};
    if (text && text.trim().length > 0) {
      try {
        data = JSON.parse(text);
      } catch {
        if (!response.ok) {
          throw new Error(`Server returned HTTP ${response.status}: ${text.slice(0, 100)}`);
        }
        throw new Error(`Invalid JSON response from server: ${text.slice(0, 100)}`);
      }
    }

    if (!response.ok) {
      throw new Error(data?.error || `HTTP error ${response.status}`);
    }

    return data;
  }

  // --- Auth APIs ---
  auth = {
    register: async (data: { name: string; email: string; password: string; confirmPassword?: string }) => {
      const res = await this.request<{ success: boolean; message: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return res;
    },

    login: async (credentials: { email: string; password?: string }) => {
      const res = await this.request<{ success: boolean; token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password || 'Password123!',
        }),
      });
      if (!res || !res.token || !res.user) {
        throw new Error('Invalid authentication response from server.');
      }
      return { token: res.token, user: res.user };
    },

    quickLogin: async (role: string) => {
      const res = await this.request<{ success: boolean; token: string; user: User }>('/auth/quick-login', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      if (!res || !res.token || !res.user) {
        throw new Error('Invalid quick-login response from server.');
      }
      return { token: res.token, user: res.user };
    },

    me: async () => {
      const res = await this.request<{ success: boolean; user: User }>('/auth/me');
      if (!res || !res.user) {
        throw new Error('Failed to retrieve user profile.');
      }
      return { user: res.user };
    },

    acceptDisclaimer: async () => {
      const res = await this.request<{ success: boolean; disclaimerAcceptedAt: string; message: string }>(
        '/auth/accept-disclaimer',
        { method: 'POST' }
      );
      return { disclaimerAcceptedAt: res.disclaimerAcceptedAt };
    },
  };

  // --- Questions APIs ---
  questions = {
    list: async (
      options?:
        | boolean
        | {
            activeOnly?: boolean;
            testSet?: string;
            search?: string;
            status?: string;
            includeArchived?: boolean;
          },
      legacyTestSet?: string
    ) => {
      const params = new URLSearchParams();
      if (typeof options === 'boolean') {
        if (options) params.append('activeOnly', 'true');
        if (legacyTestSet && legacyTestSet !== 'ALL') params.append('testSet', legacyTestSet);
      } else if (options) {
        if (options.activeOnly) params.append('activeOnly', 'true');
        if (options.includeArchived) params.append('includeArchived', 'true');
        if (options.testSet && options.testSet !== 'ALL') params.append('testSet', options.testSet);
        if (options.search) params.append('search', options.search);
        if (options.status && options.status !== 'ALL') params.append('status', options.status);
      }
      const queryStr = params.toString();
      const endpoint = queryStr ? `/questions?${queryStr}` : '/questions';
      return this.request<{ success: boolean; data: Question[] }>(endpoint);
    },

    getAll: async (testSet?: string) => {
      const params = new URLSearchParams();
      if (testSet && testSet !== 'ALL') params.append('testSet', testSet);
      const queryStr = params.toString();
      const endpoint = queryStr ? `/questions?${queryStr}` : '/questions';
      return this.request<{ success: boolean; data: Question[] }>(endpoint);
    },

    getById: async (id: string) => {
      return this.request<{ success: boolean; data: Question }>(`/questions/${id}`);
    },

    create: async (data: Partial<Question>) => {
      return this.request<{ success: boolean; data: Question }>('/questions', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    update: async (id: string, data: Partial<Question>) => {
      return this.request<{ success: boolean; data: Question }>(`/questions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    duplicate: async (
      id: string,
      payload?: { customCode?: string; customTitle?: string; targetTestSet?: string | null }
    ) => {
      return this.request<{ success: boolean; data: Question }>(`/questions/${id}/duplicate`, {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      });
    },

    assignToTest: async (id: string, testSet: string, orderIndex?: number) => {
      return this.request<{ success: boolean; data: Question }>(`/questions/${id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ testSet, orderIndex }),
      });
    },

    removeFromTest: async (id: string) => {
      return this.request<{ success: boolean; data: Question }>(`/questions/${id}/remove-from-test`, {
        method: 'POST',
      });
    },

    archive: async (id: string, isArchived: boolean = true) => {
      return this.request<{ success: boolean; data: Question }>(`/questions/${id}/archive`, {
        method: 'POST',
        body: JSON.stringify({ isArchived }),
      });
    },

    delete: async (id: string) => {
      return this.request<{ success: boolean; message: string }>(`/questions/${id}`, {
        method: 'DELETE',
      });
    },
  };

  // --- Rubrics APIs ---
  rubrics = {
    list: async (filters?: { model?: string; iteration?: string; status?: string; comparisonMode?: string }) => {
      const params = new URLSearchParams();
      if (filters?.model && filters.model !== 'ALL_MODELS') params.append('model', filters.model);
      if (filters?.iteration && filters.iteration !== 'ALL_ITERATIONS') params.append('iteration', filters.iteration);
      if (filters?.status && filters.status !== 'ALL_STATUSES') params.append('status', filters.status);
      if (filters?.comparisonMode) params.append('comparisonMode', filters.comparisonMode);
      const q = params.toString();
      return this.request<{ success: boolean; data: Rubric[] }>(q ? `/rubrics?${q}` : '/rubrics');
    },

    getAll: async () => {
      return this.request<{ success: boolean; data: Rubric[] }>('/rubrics');
    },

    getDefault: async () => {
      return this.request<{ success: boolean; data: Rubric }>('/rubrics/default');
    },

    getActive: async () => {
      return this.request<{ success: boolean; data: Rubric }>('/rubrics/active');
    },

    getAssignment: async (modelSlot: string, iterationTag?: string) => {
      return this.request<{ success: boolean; data: Rubric; modelSlot: string; iterationTag: string }>(
        `/rubrics/assignment?modelSlot=${encodeURIComponent(modelSlot)}&iterationTag=${encodeURIComponent(iterationTag || 'V1')}`
      );
    },

    setActive: async (id: string) => {
      return this.request<{ success: boolean; message: string; data: Rubric }>(`/rubrics/${id}/set-active`, {
        method: 'POST',
      });
    },

    approve: async (id: string) => {
      return this.request<{ success: boolean; message: string; data: Rubric }>(`/rubrics/${id}/approve`, {
        method: 'POST',
      });
    },

    lock: async (id: string) => {
      return this.request<{ success: boolean; message: string; data: Rubric }>(`/rubrics/${id}/lock`, {
        method: 'POST',
      });
    },

    archive: async (id: string) => {
      return this.request<{ success: boolean; message: string; data: Rubric }>(`/rubrics/${id}/archive`, {
        method: 'POST',
      });
    },

    compare: async (id1: string, id2: string) => {
      return this.request<{ success: boolean; data: any }>(
        `/rubrics/compare?id1=${encodeURIComponent(id1)}&id2=${encodeURIComponent(id2)}`
      );
    },

    validateWeights: async (weights: Record<string, number>) => {
      return this.request<{ success: boolean; data: { isValid: boolean; totalWeight: number; errors: string[] } }>(
        '/rubrics/validate',
        {
          method: 'POST',
          body: JSON.stringify({ weights }),
        }
      );
    },

    duplicate: async (id: string, options?: { name?: string; version?: string; targetModel?: string; targetIteration?: string; changeJustification?: string; comparisonMode?: string }) => {
      return this.request<{ success: boolean; message: string; data: Rubric }>(`/rubrics/${id}/duplicate`, {
        method: 'POST',
        body: JSON.stringify(options || {}),
      });
    },

    getUsage: async (id: string) => {
      return this.request<{ success: boolean; data: { rubricId: string; isUsedInSubmittedEvaluations: boolean; evaluationCount: number } }>(
        `/rubrics/${id}/usage`
      );
    },

    save: async (data: Partial<Rubric> & { criteria: any[] }) => {
      return this.request<{ success: boolean; data: Rubric }>('/rubrics', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    create: async (data: Partial<Rubric> & { criteria: any[] }) => {
      return this.request<{ success: boolean; data: Rubric }>('/rubrics', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    update: async (id: string, data: Partial<Rubric> & { criteria?: any[] }) => {
      return this.request<{ success: boolean; data: Rubric }>(`/rubrics/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    delete: async (id: string) => {
      return this.request<{ success: boolean; message: string }>(`/rubrics/${id}`, {
        method: 'DELETE',
      });
    },

    getAssignments: async (iteration?: string) => {
      const q = iteration && iteration !== 'ALL' ? `?iteration=${encodeURIComponent(iteration)}` : '';
      return this.request<{ success: boolean; data: RubricAssignment[] }>(`/rubrics/assignments${q}`);
    },

    saveAssignment: async (data: {
      iterationTag: string;
      modelSlot: string;
      rubricId: string;
      comparisonMode?: string;
      notes?: string;
    }) => {
      return this.request<{ success: boolean; message: string; data: RubricAssignment }>('/rubrics/assignments', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    validateAssignments: async (iteration?: string) => {
      const q = iteration && iteration !== 'ALL' ? `?iteration=${encodeURIComponent(iteration)}` : '';
      return this.request<{
        success: boolean;
        data: {
          isValid: boolean;
          iterationTag: string;
          comparisonMode: string;
          isCommonRubric: boolean;
          modelStatuses: Record<string, any>;
          assignedRubricVersions: Record<string, string>;
          errors: string[];
          warnings: string[];
        };
      }>(`/rubrics/assignments/validate${q}`);
    },

    submitReview: async (id: string) => {
      return this.request<{ success: boolean; message: string; data: Rubric }>(`/rubrics/${id}/submit-review`, {
        method: 'POST',
      });
    },

    setResearchApproval: async (id: string, isApproved: boolean) => {
      return this.request<{ success: boolean; message: string; data: Rubric }>(`/rubrics/${id}/research-approval`, {
        method: 'POST',
        body: JSON.stringify({ isApproved }),
      });
    },

    regrade: async (payload: { evaluationId: string; targetRubricId: string; notes?: string }) => {
      return this.request<{
        success: boolean;
        message: string;
        data: { originalEvaluation: any; regradedEvaluation: any };
      }>('/rubrics/regrade', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    getHistory: async (filters?: { iterationTag?: string; modelSlot?: string; sessionId?: string }) => {
      const params = new URLSearchParams();
      if (filters?.iterationTag && filters.iterationTag !== 'ALL') params.append('iterationTag', filters.iterationTag);
      if (filters?.modelSlot && filters.modelSlot !== 'ALL') params.append('modelSlot', filters.modelSlot);
      if (filters?.sessionId) params.append('sessionId', filters.sessionId);
      const q = params.toString();
      return this.request<{ success: boolean; data: IterationEvaluationHistoryItem[] }>(
        q ? `/rubrics/history?${q}` : '/rubrics/history'
      );
    },

    getModelCriteria: async (modelSlot: string, iterationTag: string) => {
      return this.request<{
        success: boolean;
        data: {
          modelSlot: string;
          modelDisplayName: string;
          iterationTag: string;
          rubricId: string;
          rubricName: string;
          version: string;
          status: string;
          isLocked: boolean;
          isV1Baseline: boolean;
          updatedAt: string;
          criteria: {
            Form: string;
            Answer: string;
            Rule: string;
            Application: string;
            Conclusion: string;
          };
          weights: {
            Form: number;
            Answer: number;
            Rule: number;
            Application: number;
            Conclusion: number;
          };
        };
      }>(`/rubrics/model-criteria?modelSlot=${encodeURIComponent(modelSlot)}&iterationTag=${encodeURIComponent(iterationTag)}`);
    },

    saveModelCriteria: async (payload: {
      modelSlot: string;
      iterationTag: string;
      criteria: {
        Form: string;
        Answer: string;
        Rule: string;
        Application: string;
        Conclusion: string;
      };
      createDraftForV1?: boolean;
    }) => {
      return this.request<{
        success: boolean;
        message: string;
        data: any;
      }>('/rubrics/model-criteria', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    listShared: async (includeAll = false) => {
      const q = includeAll ? '?includeAll=true' : '';
      return this.request<{
        success: boolean;
        data: Array<{
          id: string;
          name: string;
          customLabel: string;
          description: string;
          version: string;
          status: string;
          category?: string;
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
          }>;
        }>;
      }>(`/rubrics/shared${q}`);
    },

    getAuditBreakdown: async () => {
      return this.request<{
        success: boolean;
        data: {
          totalCount: number;
          baselineCount: number;
          adminSharedCount: number;
          archivedDraftCount?: number;
          legacyCount: number;
          testFixtureCount: number;
          attorneyRefCount: number;
          activeDropdownCount: number;
          records: Array<{
            id: string;
            name: string;
            customLabel: string;
            category: string;
            targetModel: string;
            targetIteration: string;
            version: string;
            status: string;
            isLocked: boolean;
            isDefault: boolean;
            evaluationCount: number;
            createdAt: string;
          }>;
        };
      }>('/rubrics/shared/audit-breakdown');
    },

    assignShared: async (id: string, iteration = 'V1') => {
      return this.request<{
        success: boolean;
        message: string;
      }>(`/rubrics/shared/${encodeURIComponent(id)}/assign`, {
        method: 'POST',
        body: JSON.stringify({ iteration }),
      });
    },

    getShared: async (id: string) => {
      return this.request<{
        success: boolean;
        data: {
          id: string;
          name: string;
          customLabel: string;
          description: string;
          version: string;
          status: string;
          category?: string;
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
          }>;
        };
      }>(`/rubrics/shared/${encodeURIComponent(id)}`);
    },

    saveShared: async (payload: {
      id?: string;
      label: string;
      description?: string;
      version?: string;
      status?: string;
      criteria: Array<{
        name: string;
        weightPercent: number;
        description: string;
        detailedInstructions?: string;
        maxPoints?: number;
      }>;
      isNewVersion?: boolean;
      parentRubricId?: string;
    }) => {
      return this.request<{
        success: boolean;
        message: string;
        data: any;
      }>('/rubrics/shared', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    duplicateShared: async (id: string, newLabel?: string) => {
      return this.request<{
        success: boolean;
        message: string;
        data: any;
      }>(`/rubrics/shared/${encodeURIComponent(id)}/duplicate`, {
        method: 'POST',
        body: JSON.stringify({ newLabel }),
      });
    },

    archiveDraft: async (id: string) => {
      return this.request<{
        success: boolean;
        message: string;
        archivedRubric: any;
      }>(`/rubrics/shared/${encodeURIComponent(id)}/archive`, {
        method: 'POST',
      });
    },
  };

  // --- Expert Agreement Analysis APIs ---
  agreementAnalysis = {
    get: async (params?: { iteration?: string; mode?: 'BASELINE' | 'MODEL_SPECIFIC'; modelSlot?: string }) => {
      const q = new URLSearchParams();
      if (params?.iteration) q.append('iteration', params.iteration);
      if (params?.mode) q.append('mode', params.mode);
      if (params?.modelSlot) q.append('modelSlot', params.modelSlot);
      const queryStr = q.toString();
      return this.request<{ success: boolean; data: any }>(
        queryStr ? `/agreement-analysis?${queryStr}` : '/agreement-analysis'
      );
    },
  };

  // --- Agent Version APIs ---
  agentVersions = {
    list: async () => {
      return this.request<{ success: boolean; data: AgentVersion[] }>('/agent-versions');
    },

    getAll: async () => {
      return this.request<{ success: boolean; data: AgentVersion[] }>('/agent-versions');
    },

    getActive: async () => {
      return this.request<{ success: boolean; data: AgentVersion }>('/agent-versions/active');
    },

    create: async (data: Partial<AgentVersion>) => {
      return this.request<{ success: boolean; data: AgentVersion }>('/agent-versions', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    branch: async (data: {
      parentVersionTag: string;
      newVersionTag: string;
      label: string;
      description: string;
      systemInstructions?: string;
      skillsDefinition?: Record<string, any>;
      rubricSnapshot?: Record<string, any>;
      evaluationPatterns?: Record<string, any>;
      modelConfig?: any;
      changelogEntry: {
        component: string;
        changeSummary: string;
        rationale: string;
        linkedRefinementIds: string[];
      };
    }) => {
      return this.request<{ success: boolean; message: string; data: AgentVersion }>(
        '/agent-versions/branch',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      );
    },

    lock: async (id: string) => {
      return this.request<{ success: boolean; data: AgentVersion; message?: string }>(
        `/agent-versions/${id}/lock`,
        { method: 'POST' }
      );
    },

    activate: async (id: string) => {
      return this.request<{ success: boolean; data: AgentVersion; message?: string }>(
        `/agent-versions/${id}/activate`,
        { method: 'POST' }
      );
    },

    compare: async (v1: string, v2: string) => {
      return this.request<{ success: boolean; data: any }>(`/agent-versions/compare?v1=${v1}&v2=${v2}`);
    },
  };

  // --- Audit Logs APIs ---
  audit = {
    list: async (filter?: { limit?: number; offset?: number; isDemo?: boolean; entityType?: string }) => {
      const query = new URLSearchParams();
      if (filter?.limit) query.append('limit', String(filter.limit));
      if (filter?.offset) query.append('offset', String(filter.offset));
      if (filter?.isDemo !== undefined) query.append('isDemo', String(filter.isDemo));
      if (filter?.entityType) query.append('entityType', filter.entityType);
      return this.request<{ success: boolean; data: { total: number; logs: AuditLog[] } }>(
        `/audit-logs?${query.toString()}`
      );
    },
  };

  auditLogs = {
    getAll: async (filter?: { limit?: number; offset?: number; isDemo?: boolean; entityType?: string }) => {
      return this.audit.list(filter);
    },
  };

  // --- Phase 2: Assessment Session APIs ---
  sessions = {
    getActive: async (testSet?: string) => {
      const url = testSet ? `/sessions/active?testSet=${encodeURIComponent(testSet)}` : '/sessions/active';
      return this.request<{ success: boolean; data: AssessmentSession }>(url);
    },

    create: async (testSet?: string) => {
      return this.request<{ success: boolean; data: AssessmentSession }>('/sessions/new', {
        method: 'POST',
        body: JSON.stringify(testSet ? { testSet } : {}),
      });
    },

    getHistory: async () => {
      return this.request<{ success: boolean; data: AssessmentSession[] }>('/sessions/history');
    },

    saveDraft: async (sessionId: string, questionId: string, answerText: string) => {
      return this.request<{ success: boolean; data: { questionId: string; answerText: string } }>(
        '/sessions/draft',
        {
          method: 'POST',
          body: JSON.stringify({ sessionId, questionId, answerText }),
        }
      );
    },

    getReview: async (sessionId: string) => {
      return this.request<{ success: boolean; data: SessionReviewChecklist }>(
        `/sessions/${sessionId}/review`
      );
    },

    getById: async (sessionId: string) => {
      return this.request<{ success: boolean; data: AssessmentSession }>(`/sessions/${sessionId}`);
    },

    submit: async (sessionId: string) => {
      return this.request<{ success: boolean; message: string; sessionId: string; submittedAt: string }>(
        `/sessions/${sessionId}/submit`,
        {
          method: 'POST',
        }
      );
    },

    reuseAnswersForV2: async (sessionId: string, data: { confirmedMockupClassification: boolean }) => {
      return this.request<{
        success: boolean;
        jobId?: string;
        resuming?: boolean;
        alreadyReused: boolean;
        isComplete?: boolean;
        status?: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
        message: string;
        originalSessionId: string;
        newSessionId: string;
        sourceAgentVersion: string;
        targetAgentVersion: string;
        completedEvaluations?: number;
        totalEvaluations?: number;
        evaluationsCount?: number;
        session?: any;
      }>(`/sessions/${sessionId}/reuse-v2`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    // Backward-compatible alias
    reuseAnswersForV4: async (sessionId: string, data: { confirmedMockupClassification: boolean }) => {
      return this.sessions.reuseAnswersForV2(sessionId, data);
    },

    getReuseJobStatus: async (jobIdOrSessionId: string) => {
      return this.request<{
        success: boolean;
        data: {
          id: string;
          sourceSessionId: string;
          targetSessionId: string;
          status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
          totalEvaluations: number;
          completedEvaluations: number;
          currentModel: string | null;
          currentQuestionCode: string | null;
          errorMessage: string | null;
          isDemo: boolean;
          evaluationsCount: number;
          isComplete: boolean;
          isRunning: boolean;
        };
      }>(`/sessions/jobs/${jobIdOrSessionId}`);
    },

    getReusedMap: async () => {
      return this.request<{
        success: boolean;
        data: Record<
          string,
          {
            targetSessionId: string;
            targetAgentVersion: string;
            createdAt: string;
            evaluationsCount: number;
            isComplete: boolean;
          }
        >;
      }>('/sessions/reused-v4-map');
    },
  };


  // --- Phase 2: Evaluation APIs ---
  evaluations = {
    getSessionFeedback: async (
      sessionId: string,
      params?: { version?: string; modelSlot?: string; slot?: string }
    ) => {
      const query = new URLSearchParams();
      if (params?.version) query.append('version', params.version);
      const slot = params?.modelSlot || params?.slot;
      if (slot) query.append('modelSlot', slot);
      const qs = query.toString() ? `?${query.toString()}` : '';
      return this.request<{ success: boolean; data: StudentEvaluationFeedback[] }>(
        `/evaluations/session/${sessionId}${qs}`
      );
    },

    getAdminList: async (filter?: {
      agentVersionId?: string;
      sessionId?: string;
      questionId?: string;
      isDemo?: boolean;
      dataset?: string;
      hasReviewFlags?: boolean;
      limit?: number;
      offset?: number;
      testSet?: string;
      testNumber?: number;
      researchVersion?: string;
      datasetType?: string;
      answerSource?: string;
      calibrationRun?: string;
    }) => {
      const query = new URLSearchParams();
      if (filter?.agentVersionId) query.append('agentVersionId', filter.agentVersionId);
      if (filter?.sessionId) query.append('sessionId', filter.sessionId);
      if (filter?.questionId) query.append('questionId', filter.questionId);
      if (filter?.isDemo !== undefined) query.append('isDemo', String(filter.isDemo));
      if (filter?.dataset) query.append('dataset', filter.dataset);
      if (filter?.testSet) query.append('testSet', filter.testSet);
      if (filter?.testNumber !== undefined) query.append('testNumber', String(filter.testNumber));
      if (filter?.researchVersion) query.append('researchVersion', filter.researchVersion);
      if (filter?.datasetType) query.append('datasetType', filter.datasetType);
      if (filter?.answerSource) query.append('answerSource', filter.answerSource);
      if (filter?.calibrationRun) query.append('calibrationRun', filter.calibrationRun);
      if (filter?.hasReviewFlags) query.append('hasReviewFlags', 'true');
      if (filter?.limit) query.append('limit', String(filter.limit));
      if (filter?.offset) query.append('offset', String(filter.offset));
      return this.request<{ success: boolean; data: { total: number; evaluations: AdminEvaluation[] } }>(
        `/evaluations?${query.toString()}`
      );
    },

    getCalibrationRuns: async () => {
      return this.request<{
        success: boolean;
        data: Array<{
          id: string;
          label: string;
          date: string;
          source: string;
          rubricVersion: string;
          isDefault: boolean;
          scores: {
            llama: string;
            phi: string;
            gemma: string;
          };
          evaluationCount: number;
        }>;
      }>('/evaluations/calibration-runs');
    },
  };

  // --- Phase 3: Double-Blind Expert APIs ---
  expert = {
    getQueue: async (isDemo?: boolean) => {
      const query = new URLSearchParams();
      if (isDemo !== undefined) query.append('isDemo', String(isDemo));
      return this.request<{ success: boolean; data: ExpertQueueItem[] }>(
        `/expert/queue?${query.toString()}`
      );
    },

    getSubmission: async (sessionId: string, questionId: string) => {
      return this.request<{ success: boolean; data: ExpertSubmissionDetail }>(
        `/expert/submission/${sessionId}/${questionId}`
      );
    },

    saveDraft: async (
      sessionId: string,
      questionId: string,
      draftData: {
        numericalScore?: number;
        scoringBasis?: string;
        criterionScores?: any[];
        qualitativeComments?: string;
      }
    ) => {
      return this.request<{ success: boolean; message: string; draft: any }>('/expert/draft', {
        method: 'POST',
        body: JSON.stringify({ sessionId, questionId, ...draftData }),
      });
    },

    submitEvaluation: async (
      sessionId: string,
      questionId: string,
      evalData: {
        numericalScore: number;
        scoringBasis: string;
        criterionScores: Array<{
          criterionName: string;
          score: number;
          maxPoints: number;
          reasoning?: string;
        }>;
        qualitativeComments?: string;
      }
    ) => {
      return this.request<{ success: boolean; message: string; evaluation: any }>('/expert/submit', {
        method: 'POST',
        body: JSON.stringify({ sessionId, questionId, ...evalData }),
      });
    },
  };

  // --- Phase 3: AI vs Expert Comparison APIs ---
  comparisons = {
    getList: async (filter?: {
      agentVersionId?: string;
      sessionId?: string;
      questionId?: string;
      isDemo?: boolean;
      thresholdPercent?: number;
      hasConflictOnly?: boolean;
    }) => {
      const query = new URLSearchParams();
      if (filter?.agentVersionId) query.append('agentVersionId', filter.agentVersionId);
      if (filter?.sessionId) query.append('sessionId', filter.sessionId);
      if (filter?.questionId) query.append('questionId', filter.questionId);
      if (filter?.isDemo !== undefined) query.append('isDemo', String(filter.isDemo));
      if (filter?.thresholdPercent !== undefined)
        query.append('thresholdPercent', String(filter.thresholdPercent));
      if (filter?.hasConflictOnly) query.append('hasConflictOnly', 'true');

      return this.request<{
        success: boolean;
        data: { summary: ComparisonSummary; comparisons: ComparisonItem[] };
      }>(`/comparisons?${query.toString()}`);
    },
  };

  // --- Phase 3: Structured Refinement Log APIs ---
  refinements = {
    getList: async (filter?: {
      agentVersionId?: string;
      targetComponent?: string;
      gapCategory?: string;
      status?: string;
      isDemo?: boolean;
    }) => {
      const query = new URLSearchParams();
      if (filter?.agentVersionId) query.append('agentVersionId', filter.agentVersionId);
      if (filter?.targetComponent) query.append('targetComponent', filter.targetComponent);
      if (filter?.gapCategory) query.append('gapCategory', filter.gapCategory);
      if (filter?.status) query.append('status', filter.status);
      if (filter?.isDemo !== undefined) query.append('isDemo', String(filter.isDemo));

      return this.request<{ success: boolean; data: RefinementLog[] }>(
        `/refinements?${query.toString()}`
      );
    },

    create: async (data: Partial<RefinementLog>) => {
      return this.request<{ success: boolean; data: RefinementLog }>('/refinements', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    update: async (id: string, data: Partial<RefinementLog>) => {
      return this.request<{ success: boolean; data: RefinementLog }>(`/refinements/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
  };

  // --- Phase 4: Post-V3 Final Expert Review APIs ---
  finalReviews = {
    getQueue: async (isDemo?: boolean) => {
      const query = new URLSearchParams();
      if (isDemo !== undefined) query.append('isDemo', String(isDemo));
      return this.request<{ success: boolean; data: V3ReviewQueueItem[] }>(
        `/final-reviews/queue?${query.toString()}`
      );
    },

    getEvaluation: async (evaluationId: string) => {
      return this.request<{ success: boolean; data: V3EvaluationReviewDetail }>(
        `/final-reviews/evaluation/${evaluationId}`
      );
    },

    submitReview: async (
      evaluationId: string,
      reviewData: {
        agreementRating: number;
        reasoningCorrectnessRating?: number;
        statutoryGroundingRating?: number;
        recommendedScore: number;
        errorTags: string[];
        qualitativeComments?: string;
        improvementSuggestions?: string;
        finalVerdict: string;
      }
    ) => {
      return this.request<{ success: boolean; message: string; review: any }>(
        `/final-reviews/evaluation/${evaluationId}`,
        {
          method: 'POST',
          body: JSON.stringify(reviewData),
        }
      );
    },

    getList: async (filter?: { isDemo?: boolean; finalVerdict?: string; agentVersionId?: string }) => {
      const query = new URLSearchParams();
      if (filter?.isDemo !== undefined) query.append('isDemo', String(filter.isDemo));
      if (filter?.finalVerdict) query.append('finalVerdict', filter.finalVerdict);
      if (filter?.agentVersionId) query.append('agentVersionId', filter.agentVersionId);

      return this.request<{ success: boolean; data: FinalEvaluationRecord[] }>(
        `/final-reviews/reviews?${query.toString()}`
      );
    },
  };

  // --- Phase 4: Configurable Survey APIs ---
  surveys = {
    getActive: async (role?: 'STUDENT' | 'EXPERT', isDemo?: boolean) => {
      const query = new URLSearchParams();
      if (role) query.append('role', role);
      if (isDemo !== undefined) query.append('isDemo', String(isDemo));
      return this.request<{ success: boolean; data: SurveyQuestionnaire }>(
        `/surveys/active?${query.toString()}`
      );
    },

    submitResponse: async (data: {
      questionnaireId: string;
      answers: Record<string, any>;
      qualitativeNotes?: string;
      isDemo?: boolean;
    }) => {
      return this.request<{ success: boolean; message: string; response: SurveyResponse }>(
        '/surveys/response',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      );
    },

    getResponses: async (filter?: { questionnaireId?: string; respondentRole?: string; isDemo?: boolean }) => {
      const query = new URLSearchParams();
      if (filter?.questionnaireId) query.append('questionnaireId', filter.questionnaireId);
      if (filter?.respondentRole) query.append('respondentRole', filter.respondentRole);
      if (filter?.isDemo !== undefined) query.append('isDemo', String(filter.isDemo));

      return this.request<{ success: boolean; data: SurveyResponse[] }>(
        `/surveys/responses?${query.toString()}`
      );
    },

    getSummary: async (questionnaireId: string, isDemo?: boolean) => {
      const query = new URLSearchParams();
      if (isDemo !== undefined) query.append('isDemo', String(isDemo));
      return this.request<{ success: boolean; data: SurveySummaryMetrics }>(
        `/surveys/summary/${questionnaireId}?${query.toString()}`
      );
    },

    getQuestionnaires: async (isDemo?: boolean) => {
      const query = new URLSearchParams();
      if (isDemo !== undefined) query.append('isDemo', String(isDemo));
      return this.request<{ success: boolean; data: SurveyQuestionnaire[] }>(
        `/surveys/questionnaires?${query.toString()}`
      );
    },
  };

  // --- Multi-Model Configuration & Global Settings APIs ---
  models = {
    list: async () => {
      return this.request<{ success: boolean; data: any[] }>('/models');
    },
    getBySlot: async (slot: string) => {
      return this.request<{ success: boolean; data: any }>(`/models/${slot}`);
    },
    update: async (slot: string, data: any) => {
      return this.request<{ success: boolean; message: string; data: any }>(`/models/${slot}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    setLock: async (isLocked: boolean) => {
      return this.request<{ success: boolean; message: string; data: any[] }>('/models/lock', {
        method: 'POST',
        body: JSON.stringify({ isLocked }),
      });
    },
    getSettings: async () => {
      return this.request<{ success: boolean; data: SystemSettings }>('/models/settings/system');
    },
    updateSettings: async (settings: Partial<SystemSettings>) => {
      return this.request<{ success: boolean; message: string; data: SystemSettings }>('/models/settings/system', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
    },

    publishTestSet: async (testSet: string) => {
      return this.request<{ success: boolean; message: string; data: SystemSettings }>(
        '/models/settings/publish-test-set',
        {
          method: 'POST',
          body: JSON.stringify({ testSet }),
        }
      );
    },

    archiveTestSet: async (testSet: string) => {
      return this.request<{ success: boolean; message: string; data: SystemSettings }>(
        '/models/settings/archive-test-set',
        {
          method: 'POST',
          body: JSON.stringify({ testSet }),
        }
      );
    },

    draftTestSet: async (testSet: string) => {
      return this.request<{ success: boolean; message: string; data: SystemSettings }>(
        '/models/settings/draft-test-set',
        {
          method: 'POST',
          body: JSON.stringify({ testSet }),
        }
      );
    },
  };

  // --- Descriptive & Comparative Statistics APIs ---
  statistics = {
    getMultiModel: async (isDemo?: boolean) => {
      const query = new URLSearchParams();
      if (isDemo !== undefined) query.append('isDemo', String(isDemo));
      return this.request<{ success: boolean; data: any }>(`/statistics/multi-model?${query.toString()}`);
    },

    getProgression: async (options?: { isDemo?: boolean; thresholdPercent?: number }) => {
      const query = new URLSearchParams();
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      if (options?.thresholdPercent !== undefined)
        query.append('thresholdPercent', String(options.thresholdPercent));

      return this.request<{ success: boolean; data: ProgressionAnalytics }>(
        `/statistics/progression?${query.toString()}`
      );
    },
  };

  // --- Phase 4: Research Export & Academic Report APIs ---
  exports = {
    getBundleJSON: async (options?: { isDemo?: boolean }) => {
      const query = new URLSearchParams();
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      return this.request<{ success: boolean; data: any }>(`/exports/json?${query.toString()}`);
    },

    getDatasetsCSV: async (options?: { isDemo?: boolean }) => {
      const query = new URLSearchParams();
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      return this.request<{ success: boolean; data: Record<string, string> }>(
        `/exports/csv?${query.toString()}`
      );
    },

    getClassRecordExcel: async (options?: { testSet?: string; isDemo?: boolean; dataset?: string; calibrationRun?: string; iteration?: string }) => {
      const token = this.getToken();
      const query = new URLSearchParams();
      if (options?.testSet) query.append('testSet', options.testSet);
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      if (options?.dataset) query.append('dataset', options.dataset);
      if (options?.calibrationRun) query.append('calibrationRun', options.calibrationRun);
      if (options?.iteration) query.append('iteration', options.iteration);
      const res = await fetch(`${API_BASE}/exports/class-record-excel?${query.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to download Class Record Excel');
      }
      return res.blob();
    },

    getClassRecordCSV: async (options?: { isDemo?: boolean; dataset?: string; testSet?: string; calibrationRun?: string; iteration?: string }) => {
      const token = this.getToken();
      const query = new URLSearchParams();
      if (options?.testSet) query.append('testSet', options.testSet);
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      if (options?.dataset) query.append('dataset', options.dataset);
      if (options?.calibrationRun) query.append('calibrationRun', options.calibrationRun);
      if (options?.iteration) query.append('iteration', options.iteration);
      const res = await fetch(`${API_BASE}/exports/class-record-csv?${query.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to download Class Record CSV');
      return res.text();
    },

    getStudentQnAPDF: async (options?: { testSet?: string; isDemo?: boolean }) => {
      const token = this.getToken();
      const query = new URLSearchParams();
      if (options?.testSet) query.append('testSet', options.testSet);
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      const res = await fetch(`${API_BASE}/exports/student-qna-pdf?${query.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to download student questions and answers PDF');
      }
      return res.blob();
    },

    getStudentAnswersPDF: async (options?: { testSet?: string; studentId?: string; sessionId?: string }) => {
      const token = this.getToken();
      const query = new URLSearchParams();
      if (options?.testSet) query.append('testSet', options.testSet);
      if (options?.studentId) query.append('studentId', options.studentId);
      if (options?.sessionId) query.append('sessionId', options.sessionId);
      const res = await fetch(`${API_BASE}/exports/student-answers-pdf?${query.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to download student answers PDF');
      }
      return res.blob();
    },

    getStudentQnAExport: async (options?: { testSet?: string; isDemo?: boolean }) => {
      const token = this.getToken();
      const query = new URLSearchParams();
      if (options?.testSet) query.append('testSet', options.testSet);
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      const res = await fetch(`${API_BASE}/exports/student-qna-export?${query.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to download student questions and answers export');
      return res.text();
    },

    getExpertGradingCSV: async (options?: { testSet?: string; isDemo?: boolean }) => {
      const token = this.getToken();
      const query = new URLSearchParams();
      if (options?.testSet) query.append('testSet', options.testSet);
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      const res = await fetch(`${API_BASE}/exports/expert-grading-csv?${query.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to download Expert Grading export');
      return res.text();
    },

    getExpertGradingJSON: async (options?: { isDemo?: boolean }) => {
      const query = new URLSearchParams();
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      return this.request<{ success: boolean; data: any }>(
        `/exports/expert-grading-json?${query.toString()}`
      );
    },

    getAcademicReport: async (options?: { isDemo?: boolean }) => {
      const query = new URLSearchParams();
      if (options?.isDemo !== undefined) query.append('isDemo', String(options.isDemo));
      return this.request<{ success: boolean; data: AcademicReportData }>(
        `/exports/academic-report?${query.toString()}`
      );
    },
  };

  // --- Phase 3: Multi-Level Model Comparison APIs ---
  modelComparisons = {
    getFilters: async () => {
      return this.request<{ success: boolean; data: any }>('/comparisons/filters');
    },

    getQuestionLevel: async (params?: {
      testSet?: string;
      questionId?: string;
      questionCode?: string;
      agentVersionTag?: string;
      isDemo?: boolean;
      matchedOnly?: boolean;
    }) => {
      const query = new URLSearchParams();
      if (params?.testSet) query.append('testSet', params.testSet);
      if (params?.questionId) query.append('questionId', params.questionId);
      if (params?.questionCode) query.append('questionCode', params.questionCode);
      if (params?.agentVersionTag) query.append('agentVersionTag', params.agentVersionTag);
      if (params?.isDemo !== undefined) query.append('isDemo', String(params.isDemo));
      if (params?.matchedOnly !== undefined) query.append('matchedOnly', String(params.matchedOnly));
      return this.request<{ success: boolean; data: any }>(`/comparisons/question-level?${query.toString()}`);
    },

    getSummative: async (params?: {
      testSet?: string;
      agentVersionTag?: string;
      isDemo?: boolean;
      matchedOnly?: boolean;
    }) => {
      const query = new URLSearchParams();
      if (params?.testSet) query.append('testSet', params.testSet);
      if (params?.agentVersionTag) query.append('agentVersionTag', params.agentVersionTag);
      if (params?.isDemo !== undefined) query.append('isDemo', String(params.isDemo));
      if (params?.matchedOnly !== undefined) query.append('matchedOnly', String(params.matchedOnly));
      return this.request<{ success: boolean; data: any }>(`/comparisons/summative?${query.toString()}`);
    },

    downloadCsv: async (type: string, params?: { testSet?: string; agentVersionTag?: string; isDemo?: boolean }) => {
      const token = this.getToken();
      const query = new URLSearchParams();
      query.append('type', type);
      if (params?.testSet) query.append('testSet', params.testSet);
      if (params?.agentVersionTag) query.append('agentVersionTag', params.agentVersionTag);
      if (params?.isDemo !== undefined) query.append('isDemo', String(params.isDemo));
      const res = await fetch(`${API_BASE}/comparisons/export-csv?${query.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to download CSV export');
      return res.blob();
    },
  };
}


export const api = new ApiClient();
