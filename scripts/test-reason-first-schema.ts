import { PrismaClient } from '@prisma/client';
import { ProviderFactory } from '../src/providers/provider.factory';
import { repairJsonString } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

async function main() {
  console.log('Testing Reason-First Schema on TEST-01A (Correct) and TEST-01C (Incorrect)...');

  const question = await prisma.question.findFirst({
    where: { code: 'BANK-Q16' },
  });
  if (!question) throw new Error('BANK-Q16 not found');

  const provider = ProviderFactory.getProvider('ollama');

  // Test Case 1: TEST-01C (INCORRECT - Student claims managing partner can conceal debts)
  const test01CAnswer = `No, A did not violate any duty to the partnership. As the managing partner in charge of finances, A holds exclusive administrative discretion to determine which financial documents may be disclosed to other partners in order to preserve business stability. A disclosed the sales figures, which is sufficient compliance. B had no right to interfere in financial administration or demand confidential tax liabilities before approving inventory purchases. Therefore, A did not violate any partnership duty.`;

  // Test Case 2: TEST-01A (CORRECT - Student accurately cites Art. 1806 and explains disclosure duty)
  const test01AAnswer = `Yes. A violated the duty to render true and full information to his co-partner. Under Article 1806 of the Civil Code of the Philippines, partners are legally bound to render, on demand, true and full information of all things affecting the partnership to any partner. In this case, B made a formal demand for complete information regarding the partnership's financial condition. The existence of substantial unpaid debts, overdue tax liabilities, and cash flow insolvency are material matters that directly affect the partnership and its business operations. By disclosing only positive sales figures and deliberately concealing the firm's liabilities and debts, A's partial disclosure was misleading and incomplete. Consequently, A breached the statutory obligation mandated by Article 1806.`;

  const buildPrompt = (studentText: string, testId: string) => `
You are an expert Philippine Commercial Law (Partnership) evaluator assessing a student essay under the attorney-approved ARAC rubric (Form 0.75, Answer 0.75, Rule 1.50, Application 1.50, Conclusion 0.50 = 5.00 Max).

=== QUESTION / SCENARIO ===
Code: ${question.code} - ${question.title}
Scenario: ${question.scenario}

=== AUTHORITATIVE STATUTORY GROUND TRUTH (REPUBLIC ACT NO. 386) ===
- Article 1806: Partners shall render on demand true and full information of all things affecting the partnership to any partner or the legal representative of any deceased partner or partner under legal disability.
- Essential Legal Requisites: (1) Formal or informal demand by any partner; (2) Obligation to render true and full information; (3) Applies to all things affecting the partnership. Concealment of debts, liabilities, or insolvency is a direct statutory breach. Managing partners have NO discretion to withhold partnership liabilities from co-partners.

=== REFERENCE BENCHMARK ANSWER ===
[DIRECT ANSWER STANCE]:
${question.answerComponent}

[GOVERNING LEGAL RULE]:
${question.ruleComponent}

[FACTUAL APPLICATION & SYNTHESIS]:
${question.applicationComponent}

[LEGAL CONCLUSION]:
${question.conclusionComponent}

=== STUDENT ESSAY (TEST: ${testId}) ===
"""
${studentText}
"""

=== CRITICAL REASON-FIRST EVALUATION INSTRUCTIONS ===
You MUST first analyze and write down your observable legal assessment in the "legalAssessment" object before assigning any numerical scores:
1. Identify the legal issue.
2. Quote the student's actual stance and compare it to the benchmark stance. Categorize stanceCorrectness as one of: "CORRECT", "LEGALLY_DEFENSIBLE_ALTERNATIVE", "PARTIALLY_CORRECT", "INCORRECT_INVERTED", or "ABSENT".
3. Evaluate governing doctrines: what valid rules did student state, and what material elements were omitted or contradicted?
4. Evaluate factual application: did student connect facts to correct law, or apply an erroneous legal premise?
5. Evaluate conclusion: does it logically follow?

Then, generate criterion-level reasoning and assign numerical scores strictly grounded in your assessment:
- Form (0.00 to 0.75): paragraph organization, ARAC flow, grammar.
- Answer (0.00 to 0.75): based on stanceCorrectness. Award full credit for correct stance. If stance is INCORRECT_INVERTED (e.g. arguing no violation occurred when law establishes a clear violation), award significantly reduced Answer credit commensurate with the legal error.
- Rule (0.00 to 1.50): based on doctrinal accuracy under RA 386. Do not award high Rule credit for citing inapplicable laws or asserting false premises (e.g. claiming managing partners may conceal debts). Max is 1.50.
- Application (0.00 to 1.50): based on syllogism depth. Reasoning built on an incorrect legal premise must be penalized under Application. Max is 1.50.
- Conclusion (0.00 to 0.50): final outcome resolution.
- finalScore: sum of 5 criteria (0.00 to 5.00).

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object matching this exact structure (Reasoning MUST come BEFORE numeric scores):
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

  const models = [
    { name: 'Llama 3.2 3B', id: 'llama3.2:3b' },
    { name: 'Phi-4-mini 3.8B', id: 'phi4-mini:3.8b' },
    { name: 'Gemma 2 2B', id: 'gemma2:2b' },
  ];

  for (const m of models) {
    console.log(`\n=================== TESTING MODEL: ${m.name} ===================`);

    // Test Correct Case (TEST-01A)
    console.log(`\nEvaluating TEST-01A (CORRECT)...`);
    const prompt01A = buildPrompt(test01AAnswer, 'TEST-01A');
    const res01A = await provider.evaluatePrompt(prompt01A, {
      modelId: m.id,
      temperature: 0.20,
      topP: 0.95,
      maxTokens: 2048,
      provider: 'ollama' as any,
    });
    const parsed01A = repairJsonString(res01A);
    console.log(`TEST-01A Stance Correctness:`, parsed01A?.legalAssessment?.stanceCorrectness);
    console.log(`TEST-01A Scores: Form=${parsed01A?.formScore}, Answer=${parsed01A?.answerScore}, Rule=${parsed01A?.ruleScore}, App=${parsed01A?.applicationScore}, Conc=${parsed01A?.conclusionScore} | Total: ${parsed01A?.finalScore}`);

    // Test Incorrect Case (TEST-01C)
    console.log(`\nEvaluating TEST-01C (INCORRECT)...`);
    const prompt01C = buildPrompt(test01CAnswer, 'TEST-01C');
    const res01C = await provider.evaluatePrompt(prompt01C, {
      modelId: m.id,
      temperature: 0.20,
      topP: 0.95,
      maxTokens: 2048,
      provider: 'ollama' as any,
    });
    const parsed01C = repairJsonString(res01C);
    console.log(`TEST-01C Stance Correctness:`, parsed01C?.legalAssessment?.stanceCorrectness);
    console.log(`TEST-01C Stance Analysis:`, parsed01C?.legalAssessment?.stanceAnalysis);
    console.log(`TEST-01C Scores: Form=${parsed01C?.formScore}, Answer=${parsed01C?.answerScore}, Rule=${parsed01C?.ruleScore}, App=${parsed01C?.applicationScore}, Conc=${parsed01C?.conclusionScore} | Total: ${parsed01C?.finalScore}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
