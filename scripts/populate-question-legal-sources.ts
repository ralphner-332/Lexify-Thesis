import { PrismaClient } from '@prisma/client';
import { resolveLegalSourcesForQuestion, LegalSourceRecord } from '../src/data/ra386-statutory-sources';

const prisma = new PrismaClient();

async function main() {
  console.log('Connecting RA 386 Authoritative Statutory Sources to Question Bank...');

  const activeQuestions = await prisma.question.findMany({
    where: { isArchived: false },
    orderBy: { code: 'asc' },
  });

  console.log(`Found ${activeQuestions.length} active questions in Question Bank.`);

  let totalUpdated = 0;
  let totalFlagged = 0;
  const auditReport: any[] = [];

  for (const q of activeQuestions) {
    const provisions: string[] = JSON.parse(q.relevantProvisions || '[]');
    const cases: string[] = JSON.parse(q.caseCitations || '[]');

    const sources: LegalSourceRecord[] = resolveLegalSourcesForQuestion(provisions, cases);

    const hasUnverified = sources.some((s) => !s.verified || s.flaggedForReview);
    if (hasUnverified) {
      totalFlagged++;
    }

    await prisma.question.update({
      where: { id: q.id },
      data: {
        legalSources: JSON.stringify(sources),
      },
    });

    totalUpdated++;

    auditReport.push({
      code: q.code,
      title: q.title,
      testSet: q.testSet,
      provisionsCount: provisions.length,
      legalSourcesCount: sources.length,
      articles: sources.map((s) => s.articleNumber).join(', '),
      sourceUrl: sources[0]?.sourceUrl,
      verified: sources.every((s) => s.verified),
      cases: cases.length > 0 ? cases : 'None',
    });
  }

  console.log(`\nUpdated ${totalUpdated} questions with authoritative RA 386 statutory ground truth.`);
  console.log(`Flagged for review count: ${totalFlagged} (0 expected).`);

  console.log('\n--- AUDIT SUMMARY TABLE ---');
  console.table(
    auditReport.map((r) => ({
      Code: r.code,
      TestSet: r.testSet || 'BANK',
      Articles: r.articles,
      'Verified RA386': r.verified,
      Cases: Array.isArray(r.cases) ? r.cases.join('; ') : r.cases,
    }))
  );
}

main()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
