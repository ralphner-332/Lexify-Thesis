import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('================================================================================');
  console.log('        SEEDING OFFICIAL V3.0 ATTORNEY ARAC SCORING RUBRIC & AGENT VERSION      ');
  console.log('================================================================================\n');

  const v3RubricId = 'attorney-arac-v3-official';

  // 1. Define Complete Attorney ARAC Criteria for V3 (Unbanded Qualitative Criteria)
  const criteriaData = [
    {
      name: 'Form',
      weightPercent: 15,
      maxPoints: 0.75,
      orderIndex: 1,
      description:
        'Document organization, structural separation into ARAC components (Answer, Rule, Application, Conclusion), paragraph demarcation, grammatical fluency, and professional legal-writing presentation.',
      detailedInstructions:
        'Evaluates structural organization, paragraph demarcation, and legal-writing expression. Award full credit up to 0.75 points when the essay exhibits distinct paragraph separation corresponding to the four ARAC components with logical, clear, and professional presentation. Award proportional partial credit when the essay is written in a single continuous paragraph without distinct ARAC paragraph demarcation, reflecting reduced structural organization while evaluating overall coherence and readability on its merits. Deduct proportionally for minor grammatical, spelling, typographical, or subject-verb agreement errors according to actual severity. Form deductions apply EXCLUSIVELY to Form and MUST NEVER reduce scores in Answer, Rule, Application, or Conclusion.',
      fullCreditReq:
        'Distinct 4-component ARAC paragraph structure, clear and professional grammar, spelling, and sentence flow with no typographical errors (up to 0.75 points).',
      partialCreditReq:
        'Proportional partial credit for coherent single-paragraph format lacking distinct ARAC paragraph separation, or proportional deductions for typographical, spelling, or grammatical errors according to actual severity.',
      zeroCreditCond:
        'Incoherent, severely fragmented, illegible, or completely non-responsive text (0.00 points).',
      acceptableVariations:
        'Standard Philippine legal prose; answers with or without explicit ARAC labels (e.g. "Answer:", "Rule:") provided distinct paragraph breaks exist.',
      examples:
        'Full credit for distinct ARAC paragraphs and professional prose. Proportional partial credit for single continuous paragraphs reflecting reduced structural organization. Minor proportional deductions for spelling, typographical, or grammatical errors.',
    },
    {
      name: 'Answer',
      weightPercent: 15,
      maxPoints: 0.75,
      orderIndex: 2,
      description:
        'Direct, categorical, and responsive legal stance addressing the threshold issue of the scenario.',
      detailedInstructions:
        'Evaluates ONLY whether the student clearly and correctly takes a definitive legal stance resolving the threshold legal issue raised by the question. Award full credit up to 0.75 points for a correct categorical legal stance (e.g., "Yes" or "No" with direct legal position). Award appropriate partial credit if the student articulates a legally defensible alternative stance or nuanced qualification supported by sound legal doctrine. Award significantly reduced credit for an incorrect, inverted, or legally untenable stance according to severity. Confidence or articulate writing style must never compensate for an incorrect threshold stance. Do NOT demand statutory citations or fact analysis under Answer; those belong strictly under Rule and Application.',
      fullCreditReq:
        'Clear, categorical, and legally correct threshold stance resolving the specific call of the question (up to 0.75 points).',
      partialCreditReq:
        'Correct stance with minor ambiguity, or legally defensible alternative stance with nuanced qualification supported by sound legal doctrine.',
      zeroCreditCond:
        'Incorrect, inverted, legally untenable stance, or completely absent stance.',
      acceptableVariations:
        'Categorical "Yes" / "No" opening; declarative sentence resolving the threshold issue (e.g. "A is a debtor of the partnership for the promised vehicle").',
      examples:
        'Full credit for correct affirmative or negative categorical stance. Appropriate credit for legally defensible alternative qualification. Reduced credit for incorrect or inverted stance.',
    },
    {
      name: 'Rule',
      weightPercent: 30,
      maxPoints: 1.50,
      orderIndex: 3,
      description:
        'Articulation of governing Republic Act No. 386 statutory rules, Civil Code articles, doctrines, essential requisites, and legal exceptions.',
      detailedInstructions:
        'Evaluates doctrinal accuracy and statutory completeness grounded strictly in governing Philippine Partnership Law (RA 386). Maximum allowable score is 1.50 points. A score of 0.75 represents only 50% partial credit. Award full credit up to 1.50 points for complete, accurate statutory rules or governing legal doctrines with all essential legal requisites. Award substantial credit for accurate conceptual doctrine and requisites in student\'s own words, with proportional deductions for omitting specific statutory exceptions (e.g., Art. 1769(4)(d) loan-interest exception), leaving liability general, or omitting unanimous consent. Award partial credit for vague, incomplete, or partially relevant rules. Award minimal/zero credit if governing rules are completely absent or directly contradict Civil Code ground truth. Inapplicable legal citations must be graded down on their merits. Exact article citation numbers are not mandatory if substantive legal doctrine is correct. Do NOT apply rigid automatic score caps; evaluate uncontradicted elements on their merits.',
      fullCreditReq:
        'Complete and accurate articulation of governing statutory rule and all requisite elements under RA 386 (up to 1.50 points).',
      partialCreditReq:
        'Accurate core doctrine with omitted statutory exceptions or sub-elements; partial conceptual expression; or incomplete requisite coverage.',
      zeroCreditCond:
        'Governing rule absent ([NO VALID EVIDENCE]), entirely inapplicable law cited, or directly contradicts Civil Code ground truth.',
      acceptableVariations:
        'Accurate conceptual expressions and paraphrases in student\'s own words; omission of "Article XXXX" citation does not reduce score if doctrine is accurate.',
      examples:
        'Full credit for complete statutory doctrine with all essential elements. Substantial credit for accurate conceptual explanation with minor element omissions. Partial credit for incomplete rules. Minimal credit for inapplicable or contradicted rules.',
    },
    {
      name: 'Application',
      weightPercent: 30,
      maxPoints: 1.50,
      orderIndex: 4,
      description:
        'Fact-rule synthesis and deductive legal reasoning connecting decisive scenario facts to governing statutory elements.',
      detailedInstructions:
        'Evaluates factual analysis and deductive legal reasoning connecting governing rules to scenario transactions. Maximum allowable score is 1.50 points. A score of 0.75 represents only 50% partial credit. Award full credit up to 1.50 points for a complete factual syllogism connecting decisive scenario facts to statutory elements, explaining why the governing rule yields the legal outcome. Award substantial credit for direct factual application addressing main facts with minor omissions in secondary doctrinal explanation. Award partial credit for weak factual analysis, merely restating facts, or connecting facts to an erroneous premise. Award minimal/zero credit if factual analysis is absent ([NO VALID EVIDENCE]) or merely restates stance/facts without synthesis. Concise, direct syllogistic application is the benchmark of excellence; do not penalize for conciseness or lack of narrative padding.',
      fullCreditReq:
        'Direct, logical factual syllogism connecting decisive scenario facts to statutory requisites (up to 1.50 points).',
      partialCreditReq:
        'Direct application to main facts with minor omissions in secondary elements, or partial fact-rule synthesis.',
      zeroCreditCond:
        'Factual analysis absent, merely restates stance/facts without connecting law to facts, or fluent rhetoric built on false legal premise.',
      acceptableVariations:
        'Concise syllogistic application; direct factual deductions; alternative factual interpretations supported by reasonable reading of scenario.',
      examples:
        'Full credit for complete syllogism mapping decisive facts to legal requisites. Substantial credit for sound factual application with minor gaps. Partial credit for weak analysis. Minimal credit for reasoning applying erroneous law.',
    },
    {
      name: 'Conclusion',
      weightPercent: 10,
      maxPoints: 0.50,
      orderIndex: 5,
      description:
        'Definitive, sound, and consistent final legal resolution resolving the ultimate call of the question.',
      detailedInstructions:
        'Evaluates whether the student stated a final legal resolution resolving the ultimate call of the question. Maximum allowable score is 0.50 points. In continuous prose, students frequently state their conclusion as the final sentence of their deductive analysis without formal transition labels like "Therefore" or "Thus". Award full credit up to 0.50 points for a clear, definitive resolution harmonized with the rule and factual application. Award partial credit for conclusions with minor ambiguity or incomplete resolution of subsidiary liabilities. Award minimal/zero credit if the conclusion is self-contradictory, untenable, or completely absent.',
      fullCreditReq:
        'Clear, definitive, and legally sound final outcome fully resolving the call of the question consistent with rule and application (up to 0.50 points).',
      partialCreditReq:
        'Conclusion resolves main issue but omits subsidiary liability or exhibits minor ambiguity.',
      zeroCreditCond:
        'Conclusion directly contradicts governing law, is self-contradictory, or absent ([NO VALID EVIDENCE]).',
      acceptableVariations:
        'Final sentence of paragraph without explicit "Therefore" / "Thus"; declarative statement of outcome.',
      examples:
        'Full credit for definitive legal resolution harmonized with rule and application. Partial credit for incomplete resolution of subsidiary issues. Minimal credit for contradictory or absent conclusions.',
    },
  ];

  // 2. Upsert Rubric attorney-arac-v3-official
  const officialV3Rubric = await prisma.rubric.upsert({
    where: { id: v3RubricId },
    update: {
      name: 'V3.0 (Official Attorney ARAC Scoring)',
      customLabel: 'V3.0 (Official Attorney ARAC Scoring)',
      description:
        'Official Attorney ARAC Scoring Rubric for Iteration V3. Evaluates student responses across Form (15%, 0.75 max), Answer (15%, 0.75 max), Rule (30%, 1.50 max), Application (30%, 1.50 max), and Conclusion (10%, 0.50 max) totaling 5.00 points per question. Incorporates calibrated Form grading, element-by-element Rule discrimination without artificial caps, syllogism-depth Application scoring, explicit Gemma 2 scale clarity, and qualitative unbanded scoring.',
      scoringInstructions:
        'Fixed weights (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%). Criterion Max = Question Max * Weight%. Continuous decimal scoring (two decimals, 0.00 to 5.00 max). Deterministic sum without integer rounding. No fixed caps or floors. Continuous qualitative evaluation within criterion maximums.',
      version: '3.0',
      targetModel: 'ALL',
      targetIteration: 'V3',
      status: 'APPROVED',
      category: 'ADMIN_SHARED',
      comparisonMode: 'BASELINE',
      legalDomain: 'Philippine Partnership Law',
      isExperimental: false,
      isResearchApproved: true,
      isActive: false, // NOT globally active; historical V1 remains active baseline until authorized
      isDefault: false,
      isDemo: false,
      isLocked: false,
    },
    create: {
      id: v3RubricId,
      name: 'V3.0 (Official Attorney ARAC Scoring)',
      customLabel: 'V3.0 (Official Attorney ARAC Scoring)',
      description:
        'Official Attorney ARAC Scoring Rubric for Iteration V3. Evaluates student responses across Form (15%, 0.75 max), Answer (15%, 0.75 max), Rule (30%, 1.50 max), Application (30%, 1.50 max), and Conclusion (10%, 0.50 max) totaling 5.00 points per question. Incorporates calibrated Form grading, element-by-element Rule discrimination without artificial caps, syllogism-depth Application scoring, explicit Gemma 2 scale clarity, and qualitative unbanded scoring.',
      scoringInstructions:
        'Fixed weights (Form 15%, Answer 15%, Rule 30%, Application 30%, Conclusion 10%). Criterion Max = Question Max * Weight%. Continuous decimal scoring (two decimals, 0.00 to 5.00 max). Deterministic sum without integer rounding. No fixed caps or floors. Continuous qualitative evaluation within criterion maximums.',
      version: '3.0',
      targetModel: 'ALL',
      targetIteration: 'V3',
      status: 'APPROVED',
      category: 'ADMIN_SHARED',
      comparisonMode: 'BASELINE',
      legalDomain: 'Philippine Partnership Law',
      isExperimental: false,
      isResearchApproved: true,
      isActive: false,
      isDefault: false,
      isDemo: false,
      isLocked: false,
    },
  });

  console.log(`✅ Upserted V3 Rubric: "${officialV3Rubric.name}" (ID: ${officialV3Rubric.id})`);

  // 3. Upsert V3 Rubric Criteria
  await prisma.rubricCriterion.deleteMany({ where: { rubricId: v3RubricId } });
  for (const c of criteriaData) {
    await prisma.rubricCriterion.create({
      data: {
        rubricId: v3RubricId,
        name: c.name,
        weightPercent: c.weightPercent,
        maxPoints: c.maxPoints,
        orderIndex: c.orderIndex,
        description: c.description,
        detailedInstructions: c.detailedInstructions,
        fullCreditReq: c.fullCreditReq,
        partialCreditReq: c.partialCreditReq,
        zeroCreditCond: c.zeroCreditCond,
        acceptableVariations: c.acceptableVariations,
        examples: c.examples,
      },
    });
  }
  console.log(`✅ Seeded ${criteriaData.length} comprehensive criteria for "${officialV3Rubric.name}".`);

  // 4. Upsert AgentVersion V3
  const v2AgentVersion = await prisma.agentVersion.findFirst({
    where: { versionTag: 'V2' },
  });

  const v3SystemInstructions = `You are Lexify's Ground-Truth-First Evaluator (Iteration V3: Balanced Multi-Tier Evaluator), an advanced academic research AI system that assesses Philippine Commercial Law (Partnership) written essay answers according to the attorney-approved ARAC five-point rubric.

CORE EVALUATION PRINCIPLES:
1. GROUND TRUTH PRIMACY:
   - Every evaluation must be anchored strictly in the provided Republic Act No. 386 (Civil Code of the Philippines) statutory provisions and lawyer-approved ARAC reference benchmark.
   - Do NOT invent legal doctrines or penalize students for omitting provisions not cited in the approved ground truth.

2. ELEMENT-BY-ELEMENT COMPLIANCE AUDIT:
   - For every required statutory element in the checklist, explicitly determine:
     a) Correctly Identified (Strengths): Elements the student accurately captured.
     b) Missed Elements (Missing): Elements the student omitted (deduct proportionally under Rule or Application).
     c) Misapplied/Distorted (Areas for Improvement): Elements the student misstated or misapplied.

3. INDEPENDENT CRITERIA & CONTINUOUS DECIMAL ALLOCATION:
   - Form (0.00 to 0.75): Evaluates document organization, paragraph demarcation, grammatical fluency, and legal-writing presentation. Award full credit up to 0.75 for distinct ARAC paragraphs; award proportional partial credit for single continuous paragraphs without ARAC demarcation; deduct proportionally for typographical or grammatical errors according to actual severity. Form deductions apply EXCLUSIVELY to Form and NEVER reduce substantive criteria.
   - Answer (0.00 to 0.75): Evaluates categorical stance resolving the threshold issue. Award full credit for correct stance; appropriate credit for defensible qualifications; significantly reduced credit for incorrect/inverted stances.
   - Rule (0.00 to 1.50): Evaluates doctrinal accuracy and statutory completeness. Full credit up to 1.50 for complete rules with all essential requisites; substantial credit for accurate conceptual doctrine with minor element omissions; reduced credit for vague or incomplete rules; minimal credit for contradicted rules. CRITICAL: Maximum is 1.50 (0.75 is only half credit!). No fixed caps.
   - Application (0.00 to 1.50): Evaluates fact-rule synthesis and deductive legal reasoning connecting scenario facts to statutory elements. Full credit up to 1.50 for complete factual syllogism; substantial credit for sound factual application; reduced credit for superficial analysis or reasoning applying erroneous rules. CRITICAL: Maximum is 1.50 (0.75 is only half credit!).
   - Conclusion (0.00 to 0.50): Evaluates final legal outcome. Full credit up to 0.50 for definitive resolution harmonized with rule and application; partial credit for minor ambiguity. Maximum is 0.50.

4. SUBSTANTIVE MEANING OVER VERBATIM FORM:
   - Legally correct paraphrases and equivalent standard Philippine legal terminology must receive full credit; exact statutory wording is never required.`;

  const v3Changelog = [
    {
      component: 'RUBRIC_ALIGNMENT',
      changeSummary: 'Aligned full attorney ARAC grading guidelines in database and prompts with complete descriptors, eliminating rigid score caps.',
      rationale: 'Addresses V2 empirical limitations where fixed score bands in detailedInstructions induced mode clustering at 4.45 in Llama 3.2.',
      linkedRefinementIds: ['REF-07-RUBRIC-ALIGNMENT'],
      approver: 'Researcher/Admin',
      timestamp: new Date().toISOString(),
    },
    {
      component: 'FORM_CALIBRATION',
      changeSummary: 'Calibrated Form evaluation to differentiate distinct ARAC paragraph structure from single continuous paragraphs with proportional partial credit isolated exclusively to Form.',
      rationale: 'Aligns AI Form scoring with the human attorney benchmark, eliminating artificial 0.75 ceiling compression.',
      linkedRefinementIds: ['REF-08-FORM-CALIBRATION'],
      approver: 'Researcher/Admin',
      timestamp: new Date().toISOString(),
    },
    {
      component: 'SCALE_CLARITY_GEMMA2',
      changeSummary: 'Explicitly clarified 1.50 maximum scale for Rule and Application in prompt instructions and JSON schema hints.',
      rationale: 'Eliminates Gemma 2 discrete mode collapse at 3.50 caused by attention bias toward 0.75 from Form/Answer fields.',
      linkedRefinementIds: ['REF-09-SCALE-CLARITY'],
      approver: 'Researcher/Admin',
      timestamp: new Date().toISOString(),
    },
    {
      component: 'RULE_APPLICATION_DISCRIMINATION',
      changeSummary: 'Enforced element-by-element statutory deductions for missing requisites/exceptions under Rule and syllogism depth under Application.',
      rationale: 'Differentiates complete rules from partial/vague rules and prevents Phi-4-mini leniency ceiling at 5.00.',
      linkedRefinementIds: ['REF-10-DISCRIMINATION-DEPTH'],
      approver: 'Researcher/Admin',
      timestamp: new Date().toISOString(),
    },
    {
      component: 'QUALITATIVE_UNBANDED_SCORING',
      changeSummary: 'Removed all prescriptive numerical scoring intervals across all criteria in prompts, database rubric detailedInstructions, and JSON schema hints, enforcing continuous qualitative evaluation based on actual severity of deficiencies within criterion maximums.',
      rationale: 'Eliminates prompt-induced artificial score clustering (e.g. Phi-4-mini clustering at 4.13) and enforces genuine continuous attorney ARAC evaluation.',
      linkedRefinementIds: ['REF-11-QUALITATIVE-UNBANDED-SCORING'],
      approver: 'Researcher/Admin',
      timestamp: new Date().toISOString(),
    },
    {
      component: 'REASON_FIRST_EVALUATION',
      changeSummary: 'Restructured Pass 2 prompt and JSON schema to enforce Reason-First Chain-of-Thought generation where observable legal assessment (issue identification, verbatim stance comparison, stanceCorrectness categorization, statutory requisite audit, and criterion reasoning) is emitted before numerical scores.',
      rationale: 'Overcomes left-to-right auto-regressive generation bias and prose fluency sycophancy in small language models (2B–3.8B), preventing unconstrained overgrading on legally inverted premises and enforcing genuine evidence-grounded scoring.',
      linkedRefinementIds: ['REF-12-REASON-FIRST-EVALUATION'],
      approver: 'Researcher/Admin',
      timestamp: new Date().toISOString(),
    },
  ];

  const rubricCriteriaSnapshot = criteriaData.map((c) => ({
    rubricId: v3RubricId,
    name: c.name,
    description: c.description,
    detailedInstructions: c.detailedInstructions,
    weightPercent: c.weightPercent,
    maxPoints: c.maxPoints,
    orderIndex: c.orderIndex,
  }));

  const v3AgentVersion = await prisma.agentVersion.upsert({
    where: { versionTag: 'V3' },
    update: {
      label: 'Agent Version 3.0 (Balanced Multi-Tier Evaluator)',
      description:
        'Iteration 3 refined evaluator with calibrated Form evaluation (grammar/paragraphing), element-by-element Rule discrimination without artificial caps, syllogism-depth Application scoring, explicit Gemma 2 scale clarity, and qualitative unbanded scoring.',
      systemInstructions: v3SystemInstructions,
      skillsDefinition: JSON.stringify({
        statutoryElementExtraction: true,
        aracStructureValidation: true,
        conceptEquivalenceMapping: true,
        commercialLawPartnership: true,
        attorneyRounding: false, // Decimal precision without integer rounding
        singleParagraphArac: true,
        semanticParaphrasing: true,
        formCalibration: true,
        scaleClarity: true,
        unbandedQualitativeScoring: true,
      }),
      rubricSnapshot: JSON.stringify(rubricCriteriaSnapshot),
      evaluationPatterns: JSON.stringify({
        scoringScale: '0.00-5.00',
        confidenceThreshold: 0.75,
        aracWeighting: { form: 0.15, answer: 0.15, rule: 0.3, application: 0.3, conclusion: 0.1 },
        maxPoints: { form: 0.75, answer: 0.75, rule: 1.50, application: 1.50, conclusion: 0.50 },
        singleParagraphArac: 'PROPORTIONAL_FORM_PARTIAL_CREDIT',
        unbandedQualitativeScoring: true,
        independentCriterionScoring: true,
        noRigidCaps: true,
      }),
      modelConfig: JSON.stringify({
        provider: 'ollama',
        modelId: 'llama3.2:3b',
        temperature: 0.2,
        topP: 0.95,
        maxOutputTokens: 2048,
      }),
      parentVersionId: v2AgentVersion ? v2AgentVersion.id : null,
      changelog: JSON.stringify(v3Changelog),
      isLocked: false,
      isActive: false, // Remains inactive globally until authorized
    },
    create: {
      versionTag: 'V3',
      label: 'Agent Version 3.0 (Balanced Multi-Tier Evaluator)',
      description:
        'Iteration 3 refined evaluator with calibrated Form evaluation (grammar/paragraphing), element-by-element Rule discrimination without artificial caps, syllogism-depth Application scoring, explicit Gemma 2 scale clarity, and qualitative unbanded scoring.',
      systemInstructions: v3SystemInstructions,
      skillsDefinition: JSON.stringify({
        statutoryElementExtraction: true,
        aracStructureValidation: true,
        conceptEquivalenceMapping: true,
        commercialLawPartnership: true,
        attorneyRounding: false,
        singleParagraphArac: true,
        semanticParaphrasing: true,
        formCalibration: true,
        scaleClarity: true,
        unbandedQualitativeScoring: true,
      }),
      rubricSnapshot: JSON.stringify(rubricCriteriaSnapshot),
      evaluationPatterns: JSON.stringify({
        scoringScale: '0.00-5.00',
        confidenceThreshold: 0.75,
        aracWeighting: { form: 0.15, answer: 0.15, rule: 0.3, application: 0.3, conclusion: 0.1 },
        maxPoints: { form: 0.75, answer: 0.75, rule: 1.50, application: 1.50, conclusion: 0.50 },
        singleParagraphArac: 'PROPORTIONAL_FORM_PARTIAL_CREDIT',
        unbandedQualitativeScoring: true,
        independentCriterionScoring: true,
        noRigidCaps: true,
      }),
      modelConfig: JSON.stringify({
        provider: 'ollama',
        modelId: 'llama3.2:3b',
        temperature: 0.2,
        topP: 0.95,
        maxOutputTokens: 2048,
      }),
      parentVersionId: v2AgentVersion ? v2AgentVersion.id : null,
      changelog: JSON.stringify(v3Changelog),
      isLocked: false,
      isActive: false,
    },
  });

  console.log(`✅ Upserted AgentVersion V3: "${v3AgentVersion.label}" (ID: ${v3AgentVersion.id})`);
  console.log(`   Parent Version ID: ${v3AgentVersion.parentVersionId} (Points to V2: ${v2AgentVersion?.id})`);
  console.log(`   Global Active State: ${v3AgentVersion.isActive} (Unchanged - V1 remains active research baseline)`);

  // 5. Verification Check: Counts of historical records must remain EXACTLY identical
  const v1Active = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { none: {} } },
  });
  const v1Superseded = await prisma.evaluation.count({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false, regrades: { some: {} } },
  });
  const expertCount = await prisma.expertEvaluation.count({ where: { isDemo: false } });
  const v2Count = await prisma.evaluation.count({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
  });
  const v3Count = await prisma.evaluation.count({ where: { researchVersion: 'V3' } });

  console.log('\nPreservation Audit:');
  console.log(`- Active Official V1 Evaluations:   ${v1Active} (Target: 315)`);
  console.log(`- Superseded Historical V1 Records: ${v1Superseded} (Target: 21)`);
  console.log(`- Independent Expert Evaluations:   ${expertCount} (Target: 105)`);
  console.log(`- Official V2 Evaluations:          ${v2Count} (Target: 315)`);
  console.log(`- Official V3 Evaluations:          ${v3Count} (Target: 0)`);

  if (v1Active !== 315 || v1Superseded !== 21 || expertCount !== 105 || v2Count !== 315 || v3Count !== 0) {
    throw new Error('Preservation audit failed! Historical evaluation counts modified.');
  }

  console.log('\n================================================================================');
  console.log('       OFFICIAL V3 RUBRIC & AGENT VERSION SEEDED SUCCESSFULLY                   ');
  console.log('================================================================================\n');
}

main()
  .catch((err) => {
    console.error('Error seeding official V3 rubric:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
