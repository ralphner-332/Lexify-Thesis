import { percentageToCustomFivePoint, calculateStandardEvaluationScores } from '../utils/scoring';

export interface StudentEvaluationFeedbackDTO {
  id: string;
  questionId: string;
  numericalScore: number;
  weightedPercentage: number;
  finalScore: number;
  roundedScore: number;
  maxScore: number;
  scoringBasis: string;
  criterionScores: Array<{
    criterionName: string;
    score: number;
    maxPoints: number;
    reasoning: string;
    evidence?: string;
    deficiencies?: string;
  }>;
  strengths: string[];
  missingElements: string[];
  areasForImprovement: string[];
  formScore?: number;
  answerScore?: number;
  ruleScore?: number;
  applicationScore?: number;
  conclusionScore?: number;
  rawPercentage: number;
  rawTenPointGrade?: number;
  finalRoundedGrade?: number;
  reviewFlags?: string[];
  modelSlot?: string;
  modelFamily?: string;
  exactModelId?: string;
  researchVersion?: string;
}

export interface AdminEvaluationDTO {
  id: string;
  sessionId: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  questionId: string;
  agentVersionId?: string;
  agentVersionTag?: string;
  modelSlot: 'MODEL_A' | 'MODEL_B' | 'MODEL_C' | string;
  modelFamily: string;
  exactModelId: string;
  questionSnapshot: any;
  modelConfigSnapshot: any;
  rubricSnapshot: any;
  studentAnswer: string;
  numericalScore: number;
  weightedPercentage: number;
  finalScore: number;
  roundedScore: number;
  maxScore: number;
  scoringBasis: string;
  criterionScores: any[];
  strengths: string[];
  missingElements: string[];
  areasForImprovement: string[];
  lexicalAnalysis: any;
  semanticAnalysis: any;
  confidenceScore: number;
  reviewFlags: string[];
  isDemo: boolean;
  createdAt: Date;
  testNumber?: number;
  testSet?: string;
  researchVersion?: string;
  datasetType?: string;
  answerSource?: string;
  regradedFromEvaluationId?: string | null;
  isSuperseded?: boolean;
  formScore?: number;
  answerScore?: number;
  ruleScore?: number;
  applicationScore?: number;
  conclusionScore?: number;
  rawPercentage: number;
  rawTenPointGrade?: number;
  finalRoundedGrade?: number;
}

export class EvaluationDTO {
  /**
   * Strictly sanitizes Evaluation for student diagnostic feedback.
   * Strips model names, LLM identifiers, reference answers, and system prompts.
   * Presents evaluations purely as Lexify Legal Assessment.
   */
  static toStudentDTO(evalRecord: any): StudentEvaluationFeedbackDTO {
    const scores = calculateStandardEvaluationScores(evalRecord);
    const criteria: any[] = safeParseJson(evalRecord.criterionScores, []);

    // Clean model provenance prefixes from scoringBasis for student presentation
    let cleanScoringBasis = evalRecord.scoringBasis || '';
    cleanScoringBasis = cleanScoringBasis
      .replace(/^\[(Meta Llama|Llama|Microsoft Phi|Phi|Google Gemma|Gemma|MODEL_[ABC])[^\]]*\]\s*/i, '[Lexify Assessment] ')
      .trim();

