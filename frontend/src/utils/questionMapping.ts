/**
 * Verified historical mapping between current Test 1 question codes and
 * the original preliminary Attorney Draft Questionnaire numbers.
 *
 * During legal revision (archiving non-commercial/penal items), Test 1 questions
 * were consolidated and shifted:
 * - Current TEST1-Q06 (Universal Partnership: All Present Property - Hidilyn & Vico)
 *   corresponds to Attorney Draft Questionnaire #8 (formerly TEST1-Q08 / PHASE1-SET1-Q08).
 * - Current TEST1-Q08 (Particular Partnership - Single Parcel Development)
 *   corresponds to Attorney Draft Questionnaire #11 (formerly TEST2-Q01 / TEST2-Q11).
 */

export interface QuestionHistoricalMapping {
  attorneyDraftNumber: number;
  attorneyDraftCode: string;
  legacySeedCode: string;
  topicSummary: string;
}

export const HISTORICAL_QUESTION_MAPPINGS: Record<string, QuestionHistoricalMapping> = {
  'TEST1-Q01': {
    attorneyDraftNumber: 1,
    attorneyDraftCode: 'TEST1-Q01',
    legacySeedCode: 'PHASE1-SET1-Q01',
    topicSummary: 'Partnership Formation: Lending Agreement vs. Capital Contribution',
  },
  'TEST1-Q02': {
    attorneyDraftNumber: 2,
    attorneyDraftCode: 'TEST1-Q02',
    legacySeedCode: 'PHASE1-SET1-Q02',
    topicSummary: 'Co-Ownership vs. Partnership: Sharing Payments from Inherited Land',
  },
  'TEST1-Q03': {
    attorneyDraftNumber: 3,
    attorneyDraftCode: 'TEST1-Q03',
    legacySeedCode: 'PHASE1-SET1-Q03',
    topicSummary: 'Secret Articles of Partnership: Lack of Juridical Personality',
  },
  'TEST1-Q04': {
    attorneyDraftNumber: 5,
    attorneyDraftCode: 'TEST1-Q05',
    legacySeedCode: 'PHASE1-SET1-Q05',
    topicSummary: 'Delectus Personae: Transfer of Partnership Interest',
  },
  'TEST1-Q05': {
    attorneyDraftNumber: 6,
    attorneyDraftCode: 'TEST1-Q06',
    legacySeedCode: 'PHASE1-SET1-Q06',
    topicSummary: 'Mutual Agency: Authority of Partner in Ordinary Course of Business',
  },
  'TEST1-Q06': {
    attorneyDraftNumber: 8,
    attorneyDraftCode: 'TEST1-Q08',
    legacySeedCode: 'PHASE1-SET1-Q08',
    topicSummary: 'Universal Partnership of All Present Property (Hidilyn & Vico)',
  },
  'TEST1-Q07': {
    attorneyDraftNumber: 10,
    attorneyDraftCode: 'TEST1-Q10',
    legacySeedCode: 'PHASE1-SET1-Q10',
    topicSummary: 'Universal Partnership: Profits vs. All Present Property Presumption',
  },
  'TEST1-Q08': {
    attorneyDraftNumber: 11,
    attorneyDraftCode: 'TEST2-Q01',
    legacySeedCode: 'TEST2-Q11',
    topicSummary: 'Particular Partnership: Development of a Single Parcel of Land',
  },
  'TEST1-Q09': {
    attorneyDraftNumber: 12,
    attorneyDraftCode: 'TEST2-Q02',
    legacySeedCode: 'TEST2-Q12',
    topicSummary: 'Separate Juridical Personality of Partnership',
  },
  'TEST1-Q10': {
    attorneyDraftNumber: 15,
    attorneyDraftCode: 'TEST2-Q05',
    legacySeedCode: 'TEST2-Q15',
    topicSummary: 'Limited Partnership: General Partner Contravening Certificate',
  },
  'TEST1-Q11': {
    attorneyDraftNumber: 17,
    attorneyDraftCode: 'TEST2-Q07',
    legacySeedCode: 'TEST2-Q17',
    topicSummary: 'Industrial Partner Engaging in Separate Business: Remedies',
  },
  'TEST1-Q12': {
    attorneyDraftNumber: 18,
    attorneyDraftCode: 'TEST2-Q08',
    legacySeedCode: 'TEST2-Q18',
    topicSummary: 'Restriction on Managing Partner Authority: Third Party with Knowledge',
  },
  'TEST1-Q13': {
    attorneyDraftNumber: 19,
    attorneyDraftCode: 'TEST2-Q09',
    legacySeedCode: 'TEST2-Q19',
    topicSummary: 'Partner Liability for Damages Caused by Fault / Negligence',
  },
  'TEST1-Q14': {
    attorneyDraftNumber: 20,
    attorneyDraftCode: 'TEST2-Q10',
    legacySeedCode: 'TEST2-Q20',
    topicSummary: 'Partnership by Estoppel: Liability of Apparent Partner',
  },
  'TEST1-Q15': {
    attorneyDraftNumber: 21,
    attorneyDraftCode: 'TEST3-Q01',
    legacySeedCode: 'TEST3-Q21',
    topicSummary: 'Mutual Agency: Undisclosed Internal Credit Restriction',
  },
};

export function getHistoricalQuestionMapping(code: string): QuestionHistoricalMapping | undefined {
  return HISTORICAL_QUESTION_MAPPINGS[code];
}
