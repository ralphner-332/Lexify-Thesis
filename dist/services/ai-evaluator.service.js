"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiEvaluatorService = exports.EvaluationOutputSchema = exports.CriterionScoreSchema = exports.GroundTruthValidationError = void 0;
exports.attorneyRounding = attorneyRounding;
exports.extractCleanStudentSpan = extractCleanStudentSpan;
exports.verifyStrictStudentSpan = verifyStrictStudentSpan;
exports.sanitizeExplanationText = sanitizeExplanationText;
exports.repairJsonString = repairJsonString;
exports.checkIsNonsubstantive = checkIsNonsubstantive;
const zod_1 = require("zod");
const provider_factory_1 = require("../providers/provider.factory");
const text_analysis_service_1 = require("./text-analysis.service");
const scoring_1 = require("../utils/scoring");
const ra386_statutory_sources_1 = require("../data/ra386-statutory-sources");
class GroundTruthValidationError extends Error {
    validationErrors;
    constructor(message, errors = []) {
        super(message);
        this.name = 'GroundTruthValidationError';
        this.validationErrors = errors;
    }
}
exports.GroundTruthValidationError = GroundTruthValidationError;
/**
 * Attorney Rounding Rule:
 * Decimal portion <= .50: ROUND DOWN (Floor)
 * Decimal portion > .50: ROUND UP (Ceil)
 *
 * Examples:
 * 10.00 -> 10, 9.51 -> 10, 9.50 -> 9, 9.49 -> 9, 8.51 -> 9, 8.50 -> 8, 8.49 -> 8,
 * 7.51 -> 8, 7.50 -> 7, 7.49 -> 7, 6.51 -> 7, 6.50 -> 6, 6.49 -> 6, 0.51 -> 1, 0.50 -> 0, 0.00 -> 0.
 *
 * Precision-guarded against IEEE-754 floating-point noise.
 */
