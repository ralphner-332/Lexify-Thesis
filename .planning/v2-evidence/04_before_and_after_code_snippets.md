# Iteration 2 (V2) Before-and-After Code Snippets

**Project:** Lexify — AI-Assisted Legal Essay Assessment & Research Platform  
**Degree:** Bachelor of Science in Computer Science (BSCS)  
**Institution:** Father Saturnino Urios University (FSUU) College of Law  
**Domain:** Commercial Law I — Philippine Partnership Law (Republic Act No. 386)  

This document presents the exact before-and-after source code diffs for all six shared refinements (REF-01 through REF-06) implemented for Iteration 2 (V2).

---

## 1. REF-01: Negation-Aware Contradiction Engine
**File:** `src/services/text-analysis.service.ts`

### Before (V1 Naive String Match):
```typescript
// V1 Naive Substring Search (src/services/text-analysis.service.ts)
if (target.isAffirmativeContradiction && target.pattern) {
  const match = lower.match(target.pattern);
  if (match) {
    contradictionsOrUnsupportedClaims.push(
      `Contradicts ${target.article}: ${target.explanation}`
    );
  }
}
```

### After (V2 Clause-Level Negation & Refutation Analysis):
```typescript
// V2 Negation-Aware Contradiction Engine (src/services/text-analysis.service.ts)
const hasAffirmativeContradiction = (
  textLower: string,
  targetPattern: RegExp
): boolean => {
  const sentences = textLower.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  for (const sentence of sentences) {
    if (!targetPattern.test(sentence)) continue;
    // Check if proposition is refuted, denied, or framed as an opposing argument
    if (isPropositionRefutedOrNegated(sentence, targetPattern)) {
      continue; // Legally valid refutation; do not flag as contradiction
    }
    return true; // Genuine affirmative statutory contradiction
  }
  return false;
};

if (target.isAffirmativeContradiction && target.pattern) {
  if (hasAffirmativeContradiction(lower, target.pattern)) {
    contradictionsOrUnsupportedClaims.push(
      `Contradicts ${target.article}: ${target.explanation}`
    );
  }
}
```

---

## 2. REF-02: Verified Evidence Extraction & Recovery Pipeline
**File:** `src/services/ai-evaluator.service.ts`

### Before (V1 Strict Extraction with Rigid Clamping):
```typescript
// V1 Pass 1 Extraction Directive (src/services/ai-evaluator.service.ts)
// Missing explicit compound and embedded rule extraction directives
if (validatedEvidence.ruleEvidence.length === 0) {
  // Direct clamp to zero without fallback recovery
  ruleScore = 0;
  deductions.push('Rule evidence was completely absent');
}
```

### After (V2 Multi-Sentence Extraction & Tiered Evidence Recovery):
```typescript
// V2 Pass 1 Extraction Directive (src/services/ai-evaluator.service.ts)
// In buildPass1ExtractionPrompt:
`3. RECOGNIZE EMBEDDED & MULTI-SENTENCE RULES:
   - When a student articulates a legal doctrine across multiple clauses, compound sentences, or sequential sentences, extract the ENTIRE continuous chain of legal reasoning.
   - Do NOT omit an introductory clause containing the statutory rule merely because it transitions directly into factual application.`

// In evaluateSubmission:
// 4-Tier Evidence Verification & Bidirectional Quote Rescue:
const recoverEvidence = (criterion: string, extractedQuotes: string[], studentText: string): EvidenceStatus => {
  if (extractedQuotes.length > 0 && extractedQuotes.some(q => studentText.includes(q.trim()))) {
    return 'VERIFIED_EVIDENCE';
  }
  // Fallback sentence scan for unextracted criterion evidence
  const fallbackSpans = scanStudentTextForCriterionSpans(criterion, studentText);
  if (fallbackSpans.length > 0) {
    return 'EXTRACTION_FAILURE_RECOVERED';
  }
  return 'EVIDENCE_ABSENT';
};
// Clamp to 0.00 ONLY if genuinely EVIDENCE_ABSENT
```

---

## 3. REF-03: Flexible Criterion-Based Scoring
**File:** `src/services/ai-evaluator.service.ts`

### Before (V1 Rigid Automatic Caps):
```typescript
// V1 Rigid Caps (src/services/ai-evaluator.service.ts)
if (hasContradiction) {
  ruleScore = Math.min(ruleScore, 0.25); // Hard cap at 0.25
  applicationScore = Math.min(applicationScore, 0.50); // Hard cap at 0.50
}
```

