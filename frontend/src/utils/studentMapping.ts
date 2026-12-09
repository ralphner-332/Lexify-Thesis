/**
 * Canonical Anonymization Registry and Ordering for Research Participants
 *
 * Ground truth verified against:
 * 1. Independent Attorney Evaluation Workbook: Lexify_Expert_Grades_105_Mariel_Confirmed.xlsx
 * 2. Official Test 1 Submissions & Class Records
 * 3. 315 V1, 315 V2, 315 V3, and 105 Expert evaluations
 */

export interface CanonicalStudentInfo {
  code: string;
  name: string;
  studentId: string;
  sessionId: string;
  email: string;
  order: number;
}

export const CANONICAL_STUDENT_REGISTRY: CanonicalStudentInfo[] = [
  {
    code: 'Student-01',
    name: 'Annie Castro',
    studentId: '730911fc-874f-432d-8822-29792e828b11',
    sessionId: '355a4ff1-cf9f-4203-92bc-a26d5c102d3e',
    email: 'annie.castro@urios.edu.ph',
    order: 1,
  },
  {
    code: 'Student-02',
    name: 'Marie Molde',
    studentId: '11475b0e-14ec-45f2-9883-438463ab8597',
    sessionId: '195f7b7b-bdd7-4788-8c27-02b754d4f4b5',
    email: 'marie.molde@urios.edu.ph',
    order: 2,
  },
  {
    code: 'Student-03',
    name: 'Charles Sapon',
    studentId: 'ed3cb915-3062-46c5-950e-3a59c65efb3a',
    sessionId: '22b6baaa-3be2-48a3-93b6-44745aea886d',
    email: 'charles.sapon@urios.edu.ph',
    order: 3,
  },
  {
    code: 'Student-04',
    name: 'Mariel Bayen',
    studentId: 'bc896aaa-a25e-47b5-868a-0841bb252cd6',
    sessionId: 'a909869d-a613-4848-b52c-e4400e86996e',
    email: 'mariel.bayen@urios.edu.ph',
    order: 4,
  },
  {
    code: 'Student-05',
    name: 'Frances Bequilla',
    studentId: 'feb9700a-923e-4b6a-ba57-559f8f65ae54',
    sessionId: 'cf97d0cc-a71e-43bb-96a1-55aba487c4e9',
    email: 'frances.bequilla@urios.edu.ph',
    order: 5,
  },
  {
    code: 'Student-06',
    name: 'James Autor',
    studentId: 'dd2f7a54-ffe1-480e-aa82-b10658a12501',
    sessionId: 'ebdcb1da-3bc2-4b71-8526-1920be6f7c23',
    email: 'james.autor@urios.edu.ph',
    order: 6,
  },
  {
    code: 'Student-07',
    name: 'Frank Prajes',
    studentId: 'd88a29c2-fccb-4479-83da-dbaa9491a316',
    sessionId: '9515fb1e-3a70-423d-8b6f-abd3d539f4cb',
    email: 'frank.prajes@urios.edu.ph',
    order: 7,
  },
];

const studentIdToCodeMap = new Map<string, string>();
const sessionIdToCodeMap = new Map<string, string>();
const nameToCodeMap = new Map<string, string>();

CANONICAL_STUDENT_REGISTRY.forEach((st) => {
  studentIdToCodeMap.set(st.studentId, st.code);
  sessionIdToCodeMap.set(st.sessionId, st.code);
  nameToCodeMap.set(st.name.toLowerCase(), st.code);
});

/**
 * Resolves the canonical code (e.g. Student-01) from studentId, sessionId, or name.
 */
export function getCanonicalStudentCode(idOrSessionId?: string | null, name?: string | null): string {
  if (idOrSessionId) {
    const code = studentIdToCodeMap.get(idOrSessionId) || sessionIdToCodeMap.get(idOrSessionId);
    if (code) return code;
  }
  if (name) {
    const code = nameToCodeMap.get(name.trim().toLowerCase());
    if (code) return code;
  }
  return 'Student';
}

/**
 * Returns a 1-based numerical sort index (1 to 7) for a student, falling back to 999.
 */
