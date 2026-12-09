"use strict";
/**
 * Lexify Mandatory Custom Rounding Rule & Scoring Calculations
 *
 * Scoring Methodology:
 * A. Raw Weighted Scoring Criteria (Sum out of 100%):
 *    - Form: 15% (max 15.00)
 *    - Answer: 15% (max 15.00)
 *    - Rule: 30% (max 30.00)
 *    - Application: 30% (max 30.00)
 *    - Conclusion: 10% (max 10.00)
 *    - TOTAL: 100% (max 100.00)
 *    Raw Weighted Percentage = Form + Answer + Rule + Application + Conclusion.
 *    Individual criteria retain decimal precision without premature rounding.
 *
 * B. Converted 5-Point Scale:
 *    5-Point Score = (Weighted Percentage ÷ 100) × 5
 *    (Examples: 100% -> 5.00, 95% -> 4.75, 90% -> 4.50, 85% -> 4.25, 80% -> 4.00,
 *               75% -> 3.75, 70% -> 3.50, 68% -> 3.40, 60% -> 3.00, 50% -> 2.50,
 *               40% -> 2.00, 20% -> 1.00, 10% -> 0.50, 0% -> 0.00)
 *
 * C. Mandatory Custom Rounding Rule:
 *    Applied ONLY to the final converted 5-point score for each question:
 *    - Decimal portion <= 0.50: ROUND DOWN
 *    - Decimal portion > 0.50: ROUND UP
 *    (Examples: 5.00 -> 5, 4.51 -> 5, 4.50 -> 4, 4.49 -> 4, 4.00 -> 4, 3.51 -> 4,
 *               3.50 -> 3, 3.49 -> 3, 2.51 -> 3, 2.50 -> 2, 2.49 -> 2, 1.51 -> 2,
 *               1.50 -> 1, 1.49 -> 1, 0.50 -> 0)
 *
 * D. Weighted Score (Sum of Rounded scores across Test 1):
 *    WEIGHTED SCORE = Rounded(Q01) + Rounded(Q02) + ... + Rounded(Q15)
 *    Maximum for Test 1: 15 questions × 5 points = 75 points.
 *    Display format: XX/75 (Denominator ALWAYS 75 for Test 1).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CORE_RUBRIC_CRITERIA_KEYS = exports.ATTORNEY_CRITERION_WEIGHTS_FRACTION = exports.ATTORNEY_CRITERION_WEIGHTS_PERCENT = exports.ATTORNEY_DECIMAL_EXAM_TOTAL_MAX = exports.ATTORNEY_DECIMAL_TOTAL_MAX = exports.ATTORNEY_DECIMAL_MAX_POINTS = exports.DEFAULT_RUBRIC_WEIGHTS = void 0;
exports.calculateCriterionMaxPoints = calculateCriterionMaxPoints;
exports.isDecimalScoringRubric = isDecimalScoringRubric;
exports.extractCriterionMaxPoints = extractCriterionMaxPoints;
exports.calculateStandardEvaluationScores = calculateStandardEvaluationScores;
exports.calculateTestOverallScore = calculateTestOverallScore;
exports.validateRubricWeights = validateRubricWeights;
exports.calculateNormalizedCriterionPercentage = calculateNormalizedCriterionPercentage;
exports.extractCriterionWeights = extractCriterionWeights;
exports.calculateDynamicWeightedPercentage = calculateDynamicWeightedPercentage;
exports.percentageToFivePoint = percentageToFivePoint;
exports.roundToCustomFivePoint = roundToCustomFivePoint;
exports.percentageToCustomFivePoint = percentageToCustomFivePoint;
exports.criteriaToCustomFivePoint = criteriaToCustomFivePoint;
exports.formatFivePointScore = formatFivePointScore;
exports.calculateOverallWeightedScore = calculateOverallWeightedScore;
exports.calculateTest1WeightedScore = calculateTest1WeightedScore;
exports.DEFAULT_RUBRIC_WEIGHTS = {
    form: 15,
    answer: 15,
    rule: 30,
    application: 30,
    conclusion: 10,
};
/**
 * Attorney's Exact ARAC Decimal Point Allocation (5.00 Maximum Points)
 * Form: 15% -> 0.75 max
 * Answer: 15% -> 0.75 max
 * Rule: 30% -> 1.50 max
 * Application: 30% -> 1.50 max
 * Conclusion: 10% -> 0.50 max
 * Total: 100% -> 5.00 max
 */