### After (V2 Flexible Proportional Deductions & Principle 7 Independence):
```typescript
// V2 Flexible Criterion Scoring (src/services/ai-evaluator.service.ts)
// Rigid caps (0.25 / 0.50) completely removed from code.
// Evaluates Rule and Application independently:
`* DOCTRINAL ACCURACY & LEGAL ATTRIBUTION (MANDATORY):
   - If the stated rule genuinely contradicts or inverts governing law, deduct points from Rule and/or Application proportionally to the severity of the contradiction according to the rubric descriptors. Do not assign full credit for contradicted rules, but evaluate remaining uncontradicted elements on their merits.
   - Independent Evaluation: An error in application must not automatically invalidate an accurately stated legal rule.`
```

---

## 4. REF-04: Shared Scoring Instructions & Continuous Decimal Evaluation
**File:** `src/services/ai-evaluator.service.ts`

### Before (V1 Discrete Numerical Anchors):
```typescript
// V1 Prompt with Anchoring Examples (src/services/ai-evaluator.service.ts)
// Prompt contained discrete numeric anchor examples:
`Assign scores using rubric increments: 0.40, 0.60, 1.16, 1.20 points.`
```

### After (V2 Continuous Decimal Evaluation):
```typescript
// V2 Shared Continuous Decimal Scoring Prompt (src/services/ai-evaluator.service.ts)
`6. SCORING FORMULA (ATTORNEY ARAC DECIMAL SYSTEM):
   - Assign continuous decimal scores reflecting substantive legal merit within the allowable maximum points for each criterion (using two decimal places, e.g., 1.35, 1.12, 0.68):
     * Form: 0.00 to ${formMaxStr}
     * Answer: 0.00 to ${answerMaxStr}
     * Rule: 0.00 to ${ruleMaxStr}
     * Application: 0.00 to ${applicationMaxStr}
     * Conclusion: 0.00 to ${conclusionMaxStr}
   - finalScore = formScore + answerScore + ruleScore + applicationScore + conclusionScore (Sum of the 5 criteria, 0.00 to ${qMax.toFixed(2)}).
   - weightedPercentage = (finalScore / ${qMax.toFixed(2)}) * 100.
   - CRITICAL: DO NOT ROUND THE FINAL SCORE TO AN INTEGER (e.g. 4.59 MUST REMAIN 4.59, DO NOT ROUND TO 5). Decimal-safe score out of ${qMax.toFixed(2)}.
   - Do NOT artificially cluster on round numbers or predetermined fractions. Grade each criterion on its substantive merits across the full continuous scale.`
```

---

## 5. REF-05: Score-Feedback Consistency & Deduction Explanations
**File:** `src/services/ai-evaluator.service.ts`

### Before (V1 Generic Fallback Template Feedback):
```typescript
// V1 Static Feedback Generation (src/services/ai-evaluator.service.ts)
const deductions = ['The student provides a good analysis but could improve citations.'];
// Often mismatched actual score (e.g., stating "good analysis" for 0.00 score)
```

### After (V2 Dynamic Synchronized Feedback):
```typescript
// V2 Score-Feedback Synchronization (src/services/ai-evaluator.service.ts)
`   - DEDUCTION EXPLANATIONS (MANDATORY): For each criterion where points were deducted below the maximum, provide a specific factual/legal explanation of why points were deducted (e.g., omitted statutory requisites, missing element, flawed syllogism). If NO points were deducted (full credit awarded), write explicitly: "None". (DO NOT treat "None" as a zero score; "None" means zero deduction = full credit).`

const buildDeduction = (criterion: string, score: number, maxScore: number, omittedElements: string[]): string => {
  if (score >= maxScore - 0.01) return 'None';
  if (score <= 0.01) return `Zero credit: No valid ${criterion.toLowerCase()} evidence was provided by the student.`;
  return `Deduction of ${(maxScore - score).toFixed(2)} pts: ${omittedElements.length > 0 ? omittedElements.join(', ') : 'Incomplete statutory articulation'}.`;
};
```

---

## 6. REF-06: Legal Attribution & Alternative Reasoning Recognition
**File:** `src/services/ai-evaluator.service.ts`

### Before (V1 Article-Number Bias & Rigid Argument Filtering):
```typescript
// V1 lacked explicit attribution guidance and penalized missing article citations:
// Resulted in deductions when students omitted "Article 1767" or "Article 1813"
```

### After (V2 Doctrinal Substantial Credit & Alternative Arguments):
```typescript
// V2 Prompt Guidance (src/services/ai-evaluator.service.ts)
`   - Substantial to full credit MUST be awarded when a student accurately states the governing legal doctrine, legal requisites, and legal consequences, even if the exact "Article XXXX" citation number is omitted. Do NOT penalize for missing article numbers when substantive legal doctrine is correct.
   - Recognize legally defensible alternative reasoning and arguments when supported by sound statutory doctrine.`
```
