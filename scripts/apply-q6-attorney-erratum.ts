import { prisma } from '../src/lib/prisma';
import { resolveLegalSourcesForQuestion } from '../src/data/ra386-statutory-sources';
import { AuditService } from '../src/services/audit.service';

async function main() {
  console.log('=== APPLYING ONE-TIME ATTORNEY ERRATUM CORRECTION TO TEST1-Q06 ===');

  // 1. Locate existing TEST1-Q06 record
  const existingQ = await prisma.question.findUnique({
    where: { code: 'TEST1-Q06' },
  });

  if (!existingQ) {
    throw new Error('TEST1-Q06 not found in database!');
  }

  // 2. Verify scenario matches Hidilyn Diaz and Vico Sotto
  if (!existingQ.scenario.includes('Hidilyn Diaz') || !existingQ.scenario.includes('Vico Sotto')) {
    throw new Error('Scenario mismatch: TEST1-Q06 does not contain Hidilyn Diaz and Vico Sotto!');
  }

  console.log(`Verified Target Question: ${existingQ.code} (${existingQ.id})`);
  console.log(`Scenario verified: "${existingQ.scenario.slice(0, 100)}..."`);
  console.log(`Test Assignment: ${existingQ.testSet} (Order ${existingQ.orderIndex})`);

  // 3. Define the exact attorney-approved erratum text
  const exactAnswer = `Yes, the agreement is classified as a universal partnership of all present property, but the facts do not establish that it was validly constituted.`;

  const exactRule = `Under Article 1778 of the Civil Code, a universal partnership of all present property exists when the partners contribute all property they presently own to a common fund, intending to divide that property and the profits derived from it. Articles 1771 and 1773 require a public instrument for contributions of immovable property and an inventory of that property, signed by the parties and attached to the instrument. Without the required inventory, the partnership contract is void.`;

  const exactApplication = `Here, Hidilyn and Vico intended to contribute their existing house, lots, and building to a common fund and divide the properties and profits. Their agreement therefore has the characteristics of a universal partnership of all present property. But the facts do not say whether they executed a public instrument or attached the required signed inventory. The facts therefore do not establish that the partnership was validly constituted.`;

  const exactConclusion = `Thus, the agreement is classified as a universal partnership of all present property, but its validity depends on compliance with the formal requirements for contributing immovable property.`;

  const fullModelAnswer = `ANSWER:\n${exactAnswer}\n\nRULE:\n${exactRule}\n\nAPPLICATION:\n${exactApplication}\n\nCONCLUSION:\n${exactConclusion}`;

  const provisions = [
    'Article 1778, Civil Code',
    'Article 1771, Civil Code',
    'Article 1773, Civil Code',
  ];

  const elements = [
    'Contribution of all presently owned property to a common fund',
    'Intention to divide the contributed property and resulting profits',
    'Required public instrument when immovable property is contributed',
    'Required inventory signed by the parties and attached to the instrument',
    'Legal consequence of the absence of the required inventory',
    'Distinction between missing facts about compliance and established noncompliance',
  ];

  const legalSources = resolveLegalSourcesForQuestion(provisions);

  const conceptVariations = [
    'Universal partnership of all present property with immovable contributions',
    'Form of partnership: requirement of public instrument and inventory',
    'Article 1773 signed inventory requirement for immovable property',
    'Absence of attached inventory renders partnership void',
    'Distinction between missing facts on formal compliance and established invalidity',
  ];

  // 4. Save original model answer and correction details in an immutable audit record
  await AuditService.logAction({
    action: 'UPDATE_QUESTION',
    entityType: 'QUESTION',
    entityId: existingQ.id,
    details: {
      questionCode: existingQ.code,
      correctionType: 'ONE_TIME_ATTORNEY_ERRATUM',
      reason: 'Attorney evaluator corrected previous model answer to include formal validity requirements (Articles 1771 and 1773) for immovable property in universal partnership.',
      previousModelAnswer: existingQ.modelAnswer,
      previousAnswerComponent: existingQ.answerComponent,
      previousRuleComponent: existingQ.ruleComponent,
      previousApplicationComponent: existingQ.applicationComponent,
      previousConclusionComponent: existingQ.conclusionComponent,
      previousStatutoryElements: existingQ.statutoryElements,
      previousRelevantProvisions: existingQ.relevantProvisions,
      correctedModelAnswer: fullModelAnswer,
      correctedProvisions: provisions,
      correctedElements: elements,
    },
    isDemo: existingQ.isDemo,
  });

  // 5. Update the EXISTING record in-place
  const updatedQ = await prisma.question.update({
    where: { id: existingQ.id },
    data: {
      modelAnswer: fullModelAnswer,
      answerComponent: exactAnswer,
      ruleComponent: exactRule,
      applicationComponent: exactApplication,
      conclusionComponent: exactConclusion,
      relevantProvisions: JSON.stringify(provisions),
      statutoryElements: JSON.stringify(elements),
      legalSources: JSON.stringify(legalSources),
      conceptVariations: JSON.stringify(conceptVariations),
      approvalStatus: 'APPROVED',
      testSet: 'TEST_1',
      orderIndex: 6,
      isActive: true,
      isArchived: false,
    },
  });

  console.log(`Successfully updated existing ${updatedQ.code} (${updatedQ.id})`);

  // 6. Clean up temporary TEST1-Q06-REV if it exists
  const rev = await prisma.question.findUnique({ where: { code: 'TEST1-Q06-REV' } });
  if (rev) {
    await prisma.question.delete({ where: { id: rev.id } });
    console.log(`Cleaned up temporary revision record: ${rev.code} (${rev.id})`);
  }

  // 7. Verify all assertions
  const q6 = await prisma.question.findUnique({ where: { code: 'TEST1-Q06' } });
  const q8 = await prisma.question.findUnique({ where: { code: 'TEST1-Q08' } });
  const test1Questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1', isArchived: false },
    orderBy: { orderIndex: 'asc' },
  });

  console.log('\n--- VERIFICATION CHECKS ---');
  console.log('1. TEST1-Q06 ID:', q6?.id, '(Must match original:', existingQ.id, ')');
  console.log('2. TEST1-Q06 Code:', q6?.code, '(Must be TEST1-Q06)');
  console.log('3. TEST1-Q06 testSet:', q6?.testSet, '(Must be TEST_1)');
  console.log('4. TEST1-Q06 orderIndex:', q6?.orderIndex, '(Must be 6)');
  console.log('5. TEST1-Q06 approvalStatus:', q6?.approvalStatus, '(Must be APPROVED)');
  console.log('6. TEST1-Q06 modelAnswer contains Art. 1773:', q6?.modelAnswer.includes('Articles 1771 and 1773'));
  console.log('7. TEST1-Q06 answerComponent matches:', q6?.answerComponent === exactAnswer);
  console.log('8. TEST1-Q06 ruleComponent matches:', q6?.ruleComponent === exactRule);
  console.log('9. TEST1-Q06 applicationComponent matches:', q6?.applicationComponent === exactApplication);
  console.log('10. TEST1-Q06 conclusionComponent matches:', q6?.conclusionComponent === exactConclusion);
  console.log('11. TEST1-Q08 Code:', q8?.code, 'Title:', q8?.title, '(Must be Particular Partnership)');
  console.log('12. Active Test 1 Question Count:', test1Questions.length, '(Must be exactly 15)');

  // 8. Evaluation records verification
  const retests = await prisma.evaluation.count({ where: { datasetType: 'OFFICIAL_STUDENT_RETEST' } });
  const totalEvals = await prisma.evaluation.count();
  console.log('\n--- EVALUATION DATA INTEGRITY ---');
  console.log('Official Retest Evaluations in DB:', retests, '(Must be exactly 315)');
  console.log('Total Evaluations in DB:', totalEvals, '(Must be exactly 683)');

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