exports.ATTORNEY_DECIMAL_MAX_POINTS = {
    form: 0.75,
    answer: 0.75,
    rule: 1.50,
    application: 1.50,
    conclusion: 0.50,
};
exports.ATTORNEY_DECIMAL_TOTAL_MAX = 5.00;
exports.ATTORNEY_DECIMAL_EXAM_TOTAL_MAX = 75.00;
/**
 * Attorney-approved fixed percentage allocations for every hypothetical question:
 * - Form: 15% (0.15)
 * - Answer: 15% (0.15)
 * - Rule: 30% (0.30)
 * - Application: 30% (0.30)
 * - Conclusion: 10% (0.10)
 * Total: 100% (1.00)
 *
 * NOTE FOR ATTORNEY CONFIRMATION (20-Point Questions):
 * The attorney's example reference table displays Form as 2.00 for 20 points,
 * which conflicts with the stated 15% weight (15% of 20 = 3.00). The mathematically
 * consistent value is 3.00. This is flagged for attorney confirmation before evaluating
 * any future 20-point questions.
 */
exports.ATTORNEY_CRITERION_WEIGHTS_PERCENT = {
    form: 15,
    answer: 15,
    rule: 30,
    application: 30,
    conclusion: 10,
};
exports.ATTORNEY_CRITERION_WEIGHTS_FRACTION = {
    form: 0.15,
    answer: 0.15,
    rule: 0.30,
    application: 0.30,
    conclusion: 0.10,
};
/**
 * Calculates variable question criterion maximum points:
 * Criterion Maximum = Question Maximum × Criterion Weight
 * - 5-Point Question: Form 0.75, Answer 0.75, Rule 1.50, Application 1.50, Conclusion 0.50 (Total: 5.00)
 * - 10-Point Question: Form 1.50, Answer 1.50, Rule 3.00, Application 3.00, Conclusion 1.00 (Total: 10.00)
 * - 20-Point Question: Form 3.00, Answer 3.00, Rule 6.00, Application 6.00, Conclusion 2.00 (Total: 20.00)
 */
