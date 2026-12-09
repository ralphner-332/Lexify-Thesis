import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Deterministic pseudo-random permutation seed for each question to avoid predictable order
const PERMUTATION_SEEDS: Record<string, number[]> = {
  'TEST1-Q01': [1, 0, 2], // Partial, Correct, Incorrect
  'TEST1-Q02': [2, 1, 0], // Incorrect, Partial, Correct
  'TEST1-Q03': [0, 2, 1], // Correct, Incorrect, Partial
  'TEST1-Q04': [1, 2, 0], // Partial, Incorrect, Correct
  'TEST1-Q05': [2, 0, 1], // Incorrect, Correct, Partial
  'TEST1-Q06': [0, 1, 2], // Correct, Partial, Incorrect
  'TEST1-Q07': [1, 0, 2], // Partial, Correct, Incorrect
  'TEST1-Q08': [2, 1, 0], // Incorrect, Partial, Correct
  'TEST1-Q09': [0, 2, 1], // Correct, Incorrect, Partial
  'TEST1-Q10': [1, 2, 0], // Partial, Incorrect, Correct
  'TEST1-Q11': [2, 0, 1], // Incorrect, Correct, Partial
  'TEST1-Q12': [0, 1, 2], // Correct, Partial, Incorrect
  'TEST1-Q13': [1, 0, 2], // Partial, Correct, Incorrect
  'TEST1-Q14': [2, 1, 0], // Incorrect, Partial, Correct
  'TEST1-Q15': [0, 2, 1], // Correct, Incorrect, Partial
};

const LABELS = ['Sample Alpha', 'Sample Beta', 'Sample Gamma'];

