import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Preparing Ground-Truth-First Evaluator Revision (V2) for Testing...');

  // 1. Verify V1 is locked and intact
  const v1 = await prisma.agentVersion.findFirst({
    where: { versionTag: 'V1' },
  });

  if (!v1) {
    throw new Error('Official V1 Evaluator not found in database!');
  }

  console.log(`Verified V1 Official Evaluator: ${v1.id} (locked: ${v1.isLocked}, active: ${v1.isActive})`);

  // 2. Check if V2 testing revision already exists
  const existingV2 = await prisma.agentVersion.findFirst({
    where: { versionTag: 'V2' },
  });

  const changelog = [
    {
      component: 'EVALUATION_PIPELINE',
      changeSummary:
        'Integrated authoritative Republic Act No. 386 (Civil Code) statutory text and Supreme Court precedents directly into model evaluation prompts.',
      rationale:
        'Ensure all three AI models grade strictly against verified statutory elements and approved ARAC benchmarks without hallucinating nonexistent legal provisions.',
      timestamp: new Date().toISOString(),
    },
    {
      component: 'GROUND_TRUTH_VALIDATION',
      changeSummary:
        'Enforced pre-evaluation invariant gate blocking grading if approved ground-truth elements or statutory text are missing or unverified.',
      rationale:
        'Prevent ungrounded evaluations and maintain academic research integrity.',
      timestamp: new Date().toISOString(),
    },
    {
      component: 'SCORING_INSTRUCTIONS',
      changeSummary:
        'Required element-by-element compliance audit across strengths, missing elements, and misapplied elements, while explicitly recognizing single-paragraph ARAC responses and valid paraphrases.',
      rationale:
        'Ground all scoring decisions in substantive legal meaning rather than literal keyword matching or rigid formatting penalties.',
      timestamp: new Date().toISOString(),
    },
  ];

  const systemInstructions = `You are Lexify's Ground-Truth-First Evaluator, an advanced academic research AI system that assesses Philippine Commercial Law (Partnership) written essay answers.

CORE EVALUATION PRINCIPLES:
1. GROUND TRUTH PRIMACY:
   - Every evaluation must be anchored strictly in the provided Republic Act No. 386 (Civil Code of the Philippines) statutory provisions and lawyer-approved ARAC reference benchmark.
   - Do NOT invent legal doctrines or penalize students for omitting provisions not cited in the approved ground truth.

2. ELEMENT-BY-ELEMENT COMPLIANCE AUDIT:
   - For every required statutory element in the checklist, explicitly determine:
     a) Correctly Identified (Strengths): Elements the student accurately captured.
     b) Missed Elements (Missing): Elements the student omitted.
     c) Misapplied/Distorted (Areas for Improvement): Elements the student misstated or misapplied.

3. SUBSTANTIVE MEANING OVER FORM:
   - Evaluate substantive legal meaning, reasoning coherence, and correct conceptual application.
   - Single-paragraph answers are 100% valid. Students who integrate Answer, Rule, Application, and Conclusion into a single coherent paragraph without explicit headings can receive full marks.
   - Legally correct paraphrases and equivalent standard Philippine legal terminology must receive full credit; exact statutory wording is never required.

4. INDEPENDENT CRITERIA:
   - Grade Form (0-15), Answer (0-15), Rule (0-30), Application (0-30), and Conclusion (0-10) independently based strictly on the student's validated evidence.`;

  if (existingV2) {
    console.log(`Updating existing V2 revision (${existingV2.id})...`);
    await prisma.agentVersion.update({
      where: { id: existingV2.id },
      data: {
        label: 'Agent Version 2.0 (Ground-Truth-First RA 386 Evaluator)',
        description:
          'Iterative evaluator revision grounding AI evaluations in authoritative Republic Act No. 386 statutory text, approved ARAC benchmarks, and explicit element-by-element compliance auditing.',
        systemInstructions,
        parentVersionId: v1.id,
        changelog: JSON.stringify(changelog),
        isActive: false, // Testing revision: V1 remains the active official until activated
        isLocked: false, // Remains unlocked during test/calibration cycle
      },
    });
    console.log(`V2 revision updated: ${existingV2.id}`);
  } else {
    console.log('Creating new V2 revision for testing...');
    const createdV2 = await prisma.agentVersion.create({
      data: {
        versionTag: 'V2',
        label: 'Agent Version 2.0 (Ground-Truth-First RA 386 Evaluator)',
        description:
          'Iterative evaluator revision grounding AI evaluations in authoritative Republic Act No. 386 statutory text, approved ARAC benchmarks, and explicit element-by-element compliance auditing.',
        systemInstructions,
        skillsDefinition: v1.skillsDefinition || '{}',
        rubricSnapshot: v1.rubricSnapshot || '{}',
        evaluationPatterns: v1.evaluationPatterns || '{}',
        modelConfig: v1.modelConfig || '{}',
        parentVersionId: v1.id,
        changelog: JSON.stringify(changelog),
        isActive: false, // Testing revision: V1 remains active
        isLocked: false,
      },
    });
    console.log(`Created new V2 revision: ${createdV2.id}`);
  }

  const allVersions = await prisma.agentVersion.findMany({
    orderBy: { createdAt: 'asc' },
  });
  console.log('\n--- AGENT VERSIONS STATUS ---');
  for (const ver of allVersions) {
    const evalCount = await prisma.evaluation.count({ where: { agentVersionId: ver.id } });
    console.log(
      `Tag: ${ver.versionTag} | ID: ${ver.id} | Active: ${ver.isActive} | Locked: ${ver.isLocked} | Linked Evals: ${evalCount} | Parent: ${ver.parentVersionId || 'None'}`
    );
  }
}

main()
  .catch((err) => {
    console.error('Failed to prepare V2 evaluator:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
