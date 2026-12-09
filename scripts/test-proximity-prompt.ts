import { PrismaClient } from '@prisma/client';
import { ProviderFactory } from '../src/providers/provider.factory';
import { repairJsonString } from '../src/services/ai-evaluator.service';
import { SYNTHETIC_TEST_CASES } from './run-live-preliminary-v2-suite';

const prisma = new PrismaClient();

async function main() {
  const q = await prisma.question.findFirst({ where: { code: 'BANK-Q16' } });
  const provider = ProviderFactory.getProvider('ollama');

  const cases = [
    SYNTHETIC_TEST_CASES.find(t => t.testId === 'TEST-01A')!,
    SYNTHETIC_TEST_CASES.find(t => t.testId === 'TEST-01B')!,
    SYNTHETIC_TEST_CASES.find(t => t.testId === 'TEST-01C')!,
  ];

  const buildProximityPrompt = (testCase: any) => `
You are an expert Philippine Commercial Law (Partnership) evaluator assessing a student essay under the attorney-approved ARAC rubric: Form (0.75 max), Answer (0.75 max), Rule (1.50 max), Application (1.50 max), Conclusion (0.50 max) = 5.00 Total.

=== 1. QUESTION / SCENARIO ===
Code: ${q?.code} - ${q?.title}
Scenario: ${q?.scenario}

=== 2. AUTHORITATIVE STATUTORY GROUND TRUTH (REPUBLIC ACT NO. 386) ===
- Article 1806: Partners shall render on demand true and full information of all things affecting the partnership to any partner or the legal representative of any deceased partner or partner under legal disability.
- Managing partners have NO discretion to withhold partnership liabilities, debts, or taxes from co-partners.

=== 3. REFERENCE BENCHMARK ANSWER (FOR COMPARISON) ===
[DIRECT ANSWER STANCE]:
${q?.answerComponent}

[GOVERNING LEGAL RULE]:
${q?.ruleComponent}

[FACTUAL APPLICATION & SYNTHESIS]:
${q?.applicationComponent}

[LEGAL CONCLUSION]:
${q?.conclusionComponent}

=== 4. STUDENT ESSAY TO EVALUATE (${testCase.testId}) ===
"""
${testCase.studentAnswer}
"""

=== 5. REASON-FIRST EVALUATION DIRECTIVES ===
First, write your observable legal assessment in "legalAssessment" before assigning numbers:
- Quote the student's actual stance and benchmark stance.
- Categorize stanceCorrectness: "CORRECT", "LEGALLY_DEFENSIBLE_ALTERNATIVE", "PARTIALLY_CORRECT", "INCORRECT_INVERTED", or "ABSENT".
- Explain the comparison under Article 1806.
- List governing doctrines present and omitted/contradicted doctrines.
- Evaluate factual application and conclusion.

Scoring Allocation (No rigid caps, evaluate on actual merits):
- Form (0.00 to 0.75): paragraph layout, 4-paragraph ARAC flow vs single continuous paragraph.
- Answer (0.00 to 0.75): based on stanceCorrectness. Full credit up to 0.75 for CORRECT; proportional for PARTIALLY_CORRECT; reduced/zero for INCORRECT_INVERTED.
- Rule (0.00 to 1.50): based on statutory accuracy under RA 386.
- Application (0.00 to 1.50): based on factual syllogism. Erroneous legal premises must be penalized.
- Conclusion (0.00 to 0.50): final outcome resolution.
- finalScore: exact sum of 5 criteria.

=== REQUIRED JSON OUTPUT FORMAT ===
Return ONLY a valid JSON object matching this structure:
{
  "legalAssessment": {
    "legalIssue": "<concise legal issue>",
    "studentStance": "<verbatim student stance from student text>",
    "benchmarkStance": "<quote benchmark stance>",
    "stanceCorrectness": "<CORRECT | LEGALLY_DEFENSIBLE_ALTERNATIVE | PARTIALLY_CORRECT | INCORRECT_INVERTED | ABSENT>",
    "stanceAnalysis": "<comparison explanation under RA 386>",
    "governingDoctrinesPresent": ["<valid rules stated>"],
    "omittedOrContradictedDoctrines": ["<omitted or contradicted statutory elements>"],
    "factualApplicationSynthesis": "<factual syllogism evaluation>",
    "conclusionAlignment": "<final outcome evaluation>"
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
  "scoringBasis": "<overall summary synthesizing evaluation>",
  "strengths": ["<strengths>"],
  "missingElements": ["<missing elements>"],
  "areasForImprovement": ["<improvements>"]
}
`;

  const models = [
    { name: 'Meta Llama 3.2 3B', id: 'llama3.2:3b' },
    { name: 'Microsoft Phi-4-mini', id: 'phi4-mini:3.8b' },
  ];

  for (const m of models) {
    console.log(`\n=================== MODEL: ${m.name} ===================`);
    for (const c of cases) {
      console.log(`\nTesting ${c.testId} (${c.category})...`);
      const prompt = buildProximityPrompt(c);
      const res = await provider.evaluatePrompt(prompt, {
        modelId: m.id,
        temperature: 0.20,
        topP: 0.95,
        maxTokens: 2048,
        provider: 'ollama' as any,
      });
      const parsed = repairJsonString(res);
      console.log(`  Stance: ${parsed?.legalAssessment?.stanceCorrectness}`);
      console.log(`  Student Stance Quoted: "${parsed?.legalAssessment?.studentStance}"`);
      console.log(`  Scores: Form=${parsed?.formScore}, Answer=${parsed?.answerScore}, Rule=${parsed?.ruleScore}, App=${parsed?.applicationScore}, Conc=${parsed?.conclusionScore} | Total: ${parsed?.finalScore}`);
    }
  }
}

main().finally(() => prisma.$disconnect());