async function main() {
  const lawyerReviewPath = path.join(__dirname, '../exports/v2-validation-lawyer-review.json');
  const lawyerReview: any[] = JSON.parse(fs.readFileSync(lawyerReviewPath, 'utf8'));

  const questions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });

  const exportDir = path.join(__dirname, '../exports');
  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir, { recursive: true });
  }

  const blindItems: any[] = [];
  const blindKey: any[] = [];

  for (const q of questions) {
    const rawSamples = lawyerReview.filter((r) => r.questionCode === q.code);
    const order = PERMUTATION_SEEDS[q.code] || [0, 1, 2];

    const elements = JSON.parse(q.statutoryElements || '[]');
    const provisions = JSON.parse(q.relevantProvisions || '[]');

    for (let i = 0; i < 3; i++) {
      const sampleIdx = order[i];
      const sample = rawSamples[sampleIdx];
      const blindId = `${q.code}-BLIND-${String.fromCharCode(65 + i)}`;
      const blindLabel = `${q.code} — ${LABELS[i]}`;

      blindItems.push({
        blindId,
        blindLabel,
        questionCode: q.code,
        questionTitle: q.title,
        topic: q.topic,
        scenario: q.scenario,
        relevantProvisions: provisions,
        statutoryElements: elements,
        modelAnswer: q.modelAnswer,
        studentAnswer: sample.answerText,
      });

      blindKey.push({
        blindId,
        blindLabel,
        questionCode: q.code,
        category: sample.category,
        expectedRange: sample.expectedRange,
        answerText: sample.answerText,
      });
    }
  }

  // 1. Write Blind Review Key (for researcher evaluation & post-grading matching)
  const keyPath = path.join(exportDir, 'blind-review-key.json');
  fs.writeFileSync(keyPath, JSON.stringify(blindKey, null, 2), 'utf8');
  console.log(`✓ Wrote blind key to: ${keyPath}`);

  // 2. Generate CSV Template for Excel / Google Sheets grading
  const csvHeaders = [
    'blindId',
    'questionCode',
    'blindLabel',
    'questionTitle',
    'provisions',
    'studentAnswerText',
    'formScore_max15',
    'answerScore_max15',
    'ruleScore_max30',
    'applicationScore_max30',
    'conclusionScore_max10',
    'totalPercentage_auto',
    'fivePointGrade_auto',
    'attorneyNotes',
  ];

  let csvContent = csvHeaders.map((h) => `"${h}"`).join(',') + '\n';
  for (const item of blindItems) {
    const row = [
      item.blindId,
      item.questionCode,
      item.blindLabel,
      item.questionTitle,
      item.relevantProvisions.join('; '),
      item.studentAnswer.replace(/"/g, '""'),
      '', // form
      '', // answer
      '', // rule
      '', // app
      '', // concl
      '', // total
      '', // 5pt
      '', // notes
    ];
    csvContent += row.map((val) => `"${val}"`).join(',') + '\n';
  }

  const csvPath = path.join(exportDir, 'blind-attorney-grading-template.csv');
  fs.writeFileSync(csvPath, csvContent, 'utf8');
  console.log(`✓ Wrote CSV grading template to: ${csvPath}`);

  // 3. Generate Markdown Printable / Fillable Form
  let md = '# LEXIFY: Double-Blind Independent Attorney Review Workbook\n\n';
  md += '> **Academic Study:** AI-Assisted Legal Essay Assessment & Research Platform (FSUU College of Law)\n';
  md += '> **Instructions:** Please independently grade each student answer using the controlling 5-criterion rubric. Model evaluations are strictly hidden to ensure an objective, double-blind assessment baseline.\n\n';
  md += '### Rubric Summary:\n';
  md += '- **Form (15 pts):** Clarity, organization, and legal writing quality.\n';
  md += '- **Answer (15 pts):** Direct, categorical resolution of the threshold legal issue.\n';
  md += '- **Rule (30 pts):** Accurate articulation of governing Civil Code articles, elements, and doctrines.\n';
  md += '- **Application (30 pts):** Fact-rule synthesis connecting scenario facts to statutory requisites.\n';
  md += '- **Conclusion (10 pts):** Final outcome resolving the call of the question.\n\n';
  md += '---\n\n';

  let currentQ = '';
  for (const item of blindItems) {
    if (item.questionCode !== currentQ) {
      currentQ = item.questionCode;
      md += `## Question: ${item.questionCode} — ${item.questionTitle}\n\n`;
      md += `**Topic:** ${item.topic}  \n`;
      md += `**Governing Provisions:** ${item.relevantProvisions.join(', ')}  \n`;
      md += `**Statutory Elements:**\n`;
      item.statutoryElements.forEach((e: string) => (md += `- ${e}\n`));
      md += `\n**Factual Scenario:**\n> ${item.scenario}\n\n`;
      md += `**Lawyer Benchmark Model Answer (Reference):**\n\`\`\`\n${item.modelAnswer}\n\`\`\`\n\n`;
    }

    md += `### ${item.blindLabel} (${item.blindId})\n\n`;
    md += `**Student Essay Submission:**\n> "${item.studentAnswer}"\n\n`;
    md += '| Criterion | Maximum Points | Attorney Score | Specific Feedback / Notes |\n';
    md += '| :--- | :---: | :---: | :--- |\n';
    md += '| **Form** | 15 | `[   ]` | |\n';
    md += '| **Answer** | 15 | `[   ]` | |\n';
    md += '| **Rule** | 30 | `[   ]` | |\n';
    md += '| **Application** | 30 | `[   ]` | |\n';
    md += '| **Conclusion** | 10 | `[   ]` | |\n';
    md += '| **Total Score** | **100** | `[   ]` *(Sum of 5 criteria)* | |\n';
    md += '| **5-Point Grade** | **5.00** | `[   ]` *(Total % × 0.05)* | |\n\n';
    md += '---\n\n';
  }

  const mdPath = path.join(exportDir, 'blind-attorney-review-form.md');
  fs.writeFileSync(mdPath, md, 'utf8');
  console.log(`✓ Wrote Markdown workbook to: ${mdPath}`);

  // 4. Generate Interactive Single-Page HTML Review Portal
  const htmlContent = generateInteractiveHtml(blindItems);
  const htmlPath = path.join(exportDir, 'blind-attorney-review-portal.html');
  fs.writeFileSync(htmlPath, htmlContent, 'utf8');
  console.log(`✓ Wrote Interactive HTML Portal to: ${htmlPath}`);
}