function calculateCriterionMaxPoints(questionMaxScore = 5.00) {
    return {
        form: Math.round(questionMaxScore * exports.ATTORNEY_CRITERION_WEIGHTS_FRACTION.form * 100) / 100,
        answer: Math.round(questionMaxScore * exports.ATTORNEY_CRITERION_WEIGHTS_FRACTION.answer * 100) / 100,
        rule: Math.round(questionMaxScore * exports.ATTORNEY_CRITERION_WEIGHTS_FRACTION.rule * 100) / 100,
        application: Math.round(questionMaxScore * exports.ATTORNEY_CRITERION_WEIGHTS_FRACTION.application * 100) / 100,
        conclusion: Math.round(questionMaxScore * exports.ATTORNEY_CRITERION_WEIGHTS_FRACTION.conclusion * 100) / 100,
    };
}
function isDecimalScoringRubric(criteriaOrMaxScore) {
    if (criteriaOrMaxScore === null || criteriaOrMaxScore === undefined)
        return false;
    if (typeof criteriaOrMaxScore === 'boolean')
        return criteriaOrMaxScore;
    if (typeof criteriaOrMaxScore === 'number') {
        return criteriaOrMaxScore > 0 && criteriaOrMaxScore <= 25;
    }
    if (Array.isArray(criteriaOrMaxScore)) {
        if (criteriaOrMaxScore.length === 0)
            return false;
        const totalMax = criteriaOrMaxScore.reduce((sum, c) => sum + Number(c.maxPoints ?? c.weightPercent ?? 0), 0);
        const hasFractions = criteriaOrMaxScore.some((c) => {
            const v = Number(c.maxPoints ?? c.weightPercent ?? 0);
            return v > 0 && Math.floor(v) !== v;
        });
        return (totalMax > 0 && totalMax <= 25) || hasFractions;
    }
    if (typeof criteriaOrMaxScore === 'object') {
        if (criteriaOrMaxScore.isDecimal !== undefined) {
            return Boolean(criteriaOrMaxScore.isDecimal);
        }
        if (criteriaOrMaxScore.rubricId === 'attorney-arac-v1-official' ||
            criteriaOrMaxScore.rubricId === 'attorney-decimal-scoring-v1-1') {
            return true;
        }
        if (criteriaOrMaxScore.datasetType === 'OFFICIAL_STUDENT_RETEST' ||
            criteriaOrMaxScore.researchVersion === 'V1.0_RETEST') {
            return true;
        }
        if (criteriaOrMaxScore.maxScore !== undefined && criteriaOrMaxScore.maxScore !== null) {
            const max = Number(criteriaOrMaxScore.maxScore);
            if (max > 0 && max <= 25)
                return true;
        }
        if (Array.isArray(criteriaOrMaxScore.criteria)) {
            return isDecimalScoringRubric(criteriaOrMaxScore.criteria);
        }
        if (Array.isArray(criteriaOrMaxScore.criterionScores)) {
            return isDecimalScoringRubric(criteriaOrMaxScore.criterionScores);
        }
    }
    return false;
}
function extractCriterionMaxPoints(criteria, questionMaxScore) {
    const isDecimal = isDecimalScoringRubric(criteria) || (questionMaxScore !== undefined && questionMaxScore <= 25);
    const defaults = isDecimal
        ? calculateCriterionMaxPoints(questionMaxScore ?? 5.00)
        : exports.DEFAULT_RUBRIC_WEIGHTS;
    if (!criteria)
        return { ...defaults };
    if (!Array.isArray(criteria)) {
        const norm = {};
        for (const k of exports.CORE_RUBRIC_CRITERIA_KEYS) {
            norm[k] = Number(criteria[k] ?? criteria[k.toUpperCase()] ?? defaults[k]);
        }
        return norm;
    }
    const result = { ...defaults };
    for (const item of criteria) {
        const rawName = (item.name || item.criterionName || '').toLowerCase().trim();
        for (const key of exports.CORE_RUBRIC_CRITERIA_KEYS) {
            if (rawName.includes(key)) {
                const pt = item.maxPoints !== undefined && item.maxPoints !== null
                    ? Number(item.maxPoints)
                    : (isDecimal ? Number(((Number(item.weightPercent ?? defaults[key]) / 100) * (questionMaxScore ?? 5)).toFixed(2)) : Number(item.weightPercent ?? defaults[key]));
                result[key] = pt;
            }
        }
    }
    return result;
}
function calculateStandardEvaluationScores(evalRecordOrCriteria, maxScoreVal) {
    let criteria = [];
    let recordMaxScore = maxScoreVal;
    if (Array.isArray(evalRecordOrCriteria)) {
        criteria = evalRecordOrCriteria;
    }
    else if (evalRecordOrCriteria && typeof evalRecordOrCriteria === 'object') {
        if (Array.isArray(evalRecordOrCriteria.criterionScores)) {
            criteria = evalRecordOrCriteria.criterionScores;
        }
        else if (typeof evalRecordOrCriteria.criterionScores === 'string') {
            try {
                criteria = JSON.parse(evalRecordOrCriteria.criterionScores);
            }
            catch {
                criteria = [];
            }
        }
        if (recordMaxScore === undefined && evalRecordOrCriteria.maxScore !== undefined) {
            recordMaxScore = Number(evalRecordOrCriteria.maxScore);
        }
    }
    const isDecimal = isDecimalScoringRubric(recordMaxScore !== undefined ? recordMaxScore : criteria);
    const qMax = isDecimal ? (recordMaxScore && recordMaxScore > 0 ? recordMaxScore : 5.00) : 100.00;
    const maxPts = isDecimal ? calculateCriterionMaxPoints(qMax) : exports.DEFAULT_RUBRIC_WEIGHTS;
    const getScore = (key) => {
        const item = criteria.find((c) => (c.criterionName || c.name || '').toLowerCase().includes(key));
        return Number(item?.score ?? item?.rawScore ?? 0) || 0;
    };
    const getDeduction = (key, awardedScore, maxPoints) => {
        const item = criteria.find((c) => (c.criterionName || c.name || '').toLowerCase().includes(key));
        const rawDeduction = item?.deductionExplanation ?? item?.deficiencies ?? '';
        if (awardedScore >= maxPoints) {
            return rawDeduction && rawDeduction.toLowerCase() !== 'none.' ? rawDeduction : 'None';
        }
        if (rawDeduction && rawDeduction.trim() !== '') {
            return rawDeduction;
        }
        return `Points deducted: ${(maxPoints - awardedScore).toFixed(2)} pts below maximum.`;
    };
    const formMax = maxPts.form;
    const answerMax = maxPts.answer;
    const ruleMax = maxPts.rule;
    const applicationMax = maxPts.application;
    const conclusionMax = maxPts.conclusion;
    const form = Math.max(0, Math.min(formMax, Math.round(getScore('form') * 100) / 100));
    const answer = Math.max(0, Math.min(answerMax, Math.round(getScore('answer') * 100) / 100));
    const rule = Math.max(0, Math.min(ruleMax, Math.round(getScore('rule') * 100) / 100));
    const application = Math.max(0, Math.min(applicationMax, Math.round(getScore('app') * 100) / 100));
    const conclusion = Math.max(0, Math.min(conclusionMax, Math.round(getScore('conc') * 100) / 100));
    const sum = Math.round((form + answer + rule + application + conclusion) * 100) / 100;
    const criterionScores = [
        { criterionName: 'Form', score: form, maxPoints: formMax, deductionExplanation: getDeduction('form', form, formMax), deficiencies: getDeduction('form', form, formMax) },
        { criterionName: 'Answer', score: answer, maxPoints: answerMax, deductionExplanation: getDeduction('answer', answer, answerMax), deficiencies: getDeduction('answer', answer, answerMax) },
        { criterionName: 'Rule', score: rule, maxPoints: ruleMax, deductionExplanation: getDeduction('rule', rule, ruleMax), deficiencies: getDeduction('rule', rule, ruleMax) },
        { criterionName: 'Application', score: application, maxPoints: applicationMax, deductionExplanation: getDeduction('app', application, applicationMax), deficiencies: getDeduction('app', application, applicationMax) },
        { criterionName: 'Conclusion', score: conclusion, maxPoints: conclusionMax, deductionExplanation: getDeduction('conc', conclusion, conclusionMax), deficiencies: getDeduction('conc', conclusion, conclusionMax) },
    ];
    if (isDecimal) {
        // Attorney Decimal Scoring System:
        // Fixed percentages: Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%
        // Final Score = direct sum of 5 criteria (max qMax, e.g. 5.00)
        // Weighted percentage = (Final Score / qMax) * 100
        const finalScore = Math.min(qMax, Math.max(0, sum));
        const weightedPercentage = Math.round(((finalScore / qMax) * 100) * 100) / 100;
        return {
            isDecimal: true,
            form,
            answer,
            rule,
            application,
            conclusion,
            criterionScores,
            finalScore,
            weightedPercentage,
            roundedScore: finalScore, // NO INTEGER ROUNDING
            maxScore: qMax,
        };
    }
    else {
        // Historical 100-Point Baseline:
        // Form: 0-15, Answer: 0-15, Rule: 0-30, Application: 0-30, Conclusion: 0-10
        // Sum = raw percentage (0-100)
        const rawPercentage = Math.min(100, Math.max(0, sum));
        const finalScore = Number(((rawPercentage / 100) * 5).toFixed(4));
        const roundedScore = roundToCustomFivePoint(finalScore);
        return {
            isDecimal: false,
            form,
            answer,
            rule,
            application,
            conclusion,
            criterionScores,
            finalScore: Number(finalScore.toFixed(2)),
            weightedPercentage: rawPercentage,
            roundedScore,
            maxScore: 100.00,
        };
    }
}
function calculateTestOverallScore(scores, forceDecimal) {
    if (!scores || scores.length === 0) {
        return { score: 0, maxScore: 75.0, display: '0.00/75.00', isDecimal: true };
    }
    const isDecimal = forceDecimal !== undefined
        ? forceDecimal
        : scores.some((s) => typeof s === 'object' && s !== null && s.isDecimal);
    if (isDecimal) {
        const sum = scores.reduce((acc, s) => {
            const val = typeof s === 'number' ? s : Number(s.finalScore ?? s.roundedScore ?? 0);
            return acc + val;
        }, 0);
        const roundedTotal = Math.round(sum * 100) / 100;
        return {
            score: roundedTotal,
            maxScore: 75.00,
            display: `${roundedTotal.toFixed(2)}/75.00`,
            isDecimal: true,
        };
    }
    else {
        const sum = scores.reduce((acc, s) => {
            const val = typeof s === 'number' ? s : Number(s.roundedScore ?? s.finalScore ?? 0);
            return acc + Math.round(val);
        }, 0);
        return {
            score: sum,
            maxScore: 75,
            display: `${sum}/75`,
            isDecimal: false,
        };
    }
}
exports.CORE_RUBRIC_CRITERIA_KEYS = ['form', 'answer', 'rule', 'application', 'conclusion'];
/**
 * Validates criterion weights according to Task 2 & Task 7 requirements:
 * 1. Each weight must be nonnegative (>= 0).
 * 2. All active criterion weights must total exactly 100%.
 * 3. Identifies whether criteria match the original 5 ARAC baseline keys.
 *    Non-matching sets are flagged as experimental.
 * 4. Experimental rubrics require explicit research approval before use in official iterations.
 */
