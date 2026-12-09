"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const text_analysis_service_1 = require("./services/text-analysis.service");
const scoring_1 = require("./utils/scoring");
const ai_evaluator_service_1 = require("./services/ai-evaluator.service");
/**
 * End-to-End Test Suite for Lexify Lexical Analysis, Semantic Analysis,
 * and ARAC Integrated Scoring Pipeline.
 */
async function runTestSuite() {
    console.log('================================================================');
    console.log('⚖️  LEXIFY PIPELINE VERIFICATION: LEXICAL, SEMANTIC & SCORING');
    console.log('================================================================\n');
    let passed = 0;
    let failed = 0;
    function assert(condition, testName, details) {
        if (condition) {
            console.log(`✅ PASS: ${testName}`);
            if (details)
                console.log(`   └─ ${details}`);
            passed++;
        }
        else {
            console.error(`❌ FAIL: ${testName}`);
            if (details)
                console.error(`   └─ ${details}`);
            failed++;
        }
    }
    // Reference Benchmark Question Snapshot (Partnership Formation & Delectus Personae)
    const questionSnapshot = {
        code: 'COMM1-Q01',
        title: 'Partnership Formation & Delectus Personae',
        scenario: 'Alyssa and Bam entered into an oral contract to operate a bakery. Alyssa contributed ₱1,000,000 as capital. Bam contributed his industry and managed the shop. Net profits were divided equally. After one year, Alyssa sold her share to Charlie without Bam’s knowledge or consent. Charlie demanded that Bam admit him as a full partner. Can Charlie compel Bam to admit him as a partner?',
        modelAnswer: 'Answer:\nNo. Charlie cannot compel Bam to admit him as a partner.\n\nRule:\nUnder Article 1767 of the Civil Code, a partnership is based on mutual agency and the doctrine of delectus personae. Under Article 1804 and Article 1813, an assignee of a partner’s interest does not become a partner without the consent of all existing partners.\n\nApplication:\nHere, Alyssa transferred her interest to Charlie without Bam’s knowledge or consent. Under the doctrine of delectus personae, partnership is a personal relation requiring mutual trust. Bam never consented to Charlie’s admission.\n\nConclusion:\nTherefore, Charlie cannot compel Bam to admit him as a partner.',
        statutoryElements: [
            'Doctrine of delectus personae requires consent of all partners for admission',
            'Assignee of partner interest cannot become a partner without mutual consent (Art. 1804, 1813)',
            'Partnership is a fiduciary relation based on mutual trust',
        ],
        conceptVariations: [
            'delectus personae',
            'unanimous consent',
            'assignee of partnership interest',
            'mutual agency',
            'cannot compel admission',
        ],
    };
    // --------------------------------------------------------------------------
    // TEST 1: Lexical Analysis Structured Outputs & Non-Proof Contract
    // --------------------------------------------------------------------------
    console.log('--- TEST 1: Lexical Analysis Structure & Output Specification ---');
    const sampleStudentText = 'No, Charlie cannot compel Bam to admit him. Under Article 1767 and the doctrine of delectus personae, partnership requires mutual agency and common fund. Alyssa cannot simply transfer partnership interest without consent of all partners.';
    const lexResult = text_analysis_service_1.TextAnalysisService.analyzeLexical(sampleStudentText, questionSnapshot);
    assert(lexResult.wordCount > 20, 'Lexical word count calculated correctly', `Word count: ${lexResult.wordCount}`);
    assert(lexResult.sentenceCount >= 2, 'Lexical sentence count calculated correctly', `Sentences: ${lexResult.sentenceCount}`);
    assert(lexResult.legalTermCount >= 3, 'Recognized legal terms identified', `Found terms: ${lexResult.uniqueLegalTerms.join(', ')}`);
    assert(lexResult.isCorrectnessProof === false, 'Lexical analysis explicitly flagged as non-proof of legal correctness');
    assert(lexResult.method === 'REGEX_WORD_BOUNDARY_MULTI_TOKEN_MATCHING', 'Lexical analysis records execution method');
    assert(Array.isArray(lexResult.detectedRequiredElements), 'Question-specific detected elements produced');
    assert(Array.isArray(lexResult.identifiedTerms) && lexResult.identifiedTerms.length > 0, 'Lexical term spans and character offsets captured');
    // --------------------------------------------------------------------------
    // TEST 2: Semantic Analysis Structure & Alignment Specification
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 2: Semantic Analysis Structure & Proposition Specification ---');
    const semResult = text_analysis_service_1.TextAnalysisService.analyzeSemantic(sampleStudentText, questionSnapshot, 'STANDARD');
    assert(semResult.hasDirectStance === true, 'Semantic stance detected (Direct negative conclusion)');
    assert(semResult.hasDoctrinalGrounding === true, 'Semantic doctrinal grounding detected (Article citation & doctrine)');
    assert(semResult.syllogismStructureScore >= 5, 'Syllogism structure score calculated', `Score: ${semResult.syllogismStructureScore}/10`);
    assert(semResult.elementsIdentified.length > 0, 'Required legal elements conceptually identified', `Identified: ${semResult.elementsIdentified.length}`);
    assert(typeof semResult.legalProposition === 'string', 'Synthesized legal proposition extracted', `Proposition: ${semResult.legalProposition}`);
    assert(Array.isArray(semResult.alignmentWithElements), 'Structured element-by-element alignment produced');
    assert(semResult.isCorrectnessProof === false, 'Semantic analysis explicitly disclaims standalone proof of full credit');
    // --------------------------------------------------------------------------
    // TEST 3: Paraphrased Correct Answer (Wording Variations without exact keywords)
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 3: Semantic Recognition of Paraphrased Legal Meaning ---');
    const paraphrasedAnswer = 'Bam is entirely within his rights to reject Charlie. Under Philippine law, a business partnership is founded upon personal trust and mutual confidence. Because all partners must unanimously agree before any new associate joins the firm, one member cannot unilaterally impose an outside buyer upon the other. Thus, Charlie has no legal right to force his entry into the business.';
    const paraSem = text_analysis_service_1.TextAnalysisService.analyzeSemantic(paraphrasedAnswer, questionSnapshot, 'STANDARD');
    assert(paraSem.hasDirectStance === true, 'Paraphrase stance detected without literal "No"');
    assert(paraSem.elementsIdentified.length > 0, 'Paraphrased concept ("unanimously agree before any new associate joins") recognized as Delectus Personae');
    assert(paraSem.hasExplicitConclusion === true, 'Discourse conclusion marker detected ("Thus, Charlie has no legal right...")');
    // --------------------------------------------------------------------------
    // TEST 4: Keyword Stuffing with Contradictory / Defective Reasoning
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 4: Detection of Legal Terms Used in Contradictory Claims ---');
    const contradictoryAnswer = 'Yes, Charlie can compel Bam. Under Article 1767 of the Civil Code, partnership creates mutual agency, common fund, and separate juridical personality. Therefore, when spouses and partners agree, sharing losses negates partnership, and any partner can force admission without consent of other partners.';
    const contraLex = text_analysis_service_1.TextAnalysisService.analyzeLexical(contradictoryAnswer, questionSnapshot);
    const contraSem = text_analysis_service_1.TextAnalysisService.analyzeSemantic(contradictoryAnswer, questionSnapshot, 'STANDARD');
    assert(contraLex.legalTermCount >= 4, 'Lexical analyzer descriptively notes high legal term count', `Terms: ${contraLex.legalTermCount}`);
    assert((contraSem.contradictionsOrUnsupportedClaims?.length ?? 0) > 0, 'Semantic analyzer flags substantive legal contradictions', `Contradictions: ${contraSem.contradictionsOrUnsupportedClaims?.join('; ')}`);
    // --------------------------------------------------------------------------
    // TEST 5: Keyword Dump without Sentences or Predicates (Anti-Cheating Gate)
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 5: Raw Keyword Dump Gating ---');
    const keywordDump = 'partnership partner common fund delectus personae article 1767 civil code profit sharing mutual agency';
    const dumpLex = text_analysis_service_1.TextAnalysisService.analyzeLexical(keywordDump, questionSnapshot);
    const dumpSem = text_analysis_service_1.TextAnalysisService.analyzeSemantic(keywordDump, questionSnapshot, 'STANDARD');
    const isDumpGateTriggered = !dumpSem.hasDirectStance &&
        !dumpSem.hasFactSynthesis &&
        !dumpSem.hasExplicitConclusion &&
        keywordDump.split(/[.!?]+/).filter(Boolean).length <= 1 &&
        dumpLex.averageSentenceLength > 8;
    assert(isDumpGateTriggered, 'Keyword dump gate successfully detects list of buzzwords without legal reasoning');
    // --------------------------------------------------------------------------
    // TEST 6: Partial ARAC (Missing Application & Conclusion)
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 6: Partial ARAC Structure & Missing Reasoning Diagnostic ---');
    const partialAnswer = 'No. Under Article 1767, a partnership is based on delectus personae requiring consent of all partners.';
    const partialSem = text_analysis_service_1.TextAnalysisService.analyzeSemantic(partialAnswer, questionSnapshot, 'STANDARD');
    assert(partialSem.hasDirectStance === true, 'Direct stance preserved');
    assert(partialSem.hasDoctrinalGrounding === true, 'Rule grounding preserved');
    assert(partialSem.hasFactSynthesis === false, 'Correctly flags absence of factual application');
    assert(partialSem.hasExplicitConclusion === false, 'Correctly flags absence of explicit concluding sentence');
    assert(Boolean(partialSem.missingReasoning?.some((m) => m.includes('factual application'))), 'Diagnostic feedback accurately reports missing fact application');
    // --------------------------------------------------------------------------
    // TEST 7: Short But Substantively Valid Answer
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 7: Short But Valid Single-Paragraph ARAC Response ---');
    const shortValidAnswer = 'No. Under Article 1804 and the doctrine of delectus personae, a partnership requires unanimous partner consent. Here, Bam never agreed to admit Charlie as a partner. Therefore, Charlie cannot compel admission.';
    const shortSem = text_analysis_service_1.TextAnalysisService.analyzeSemantic(shortValidAnswer, questionSnapshot, 'STANDARD');
    assert(shortSem.hasDirectStance === true, 'Short answer contains stance');
    assert(shortSem.hasDoctrinalGrounding === true, 'Short answer contains doctrine');
    assert(shortSem.hasFactSynthesis === true, 'Short answer contains fact synthesis ("Here, Bam never agreed...")');
    assert(shortSem.hasExplicitConclusion === true, 'Short answer contains conclusion ("Therefore, Charlie cannot compel...")');
    assert(shortSem.syllogismStructureScore === 10, 'Full syllogism score (10/10) awarded to concise single-paragraph answer');
    // --------------------------------------------------------------------------
    // TEST 8: Non-Substantive Sanity Gate (Gibberish / Irrelevant Text)
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 8: Non-Substantive Sanity Gate ---');
    const gibberish = 'I love playing basketball and eating pizza with my friends on weekends.';
    const checkGibberish = (0, ai_evaluator_service_1.checkIsNonsubstantive)(gibberish, questionSnapshot);
    assert(checkGibberish.isNonsubstantive === true, 'Non-substantive filter flags irrelevant answer for 0 points');
    // --------------------------------------------------------------------------
    // TEST 9: Empty Submission Handling
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 9: Empty Submission Handling ---');
    const emptyLex = text_analysis_service_1.TextAnalysisService.analyzeLexical('', questionSnapshot);
    const emptySem = text_analysis_service_1.TextAnalysisService.analyzeSemantic('', questionSnapshot);
    assert(emptyLex.wordCount === 0 && emptyLex.legalTermCount === 0, 'Empty answer produces 0 lexical metrics without error');
    assert(emptySem.syllogismStructureScore === 0, 'Empty answer produces 0 syllogism score without error');
    assert(emptySem.missingElements.length === questionSnapshot.statutoryElements.length, 'Empty answer correctly lists all elements as missing');
    // --------------------------------------------------------------------------
    // TEST 10: Determinism / Consistency for Identical Inputs
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 10: Deterministic Scoring Consistency ---');
    const run1Lex = text_analysis_service_1.TextAnalysisService.analyzeLexical(sampleStudentText, questionSnapshot);
    const run2Lex = text_analysis_service_1.TextAnalysisService.analyzeLexical(sampleStudentText, questionSnapshot);
    const run1Sem = text_analysis_service_1.TextAnalysisService.analyzeSemantic(sampleStudentText, questionSnapshot);
    const run2Sem = text_analysis_service_1.TextAnalysisService.analyzeSemantic(sampleStudentText, questionSnapshot);
    assert(JSON.stringify(run1Lex) === JSON.stringify(run2Lex), 'Lexical analysis produces identical output across multiple executions');
    assert(JSON.stringify(run1Sem) === JSON.stringify(run2Sem), 'Semantic analysis produces identical output across multiple executions');
    // --------------------------------------------------------------------------
    // TEST 11: Unit Tests for Custom Rounding Rule & Boundary Cases
    // --------------------------------------------------------------------------
    console.log('\n--- TEST 11: Custom Rounding Rule & Boundary Case Unit Tests ---');
    // Formula: scoreOutOfFive = percentage * 0.05
    // Decimal portion <= 0.50 -> ROUND DOWN
    // Decimal portion > 0.50 -> ROUND UP
    // Case 1: Exactly 0.50 boundary -> ALWAYS round down
    assert((0, scoring_1.roundToCustomFivePoint)(2.50) === 2, 'Boundary: 2.50 rounds DOWN to 2');
    assert((0, scoring_1.roundToCustomFivePoint)(3.50) === 3, 'Boundary: 3.50 rounds DOWN to 3');
    assert((0, scoring_1.roundToCustomFivePoint)(4.50) === 4, 'Boundary: 4.50 rounds DOWN to 4');
    assert((0, scoring_1.percentageToCustomFivePoint)(50.0) === 2, 'Boundary: 50.0% (2.50) rounds DOWN to 2');
    assert((0, scoring_1.percentageToCustomFivePoint)(70.0) === 3, 'Boundary: 70.0% (3.50) rounds DOWN to 3');
    assert((0, scoring_1.percentageToCustomFivePoint)(90.0) === 4, 'Boundary: 90.0% (4.50) rounds DOWN to 4');
    // Case 2: Just above 0.50 boundary -> ROUND UP
    assert((0, scoring_1.roundToCustomFivePoint)(2.501) === 3, 'Boundary: 2.501 rounds UP to 3');
    assert((0, scoring_1.roundToCustomFivePoint)(2.51) === 3, 'Boundary: 2.51 rounds UP to 3');
    assert((0, scoring_1.roundToCustomFivePoint)(3.51) === 4, 'Boundary: 3.51 rounds UP to 4');
    assert((0, scoring_1.roundToCustomFivePoint)(4.51) === 5, 'Boundary: 4.51 rounds UP to 5');
    assert((0, scoring_1.percentageToCustomFivePoint)(50.2) === 3, 'Boundary: 50.2% (2.51) rounds UP to 3');
    assert((0, scoring_1.percentageToCustomFivePoint)(70.2) === 4, 'Boundary: 70.2% (3.51) rounds UP to 4');
    assert((0, scoring_1.percentageToCustomFivePoint)(90.2) === 5, 'Boundary: 90.2% (4.51) rounds UP to 5');
    // Case 3: Extreme boundaries
    assert((0, scoring_1.roundToCustomFivePoint)(0.0) === 0, 'Boundary: 0.00 rounds to 0');
    assert((0, scoring_1.roundToCustomFivePoint)(5.0) === 5, 'Boundary: 5.00 rounds to 5');
    assert((0, scoring_1.roundToCustomFivePoint)(0.49) === 0, 'Boundary: 0.49 rounds DOWN to 0');
    assert((0, scoring_1.roundToCustomFivePoint)(0.51) === 1, 'Boundary: 0.51 rounds UP to 1');
    // Case 4: 10-Question Exam Session Summation (/50)
    const sample10QuestionScores = [4.51, 3.50, 4.20, 2.51, 3.50, 5.00, 1.50, 4.51, 3.51, 2.50];
    // Expected rounded: 5 + 3 + 4 + 3 + 3 + 5 + 1 + 5 + 4 + 2 = 35
    const totalSessionScore = (0, scoring_1.calculateOverallWeightedScore)(sample10QuestionScores, true);
    assert(totalSessionScore === 35, 'Overall 10-question session score (/50) sums rounded integers correctly', `Sum: ${totalSessionScore}/50`);
    console.log('\n================================================================');
    console.log(`🏁 TEST SUITE COMPLETE: ${passed} PASSED | ${failed} FAILED`);
    console.log('================================================================');
    if (failed > 0) {
        process.exit(1);
    }
}
runTestSuite().catch((err) => {
    console.error('Unhandled error during test run:', err);
    process.exit(1);
});
