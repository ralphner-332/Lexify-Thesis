import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const s = await prisma.assessmentSession.findUnique({
    where: { id: '04dfe4e4-0dc9-42f1-b97b-b412378ae243' },
    include: { drafts: true, evaluations: true, student: true },
  });

  console.log('Session ID:', s?.id);
  console.log('Student:', s?.student?.name, s?.student?.email);
  console.log('DatasetType:', s?.datasetType, 'AnswerSource:', s?.answerSource);
  console.log('TestNumber:', s?.testNumber, 'TestSet:', s?.testSet, 'ResearchVersion:', s?.researchVersion);
  console.log('Drafts count:', s?.drafts.length);
  console.log('Evaluations count:', s?.evaluations.length);

  if (s?.drafts.length) {
    console.log('First draft sample:', {
      questionId: s.drafts[0].questionId,
      answerLen: s.drafts[0].answerText?.length,
    });
  }

  if (s?.evaluations.length) {
    console.log('First evaluation sample:', {
      questionId: s.evaluations[0].questionId,
      modelSlot: s.evaluations[0].modelSlot,
      exactModelId: s.evaluations[0].exactModelId,
      numericalScore: s.evaluations[0].numericalScore,
      studentAnswerLen: s.evaluations[0].studentAnswer?.length,
    });
  }

  await prisma.$disconnect();
}

main().catch(console.error);
