import http from 'http';
import { AuthService } from '../src/services/auth.service';
import { prisma } from '../src/lib/prisma';

function get(url: string, token: string): Promise<{ statusCode: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode || 0,
            headers: res.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function main() {
  console.log('--- TESTING HTTP EXPORT ENDPOINTS (PORT 5000) ---');

  const adminUser = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
  });
  if (!adminUser) throw new Error('No admin user found');

  const token = AuthService.generateToken(adminUser);

  // 1. Excel export default (TEST_0)
  console.log('\n1. GET /api/exports/class-record-excel (default / TEST_0)...');
  const res1 = await get('http://localhost:5000/api/exports/class-record-excel?testSet=TEST_0', token);
  console.log(`Status: ${res1.statusCode}, Size: ${res1.body.length}, Content-Disposition: ${res1.headers['content-disposition']}`);
  if (res1.statusCode !== 200) throw new Error(`Expected 200, got ${res1.statusCode}`);
  if (!res1.headers['content-disposition']?.includes('Lexify_CLASS_RECORD_TEST_0_CALIBRATION_')) {
    throw new Error(`Unexpected disposition: ${res1.headers['content-disposition']}`);
  }

  // 2. CSV export TEST_0
  console.log('\n2. GET /api/exports/class-record-csv?testSet=TEST_0...');
  const res2 = await get('http://localhost:5000/api/exports/class-record-csv?testSet=TEST_0', token);
  console.log(`Status: ${res2.statusCode}, Content-Disposition: ${res2.headers['content-disposition']}`);
  if (res2.statusCode !== 200) throw new Error(`Expected 200, got ${res2.statusCode}`);
  if (!res2.headers['content-disposition']?.includes('Lexify_CLASS_RECORD_TEST_0_CALIBRATION_')) {
    throw new Error(`Unexpected disposition: ${res2.headers['content-disposition']}`);
  }
  const csvBody = res2.body.toString('utf-8');
  if (!csvBody.includes('PRELIMINARY_CALIBRATION') || !csvBody.includes('Attorney Ground Truth Calibration')) {
    throw new Error('CSV response does not have calibration classification');
  }

  // 3. PDF export TEST_0
  console.log('\n3. GET /api/exports/student-qna-pdf?testSet=TEST_0...');
  const res3 = await get('http://localhost:5000/api/exports/student-qna-pdf?testSet=TEST_0', token);
  console.log(`Status: ${res3.statusCode}, Size: ${res3.body.length}, Content-Disposition: ${res3.headers['content-disposition']}`);
  if (res3.statusCode !== 200) throw new Error(`Expected 200, got ${res3.statusCode}`);
  if (!res3.headers['content-disposition']?.includes('Lexify_ATTORNEY_CALIBRATION_PACKET_TEST_0_')) {
    throw new Error(`Unexpected disposition: ${res3.headers['content-disposition']}`);
  }
  if (!res3.body.slice(0, 5).toString('ascii').startsWith('%PDF-')) {
    throw new Error('Response is not a valid PDF buffer');
  }

  // 4. TXT export TEST_0
  console.log('\n4. GET /api/exports/student-qna-export?testSet=TEST_0...');
  const res4 = await get('http://localhost:5000/api/exports/student-qna-export?testSet=TEST_0', token);
  console.log(`Status: ${res4.statusCode}, Content-Disposition: ${res4.headers['content-disposition']}`);
  if (res4.statusCode !== 200) throw new Error(`Expected 200, got ${res4.statusCode}`);
  if (!res4.headers['content-disposition']?.includes('Lexify_ATTORNEY_CALIBRATION_PACKET_TEST_0_')) {
    throw new Error(`Unexpected disposition: ${res4.headers['content-disposition']}`);
  }
  const txtBody = res4.body.toString('utf-8');
  if (!txtBody.includes('ATTORNEY GROUND TRUTH CALIBRATION PACKET')) {
    throw new Error('TXT does not contain expected header');
  }

  // 5. TEST_1 requests (should return empty state / reservation)
  console.log('\n5. GET /api/exports/class-record-csv?testSet=TEST_1...');
  const res5 = await get('http://localhost:5000/api/exports/class-record-csv?testSet=TEST_1', token);
  console.log(`Status: ${res5.statusCode}, Content-Disposition: ${res5.headers['content-disposition']}`);
  const csvT1 = res5.body.toString('utf-8');
  if (!csvT1.includes('reserved for future official student testing')) {
    throw new Error('CSV T1 does not indicate reservation');
  }
  if (csvT1.includes('PRELIMINARY_CALIBRATION')) {
    throw new Error('CSV T1 leaked preliminary calibration data');
  }

  console.log('\n>>> ALL HTTP EXPORT TESTS PASSED SUCCESSFULLY! <<<');
}

main()
  .catch((e) => {
    console.error('HTTP TEST FAILED:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