function validateRubricWeights(weights, options) {
    const errors = [];
    let totalWeight = 0;
    let isExperimental = false;
    if (Array.isArray(weights)) {
        if (weights.length === 0) {
            return { isValid: false, totalWeight: 0, errors: ['Rubric must contain at least one criterion.'], isExperimental: false };
        }
        const keys = weights.map((w) => (w.name || '').toLowerCase().trim());
        const matchesAllCore = keys.length === exports.CORE_RUBRIC_CRITERIA_KEYS.length &&
            exports.CORE_RUBRIC_CRITERIA_KEYS.every((k) => keys.includes(k));
        if (!matchesAllCore) {
            isExperimental = true;
        }
        for (const item of weights) {
            const val = Number(item.weightPercent);
            if (isNaN(val)) {
                errors.push(`Non-numeric weight for criterion "${item.name}"`);
            }
            else if (val < 0) {
                errors.push(`Criterion "${item.name}" weight must be non-negative (received ${val})`);
            }
            else {
                totalWeight += val;
            }
        }
    }
    else {
        const normalized = {};
        const keys = Object.keys(weights || {});
        for (const key of keys) {
            normalized[key.toLowerCase()] = Number(weights[key]);
        }
        const matchesAllCore = exports.CORE_RUBRIC_CRITERIA_KEYS.every((k) => normalized[k] !== undefined && !isNaN(normalized[k])) &&
            (options?.allowExperimental || keys.length === exports.CORE_RUBRIC_CRITERIA_KEYS.length);
        if (matchesAllCore && (!options?.allowExperimental || keys.length === exports.CORE_RUBRIC_CRITERIA_KEYS.length)) {
            for (const key of exports.CORE_RUBRIC_CRITERIA_KEYS) {
                const val = normalized[key];
                if (val === undefined || isNaN(val)) {
                    errors.push(`Missing or non-numeric weight for criterion: ${key}`);
                }
                else if (val < 0) {
                    errors.push(`Criterion ${key} weight must be non-negative (received ${val})`);
                }
                else {
                    totalWeight += val;
                }
            }
        }
        else {
            isExperimental = true;
            for (const [key, val] of Object.entries(normalized)) {
                if (isNaN(val)) {
                    errors.push(`Non-numeric weight for criterion "${key}"`);
                }
                else if (val < 0) {
                    errors.push(`Criterion "${key}" weight must be non-negative (received ${val})`);
                }
                else {
                    totalWeight += val;
                }
            }
        }
    }
    // Check total equals exactly 100% (allowing float precision up to 0.001)
    const roundedTotal = Math.round(totalWeight * 10000) / 10000;
    if (Math.abs(roundedTotal - 100) > 0.0001) {
        errors.push(`All active criterion weights must total exactly 100% (current total: ${roundedTotal}%)`);
    }
    // Official evaluation enforcement for experimental rubrics
    if (isExperimental && options?.isOfficial && !options?.isResearchApproved) {
        errors.push('Experimental rubric configurations (modified criteria or non-standard weights) require explicit research approval before use in official research iterations.');
    }
    return {
        isValid: errors.length === 0,
        totalWeight: roundedTotal,
        errors,
        isExperimental,
    };
}
/**
 * Calculates raw weighted percentage when criteria scores are returned on arbitrary scales.
 * Normalizes each criterion score to its configured weight: (score / maxPoints) * weightPercent.
 */