export function getCanonicalStudentOrder(studentId?: string | null, sessionId?: string | null, name?: string | null): number {
  if (studentId) {
    const found = CANONICAL_STUDENT_REGISTRY.find((s) => s.studentId === studentId);
    if (found) return found.order;
  }
  if (sessionId) {
    const found = CANONICAL_STUDENT_REGISTRY.find((s) => s.sessionId === sessionId);
    if (found) return found.order;
  }
  if (name) {
    const lower = name.trim().toLowerCase();
    const found = CANONICAL_STUDENT_REGISTRY.find((s) => s.name.toLowerCase() === lower);
    if (found) return found.order;
  }
  return 999;
}

/**
 * Sorts question codes naturally (e.g. TEST1-Q01 .. TEST1-Q09, TEST1-Q10 .. TEST1-Q15)
 * preventing lexicographical anomalies where Q10 precedes Q02.
 */
export function naturalQuestionSort(codeA?: string | null, codeB?: string | null): number {
  const a = codeA || '';
  const b = codeB || '';
  const numA = parseInt(a.replace(/\D/g, ''), 10) || 0;
  const numB = parseInt(b.replace(/\D/g, ''), 10) || 0;
  if (numA !== numB) {
    return numA - numB;
  }
  return a.localeCompare(b);
}

/**
 * Sanitizes machine-readable or JSON-like AI output in criterion reasoning
 * and converts raw strings like "conclusionScore: 0.50" into clean educational prose.
 */
export function formatCriterionReasoning(
  reasoning: string | undefined | null,
  criterionName: string,
  score: number,
  maxScore: number
): string {
  if (!reasoning || typeof reasoning !== 'string' || !reasoning.trim()) {
    return `Evaluated in accordance with Philippine Commercial Law I requirements for ${criterionName}.`;
  }

  const trimmed = reasoning.trim();

  // Pattern 1: Machine key-value pairs (e.g., "conclusionScore: 0.50", "AnswerScore: 1.00 (CORRECT)")
  const scoreOnlyPattern = /^[a-zA-Z]+Score:\s*[\d.]+\s*(\(([^)]+)\))?$/i;
  const match = trimmed.match(scoreOnlyPattern);
  if (match) {
    const descriptor = match[2]?.trim();
    if (descriptor) {
      const capitalized = descriptor.charAt(0).toUpperCase() + descriptor.slice(1).toLowerCase();
      return `${capitalized}. Evaluated under Philippine Partnership Law standards for ${criterionName}.`;
    }
    const isFull = score >= maxScore;
    return isFull
      ? `Full credit awarded. Student response satisfies the legal requirements for ${criterionName}.`
      : `Partial credit awarded based on statutory elements demonstrated for ${criterionName}.`;
  }

  // Pattern 2: Multi-field machine key-value strings (e.g., "stanceCorrectness: CORRECT; answerScore: 0.75")
  if (trimmed.includes(';') && /Score:\s*[\d.]+/i.test(trimmed)) {
    const parts = trimmed.split(';').map((p) => p.trim());
    const descriptions: string[] = [];

    for (const part of parts) {
      if (/stanceCorrectness:\s*correct/i.test(part)) {
        descriptions.push('Correct legal stance');
      } else if (/governingDoctrinesPresent:\s*([^;]+)/i.test(part)) {
        const val = part.split(':')[1]?.trim();
        if (val && !val.includes('[]') && val.toLowerCase() !== 'yes') {
          descriptions.push(`Doctrines cited: ${val}`);
        } else {
          descriptions.push('Governing statutory doctrines identified');
        }
      } else if (/factualApplicationSynthesis:\s*([^;]+)/i.test(part)) {
        const val = part.split(':')[1]?.trim();
        if (val) descriptions.push(`Factual application: ${val}`);
      } else if (/conclusionAlignment:\s*([^;]+)/i.test(part)) {
        const val = part.split(':')[1]?.trim();
        if (val) descriptions.push(`Conclusion: ${val}`);
      }
    }

    if (descriptions.length > 0) {
      return descriptions.map((d) => d.charAt(0).toUpperCase() + d.slice(1)).join('. ') + '.';
    }
  }

  // Pattern 3: Starts with a machine prefix e.g. "conclusionScore: 0.50. The student..."
  const prefixMatch = trimmed.match(/^[a-zA-Z]+Score:\s*[\d.]+[.,;\s]+(.*)$/i);
  if (prefixMatch && prefixMatch[1] && prefixMatch[1].trim().length > 10) {
    return prefixMatch[1].trim();
  }

  return trimmed;
}
