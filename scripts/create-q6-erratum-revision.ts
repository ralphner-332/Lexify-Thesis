import { prisma } from '../src/lib/prisma';
import { resolveLegalSourcesForQuestion } from '../src/data/ra386-statutory-sources';
import { AuditService } from '../src/services/audit.service';

async function main() {
  console.log('=== CREATING OFFICIAL ATTORNEY Q6 ERRATUM REVISION ===');

  // 1. Fetch original TEST1-Q06
  const originalQ = await prisma.question.findUnique({
    where: { code: 'TEST1-Q06' },
  });

  if (!originalQ) {
    throw new Error('Original TEST1-Q06 not found!');
  }

  console.log(`Verified Original: ${originalQ.code} (${originalQ.id})`);
  console.log(`Original testSet: ${originalQ.testSet}, orderIndex: ${originalQ.orderIndex}`);

  // 2. Check if TEST1-Q06-REV already exists
  let revQ = await prisma.question.findUnique({
    where: { code: 'TEST1-Q06-REV' },
  });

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
  ];

  if (!revQ) {
    revQ = await prisma.question.create({
      data: {
        code: 'TEST1-Q06-REV',
        title: 'Universal Partnership of All Present Property: Requisites and Effects (Erratum Revision)',
        scenario: originalQ.scenario,
        modelAnswer: fullModelAnswer,
        subject: originalQ.subject,
        topic: originalQ.topic,
        answerComponent: exactAnswer,
        ruleComponent: exactRule,
        applicationComponent: exactApplication,
        conclusionComponent: exactConclusion,
        caseCitations: '[]',
        statutoryElements: JSON.stringify(elements),
        relevantProvisions: JSON.stringify(provisions),
        legalSources: JSON.stringify(legalSources),
        conceptVariations: JSON.stringify(conceptVariations),
        approvalStatus: 'PENDING',
        testSet: null, // Strictly Question Bank only (unassigned)
        orderIndex: 0,
        isActive: true,
        isArchived: false,
        isDemo: originalQ.isDemo,
      },
    });

    console.log(`Created new revision: ${revQ.code} (${revQ.id})`);

    await AuditService.logAction({
      action: 'DUPLICATE_QUESTION',
      entityType: 'QUESTION',
      entityId: revQ.id,
      details: {
        originalId: originalQ.id,
        originalCode: originalQ.code,
        newCode: revQ.code,
        purpose: 'OFFICIAL_ATTORNEY_ERRATUM',
        revisionType: 'GROUND_TRUTH_BENCHMARK_CORRECTION',
      },
      isDemo: revQ.isDemo,
    });
  } else {
    revQ = await prisma.question.update({
      where: { id: revQ.id },
      data: {
        scenario: originalQ.scenario,
        modelAnswer: fullModelAnswer,
        answerComponent: exactAnswer,
        ruleComponent: exactRule,
        applicationComponent: exactApplication,
        conclusionComponent: exactConclusion,
        statutoryElements: JSON.stringify(elements),
        relevantProvisions: JSON.stringify(provisions),
        legalSources: JSON.stringify(legalSources),
        conceptVariations: JSON.stringify(conceptVariations),
        approvalStatus: 'PENDING',
        testSet: null,
        orderIndex: 0,
      },
    });
    console.log(`Updated existing revision: ${revQ.code} (${revQ.id})`);
  }

  // 3. Post-execution assertions
  const originalCheck = await prisma.question.findUnique({ where: { code: 'TEST1-Q06' } });
  const revCheck = await prisma.question.findUnique({ where: { code: 'TEST1-Q06-REV' } });
  const q08Check = await prisma.question.findUnique({ where: { code: 'TEST1-Q08' } });

  console.log('\n--- VERIFICATION CHECKS ---');
  console.log('1. Original TEST1-Q06 code:', originalCheck?.code);
  console.log('   Original testSet:', originalCheck?.testSet, '(Must be TEST_1)');
  console.log('   Original modelAnswer starts with:', originalCheck?.modelAnswer.slice(0, 50));
  console.log('2. TEST1-Q08 code:', q08Check?.code);
  console.log('   TEST1-Q08 title:', q08Check?.title, '(Must be Particular Partnership)');
  console.log('3. Revision code:', revCheck?.code);
  console.log('   Revision ID:', revCheck?.id);
  console.log('   Revision testSet:', revCheck?.testSet, '(Must be null)');
  console.log('   Revision approvalStatus:', revCheck?.approvalStatus, '(Must be PENDING)');
  console.log('   Revision provisions:', JSON.parse(revCheck?.relevantProvisions || '[]'));
  console.log('   Revision elements count:', JSON.parse(revCheck?.statutoryElements || '[]').length);
  console.log('   Revision modelAnswer:\n', revCheck?.modelAnswer);

  const evalCount = await prisma.evaluation.count({ where: { datasetType: 'OFFICIAL_STUDENT_RETEST' } });
  console.log('\n4. Official Retest evaluations in DB:', evalCount, '(Must be 315)');

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
