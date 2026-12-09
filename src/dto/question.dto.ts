import { Question } from '@prisma/client';

export interface StudentQuestionDTO {
  id: string;
  code: string;
  title: string;
  scenario: string;
  testSet?: string | null;
  orderIndex: number;
  isActive: boolean;
}

export interface ExpertQuestionDTO {
  id: string;
  code: string;
  title: string;
  scenario: string;
  modelAnswer: string;
  statutoryElements: string[];
  relevantProvisions: string[];
  conceptVariations: string[];
  testSet?: string | null;
  orderIndex: number;
  isActive: boolean;
}

export interface AdminQuestionDTO {
  id: string;
  code: string;
  title: string;
  scenario: string;
  modelAnswer: string;
  subject?: string | null;
  topic?: string | null;
  answerComponent?: string | null;
  ruleComponent?: string | null;
  applicationComponent?: string | null;
  conclusionComponent?: string | null;
  caseCitations?: string[];
  statutoryElements: string[];
  relevantProvisions: string[];
  conceptVariations: string[];
  approvalStatus: string;
  testSet?: string | null;
  orderIndex: number;
  isActive: boolean;
  isArchived: boolean;
  isDemo: boolean;
  usageCount?: number;
  officialCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export class QuestionDTO {
  /**
   * Strictly sanitizes Question for student consumption.
   * Model answer, grading elements, statutory keys, and variations are completely stripped.
   */
  static toStudentDTO(q: Question): StudentQuestionDTO {
    return {
      id: q.id,
      code: q.code,
      title: q.title,
      scenario: q.scenario,
      testSet: q.testSet,
      orderIndex: q.orderIndex,
      isActive: q.isActive,
    };
  }

  /**
   * Serializes Question for expert evaluation.
   * Provides reference answer and statutory provisions for independent evaluation,
   * but omits AI evaluations and admin audit metadata.
   */
  static toExpertDTO(q: Question): ExpertQuestionDTO {
    return {
      id: q.id,
      code: q.code,
      title: q.title,
      scenario: q.scenario,
      modelAnswer: q.modelAnswer,
      statutoryElements: safeParseJsonArray(q.statutoryElements),
      relevantProvisions: safeParseJsonArray(q.relevantProvisions),
      conceptVariations: safeParseJsonArray(q.conceptVariations),
      testSet: q.testSet,
      orderIndex: q.orderIndex,
      isActive: q.isActive,
    };
  }

  /**
   * Serializes full question for researcher administration.
   */
  static toAdminDTO(q: Question & { usageCount?: number; officialCount?: number }): AdminQuestionDTO {
    return {
      id: q.id,
      code: q.code,
      title: q.title,
      scenario: q.scenario,
      modelAnswer: q.modelAnswer,
      subject: q.subject,
      topic: q.topic,
      answerComponent: q.answerComponent,
      ruleComponent: q.ruleComponent,
      applicationComponent: q.applicationComponent,
      conclusionComponent: q.conclusionComponent,
      caseCitations: safeParseJsonArray(q.caseCitations || '[]'),
      statutoryElements: safeParseJsonArray(q.statutoryElements),
      relevantProvisions: safeParseJsonArray(q.relevantProvisions),
      conceptVariations: safeParseJsonArray(q.conceptVariations),
      approvalStatus: q.approvalStatus || 'APPROVED',
      testSet: q.testSet,
      orderIndex: q.orderIndex,
      isActive: q.isActive,
      isArchived: q.isArchived ?? false,
      isDemo: q.isDemo,
      usageCount: q.usageCount,
      officialCount: q.officialCount,
      createdAt: q.createdAt,
      updatedAt: q.updatedAt,
    };
  }

  /**
   * Applies role-specific serialization based on user role string.
   */
  static serializeByRole(q: Question, role?: string) {
    if (role === 'ADMIN') {
      return this.toAdminDTO(q);
    }
    if (role === 'EXPERT') {
      return this.toExpertDTO(q);
    }
    // Default fallback is student-safe
    return this.toStudentDTO(q);
  }
}

function safeParseJsonArray(val: string): string[] {
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