function calculateNormalizedCriterionPercentage(criterionScores) {
    let totalWeightedPercentage = 0;
    for (const c of criterionScores) {
        const score = Number(c.score || 0);
        const maxPoints = Number(c.maxPoints || c.weightPercent || 0);
        const weightPercent = Number(c.weightPercent ?? maxPoints);
        if (maxPoints > 0) {
            totalWeightedPercentage += (score / maxPoints) * weightPercent;
        }
    }
    return Math.min(100, Math.max(0, Math.round(totalWeightedPercentage * 10000) / 10000));
}
/**
 * Normalizes criterion weights from an array of RubricCriterion entities or weight map.
 */
function extractCriterionWeights(criteria) {
    if (!criteria)
        return { ...exports.DEFAULT_RUBRIC_WEIGHTS };
    if (!Array.isArray(criteria)) {
        const norm = {};
        for (const k of exports.CORE_RUBRIC_CRITERIA_KEYS) {
            norm[k] = Number(criteria[k] ?? criteria[k.toUpperCase()] ?? exports.DEFAULT_RUBRIC_WEIGHTS[k]);
        }
        return norm;
    }
    const result = { ...exports.DEFAULT_RUBRIC_WEIGHTS };
    for (const item of criteria) {
        const rawName = (item.name || item.criterionName || '').toLowerCase().trim();
        for (const key of exports.CORE_RUBRIC_CRITERIA_KEYS) {
            if (rawName.includes(key)) {
                const wt = item.weightPercent ?? item.maxPoints ?? exports.DEFAULT_RUBRIC_WEIGHTS[key];
                result[key] = Number(wt);
            }
        }
    }
    return result;
}
/**
 * Calculates raw weighted percentage (0 - 100) from scores and active weights.
 * Handles both direct criterion points (sum of points where maxPoints == weight)
 * and percentage scores scaled by criterion weights.
 */
