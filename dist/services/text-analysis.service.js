"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TextAnalysisService = void 0;
class TextAnalysisService {
    static LEGAL_LEXICON = [
        'partnership', 'partner', 'partners', 'common fund', 'contribution',
        'money property or industry', 'profit', 'profits', 'losses', 'profit sharing',
        'division of profits', 'mutual agency', 'juridical personality', 'separate juridical personality',
        'co-ownership', 'co-owners', 'delectus personae', 'partnership interest',
        'immovable property', 'public instrument', 'inventory', 'signed inventory',
        'universal partnership', 'universal partnership of all present property',
        'universal partnership of profits', 'usufruct', 'act of administration',
        'ordinary course of business', 'management authority', 'spouses',
        'prohibition against donations', 'mutuum', 'loan agreement', 'capital contribution',
        'sub-partner', 'assignee', 'transferee', 'de facto partnership', 'de jure partnership',
        'article 1767', 'article 1769', 'article 1771', 'article 1773', 'article 1775',
        'article 1778', 'article 1779', 'article 1780', 'article 1781', 'article 1782',
        'article 1804', 'article 1813', 'article 1818', 'civil code', 'family code',
        'doctrine', 'jurisprudence', 'contract of partnership', 'santiago v. garcia',
        'jarantilla', 'mendoza v. paule'
    ];
    /**
     * Performs lexical analysis on student essay response.
     * Receives:
     *  - text: The original, uncorrected student answer.
     *  - questionSnapshot (optional): The exam question containing statutory elements and concept variations.
     * Produces:
     *  - Structured lexical evidence: word/sentence counts, legal term frequencies, character offsets/spans,
     *    detected elements, and wording variations.
     *  - Preserves original answer. Distinguishes lexical detection from proof of legal correctness.
     */
    static analyzeLexical(text, questionSnapshot) {
        const trimmed = (text || '').trim();
        if (!trimmed) {
            return {
                wordCount: 0,
                characterCount: 0,
                sentenceCount: 0,
                averageSentenceLength: 0,
                legalTermCount: 0,
                uniqueLegalTerms: [],
                vocabularyRichness: 0,
                method: 'REGEX_WORD_BOUNDARY_MULTI_TOKEN_MATCHING',
                isCorrectnessProof: false,
                notes: 'Empty submission. No lexical terms or syntactic structures detected.',
                identifiedTerms: [],
                detectedRequiredElements: [],
                missingRequiredElements: questionSnapshot ? safeParseJson(questionSnapshot.statutoryElements, []) : [],
                wordingVariationsFound: [],
            };
        }
        const words = trimmed.split(/\s+/).filter((w) => w.length > 0);
        const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0);
        const lowerText = trimmed.toLowerCase();
        // 1. Identify legal terms from domain lexicon
        const termOccurrences = [];
        const matchedTerms = [];
        for (const term of this.LEGAL_LEXICON) {
            const regex = new RegExp(`\\b${term.replace(/\s+/g, '\\s+')}\\b`, 'gi');
            let match;
            const spans = [];
            while ((match = regex.exec(trimmed)) !== null) {
                spans.push({
                    start: match.index,
                    end: match.index + match[0].length,
                    text: match[0],
                });
            }
            if (spans.length > 0) {
                matchedTerms.push(term);
                termOccurrences.push({
                    term,
                    count: spans.length,
                    spans,
                });
            }
        }
        const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^\w]/g, '')));
        // 2. Question-Specific Element & Variation Detection (if questionSnapshot provided)
        const detectedRequiredElements = [];
        const missingRequiredElements = [];
        const wordingVariationsFound = [];
        if (questionSnapshot) {
            const rawElements = Array.isArray(questionSnapshot.statutoryElements)
                ? questionSnapshot.statutoryElements
                : typeof questionSnapshot.statutoryElements === 'string'
                    ? safeParseJson(questionSnapshot.statutoryElements, [])
                    : [];
            const variations = Array.isArray(questionSnapshot.conceptVariations)
                ? questionSnapshot.conceptVariations
                : typeof questionSnapshot.conceptVariations === 'string'
                    ? safeParseJson(questionSnapshot.conceptVariations, [])
                    : [];
            for (const elem of rawElements) {
                const elemWords = elem.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter((w) => w.length > 3);
                let foundSpan = '';
                let matchedConcept = '';
                for (const w of elemWords) {
                    const wRegex = new RegExp(`\\b${w}\\b`, 'i');
                    const m = trimmed.match(wRegex);
                    if (m) {
                        foundSpan = m[0];
                        matchedConcept = w;
                        break;
                    }
                }
                if (foundSpan) {
                    detectedRequiredElements.push({
                        element: elem,
                        matchedConcept,
                        span: foundSpan,
                    });
                }
                else {
                    missingRequiredElements.push(elem);
                }
            }
            for (const variation of variations) {
                const vRegex = new RegExp(`\\b${variation.toLowerCase().replace(/\s+/g, '\\s+')}\\b`, 'i');
                const vMatch = trimmed.match(vRegex);
                if (vMatch) {
                    wordingVariationsFound.push({
                        standardConcept: variation,
                        studentVariant: vMatch[0],
                    });
                }
            }
        }
        return {
            wordCount: words.length,
            characterCount: trimmed.length,
            sentenceCount: Math.max(1, sentences.length),
            averageSentenceLength: Math.round((words.length / Math.max(1, sentences.length)) * 10) / 10,
            legalTermCount: termOccurrences.reduce((sum, t) => sum + t.count, 0),
            uniqueLegalTerms: matchedTerms,
            vocabularyRichness: Math.round((uniqueWords.size / Math.max(1, words.length)) * 100) / 100,
            method: 'REGEX_WORD_BOUNDARY_MULTI_TOKEN_MATCHING',
            isCorrectnessProof: false,
            notes: 'Lexical analysis detects terminology presence, density, and spans. Term presence does not establish substantive legal correctness.',
            identifiedTerms: termOccurrences,
            detectedRequiredElements,
            missingRequiredElements,
            wordingVariationsFound,
        };
    }
    /**
     * Performs semantic feature analysis against question reference elements with calibrated conceptual strictness.
     * - STRICT: High conceptual completeness requiring precise legal meaning and material conditions
     * - STANDARD: Substantially correct legal meaning recognizing reasonable legal paraphrases and synonyms
     * - LENIENT: Broad conceptual understanding recognizing contextually valid legal reasoning
     */
    static analyzeSemantic(text, questionSnapshot, accuracyLevel = 'STANDARD') {
        const trimmed = (text || '').trim();
        const lower = trimmed.toLowerCase();
        const rawElements = Array.isArray(questionSnapshot?.statutoryElements)
            ? questionSnapshot.statutoryElements
            : typeof questionSnapshot?.statutoryElements === 'string'
                ? safeParseJson(questionSnapshot.statutoryElements, [])
                : [];
        if (!trimmed) {
            return {
                elementsIdentified: [],
                missingElements: rawElements,
                hasDirectStance: false,
                hasDoctrinalGrounding: false,
                hasFactSynthesis: false,
                hasExplicitConclusion: false,
                syllogismStructureScore: 0,
                legalProposition: 'None (Empty submission)',
                evidenceSpans: [],
                alignmentWithElements: rawElements.map((e) => ({ element: e, status: 'MISSING', reasoning: 'Submission is empty.' })),
                contradictionsOrUnsupportedClaims: [],
                missingReasoning: ['Missing direct legal stance', 'Missing statutory rule', 'Missing factual application', 'Missing conclusion'],
                method: 'CONCEPT_EQUIVALENCE_CLUSTER_AND_SYLLOGISM_PARSER',
                isCorrectnessProof: false,
                notes: 'Empty submission. No substantive legal propositions identified.',
            };
        }
        // Semantic Concept Equivalence Mappings for Philippine Commercial Law
        const conceptSemanticMatchers = [
            {
                conceptKey: /consent|delectus\s*personae|admission/i,
                equivalentPhrases: [
                    /\b(consent\s+of\s+all|unanimous\s+consent|agreement\s+of\s+(all\s+)?partners|did\s+not\s+agree\s+to\s+(his|her|their)?\s*admission|cannot\s+(automatically\s+)?join\s+without\s+(the\s+)?consent|cannot\s+be\s+admitted\s+without\s+all|delectus\s*personae)\b/i,
                    /\b(other\s+partners\s+did\s+not\s+agree|no\s+agreement\s+to\s+admit|partners\s+must\s+all\s+consent)\b/i,
                ],
                strictConditions: [/\b(all\s+partners|unanimous|every\s+partner|consent|agree)\b/i],
            },
            {
                conceptKey: /inventory/i,
                equivalentPhrases: [
                    /\b(inventory\s+(of\s+immovables?|is\s+required|was\s+not\s+made)|signed\s+inventory|inventory\s+attached|without\s+an\s+inventory|no\s+inventory\s+was\s+(made|signed|attached))\b/i,
                ],
                strictConditions: [/\b(inventory)\b/i],
            },
            {
                conceptKey: /public\s*instrument|public\s*document|notarized/i,
                equivalentPhrases: [
                    /\b(public\s+instrument|public\s+document|notarized\s+contract|before\s+a\s+notary(\s+public)?|executed\s+in\s+a\s+public\s+instrument)\b/i,
                ],
                strictConditions: [/\b(public\s+instrument|notary|notarized)\b/i],
            },
            {
                conceptKey: /loan|lending|mutuum|interest|profit\s*sharing/i,
                equivalentPhrases: [
                    /\b(loan\s+(agreement)?|creditor|lender|fixed\s+monthly\s+(interest|return)|not\s+a\s+partner|no\s+intent\s+to\s+form\s+partnership|debtor|mutuum|article\s*1769)\b/i,
                    /\b(merely\s+(lent|a\s+loan)|fixed\s+interest\s+payment|share\s+in\s+profits\s+as\s+interest)\b/i,
                ],
            },
            {
                conceptKey: /spouses|prohibition|donation|husband\s+and\s+wife/i,
                equivalentPhrases: [
                    /\b(spouses\s+cannot\s+(form|enter)|prohibition\s+against\s+donations|husband\s+and\s+wife|universal\s+partnership\s+is\s+prohibited|article\s*1782|article\s*87|family\s+code)\b/i,
                    /\b(married\s+to\s+each\s+other|cannot\s+validly\s+create|indirect\s+donation)\b/i,
                ],
            },
            {
                conceptKey: /mutual\s*agency|ordinary\s*course|authority/i,
                equivalentPhrases: [
                    /\b(mutual\s*agency|ordinary\s+course\s+of\s+business|act\s+of\s+administration|bind(ing)?\s+the\s+partnership|authority\s+to\s+act|article\s*1818)\b/i,
                    /\b(partner\s+is\s+an\s+agent|carried\s+on\s+in\s+the\s+usual\s+way|apparent\s+authority)\b/i,
                ],
            },
        ];
        const elementsIdentified = [];
        const missingElements = [];
        const alignmentWithElements = [];
        for (const elem of rawElements) {
            const elemLower = elem.toLowerCase();
            let isConceptMatched = false;
            let handledByDomainMatcher = false;
            let matchingSpan = '';
            for (const matcher of conceptSemanticMatchers) {
                if (matcher.conceptKey.test(elemLower)) {
                    handledByDomainMatcher = true;
                    for (const p of matcher.equivalentPhrases) {
                        const match = trimmed.match(p);
                        if (match) {
                            matchingSpan = match[0];
                            if (accuracyLevel === 'STRICT' && matcher.strictConditions) {
                                isConceptMatched = matcher.strictConditions.every((sc) => sc.test(lower));
                            }
                            else {
                                isConceptMatched = true;
                            }
                            break;
                        }
                    }
                    break;
                }
            }
            if (!handledByDomainMatcher && !isConceptMatched) {
                const stopWords = new Set([
                    'article', 'under', 'philippine', 'civil', 'code', 'law', 'shall', 'must', 'with',
                    'from', 'that', 'this', 'these', 'those', 'requirement', 'attached', 'between',
                    'against', 'parties', 'party', 'their', 'there'
                ]);
                const conceptWords = elemLower
                    .replace(/[^\w\s]/g, '')
                    .split(/\s+/)
                    .filter((w) => w.length > 3 && !stopWords.has(w));
                if (conceptWords.length > 0) {
                    if (accuracyLevel === 'STRICT') {
                        isConceptMatched = conceptWords.every((w) => lower.includes(w));
                    }
                    else if (accuracyLevel === 'STANDARD') {
                        const matchedCount = conceptWords.filter((w) => lower.includes(w)).length;
                        isConceptMatched = matchedCount >= Math.min(2, conceptWords.length);
                    }
                    else {
                        isConceptMatched = conceptWords.some((w) => lower.includes(w));
                    }
                    if (isConceptMatched) {
                        const firstMatched = conceptWords.find((w) => lower.includes(w));
                        matchingSpan = firstMatched || '';
                    }
                }
                else {
                    isConceptMatched = lower.includes(elemLower);
                    if (isConceptMatched)
                        matchingSpan = elemLower;
                }
            }
            if (isConceptMatched) {
                elementsIdentified.push(elem);
                alignmentWithElements.push({
                    element: elem,
                    status: 'FULL',
                    evidenceSpan: matchingSpan || undefined,
                    reasoning: 'Substantive concept articulated and matched under calibrated accuracy.',
                });
            }
            else {
                missingElements.push(elem);
                alignmentWithElements.push({
                    element: elem,
                    status: 'MISSING',
                    reasoning: 'Required statutory concept absent or insufficiently articulated.',
                });
            }
        }
        // 3. Legal Syllogism Analysis
        const hasDirectStance = /\b((a|b|c|d|alyssa|bam|charlie|aira|camille|mikee|gretchen|erwan|kiefer|atom|ej|pia|scottie|hidilyn|vico|kathryn|alden|brent|mika|the parties|the partners|the spouses|the heirs|the co-owners)\s+(did not form|formed|did not create|created|cannot validly form|cannot enter into|are partners|are not partners|remain co-owners|remained co-owners|is not a partner|is a partner|had authority|did not have authority|can bind|cannot bind|is void|is valid|is not valid|is correct|is not correct|cannot compel|can compel|is within (his|her|their) rights|has no right|has no legal right))\b/i.test(lower) ||
            (/^(answer\s*:|\s*)/i.test(trimmed) && /^(yes|no)\b/i.test(lower.replace(/^answer\s*:\s*/i, '').trim())) ||
            /\b(no partnership was created|a partnership was formed|no partnership was formed|did not become a partner|had authority to bind|is not valid|is void ab initio|created a universal partnership|constitutes a universal partnership|remained co-owners|cannot compel|has no legal right|has no right to compel|within (his|her|their) rights to reject)\b/i.test(lower);
        const hasDoctrinalGrounding = /\b(article\s*\d+|art\.?\s*\d+|civil code|family code|jurisprudence|doctrine|requisites|elements|under\s+philippine\s+law|santiago v\. garcia|jarantilla|mendoza v\. paule|delectus personae)\b/i.test(lower);
        const hasFactSynthesis = /\b(in\s+this\s+(case|scenario|problem|matter|situation)|in\s+the\s+(case\s+at\s+bar|instant\s+case|given\s+facts|present\s+case)|here|herein|the\s+facts\s+(show|indicate|reveal)|under\s+the\s+facts|applying\s+the|because\s+[a-z]+|since\s+[a-z]+|alyssa|bam|bianca|carlos|aira|camille|mikee|gretchen|erwan|kiefer|atom|ej|pia|scottie|hidilyn|vico|kathryn|alden|brent|mika|loan|lender|creditor|advance|advancing|₱|pesos?|interest|share\s+(in\s+)?losses|management|agreed\s+to\s+divide|fixed\s+monthly\s+interest|parking\s+area|secret\s+articles|equipment\s+lease|residential\s+lots|titled\s+parcel)\b/i.test(lower);
        const hasExplicitConclusion = /\b(therefore|in\s+conclusion|consequently|thus|hence|in\s+sum|as\s+a\s+result|accordingly|in\s+fine|ultimately)\b/i.test(lower) ||
            /\b((did\s+not\s+(form|create)|remained\s+co-owners|did\s+not\s+become\s+a\s+partner|validly\s+bound|was\s+bound|was\s+not\s+bound|is\s+liable|is\s+not\s+liable|had\s+authority|had\s+no\s+authority|may\s+form\s+a\s+particular\s+partnership|created\s+a\s+universal\s+partnership|no\s+partnership\s+arose|authorized\s+under\s+the\s+civil\s+code)[^.\n]*[.!?]?\s*)$/i.test(lower.trim());
        let syllogismScore = 0;
        if (hasDirectStance)
            syllogismScore += 2.5;
        if (hasDoctrinalGrounding)
            syllogismScore += 2.5;
        if (hasFactSynthesis)
            syllogismScore += 2.5;
        if (hasExplicitConclusion)
            syllogismScore += 2.5;
        // 4. Evidence Spans Extraction
        const evidenceSpans = [];
        const stanceMatch = trimmed.match(/\b(no partnership was (created|formed)|a partnership was (created|formed)|is not a partner|is a partner|cannot validly form|remained co-owners|is void|is valid)\b/i);
        if (stanceMatch)
            evidenceSpans.push({ category: 'STANCE', span: stanceMatch[0] });
        const doctrineMatch = trimmed.match(/\b(article\s*\d+|civil code|family code|doctrine of delectus personae|jarantilla)\b/i);
        if (doctrineMatch)
            evidenceSpans.push({ category: 'DOCTRINE', span: doctrineMatch[0] });
        const appMatch = trimmed.match(/\b(in this case|the facts show|here,?|because [^\.]+)/i);
        if (appMatch)
            evidenceSpans.push({ category: 'APPLICATION', span: appMatch[0] });
        let conclSpan = '';
        const conclMatch = trimmed.match(/\b((therefore|thus|hence|in conclusion|consequently|accordingly|in sum),?[^\.]+)/i);
        if (conclMatch) {
            conclSpan = conclMatch[0];
        }
        else if (hasExplicitConclusion) {
            const sentences = trimmed.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
            if (sentences.length > 0) {
                conclSpan = sentences[sentences.length - 1];
            }
        }
        if (conclSpan)
            evidenceSpans.push({ category: 'CONCLUSION', span: conclSpan });
        // 5. Detect Contradictions & Missing Reasoning (REF-01: Proposition-Level Polarity & Negation-Aware Contradiction Engine)
        const contradictionsOrUnsupportedClaims = [];
        const missingReasoning = [];
        if (!hasDirectStance)
            missingReasoning.push('Missing explicit legal stance resolving the call of the question.');
        if (!hasDoctrinalGrounding)
            missingReasoning.push('Missing legal authority or statutory article grounding.');
        if (!hasFactSynthesis)
            missingReasoning.push('Missing factual application connecting case facts to legal elements.');
        if (!hasExplicitConclusion)
            missingReasoning.push('Missing definitive conclusion.');
        // REF-01: Syntactic sentence and clause analysis to distinguish affirmative errors from correct refutations
        const sentences = trimmed.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
        const isPropositionRefutedOrNegated = (sentence, prohibitedPattern) => {
            // 1. Refutation markers directed at opposing claims or erroneous contentions
            if (/\b(is incorrect|incorrect to (claim|state|argue)|is unmeritorious|has no merit|is untenable|must fail|cannot be sustained|does not hold|is rejected|unfounded|baseless)\b/i.test(sentence)) {
                return true;
            }
            // 2. Clause-level negative polarity and refutational verbs
            if (/\b(does not|did not|do not|never|cannot|neither|nor|without|fails? to|does not of itself|not of itself|not automatically|cannot demand|not entitled|not liable|not bound|no partnership|not formed|did not form|not a partner|never became)\b/i.test(sentence)) {
                if (!prohibitedPattern.source.includes('no separate existence') && !prohibitedPattern.source.includes('no partnership liability')) {
                    return true;
                }
                if (/\b(does not erase|not true that|incorrect that|wrong that|unmeritorious to claim)\b/i.test(sentence)) {
                    return true;
                }
            }
            // 3. Categorical refutational opening
            if (/^\s*(?:no[,.]|hence,?\s*no\b|thus,?\s*no\b|therefore,?\s*no\b|consequently,?\s*no\b)/i.test(sentence)) {
                if (/\b(no partnership|not formed|did not form|not a partner|never became|not liable|not bound)\b/i.test(sentence)) {
                    return true;
                }
            }
            return false;
        };
        // Helper: Checks if any sentence in the submission asserts the prohibited proposition affirmatively
        const hasAffirmativeContradiction = (subjRegex, predRegex) => {
            if (!subjRegex.test(lower) || !predRegex.test(lower))
                return false;
            return sentences.some((s) => subjRegex.test(s) && predRegex.test(s) && !isPropositionRefutedOrNegated(s, predRegex));
        };
        // Contradiction checks against RA 386 statutory ground truth
        if (hasAffirmativeContradiction(/\b(contributes? money to finance|lending money|loan|advance|financial accommodation)\b/i, /\b(automatically becomes a partner|became partnership capital|is a general partner|created a partnership|makes?.*a partner)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1767 & 1769: Creditor advancing money or extending loans does not automatically become a partner.');
        }
        if (hasAffirmativeContradiction(/\b(co-owners?|inherited (the )?land|leasing (their )?inherited)\b/i, /\b(establishes a partnership|partnership was formed|creates a partnership|engaged in a commercial business.*partnership)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1769(2): Co-ownership or sharing gross returns does not of itself establish a partnership.');
        }
        if (/\b(partnership had no separate existence|sole proprietors|no separate legal existence|only the individual partners could be treated as parties)\b/i.test(lower)) {
            const pred1768 = /\b(partnership had no separate existence|sole proprietors|no separate legal existence|only the individual partners could be treated as parties)\b/i;
            const affirmative1768 = sentences.some((s) => pred1768.test(s) && !isPropositionRefutedOrNegated(s, pred1768));
            if (affirmative1768) {
                contradictionsOrUnsupportedClaims.push('Contradicts Article 1768: The partnership has a juridical personality separate and distinct from each of the partners, which is not erased by individual partner acts.');
            }
        }
        if (hasAffirmativeContradiction(/\b(secret articles|internal secrecy|kept secret)\b/i, /\b(has a separate juridical personality|acquire separate legal personality|independent juridical person)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1775: Associations whose articles are kept secret among members have no separate juridical personality.');
        }
        if (hasAffirmativeContradiction(/\b(transferred(\s+\w+)?\s+(whole|entire)?\s*(partnership\s+)?interest|conveyance(\s+of)?(\s+\w+)?\s*interest)\b/i, /\b(became a partner|stepped into .* shoes|succeeded to all partnership rights|right to manage)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1804 & 1813: Transfer of interest entitles assignee only to profits, not to become a partner or manage without consent of all partners.');
        }
        if (hasAffirmativeContradiction(/\b(immovable property|real property|land|titled parcel)\b/i, /\b(valid without public instrument|valid without inventory|does not require.*inventory|inventory is not required|partnership is valid)\b/i) && !/\bvoid\b/i.test(lower)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1773: Partnership is void if inventory of immovable property is not attached to public instrument.');
        }
        if (hasAffirmativeContradiction(/\b(spouses|husband and wife)\b/i, /\b(validly form(ed)? a universal partnership|universal partnership is valid)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1782: Spouses are legally prohibited from forming a universal partnership.');
        }
        if (hasAffirmativeContradiction(/\b(immovables?|houses?|buildings?)\b/i, /\b(can never be contributed|cannot be contributed|restricted solely to future|prohibited from being contributed)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1778 & 1779: Immovables and present property may validly be contributed to a universal partnership of all present property.');
        }
        if (hasAffirmativeContradiction(/\b(without specification|nature is not specified|silent as to its nature|without specifying)\b/i, /\b(all present property|presumed to be all present property)\b/i) && !/\b(not of all present property|not all present property|only a universal partnership of profits|presumed.*profits)\b/i.test(lower)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1781: Articles of universal partnership without specification of nature constitute only a universal partnership of profits.');
        }
        if (hasAffirmativeContradiction(/\b(warehouse and delivery vans|delivery vans)\b/i, /\b(ownership.*automatically transfers|vans automatically transfers to the partnership as common property)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1780 & 1781: In a universal partnership of profits, ownership of movable or immovable property does not pass to the partnership.');
        }
        if (hasAffirmativeContradiction(/\bindustrial partner\b/i, /\b(may engage|can engage|freely engage|allowed to engage|outside business hours|different business|free to operate|spare time)\b/i) && !/\bexpressly permitted|express permission\b/i.test(lower)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1789: An industrial partner cannot engage in any business for himself unless the partnership expressly permits him to do so.');
        }
        if (hasAffirmativeContradiction(/\b(managing partner|collects?|carlos)\b/i, /\b(apply (the )?entire.*(to his personal credit|to personal credit)|personal credit alone|partnership credit entirely unpaid)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1792: Sum received by managing partner must be applied to the two credits in proportion to their amounts.');
        }
        if (hasAffirmativeContradiction(/\b(industrial partner)\b/i, /\b(shares? in losses|liable for losses|bear losses)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1797: An industrial partner shall not be liable for losses.');
        }
        if (hasAffirmativeContradiction(/\b(general partner|limited partnership|sole general partner)\b/i, /\b(has authority to dispose|validly conveyed|can act in contravention|without consent of.*limited partners|without.*b['’]s consent|does not need.*consent|exclusive management control|plenary authority to manage and dispose|authority to sell the commercial lot|dispose of all partnership assets|consent applies only to the admission)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1850: General partner has no authority to do any act in contravention of the certificate without written consent or ratification of all limited partners.');
        }
        if (hasAffirmativeContradiction(/\b(third party|buyer|d\b)\b/i, /\b(knew of the restriction|had knowledge|with knowledge)\b.*(partnership was bound|partnership is bound|firm is bound|validly bound)/i) || hasAffirmativeContradiction(/\b(apparent authority|unrestricted power|internal price restrictions)\b/i, /\b(cannot defeat a completed commercial sale|partnership was bound by a[’']s sale|bound by a[’']s sale)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1818: An act of a partner does not bind the partnership where the third person has knowledge of the lack of authority.');
        }
        if (hasAffirmativeContradiction(/\b(equipment lease|lease contract|unanimous consent)\b/i, /\b(null and void as against the partnership|unanimous consent for all major commercial obligations|had no authority to bind the partnership to the equipment lease)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1818 & Mendoza v. Paule: Unanimous consent is not required for ordinary acts of administration in the usual course of business.');
        }
        if (hasAffirmativeContradiction(/\b(single parcel|single isolated construction|particular partnership)\b/i, /\b(cannot constitute a particular partnership|requires a continuous series|not a partnership)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1783: A single specific undertaking or project may validly constitute the object of a particular partnership.');
        }
        if (hasAffirmativeContradiction(/\b(fortuitous event|offset(ting)? .* profits|industry .* offset|offset.*damages|compensate.*profits)\b/i, /\b(not liable|cannot be held liable|automatically offset)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1794: Partner responsible for damages through fault cannot compensate them with profits and benefits earned through his industry.');
        }
        if (hasAffirmativeContradiction(/\b(registration with the sec|sec registration|formally organized|registered with the sec)\b/i, /\b(no partnership liability|cannot be liable as a partner by estoppel)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1825: Formal registration is not required to hold an apparent partner liable by estoppel.');
        }
        if (hasAffirmativeContradiction(/\b(internal credit limit|exceeded the credit limit|internal restriction|private matters? between partners)\b/i, /\b(purely a's personal obligation|not bound|no liability attaching to the partnership|contract did not bind)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Article 1818: Acts within the usual course of business bind the partnership unless the third person had notice of the internal restriction.');
        }
        if (hasAffirmativeContradiction(/\b(loss(es)?)\b/i, /\b(sharing losses (negates|disproves|prevents) partnership)\b/i)) {
            contradictionsOrUnsupportedClaims.push('Contradicts Jarantilla doctrine: Agreement to share losses is consistent with partnership intent.');
        }
        const legalProposition = hasDirectStance
            ? `Student expresses categorical position: "${stanceMatch ? stanceMatch[0] : 'Identified stance'}" with syllogism structure score ${syllogismScore}/10.`
            : 'Ambiguous or non-categorical response without clear legal stance.';
        return {
            elementsIdentified,
            missingElements,
            hasDirectStance,
            hasDoctrinalGrounding,
            hasFactSynthesis,
            hasExplicitConclusion,
            syllogismStructureScore: Math.min(10, syllogismScore),
            legalProposition,
            evidenceSpans,
            alignmentWithElements,
            contradictionsOrUnsupportedClaims,
            missingReasoning,
            method: 'CONCEPT_EQUIVALENCE_CLUSTER_AND_SYLLOGISM_PARSER',
            isCorrectnessProof: false,
            notes: 'Semantic feature analysis assesses conceptual completeness and propositional structure; full score determination is governed by the controlling ARAC rubric.',
        };
    }
}
exports.TextAnalysisService = TextAnalysisService;
function safeParseJson(str, fallback) {
    if (!str)
        return fallback;
    if (typeof str === 'object')
        return str;
    try {
        return JSON.parse(str);
    }
    catch {
        return fallback;
    }
}