    return {
      id: evalRecord.id,
      questionId: evalRecord.questionId,
      numericalScore: scores.isDecimal ? scores.finalScore : scores.weightedPercentage,
      weightedPercentage: scores.weightedPercentage,
      finalScore: scores.finalScore,
      roundedScore: scores.roundedScore,
      maxScore: scores.maxScore,
      scoringBasis: cleanScoringBasis,
      criterionScores: criteria,
      strengths: safeParseJson(evalRecord.strengths, []),
      missingElements: safeParseJson(evalRecord.missingElements, []),
      areasForImprovement: safeParseJson(evalRecord.areasForImprovement, []),
      reviewFlags: safeParseJson(evalRecord.reviewFlags, []),
      formScore: scores.form,
      answerScore: scores.answer,
      ruleScore: scores.rule,
      applicationScore: scores.application,
      conclusionScore: scores.conclusion,
      rawPercentage: scores.weightedPercentage,
      rawTenPointGrade: scores.isDecimal ? Number((scores.finalScore * 2).toFixed(4)) : Number((scores.weightedPercentage / 10).toFixed(4)),
      finalRoundedGrade: scores.isDecimal ? scores.finalScore : Math.round(scores.weightedPercentage / 10),
      modelSlot: evalRecord.modelSlot,
      modelFamily: evalRecord.modelFamily,
      exactModelId: evalRecord.exactModelId,
      researchVersion: evalRecord.researchVersion,
    };
  }


  /**
   * Formats Evaluation for researcher admin inspection.
   */
  static toAdminDTO(evalRecord: any): AdminEvaluationDTO {
    const scores = calculateStandardEvaluationScores(evalRecord);
    const criteria: any[] = safeParseJson(evalRecord.criterionScores, []);

    const formScore = scores.form;
    const answerScore = scores.answer;
    const ruleScore = scores.rule;
    const applicationScore = scores.application;
    const conclusionScore = scores.conclusion;

    const isCalibration =
      evalRecord.datasetType === 'PRELIMINARY_CALIBRATION' ||
      evalRecord.answerSource === 'ATTORNEY_REFERENCE' ||
      evalRecord.testNumber === 0 ||
      evalRecord.testSet === 'TEST_0' ||
      evalRecord.sessionId === '04dfe4e4-0dc9-42f1-b97b-b412378ae243' ||
      evalRecord.studentId === 'attorney-ground-truth-calibration' ||
      (evalRecord.student?.name && evalRecord.student.name.toLowerCase().includes('attorney ground truth'));

    const studentName = isCalibration
      ? 'Attorney Ground Truth Calibration'
      : (evalRecord.student?.name || 'Student');

    const studentEmail = isCalibration
      ? 'attorney.calibration@lexify.local'
      : (evalRecord.student?.email || '');

    const agentVersionTag = isCalibration
      ? 'V0'
      : (evalRecord.agentVersion?.versionTag || evalRecord.agentVersionTag || 'V1');

    return {
      id: evalRecord.id,
      sessionId: evalRecord.sessionId,
      studentId: evalRecord.studentId,
      studentName,
      studentEmail,
      questionId: evalRecord.questionId,
      agentVersionId: isCalibration ? (evalRecord.agentVersionId || 'v0-preliminary-agent') : evalRecord.agentVersionId,
      agentVersionTag,
      modelSlot: evalRecord.modelSlot || 'MODEL_A',
      modelFamily: evalRecord.modelFamily || 'Llama 3.1',
      exactModelId: evalRecord.exactModelId || 'meta-llama/llama-3.1-8b-instruct',
      questionSnapshot: safeParseJson(evalRecord.questionSnapshot, {}),
      modelConfigSnapshot: safeParseJson(evalRecord.modelConfigSnapshot, {}),
      rubricSnapshot: safeParseJson(evalRecord.rubricSnapshot, []),
      studentAnswer: evalRecord.studentAnswer,
      numericalScore: scores.isDecimal ? scores.finalScore : scores.weightedPercentage,
      weightedPercentage: scores.weightedPercentage,
      finalScore: scores.finalScore,
      roundedScore: scores.roundedScore,
      maxScore: scores.maxScore,
      scoringBasis: evalRecord.scoringBasis,
      criterionScores: criteria,
      strengths: safeParseJson(evalRecord.strengths, []),
      missingElements: safeParseJson(evalRecord.missingElements, []),
      areasForImprovement: safeParseJson(evalRecord.areasForImprovement, []),
      lexicalAnalysis: safeParseJson(evalRecord.lexicalAnalysis, {}),
      semanticAnalysis: safeParseJson(evalRecord.semanticAnalysis, {}),
      confidenceScore: evalRecord.confidenceScore,
      reviewFlags: safeParseJson(evalRecord.reviewFlags, []),
      isDemo: evalRecord.isDemo,
      createdAt: evalRecord.createdAt,
      testNumber: isCalibration ? 0 : (evalRecord.testNumber ?? (evalRecord.testSet === 'TEST_1' ? 1 : evalRecord.testSet === 'TEST_2' ? 2 : evalRecord.testSet === 'TEST_3' ? 3 : undefined)),
      testSet: isCalibration ? 'TEST_0' : (evalRecord.testSet || 'TEST_1'),
      researchVersion: isCalibration ? 'V0' : (evalRecord.researchVersion || agentVersionTag),
      datasetType: isCalibration ? 'PRELIMINARY_CALIBRATION' : (evalRecord.datasetType || (evalRecord.isDemo ? 'DEMO_TESTING' : 'OFFICIAL_STUDENT_EVALUATION')),
      answerSource: isCalibration ? 'ATTORNEY_REFERENCE' : (evalRecord.answerSource || (evalRecord.isDemo ? 'DEMO_STUDENT' : 'STUDENT_SUBMISSION')),
      regradedFromEvaluationId: evalRecord.regradedFromEvaluationId,
      isSuperseded: Boolean(evalRecord.regrades && evalRecord.regrades.length > 0),
      formScore,
      answerScore,
      ruleScore,
      applicationScore,
      conclusionScore,
      rawPercentage: scores.weightedPercentage,
      rawTenPointGrade: scores.isDecimal ? Number((scores.finalScore * 2).toFixed(4)) : Number((scores.weightedPercentage / 10).toFixed(4)),
      finalRoundedGrade: scores.isDecimal ? scores.finalScore : Math.round(scores.weightedPercentage / 10),
    };
  }
}

function safeParseJson(str: any, fallback: any): any {
  if (!str) return fallback;
  if (typeof str === 'object') return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}