function calculateDynamicWeightedPercentage(criterionScores, customWeights) {
    const weights = customWeights ? extractCriterionWeights(customWeights) : exports.DEFAULT_RUBRIC_WEIGHTS;
    if (Array.isArray(criterionScores)) {
        // If criteria array is passed
        let sum = 0;
        for (const c of criterionScores) {
            const name = (c.name || c.criterionName || '').toLowerCase();
            const score = Number(c.score ?? c.rawScore ?? 0);
            sum += score;
        }
        return Math.min(100, Math.max(0, Math.round(sum * 10000) / 10000));
    }
    // Key-value object format
    const normScores = {};
    for (const k of Object.keys(criterionScores || {})) {
        normScores[k.toLowerCase()] = Number(criterionScores[k] || 0);
    }
    let total = 0;
    for (const k of exports.CORE_RUBRIC_CRITERIA_KEYS) {
        const score = normScores[k] ?? 0;
        total += score;
    }
    return Math.min(100, Math.max(0, Math.round(total * 10000) / 10000));
}
/**
 * Converts a raw weighted percentage (0 - 100) to the unrounded 5-point scale (0.00 - 5.00).
 * Formula: (Weighted Percentage ÷ 100) × 5
 */
function percentageToFivePoint(weightedPercentage) {
    if (!weightedPercentage || isNaN(weightedPercentage) || weightedPercentage <= 0)
        return 0;
    return (weightedPercentage / 100) * 5;
}
/**
 * Rounds a 5-point score (0.00 - 5.00) using the Lexify mandatory custom rounding rule:
 * - Decimal portion <= 0.50: ROUND DOWN
 * - Decimal portion > 0.50: ROUND UP
 * - Exactly 0.50: ALWAYS round down (strictly greater than 0.50 to round up)
 * Includes precision handling to avoid IEEE-754 floating-point errors.
 */
