import fs from 'fs';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function sha256(str: string): string {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

function normalize(str: string): string {
  return (str || '')
    .replace(/\r\n/g, '\n')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

// Exactly extracted from 1-15 HYPO QUESTIONS AND MODEL ANSWER.pdf (pages 1-8 OCR)
export const PDF_QUESTIONS = [
  {
    num: 1,
    subject: 'Lending agreement versus partnership formation — Article 1767',
    scenario: `Alyssa Valdez gave Bam Aquino ₱1,000,000 to finance his lending business under a written agreement requiring him to pay her a fixed monthly amount as interest and return the principal upon demand. Alyssa did not participate in managing the business, bind Bam in transactions, or agree to share in its losses. When Bam later failed to return the ₱1,000,000, he claimed that the amount was a capital contribution and that Alyssa was his partner. Was a partnership created between Alyssa and Bam?`,
    answer: `No. A partnership was not created between Alyssa and Bam.`,
    rule: `Under Article 1767 of the Civil Code, a partnership requires an agreement to contribute money, property, or industry to a common fund with the intention of dividing profits. In Santiago v. Garcia, G.R. No. 228356, March 9, 2020, the Supreme Court held that there must be an unmistakable intention to form a partnership and that the absence of profit sharing and mutual agency militates against its existence.`,
    application: `Here, Alyssa was entitled only to fixed monthly interest and the return of her principal. She did not agree to share profits or losses and had no authority to bind Bam in the ordinary course of the lending business. These circumstances do not show an intention to form a partnership.`,
    conclusion: `Thus, Alyssa and Bam did not form a partnership.`,
  },
  {
    num: 2,
    subject: 'Co-ownership and sharing payments from inherited property — Article 1769(2)',
    scenario: `A, B, and C inherited an undivided parcel of land in the Philippines. Without agreeing to contribute the land to a common fund or to operate a business together, they allowed D to use the property as a parking area in exchange for monthly payments. A, B, and C divided the payments according to their respective ownership shares. A later claimed that their receipt and division of the payments established a partnership, while B and C maintained that they remained co-owners of the land. Was a partnership formed among A, B, and C by reason of their co-ownership and division of the payments derived from the property?`,
    answer: `No, a partnership was not formed among A, B, and C by reason of their co-ownership and division of the payments derived from the property.`,
    rule: `Under Article 1769(2) of the Civil Code, co-ownership or co-possession does not by itself establish a partnership, regardless of whether the co-owners or co-possessors share any profits made from the use of the property.`,
    application: `Here, A, B, and C inherited the land as co-owners and allowed D to use it as a parking area. They divided the resulting payments according to their respective ownership shares. They did not agree to contribute the land to a common fund or to operate a business as partners. Therefore, their co-ownership and division of the payments did not by themselves establish a partnership.`,
    conclusion: `Thus, A, B, and C remained co-owners of the land, and no partnership arose from their sharing of the payments derived from its use.`,
  },
  {
    num: 3,
    subject: 'Secret partnership articles and absence of juridical personality — Article 1775',
    scenario: `A, B, and C agreed to conduct a trading activity in the Philippines under articles that they kept secret among themselves. Their agreement authorized any member to enter into contracts with third persons in that member’s own name. Acting under the agreement, A entered into a supply contract with D in A’s own name. B and C later claimed that their association possessed a juridical personality separate from its members. Is the association a juridical person separate and distinct from A, B, and C?`,
    answer: `No, the association has no juridical personality separate and distinct from A, B, and C.`,
    rule: `Under Article 1775 of the Civil Code, associations and societies whose articles are kept secret among the members, and wherein any member may contract in his or her own name with third persons, have no juridical personality and are governed by the provisions relating to co-ownership.`,
    application: `Here, A, B, and C kept the articles governing their association secret among themselves. Their agreement also authorized any member to contract with third persons in that member’s own name, as A did when contracting with D. These circumstances bring the association within Article 1775.`,
    conclusion: `Thus, the association has no juridical personality separate and distinct from A, B, and C and is governed by the provisions relating to co-ownership.`,
  },
  {
    num: 4,
    subject: 'Delectus personae and transfer of partnership interest — Articles 1804 and 1813',
    scenario: `A restaurant partnership formed by Mikee Quintos, Gretchen Ho, and Erwan Heussaff required the unanimous consent of the partners before admitting anyone new. Erwan later transferred his entire partnership interest to Kiefer Ravena without obtaining the consent of the other two. Kiefer then demanded access to the partnership records and insisted on participating in the restaurant's management as a partner. Did Kiefer become a partner by virtue of the transfer?`,
    answer: `No. Kiefer did not become a partner by virtue of the transfer.`,
    rule: `Under the principle of delectus personae, partnership is founded on the partners' mutual choice of the persons with whom they associate. Consistent with this principle, Article 1804 of the Civil Code provides that a partner may associate another person with him in his share, but that person cannot be admitted into the partnership without the consent of all the other partners. Article 1813 further provides that the transfer of a partner's entire interest does not, by itself, entitle the transferee to participate in the management or administration of the partnership.`,
    application: `Here, Erwan transferred his partnership interest to Kiefer without the consent of Mikee and Gretchen. Under delectus personae, Kiefer cannot compel them to accept him as a partner merely because he acquired Erwan's partnership interest. The transfer may give Kiefer the economic benefits attached to the assigned interest, but it does not confer partnership status or management rights.`,
    conclusion: `Thus, Kiefer did not become a partner because delectus personae requires the consent of the existing partners to the admission of a new partner.`,
  },
  {
    num: 5,
    subject: 'Mutual agency and authority to execute an equipment lease — Article 1818',
    scenario: `During the construction of a commercial building in Makati, Atom Araullo, Gretchen Fullido, and EJ Obiena operated the project through a partnership. Their partnership agreement neither assigned particular management duties to any partner nor required unanimous approval for ordinary business transactions. When the project needed additional construction machinery, Atom leased the necessary equipment from a local supplier in the partnership’s name. Gretchen later refused to honor the lease, arguing that Atom could not bind the partnership without first securing the approval of the other partners. Did Atom have authority to bind the partnership to the equipment lease?`,
    answer: `Yes. Atom had authority to bind the partnership to the equipment lease.`,
    rule: `Under Article 1818 of the Civil Code, every partner is an agent of the partnership for the purpose of its business. In Mendoza v. Paule, G.R. No. 175885, February 13, 2009, the Supreme Court stated that every partner is an agent of the partnership for its business and that each partner may separately execute acts of administration unless their respective duties have been specified or the partners have stipulated that one may not act without the consent of all the others.`,
    application: `Here, the partnership agreement did not assign specific management duties or require the consent of all partners before entering into ordinary business transactions. Atom leased construction machinery needed for the partnership’s ongoing construction project. Since the lease was an act of administration connected with the partnership business, Atom could undertake it as an agent of the partnership without first obtaining Gretchen’s and EJ’s approval.`,
    conclusion: `Thus, Atom had authority to bind the partnership to the equipment lease under the mutual agency rule.`,
  },
  {
    num: 6,
    subject: 'Universal partnership of all present property and immovable-property formalities — Articles 1778, 1771, and 1773',
    scenario: `Before starting their joint real estate venture in Cebu City, Hidilyn Diaz and Vico Sotto agreed to place in a common fund all the properties they already owned. Hidilyn contributed her residential house and lot, while Vico contributed his commercial building and lot. Their agreement provided that the existing properties would become common property and that they would divide both the properties and the profits generated from them. Did Hidilyn and Vico create a universal partnership of all present property?`,
    answer: `Yes, the agreement is classified as a universal partnership of all present property, but the facts do not establish that it was validly constituted.`,
    rule: `Under Article 1778 of the Civil Code, a universal partnership of all present property exists when the partners contribute all property they presently own to a common fund, intending to divide that property and the profits derived from it. Articles 1771 and 1773 require a public instrument for contributions of immovable property and an inventory of that property, signed by the parties and attached to the instrument. Without the required inventory, the partnership contract is void.`,
    application: `Here, Hidilyn and Vico intended to contribute their existing house, lots, and building to a common fund and divide the properties and profits. Their agreement therefore has the characteristics of a universal partnership of all present property. But the facts do not say whether they executed a public instrument or attached the required signed inventory. The facts therefore do not establish that the partnership was validly constituted.`,
    conclusion: `Thus, the agreement is classified as a universal partnership of all present property, but its validity depends on compliance with the formal requirements for contributing immovable property.`,
  },
  {
    num: 7,
    subject: 'Universal partnership of profits versus present property — Articles 1780 and 1781',
    scenario: `While operating separate businesses, Brent Manalo and Mika Salamanca agreed to combine and divide equally all profits they would earn from their businesses and personal industry during the existence of their partnership. At the time of the agreement, Brent already owned a commercial warehouse, while Mika already owned several delivery vans used in her business. Their agreement did not provide that ownership of these existing properties would pass to the partnership, and each continued to own and possess the respective property while allowing its use in the business. After the partnership ended, Mika claimed that the warehouse and delivery vans had become common partnership property because their agreement created a universal partnership. Was their agreement a universal partnership of all present property rather than a universal partnership of profits?`,
    answer: `No. Their agreement created a universal partnership of profits, not a universal partnership of all present property.`,
    rule: `Under Article 1780 of the Civil Code, a universal partnership of profits comprises all that the partners may acquire by their industry or work during the existence of the partnership. Movable or immovable property that each partner possessed when the contract was celebrated continues to belong exclusively to each partner, although its usufruct passes to the partnership. Under Article 1781, if the articles of universal partnership do not specify its nature, the partnership constitutes only a universal partnership of profits.`,
    application: `Here, Brent and Mika agreed to combine and divide the profits they would earn from their respective businesses and personal industry. Brent already owned the warehouse and Mika already owned the delivery vans when they entered into the partnership, and they did not agree to transfer ownership of those properties to the partnership. Under Article 1780, the existing properties therefore remained exclusively theirs, respectively, even though their use could benefit the partnership.`,
    conclusion: `Thus, Brent and Mika created a universal partnership of profits, not a universal partnership of all present property, and ownership of the warehouse and delivery vans remained with their respective owners.`,
  },
  {
    num: 8,
    subject: 'Particular partnership for development and sale of a parcel of land — Article 1783',
    scenario: `A and B executed a public instrument establishing a partnership to develop and sell a single parcel of land in the Philippines, with a signed inventory of the contributed land attached to the instrument. A contributed the land, while B contributed the funds required for surveying, construction, and marketing. They agreed to divide the net proceeds from the sale of the completed units. After completing the project, A claimed that their agreement could not establish a particular partnership because it involved only one real-estate project. Is the development and sale of the parcel a specific undertaking that may constitute the object of a particular partnership?`,
    answer: `Yes, the development and sale of the parcel is a specific undertaking that may constitute the object of a particular partnership.`,
    rule: `Under Article 1783 of the Civil Code, a particular partnership has for its object determinate things, their use or fruits, a specific undertaking, or the exercise of a profession or vocation.`,
    application: `Here, A and B agreed to undertake one defined project: the development and sale of a particular parcel of land. A contributed the land, while B contributed the funds necessary to complete and market the project. The limitation of their venture to a single real-estate project does not prevent the formation of a particular partnership because Article 1783 expressly recognizes a specific undertaking as its proper object.`,
    conclusion: `Thus, A and B may form a particular partnership for the specific undertaking of developing and selling the parcel of land.`,
  },
  {
    num: 9,
    subject: 'Separate juridical personality of a partnership — Article 1768',
    scenario: `While operating a construction venture in Quezon City, Belle Mariano and Donny Pangilinan formed a partnership that entered into a ₱4,000,000 supply contract in the partnership’s own name. Both partners personally negotiated with the supplier, signed several delivery receipts, and later used their individual bank accounts to advance partial payments when partnership funds were temporarily insufficient. After the partnership defaulted, the supplier sued Belle and Donny directly, arguing that their personal participation in the transaction showed that the partnership was merely their business arrangement and had no separate legal existence. Donny agreed and insisted that only the individual partners could be treated as parties to the contract. Is Donny correct?`,
    answer: `No. Donny is not correct because the partnership has a juridical personality separate and distinct from its partners.`,
    rule: `Under Article 1768 of the Civil Code, the partnership has a juridical personality separate and distinct from that of each partner. In Saludo, Jr. v. Philippine National Bank, G.R. No. 193138, August 20, 2018, the Supreme Court held that “[t]he perfection and validity of a contract of partnership brings about the creation of a juridical person separate and distinct from the individuals comprising the partnership.”`,
    application: `Here, the supply contract was executed in the partnership’s own name. Although Belle and Donny personally negotiated with the supplier, signed delivery receipts, and advanced payments from their individual accounts, those circumstances do not erase the partnership’s separate juridical personality. The partnership remained a juridical person distinct from the individuals composing it.`,
    conclusion: `Thus, Donny is not correct. The partnership has a juridical personality separate and distinct from Belle and Donny.`,
  },
  {
    num: 10,
    subject: 'General partner acting contrary to a limited partnership certificate — Article 1850(1)',
    scenario: `A and B formed a limited partnership in which A was the general partner and B was the sole limited partner. The partnership certificate stated that its business was limited to the sale of medical supplies and that it would not engage in real-estate development. Without B’s written consent or ratification, A used partnership funds to acquire land for a real-estate development project and signed documents in the partnership’s name for that purpose. Did A have authority to undertake the real-estate development project on behalf of the limited partnership without B’s written consent or ratification?`,
    answer: `No, A had no authority to undertake the real-estate development project on behalf of the limited partnership without B’s written consent or ratification.`,
    rule: `Under Article 1850(1) of the Civil Code, a general partner has no authority, without the written consent or ratification of all the limited partners, to do any act in contravention of the certificate of limited partnership.`,
    application: `Here, the certificate expressly limited the partnership’s business to the sale of medical supplies and prohibited it from engaging in real-estate development. Nevertheless, A used partnership funds to acquire land and signed documents in the partnership’s name for a real-estate development project. Because these acts contravened the partnership certificate, A could not undertake them without the written consent or ratification of B, the sole limited partner.`,
    conclusion: `Thus, A had no authority to undertake the real-estate development project on behalf of the limited partnership without B’s written consent or ratification.`,
  },
  {
    num: 11,
    subject: 'Industrial partner conducting separate business — Article 1789',
    scenario: `A and B contributed capital, while C contributed industry, to a partnership formed in the Philippines to operate a retail pharmacy. Without the partnership’s express permission, C opened and operated a separate retail pharmacy for C’s own account and earned profits from it. Upon discovering C’s separate business, A and B proposed either to exclude C from the partnership or to avail themselves of the profits C had earned, with damages in either case. Is their proposed election authorized under the Civil Code?`,
    answer: `Yes, A and B may either exclude C from the partnership or avail themselves of the profits C earned from the separate pharmacy, with a right to damages in either case.`,
    rule: `Under Article 1789 of the Civil Code, an industrial partner cannot engage in business for himself or herself unless the partnership expressly permits it. If the industrial partner does so, the capitalist partners may either exclude the industrial partner from the partnership or avail themselves of the benefits obtained in violation of the prohibition, with a right to damages in either case.`,
    application: `Here, C was the industrial partner and operated a separate retail pharmacy for C’s own account without the partnership’s express permission. C therefore violated the prohibition under Article 1789. Consequently, A and B, as the capitalist partners, may either exclude C from the partnership or avail themselves of the profits C obtained from the separate pharmacy. They may also claim damages under either remedy.`,
    conclusion: `Thus, A and B may either exclude C from the partnership or avail themselves of the profits C earned from the separate pharmacy, with a right to damages in either case.`,
  },
  {
    num: 12,
    subject: 'Managing partner acting against a known restriction on authority — Article 1818',
    scenario: `A, B, and C formed a partnership in the Philippines to distribute agricultural equipment. Their partnership agreement appointed A as manager but prohibited A from selling partnership equipment below a stated minimum price without the consent of B and C. Despite this restriction, A sold several units to D at a substantially lower price without obtaining the required consent. Before completing the transaction, D knew that A’s authority was subject to the minimum-price restriction. Was the partnership bound by A’s sale to D?`,
    answer: `No, the partnership was not bound by A’s sale to D.`,
    rule: `Under Article 1818 of the Civil Code, no act of a partner performed in contravention of a restriction on authority shall bind the partnership with respect to persons having knowledge of the restriction.`,
    application: `Here, A’s authority as manager was expressly restricted because A could not sell partnership equipment below the stated minimum price without the consent of B and C. A nevertheless sold several units to D below that price without obtaining the required consent. Because D knew of the restriction before completing the transaction, A’s unauthorized sale did not bind the partnership as against D.`,
    conclusion: `Thus, the partnership was not bound by A’s sale because A violated a restriction on authority of which D had knowledge.`,
  },
  {
    num: 13,
    subject: 'Partner liability for damage caused by fault or negligence — Article 1794',
    scenario: `A, B, and C formed a partnership in the Philippines to operate a cold-storage facility. The partnership assigned A to supervise and maintain its refrigeration equipment. Despite repeated warnings that one refrigeration unit required immediate repair, A neither arranged the repair nor took measures to protect the goods stored in the facility. The unit subsequently malfunctioned, causing damage to the partnership’s goods and resulting in financial loss. A denied responsibility and argued that the malfunction was an unavoidable equipment failure. Is A liable to the partnership for the resulting loss?`,
    answer: `Yes, A is liable to the partnership for the loss caused by A’s fault.`,
    rule: `Under Article 1794 of the Civil Code, every partner is responsible to the partnership for damages suffered by it through the partner’s fault. The partner cannot compensate such damages with the profits and benefits earned for the partnership through the partner’s industry.`,
    application: `Here, A was responsible for supervising and maintaining the refrigeration equipment. Despite repeated warnings that the unit required immediate repair, A failed to arrange the repair or take measures to protect the stored goods. The unit then malfunctioned and damaged the partnership’s goods. A’s claim that the malfunction was unavoidable fails because A had received prior warnings and could have acted to repair the unit or protect the goods.`,
    conclusion: `Thus, A is liable to the partnership under Article 1794 for the financial loss caused by A’s failure to act despite the repeated warnings.`,
  },
  {
    num: 14,
    subject: 'Liability of an apparent partner by estoppel — Article 1825',
    scenario: `A and B operated a business in the Philippines under the name “A and B Trading,” although no actual partnership existed between them. They represented to C, a supplier, that they were partners in the business. Relying on that representation, C delivered merchandise on credit to the apparent partnership. After the obligation became due, A and B failed to pay, and A denied liability on the ground that no partnership had been formally organized. Is A liable to C as a partner by estoppel?`,
    answer: `Yes, A is liable to C as a partner by estoppel.`,
    rule: `Under Article 1825 of the Civil Code, a person who represents himself or herself, or consents to being represented, as a partner in an existing partnership or with persons who are not actual partners is liable to anyone to whom the representation is made and who, relying on it, gives credit to the actual or apparent partnership.`,
    application: `Here, A represented to C that A and B were partners in “A and B Trading.” C relied on that representation and delivered merchandise to the apparent partnership on credit. Because A’s representation induced C to extend credit, A cannot avoid liability by claiming that no actual partnership had been formally organized.`,
    conclusion: `Thus, A is liable to C as a partner by estoppel for the unpaid merchandise delivered on credit.`,
  },
  {
    num: 15,
    subject: 'Undisclosed internal credit restriction and mutual agency — Article 1818',
    scenario: `A and B are partners in a Philippine business that regularly purchases office supplies for resale. Their partnership agreement placed an internal limit on the amount of credit purchases that either partner could make without the other partner’s consent, but this restriction was not disclosed to third persons. Acting in the partnership’s name, A entered into a credit agreement with C, a supplier, to purchase office supplies for resale in an amount exceeding the internal limit. C had no knowledge that A’s authority was restricted. After the partnership failed to pay, B argued that the agreement did not bind the partnership because A had exceeded the internal limitation. Was the partnership bound by A’s credit agreement with C?`,
    answer: `Yes, the partnership was bound by A’s credit agreement with C.`,
    rule: `Under Article 1818 of the Civil Code, every partner is an agent of the partnership for the purpose of its business. An act of a partner that apparently carries on the partnership business in the usual way binds the partnership unless the partner had no authority to act in the particular matter and the person dealing with the partner knew that the partner lacked authority.`,
    application: `Here, the partnership regularly purchased office supplies for resale, and A entered into the credit agreement in the partnership’s name for the same purpose. The transaction therefore apparently carried on the partnership’s business in the usual way. Although A exceeded the internal limitation on credit purchases, C had no knowledge of that restriction. Consequently, the undisclosed limitation did not prevent A’s act from binding the partnership as to C.`,
    conclusion: `Thus, the partnership was bound by A’s credit agreement with C because the transaction was within the usual course of its business and C had no knowledge of the restriction on A’s authority.`,
  },
];

async function runAudit() {
  console.log('================================================================================');
  console.log('       GENUINE 15-QUESTION SOURCE INTEGRITY & V3 INFERENCE PROVENANCE AUDIT     ');
  console.log('================================================================================\n');

  // 1. Fetch DB Questions (TEST_1)
  const dbQuestions = await prisma.question.findMany({
    where: { testSet: 'TEST_1' },
    orderBy: { orderIndex: 'asc' },
  });

  console.log(`Database TEST_1 questions count: ${dbQuestions.length}`);
  console.log(`PDF Reference questions count:   ${PDF_QUESTIONS.length}\n`);

  if (dbQuestions.length !== 15 || PDF_QUESTIONS.length !== 15) {
    throw new Error('Expected exactly 15 questions in DB and PDF');
  }

  // 2. Fetch all 315 official V3 evaluations
  const v3Evals = await prisma.evaluation.findMany({
    where: { researchVersion: 'V3', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    orderBy: { createdAt: 'asc' },
  });
  console.log(`Official V3 evaluations count:   ${v3Evals.length} (Target: 315)\n`);

  // 3. Detailed per-question comparison
  const questionReports: any[] = [];

  for (let i = 0; i < 15; i++) {
    const pdf = PDF_QUESTIONS[i];
    const db = dbQuestions[i];

    // Scenario Comparisons
    const pdfScenarioRaw = pdf.scenario;
    const dbScenarioRaw = db.scenario;
    const rawScenarioExactMatch = pdfScenarioRaw === dbScenarioRaw;
    const normPdfScenario = normalize(pdfScenarioRaw);
    const normDbScenario = normalize(dbScenarioRaw);
    const normScenarioMatch = normPdfScenario === normDbScenario;

    // Model Answer Component Comparisons
    const normPdfAns = normalize(pdf.answer);
    const normDbAns = normalize(db.answerComponent || '');
    const ansMatch = normPdfAns === normDbAns;

    const normPdfRule = normalize(pdf.rule);
    const normDbRule = normalize(db.ruleComponent || '');
    const ruleMatch = normPdfRule === normDbRule;

    const normPdfApp = normalize(pdf.application);
    const normDbApp = normalize(db.applicationComponent || '');
    const appMatch = normPdfApp === normDbApp;

    const normPdfConc = normalize(pdf.conclusion);
    const normDbConc = normalize(db.conclusionComponent || '');
    const concMatch = normPdfConc === normDbConc;

    const allModelAnswerComponentsMatch = ansMatch && ruleMatch && appMatch && concMatch;

    // Snapshot comparisons in V3 evaluations for this question
    const qEvals = v3Evals.filter(e => e.questionId === db.id);
    let snapshotExactMatchCount = 0;
    let snapshotNormMatchCount = 0;
    let snapshotScenarioMatchCount = 0;
    let snapshotModelAnswerMatchCount = 0;

    for (const ev of qEvals) {
      try {
        const snap = JSON.parse(ev.questionSnapshot);
        const snapScenario = snap.scenario || '';
        const snapNormScenario = normalize(snapScenario);
        if (snapScenario === dbScenarioRaw) snapshotScenarioMatchCount++;
        if (snapNormScenario === normPdfScenario) snapshotNormMatchCount++;
        
        // check snap model answer
        const snapAns = normalize(snap.answerComponent || snap.modelAnswer || '');
        const snapRule = normalize(snap.ruleComponent || '');
        const snapApp = normalize(snap.applicationComponent || '');
        const snapConc = normalize(snap.conclusionComponent || '');

        const snapAracMatch = (
          snapAns === normPdfAns &&
          snapRule === normPdfRule &&
          snapApp === normPdfApp &&
          snapConc === normPdfConc
        );
        if (snapAracMatch) snapshotModelAnswerMatchCount++;

        if (snapScenario === dbScenarioRaw && snapAracMatch) {
          snapshotExactMatchCount++;
        }
      } catch (e) {}
    }

    // Hashes
    const pdfScenarioHash = sha256(pdfScenarioRaw);
    const dbScenarioHash = sha256(dbScenarioRaw);
    const normPdfScenarioHash = sha256(normPdfScenario);
    const normDbScenarioHash = sha256(normDbScenario);

    questionReports.push({
      num: pdf.num,
      code: db.code,
      id: db.id,
      title: db.title,
      subject: pdf.subject,
      pdf150: pdfScenarioRaw.slice(0, 150),
      db150: dbScenarioRaw.slice(0, 150),
      rawScenarioExactMatch,
      normScenarioMatch,
      scenarioDiffExcerpt: !normScenarioMatch ? `PDF: "${normPdfScenario.slice(0, 80)}" vs DB: "${normDbScenario.slice(0, 80)}"` : 'None',
      ansMatch,
      ruleMatch,
      appMatch,
      concMatch,
      allModelAnswerComponentsMatch,
      modelAnswerDiffExcerpt: !allModelAnswerComponentsMatch ? `Ans:${ansMatch}, Rule:${ruleMatch}, App:${appMatch}, Conc:${concMatch}` : 'None',
      evalsCount: qEvals.length,
      snapshotScenarioMatchCount,
      snapshotNormMatchCount,
      snapshotModelAnswerMatchCount,
      snapshotExactMatchCount,
      pdfScenarioHash,
      dbScenarioHash,
      normPdfScenarioHash,
      normDbScenarioHash,
    });
  }

  // 4. Print Table of Results
  console.log('--- DETAILED PER-QUESTION AUDIT RESULTS ---\n');
  for (const r of questionReports) {
    console.log(`[Q${String(r.num).padStart(2, '0')}] Code: ${r.code} | ID: ${r.id}`);
    console.log(`  Subject:               ${r.subject}`);
    console.log(`  Title in DB:           "${r.title}"`);
    console.log(`  PDF First 150 chars:   "${r.pdf150}..."`);
    console.log(`  DB First 150 chars:    "${r.db150}..."`);
    console.log(`  Scenario Exact Raw:    ${r.rawScenarioExactMatch ? 'MATCH (Exact Raw)' : 'DIFF (Whitespace/Linebreak)'}`);
    console.log(`  Scenario Normalized:   ${r.normScenarioMatch ? 'PERFECT MATCH ✓' : 'DIFF DETECTED ✗'}`);
    console.log(`  Model Answer (ARAC):   ${r.allModelAnswerComponentsMatch ? 'PERFECT MATCH (All 4 parts) ✓' : 'DIFF DETECTED ✗'}`);
    console.log(`  V3 Evaluations Linked: ${r.evalsCount} / 21`);
    console.log(`  V3 Snapshot Concord:   ${r.snapshotNormMatchCount} / ${r.evalsCount} match PDF scenario, ${r.snapshotModelAnswerMatchCount} / ${r.evalsCount} match PDF ARAC`);
    console.log(`  PDF Scenario Hash:     ${r.pdfScenarioHash}`);
    console.log(`  DB Scenario Hash:      ${r.dbScenarioHash}`);
    console.log(`  Norm Scenario Hash:    ${r.normPdfScenarioHash} (Matches DB: ${r.normPdfScenarioHash === r.normDbScenarioHash})`);
    console.log('');
  }

  // 5. Check V1 and V2 Question Consistency
  console.log('--- HISTORICAL V1 & V2 QUESTION CONSISTENCY AUDIT ---');
  const v1Evals = await prisma.evaluation.findMany({
    where: { datasetType: 'OFFICIAL_STUDENT_RETEST', isDemo: false },
    select: { questionId: true, questionSnapshot: true, researchVersion: true }
  });
  const v2Evals = await prisma.evaluation.findMany({
    where: { researchVersion: 'V2', datasetType: 'OFFICIAL_STUDENT_EVALUATION', isDemo: false },
    select: { questionId: true, questionSnapshot: true, researchVersion: true }
  });

  const v1QuestionIds = new Set(v1Evals.map(e => e.questionId));
  const v2QuestionIds = new Set(v2Evals.map(e => e.questionId));
  const v3QuestionIds = new Set(v3Evals.map(e => e.questionId));
  const dbTest1Ids = new Set(dbQuestions.map(q => q.id));

  console.log(`V1 Total Evaluations: ${v1Evals.length} across ${v1QuestionIds.size} distinct question IDs`);
  console.log(`V2 Total Evaluations: ${v2Evals.length} across ${v2QuestionIds.size} distinct question IDs`);
  console.log(`V3 Total Evaluations: ${v3Evals.length} across ${v3QuestionIds.size} distinct question IDs`);
  console.log(`Current DB TEST_1 has: ${dbTest1Ids.size} distinct question IDs`);

  let v1MatchesDbTest1 = true;
  for (const id of v1QuestionIds) {
    if (!dbTest1Ids.has(id)) {
      v1MatchesDbTest1 = false;
      console.log(`  V1 uses question ID not in current TEST_1: ${id}`);
    }
  }
  let v2MatchesDbTest1 = true;
  for (const id of v2QuestionIds) {
    if (!dbTest1Ids.has(id)) {
      v2MatchesDbTest1 = false;
      console.log(`  V2 uses question ID not in current TEST_1: ${id}`);
    }
  }
  let v3MatchesDbTest1 = true;
  for (const id of v3QuestionIds) {
    if (!dbTest1Ids.has(id)) {
      v3MatchesDbTest1 = false;
      console.log(`  V3 uses question ID not in current TEST_1: ${id}`);
    }
  }

  console.log(`V1 Question IDs match DB TEST_1 exactly: ${v1MatchesDbTest1}`);
  console.log(`V2 Question IDs match DB TEST_1 exactly: ${v2MatchesDbTest1}`);
  console.log(`V3 Question IDs match DB TEST_1 exactly: ${v3MatchesDbTest1}`);

  // Summary counts
  const all15NormMatch = questionReports.every(r => r.normScenarioMatch && r.allModelAnswerComponentsMatch);
  const all315V3SnapshotsMatch = questionReports.every(r => r.snapshotNormMatchCount === 21 && r.snapshotModelAnswerMatchCount === 21);

  console.log('\n================================================================================');
  console.log('FINAL GENUINE AUDIT VERDICT:');
  console.log(`- 15/15 PDF Scenarios Normalized Match DB: ${all15NormMatch}`);
  console.log(`- 15/15 PDF Model Answers (ARAC) Match DB: ${all15NormMatch}`);
  console.log(`- 315/315 V3 Evaluations Snapshot Match:    ${all315V3SnapshotsMatch}`);
  console.log(`- V1, V2, V3 Question ID Consistency:     ${v1MatchesDbTest1 && v2MatchesDbTest1 && v3MatchesDbTest1}`);
  console.log('================================================================================\n');

  // Save json audit results for reporting
  fs.writeFileSync(
    'reports/genuine_15_question_audit_evidence.json',
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        all15NormMatch,
        all315V3SnapshotsMatch,
        v1MatchesDbTest1,
        v2MatchesDbTest1,
        v3MatchesDbTest1,
        questionReports,
      },
      null,
      2
    ),
    'utf8'
  );
  console.log('Saved audit evidence to reports/genuine_15_question_audit_evidence.json');
}

runAudit()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
