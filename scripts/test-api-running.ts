async function main() {
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjczMDkxMWZjLTg3NGYtNDMyZC04ODIyLTI5NzkyZTgyOGIxMSIsImVtYWlsIjoiYW5uaWUuY2FzdHJvQHVyaW9zLmVkdS5waCIsInJvbGUiOiJTVFVERU5UIiwiaXNEZW1vIjpmYWxzZSwiaWF0IjoxNzk1Nzk1MDA2LCJleHAiOjE3OTYzOTk4MDZ9.Z0BEKFO4OOYHKDuORaF19INKu57SE2Tjk3zCn-cJB2U';

  const res = await fetch('http://localhost:5000/api/evaluations/session/355a4ff1-cf9f-4203-92bc-a26d5c102d3e?version=V3&modelSlot=MODEL_A', {
    headers: { Authorization: `Bearer ${token}` },
  });

  console.log('HTTP Status:', res.status);
  const data: any = await res.json();
  console.log('Success:', data.success);
  console.log('Evaluations count:', data.data?.length);
  const q6 = data.data?.[5];
  console.log('Q06:', {
    id: q6?.id,
    score: q6?.finalScore,
    maxScore: q6?.maxScore,
    version: q6?.researchVersion,
    criteria: q6?.criterionScores?.map((c: any) => `${c.criterionName}: ${c.score}/${c.maxPoints}`),
  });
}

main().catch(console.error);