function generateInteractiveHtml(items: any[]): string {
  const jsonPayload = JSON.stringify(items).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LEXIFY — Double-Blind Attorney Legal Review Portal</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #0b0f19;
      --card-bg: #111827;
      --border: #1f2937;
      --border-focus: #3b82f6;
      --text: #f3f4f6;
      --text-muted: #9ca3af;
      --accent: #3b82f6;
      --accent-hover: #2563eb;
      --gold: #d97706;
      --green: #10b981;
      --green-bg: rgba(16, 185, 129, 0.1);
      --red: #ef4444;
      --surface: #1e293b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: 'Inter', sans-serif;
      line-height: 1.6;
      padding-bottom: 80px;
    }
    header {
      background: #0f172a;
      border-bottom: 1px solid var(--border);
      padding: 24px 32px;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 4px 20px rgba(0,0,0,0.5);
    }
    .header-content {
      max-width: 1400px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
    }
    .logo-area h1 {
      font-family: 'Cinzel', serif;
      font-size: 22px;
      letter-spacing: 1.5px;
      color: #f8fafc;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .badge {
      background: rgba(217, 119, 6, 0.2);
      color: #fbbf24;
      border: 1px solid rgba(217, 119, 6, 0.4);
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 4px;
      font-family: 'Inter', sans-serif;
      font-weight: 600;
      letter-spacing: 0.5px;
    }
    .logo-area p {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 4px;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .btn {
      background: var(--surface);
      color: #fff;
      border: 1px solid var(--border);
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn:hover { background: #334155; border-color: #475569; }
    .btn-primary { background: var(--accent); border-color: var(--accent); }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-success { background: #059669; border-color: #059669; }
    .btn-success:hover { background: #047857; }
    .progress-bar-container {
      width: 100%;
      height: 4px;
      background: var(--border);
      position: absolute;
      bottom: 0;
      left: 0;
    }
    .progress-bar-fill {
      height: 100%;
      background: var(--green);
      width: 0%;
      transition: width 0.3s ease;
    }
    .container {
      max-width: 1400px;
      margin: 32px auto;
      padding: 0 24px;
    }
    .filter-bar {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px 20px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
    }
    .filter-bar select {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 14px;
      outline: none;
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      margin-bottom: 32px;
      overflow: hidden;
      transition: border-color 0.2s ease;
    }
    .card.is-graded {
      border-color: rgba(16, 185, 129, 0.5);
    }
    .card-header {
      background: #1e293b;
      padding: 18px 24px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .card-title-group h2 {
      font-size: 17px;
      font-weight: 600;
      color: #f8fafc;
    }
    .card-title-group span {
      font-size: 12px;
      color: #94a3b8;
    }
    .status-badge {
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 20px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .status-pending { background: #374151; color: #9ca3af; }
    .status-done { background: var(--green-bg); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); }
    .card-body {
      padding: 24px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }
    @media (max-width: 1024px) {
      .card-body { grid-template-columns: 1fr; }
    }
    .context-panel {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .section-box {
      background: #0f172a;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
    }
    .section-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      color: #94a3b8;
      letter-spacing: 0.8px;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .scenario-text {
      font-size: 13.5px;
      color: #cbd5e1;
      line-height: 1.6;
    }
    .student-panel {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .essay-box {
      background: #030712;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 20px;
      font-family: 'Inter', serif;
      font-size: 14.5px;
      line-height: 1.7;
      color: #f1f5f9;
      box-shadow: inset 0 2px 8px rgba(0,0,0,0.4);
    }
    .grading-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 12px;
      background: #0f172a;
      padding: 16px;
      border-radius: 8px;
      border: 1px solid var(--border);
    }
    @media (max-width: 768px) {
      .grading-grid { grid-template-columns: repeat(2, 1fr); }
    }
    .input-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .input-group label {
      font-size: 12px;
      font-weight: 600;
      color: #cbd5e1;
    }
    .input-group .max-label {
      font-size: 10px;
      color: #64748b;
      font-weight: normal;
    }
    .input-group input {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: #fff;
      font-size: 15px;
      font-weight: 600;
      padding: 8px 10px;
      text-align: center;
      outline: none;
      transition: all 0.2s ease;
    }
    .input-group input:focus {
      border-color: var(--border-focus);
      background: #1e293b;
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
    }
    .total-display-group {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #1e293b;
      padding: 14px 20px;
      border-radius: 8px;
      border: 1px solid var(--border);
    }
    .total-display-item {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }
    .total-label { font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase; }
    .total-value { font-size: 20px; font-weight: 700; color: #f8fafc; font-family: 'JetBrains Mono', monospace; }
    .grade-value { font-size: 20px; font-weight: 700; color: #38bdf8; font-family: 'JetBrains Mono', monospace; }
    textarea.notes-input {
      width: 100%;
      height: 70px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: #fff;
      font-size: 13px;
      padding: 10px;
      outline: none;
      resize: vertical;
      font-family: inherit;
    }
    textarea.notes-input:focus {
      border-color: var(--border-focus);
    }
    details summary {
      cursor: pointer;
      color: #38bdf8;
      font-size: 12px;
      font-weight: 600;
      outline: none;
      user-select: none;
    }
    pre.benchmark-text {
      background: #030712;
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 12px;
      font-size: 12.5px;
      color: #94a3b8;
      white-space: pre-wrap;
      font-family: 'Inter', serif;
      margin-top: 8px;
      max-height: 240px;
      overflow-y: auto;
    }
  </style>
</head>
<body>
  <header>
    <div class="header-content">
      <div class="logo-area">
        <h1>LEXIFY <span class="badge">DOUBLE-BLIND ATTORNEY EVALUATION PORTAL</span></h1>
        <p>Empirical Research Study: Evaluating Law Student Answers in Criminal / Commercial Law I (FSUU College of Law)</p>
      </div>
      <div class="actions">
        <span id="progress-text" style="font-size: 13px; color: #94a3b8; font-weight: 600; margin-right: 12px;">0 / 45 Graded (0%)</span>
        <button class="btn" onclick="saveToLocal()">💾 Save Progress</button>
        <button class="btn btn-primary" onclick="exportGradesJson()">📥 Export JSON</button>
        <button class="btn btn-success" onclick="exportGradesCsv()">📊 Export CSV</button>
        <input type="file" id="file-loader" style="display:none" onchange="loadFromFile(event)">
        <button class="btn" onclick="document.getElementById('file-loader').click()">📂 Load File</button>
      </div>
    </div>
    <div class="progress-bar-container">
      <div id="progress-bar" class="progress-bar-fill"></div>
    </div>
  </header>

  <div class="container">
    <div class="filter-bar">
      <div>
        <label for="q-filter" style="font-size: 13px; color: #94a3b8; margin-right: 8px; font-weight: 600;">Filter by Question:</label>
        <select id="q-filter" onchange="filterQuestions()">
          <option value="ALL">All 15 Questions (45 Samples)</option>
        </select>
      </div>
      <div style="font-size: 12px; color: #94a3b8;">
        ✓ Double-Blind Protocol: AI model scores and rationale are strictly isolated and not displayed.
      </div>
    </div>

    <div id="cards-container"></div>
  </div>

  <script>
    const ITEMS = ${jsonPayload};
    const STORAGE_KEY = 'lexify_blind_attorney_grades_v2';
    let grades = {};

    function init() {
      // Populate question select dropdown
      const filterSelect = document.getElementById('q-filter');
      const uniqueQ = Array.from(new Set(ITEMS.map(i => i.questionCode)));
      uniqueQ.forEach(q => {
        const opt = document.createElement('option');
        opt.value = q;
        opt.textContent = q + ' (' + ITEMS.filter(i => i.questionCode === q).length + ' samples)';
        filterSelect.appendChild(opt);
      });

      // Load stored grades if present
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          grades = JSON.parse(saved);
        } catch (e) {
          grades = {};
        }
      }

      renderCards('ALL');
      updateProgress();
    }

    function renderCards(filterQ) {
      const container = document.getElementById('cards-container');
      container.innerHTML = '';

      ITEMS.forEach((item, idx) => {
        if (filterQ !== 'ALL' && item.questionCode !== filterQ) return;

        const g = grades[item.blindId] || {
          form: '',
          answer: '',
          rule: '',
          app: '',
          concl: '',
          notes: ''
        };

        const isGraded = g.form !== '' && g.answer !== '' && g.rule !== '' && g.app !== '' && g.concl !== '';
        const total = (Number(g.form)||0) + (Number(g.answer)||0) + (Number(g.rule)||0) + (Number(g.app)||0) + (Number(g.concl)||0);
        const grade5 = (total * 0.05).toFixed(2);

        const card = document.createElement('div');
        card.className = 'card' + (isGraded ? ' is-graded' : '');
        card.id = 'card-' + item.blindId;

        card.innerHTML = \`
          <div class="card-header">
            <div class="card-title-group">
              <h2>\${item.blindLabel} <span style="font-size: 12px; color: #64748b; font-family: monospace;">(\${item.blindId})</span></h2>
              <span>\${item.questionTitle} | \${item.relevantProvisions.join(', ')}</span>
            </div>
            <div>
              <span id="badge-\${item.blindId}" class="status-badge \${isGraded ? 'status-done' : 'status-pending'}">
                \${isGraded ? '✓ Graded' : 'Pending'}
              </span>
            </div>
          </div>
          <div class="card-body">
            <div class="context-panel">
              <div class="section-box">
                <div class="section-title">
                  <span>Decisive Factual Scenario</span>
                  <span style="font-size: 10px; color: #64748b;">\${item.questionCode}</span>
                </div>
                <div class="scenario-text">\${escapeHtml(item.scenario)}</div>
              </div>

              <div class="section-box">
                <div class="section-title">Statutory Ground Truth Elements (RA 386)</div>
                <ul style="font-size: 12.5px; color: #94a3b8; padding-left: 18px;">
                  \${item.statutoryElements.map(e => '<li>' + escapeHtml(e) + '</li>').join('')}
                </ul>
              </div>

              <div class="section-box">
                <details>
                  <summary>View Approved Lawyer Benchmark Reference Answer</summary>
                  <pre class="benchmark-text">\${escapeHtml(item.modelAnswer)}</pre>
                </details>
              </div>
            </div>

            <div class="student-panel">
              <div>
                <div class="section-title" style="margin-bottom: 8px;">Student Essay Submission</div>
                <div class="essay-box">"\${escapeHtml(item.studentAnswer)}"</div>
              </div>

              <div>
                <div class="section-title" style="margin-bottom: 10px;">Five-Criterion Rubric Scoring</div>
                <div class="grading-grid">
                  <div class="input-group">
                    <label>Form <span class="max-label">/15</span></label>
                    <input type="number" min="0" max="15" step="0.5" id="form-\${item.blindId}" value="\${g.form}" placeholder="0" oninput="onScoreChange('\${item.blindId}')">
                  </div>
                  <div class="input-group">
                    <label>Answer <span class="max-label">/15</span></label>
                    <input type="number" min="0" max="15" step="0.5" id="ans-\${item.blindId}" value="\${g.answer}" placeholder="0" oninput="onScoreChange('\${item.blindId}')">
                  </div>
                  <div class="input-group">
                    <label>Rule <span class="max-label">/30</span></label>
                    <input type="number" min="0" max="30" step="0.5" id="rule-\${item.blindId}" value="\${g.rule}" placeholder="0" oninput="onScoreChange('\${item.blindId}')">
                  </div>
                  <div class="input-group">
                    <label>Application <span class="max-label">/30</span></label>
                    <input type="number" min="0" max="30" step="0.5" id="app-\${item.blindId}" value="\${g.app}" placeholder="0" oninput="onScoreChange('\${item.blindId}')">
                  </div>
                  <div class="input-group">
                    <label>Conclusion <span class="max-label">/10</span></label>
                    <input type="number" min="0" max="10" step="0.5" id="concl-\${item.blindId}" value="\${g.concl}" placeholder="0" oninput="onScoreChange('\${item.blindId}')">
                  </div>
                </div>
              </div>

              <div class="total-display-group">
                <div class="total-display-item">
                  <span class="total-label">Total Percentage:</span>
                  <span class="total-value" id="total-\${item.blindId}">\${isGraded ? total.toFixed(1) + '%' : '--'}</span>
                </div>
                <div class="total-display-item">
                  <span class="total-label">5-Point Grade:</span>
                  <span class="grade-value" id="grade-\${item.blindId}">\${isGraded ? grade5 + ' / 5.00' : '--'}</span>
                </div>
              </div>

              <div>
                <div class="section-title">Attorney Qualitative Notes & Observations</div>
                <textarea class="notes-input" id="notes-\${item.blindId}" placeholder="Optional: Note legal merits, omitted statutory elements, or reasoning nuances..." oninput="onScoreChange('\${item.blindId}')">\${escapeHtml(g.notes || '')}</textarea>
              </div>
            </div>
          </div>
        \`;

        container.appendChild(card);
      });
    }

    function onScoreChange(blindId) {
      const form = document.getElementById('form-' + blindId).value;
      const ans = document.getElementById('ans-' + blindId).value;
      const rule = document.getElementById('rule-' + blindId).value;
      const app = document.getElementById('app-' + blindId).value;
      const concl = document.getElementById('concl-' + blindId).value;
      const notes = document.getElementById('notes-' + blindId).value;

      grades[blindId] = {
        form,
        answer: ans,
        rule,
        app,
        concl,
        notes
      };

      const isGraded = form !== '' && ans !== '' && rule !== '' && app !== '' && concl !== '';
      const total = (Number(form)||0) + (Number(ans)||0) + (Number(rule)||0) + (Number(app)||0) + (Number(concl)||0);
      const grade5 = (total * 0.05).toFixed(2);

      const totalEl = document.getElementById('total-' + blindId);
      const gradeEl = document.getElementById('grade-' + blindId);
      const badgeEl = document.getElementById('badge-' + blindId);
      const cardEl = document.getElementById('card-' + blindId);

      if (isGraded) {
        totalEl.textContent = total.toFixed(1) + '%';
        gradeEl.textContent = grade5 + ' / 5.00';
        badgeEl.textContent = '✓ Graded';
        badgeEl.className = 'status-badge status-done';
        cardEl.classList.add('is-graded');
      } else {
        totalEl.textContent = '--';
        gradeEl.textContent = '--';
        badgeEl.textContent = 'Pending';
        badgeEl.className = 'status-badge status-pending';
        cardEl.classList.remove('is-graded');
      }

      saveToLocal();
      updateProgress();
    }

    function saveToLocal() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(grades));
    }

    function updateProgress() {
      let gradedCount = 0;
      ITEMS.forEach(i => {
        const g = grades[i.blindId];
        if (g && g.form !== '' && g.answer !== '' && g.rule !== '' && g.app !== '' && g.concl !== '') {
          gradedCount++;
        }
      });
      const pct = Math.round((gradedCount / ITEMS.length) * 100);
      document.getElementById('progress-text').textContent = gradedCount + ' / ' + ITEMS.length + ' Graded (' + pct + '%)';
      document.getElementById('progress-bar').style.width = pct + '%';
    }

    function filterQuestions() {
      const sel = document.getElementById('q-filter').value;
      renderCards(sel);
    }

    function exportGradesJson() {
      const exportData = [];
      ITEMS.forEach(item => {
        const g = grades[item.blindId] || {};
        const isGraded = g.form !== '' && g.answer !== '' && g.rule !== '' && g.app !== '' && g.concl !== '';
        const form = Number(g.form) || 0;
        const answer = Number(g.answer) || 0;
        const rule = Number(g.rule) || 0;
        const application = Number(g.app) || 0;
        const conclusion = Number(g.concl) || 0;
        const totalPercentage = Number((form + answer + rule + application + conclusion).toFixed(2));
        const finalScore = Number((totalPercentage * 0.05).toFixed(2));

        exportData.push({
          blindId: item.blindId,
          blindLabel: item.blindLabel,
          questionCode: item.questionCode,
          isGraded,
          formScore: form,
          answerScore: answer,
          ruleScore: rule,
          applicationScore: application,
          conclusionScore: conclusion,
          totalPercentage,
          finalScore,
          notes: g.notes || ''
        });
      });

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      downloadFile(blob, 'attorney-grades.json');
    }

    function exportGradesCsv() {
      const headers = ['blindId', 'questionCode', 'blindLabel', 'isGraded', 'formScore', 'answerScore', 'ruleScore', 'applicationScore', 'conclusionScore', 'totalPercentage', 'finalScore', 'notes'];
      let csv = headers.map(h => '"' + h + '"').join(',') + '\\n';

      ITEMS.forEach(item => {
        const g = grades[item.blindId] || {};
        const isGraded = g.form !== '' && g.answer !== '' && g.rule !== '' && g.app !== '' && g.concl !== '';
        const form = Number(g.form) || 0;
        const answer = Number(g.answer) || 0;
        const rule = Number(g.rule) || 0;
        const application = Number(g.app) || 0;
        const conclusion = Number(g.concl) || 0;
        const total = (form + answer + rule + application + conclusion).toFixed(2);
        const finalScore = (Number(total) * 0.05).toFixed(2);

        const row = [
          item.blindId,
          item.questionCode,
          item.blindLabel,
          isGraded ? 'TRUE' : 'FALSE',
          form,
          answer,
          rule,
          application,
          conclusion,
          total,
          finalScore,
          (g.notes || '').replace(/"/g, '""')
        ];
        csv += row.map(r => '"' + r + '"').join(',') + '\\n';
      });

      const blob = new Blob([csv], { type: 'text/csv' });
      downloadFile(blob, 'attorney-grades.csv');
    }

    function downloadFile(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function loadFromFile(evt) {
      const file = evt.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const data = JSON.parse(e.target.result);
          if (Array.isArray(data)) {
            data.forEach(item => {
              if (item.blindId) {
                grades[item.blindId] = {
                  form: item.formScore !== undefined ? item.formScore : '',
                  answer: item.answerScore !== undefined ? item.answerScore : '',
                  rule: item.ruleScore !== undefined ? item.ruleScore : '',
                  app: item.applicationScore !== undefined ? item.applicationScore : '',
                  concl: item.conclusionScore !== undefined ? item.conclusionScore : '',
                  notes: item.notes || ''
                };
              }
            });
          } else if (typeof data === 'object') {
            grades = data;
          }
          saveToLocal();
          renderCards(document.getElementById('q-filter').value);
          updateProgress();
          alert('Grades successfully loaded!');
        } catch (err) {
          alert('Could not parse file: ' + err.message);
        }
      };
      reader.readAsText(file);
    }

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    window.onload = init;
  </script>
</body>
</html>`;
}

main().finally(() => prisma.$disconnect());
