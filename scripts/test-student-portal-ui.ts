import { PrismaClient } from '@prisma/client';
import http from 'http';

const prisma = new PrismaClient();

function requestApi(path: string, options: http.RequestOptions, body?: any): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const payload = body ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };
    if (payload) {
      headers['Content-Length'] = Buffer.byteLength(payload).toString();
    }

    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: options.method || 'GET',
      headers,
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode || 0, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode || 0, body: data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runVerification() {
  console.log('=== STARTING STUDENT PORTAL VERIFICATION ===\n');

  // 1. Verify Test 1 configuration and question count in DB
  const test1Questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1', isActive: true, isArchived: false },
    orderBy: { orderIndex: 'asc' },
  });

  console.log(`[CHECK 1 & 2] Test 1 Questions in DB: ${test1Questions.length}`);
  if (test1Questions.length !== 15) {
    throw new Error(`Expected 15 questions for Test 1, got ${test1Questions.length}`);
  }
  const maxScore = test1Questions.length * 5;
  console.log(`[CHECK 2] Test 1 Maximum Score: ${maxScore} pts (15 questions * 5 pts each)`);
  if (maxScore !== 75) {
    throw new Error(`Expected 75 max points, got ${maxScore}`);
  }

  // 2. Perform quick-login as student to test live API workflow
  console.log('\n[API AUTH] Logging in as student...');
  const loginRes = await requestApi('/api/auth/quick-login', {
    method: 'POST',
  }, { role: 'STUDENT' });

  if (loginRes.status !== 200 || !loginRes.body.token) {
    throw new Error(`Login failed with status ${loginRes.status}: ${JSON.stringify(loginRes.body)}`);
  }
  const token = loginRes.body.token;
  const student = loginRes.body.user;
  console.log(`Logged in as student: ${student.name} (${student.email})`);

  // 3. Test active assessment endpoint for TEST_1
  console.log('\n[CHECK 4] Testing GET /api/sessions/active?testSet=TEST_1 ...');
  const sessionRes = await requestApi('/api/sessions/active?testSet=TEST_1', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (sessionRes.status !== 200 || !sessionRes.body.data) {
    throw new Error(`Failed to get active session: ${JSON.stringify(sessionRes.body)}`);
  }
  const session = sessionRes.body.data;
  console.log(`Session initialized: ID ${session.id}, status: ${session.status}`);
  console.log(`Questions loaded in session: ${session.questions.length}`);
  if (session.questions.length !== 15) {
    throw new Error(`Expected 15 questions in session, got ${session.questions.length}`);
  }

  // Verify all 15 question codes are present and sorted
  const codes = session.questions.map((q: any) => q.code);
  console.log(`Question codes: ${codes[0]} to ${codes[codes.length - 1]}`);
  if (codes[0] !== 'TEST1-Q01' || codes[14] !== 'TEST1-Q15') {
    throw new Error(`Expected TEST1-Q01 to TEST1-Q15, got ${codes[0]} to ${codes[14]}`);
  }

  // 4. Test Draft Autosave on Q1 and Q2
  console.log('\n[CHECK 5] Testing Draft Autosave (POST /api/sessions/draft) ...');
  const sampleAnswerQ1 = 'Yes, a partnership exists. Under Article 1767 of the Civil Code of the Philippines, a partnership is formed when two or more persons bind themselves to contribute money, property, or industry to a common fund with the intention of dividing the profits among themselves. Here, both parties contributed capital and agreed to equal profit division.';
  
  const draftRes1 = await requestApi('/api/sessions/draft', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }, {
    sessionId: session.id,
    questionId: session.questions[0].id,
    answerText: sampleAnswerQ1,
  });

  if (draftRes1.status !== 200 || !draftRes1.body.success) {
    throw new Error(`Draft save failed: ${JSON.stringify(draftRes1.body)}`);
  }
  console.log(`Draft for Q1 (${session.questions[0].code}) saved successfully!`);

  // 5. Test Review Endpoint
  console.log('\n[CHECK 6] Testing GET /api/sessions/:id/review ...');
  const reviewRes = await requestApi(`/api/sessions/${session.id}/review`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (reviewRes.status !== 200 || !reviewRes.body.data) {
    throw new Error(`Failed to get review data: ${JSON.stringify(reviewRes.body)}`);
  }
  const review = reviewRes.body.data;
  console.log(`Review Summary: Total questions: ${review.totalQuestions}, Answered: ${review.answeredCount}, Unanswered: ${review.unansweredCount}`);
  if (review.totalQuestions !== 15) {
    throw new Error(`Expected totalQuestions = 15, got ${review.totalQuestions}`);
  }
  if (review.answeredCount !== 1) {
    throw new Error(`Expected answeredCount = 1, got ${review.answeredCount}`);
  }
  if (review.unansweredCount !== 14) {
    throw new Error(`Expected unansweredCount = 14, got ${review.unansweredCount}`);
  }
  console.log('Review checklist accurately tracking answered/unanswered out of 15!');

  // Clean up this test session so student remains fresh
  console.log('\n[CLEANUP] Cleaning test session to keep student fresh...');
  await prisma.studentAnswerDraft.deleteMany({ where: { sessionId: session.id } });
  await prisma.assessmentSession.delete({ where: { id: session.id } });
  console.log('Test session cleaned up successfully.');

  console.log('\n=== ALL STUDENT PORTAL VERIFICATIONS PASSED ===');
}

runVerification()
  .catch(err => {
    console.error('Verification failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