function roundToCustomFivePoint(scoreOutOfFive) {
    if (!scoreOutOfFive || isNaN(scoreOutOfFive) || scoreOutOfFive <= 0)
        return 0;
    if (scoreOutOfFive >= 5)
        return 5;
    // Scale by 1e6 to eliminate IEEE-754 floating-point inaccuracies
    const roundedPrecise = Math.round(scoreOutOfFive * 1000000) / 1000000;
    const intPart = Math.floor(roundedPrecise);
    const decPart = Math.round((roundedPrecise - intPart) * 1000000) / 1000000;
    if (decPart > 0.50) {
        return Math.min(5, intPart + 1);
    }
    else {
        return intPart;
    }
}
/**
 * Converts a raw weighted percentage (0 - 100) directly into a custom-rounded 5-point whole number score (0 - 5).
 */
function percentageToCustomFivePoint(weightedPercentage) {
    const unroundedOutOfFive = percentageToFivePoint(weightedPercentage);
    return roundToCustomFivePoint(unroundedOutOfFive);
}
/**
 * Sums the 5 rubric criteria (Form, Answer, Rule, Application, Conclusion) and returns the custom rounded 5-point score.
 */
function criteriaToCustomFivePoint(criteria) {
    const sum = criteria.reduce((acc, c) => acc + (Number(c?.score ?? c?.rawScore ?? 0) || 0), 0);
    return percentageToCustomFivePoint(sum);
}
/**
 * Formats a converted 5-point score for display with exactly 2 decimal places.
 */
function formatFivePointScore(scoreOutOfFive) {
    if (!scoreOutOfFive || isNaN(scoreOutOfFive) || scoreOutOfFive <= 0)
        return '0.00';
    return scoreOutOfFive.toFixed(2);
}
/**
 * Calculates the Overall Weighted Score as the SUM of individual rounded question scores.
 * For Test 1 (15 questions), maximum is 75 points.
 */
function calculateOverallWeightedScore(scores, areValuesOutOfFive) {
    const isOutOfFive = areValuesOutOfFive !== undefined
        ? areValuesOutOfFive
        : scores.every((s) => s <= 5);
    return scores.reduce((sum, val) => {
        const rounded = isOutOfFive ? roundToCustomFivePoint(val) : percentageToCustomFivePoint(val);
        return sum + rounded;
    }, 0);
}
/**
 * Calculates the Test 1 Weighted Score (sum of 15 rounded question scores) out of 75.
 * DENOMINATOR IS ALWAYS 75 for Test 1 regardless of rubric percentage adjustments.
 */
function calculateTest1WeightedScore(roundedScores) {
    const score = roundedScores.reduce((sum, s) => sum + Math.round(s), 0);
    return {
        score,
        maxScore: 75,
        display: `${score}/75`,
    };
}