function attorneyRounding(grade) {
    if (isNaN(grade))
        return 0;
    const clamped = Math.max(0, Math.min(10, grade));
    const integerPart = Math.floor(clamped);
    const fractionalPart = clamped - integerPart;
    // Precision-guarded against IEEE-754 floating point noise:
    // Numbers within 1e-12 of 0.50 (e.g. 0.5000000000000002) are treated as <= 0.50 (round down).
    // Numbers strictly greater than 0.50 + 1e-12 (e.g. 0.5000000001, 0.51) round up.
    if (fractionalPart > 0.50 + 1e-12) {
        return Math.min(10, integerPart + 1);
    }
    return integerPart;
}
exports.CriterionScoreSchema = zod_1.z.object({
    criterionName: zod_1.z.string(),
    score: zod_1.z.number().min(0),
    rawScore: zod_1.z.number().optional(),
    maxPoints: zod_1.z.number().min(0),
    reasoning: zod_1.z.string(),
    evidence: zod_1.z.string().optional().default(''),
    rawEvidence: zod_1.z.string().optional(),
    deficiencies: zod_1.z.string().optional().default(''),
    isGroundingValid: zod_1.z.boolean().optional(),
    groundingFailureReason: zod_1.z.string().optional(),
});
exports.EvaluationOutputSchema = zod_1.z.object({
    numericalScore: zod_1.z.number().min(0), // Raw percentage 0-100
    maxScore: zod_1.z.number().min(0), // 100
    scoringBasis: zod_1.z.string(),
    criterionScores: zod_1.z.array(exports.CriterionScoreSchema),
    strengths: zod_1.z.array(zod_1.z.string()),
    missingElements: zod_1.z.array(zod_1.z.string()),
    areasForImprovement: zod_1.z.array(zod_1.z.string()).default([]),
    confidenceScore: zod_1.z.preprocess((val) => {
        const num = Number(val ?? 0.95);
        if (isNaN(num) || num < 0)
            return 0.95;
        return num > 1 ? (num <= 100 ? num / 100 : 1.0) : num;
    }, zod_1.z.number().min(0).max(1)).default(0.95),
    reviewFlags: zod_1.z.array(zod_1.z.string()).default([]),
    rawScores: zod_1.z.object({
        form: zod_1.z.number().optional(),
        answer: zod_1.z.number().optional(),
        rule: zod_1.z.number().optional(),
        application: zod_1.z.number().optional(),
        conclusion: zod_1.z.number().optional(),
    }).optional(),
    // Two-Pass Pipeline Provenance Metadata
    pass1RawExtraction: zod_1.z.any().optional(),
    pass1ValidatedEvidence: zod_1.z.any().optional(),
    pass1RepairUsed: zod_1.z.boolean().optional(),
    pass2RawOutput: zod_1.z.any().optional(),
    evaluationStatus: zod_1.z.enum(['COMPLETED', 'FAILED']).optional().default('COMPLETED'),
    failureReason: zod_1.z.string().optional(),
    // SCORING CRITERIA AND INSTRUCTION.pdf explicit grade fields (supporting dynamic weights)
    formScore: zod_1.z.number().min(0).max(100).optional(),
    answerScore: zod_1.z.number().min(0).max(100).optional(),
    ruleScore: zod_1.z.number().min(0).max(100).optional(),
    applicationScore: zod_1.z.number().min(0).max(100).optional(),
    conclusionScore: zod_1.z.number().min(0).max(100).optional(),
    weightedPercentage: zod_1.z.number().min(0).max(100).optional(),
    finalScore: zod_1.z.number().min(0).max(100).optional(),
    roundedScore: zod_1.z.number().min(0).max(100).optional(),
    rawPercentage: zod_1.z.number().min(0).max(100).optional(),
    rawTenPointGrade: zod_1.z.number().min(0).max(10).optional(),
    finalRoundedGrade: zod_1.z.number().optional(),
    lexicalAnalysis: zod_1.z.any().optional(),
    semanticAnalysis: zod_1.z.any().optional(),
    legalAssessment: zod_1.z.any().optional(),
    criterionReasoning: zod_1.z.any().optional(),
});
// =========================================================================
// STRICT SPAN EXTRACTION & GROUNDING FUNCTIONS
// =========================================================================
function extractCleanStudentSpan(rawEvidence) {
    if (!rawEvidence)
        return '';
    let clean = String(rawEvidence).trim();
    if (!clean || clean.toUpperCase() === 'NONE' || clean === '[]')
        return '';
    const wrappers = [
        /^(the\s+)?student(\s+submission)?(\s+states|\s+explains|\s+indicates|\s+writes|\s+provides|\s+argues|\s+asserts|\s+concludes|\s+correctly\s+quotes|\s+mentions|\s+identifies|\s+cites)?(\s+that\s*:\s*|\s+that\s+|\s*:\s*)/i,
        /^(the\s+)?answer(\s+states|\s+explains|\s+indicates|\s+says|\s+provides|\s*:\s*)/i,
        /^(the\s+)?response(\s+states|\s+explains|\s+indicates|\s+says|\s+provides|\s*:\s*)/i,
        /^(according\s+to\s+the\s+student(\s+submission)?\s*:\s*|according\s+to\s+the\s+student(\s+submission)?\s*,?\s*)/i,
        /^(referring\s+to|quoting\s*:\s*|quote\s*:\s*)/i,
        /^(quoted\s+from\s+student\s*:\s*)/i,
    ];
    for (const pattern of wrappers) {
        clean = clean.replace(pattern, '').trim();
    }
    // Remove leading/trailing quotes, apostrophes, markdown, and brackets
    clean = clean.replace(/^["'“”‘’`*\[\]]+|["'“”‘’`*\[\]]+$/g, '').trim();
    return clean;
}
function verifyStrictStudentSpan(span, studentText) {
    if (!span || !studentText)
        return false;
    const cleanSpan = span.replace(/^["'“”‘’`*\[\]]+|["'“”‘’`*\[\]]+$/g, '').trim();
    if (!cleanSpan || cleanSpan.toLowerCase() === 'none' || cleanSpan.toLowerCase() === '[]' || cleanSpan.length < 3)
        return false;
    const normSpan = cleanSpan.toLowerCase().replace(/\s+/g, ' ').trim();
    const normStudent = studentText.toLowerCase().replace(/\s+/g, ' ').trim();
    // 1. Direct substring match
    if (normStudent.includes(normSpan))
        return true;
    // 2. Punctuation-stripped match (handles trailing periods, commas, quotes, apostrophes)
    const stripPunct = (s) => s.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()?"'“”‘’]/g, ' ').replace(/\s+/g, ' ').trim();
    const punctSpan = stripPunct(cleanSpan);
    const punctStudent = stripPunct(studentText);
    if (punctSpan.length >= 3 && punctStudent.includes(punctSpan))
        return true;
    // 3. High token-overlap match for LLM-extracted phrases (>= 80% word match sequence)
    const spanWords = punctSpan.split(/\s+/).filter(Boolean);
    if (spanWords.length >= 3) {
        let matchedWords = 0;
        for (const w of spanWords) {
            if (punctStudent.includes(w))
                matchedWords++;
        }
        if (matchedWords / spanWords.length >= 0.8) {
            return true;
        }
    }
    return false;
}
/**
 * Safely deduplicates repetitive sentences / runaway looping text in qualitative explanation fields.
 * Preserves the first occurrence of each unique sentence while removing redundant consecutive or repeated loops.
 * Never alters scores, criteria weights, or evidence quotes.
 */
function sanitizeExplanationText(text, maxChars = 2000) {
    if (!text || typeof text !== 'string')
        return '';
    const trimmed = text.trim();
    if (!trimmed)
        return '';
    // Split on sentence boundaries (. ! ?) or line breaks
    const rawSentences = trimmed
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
    if (rawSentences.length <= 1) {
        return trimmed.length > maxChars ? trimmed.slice(0, maxChars) + '...' : trimmed;
    }
    const seen = new Set();
    const cleanedSentences = [];
    for (const sentence of rawSentences) {
        // Normalized key for comparison (case-insensitive, non-alphanumeric stripped)
        const normKey = sentence.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!normKey || normKey.length < 8) {
            cleanedSentences.push(sentence);
            continue;
        }
        if (!seen.has(normKey)) {
            seen.add(normKey);
            cleanedSentences.push(sentence);
        }
    }
    const result = cleanedSentences.join(' ');
    return result.length > maxChars ? result.slice(0, maxChars) + '...' : result;
}
class AiEvaluatorService {
    /**
     * Validates that a question has complete, approved ground truth before grading.
     * Requirement 10: If required approved ground truth is missing, block grading immediately.
     */
    static validateApprovedGroundTruth(questionSnapshot, rubricSnapshot) {
        const errors = [];
        if (!questionSnapshot) {
            errors.push('Question snapshot is null or undefined');
            return { isValid: false, errors };
        }
        if (!questionSnapshot.modelAnswer ||
            typeof questionSnapshot.modelAnswer !== 'string' ||
            questionSnapshot.modelAnswer.trim().length === 0) {
            errors.push('Question lacks an approved model reference answer');
        }
        const statutoryElements = Array.isArray(questionSnapshot.statutoryElements)
            ? questionSnapshot.statutoryElements
            : safeParseJson(questionSnapshot.statutoryElements, []);
        if (!statutoryElements || statutoryElements.length === 0) {
            errors.push('Question lacks approved statutory elements');
        }
        const rawSources = Array.isArray(questionSnapshot.legalSources)
            ? questionSnapshot.legalSources
            : safeParseJson(questionSnapshot.legalSources, []);
        const legalSources = rawSources.length > 0
            ? rawSources
            : (0, ra386_statutory_sources_1.resolveLegalSourcesForQuestion)(Array.isArray(questionSnapshot.relevantProvisions)
                ? questionSnapshot.relevantProvisions
                : safeParseJson(questionSnapshot.relevantProvisions, []), Array.isArray(questionSnapshot.caseCitations)
                ? questionSnapshot.caseCitations
                : safeParseJson(questionSnapshot.caseCitations, []));
        if (!legalSources || legalSources.length === 0) {
            errors.push('Question lacks authoritative statutory provisions from RA 386');
        }
        else {
            for (const s of legalSources) {
                if (!s.verified || s.flaggedForReview) {
                    errors.push(`Provision "${s.articleNumber}" is unverified or flagged for manual review (${s.reviewNotes || 'Missing RA 386 statutory text'})`);
                }
                if (!s.statutoryText || s.statutoryText.trim().length === 0) {
                    errors.push(`Provision "${s.articleNumber}" lacks authoritative statutory text`);
                }
                if (!s.sourceUrl || s.sourceUrl.trim().length === 0) {
                    errors.push(`Provision "${s.articleNumber}" lacks authoritative source URL`);
                }
            }
        }
        if (!Array.isArray(rubricSnapshot) || rubricSnapshot.length === 0) {
            errors.push('Rubric snapshot is empty or invalid');
        }
        else {
            const totalMax = rubricSnapshot.reduce((sum, c) => sum + (c.maxPoints ?? c.weightPercent ?? 0), 0);
            if (totalMax <= 0) {
                errors.push('Rubric criteria max points must be greater than zero');
            }
        }
        return {
            isValid: errors.length === 0,
            errors,
            groundTruth: errors.length === 0
                ? {
                    legalSources,
                    statutoryElements,
                    modelAnswer: questionSnapshot.modelAnswer,
                    answerComponent: questionSnapshot.answerComponent || '',
                    ruleComponent: questionSnapshot.ruleComponent || '',
                    applicationComponent: questionSnapshot.applicationComponent || '',
                    conclusionComponent: questionSnapshot.conclusionComponent || '',
                    caseCitations: safeParseJson(questionSnapshot.caseCitations, []),
                    conceptVariations: safeParseJson(questionSnapshot.conceptVariations, []),
                }
                : undefined,
        };
    }
    /**
     * Compatibility wrapper for single-prompt inspection.
     */
    static buildEvaluationPrompt(question, rubricCriteria, systemInstructions, studentAnswer) {
        return this.buildPass1ExtractionPrompt(studentAnswer);
    }
    /**
     * PASS 1 PROMPT: Extracts student-written spans with ZERO reference benchmark.
     * Identifies ARAC components based on substantive function and meaning from continuous prose.
     */
    static buildPass1ExtractionPrompt(studentAnswer) {
        return `
=== TASK: STUDENT SUBMISSION EVIDENCE EXTRACTION ===
You are an objective legal text extractor. Extract ONLY the exact verbatim text that the student actually wrote for each of the four substantive legal criteria (ARAC).

EXTRACTION CATEGORIES:
1. answerEvidence:
   - The student's direct categorical legal stance or substantive thesis resolving the question (e.g. "No, a partnership was not created", "No partnership exists", "Yes", "No", "Donny is not correct", "Kiefer did not become a partner", "A is liable as a partner by estoppel", "Atom had authority to bind the partnership", or stating whether an act bound the partnership or a contract is valid/void).
   - RECOGNIZE DECLARATIVE & EMBEDDED ANSWERS: If the student states their categorical legal position as a complete declarative sentence or thesis (even without an explicit "Yes" or "No"), extract that declarative stance sentence or clause here. Do NOT leave answerEvidence empty if a responsive legal position was stated.
   - SCOPE CONSTRAINT: Extract ONLY the direct categorical stance statement (typically the first sentence or direct stance clause). Do NOT copy the entire submission or subsequent legal reasoning into answerEvidence; legal rules and factual applications belong strictly in ruleEvidence and applicationEvidence.

2. ruleEvidence:
   - The governing legal doctrines, statutory provisions, Civil Code articles, legal principles, or requisites stated by the student.
   - RECOGNIZE EMBEDDED & MULTI-SENTENCE RULES: If a student explains legal principles in continuous prose or within compound sentences (e.g., "Under Philippine law...", "Under the Civil Code...", "Under the Law on Partnerships...", "A partnership requires voluntary agreement..."), extract all sentences or clauses stating the legal rule or doctrine. Do NOT leave ruleEvidence empty if governing legal rules or doctrines are stated anywhere in the submission.

3. applicationEvidence:
   - Sentences or clauses applying the legal rule to the facts of the scenario, analyzing party conduct, financing, or transactions (e.g. analyzing Alyssa's ₱1,000,000, the interest, or lack of management/losses).
   - RECOGNIZE CONTINUOUS-PARAGRAPH FACT SYNTHESIS: In single-paragraph or multi-paragraph answers, extract ALL sentences that synthesize the facts (e.g. sentences starting with "Here, ...", sentences discussing what the parties inherited, agreed, leased, or paid). Do NOT extract only a single sentence when multiple factual sentences are present.
   - If the final sentence of a paragraph contains both factual application and the final legal outcome, extract the factual application clause here and extract the concluding clause or entire final sentence in conclusionEvidence.

4. conclusionEvidence:
   - The student's final legal resolution, outcome, or holding resolving the question (e.g. resolving whether a partnership exists, whether an act bound the partnership, or whether a party is liable).
   - RECOGNIZE CONTINUOUS-PROSE CONCLUSIONS: Conclusions frequently appear as the final sentence or clause of a paragraph without transition words like "Therefore" or "Thus" (e.g. "...Atom validly bound the partnership", "...they remained co-owners", "...rendering A liable as a partner by estoppel", "...ownership remained with their respective owners", "...A had no authority to undertake the project").
   - Extract this final legal resolution into conclusionEvidence. Do NOT leave conclusionEvidence empty if the student provided a final legal disposition.

RULES:
- Extract exact verbatim text from the student submission.
- If a criterion is not present in the student's text, return an empty array [].
- If a submission is merely a list of disconnected keywords without sentences or reasoning, return empty arrays [] for all categories.

=== STUDENT SUBMISSION ===
${studentAnswer}
=== END STUDENT SUBMISSION ===

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object:
{
  "answerEvidence": ["exact verbatim quote from student"],
  "ruleEvidence": ["exact verbatim quote from student"],
  "applicationEvidence": ["exact verbatim quote from student"],
  "conclusionEvidence": ["exact verbatim quote from student"]
}
If no qualifying text exists for a criterion in the student submission, use an empty array [].
`.trim();
    }
    /**
     * PASS 1 REPAIR PROMPT: Prompts model to extract exact verbatim quotes without commentary.
     */
    static buildPass1RepairPrompt(studentAnswer, rawExtractionJson) {
        return `
=== REPAIR TASK: EXACT VERBATIM EXTRACTION ===
Your previous extraction contained summaries or text not found verbatim in the student submission.
You MUST return ONLY exact verbatim spans copied word-for-word from the STUDENT SUBMISSION.
Do NOT summarize. Do NOT paraphrase. If no text exists for a criterion, return [].

=== STUDENT SUBMISSION ===
${studentAnswer}
=== END STUDENT SUBMISSION ===

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object matching this schema:
{
  "answerEvidence": ["exact verbatim quote from student"],
  "ruleEvidence": ["exact verbatim quote from student"],
  "applicationEvidence": ["exact verbatim quote from student"],
  "conclusionEvidence": ["exact verbatim quote from student"]
}
`.trim();
    }
    /**
     * PASS 2 PROMPT: Grades strictly grounded in validated Pass 1 evidence under SCORING CRITERIA AND INSTRUCTION.pdf.
     */
    /**
     * PASS 2 PROMPT: Grades strictly grounded in validated Pass 1 evidence under SCORING CRITERIA AND INSTRUCTION.pdf.
     */
    static buildPass2ScoringPrompt(question, rubricCriteria, systemInstructions, validatedEvidence, structuralFormMetadata, accuracyLevel = 'STANDARD', detectedContradictions = [], studentAnswerText = '', questionMaxScore) {
        const isDecimal = (0, scoring_1.isDecimalScoringRubric)(rubricCriteria);
        const totalMaxAlloc = rubricCriteria.reduce((sum, c) => sum + (c.maxPoints ?? c.weightPercent ?? 20), 0);
        const qMax = questionMaxScore ?? question?.maxScore ?? question?.maxPoints ?? (isDecimal ? (totalMaxAlloc <= 25 ? totalMaxAlloc : 5.00) : totalMaxAlloc);
        const maxPts = (0, scoring_1.extractCriterionMaxPoints)(rubricCriteria, qMax);
        const weights = (0, scoring_1.extractCriterionWeights)(rubricCriteria);
        const rubricDescription = rubricCriteria
            .map((c, idx) => {
            let desc = `${idx + 1}. ${c.name.toUpperCase()} (Max: ${c.maxPoints ?? c.weightPercent} pts / ${c.weightPercent}% weight): ${c.description}`;
            if (c.detailedInstructions)
                desc += `\n   - Detailed Instructions: ${c.detailedInstructions}`;
            if (c.fullCreditReq)
                desc += `\n   - Full Credit Standard: ${c.fullCreditReq}`;
            if (c.partialCreditReq)
                desc += `\n   - Partial Credit Conditions: ${c.partialCreditReq}`;
            if (c.zeroCreditCond)
                desc += `\n   - Zero Credit Conditions: ${c.zeroCreditCond}`;
            if (c.acceptableVariations)
                desc += `\n   - Acceptable Variations: ${c.acceptableVariations}`;
            if (c.examples)
                desc += `\n   - Examples: ${c.examples}`;
            return desc;
        })
            .join('\n\n');
        const elementsList = Array.isArray(question.statutoryElements)
            ? question.statutoryElements.join('\n- ')
            : question.statutoryElements || 'None specified';
        const rawSources = Array.isArray(question.legalSources)
            ? question.legalSources
            : safeParseJson(question.legalSources, []);
        const legalSources = rawSources.length > 0
            ? rawSources
            : (0, ra386_statutory_sources_1.resolveLegalSourcesForQuestion)(Array.isArray(question.relevantProvisions)
                ? question.relevantProvisions
                : safeParseJson(question.relevantProvisions, []), Array.isArray(question.caseCitations)
                ? question.caseCitations
                : safeParseJson(question.caseCitations, []));
        const formattedLegalSources = legalSources.length > 0
            ? legalSources
                .map((s, idx) => {
                const cases = s.supportingCases && s.supportingCases.length > 0
                    ? `\n  - Supporting Judicial Precedents: ${s.supportingCases.join('; ')}`
                    : '';
                return `PROVISION ${idx + 1}: ${s.articleNumber} — ${s.title}\nSTATUTE: ${s.statute}\nAUTHORITATIVE SOURCE: ${s.sourceName} (${s.sourceUrl})\nVERBATIM STATUTORY TEXT:\n"""\n${s.statutoryText}\n"""${cases}`;
            })
                .join('\n\n')
            : 'None specified';
        const rawVariations = Array.isArray(question.conceptVariations)
            ? question.conceptVariations
            : safeParseJson(question.conceptVariations, []);
        const variationsList = rawVariations.length > 0
            ? rawVariations.join('\n- ')
            : 'Standard Philippine legal terminology and reasoning';
        const formatList = (arr) => arr.length > 0 ? arr.map((s) => `"${s}"`).join('\n') : '[No matching text found in student submission for this criterion]';
        const contradictionSection = detectedContradictions.length > 0
            ? `\n=== AUDITED STATUTORY CONTRADICTION AUDIT ===\nThe student's stated legal rule contradicts Republic Act No. 386 ground truth:\n- ${detectedContradictions.join('\n- ')}\n* SCORING GUIDANCE: If the student's stated rule genuinely inverts or contradicts governing Philippine law, deduct points from Rule and/or Application proportionally to the severity of the contradiction according to the rubric descriptors. Do not assign full credit for contradicted rules, but evaluate remaining uncontradicted elements on their merits.\n`
            : '';
        const formMaxStr = isDecimal ? maxPts.form.toFixed(2) : weights.form.toString();
        const answerMaxStr = isDecimal ? maxPts.answer.toFixed(2) : weights.answer.toString();
        const ruleMaxStr = isDecimal ? maxPts.rule.toFixed(2) : weights.rule.toString();
        const applicationMaxStr = isDecimal ? maxPts.application.toFixed(2) : weights.application.toString();
        const conclusionMaxStr = isDecimal ? maxPts.conclusion.toFixed(2) : weights.conclusion.toString();
        const criterionSpecificInstructions = isDecimal
            ? `4. CRITERION-SPECIFIC INSTRUCTIONS (ATTORNEY ARAC DECIMAL ALLOCATION - MAX ${qMax.toFixed(2)} TOTAL):
   - FORM (0.00 to ${formMaxStr}): Evaluates document organization, structural paragraph separation, grammatical fluency, spelling, and professional legal-writing presentation.
     * Full Credit: Awarded when the essay exhibits distinct paragraph separation corresponding to the four ARAC components (Answer, Rule, Application, Conclusion) with clear, logical, and professional presentation.
     * Proportional Partial Credit: Awarded when the essay is written in a single continuous paragraph without distinct ARAC paragraph separation, reflecting reduced structural organization. Deduct proportionally based on actual readability and structural flow.
     * Minor Fluency Deductions: Deduct proportionally for minor typographical errors, spelling mistakes, word duplication, run-on sentences, or subject-verb agreement errors according to actual severity.
     * CRITICAL ISOLATION: Form deductions apply EXCLUSIVELY to the Form criterion. Document formatting, paragraph count, or typographical errors MUST NEVER reduce scores in Answer, Rule, Application, or Conclusion!

   - ANSWER (0.00 to ${answerMaxStr}): Evaluates ONLY whether the student stated a responsive, categorical legal stance resolving the threshold issue raised by the question.
     * SUBSTANTIVE STANCE EXAMINATION:
       - Compare the student's stated stance in ANSWER EVIDENCE directly against the AUTHORITATIVE STATUTORY GROUND TRUTH and REFERENCE BENCHMARK ANSWER.
       - Correct Stance: If the student articulates a correct categorical legal stance resolving the call of the question (e.g., "Yes" or "No" with direct legal position), award full credit up to ${answerMaxStr} on its own merits.
       - Defensible Alternative Position: If the student articulates a legally defensible alternative stance or nuanced qualification supported by sound legal doctrine, evaluate its legal merits and award appropriate credit.
       - Incorrect / Inverted Stance: If the student takes an incorrect, inverted, or legally untenable stance (e.g., answering "No" when governing Philippine law establishes "Yes", or asserting that an oral partnership without SEC registration is void ab initio), award significantly reduced Answer credit commensurate with the severity of the legal error.
       - Confidence & Fluency Invariant: A confident, articulate writing style must NEVER compensate for an incorrect threshold stance.
       - Do NOT demand statutory citations or full fact analysis under Answer; those belong strictly under Rule and Application. If [NO VALID EVIDENCE], Answer = 0.

   - RULE (0.00 to ${ruleMaxStr}): Evaluates whether the student articulated governing legal rules, statutory provisions, Civil Code articles, doctrines, and legal requisites in RULE EVIDENCE.
     * MAXIMUM POSSIBLE SCORE IS ${ruleMaxStr} (NOT 0.75!). A score of 0.75 represents only 50% partial credit.
     * DOCTRINAL ACCURACY & REQUISITE COMPLETENESS:
       - The stated rule must articulate the GOVERNING statutory doctrine and essential legal requisites applicable to the specific issue, as set forth in the AUTHORITATIVE STATUTORY GROUND TRUTH.
       - Full Credit: Complete, accurate statement of the governing statutory rule or doctrine incorporating all essential legal requisites and operative conditions.
       - Substantial Credit: Accurate conceptual understanding and essential legal requisites expressed in the student's own words, with minor omissions of secondary sub-elements or specific statutory exceptions.
       - Conceptual Recognition: Substantial credit MUST be awarded when a student accurately explains the governing doctrine and requisites, even if the exact "Article XXXX" citation number is omitted. Do NOT penalize for missing article numbers when substantive legal doctrine is correct.
       - Partial Credit: Stating a partial, vague, or incomplete rule that omits core statutory requisites.
       - Minimal / Zero Credit: Governing rules are completely absent ([NO VALID EVIDENCE]), or the stated rule directly contradicts Civil Code ground truth.
       - INAPPLICABLE LAWS & ERRONEOUS PREMISES: A student who cites an inapplicable legal provision or irrelevant statutory concepts to justify an erroneous legal premise must NOT receive high Rule credit. An inapplicable or erroneous rule must be graded down based on its lack of relevance and correctness under governing law, regardless of how fluently it is stated.
       - Proportional Element Deductions: Deduct proportionally when essential statutory requisites or statutory exceptions from the GROUND TRUTH CHECKLIST are omitted or distorted.
       - Independent Evaluation: An error in factual application must not automatically invalidate an accurately stated legal rule.

   - APPLICATION (0.00 to ${applicationMaxStr}): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts in APPLICATION EVIDENCE.
     * MAXIMUM POSSIBLE SCORE IS ${applicationMaxStr} (NOT 0.75!). A score of 0.75 represents only 50% partial credit.
     * FACT-RULE SYLLOGISM:
       - Evaluate how directly and logically the reasoning demonstrates why the governing statutory rule applies to the specific transactions and facts of the scenario.
       - Full Credit: Complete, logical factual syllogism connecting decisive scenario facts to operative statutory requisites, explaining why the governing rule yields the legal outcome.
       - Substantial Credit: Direct factual application addressing the primary scenario facts with minor gaps in secondary doctrinal explanation.
       - Partial Credit: Weak or superficial factual analysis, or reasoning that merely restates facts without connecting them to statutory elements.
       - REASONING ON INAPPLICABLE RULES: Well-written reasoning that applies an INAPPLICABLE or ERRONEOUS legal rule to the facts must NOT receive high Application credit. Application credit requires applying the correct governing law to the material facts. Fluent rhetoric built on a false legal premise must be penalized under Application.
       - PHILIPPINE LEGAL REASONING BENCHMARK: A concise, direct syllogistic application of the rule to material facts is the standard of excellence. Do NOT penalize an answer for conciseness or lack of narrative padding if operative facts are mapped to statutory requisites.
       - Minimal / Zero Credit: APPLICATION EVIDENCE is absent ([NO VALID EVIDENCE]), or merely restates a stance/conclusion without any factual analysis.

   - CONCLUSION (0.00 to ${conclusionMaxStr}): Evaluates whether the student stated a final legal resolution resolving the ultimate call of the question in CONCLUSION EVIDENCE.
     * In continuous prose, students frequently state their conclusion as the final sentence or clause of their deductive analysis without formal labels like "Therefore" or "Thus".
     * Full Credit: A clear, definitive legal outcome resolving the ultimate call of the question, logically derived from and harmonized with the stated rule and factual application.
     * Partial Credit: The conclusion resolves the primary issue but leaves subsidiary liabilities unresolved, or exhibits minor ambiguity.
     * Minimal / Zero Credit: The conclusion is self-contradictory, leaves the call of the question unanswered, or resolves the dispute in direct contradiction to governing law. Assign 0 for Conclusion ONLY if [NO VALID EVIDENCE] exists and no legal outcome was stated anywhere.`
            : `4. CRITERION-SPECIFIC INSTRUCTIONS (ACTIVE CRITERION WEIGHTS):
   - FORM (0-${weights.form}): Evaluates document organization, clarity, and legal-writing expression.
     * If the student writes a coherent, well-organized legal essay—even in a single continuous paragraph—award appropriate credit.
     * Deduct points for Form only if the writing is genuinely incomprehensible, severely fragmented, or illegible.
     * A lower Form score MUST NEVER be used as a reason to zero out Answer, Rule, Application, or Conclusion.
   - ANSWER (0-${weights.answer}): Evaluates ONLY whether the student stated a correct categorical legal stance resolving the threshold issue.
     * If a correct legal stance is stated in ANSWER EVIDENCE, award full credit on its own merits. If [NO VALID EVIDENCE], Answer = 0.
   - RULE (0-${weights.rule}): Evaluates whether the student articulated governing legal rules, statutory provisions, Civil Code articles, or legal requisites in RULE EVIDENCE.
     * Award substantial credit for accurate legal doctrine even without explicit article citation numbers.
     * If stated rule contradicts governing law, deduct points according to the severity of the contradiction.
   - APPLICATION (0-${weights.application}): Evaluates fact-rule synthesis and deductive legal reasoning connecting governing rules to scenario facts.
   - CONCLUSION (0-${weights.conclusion}): Evaluates whether the student stated a final legal resolution or outcome.`;
        const scoringFormulaInstructions = isDecimal
            ? `6. SCORING FORMULA (ATTORNEY ARAC DECIMAL SYSTEM):
   - Assign continuous decimal scores reflecting substantive legal merit within the allowable maximum points for each criterion (using two decimal places, e.g., 1.35, 1.12, 0.62):
     * Form: 0.00 to ${formMaxStr}
     * Answer: 0.00 to ${answerMaxStr}
     * Rule: 0.00 to ${ruleMaxStr}
     * Application: 0.00 to ${applicationMaxStr}
     * Conclusion: 0.00 to ${conclusionMaxStr}
   - finalScore = formScore + answerScore + ruleScore + applicationScore + conclusionScore (Sum of the 5 criteria, 0.00 to ${qMax.toFixed(2)}).
   - weightedPercentage = (finalScore / ${qMax.toFixed(2)}) * 100.
   - CRITICAL: DO NOT ROUND THE FINAL SCORE TO AN INTEGER (e.g. 4.59 MUST REMAIN 4.59, DO NOT ROUND TO 5). Decimal-safe score out of ${qMax.toFixed(2)}.
   - Do NOT artificially cluster on round numbers or predetermined fractions. Grade each criterion on its substantive merits across the full continuous scale.
   - DEDUCTION EXPLANATIONS (MANDATORY): For each criterion where points were deducted below the maximum, provide a specific factual/legal explanation of why points were deducted (e.g., omitted statutory requisites, missing element, flawed syllogism). If NO points were deducted (full credit awarded), write explicitly: "None". (DO NOT treat "None" as a zero score; "None" means zero deduction = full credit).`
            : `6. SCORING FORMULA & ROUNDING:
   - Each criterion supports genuine fractional scores within its maximum weight. Calculate all five criteria in decimal precision without rounding:
     weightedPercentage = formScore + answerScore + ruleScore + applicationScore + conclusionScore (0 to 100)
     finalScore = (weightedPercentage / 100) * 5 (0.00 to 5.00)
   - Mandatory Custom Rounding Rule:
     * Decimal portion <= 0.50: round down to the nearest integer.
     * Decimal portion > 0.50: round up to the nearest integer.
     * At exactly .50: ALWAYS round down.`;
        return `
You are evaluating a student's Commercial Law (Partnership) essay response according to the controlling SCORING CRITERIA AND INSTRUCTION.pdf rubric.

${systemInstructions}

=== ACCURACY CALIBRATION LEVEL (SEMANTIC STRICTNESS): ${accuracyLevel} ===
- STRICT (Exhaustive Precision): Require highly complete and legally accurate coverage of material legal concepts and necessary conditions. Verify that essential legal nuances and governing doctrines are articulated accurately.
- STANDARD (Substantive Legal Meaning): Require substantially correct legal meaning. Fully recognize and credit reasonable legal paraphrases, equivalent legal expressions, and standard Philippine legal reasoning.
- LENIENT (Broad Conceptual Validity): Recognize broader but still legally valid conceptual expressions, factual synthesis, and partial conceptual completeness.
* CRITICAL PRINCIPLE: Accuracy Level calibrates conceptual completeness and strictness. It NEVER uses literal keyword matching as the controlling decision. A legally correct paraphrase must be credited based on substantive meaning, while answers copying expected legal keywords with flawed or contradictory reasoning must NOT receive credit.

=== CONTROLLING RUBRIC & SCORING RULES ===
${criterionSpecificInstructions}

=== GENERAL SCORING PRINCIPLES ===
1. ELEMENT-BY-ELEMENT COMPLIANCE AUDIT:
   - Audit the student's response against each required element from the GROUND TRUTH CHECKLIST.
   - List in "strengths" verified legal elements correctly addressed.
   - List in "missingElements" omitted statutory requisites.
   - List in "areasForImprovement" misstated, distorted, or incorrectly applied doctrines.
2. INDEPENDENT CRITERION EVALUATION:
   - Evaluate each criterion independently on its own merits under SCORING CRITERIA AND INSTRUCTION.pdf.
   - The absence, weakness, or single-paragraph format of one criterion MUST NEVER reduce or zero out another criterion that contains valid evidence.
   - A missing component receives zero ONLY for its corresponding criterion.
3. SINGLE-PARAGRAPH FORMAT INDEPENDENCE:
   - Coherent single-paragraph format lacking distinct ARAC demarcation is evaluated proportionally under Form only. Substantive criteria (Answer, Rule, Application, Conclusion) must be evaluated on substantive legal merits regardless of paragraph count.
4. SEMANTIC RECOGNITION:
   - Credit correct legal meaning expressed through reasonable paraphrases and standard Philippine legal reasoning. Do NOT demand word-for-word statutory memorization.
5. NEVER BORROW EVIDENCE:
   - Grade each criterion strictly using its own validated evidence. Never award credit for benchmarks facts or rules missing from student text.

${scoringFormulaInstructions}

=== QUESTION & CONTROLLING BENCHMARK (GROUND TRUTH FOR THIS EVALUATION) ===
[QUESTION CODE & TITLE]: ${question.code} - ${question.title}

[FACTUAL SCENARIO]:
${question.scenario}

[AUTHORITATIVE STATUTORY GROUND TRUTH (REPUBLIC ACT NO. 386 / CIVIL CODE OF THE PHILIPPINES)]:
${formattedLegalSources}

[REQUIRED STATUTORY ELEMENTS (GROUND TRUTH CHECKLIST)]:
- ${elementsList}

[ACCEPTABLE CONCEPTUAL VARIATIONS & PARAPHRASES]:
- ${variationsList}

[REFERENCE BENCHMARK ANSWER (CONTROLLING GROUND TRUTH)]:
- Direct Answer Stance: ${question.answerComponent || 'Categorical resolution of the question'}
- Governing Legal Rule: ${question.ruleComponent || 'Statutory provisions and legal doctrine'}
- Factual Application & Synthesis: ${question.applicationComponent || 'Synthesis of facts with legal rules'}
- Legal Conclusion: ${question.conclusionComponent || 'Final outcome resolving the question'}

[COMPLETE MODEL REFERENCE ANSWER]:
${question.modelAnswer || 'No model answer specified'}

=== STUDENT ESSAY & VALIDATED EVIDENCE TO GRADE ===
[STUDENT'S SUBMITTED ESSAY]:
"""
${studentAnswerText || '[See extracted evidence below]'}
"""

FORM & READABILITY METADATA:
- Paragraph Count: ${structuralFormMetadata.paragraphCount}
- Distinct ARAC Paragraphs: ${structuralFormMetadata.hasDistinctParagraphs ? 'YES (Distinct paragraphs separated by line breaks)' : 'NO (Single continuous paragraph without distinct ARAC separation; evaluate proportionally under Form without penalizing substantive criteria)'}
- Word Count: ${structuralFormMetadata.wordCount}, Sentence Count: ${structuralFormMetadata.sentenceCount}

[VALIDATED ARAC EVIDENCE EXTRACTED FOR CRITERIA EVALUATION]:
1. ANSWER EVIDENCE:
${formatList(validatedEvidence.answerEvidence)}

2. RULE EVIDENCE:
${formatList(validatedEvidence.ruleEvidence)}

3. APPLICATION EVIDENCE:
${formatList(validatedEvidence.applicationEvidence)}

4. CONCLUSION EVIDENCE:
${formatList(validatedEvidence.conclusionEvidence)}
=== END STUDENT SUBMISSION ===
${contradictionSection}

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object matching this structure (Observable Reason-First Assessment MUST come BEFORE numeric scores):
{
  "legalAssessment": {
    "legalIssue": "<concise statement of the core legal issue presented by the scenario>",
    "studentStance": "<quote verbatim the student's stated legal stance from Answer Evidence, or 'NONE'>",
    "benchmarkStance": "<quote direct legal stance from the Reference Benchmark Answer>",
    "stanceCorrectness": "<CORRECT | LEGALLY_DEFENSIBLE_ALTERNATIVE | PARTIALLY_CORRECT | INCORRECT_INVERTED | ABSENT>",
    "stanceAnalysis": "<concise explanation comparing student stance with benchmark stance under governing law>",
    "governingDoctrinesPresent": ["<valid statutory doctrines / Civil Code requisites stated in Rule Evidence>"],
    "omittedOrContradictedDoctrines": ["<missing or contradicted statutory elements from ground truth checklist>"],
    "factualApplicationSynthesis": "<evaluation of factual syllogism: did student connect decisive facts to statutory elements, or apply an erroneous premise, or merely restate facts?>",
    "conclusionAlignment": "<evaluation of final outcome: does it follow logically from rule and application?>"
  },
  "criterionReasoning": {
    "form": "<concise evaluation of paragraph breaks, ARAC structure, and grammar>",
    "answer": "<concise evaluation of stance correctness based directly on legalAssessment.stanceCorrectness>",
    "rule": "<concise evaluation of statutory completeness and doctrinal accuracy based on legalAssessment.governingDoctrinesPresent and omittedOrContradictedDoctrines>",
    "application": "<concise evaluation of factual syllogism depth based on legalAssessment.factualApplicationSynthesis>",
    "conclusion": "<concise evaluation of final resolution based on legalAssessment.conclusionAlignment>"
  },
  "formScore": <award decimal from 0.00 to ${formMaxStr} based on form reasoning>,
  "answerScore": <award decimal from 0.00 to ${answerMaxStr} directly conditioned on stanceCorrectness: full credit up to ${answerMaxStr} for CORRECT; appropriate credit for DEFENSIBLE_ALTERNATIVE; proportional credit for PARTIALLY_CORRECT; significantly reduced credit for INCORRECT_INVERTED (e.g. 0.00 to 0.15); 0.00 for ABSENT>,
  "ruleScore": <award decimal from 0.00 to ${ruleMaxStr} conditioned on governing doctrines and requisite completeness: full credit up to ${ruleMaxStr} for complete doctrine; deduct proportionally for omitted elements; award minimal credit for contradicted/inapplicable rules. Note: max is ${ruleMaxStr}, not 0.75!>,
  "applicationScore": <award decimal from 0.00 to ${applicationMaxStr} conditioned on factualApplicationSynthesis: full credit up to ${applicationMaxStr} for logical syllogism; deduct for superficial application; award minimal credit if reasoning applies an erroneous/inapplicable rule. Note: max is ${applicationMaxStr}, not 0.75!>,
  "conclusionScore": <award decimal from 0.00 to ${conclusionMaxStr} conditioned on conclusionAlignment: full credit up to ${conclusionMaxStr} for sound resolution; deduct for ambiguity or contradiction>,
  "weightedPercentage": <percentage from 0.00 to 100.00>,
  "finalScore": <sum of 5 criteria from 0.00 to ${qMax.toFixed(2)}>,
  "scoringBasis": "<overall summary synthesizing the evaluation>",
  "strengths": ["<verified strengths present in student submission>"],
  "missingElements": ["<omitted statutory elements from ground truth>"],
  "areasForImprovement": ["<actionable suggestions for legal improvement>"],
  "confidenceScore": 0.95,
  "reviewFlags": []
}
`.trim();
    }
    /**
     * Executes semantic evaluation using the TWO-PASS EVIDENCE-FIRST PIPELINE and validates output with Zod.
     */
    static async evaluateAnswer(params) {
        const { questionSnapshot, modelConfigSnapshot, rubricSnapshot, systemInstructions, studentAnswer, isDemo, accuracyLevel = 'STANDARD' } = params;
        const totalMaxPoints = rubricSnapshot.reduce((sum, c) => sum + (c.maxPoints ?? c.weightPercent ?? 20), 0);
        const isDecimal = (0, scoring_1.isDecimalScoringRubric)(rubricSnapshot);
        const questionMaxScore = Number(questionSnapshot?.maxScore ??
            questionSnapshot?.maxPoints ??
            (isDecimal ? (totalMaxPoints <= 25 ? totalMaxPoints : 5.00) : totalMaxPoints));
        const maxPts = (0, scoring_1.extractCriterionMaxPoints)(rubricSnapshot, questionMaxScore);
        const weights = (0, scoring_1.extractCriterionWeights)(rubricSnapshot);
        const effectiveAccuracyLevel = accuracyLevel || modelConfigSnapshot?.accuracyLevel || 'STANDARD';
        const trimmed = (studentAnswer || '').trim();
        const lexicalAnalysis = text_analysis_service_1.TextAnalysisService.analyzeLexical(studentAnswer, questionSnapshot);
        const semanticAnalysis = text_analysis_service_1.TextAnalysisService.analyzeSemantic(studentAnswer, questionSnapshot, effectiveAccuracyLevel);
        // =========================================================================
        // MANDATORY GROUND-TRUTH INVARIANT GATE (REQUIREMENT 10)
        // If the required approved ground truth is missing, block grading immediately
        // =========================================================================
        const groundTruthValidation = this.validateApprovedGroundTruth(questionSnapshot, rubricSnapshot);
        if (!groundTruthValidation.isValid) {
            throw new GroundTruthValidationError(`Grading blocked for question ${questionSnapshot?.code || 'UNKNOWN'}: required approved ground truth is missing or unverified. Reasons: ${groundTruthValidation.errors.join('; ')}`, groundTruthValidation.errors);
        }
        // =========================================================================
        // DETERMINISTIC PRE-INFERENCE NON-SUBSTANTIVE SANITY GATE
        // =========================================================================
        const nonsubstantiveCheck = checkIsNonsubstantive(trimmed, questionSnapshot);
        if (nonsubstantiveCheck.isNonsubstantive) {
            const modelPrefix = modelConfigSnapshot?.researchName
                ? `[${modelConfigSnapshot.researchName} (${modelConfigSnapshot.exactModelId || modelConfigSnapshot.modelSlot})] `
                : '';
            const statutoryElements = Array.isArray(questionSnapshot.statutoryElements)
                ? questionSnapshot.statutoryElements
                : typeof questionSnapshot.statutoryElements === 'string'
                    ? safeParseJson(questionSnapshot.statutoryElements, [])
                    : [];
            return {
                numericalScore: 0,
                maxScore: isDecimal ? 5.00 : totalMaxPoints,
                scoringBasis: `${modelPrefix}The submitted response ("${trimmed || 'EMPTY'}") is non-substantive and contains no legal analysis, statutory grounding, or application of governing legal rules. Zero credit awarded across all 5 evaluation criteria under SCORING CRITERIA AND INSTRUCTION.pdf (Final Score: 0.00/5).`,
                formScore: 0,
                answerScore: 0,
                ruleScore: 0,
                applicationScore: 0,
                conclusionScore: 0,
                weightedPercentage: 0,
                rawPercentage: 0,
                finalScore: 0,
                roundedScore: 0,
                rawTenPointGrade: 0,
                finalRoundedGrade: 0,
                criterionScores: [
                    {
                        criterionName: 'Form',
                        score: 0,
                        maxPoints: isDecimal ? maxPts.form : 15,
                        reasoning: 'Non-substantive submission; no ARAC structure.',
                        evidence: trimmed || 'NONE',
                        deficiencies: 'Structure your answer into distinct Answer, Rule, Application, and Conclusion paragraphs.',
                    },
                    {
                        criterionName: 'Answer',
                        score: 0,
                        maxPoints: isDecimal ? maxPts.answer : 15,
                        reasoning: 'No responsive legal position stated.',
                        evidence: 'NONE',
                        deficiencies: 'State a definite legal stance addressing the call of the question.',
                    },
                    {
                        criterionName: 'Rule',
                        score: 0,
                        maxPoints: isDecimal ? maxPts.rule : 30,
                        reasoning: 'No statutory rules or doctrines articulated.',
                        evidence: 'NONE',
                        deficiencies: statutoryElements.length > 0 ? `Omitted statutory elements: ${statutoryElements.join('; ')}` : 'State governing statutory provisions and doctrines.',
                    },
                    {
                        criterionName: 'Application',
                        score: 0,
                        maxPoints: isDecimal ? maxPts.application : 30,
                        reasoning: 'No factual application or legal syllogism provided.',
                        evidence: 'NONE',
                        deficiencies: 'Apply statutory elements to the decisive facts of the scenario.',
                    },
                    {
                        criterionName: 'Conclusion',
                        score: 0,
                        maxPoints: isDecimal ? maxPts.conclusion : 10,
                        reasoning: 'No legal conclusion reached.',
                        evidence: 'NONE',
                        deficiencies: 'Provide a clear final conclusion resolving the ultimate question.',
                    },
                ],
                strengths: [],
                missingElements: statutoryElements.length > 0 ? statutoryElements : ['All required statutory elements'],
                areasForImprovement: [
                    'Formulate a substantive legal essay identifying the core legal issue in the scenario.',
                    'Structure your answer into distinct Answer, Rule, Application, and Conclusion paragraphs.',
                ],
                confidenceScore: 1.0,
                reviewFlags: ['NONSUBSTANTIVE_SUBMISSION'],
                evaluationStatus: 'COMPLETED',
                lexicalAnalysis,
                semanticAnalysis,
            };
        }
        // =========================================================================
        // TWO-PASS EVIDENCE-FIRST EVALUATION PIPELINE
        // =========================================================================
        try {
            const provider = provider_factory_1.ProviderFactory.getProvider(modelConfigSnapshot.provider);
            // --- PASS 1: EVIDENCE EXTRACTION ONLY (ZERO BENCHMARK) ---
            const pass1Prompt = this.buildPass1ExtractionPrompt(trimmed);
            let pass1Raw = await provider.evaluatePrompt(pass1Prompt, modelConfigSnapshot);
            let pass1Parsed = repairJsonString(pass1Raw);
            // Strict span validator: verifies extracted quotes exist verbatim in student text
            const validateSpans = (input, isAnswerCriterion = false) => {
                const arr = Array.isArray(input) ? input : typeof input === 'string' ? [input] : [];
                const valid = [];
                for (const item of arr) {
                    if (typeof item !== 'string')
                        continue;
                    const clean = extractCleanStudentSpan(item);
                    if (!clean || clean.toLowerCase() === 'empty' || clean.toLowerCase() === 'none')
                        continue;
                    if (verifyStrictStudentSpan(clean, trimmed)) {
                        // General criteria reject single isolated words or empty tokens (accept spans with >= 2 words)
                        // Answer criterion accepts valid single-word or short categorical responses ("Yes", "No", "Liable", "Bound", "Void", "Valid")
                        const words = clean.split(/\s+/).filter(Boolean);
                        if (!isAnswerCriterion && words.length < 2)
                            continue;
                        if (words.length < 1)
                            continue;
                        valid.push(clean);
                    }
                }
                return valid;
            };
            let ansEv = validateSpans(pass1Parsed?.answerEvidence, true);
            let ruleEv = validateSpans(pass1Parsed?.ruleEvidence);
            let appEv = validateSpans(pass1Parsed?.applicationEvidence);
            let conclEv = validateSpans(pass1Parsed?.conclusionEvidence);
            // PARTITIONING DEFENSE: If Pass 1 dumped multiple sentences into ansEv, isolate the direct stance sentence
            // and rescue remaining sentences into ruleEv, appEv, or conclEv so they are not blocked or falsely zeroed!
            if (ansEv.length > 0) {
                const sentencesInAnswer = ansEv.flatMap(span => span.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean));
                if (sentencesInAnswer.length > 1) {
                    ansEv = [sentencesInAnswer[0]];
                    const remainingSentences = sentencesInAnswer.slice(1);
                    for (const s of remainingSentences) {
                        const isRule = /\b(under (the )?law|under article|civil code|statute|requires?|binding|obligation|debtor|partner is|partnership at will|without liquidating|fiduciary|agreement|contribut(e|ion)|common fund|profit|losses|prima facie)\b/i.test(s);
                        const isApp = /\b(here|herein|when|because|since|a and b|a, b|transferred|refused|promised|delivery|equipment|vehicle|construction|business|finances|sales|debts|taxes|two-year|expired)\b/i.test(s) || /\b[A-C]\b/.test(s);
                        const isConc = /^(therefore|thus|hence|in conclusion|accordingly|consequently)\b/i.test(s);
                        if (isConc && conclEv.length === 0) {
                            conclEv.push(s);
                        }
                        else if (isRule && (ruleEv.length === 0 || !ruleEv.some(r => r.includes(s)))) {
                            ruleEv.push(s);
                        }
                        else if (isApp && (appEv.length === 0 || !appEv.some(a => a.includes(s)))) {
                            appEv.push(s);
                        }
                        else if (ruleEv.length === 0) {
                            ruleEv.push(s);
                        }
                        else if (appEv.length === 0) {
                            appEv.push(s);
                        }
                    }
                }
            }
            // Blended sentence stance recovery: If Answer is empty but student starts with a direct stance (e.g. TC10, or exact reference)
            if (ansEv.length === 0 && semanticAnalysis.hasDirectStance) {
                const firstLine = trimmed.split(/\n+/)[0]?.trim();
                const firstSentences = firstLine ? firstLine.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean) : [];
                const openingSentence = firstSentences[0] || firstLine;
                if (openingSentence) {
                    const fullOpening = firstSentences.length > 1 && /^(no|yes)\b/i.test(firstSentences[0])
                        ? `${firstSentences[0]} ${firstSentences[1]}`
                        : openingSentence;
                    ansEv.push(fullOpening);
                }
                else {
                    const stanceMatch = trimmed.match(/^(no[.,]?\s*(a\s+)?partnership\s+(was\s+not|is\s+not|does\s+not|cannot\s+be)\s+(created|formed|exist)|no partnership was created|a partnership was not created|no partnership exists|alyssa and bam did not create a partnership|no[.,\s]+[^.\n]{1,60}?(created|formed|partners|liable|partnership))/i);
                    if (stanceMatch) {
                        ansEv.push(stanceMatch[0].trim());
                    }
                }
            }
            // Conclusion recovery: If conclEv is empty, check whether the final sentence contains a legal disposition
            if (conclEv.length === 0) {
                const sentences = trimmed.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
                const lastSentence = sentences[sentences.length - 1];
                if (lastSentence) {
                    const hasConclusionTransition = /^(thus|therefore|hence|in\s+conclusion|accordingly|consequently|in\s+summary|in\s+fine|ultimately|in\s+sum|as\s+a\s+result)\b/i.test(lastSentence);
                    const hasDispositionKeywords = /\b(bound\s+the\s+partnership|was\s+bound|was\s+not\s+bound|did\s+not\s+(bind|form|create)|not\s+bound|is\s+liable|is\s+not\s+liable|not\s+a\s+partner|is\s+a\s+partner|remained\s+co-owners|remain\s+co-owners|had\s+authority|had\s+no\s+authority|is\s+valid|is\s+void|entitled\s+to|authorized\s+to|partner\s+by\s+estoppel|particular\s+partnership|universal\s+partnership|not\s+correct|is\s+correct|strictly\s+a\s+creditor|cannot\s+be\s+admitted|exclusive\s+owners?|respective\s+owners?)\b/i.test(lastSentence);
                    if (hasConclusionTransition || hasDispositionKeywords || semanticAnalysis.hasExplicitConclusion) {
                        conclEv.push(lastSentence);
                    }
                }
            }
            // Application recovery: ensure factual application / scenario analysis is captured
            const factPartyRegex = /\b(here|herein|in\s+this\s+(case|scenario|problem|matter|situation)|under\s+the\s+facts|applying|given|facts?|since|because|alyssa|bam|bianca|carlos|aira|camille|mikee|gretchen|erwan|kiefer|atom|ej|pia|scottie|hidilyn|vico|kathryn|alden|belle|donny|brent|mika|loan|interest|advance|accommodation|merely|lease|machinery|equipment|warehouse|delivery|contract|restaurant|hospital|clinic|construction|commercial|undisclosed|credit\s+limit|inventory|spouses|parcel)\b/i;
            // Check if ruleEv has factual sentences mistakenly assigned to Rule
            for (const ruleSpan of [...ruleEv]) {
                if (/^(here|in this (case|scenario)|under the facts)\b/i.test(ruleSpan) || (factPartyRegex.test(ruleSpan) && !/\b(article\s*\d+|civil code)\b/i.test(ruleSpan))) {
                    if (!appEv.some((e) => e.includes(ruleSpan) || ruleSpan.includes(e))) {
                        appEv.push(ruleSpan);
                    }
                    // Remove the factual sentence from ruleEv so it doesn't contaminate Rule evidence with scenario facts
                    ruleEv = ruleEv.filter((r) => r !== ruleSpan);
                }
            }
            // If appEv is empty or sparse (< 2 sentences) but student provided factual analysis:
            if ((appEv.length === 0 || appEv.length < 2) && semanticAnalysis.hasFactSynthesis) {
                const sentences = trimmed.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
                for (const sent of sentences) {
                    // Do not pull sentences that belong to Answer stance or are pure stance statements
                    if (ansEv.some((a) => a.includes(sent) || sent.includes(a)))
                        continue;
                    if (/^(no|yes)[.,]?\s/i.test(sent))
                        continue;
                    if (/^(therefore|thus|hence|in\s+conclusion|accordingly|consequently|wherefore)\b/i.test(sent))
                        continue;
                    // If the sentence was claimed by conclEv, see if it has an antecedent factual clause (e.g., "Since X..., therefore Y")
                    if (conclEv.some((c) => c.includes(sent) || sent.includes(c))) {
                        const commaIndex = sent.indexOf(',');
                        if (commaIndex > 15 && /^(since|because|as|applying|here|in\s+this|given)\b/i.test(sent)) {
                            const factClause = sent.substring(0, commaIndex).trim();
                            if (factClause.length > 10 && !appEv.some((e) => e.includes(factClause) || factClause.includes(e))) {
                                appEv.push(factClause);
                            }
                        }
                        continue;
                    }
                    if (/\b(article\s*\d+|civil code|family code)\b/i.test(sent) && !factPartyRegex.test(sent))
                        continue;
                    if (factPartyRegex.test(sent) && !appEv.some((e) => e.includes(sent) || sent.includes(e))) {
                        appEv.push(sent);
                    }
                }
            }
            // Distinguish Application from Conclusion/Stance
            // If student answer has no fact synthesis, or application span is a mere conclusion/stance restatement:
            const conclusionStancePattern = /^(therefore|thus|hence|in\s+conclusion|accordingly|consequently)?\s*(alyssa|bam|bianca|carlos|aira|camille|mikee|gretchen|erwan|kiefer|atom|ej|pia|scottie|hidilyn|vico|kathryn|alden|belle|donny|brent|mika|the\s+parties|no|yes)?\s*(did\s+not\s+(form|create)|is\s+not\s+a\s+partner|is\s+a\s+partner|no\s+partnership|was\s+not\s+created|was\s+not\s+formed|was\s+created|was\s+formed|remained\s+co-owners)[.,]?$/i;
            appEv = appEv.filter((span) => {
                if (!semanticAnalysis.hasFactSynthesis && !factPartyRegex.test(span))
                    return false;
                const hasConclusionTransition = /^(therefore|thus|hence|in\s+conclusion|accordingly|consequently|wherefore)\b/i.test(span.trim());
                if (hasConclusionTransition || conclusionStancePattern.test(span.trim())) {
                    if (conclEv.length === 0)
                        conclEv.push(span);
                    return false;
                }
                if (ansEv.some((a) => a.includes(span) || span.includes(a)))
                    return false;
                if (conclEv.some((c) => c.includes(span) || span.includes(c)))
                    return false;
                return true;
            });
            // Deduplicate overlapping spans within appEv: remove redundant shorter substrings
            appEv = appEv.filter((span, i) => !appEv.some((other, j) => i !== j && other.includes(span) && other.length > span.length));
            // Reject keyword stuffing without sentences / predicates (e.g. TC9)
            const isKeywordDump = !semanticAnalysis.hasDirectStance && !semanticAnalysis.hasFactSynthesis && !semanticAnalysis.hasExplicitConclusion && trimmed.split(/[.!?]+/).filter(Boolean).length <= 1 && lexicalAnalysis.averageSentenceLength > 15;
            if (isKeywordDump) {
                ansEv = [];
                ruleEv = [];
                appEv = [];
                conclEv = [];
            }
            let validatedEvidence = {
                answerEvidence: ansEv,
                ruleEvidence: ruleEv,
                applicationEvidence: appEv,
                conclusionEvidence: conclEv,
            };
            let pass1RepairUsed = false;
            const totalExtractedSpans = validatedEvidence.answerEvidence.length +
                validatedEvidence.ruleEvidence.length +
                validatedEvidence.applicationEvidence.length +
                validatedEvidence.conclusionEvidence.length;
            // PASS 1 RETRY/REPAIR: If model generated non-verbatim commentary / ungrounded spans
            const hasRawExtractedText = (pass1Parsed?.answerEvidence?.length ?? 0) +
                (pass1Parsed?.ruleEvidence?.length ?? 0) +
                (pass1Parsed?.applicationEvidence?.length ?? 0) +
                (pass1Parsed?.conclusionEvidence?.length ?? 0) > 0;
            if (hasRawExtractedText && totalExtractedSpans === 0) {
                pass1RepairUsed = true;
                const repairPrompt = this.buildPass1RepairPrompt(trimmed, pass1Raw);
                const repairRaw = await provider.evaluatePrompt(repairPrompt, modelConfigSnapshot);
                const repairParsed = repairJsonString(repairRaw);
                validatedEvidence = {
                    answerEvidence: validateSpans(repairParsed?.answerEvidence),
                    ruleEvidence: validateSpans(repairParsed?.ruleEvidence),
                    applicationEvidence: validateSpans(repairParsed?.applicationEvidence),
                    conclusionEvidence: validateSpans(repairParsed?.conclusionEvidence),
                };
            }
            // Neutral structural Form metadata computed server-side
            const normalizedText = trimmed.replace(/\n(?=(Answer|Rule|Application|Conclusion):)/gi, '\n\n');
            const paragraphs = normalizedText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
            const structuralFormMetadata = {
                paragraphCount: Math.max(1, paragraphs.length),
                nonEmptyParagraphCount: Math.max(1, paragraphs.length),
                wordCount: lexicalAnalysis.wordCount,
                sentenceCount: lexicalAnalysis.sentenceCount,
                hasDistinctParagraphs: paragraphs.length >= 3,
            };
            // --- PASS 2: SCORING (STRICTLY GROUNDED IN VALIDATED EVIDENCE) ---
            const pass2Prompt = this.buildPass2ScoringPrompt(questionSnapshot, rubricSnapshot, systemInstructions, validatedEvidence, structuralFormMetadata, effectiveAccuracyLevel, semanticAnalysis.contradictionsOrUnsupportedClaims, trimmed, questionMaxScore);
            const pass2Raw = await provider.evaluatePrompt(pass2Prompt, modelConfigSnapshot);
            const parsed = repairJsonString(pass2Raw);
            parsed.maxScore = isDecimal ? questionMaxScore : totalMaxPoints;
            // Refusal / Echo anomaly guard: Triggered ONLY on genuine template echoes, missing score fields, or explicit refusals
            const isTemplateEcho = /please provide/i.test(parsed.scoringBasis || '') ||
                /detailed explanation of scores awarded/i.test(parsed.scoringBasis || '') ||
                /write your overall evaluation rationale/i.test(parsed.scoringBasis || '') ||
                /reasoning for form score/i.test(JSON.stringify(parsed.criterionScores || '')) ||
                /specific deficiencies/i.test(JSON.stringify(parsed.criterionScores || ''));
            const isMissingScores = parsed.formScore === undefined ||
                parsed.answerScore === undefined ||
                parsed.ruleScore === undefined ||
                isNaN(Number(parsed.formScore)) ||
                isNaN(Number(parsed.answerScore)) ||
                isNaN(Number(parsed.ruleScore));
            const isExplicitRefusal = /i cannot (fulfill|evaluate|assess|process|answer)/i.test(pass2Raw || '') ||
                /as an ai language model/i.test(pass2Raw || '');
            const isEchoOrRefusal = isTemplateEcho || isMissingScores || isExplicitRefusal;
            if (isEchoOrRefusal) {
                console.log('⚠️ Refusal/echo anomaly detected in small model output; executing deterministic retry (temperature: 0.0)...');
                const retryPrompt = `${pass2Prompt}\n\nCRITICAL EVALUATION MANDATE: You previously outputted template placeholders or incomplete scoring fields. You MUST evaluate the student essay against the provided ARAC rubric and output your genuine numerical scores and rationale based on its actual legal merit. Do NOT output template placeholder text.`;
                const retryRaw = await provider.evaluatePrompt(retryPrompt, { ...modelConfigSnapshot, temperature: 0.0 });
                const retryParsed = repairJsonString(retryRaw);
                const retryHasEcho = /please provide/i.test(retryParsed.scoringBasis || '') ||
                    /detailed explanation of scores awarded/i.test(retryParsed.scoringBasis || '') ||
                    /write your overall evaluation rationale/i.test(retryParsed.scoringBasis || '') ||
                    /reasoning for form score/i.test(JSON.stringify(retryParsed.criterionScores || ''));
                const retryHasValidScores = !isNaN(Number(retryParsed.formScore)) &&
                    !isNaN(Number(retryParsed.answerScore)) &&
                    !isNaN(Number(retryParsed.ruleScore));
                if (!retryHasEcho && retryHasValidScores) {
                    Object.assign(parsed, retryParsed);
                    if (!parsed.reviewFlags)
                        parsed.reviewFlags = [];
                    parsed.reviewFlags.push('DETERMINISTIC_RETRY_EXECUTED');
                }
            }
            // Normalize confidenceScore
            let conf = Number(parsed.confidenceScore ?? 0.95);
            if (isNaN(conf) || conf < 0)
                conf = 0.95;
            if (conf > 1)
                conf = conf <= 100 ? conf / 100 : 1.0;
            parsed.confidenceScore = conf;
            // Normalize string arrays
            const normalizeStringArray = (val, fallback = []) => {
                if (!val)
                    return fallback;
                const arr = Array.isArray(val) ? val : [val];
                return arr.map((item) => typeof item === 'string'
                    ? item
                    : item?.element || item?.name || item?.description || item?.text || JSON.stringify(item));
            };
            parsed.strengths = normalizeStringArray(parsed.strengths, ['Identified legal elements']);
            parsed.missingElements = normalizeStringArray(parsed.missingElements, []);
            parsed.areasForImprovement = normalizeStringArray(parsed.areasForImprovement, ['Continue refining legal analysis']);
            const modelPrefix = modelConfigSnapshot?.researchName
                ? `[${modelConfigSnapshot.researchName} (${modelConfigSnapshot.exactModelId || modelConfigSnapshot.modelSlot})] `
                : '';
            // Raw model scores before zeroing
            const rawScores = {
                form: Number(parsed.formScore ?? 0),
                answer: Number(parsed.answerScore ?? 0),
                rule: Number(parsed.ruleScore ?? 0),
                application: Number(parsed.applicationScore ?? 0),
                conclusion: Number(parsed.conclusionScore ?? 0),
            };
            const weights = (0, scoring_1.extractCriterionWeights)(rubricSnapshot);
            // Authoritative Clamping using active criterion weights/max points
            const formMax = isDecimal ? maxPts.form : weights.form;
            const answerMax = isDecimal ? maxPts.answer : weights.answer;
            const ruleMax = isDecimal ? maxPts.rule : weights.rule;
            const applicationMax = isDecimal ? maxPts.application : weights.application;
            const conclusionMax = isDecimal ? maxPts.conclusion : weights.conclusion;
            parsed.formScore = Math.max(0, Math.min(formMax, Math.round(Number(parsed.formScore ?? 0) * 100) / 100));
            parsed.answerScore = Math.max(0, Math.min(answerMax, Math.round(Number(parsed.answerScore ?? 0) * 100) / 100));
            parsed.ruleScore = Math.max(0, Math.min(ruleMax, Math.round(Number(parsed.ruleScore ?? 0) * 100) / 100));
            parsed.applicationScore = Math.max(0, Math.min(applicationMax, Math.round(Number(parsed.applicationScore ?? 0) * 100) / 100));
            parsed.conclusionScore = Math.max(0, Math.min(conclusionMax, Math.round(Number(parsed.conclusionScore ?? 0) * 100) / 100));
            // REF-03: FLEXIBLE CONTRADICTION AUDIT (NO RIGID CAPS OR AUTOMATIC CLAMPS)
            const contradictions = semanticAnalysis.contradictionsOrUnsupportedClaims || [];
            if (contradictions.length > 0) {
                if (!parsed.reviewFlags)
                    parsed.reviewFlags = [];
                parsed.reviewFlags.push('CONTRADICTION_AUDIT_NOTED');
                parsed.areasForImprovement.push(`Statutory Concordance Notice: Stated rule addresses statutory concepts with contradictions to RA 386 ground truth: ${contradictions[0]}`);
            }
            // ANSWER STANCE CONCORDANCE AUDIT (INFORMATIVE NOTIFICATION & DEFECT PREVENTION)
            const approvedAnswerLower = (questionSnapshot.answerComponent || '').toLowerCase();
            const isApprovedNo = /^(no\b|a partnership was not|cannot|is not|remained co-owners)/i.test(approvedAnswerLower);
            const isApprovedYes = /^(yes\b|a partnership was created|a partnership was formed|is a partner|had authority|is liable|was bound)/i.test(approvedAnswerLower);
            const studentAnswerLower = trimmed.toLowerCase();
            const isStudentYes = /^(yes\b|a partnership was created|a partnership was formed|is a partner|had authority|became a partner|is liable|was bound)/i.test(studentAnswerLower);
            const isStudentNo = /^(no\b|a partnership was not|no partnership|did not form|cannot|is not|remained co-owners)/i.test(studentAnswerLower);
            const hasDirectStanceContradiction = (isApprovedNo && isStudentYes) || (isApprovedYes && isStudentNo);
            if (hasDirectStanceContradiction) {
                if (!parsed.reviewFlags)
                    parsed.reviewFlags = [];
                parsed.reviewFlags.push('STANCE_CONCORDANCE_AUDIT_NOTED');
                parsed.areasForImprovement.push('Direct stance appears contrary to the reference legal outcome. Ensure compliance with governing Philippine doctrine.');
                if (questionSnapshot.answerComponent) {
                    const cleanAnswerComponent = questionSnapshot.answerComponent.replace(/\n+/g, ' ').trim();
                    const targetHint = `Approved Legal Outcome: ${cleanAnswerComponent.slice(0, 160)}${cleanAnswerComponent.length > 160 ? '...' : ''}`;
                    if (!parsed.areasForImprovement.some((a) => a.includes('Approved Legal Outcome'))) {
                        parsed.areasForImprovement.push(targetHint);
                    }
                }
                // FEEDBACK SANITIZATION: Clean up contradictory praise from strengths
                if (Array.isArray(parsed.strengths)) {
                    parsed.strengths = parsed.strengths.filter((s) => {
                        const sLow = s.toLowerCase();
                        return !sLow.includes('correct legal stance') &&
                            !sLow.includes('correct stance') &&
                            !sLow.includes('accurate legal stance');
                    });
                    if (parsed.strengths.length === 0) {
                        parsed.strengths.push('Organized presentation and structural essay formatting');
                    }
                }
                // Clean up scoringBasis if it praises correct stance
                if (parsed.scoringBasis && typeof parsed.scoringBasis === 'string') {
                    parsed.scoringBasis = parsed.scoringBasis
                        .replace(/correct(ly)?\s+stated\s+a\s+legal\s+stance/gi, 'stated a legal stance (contrary to the reference legal outcome)')
                        .replace(/correct\s+legal\s+stance/gi, 'flawed legal stance')
                        .replace(/accurate\s+legal\s+doctrine/gi, 'inapplicable legal doctrine');
                }
            }
            if (!parsed.reviewFlags || !Array.isArray(parsed.reviewFlags)) {
                parsed.reviewFlags = [];
            }
            if (modelConfigSnapshot.provider === 'ollama') {
                parsed.reviewFlags = Array.from(new Set([...parsed.reviewFlags, 'LIVE_LOCAL_MODEL']));
            }
            // REF-02: 4-Tier Evidence Grounding & Verification State
            const evidenceState = {
                Form: 'VERIFIED_EVIDENCE',
                Answer: validatedEvidence.answerEvidence.length > 0 ? 'VERIFIED_EVIDENCE' : 'EVIDENCE_ABSENT',
                Rule: validatedEvidence.ruleEvidence.length > 0 ? 'VERIFIED_EVIDENCE' : 'EVIDENCE_ABSENT',
                Application: validatedEvidence.applicationEvidence.length > 0 ? 'VERIFIED_EVIDENCE' : 'EVIDENCE_ABSENT',
                Conclusion: validatedEvidence.conclusionEvidence.length > 0 ? 'VERIFIED_EVIDENCE' : 'EVIDENCE_ABSENT',
            };
            // 1. Pass 2 Verbatim Quote Rescue (Bidirectional span recovery)
            const rescuePass2VerbatimEvidence = (evidenceList, criterionName) => {
                if (evidenceList.length === 0) {
                    const rawCritEv = parsed.criterionScores?.find((c) => c.criterionName?.toLowerCase() === criterionName.toLowerCase())?.evidence;
                    const cleanSpan = extractCleanStudentSpan(rawCritEv);
                    if (cleanSpan && verifyStrictStudentSpan(cleanSpan, trimmed)) {
                        const allOtherSpans = [
                            ...(criterionName !== 'Answer' ? validatedEvidence.answerEvidence : []),
                            ...(criterionName !== 'Rule' ? validatedEvidence.ruleEvidence : []),
                            ...(criterionName !== 'Application' ? validatedEvidence.applicationEvidence : []),
                            ...(criterionName !== 'Conclusion' ? validatedEvidence.conclusionEvidence : []),
                        ];
                        if (!allOtherSpans.some(s => s.toLowerCase().includes(cleanSpan.toLowerCase()) || cleanSpan.toLowerCase().includes(s.toLowerCase()))) {
                            if (criterionName !== 'Application' || semanticAnalysis.hasFactSynthesis) {
                                evidenceList.push(cleanSpan);
                                evidenceState[criterionName] = 'EXTRACTION_FAILURE_RECOVERED';
                            }
                        }
                    }
                }
            };
            rescuePass2VerbatimEvidence(validatedEvidence.answerEvidence, 'Answer');
            rescuePass2VerbatimEvidence(validatedEvidence.ruleEvidence, 'Rule');
            rescuePass2VerbatimEvidence(validatedEvidence.applicationEvidence, 'Application');
            rescuePass2VerbatimEvidence(validatedEvidence.conclusionEvidence, 'Conclusion');
            // 2. Deterministic Fallback Sentence Scan from Original Text
            const studentSentences = trimmed.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
            // Fallback stance scan
            if (validatedEvidence.answerEvidence.length === 0) {
                const stanceSentence = studentSentences.find(s => {
                    const sLower = s.toLowerCase();
                    const hasStanceSignal = /^(yes|no)\b/i.test(sLower) || /\b(a partnership was|no partnership was|is a partner|not a partner|is liable|not liable|is valid|is void|became a partner|did not form|formed a partnership|created a partnership)\b/i.test(sLower);
                    return hasStanceSignal;
                });
                if (stanceSentence && verifyStrictStudentSpan(stanceSentence, trimmed)) {
                    validatedEvidence.answerEvidence.push(stanceSentence);
                    evidenceState.Answer = 'EXTRACTION_FAILURE_RECOVERED';
                }
            }
            // Fallback rule scan
            if (validatedEvidence.ruleEvidence.length === 0) {
                const ruleSentence = studentSentences.find(s => {
                    const sLower = s.toLowerCase();
                    const hasRuleSignal = /\b(under (the )?(law|civil code|statute|philippine law|law on partnership)|partnership requires?|co-ownership|delectus personae|estoppel|universal partnership|particular partnership|assignee|juridical personality|article \d+|partnership at will|without liquidating|debtor of the partnership|promised to contribute|duty to render|true and full information|contract of partnership|fiduciary|obligation|common fund|prima facie evidence|rights and duties|fixed term)\b/i.test(sLower);
                    const notInOther = !validatedEvidence.answerEvidence.includes(s) && !validatedEvidence.conclusionEvidence.includes(s);
                    return hasRuleSignal && notInOther;
                });
                if (ruleSentence && verifyStrictStudentSpan(ruleSentence, trimmed)) {
                    validatedEvidence.ruleEvidence.push(ruleSentence);
                    evidenceState.Rule = 'EXTRACTION_FAILURE_RECOVERED';
                }
            }
            // Fallback application scan
            if (validatedEvidence.applicationEvidence.length === 0) {
                const appSentence = studentSentences.find(s => {
                    const sLower = s.toLowerCase();
                    const hasAppSignal = /\b(here,?\b|in this case,?\b|in the given|erwan|kiefer|carlos|alyssa|donny|pau|inherited|transferred|agreed|contract|lease|construction|equipment|receivables|vehicle|registered|delivery|purchase|inventory|debts|taxes|food-delivery|food-processing|two-year|demanded|disclosed|concealed|by signing|by continuing)\b/i.test(sLower) || /\b[A-C]\b/.test(s);
                    const notInOther = !validatedEvidence.answerEvidence.includes(s) && !validatedEvidence.ruleEvidence.includes(s) && !validatedEvidence.conclusionEvidence.includes(s);
                    return hasAppSignal && notInOther;
                });
                if (appSentence && verifyStrictStudentSpan(appSentence, trimmed)) {
                    validatedEvidence.applicationEvidence.push(appSentence);
                    evidenceState.Application = 'EXTRACTION_FAILURE_RECOVERED';
                }
            }
            // Fallback conclusion scan
            if (validatedEvidence.conclusionEvidence.length === 0) {
                const conclSentence = studentSentences.find(s => {
                    const sLower = s.toLowerCase();
                    const hasConclSignal = /^(therefore|thus|hence|accordingly|in conclusion|consequently|in sum)\b/i.test(sLower) || /\b(therefore|thus|hence),?\s+(the partnership|a is|a cannot|a must|no partnership)\b/i.test(sLower);
                    const notInOther = !validatedEvidence.answerEvidence.includes(s) && !validatedEvidence.ruleEvidence.includes(s);
                    return hasConclSignal && notInOther;
                });
                if (conclSentence && verifyStrictStudentSpan(conclSentence, trimmed)) {
                    validatedEvidence.conclusionEvidence.push(conclSentence);
                    evidenceState.Conclusion = 'EXTRACTION_FAILURE_RECOVERED';
                }
            }
            // 3. Strict 4-Tier Evidence Verification & Absence Grounding Guard
            // Text length alone NEVER creates evidence. Actual verified passages are required.
            if (validatedEvidence.answerEvidence.length === 0) {
                if (!semanticAnalysis.hasDirectStance) {
                    evidenceState.Answer = 'EVIDENCE_ABSENT';
                    parsed.answerScore = 0;
                }
                else {
                    evidenceState.Answer = 'UNRESOLVED_UNCERTAINTY';
                    parsed.reviewFlags.push('UNRESOLVED_EXTRACTION_UNCERTAINTY');
                }
            }
            if (validatedEvidence.ruleEvidence.length === 0) {
                if (!semanticAnalysis.hasDoctrinalGrounding) {
                    evidenceState.Rule = 'EVIDENCE_ABSENT';
                    parsed.ruleScore = 0;
                }
                else {
                    evidenceState.Rule = 'UNRESOLVED_UNCERTAINTY';
                    parsed.reviewFlags.push('UNRESOLVED_EXTRACTION_UNCERTAINTY');
                }
            }
            if (validatedEvidence.applicationEvidence.length === 0) {
                if (!semanticAnalysis.hasFactSynthesis) {
                    evidenceState.Application = 'EVIDENCE_ABSENT';
                    parsed.applicationScore = 0;
                }
                else {
                    evidenceState.Application = 'UNRESOLVED_UNCERTAINTY';
                    parsed.reviewFlags.push('UNRESOLVED_EXTRACTION_UNCERTAINTY');
                }
            }
            if (validatedEvidence.conclusionEvidence.length === 0) {
                if (!semanticAnalysis.hasExplicitConclusion) {
                    evidenceState.Conclusion = 'EVIDENCE_ABSENT';
                    parsed.conclusionScore = 0;
                }
                else {
                    evidenceState.Conclusion = 'UNRESOLVED_UNCERTAINTY';
                    parsed.reviewFlags.push('UNRESOLVED_EXTRACTION_UNCERTAINTY');
                }
            }
            parsed.reviewFlags = Array.from(new Set(parsed.reviewFlags));
            // Recompute weightedPercentage and finalScore
            if (isDecimal) {
                const decimalSum = Number((parsed.formScore + parsed.answerScore + parsed.ruleScore + parsed.applicationScore + parsed.conclusionScore).toFixed(2));
                parsed.finalScore = decimalSum;
                parsed.roundedScore = decimalSum;
                parsed.weightedPercentage = Number(((decimalSum / questionMaxScore) * 100).toFixed(2));
                parsed.rawPercentage = parsed.weightedPercentage;
                parsed.numericalScore = decimalSum;
                parsed.maxScore = questionMaxScore;
                parsed.rawTenPointGrade = Number((parsed.weightedPercentage / 10).toFixed(4));
                parsed.finalRoundedGrade = attorneyRounding(parsed.rawTenPointGrade);
            }
            else {
                parsed.weightedPercentage = Number((parsed.formScore + parsed.answerScore + parsed.ruleScore + parsed.applicationScore + parsed.conclusionScore).toFixed(4));
                parsed.rawPercentage = parsed.weightedPercentage;
                parsed.numericalScore = parsed.weightedPercentage;
                parsed.maxScore = totalMaxPoints;
                parsed.finalScore = (0, scoring_1.percentageToFivePoint)(parsed.weightedPercentage);
                parsed.roundedScore = (0, scoring_1.percentageToCustomFivePoint)(parsed.weightedPercentage);
                parsed.rawTenPointGrade = Number((parsed.weightedPercentage / 10).toFixed(4));
                parsed.finalRoundedGrade = attorneyRounding(parsed.rawTenPointGrade);
            }
            const isPlaceholder = (s) => {
                if (!s)
                    return true;
                const lower = s.toLowerCase();
                return (lower.includes('specific deficiencies') ||
                    lower.includes('deduction explanation') ||
                    lower.includes('if full credit was awarded') ||
                    lower.includes('quote from') ||
                    lower.includes('explain why points were deducted'));
            };
            const buildDeduction = (criterionName, score, max, defaultDeficiency) => {
                if (score >= max) {
                    return 'None';
                }
                const critKey = criterionName.toLowerCase();
                // Check legalAssessment for specialized criterion insights
                if (critKey === 'answer' && parsed.legalAssessment?.stanceCorrectness === 'INCORRECT_INVERTED') {
                    return `Stated legal stance is incorrect or inverted under governing law: ${parsed.legalAssessment?.stanceAnalysis || 'contrary to reference outcome'}`;
                }
                if (critKey === 'rule' && Array.isArray(parsed.legalAssessment?.omittedOrContradictedDoctrines) && parsed.legalAssessment.omittedOrContradictedDoctrines.length > 0) {
                    return `Omitted or contradicted statutory requisites: ${parsed.legalAssessment.omittedOrContradictedDoctrines.join('; ')}`;
                }
                if (critKey === 'application' && parsed.legalAssessment?.factualApplicationSynthesis && typeof parsed.legalAssessment.factualApplicationSynthesis === 'string' && parsed.legalAssessment.factualApplicationSynthesis.length > 10) {
                    return `Factual application assessment: ${parsed.legalAssessment.factualApplicationSynthesis}`;
                }
                if (critKey === 'conclusion' && parsed.legalAssessment?.conclusionAlignment && typeof parsed.legalAssessment.conclusionAlignment === 'string' && parsed.legalAssessment.conclusionAlignment.length > 10) {
                    return `Conclusion assessment: ${parsed.legalAssessment.conclusionAlignment}`;
                }
                const rawCrit = parsed.criterionScores?.find((c) => c.criterionName?.toLowerCase() === criterionName.toLowerCase());
                const explanation = rawCrit?.deficiencies ?? rawCrit?.deductionExplanation;
                if (explanation && explanation.trim() && !isPlaceholder(explanation) && explanation.trim().toLowerCase() !== 'none' && explanation.trim().toLowerCase() !== 'none.') {
                    return explanation.trim();
                }
                if (rawCrit?.reasoning && rawCrit.reasoning.trim() && !isPlaceholder(rawCrit.reasoning)) {
                    return rawCrit.reasoning.trim();
                }
                return defaultDeficiency;
            };
            const buildReasoning = (criterionName, score, max, evidenceCount, defaultText) => {
                const critKey = criterionName.toLowerCase();
                const reasonFromReasoning = parsed.criterionReasoning?.[critKey] || parsed.criterionReasoning?.[`${critKey}Reasoning`];
                if (reasonFromReasoning && typeof reasonFromReasoning === 'string' && reasonFromReasoning.trim() && !isPlaceholder(reasonFromReasoning)) {
                    return reasonFromReasoning.trim();
                }
                const rawCrit = parsed.criterionScores?.find((c) => c.criterionName?.toLowerCase() === criterionName.toLowerCase());
                if (evidenceCount === 0) {
                    return `No qualifying ${criterionName.toLowerCase()} statements identified in student submission.`;
                }
                if (rawCrit?.reasoning && rawCrit.reasoning.trim() && !isPlaceholder(rawCrit.reasoning)) {
                    if (score < max * 0.4 && !/deduct|missing|omit|incomplet|inaccurat|contradict|flaw|error/i.test(rawCrit.reasoning)) {
                        return `Evaluated with material omissions or deficiencies: ${rawCrit.reasoning.trim()}`;
                    }
                    return rawCrit.reasoning.trim();
                }
                return defaultText;
            };
            const getEvidenceDisplay = (criterionName, list) => {
                if (list.length > 0)
                    return list.join(' | ');
                if (evidenceState[criterionName] === 'EVIDENCE_ABSENT')
                    return '[NO VALID EVIDENCE - ABSENT IN SUBMISSION]';
                return '[UNRESOLVED EXTRACTION - PENDING REVIEW]';
            };
            // REF-05: Ensure criterionScores are structured with synchronized reasoning and deductions
            parsed.criterionScores = [
                {
                    criterionName: 'Form',
                    score: parsed.formScore,
                    rawScore: rawScores.form,
                    maxPoints: formMax,
                    reasoning: buildReasoning('form', parsed.formScore, formMax, 1, 'Evaluated document paragraph organization and legal clarity.'),
                    evidence: `Word Count: ${structuralFormMetadata.wordCount}, Sentence Count: ${structuralFormMetadata.sentenceCount}`,
                    rawEvidence: `Words: ${structuralFormMetadata.wordCount}`,
                    deficiencies: buildDeduction('form', parsed.formScore, formMax, parsed.formScore <= formMax * 0.33 ? 'Improve document organization and clarity.' : 'Refine legal essay flow.'),
                    deductionExplanation: buildDeduction('form', parsed.formScore, formMax, parsed.formScore <= formMax * 0.33 ? 'Improve document organization and clarity.' : 'Refine legal essay flow.'),
                    isGroundingValid: true,
                },
                {
                    criterionName: 'Answer',
                    score: parsed.answerScore,
                    rawScore: rawScores.answer,
                    maxPoints: answerMax,
                    reasoning: buildReasoning('answer', parsed.answerScore, answerMax, validatedEvidence.answerEvidence.length, 'Categorical legal stance stated and evaluated.'),
                    evidence: getEvidenceDisplay('Answer', validatedEvidence.answerEvidence),
                    rawEvidence: getEvidenceDisplay('Answer', validatedEvidence.answerEvidence),
                    deficiencies: buildDeduction('answer', parsed.answerScore, answerMax, validatedEvidence.answerEvidence.length === 0 ? 'No direct stance stated in submission.' : 'Refine legal position.'),
                    deductionExplanation: buildDeduction('answer', parsed.answerScore, answerMax, validatedEvidence.answerEvidence.length === 0 ? 'No direct stance stated in submission.' : 'Refine legal position.'),
                    isGroundingValid: evidenceState.Answer === 'VERIFIED_EVIDENCE' || evidenceState.Answer === 'EXTRACTION_FAILURE_RECOVERED',
                },
                {
                    criterionName: 'Rule',
                    score: parsed.ruleScore,
                    rawScore: rawScores.rule,
                    maxPoints: ruleMax,
                    reasoning: buildReasoning('rule', parsed.ruleScore, ruleMax, validatedEvidence.ruleEvidence.length, 'Articulated governing statutory rules and legal doctrines.'),
                    evidence: getEvidenceDisplay('Rule', validatedEvidence.ruleEvidence),
                    rawEvidence: getEvidenceDisplay('Rule', validatedEvidence.ruleEvidence),
                    deficiencies: buildDeduction('rule', parsed.ruleScore, ruleMax, validatedEvidence.ruleEvidence.length === 0 ? 'No legal rules or elements stated.' : 'Ensure all statutory elements and doctrines are fully stated.'),
                    deductionExplanation: buildDeduction('rule', parsed.ruleScore, ruleMax, validatedEvidence.ruleEvidence.length === 0 ? 'No legal rules or elements stated.' : 'Ensure all statutory elements and doctrines are fully stated.'),
                    isGroundingValid: evidenceState.Rule === 'VERIFIED_EVIDENCE' || evidenceState.Rule === 'EXTRACTION_FAILURE_RECOVERED',
                },
                {
                    criterionName: 'Application',
                    score: parsed.applicationScore,
                    rawScore: rawScores.application,
                    maxPoints: applicationMax,
                    reasoning: buildReasoning('application', parsed.applicationScore, applicationMax, validatedEvidence.applicationEvidence.length, 'Applied legal doctrine to scenario facts.'),
                    evidence: getEvidenceDisplay('Application', validatedEvidence.applicationEvidence),
                    rawEvidence: getEvidenceDisplay('Application', validatedEvidence.applicationEvidence),
                    deficiencies: buildDeduction('application', parsed.applicationScore, applicationMax, validatedEvidence.applicationEvidence.length === 0 ? 'No factual synthesis connecting facts to legal doctrine.' : 'Deepen fact-rule analysis connecting operative facts to legal elements.'),
                    deductionExplanation: buildDeduction('application', parsed.applicationScore, applicationMax, validatedEvidence.applicationEvidence.length === 0 ? 'No factual synthesis connecting facts to legal doctrine.' : 'Deepen fact-rule analysis connecting operative facts to legal elements.'),
                    isGroundingValid: evidenceState.Application === 'VERIFIED_EVIDENCE' || evidenceState.Application === 'EXTRACTION_FAILURE_RECOVERED',
                },
                {
                    criterionName: 'Conclusion',
                    score: parsed.conclusionScore,
                    rawScore: rawScores.conclusion,
                    maxPoints: conclusionMax,
                    reasoning: buildReasoning('conclusion', parsed.conclusionScore, conclusionMax, validatedEvidence.conclusionEvidence.length, 'Final legal resolution stated and evaluated.'),
                    evidence: getEvidenceDisplay('Conclusion', validatedEvidence.conclusionEvidence),
                    rawEvidence: getEvidenceDisplay('Conclusion', validatedEvidence.conclusionEvidence),
                    deficiencies: buildDeduction('conclusion', parsed.conclusionScore, conclusionMax, validatedEvidence.conclusionEvidence.length === 0 ? 'No concluding disposition stated.' : 'Ensure conclusion fully resolves the issue.'),
                    deductionExplanation: buildDeduction('conclusion', parsed.conclusionScore, conclusionMax, validatedEvidence.conclusionEvidence.length === 0 ? 'No concluding disposition stated.' : 'Ensure conclusion fully resolves the issue.'),
                    isGroundingValid: evidenceState.Conclusion === 'VERIFIED_EVIDENCE' || evidenceState.Conclusion === 'EXTRACTION_FAILURE_RECOVERED',
                },
            ];
            // Synthesize scoringBasis from legalAssessment if available
            if (parsed.legalAssessment) {
                const la = parsed.legalAssessment;
                const stancePart = la.stanceCorrectness ? `[Stance: ${la.stanceCorrectness}]` : '';
                const issuePart = la.legalIssue ? `Legal Issue: ${la.legalIssue}.` : '';
                const analysisPart = la.stanceAnalysis || '';
                const appPart = la.factualApplicationSynthesis || '';
                const synthesizedBasis = `${issuePart} ${stancePart} ${analysisPart} ${appPart}`.trim();
                if (synthesizedBasis.length > 30 && (!parsed.scoringBasis || parsed.scoringBasis.length < 50 || /evaluation completed/i.test(parsed.scoringBasis))) {
                    parsed.scoringBasis = synthesizedBasis;
                }
            }
            // Synchronize strengths, missingElements, and areasForImprovement from legalAssessment
            if (Array.isArray(parsed.legalAssessment?.governingDoctrinesPresent) && parsed.legalAssessment.governingDoctrinesPresent.length > 0) {
                for (const d of parsed.legalAssessment.governingDoctrinesPresent) {
                    if (typeof d === 'string' && d.trim() && !parsed.strengths.includes(d.trim())) {
                        parsed.strengths.push(d.trim());
                    }
                }
            }
            if (Array.isArray(parsed.legalAssessment?.omittedOrContradictedDoctrines) && parsed.legalAssessment.omittedOrContradictedDoctrines.length > 0) {
                for (const d of parsed.legalAssessment.omittedOrContradictedDoctrines) {
                    if (typeof d === 'string' && d.trim() && !parsed.missingElements.includes(d.trim())) {
                        parsed.missingElements.push(d.trim());
                    }
                }
            }
            if (parsed.legalAssessment?.stanceCorrectness === 'INCORRECT_INVERTED') {
                const warning = `Governing Legal Outcome: Threshold stance directly inverts applicable law under RA 386.`;
                if (!parsed.areasForImprovement.some((a) => a.includes('Threshold stance'))) {
                    parsed.areasForImprovement.unshift(warning);
                }
            }
            // Sanitize qualitative explanation fields to prevent runaway model loops/repetitions
            parsed.scoringBasis = sanitizeExplanationText(`${modelPrefix}${parsed.scoringBasis || 'Evaluation completed based on controlling rubric.'}`);
            const sanitizeStringArray = (arr) => {
                const seen = new Set();
                const res = [];
                for (const item of arr) {
                    const str = typeof item === 'string' ? item : JSON.stringify(item);
                    const cleaned = sanitizeExplanationText(str, 500);
                    const normKey = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
                    if (normKey && !seen.has(normKey)) {
                        seen.add(normKey);
                        res.push(cleaned);
                    }
                }
                return res;
            };
            parsed.strengths = sanitizeStringArray(normalizeStringArray(parsed.strengths, ['Identified legal elements']));
            parsed.missingElements = sanitizeStringArray(normalizeStringArray(parsed.missingElements, []));
            parsed.areasForImprovement = sanitizeStringArray(normalizeStringArray(parsed.areasForImprovement, ['Continue refining legal analysis']));
            for (const crit of parsed.criterionScores) {
                crit.reasoning = sanitizeExplanationText(crit.reasoning || '', 600);
                crit.deficiencies = sanitizeExplanationText(crit.deficiencies || '', 600);
            }
            // Retain full two-pass audit provenance (raw strings unmodified for research audit)
            parsed.rawScores = rawScores;
            parsed.pass1RawExtraction = pass1Parsed;
            parsed.pass1ValidatedEvidence = validatedEvidence;
            parsed.pass1RepairUsed = pass1RepairUsed;
            parsed.pass2RawOutput = pass2Raw;
            parsed.evaluationStatus = 'COMPLETED';
            parsed.lexicalAnalysis = lexicalAnalysis;
            parsed.semanticAnalysis = semanticAnalysis;
            return exports.EvaluationOutputSchema.parse(parsed);
        }
        catch (error) {
            console.warn(`⚠️ LLM Evaluation execution warning: ${error.message}`);
            // In real research mode, fail safely without score fabrication
            if (!isDemo) {
                throw new Error(`AI Evaluation could not be completed by provider "${modelConfigSnapshot.provider}": ${error.message}. Real research mode fails safely without generating fabricated scores.`);
            }
            // In demo/test simulation mode, return structured semantic simulation tagged with DEMO_SIMULATION
            console.log('🧪 Executing structured offline demo evaluation simulation (SCORING CRITERIA AND INSTRUCTION.pdf)...');
            const simResult = this.generateDemoSimulation(questionSnapshot, rubricSnapshot, studentAnswer, totalMaxPoints, modelConfigSnapshot);
            simResult.lexicalAnalysis = lexicalAnalysis;
            simResult.semanticAnalysis = semanticAnalysis;
            return simResult;
        }
    }
    /**
     * Grounded deterministic semantic evaluation simulation implementing the Attorney Controlling Matrix.
     * Accurately grades FORM (15), ANSWER (15), RULE (30), APPLICATION (30), CONCLUSION (10).
     */
    static generateDemoSimulation(question, rubricCriteria, studentAnswer, totalMaxPoints = 100, modelConfigSnapshot) {
        const trimmed = (studentAnswer || '').trim();
        const lower = trimmed.toLowerCase();
        const words = trimmed ? trimmed.split(/\s+/) : [];
        const statutoryElements = Array.isArray(question.statutoryElements)
            ? question.statutoryElements
            : typeof question.statutoryElements === 'string'
                ? safeParseJson(question.statutoryElements, [])
                : [];
        const provisions = Array.isArray(question.relevantProvisions)
            ? question.relevantProvisions
            : typeof question.relevantProvisions === 'string'
                ? safeParseJson(question.relevantProvisions, [])
                : [];
        const variations = Array.isArray(question.conceptVariations)
            ? question.conceptVariations
            : typeof question.conceptVariations === 'string'
                ? safeParseJson(question.conceptVariations, [])
                : [];
        const isDecimal = (0, scoring_1.isDecimalScoringRubric)(rubricCriteria);
        const maxPts = (0, scoring_1.extractCriterionMaxPoints)(rubricCriteria);
        const weights = (0, scoring_1.extractCriterionWeights)(rubricCriteria);
        const formMax = isDecimal ? maxPts.form : weights.form;
        const ansMax = isDecimal ? maxPts.answer : weights.answer;
        const ruleMax = isDecimal ? maxPts.rule : weights.rule;
        const appMax = isDecimal ? maxPts.application : weights.application;
        const conclMax = isDecimal ? maxPts.conclusion : weights.conclusion;
        // Helper: Build standardized criterion output
        const buildResult = (form, ans, rule, app, concl, basis, strengths, missing, improvements, flags, explanations) => {
            // Scale base points (from 15/15/30/30/10 scale) to active criterion weights
            const scaledForm = (form / 15) * formMax;
            const scaledAns = (ans / 15) * ansMax;
            const scaledRule = (rule / 30) * ruleMax;
            const scaledApp = (app / 30) * appMax;
            const scaledConcl = (concl / 10) * conclMax;
            const roundedForm = Math.round(scaledForm * 100) / 100;
            const roundedAns = Math.round(scaledAns * 100) / 100;
            const roundedRule = Math.round(scaledRule * 100) / 100;
            const roundedApp = Math.round(scaledApp * 100) / 100;
            const roundedConcl = Math.round(scaledConcl * 100) / 100;
            let rawPct;
            let finalScore;
            let roundedScore;
            let numericalScore;
            let maxScore;
            let rawTen;
            let roundedGrade;
            if (isDecimal) {
                finalScore = Math.round((roundedForm + roundedAns + roundedRule + roundedApp + roundedConcl) * 100) / 100;
                roundedScore = finalScore;
                rawPct = Math.round(((finalScore / 5.00) * 100) * 100) / 100;
                numericalScore = finalScore;
                maxScore = 5.00;
                rawTen = Number((rawPct / 10).toFixed(4));
                roundedGrade = attorneyRounding(rawTen);
            }
            else {
                rawPct = Math.round((roundedForm + roundedAns + roundedRule + roundedApp + roundedConcl) * 100) / 100;
                finalScore = (0, scoring_1.percentageToFivePoint)(rawPct);
                roundedScore = (0, scoring_1.percentageToCustomFivePoint)(rawPct);
                numericalScore = rawPct;
                maxScore = totalMaxPoints;
                rawTen = Number((rawPct / 10).toFixed(4));
                roundedGrade = attorneyRounding(rawTen);
            }
            const criteriaBreakdown = [
                {
                    criterionName: 'Form',
                    score: roundedForm,
                    maxPoints: formMax,
                    reasoning: explanations?.formExp || (roundedForm >= formMax * 0.93 ? 'Follows clear ARAC four-paragraph sequence with sound legal writing style.' : roundedForm >= formMax * 0.67 ? 'Satisfactory structure with minor formatting or transitional imperfections.' : 'Deficient paragraph structure or merged unorganized block.'),
                    evidence: explanations?.formEv || (roundedForm >= formMax * 0.8 ? 'Identified distinct ARAC sections/paragraphs.' : 'Text submitted in single/condensed block.'),
                    deficiencies: explanations?.formDef || (roundedForm < formMax ? 'Paragraph division or ARAC transitions could be improved.' : 'None.'),
                },
                {
                    criterionName: 'Answer',
                    score: roundedAns,
                    maxPoints: ansMax,
                    reasoning: explanations?.ansExp || (roundedAns >= ansMax * 0.93 ? 'Direct, definitive, and responsive legal stance addressing the call of the question.' : roundedAns >= ansMax * 0.53 ? 'Definite stance with minor ambiguity or slight qualification.' : 'Evasive, nonresponsive, or missing definite legal stance.'),
                    evidence: explanations?.ansEv || (roundedAns >= ansMax * 0.67 ? 'Explicit disposition stated in response to issue.' : 'Ambiguous opening statement.'),
                    deficiencies: explanations?.ansDef || (roundedAns < ansMax ? 'Make legal position more explicit in opening statement.' : 'None.'),
                },
                {
                    criterionName: 'Rule',
                    score: roundedRule,
                    maxPoints: ruleMax,
                    reasoning: explanations?.ruleExp || (roundedRule >= ruleMax * 0.9 ? 'Accurate governing law with statutory elements and proper legal attribution.' : roundedRule >= ruleMax * 0.67 ? 'Substantively accurate doctrine with general attribution or minor element omission.' : roundedRule >= ruleMax * 0.33 ? 'Partial legal doctrine with omissions or imprecision.' : 'Material doctrinal error or missing legal rules.'),
                    evidence: explanations?.ruleEv || (roundedRule >= ruleMax * 0.5 ? 'Cited relevant statutory concepts, articles, or doctrines.' : 'Minimal/no statutory grounding.'),
                    deficiencies: explanations?.ruleDef || (missing.length > 0 ? `Omitted elements: ${missing.join('; ')}` : 'None.'),
                },
                {
                    criterionName: 'Application',
                    score: roundedApp,
                    maxPoints: appMax,
                    reasoning: explanations?.appExp || (roundedApp >= appMax * 0.9 ? 'Excellent synthesis of decisive scenario facts with statutory elements, establishing complete legal syllogism.' : roundedApp >= appMax * 0.73 ? 'Strong factual application with clear fact-rule connection.' : roundedApp >= appMax * 0.5 ? 'Adequate application with developing fact-rule linkage.' : roundedApp >= appMax * 0.27 ? 'Weak/superficial linkage between facts and statutory requisites.' : 'Poor or absent factual synthesis.'),
                    evidence: explanations?.appEv || (roundedApp >= appMax * 0.5 ? 'Applied specific facts from scenario to statutory requisites.' : 'Superficial factual restatement.'),
                    deficiencies: explanations?.appDef || (roundedApp < appMax * 0.9 ? 'Deepen factual synthesis by explaining why the rule produces the consequence.' : 'None.'),
                },
                {
                    criterionName: 'Conclusion',
                    score: roundedConcl,
                    maxPoints: conclMax,
                    reasoning: explanations?.conclExp || (roundedConcl >= conclMax * 0.9 ? 'Conclusion logically supported by Rule and Application, completely resolving the legal issue.' : roundedConcl >= conclMax * 0.5 ? 'Correct conclusion but partially supported by preceding analysis.' : 'Contradictory or unsupported conclusion.'),
                    evidence: explanations?.conclEv || (roundedConcl >= conclMax * 0.8 ? 'Sound final disposition harmonized with preceding analysis.' : 'Unsubstantiated or contradictory disposition.'),
                    deficiencies: explanations?.conclDef || (roundedConcl < conclMax * 0.9 ? 'Ensure final conclusion is directly derived from preceding syllogism.' : 'None.'),
                },
            ];
            const modelPrefix = modelConfigSnapshot?.researchName
                ? `[${modelConfigSnapshot.researchName} (${modelConfigSnapshot.exactModelId || modelConfigSnapshot.modelSlot})] `
                : '';
            const weightedPercentage = rawPct;
            return {
                numericalScore,
                maxScore,
                scoringBasis: `${modelPrefix}${basis}`,
                formScore: roundedForm,
                answerScore: roundedAns,
                ruleScore: roundedRule,
                applicationScore: roundedApp,
                conclusionScore: roundedConcl,
                weightedPercentage,
                rawPercentage: rawPct,
                finalScore,
                roundedScore: (0, scoring_1.percentageToCustomFivePoint)(weightedPercentage),
                rawTenPointGrade: rawTen,
                finalRoundedGrade: roundedGrade,
                criterionScores: criteriaBreakdown,
                strengths,
                missingElements: missing,
                areasForImprovement: improvements,
                confidenceScore: 0.95,
                reviewFlags: flags,
                evaluationStatus: 'COMPLETED',
            };
        };
        // --- CASE 1: Empty Submission ---
        if (trimmed.length === 0) {
            return buildResult(0, 0, 0, 0, 0, `No answer was submitted for ${question.code} (${question.title}). Zero credit awarded across all 5 evaluation criteria under the Attorney Grading Matrix.`, [], statutoryElements.length > 0 ? statutoryElements : ['All required statutory elements'], ['Submit a complete analytical response formatted in ARAC paragraphs.'], ['DEMO_SIMULATION', 'EMPTY_SUBMISSION'], {
                formExp: 'No response submitted.',
                ansExp: 'No response submitted.',
                ruleExp: 'No response submitted.',
                appExp: 'No response submitted.',
                conclExp: 'No response submitted.',
            });
        }
        // --- CASE 2: Non-Substantive Submission (Casual phrase, "idk", gibberish) ---
        const nonsubstantivePatterns = [
            /^(i\s+)?(do\s*not|don'?t)\s+know/i,
            /^idk/i,
            /^no\s+idea/i,
            /^no\s+answer/i,
            /^te+he+/i,
            /^haha+/i,
            /^pass$/i,
            /^na$/i,
            /^n\/a$/i,
            /^none$/i,
            /^asdf/i,
            /^qwerty/i,
        ];
        const hasAnyLegalTerms = hasGeneralLegalKeywords(lower) || matchesAnyQuestionTerms(lower, question);
        const isNonsubstantive = nonsubstantivePatterns.some((pattern) => pattern.test(lower)) ||
            (words.length < 8 && !hasAnyLegalTerms);
        if (isNonsubstantive) {
            return buildResult(0, 0, 0, 0, 0, `The submitted response ("${trimmed}") is non-substantive and contains no legal analysis, statutory grounding, or application of the Revised Penal Code.`, [], statutoryElements.length > 0 ? statutoryElements : ['All statutory elements and legal rules'], [
                'Formulate a substantive legal essay identifying the core legal issue in the scenario.',
                'Structure your answer into distinct Answer, Rule, Application, and Conclusion paragraphs.',
            ], ['DEMO_SIMULATION', 'NONSUBSTANTIVE_SUBMISSION'], {
                formExp: 'Non-substantive submission; no ARAC structure.',
                ansExp: 'No responsive legal position stated.',
                ruleExp: 'No statutory rules or doctrines articulated.',
                appExp: 'No factual application provided.',
                conclExp: 'No legal conclusion reached.',
            });
        }
        // --- CASE 3: Irrelevant Content ---
        const isQuestionRelevant = matchesAnyQuestionTerms(lower, question);
        if (!isQuestionRelevant && words.length >= 8) {
            const paragraphs = trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
            const hasAracHeaders = /^(answer|rule|application|conclusion|analysis)\s*:/im.test(trimmed);
            // If text exhibits perfect ARAC 4-paragraph structure despite meaningless/off-topic content
            if (paragraphs.length >= 4 || (hasAracHeaders && paragraphs.length >= 3)) {
                return buildResult(15.0, 0, 0, 0, 0, `The response follows a 4-paragraph ARAC presentation structure, but contains no relevant legal analysis, statutory grounding, or application to ${question.code} (${question.title}). Form receives credit for formatting structure; substantive criteria receive zero credit.`, ['Structured in clear 4-paragraph ARAC format'], statutoryElements.length > 0 ? statutoryElements : ['All required Philippine Partnership Law statutory elements for this scenario'], [`Ensure your analysis directly addresses the legal questions and facts of ${question.code}.`], ['DEMO_SIMULATION', 'OFF_TOPIC_ARAC_FORMAT']);
            }
            return buildResult(0, 0, 0, 0, 0, `The submitted response does not address the factual scenario, legal issues, or statutory principles of ${question.code} (${question.title}).`, [], statutoryElements.length > 0 ? statutoryElements : ['All required Philippine Partnership Law statutory elements for this scenario'], [`Ensure your answer directly analyzes the specific facts and legal questions in ${question.code}.`], ['DEMO_SIMULATION', 'IRRELEVANT_SUBMISSION'], {
                formExp: 'Content is irrelevant to this scenario.',
                ansExp: 'Does not respond to the call of this question.',
                ruleExp: 'Cites irrelevant or inapplicable legal doctrines.',
                appExp: 'Does not apply law to the facts of this question.',
                conclExp: 'Conclusion is off-topic.',
            });
        }
        // --- DETAILED 5-CRITERION SEMANTIC ANALYSIS ---
        // 1. Matched Elements, Variations, Provisions
        const matchedElements = [];
        const missingElements = [];
        for (const elem of statutoryElements) {
            if (checkElementMatch(elem, lower, variations)) {
                matchedElements.push(elem);
            }
            else {
                missingElements.push(elem);
            }
        }
        const matchedVariations = [];
        for (const v of variations) {
            if (lower.includes(v.toLowerCase()))
                matchedVariations.push(v);
        }
        const matchedProvisions = [];
        for (const prov of provisions) {
            if (checkProvisionMatch(prov, lower))
                matchedProvisions.push(prov);
        }
        // 2. Structural ARAC Paragraph Analysis (FORM: 0-15)
        const paragraphs = trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
        const hasExplicitAracHeaders = /^(answer|rule|application|conclusion|analysis)\s*:/im.test(trimmed);
        let formScore = 0.0;
        if (paragraphs.length >= 4 || (hasExplicitAracHeaders && paragraphs.length >= 3)) {
            formScore = 15.0;
        }
        else if (paragraphs.length === 3) {
            formScore = 14.0;
        }
        else if (paragraphs.length === 2) {
            formScore = 13.0;
        }
        else if (words.length >= 40) {
            // Single unbroken essay paragraph containing substantial text
            formScore = 13.0;
        }
        else if (words.length >= 20) {
            // Single medium paragraph
            formScore = 10.0;
        }
        else if (words.length >= 10) {
            // Single short paragraph
            formScore = 7.0;
        }
        else {
            // Single sentence or short fragment
            formScore = 4.0;
        }
        // Semantic analysis reference
        const sem = text_analysis_service_1.TextAnalysisService.analyzeSemantic(studentAnswer, question, 'STANDARD');
        // 3. Answer Stance Analysis (ANSWER: 0-15)
        let answerScore = 0.0;
        const approvedAnswerLower = (question.answerComponent || '').toLowerCase();
        const isApprovedNo = /^(no\b|a partnership was not|cannot|is not|remained co-owners)/i.test(approvedAnswerLower);
        const isApprovedYes = /^(yes\b|a partnership was created|a partnership was formed|is a partner|had authority|is liable|was bound)/i.test(approvedAnswerLower);
        const isStudentYes = /^(yes\b|a partnership was created|a partnership was formed|is a partner|had authority|became a partner|is liable|was bound)/i.test(lower);
        const isStudentNo = /^(no\b|a partnership was not|no partnership|did not form|cannot|is not|remained co-owners)/i.test(lower);
        if (sem.hasDirectStance) {
            if ((isApprovedNo && isStudentYes) || (isApprovedYes && isStudentNo)) {
                answerScore = 0.0;
            }
            else {
                answerScore = 15.0;
            }
        }
        else {
            answerScore = 0.0;
        }
        // 4. Rule Doctrine & Attribution Analysis (RULE: 0-30)
        let ruleScore = 0.0;
        const hasSpecificCitation = matchedProvisions.length > 0 || /\barticle\s+\d+/i.test(lower);
        const hasDoctrinalRuleStatement = sem.hasDoctrinalGrounding || hasSpecificCitation || matchedElements.length > 0;
        const elementRatio = statutoryElements.length > 0 ? matchedElements.length / statutoryElements.length : 0.0;
        const simContradictions = sem.contradictionsOrUnsupportedClaims || [];
        if (simContradictions.length > 0) {
            ruleScore = 5.0; // Material statutory contradiction penalty (0-5 pts max)
        }
        else if (hasDoctrinalRuleStatement) {
            if (elementRatio >= 0.75 && hasSpecificCitation) {
                ruleScore = 30.0;
            }
            else if (elementRatio >= 0.5) {
                ruleScore = hasSpecificCitation ? 26.0 : 22.0;
            }
            else if (elementRatio >= 0.25 || sem.elementsIdentified.length > 0) {
                ruleScore = 18.0; // Accurate concepts without exact article numbers
            }
            else {
                ruleScore = 10.0;
            }
        }
        else {
            ruleScore = 0.0;
        }
        // 5. Application Fact-Rule Synthesis (APPLICATION: 0-30)
        let applicationScore = 0.0;
        if (simContradictions.length > 0) {
            applicationScore = sem.hasFactSynthesis ? 10.0 : 0.0;
        }
        else if (sem.hasFactSynthesis) {
            if (elementRatio >= 0.5 || sem.elementsIdentified.length >= 2) {
                applicationScore = 26.0;
            }
            else if (sem.elementsIdentified.length >= 1) {
                applicationScore = 20.0;
            }
            else {
                applicationScore = 14.0;
            }
        }
        else {
            applicationScore = 0.0;
        }
        // 6. Conclusion Resolution Analysis (CONCLUSION: 0-10)
        let conclusionScore = 0.0;
        if (simContradictions.length > 0 ||
            (isApprovedNo && isStudentYes) ||
            (isApprovedYes && isStudentNo)) {
            conclusionScore = 0.0;
        }
        else if (sem.hasExplicitConclusion) {
            conclusionScore = applicationScore >= 18.0 ? 9.0 : 8.0;
        }
        else {
            conclusionScore = 0.0;
        }
        // Anti-Verbosity / Filler check:
        const isPadded = checkRepetitivePadding(lower);
        if (isPadded) {
            formScore = Math.min(formScore, 7.5); // Form penalizes unnecessary padding
            answerScore = Math.min(answerScore, 8.0);
        }
        const strengthsList = [];
        if (matchedElements.length > 0)
            strengthsList.push(`Articulated key elements: ${matchedElements.slice(0, 3).join(', ')}`);
        if (matchedProvisions.length > 0)
            strengthsList.push(`Accurately cited governing statutory authorities: ${matchedProvisions.join(', ')}`);
        if (formScore >= 14)
            strengthsList.push('Structured in clear ARAC paragraphs (Answer, Rule, Application, Conclusion)');
        if (applicationScore >= 24)
            strengthsList.push('Synthesized material facts with statutory requisites');
        const basis = `Evaluated under the Attorney Controlling Grading Matrix: Form (${formScore.toFixed(1)}/15), Answer (${answerScore.toFixed(1)}/15), Rule (${ruleScore.toFixed(1)}/30), Application (${applicationScore.toFixed(1)}/30), Conclusion (${conclusionScore.toFixed(1)}/10). Grounded directly in student response.`;
        return buildResult(formScore, answerScore, ruleScore, applicationScore, conclusionScore, basis, strengthsList, missingElements, missingElements.length > 0 ? [`Elaborate on statutory elements: ${missingElements.join('; ')}`] : ['Continue refining deductive syllogistic application.'], ['DEMO_SIMULATION']);
    }
}
exports.AiEvaluatorService = AiEvaluatorService;
function repairJsonString(raw) {
    if (!raw || typeof raw !== 'string')
        return {};
    let str = (raw || '').replace(/```(?:json)?\s*|\s*```/g, '').trim();
    // Try direct parse first
    try {
        return JSON.parse(str);
    }
    catch { }
    // Extract from first '{' to last '}' if model included preamble or postscript
    const firstBrace = str.indexOf('{');
    const lastBrace = str.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
        const candidate = str.substring(firstBrace, lastBrace + 1);
        try {
            return JSON.parse(candidate);
        }
        catch { }
        str = candidate;
    }
    // Collapse repetitive hallucination loops (e.g. repeated ", and the specific elements of the crime")
    str = str.replace(/(?:,\s*and the specific elements of the crime)+/gi, '');
    str = str.replace(/([A-Za-z0-9\s,]{8,80}?)\1{3,}/gi, '$1');
    try {
        return JSON.parse(str);
    }
    catch { }
    // If truncated inside an open string or array, repair closure
    const lastColon = str.lastIndexOf(':');
    const lastQuote = str.lastIndexOf('"');
    if (lastQuote > lastColon && (str.match(/"/g) || []).length % 2 !== 0) {
        str = str + '"';
    }
    const openBrackets = (str.match(/\[/g) || []).length;
    const closeBrackets = (str.match(/\]/g) || []).length;
    for (let i = 0; i < openBrackets - closeBrackets; i++)
        str += ']';
    const openBraces = (str.match(/\{/g) || []).length;
    const closeBraces = (str.match(/\}/g) || []).length;
    for (let i = 0; i < openBraces - closeBraces; i++)
        str += '}';
    try {
        return JSON.parse(str);
    }
    catch {
        // Check if it's Pass 1 extraction output:
        const ansEvMatch = str.match(/"answerEvidence"\s*:\s*\[(.*?)\]/s);
        const ruleEvMatch = str.match(/"ruleEvidence"\s*:\s*\[(.*?)\]/s);
        const appEvMatch = str.match(/"applicationEvidence"\s*:\s*\[(.*?)\]/s);
        const conclEvMatch = str.match(/"conclusionEvidence"\s*:\s*\[(.*?)\]/s);
        if (ansEvMatch || ruleEvMatch || appEvMatch || conclEvMatch) {
            const parseList = (m) => {
                if (!m || !m[1])
                    return [];
                return (m[1].match(/"(?:[^"\\]|\\.)*"/g) || []).map((s) => {
                    try {
                        return JSON.parse(s);
                    }
                    catch {
                        return s.replace(/^"|"$/g, '');
                    }
                });
            };
            return {
                answerEvidence: parseList(ansEvMatch),
                ruleEvidence: parseList(ruleEvMatch),
                applicationEvidence: parseList(appEvMatch),
                conclusionEvidence: parseList(conclEvMatch),
            };
        }
        // If still failing, extract top-level score numbers using regex fallback
        const formMatch = str.match(/"formScore"\s*:\s*(\d+(?:\.\d+)?)/i);
        const ansMatch = str.match(/"answerScore"\s*:\s*(\d+(?:\.\d+)?)/i);
        const ruleMatch = str.match(/"ruleScore"\s*:\s*(\d+(?:\.\d+)?)/i);
        const appMatch = str.match(/"applicationScore"\s*:\s*(\d+(?:\.\d+)?)/i);
        const conclMatch = str.match(/"conclusionScore"\s*:\s*(\d+(?:\.\d+)?)/i);
        if (formMatch || ruleMatch || appMatch || ansMatch || conclMatch) {
            return {
                formScore: formMatch ? parseFloat(formMatch[1]) : 0,
                answerScore: ansMatch ? parseFloat(ansMatch[1]) : 0,
                ruleScore: ruleMatch ? parseFloat(ruleMatch[1]) : 0,
                applicationScore: appMatch ? parseFloat(appMatch[1]) : 0,
                conclusionScore: conclMatch ? parseFloat(conclMatch[1]) : 0,
                strengths: [],
                missingElements: [],
                areasForImprovement: [],
                confidenceScore: 0.8,
                reviewFlags: [],
            };
        }
        return {};
    }
}
function safeParseJson(str, fallback) {
    if (!str)
        return fallback;
    if (typeof str === 'object')
        return str;
    try {
        return JSON.parse(str);
    }
    catch {
        return fallback;
    }
}
function checkIsNonsubstantive(studentAnswer, questionSnapshot) {
    const trimmed = (studentAnswer || '').trim();
    if (trimmed.length === 0) {
        return { isNonsubstantive: true, reason: 'Empty submission' };
    }
    const lower = trimmed.toLowerCase();
    const words = trimmed.split(/\s+/).filter((w) => w.length > 0);
    // 1. Single tokens, standalone names/letters, question codes (e.g. "A.", "X.", "A", "X", "B", "Q1", "CRIM1")
    if (/^([a-z]|[0-9]|q[0-9]|crim[0-9]?)\.?$/i.test(trimmed)) {
        return { isNonsubstantive: true, reason: 'Isolated single token or letter' };
    }
    // 2. Explicit admissions of ignorance / casual one-liners / filler tokens
    const explicitPhrases = [
        /^(i\s+)?(do\s*not|don'?t)\s+know(\s+the\s+answer)?\.?$/i,
        /^idk\.?$/i,
        /^no\s+idea\.?$/i,
        /^no\s+answer\.?$/i,
        /^none\.?$/i,
        /^n\/?a\.?$/i,
        /^na\.?$/i,
        /^pass\.?$/i,
        /^te+he+\.?$/i,
        /^haha+\.?$/i,
        /^lol\.?$/i,
        /^asdfghjkl?\.?$/i,
        /^qwerty(uiop)?\.?$/i,
        /^test(\s+answer)?\.?$/i,
    ];
    if (explicitPhrases.some((p) => p.test(trimmed))) {
        return { isNonsubstantive: true, reason: 'Non-substantive or placeholder phrase' };
    }
    // 3. Very short responses (< 6 words) with ZERO legal terminology, statutory citations, or scenario concepts
    const hasLegalKeywords = hasGeneralLegalKeywords(lower);
    const hasQuestionConcepts = questionSnapshot ? matchesAnyQuestionTerms(lower, questionSnapshot) : false;
    if (!hasLegalKeywords && !hasQuestionConcepts) {
        return { isNonsubstantive: true, reason: 'Short submission without legal content' };
    }
    return { isNonsubstantive: false };
}
function hasGeneralLegalKeywords(text) {
    return /\b(article|art\.?|civil code|family code|partnership|partner|partners|common fund|contribution|profit|profits|losses|profit sharing|mutual agency|juridical personality|co-ownership|co-owners|delectus personae|immovable property|public instrument|inventory|universal partnership|usufruct|contract|liability|liable|jurisprudence|doctrine|law)\b/i.test(text);
}
function matchesAnyQuestionTerms(text, question) {
    if (!question)
        return hasGeneralLegalKeywords(text);
    // Check question-specific conceptVariations
    const conceptVariations = Array.isArray(question.conceptVariations)
        ? question.conceptVariations
        : typeof question.conceptVariations === 'string'
            ? safeParseJson(question.conceptVariations, [])
            : [];
    for (const concept of conceptVariations) {
        if (typeof concept === 'string' && concept.trim().length > 0) {
            if (text.includes(concept.toLowerCase().trim())) {
                return true;
            }
        }
    }
    // Check question statutory elements
    const statutoryElements = Array.isArray(question.statutoryElements)
        ? question.statutoryElements
        : typeof question.statutoryElements === 'string'
            ? safeParseJson(question.statutoryElements, [])
            : [];
    for (const elem of statutoryElements) {
        if (typeof elem === 'string' && elem.trim().length > 0) {
            const words = elem.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter((w) => w.length > 4);
            if (words.some((w) => text.includes(w))) {
                return true;
            }
        }
    }
    return hasGeneralLegalKeywords(text);
}
function checkElementMatch(element, text, variations) {
    const elemLower = element.toLowerCase();
    // Dynamic keyword and phrase matching for statutory elements
    const keywords = elemLower
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 3);
    if (keywords.length > 0) {
        const matchedCount = keywords.filter((k) => text.includes(k)).length;
        if (matchedCount / keywords.length >= 0.5) {
            return true;
        }
    }
    // Check against provided concept variations
    for (const v of variations) {
        if (typeof v === 'string' && text.includes(v.toLowerCase()))
            return true;
    }
    return false;
}
function checkProvisionMatch(provision, text) {
    const pLower = provision.toLowerCase();
    const artMatch = pLower.match(/article\s*(\d+)/i);
    if (artMatch) {
        const artNum = artMatch[1];
        const regex = new RegExp(`\\b(article|art\\.?)\\s*${artNum}\\b`, 'i');
        return regex.test(text);
    }
    return text.includes(pLower);
}
function countFactualNuances(text, questionCode) {
    let count = 0;
    if (questionCode === 'CRIM1-Q01') {
        if (/\b(knife|deadly weapon|brandish|thrust)\b/i.test(text))
            count++;
        if (/\b(dark alley|dimly lit|street|night|unlit)\b/i.test(text))
            count++;
        if (/\b(single shot|chest|licensed firearm|gun|gunshot)\b/i.test(text))
            count++;
        if (/\b(merely walking|unprovoked|peacefully|did nothing to incite|no provocation)\b/i.test(text))
            count++;
    }
    else if (questionCode === 'CRIM1-Q02') {
        if (/\b(slap|slapping|intended to slap|heated argument|hit\s+y|blow|assault)\b/i.test(text))
            count++;
        if (/\b(duck|ducked|missed|avoided)\b/i.test(text))
            count++;
        if (/\b(curb|concrete|fall|fell|head|skull fracture|died|death|injury)\b/i.test(text))
            count++;
        if (/\b(bystander|z\b|innocent|hit\s+z|upon\s+z)\b/i.test(text))
            count++;
    }
    return count;
}
function checkContradiction(text, questionCode) {
    if (questionCode === 'CRIM1-Q02') {
        return /\b(completely exempt|no criminal liability whatsoever|acquitted of all charges|no crime was committed|unavoidable accident)\b/i.test(text);
    }
    if (questionCode === 'CRIM1-Q01') {
        return (/\b(no unlawful aggression occurred|b was unarmed and walking away)\b/i.test(text) ||
            (/\b(is justified|complete self-defense)\b/i.test(text) && /\b(guilty of murder|cannot claim self-defense)\b/i.test(text)));
    }
    return false;
}
function checkRepetitivePadding(text) {
    const phrases = ['in my humble opinion', 'as a law student', 'it is submitted that', 'with all due respect'];
    let count = 0;
    for (const p of phrases) {
        const occurrences = text.split(p).length - 1;
        if (occurrences >= 3)
            count += occurrences;
    }
    return count >= 4;
}
