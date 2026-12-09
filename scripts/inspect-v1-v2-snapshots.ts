import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function normalize(str: string): string {
  return (str || '')
    .replace(/\r\n/g, '\n')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  const v1 = await prisma.evaluation.findMany({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false },
    select: { id: true, questionId: true, questionSnapshot: true }
  });
  const v2 = await prisma.evaluation.findMany({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    select: { id: true, questionId: true, questionSnapshot: true }
  });

  const dbQuestions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' }
  });
  const qMap = new Map(dbQuestions.map(q => [q.id, q]));

  let v1AnsMatches = 0;
  let v1RuleMatches = 0;
  let v1AppMatches = 0;
  let v1ConcMatches = 0;

  for (const ev of v1) {
    if (!ev.questionSnapshot) continue;
    try {
      const s = JSON.parse(ev.questionSnapshot);
      const dbQ = qMap.get(ev.questionId);
      if (dbQ) {
        if (normalize(s.answerComponent || s.modelAnswer) === normalize(dbQ.answerComponent || dbQ.modelAnswer)) v1AnsMatches++;
        if (normalize(s.ruleComponent) === normalize(dbQ.ruleComponent)) v1RuleMatches++;
        if (normalize(s.applicationComponent) === normalize(dbQ.applicationComponent)) v1AppMatches++;
        if (normalize(s.conclusionComponent) === normalize(dbQ.conclusionComponent)) v1ConcMatches++;
      }
    } catch (e) {}
  }

  let v2AnsMatches = 0;
  let v2RuleMatches = 0;
  let v2AppMatches = 0;
  let v2ConcMatches = 0;

  for (const ev of v2) {
    if (!ev.questionSnapshot) continue;
    try {
      const s = JSON.parse(ev.questionSnapshot);
      const dbQ = qMap.get(ev.questionId);
      if (dbQ) {
        if (normalize(s.answerComponent || s.modelAnswer) === normalize(dbQ.answerComponent || dbQ.modelAnswer)) v2AnsMatches++;
        if (normalize(s.ruleComponent) === normalize(dbQ.ruleComponent)) v2RuleMatches++;
        if (normalize(s.applicationComponent) === normalize(dbQ.applicationComponent)) v2AppMatches++;
        if (normalize(s.conclusionComponent) === normalize(dbQ.conclusionComponent)) v2ConcMatches++;
      }
    } catch (e) {}
  }

  console.log(`V1 ARAC Model Answer Matches (out of ${v1.length}):`);
  console.log(`  Answer: ${v1AnsMatches}, Rule: ${v1RuleMatches}, App: ${v1AppMatches}, Conc: ${v1ConcMatches}`);

  console.log(`V2 ARAC Model Answer Matches (out of ${v2.length}):`);
  console.log(`  Answer: ${v2AnsMatches}, Rule: ${v2RuleMatches}, App: ${v2AppMatches}, Conc: ${v2ConcMatches}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
