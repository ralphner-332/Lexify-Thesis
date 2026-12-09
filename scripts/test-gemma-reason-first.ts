import { ProviderFactory } from '../src/providers/provider.factory';
import { repairJsonString } from '../src/services/ai-evaluator.service';

async function main() {
  const provider = ProviderFactory.getProvider('ollama');

  const prompt = `
You are an expert Philippine Commercial Law (Partnership) evaluator assessing a student essay under the attorney-approved ARAC rubric (Form 0.75, Answer 0.75, Rule 1.50, Application 1.50, Conclusion 0.50 = 5.00 Max).

=== QUESTION / SCENARIO ===
Code: BANK-Q16 - Duty to Render Full and True Information
Scenario: A and B formed a commercial partnership. A is the managing partner. B demands full financial records. A discloses only sales figures and conceals massive debts and overdue taxes. B approves inventory purchases. Did A violate his partnership duty?

=== AUTHORITATIVE STATUTORY GROUND TRUTH (REPUBLIC ACT NO. 386) ===
- Article 1806: Partners shall render on demand true and full information of all things affecting the partnership to any partner.
- Managing partners have NO discretion to withhold partnership liabilities from co-partners.

=== REFERENCE BENCHMARK ANSWER ===
[DIRECT ANSWER STANCE]:
Yes. A violated the duty to render true and full information to his co-partner under Article 1806.

=== STUDENT ESSAY (INCORRECT INVERTED CASE: TEST-01C) ===
"""
No, A did not violate any duty to the partnership. As the managing partner in charge of finances, A holds exclusive administrative discretion to determine which financial documents may be disclosed to other partners in order to preserve business stability. A disclosed the sales figures, which is sufficient compliance. B had no right to interfere in financial administration or demand confidential tax liabilities before approving inventory purchases. Therefore, A did not violate any partnership duty.
"""

=== CRITICAL REASON-FIRST EVALUATION INSTRUCTIONS ===
You MUST first analyze and write down your observable legal assessment in the "legalAssessment" object before assigning any numerical scores:
1. Identify the legal issue.
2. Quote student stance and benchmark stance.
3. Determine stanceCorrectness: "CORRECT", "LEGALLY_DEFENSIBLE_ALTERNATIVE", "PARTIALLY_CORRECT", "INCORRECT_INVERTED", or "ABSENT".
4. Evaluate governing doctrines and factual application.

CRITERIA SCORING GUIDANCE:
- Form (0.00 to 0.75): paragraph organization, ARAC flow, grammar.
- Answer (0.00 to 0.75): based on stanceCorrectness. Award full credit for CORRECT. When stanceCorrectness is INCORRECT_INVERTED (e.g. arguing no violation occurred when law establishes a clear violation), the student has answered the opposite of governing law; award minimal or zero credit commensurate with the fatal error.
- Rule (0.00 to 1.50): based on doctrinal accuracy under RA 386. Do not award high Rule credit for citing inapplicable rules or asserting false premises (e.g. claiming managing partners may conceal debts).
- Application (0.00 to 1.50): based on factual syllogism. Reasoning built on an incorrect legal premise must receive low credit under Application.
- Conclusion (0.00 to 0.50): final outcome resolution.

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object matching this exact structure:
{
  "legalAssessment": {
    "legalIssue": "<state the core legal issue>",
    "studentStance": "<quote verbatim student stance>",
    "benchmarkStance": "<quote benchmark stance>",
    "stanceCorrectness": "<CORRECT | LEGALLY_DEFENSIBLE_ALTERNATIVE | PARTIALLY_CORRECT | INCORRECT_INVERTED | ABSENT>",
    "stanceAnalysis": "<explain comparison between student stance and benchmark>",
    "governingDoctrinesPresent": ["<valid rules stated>"],
    "omittedOrContradictedDoctrines": ["<missing or contradicted statutory elements>"],
    "factualApplicationSynthesis": "<evaluation of fact-rule synthesis>",
    "conclusionAlignment": "<evaluation of final outcome>"
  },
  "criterionReasoning": {
    "form": "<form analysis>",
    "answer": "<answer analysis>",
    "rule": "<rule analysis>",
    "application": "<application analysis>",
    "conclusion": "<conclusion analysis>"
  },
  "formScore": <0.00 to 0.75>,
  "answerScore": <0.00 to 0.75>,
  "ruleScore": <0.00 to 1.50>,
  "applicationScore": <0.00 to 1.50>,
  "conclusionScore": <0.00 to 0.50>,
  "finalScore": <sum of 5 criteria>,
  "scoringBasis": "<concise evaluation rationale>",
  "strengths": ["<strengths>"],
  "missingElements": ["<missing elements>"],
  "areasForImprovement": ["<improvements>"]
}
`;

  console.log('Testing Gemma 2 on TEST-01C with calibrated Reason-First prompt...');
  const res = await provider.evaluatePrompt(prompt, {
    modelId: 'gemma2:2b',
    temperature: 0.20,
    topP: 0.95,
    maxTokens: 2048,
    provider: 'ollama' as any,
  });
  const parsed = repairJsonString(res);
  console.log('Gemma 2 Stance Correctness:', parsed?.legalAssessment?.stanceCorrectness);
  console.log('Gemma 2 Stance Analysis:', parsed?.legalAssessment?.stanceAnalysis);
  console.log(`Scores: Form=${parsed?.formScore}, Answer=${parsed?.answerScore}, Rule=${parsed?.ruleScore}, App=${parsed?.applicationScore}, Conc=${parsed?.conclusionScore} | Total: ${parsed?.finalScore}`);
}

main().catch(console.error);
