import { prisma } from '../src/lib/prisma';

async function testFilterLogic() {
  const questions = await prisma.question.findMany();

  // Test the exact frontend filter logic:
  function runFilter(selectedTab: string, bankFilter: string, statusFilter: string) {
    return questions.filter((q) => {
      if (selectedTab === 'TEST_1' && q.testSet !== 'TEST_1') return false;
      if (selectedTab === 'TEST_2' && q.testSet !== 'TEST_2') return false;
      if (selectedTab === 'TEST_3' && q.testSet !== 'TEST_3') return false;

      if (selectedTab === 'BANK') {
        if (bankFilter === 'UNASSIGNED' && q.testSet) return false;
        if (bankFilter === 'ASSIGNED' && !q.testSet) return false;
      }

      if (statusFilter !== 'ALL') {
        if (statusFilter === 'ARCHIVED' && !q.isArchived) return false;
        if (statusFilter !== 'ARCHIVED' && q.approvalStatus !== statusFilter) return false;
      }
      return true;
    });
  }

  console.log('=== FRONTEND FILTER SIMULATION ===');
  console.log('Tab: BANK, bankFilter: ALL, statusFilter: ALL =>', runFilter('BANK', 'ALL', 'ALL').length);
  console.log('Tab: BANK, bankFilter: UNASSIGNED, statusFilter: ALL =>', runFilter('BANK', 'UNASSIGNED', 'ALL').length);
  console.log('Tab: BANK, bankFilter: ASSIGNED, statusFilter: ALL =>', runFilter('BANK', 'ASSIGNED', 'ALL').length);
  console.log('Tab: TEST_1 =>', runFilter('TEST_1', 'ALL', 'ALL').length);
  console.log('Tab: TEST_2 =>', runFilter('TEST_2', 'ALL', 'ALL').length);
  console.log('Tab: TEST_3 =>', runFilter('TEST_3', 'ALL', 'ALL').length);

  const test1Questions = questions.filter((q) => q.testSet === 'TEST_1');
  const unassignedQuestions = questions.filter((q) => !q.testSet && !q.isArchived);
  console.log('\nSub-filter buttons show:');
  console.log(`- All (${questions.length})`);
  console.log(`- Unassigned (${unassignedQuestions.length})`);
  console.log(`- Assigned (${questions.length - unassignedQuestions.length})`);
}

testFilterLogic().finally(async () => {
  await prisma.$disconnect();
});
