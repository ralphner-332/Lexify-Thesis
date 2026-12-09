import { ProviderFactory } from '../src/providers/provider.factory';

async function testPrompt() {
  const provider = ProviderFactory.getProvider('ollama');
  const prompt = `You are evaluating a student's legal essay response in Philippine Partnership Law.

STUDENT ESSAY EVIDENCE:
1. ANSWER EVIDENCE: "No, the association does not possess a juridical personality separate and distinct from A, B, and C."
2. RULE EVIDENCE: "Under Article 1775 of the New Civil Code, associations whose articles are kept secret among the members and wherein any one of the members may contract in his own name with third persons shall have no juridical personality and shall be governed by the provisions of co-ownership."
3. APPLICATION EVIDENCE: "Here, A, B, and C entered into an agreement under articles that were intentionally kept secret among themselves. In their agreement, they expressly authorized any member to enter into contracts with third persons in that member's own name when A contracted with D under A's own name."
4. CONCLUSION EVIDENCE: "Thus, B and C's claim is not correct for the circumstances establishes that the entity fails to acquire a legal personality separate and distinct from it's individual members."

SCORING INSTRUCTIONS (MAX 5.00 TOTAL):
- Form (0 to 0.75): Essay flow and organization.
- Answer (0 to 0.75): Direct categorical stance.
- Rule (0 to 1.50): Statutory rule (Article 1775).
- Application (0 to 1.50): Synthesis of facts to rule elements.
- Conclusion (0 to 0.50): Concluding outcome.

IMPORTANT: You MUST evaluate each criterion and award a decimal score based on the evidence above. Do not output zero if evidence is present.

Return ONLY a valid JSON object matching this structure:
{
  "formScore": <award decimal from 0.00 to 0.75>,
  "answerScore": <award decimal from 0.00 to 0.75>,
  "ruleScore": <award decimal from 0.00 to 1.50>,
  "applicationScore": <award decimal from 0.00 to 1.50>,
  "conclusionScore": <award decimal from 0.00 to 0.50>,
  "finalScore": <sum of 5 criteria from 0.00 to 5.00>,
  "weightedPercentage": <percentage from 0.00 to 100.00>,
  "scoringBasis": "<write your evaluation rationale here>",
  "criterionScores": [
    {
      "criterionName": "Form",
      "score": <award decimal from 0.00 to 0.75>,
      "maxPoints": 0.75,
      "reasoning": "<write your reasoning here>",
      "deficiencies": "None"
    },
    {
      "criterionName": "Answer",
      "score": <award decimal from 0.00 to 0.75>,
      "maxPoints": 0.75,
      "reasoning": "<write your reasoning here>",
      "deficiencies": "None"
    },
    {
      "criterionName": "Rule",
      "score": <award decimal from 0.00 to 1.50>,
      "maxPoints": 1.50,
      "reasoning": "<write your reasoning here>",
      "deficiencies": "None"
    },
    {
      "criterionName": "Application",
      "score": <award decimal from 0.00 to 1.50>,
      "maxPoints": 1.50,
      "reasoning": "<write your reasoning here>",
      "deficiencies": "None"
    },
    {
      "criterionName": "Conclusion",
      "score": <award decimal from 0.00 to 0.50>,
      "maxPoints": 0.50,
      "reasoning": "<write your reasoning here>",
      "deficiencies": "None"
    }
  ]
}`;

  console.log('Sending test prompt to Llama 3.2 3B...');
  const res = await provider.evaluatePrompt(prompt, {
    provider: 'ollama',
    modelId: 'llama3.2:3b',
    temperature: 0.1,
    topP: 0.9,
    maxTokens: 2048,
  });
  console.log('Raw Llama response:');
  console.log(res);
}

testPrompt().catch(console.error);
