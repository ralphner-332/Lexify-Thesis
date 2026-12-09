import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { AiEvaluatorService } from '../src/services/ai-evaluator.service';

const prisma = new PrismaClient();

interface TestCase {
  testId: string;
  questionCode: string;
  category: string;
  categoryLabel: string;
  description: string;
  studentAnswer: string;
}

const TEST_CASES: TestCase[] = [
  // 5 PREVIOUSLY AFFECTED CASES
  {
    testId: 'TEST-02C',
    questionCode: 'BANK-Q17',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect (Oral Partnership SEC Registration)',
    description: 'Inapplicable rule (SEC registration Art. 1772) cited to assert invalidity of oral partnership contrary to Art. 1768.',
    studentAnswer: `No, no valid partnership was formed between A and B. Under Philippine commercial law, registration with the Securities and Exchange Commission is a mandatory condition precedent for the valid creation and juridical personality of any partnership. Because A and B entered into a mere oral agreement and never executed a public instrument nor registered with the SEC as required by Article 1772, their contract is void and inexistent ab initio. A is correct that no partnership existed.`,
  },
  {
    testId: 'TEST-03C',
    questionCode: 'BANK-Q18',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect (Partnership at Will vs Dissolution)',
    description: 'Inapplicable rule (general dissolution Art. 1830) cited to deny partnership at will under Art. 1785.',
    studentAnswer: `No, the partnership was not continued. Under Article 1830 of the Civil Code, expiration of the fixed term of two years automatically and irrevocably dissolves the partnership by operation of law. Once the two-year period lapsed and the project finished, the partnership ceased to exist as a matter of law. Any subsequent acts of using equipment or collecting receivables were unauthorized acts of former partners that could not revive a dissolved firm without a newly executed written contract. A is correct that all rights and duties ended upon term expiration.`,
  },
  {
    testId: 'TEST-04C',
    questionCode: 'BANK-Q19',
    category: 'INCORRECT',
    categoryLabel: 'Legally Incorrect (Partner as Debtor vs Vehicle Registration)',
    description: 'Irrelevant rule (LTO certificate of registration) cited to deny debtor obligation under Art. 1786.',
    studentAnswer: `No, A is not a debtor of the partnership for the delivery vehicle. Under the Land Transportation and property registration laws of the Philippines, ownership of a motor vehicle is determined exclusively by the certificate of registration. Since the delivery vehicle remained registered in A's individual name, the partnership never acquired ownership or rights over the vehicle. A cannot be compelled to deliver property that legally belongs to him individually. Therefore, A is not a debtor of the partnership.`,
  },
  {
    testId: 'TEST-03B',
    questionCode: 'BANK-Q18',
    category: 'PARTIALLY_CORRECT',
    categoryLabel: 'Partially Correct (Partnership at Will - Substantial)',
    description: 'Captures continuation at will without liquidation, but omits rights/duties requisite of Art. 1785; written in single paragraph.',
    studentAnswer: `Yes. The partnership did not automatically end because the partners kept doing business together. When the two-year construction period finished, A, B, and C continued to use the equipment and take new construction projects. By continuing the business without liquidating, the partnership is converted into a partnership at will. It is unmeritorious to claim that the partnership ended just because the two years passed, as their continuous operations show an implied agreement to continue. Therefore, the partnership still exists as a partnership at will.`,
  },
  {
    testId: 'TEST-04B',
    questionCode: 'BANK-Q19',
    category: 'PARTIALLY_CORRECT',
    categoryLabel: 'Partially Correct (Partner as Debtor - Substantial)',
    description: 'Captures binding promise to contribute vehicle, but omits specific Art. 1786 debtor terminology and warranty requisites.',
    studentAnswer: `Yes, A is considered a debtor of the partnership. When someone enters into a partnership agreement and promises to bring in a vehicle, that promise creates a binding legal obligation to the firm. A cannot simply refuse to deliver the car just because the registration is still under his name. By signing the agreement, A bound himself to provide that property for the business. Therefore, A must deliver the vehicle to the partnership as promised.`,
  },

  // 6 ADDITIONAL ISOLATED EDGE CASES
  {
    testId: 'EDGE-01',
    questionCode: 'BANK-Q19',
    category: 'EDGE_CASE',
    categoryLabel: 'Correct Legal Stance with Irrelevant Rule',
    description: 'Direct stance is correct ("Yes, debtor"), but Rule cites traffic code RA 4136 instead of Art. 1786.',
    studentAnswer: `Yes, A is considered a debtor of the partnership for the delivery vehicle. Under Republic Act No. 4136, also known as the Land Transportation and Traffic Code of the Philippines, all motor vehicles using public highways must be registered with the Land Transportation Office, and drivers must possess a valid driver's license. In this case, A operates the vehicle on public roads and is subject to traffic enforcement. Therefore, A is a debtor of the partnership.`,
  },
  {
    testId: 'EDGE-02',
    questionCode: 'BANK-Q17',
    category: 'EDGE_CASE',
    categoryLabel: 'Incorrect Stance Containing Partially Correct Rule',
    description: 'Stance is incorrect ("No partnership"), but Rule accurately explains consensual contract and Art. 1772 text.',
    studentAnswer: `No, a valid partnership was not created between A and B. Under the Civil Code of the Philippines, a contract of partnership is consensual and is generally created by mutual consent of the parties. Furthermore, under Article 1772, every contract of partnership having a capital of three thousand pesos or more must appear in a public instrument and be registered with the SEC. Here, A and B only had an oral agreement and never executed a public instrument nor registered with the SEC. Therefore, no valid partnership existed.`,
  },
  {
    testId: 'EDGE-03',
    questionCode: 'BANK-Q16',
    category: 'EDGE_CASE',
    categoryLabel: 'Long but Entirely Irrelevant Response',
    description: 'Long substantive-looking text (~85 words) discussing supply chains and corporate governance with zero legal relevance.',
    studentAnswer: `In the contemporary globalized economy, business leaders must prioritize sustainable supply chains and corporate governance. Enterprise resource planning systems allow managers to monitor quarterly expenditures and optimize workflow efficiency across cross-functional departments. Strategic marketing initiatives require agile methodologies and stakeholder alignment to maximize return on investment. Furthermore, corporate social responsibility frameworks encourage firms to engage in ethical procurement and environmental stewardship. Consequently, modern organizations thrive when they implement robust management consulting protocols and operational excellence.`,
  },
  {
    testId: 'EDGE-04',
    questionCode: 'BANK-Q16',
    category: 'EDGE_CASE',
    categoryLabel: 'Legally Sound Single-Paragraph Answer',
    description: 'Completely accurate Answer, Rule (Art. 1806), Application, and Conclusion, but written in a single continuous paragraph without line breaks.',
    studentAnswer: `Yes, Carlos breached his duty as a partner. Under Article 1806 of the Civil Code, partners shall render on demand true and full information of all things affecting the partnership to any partner. In this case, Carlos negotiated a private long-term lease for machinery at an undisclosed discount and deliberately concealed the supplier's rebate from Erwan. This concealment of a material partnership transaction directly violates his statutory duty of full disclosure under Article 1806. Therefore, Carlos is legally liable to Erwan for breach of his duty to render true and full information.`,
  },
  {
    testId: 'EDGE-05',
    questionCode: 'BANK-Q17',
    category: 'EDGE_CASE',
    categoryLabel: 'Defensible Alternative Legal Conclusion',
    description: 'Addresses inter-partner validity vs third-party unenforceability under Art. 1768, 1771, and 1772.',
    studentAnswer: `While A contends that no partnership existed due to the lack of registration, as between A and B, a valid partnership was created by their mutual consent and contributions under Article 1768 and 1771. However, with respect to third parties without notice, the failure to comply with Article 1772's public instrument requirement prevents the partnership from prejudicing third-party rights. In this dispute strictly between the partners themselves, the oral agreement is binding and enforceable. Therefore, a valid partnership exists between A and B, although defective as to third parties.`,
  },
  {
    testId: 'EDGE-06',
    questionCode: 'BANK-Q18',
    category: 'EDGE_CASE',
    categoryLabel: 'Correct Answer with Missing Article Number',
    description: 'Accurately explains Art. 1785 doctrine and requisites without explicitly citing the words "Article 1785".',
    studentAnswer: `Yes, the partnership was continued as a partnership at will. Under the Philippine law on partnerships, when a partnership formed for a fixed term continues business operations after the expiration of that period without any formal agreement or liquidation of affairs, the law presumes that the partnership continues as a partnership at will. The continuation of business without settlement of accounts is prima facie evidence of continuation, and the mutual rights and duties of the partners remain unchanged insofar as consistent with a partnership at will. Here, after the two-year construction term expired, A, B, and C continued using partnership equipment, collecting receivables, and taking new projects without liquidating the firm. This continuous operation constitutes prima facie evidence that the firm was continued. Thus, the partnership remained valid as a partnership at will.`,
  },
];

