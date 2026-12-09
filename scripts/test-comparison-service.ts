import { ModelComparisonService } from '../src/services/model-comparison.service';

async function main() {
  console.log('Testing ModelComparisonService with different params:');

  // 1. Summative with isDemo: false, agentVersionTag: 'V1' (current default)
  const resV1 = await ModelComparisonService.getSummativeModelComparison({
    testSet: 'TEST_1',
    isDemo: false,
    agentVersionTag: 'V1',
  });
  console.log('Summative (isDemo: false, V1):', {
    availableVersions: resV1.availableVersions,
    studentsCount: resV1.completeSessionsCount,
    modelsEvaluatedCount: Object.keys(resV1.models).map(k => ({
      slot: k,
      evalCount: (resV1.models as any)[k].evaluationCount
    }))
  });

  // 2. Summative with isDemo: false, agentVersionTag: 'V2' (actual stored version)
  const resV2 = await ModelComparisonService.getSummativeModelComparison({
    testSet: 'TEST_1',
    isDemo: false,
    agentVersionTag: 'V2',
  });
  console.log('\nSummative (isDemo: false, V2):', {
    availableVersions: resV2.availableVersions,
    studentsCount: resV2.completeSessionsCount,
    modelA: resV2.models.MODEL_A
  });
}

main().catch(console.error);