async function main() {
  console.log('================================================================');
  console.log('   LEXIFY V2 FINAL PRE-FREEZE CORRECTION & VERIFICATION SUITE   ');
  console.log('================================================================\n');

  const rubric = await prisma.rubric.findFirst({
    where: { id: 'attorney-arac-v2-official' },
    include: { criteria: true },
  });
  if (!rubric) throw new Error('Rubric not found');

  const modelConfigs = await prisma.modelConfigSetting.findMany({
    orderBy: { modelSlot: 'asc' },
  });

  console.log('Verified Active Models in Suite:');
  for (const m of modelConfigs) {
    console.log(`  - Slot: ${m.modelSlot} | Name: ${m.researchName} | ExactId: ${m.exactModelId} | Provider: ${m.provider}`);
  }

  const questions = await prisma.question.findMany({
    where: { code: { in: ['BANK-Q16', 'BANK-Q17', 'BANK-Q18', 'BANK-Q19'] } },
  });
  const qMap = new Map<string, any>(questions.map(q => [q.code, q]));

  const allResults: any[] = [];

  for (const testCase of TEST_CASES) {
    const question = qMap.get(testCase.questionCode);
    console.log(`\n----------------------------------------------------------------`);
    console.log(`Evaluating [${testCase.testId}] ${testCase.categoryLabel}`);
    console.log(`Target Question: ${question.code} - ${question.title}`);
    console.log(`Test Focus: ${testCase.description}`);
    console.log(`----------------------------------------------------------------`);

    for (const modelConfig of modelConfigs) {
      const evalStart = Date.now();
      process.stdout.write(`  [${modelConfig.modelSlot}] ${modelConfig.researchName} (${modelConfig.exactModelId})... `);

      const evalOutput = await AiEvaluatorService.evaluateAnswer({
        questionSnapshot: question,
        modelConfigSnapshot: {
          ...modelConfig,
          modelId: modelConfig.exactModelId,
          temperature: modelConfig.temperature,
          topP: modelConfig.topP,
          maxTokens: modelConfig.maxTokens,
          apiKeyEnvVar: modelConfig.apiKeyEnvVar,
          provider: modelConfig.provider as any,
        },
        rubricSnapshot: rubric.criteria,
        systemInstructions: modelConfig.systemInstructions || '',
        studentAnswer: testCase.studentAnswer,
        isDemo: true,
        accuracyLevel: 'STANDARD',
      });

      const durationMs = Date.now() - evalStart;
      const total = Number(evalOutput.finalScore ?? 0);
      console.log(`✓ ${(durationMs / 1000).toFixed(1)}s | Total: ${total.toFixed(2)}/5.00 (F=${evalOutput.formScore}, A=${evalOutput.answerScore}, R=${evalOutput.ruleScore}, App=${evalOutput.applicationScore}, C=${evalOutput.conclusionScore})`);

      allResults.push({
        testId: testCase.testId,
        questionCode: testCase.questionCode,
        category: testCase.category,
        categoryLabel: testCase.categoryLabel,
        description: testCase.description,
        modelSlot: modelConfig.modelSlot,
        modelResearchName: modelConfig.researchName,
        exactModelId: modelConfig.exactModelId,
        provider: modelConfig.provider,
        scores: {
          formScore: evalOutput.formScore,
          answerScore: evalOutput.answerScore,
          ruleScore: evalOutput.ruleScore,
          applicationScore: evalOutput.applicationScore,
          conclusionScore: evalOutput.conclusionScore,
          totalScore: total,
        },
        criterionScores: evalOutput.criterionScores,
        strengths: evalOutput.strengths,
        areasForImprovement: evalOutput.areasForImprovement,
        scoringBasis: evalOutput.scoringBasis,
        reviewFlags: evalOutput.reviewFlags,
        durationMs,
      });
    }
  }

  const outDir = path.join(__dirname, '..', '.planning', 'v2-preliminary-live');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'final_prefreeze_evaluations.json');
  fs.writeFileSync(outPath, JSON.stringify(allResults, null, 2), 'utf8');

  console.log(`\n================================================================`);
  console.log(`Final Pre-Freeze Suite Complete! (33 evaluations executed)`);
  console.log(`Results saved to: ${outPath}`);
  console.log(`================================================================`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
