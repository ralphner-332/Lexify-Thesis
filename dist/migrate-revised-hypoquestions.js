"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const AUTHORITATIVE_PDF_QUESTIONS = [
    {
        num: 1,
        code: 'TEST1-Q01',
        title: 'Partnership Formation: Lending Agreement vs. Capital Contribution',
        subject: 'Philippine Partnership Law',
        topic: 'Formation',
        scenario: 'Alyssa Valdez gave Bam Aquino ₱1,000,000 to finance his lending business under a written agreement requiring him to pay her a fixed monthly amount as interest and return the principal upon demand. Alyssa did not participate in managing the business, bind Bam in transactions, or agree to share in its losses. When Bam later failed to return the ₱1,000,000, he claimed that the amount was a capital contribution and that Alyssa was his partner. Was a partnership created between Alyssa and Bam?',
        answer: 'No. A partnership was not created between Alyssa and Bam.',
        rule: 'Under Article 1767 of the Civil Code, a partnership requires an agreement to contribute money, property, or industry to a common fund with the intention of dividing profits. In Santiago v. Garcia, G.R. No. 228356, March 9, 2020, the Supreme Court held that there must be an unmistakable intention to form a partnership and that the absence of profit sharing and mutual agency militates against its existence.',
        application: 'Here, Alyssa was entitled only to fixed monthly interest and the return of her principal. She did not agree to share profits or losses and had no authority to bind Bam in the ordinary course of the lending business. These circumstances do not show an intention to form a partnership.',
        conclusion: 'Thus, Alyssa and Bam did not form a partnership.',
        provisions: ['Article 1767, Civil Code'],
        caseCitations: ['Santiago v. Garcia, G.R. No. 228356, March 9, 2020'],
        statutoryElements: [
            'Agreement to contribute money, property, or industry to a common fund',
            'Intention of dividing profits among partners',
            'Unmistakable intention to form a partnership',
            'Mutual agency',
        ],
        conceptVariations: ['No partnership created', 'Loan agreement with interest', 'Absence of profit sharing and mutual agency'],
        assignToTest1: true,
        matchKey: 'Alyssa Valdez',
    },
    {
        num: 2,
        code: 'TEST1-Q02',
        title: 'Co-Ownership vs. Partnership: Sharing Payments from Inherited Land',
        subject: 'Philippine Partnership Law',
        topic: 'Rules for Determining Existence',
        scenario: 'A, B, and C inherited an undivided parcel of land in the Philippines. Without agreeing to contribute the land to a common fund or to operate a business together, they allowed D to use the property as a parking area in exchange for monthly payments. A, B, and C divided the payments according to their respective ownership shares. A later claimed that their receipt and division of the payments established a partnership, while B and C maintained that they remained co-owners of the land. Was a partnership formed among A, B, and C by reason of their co-ownership and division of the payments derived from the property?',
        answer: 'No, a partnership was not formed among A, B, and C by reason of their co-ownership and division of the payments derived from the property.',
        rule: 'Under Article 1769(2) of the Civil Code, co-ownership or co-possession does not by itself establish a partnership, regardless of whether the co-owners or co-possessors share any profits made from the use of the property.',
        application: 'Here, A, B, and C inherited the land as co-owners and allowed D to use it as a parking area. They divided the resulting payments according to their respective ownership shares. They did not agree to contribute the land to a common fund or to operate a business as partners. Therefore, their co-ownership and division of the payments did not by themselves establish a partnership.',
        conclusion: 'Thus, A, B, and C remained co-owners of the land, and no partnership arose from their sharing of the payments derived from its use.',
        provisions: ['Article 1769(2), Civil Code'],
        statutoryElements: [
            'Co-ownership or co-possession does not by itself establish a partnership',
            'Sharing of gross returns or profits does not by itself establish partnership',
            'Absence of agreement to contribute to a common fund',
        ],
        conceptVariations: ['Remained co-owners', 'No partnership formed by reason of co-ownership', 'Sharing payments derived from property'],
        assignToTest1: true,
        matchKey: 'undivided parcel of land',
    },
    {
        num: 3,
        code: 'TEST1-Q03',
        title: 'Secret Articles of Partnership: Lack of Juridical Personality',
        subject: 'Philippine Partnership Law',
        topic: 'Juridical Personality & Formalities',
        scenario: 'A, B, and C agreed to conduct a trading activity in the Philippines under articles that they kept secret among themselves. Their agreement authorized any member to enter into contracts with third persons in that member’s own name. Acting under the agreement, A entered into a supply contract with D in A’s own name. B and C later claimed that their association possessed a juridical personality separate from its members. Is the association a juridical person separate and distinct from A, B, and C?',
        answer: 'No, the association has no juridical personality separate and distinct from A, B, and C.',
        rule: 'Under Article 1775 of the Civil Code, associations and societies whose articles are kept secret among the members, and wherein any member may contract in his or her own name with third persons, have no juridical personality and are governed by the provisions relating to co-ownership.',
        application: 'Here, A, B, and C kept the articles governing their association secret among themselves. Their agreement also authorized any member to contract with third persons in that member’s own name, as A did when contracting with D. These circumstances bring the association within Article 1775.',
        conclusion: 'Thus, the association has no juridical personality separate and distinct from A, B, and C and is governed by the provisions relating to co-ownership.',
        provisions: ['Article 1775, Civil Code'],
        statutoryElements: [
            'Articles kept secret among members',
            'Member contracting in own name with third persons',
            'No juridical personality separate and distinct from members',
            'Governed by provisions relating to co-ownership',
        ],
        conceptVariations: ['No separate juridical personality', 'Governed by provisions relating to co-ownership', 'Secret articles'],
        assignToTest1: true,
        matchKey: 'kept secret among themselves',
    },
    {
        num: 4,
        code: 'TEST1-Q04',
        title: 'Delectus Personae: Transfer of Partnership Interest',
        subject: 'Philippine Partnership Law',
        topic: 'Relations of Partners',
        scenario: 'A restaurant partnership formed by Mikee Quintos, Gretchen Ho, and Erwan Heussaff required the unanimous consent of the partners before admitting anyone new. Erwan later transferred his entire partnership interest to Kiefer Ravena without obtaining the consent of the other two. Kiefer then demanded access to the partnership records and insisted on participating in the restaurant\'s management as a partner. Did Kiefer become a partner by virtue of the transfer?',
        answer: 'No. Kiefer did not become a partner by virtue of the transfer.',
        rule: 'Under the principle of delectus personae, partnership is founded on the partners\' mutual choice of the persons with whom they associate. Consistent with this principle, Article 1804 of the Civil Code provides that a partner may associate another person with him in his share, but that person cannot be admitted into the partnership without the consent of all the other partners. Article 1813 further provides that the transfer of a partner\'s entire interest does not, by itself, entitle the transferee to participate in the management or administration of the partnership.',
        application: 'Here, Erwan transferred his partnership interest to Kiefer without the consent of Mikee and Gretchen. Under delectus personae, Kiefer cannot compel them to accept him as a partner merely because he acquired Erwan\'s partnership interest. The transfer may give Kiefer the economic benefits attached to the assigned interest, but it does not confer partnership status or management rights.',
        conclusion: 'Thus, Kiefer did not become a partner because delectus personae requires the consent of the existing partners to the admission of a new partner.',
        provisions: ['Article 1804, Civil Code', 'Article 1813, Civil Code'],
        statutoryElements: [
            'Principle of delectus personae',
            'Consent of all existing partners required for admission of new partner',
            'Transfer of interest does not entitle transferee to participate in management',
        ],
        conceptVariations: ['Did not become a partner', 'Delectus personae requires consent', 'Transfer of interest confers no management rights'],
        assignToTest1: true,
        matchKey: 'Mikee Quintos',
    },
    {
        num: 5,
        code: 'TEST1-Q05',
        title: 'Mutual Agency: Authority of Partner in Ordinary Course of Business',
        subject: 'Philippine Partnership Law',
        topic: 'Relations with Third Persons',
        scenario: 'During the construction of a commercial building in Makati, Atom Araullo, Gretchen Fullido, and EJ Obiena operated the project through a partnership. Their partnership agreement neither assigned particular management duties to any partner nor required unanimous approval for ordinary business transactions. When the project needed additional construction machinery, Atom leased the necessary equipment from a local supplier in the partnership’s name. Gretchen later refused to honor the lease, arguing that Atom could not bind the partnership without first securing the approval of the other partners. Did Atom have authority to bind the partnership to the equipment lease?',
        answer: 'Yes. Atom had authority to bind the partnership to the equipment lease.',
        rule: 'Under Article 1818 of the Civil Code, every partner is an agent of the partnership for the purpose of its business. In Mendoza v. Paule, G.R. No. 175885, February 13, 2009, the Supreme Court stated that every partner is an agent of the partnership for its business and that each partner may separately execute acts of administration unless their respective duties have been specified or the partners have stipulated that one may not act without the consent of all the others.',
        application: 'Here, the partnership agreement did not assign specific management duties or require the consent of all partners before entering into ordinary business transactions. Atom leased construction machinery needed for the partnership’s ongoing construction project. Since the lease was an act of administration connected with the partnership business, Atom could undertake it as an agent of the partnership without first obtaining Gretchen’s and EJ’s approval.',
        conclusion: 'Thus, Atom had authority to bind the partnership to the equipment lease under the mutual agency rule.',
        provisions: ['Article 1818, Civil Code'],
        caseCitations: ['Mendoza v. Paule, G.R. No. 175885, February 13, 2009'],
        statutoryElements: [
            'Every partner is an agent of the partnership for its business',
            'Acts of administration executed separately unless duties specified',
            'Mutual agency rule binds partnership in ordinary course of business',
        ],
        conceptVariations: ['Had authority to bind the partnership', 'Mutual agency rule', 'Act of administration in ordinary business'],
        assignToTest1: true,
        matchKey: 'Atom Araullo',
    },
    {
        num: 6,
        code: 'TEST1-Q06',
        title: 'Universal Partnership of All Present Property: Requisites and Effects',
        subject: 'Philippine Partnership Law',
        topic: 'Universal Partnership',
        scenario: 'Before starting their joint real estate venture in Cebu City, Hidilyn Diaz and Vico Sotto agreed to place in a common fund all the properties they already owned. Hidilyn contributed her residential house and lot, while Vico contributed his commercial building and lot. Their agreement provided that the existing properties would become common property and that they would divide both the properties and the profits generated from them. Did Hidilyn and Vico create a universal partnership of all present property?',
        answer: 'Yes. Hidilyn and Vico created a universal partnership of all present property.',
        rule: 'Under Article 1778 of the Civil Code, a universal partnership of all present property exists when the partners contribute all the property that actually belongs to them to a common fund, with the intention of dividing the same among themselves, as well as all the profits they may acquire therewith. Article 1779 further provides that the property belonging to each partner at the time the partnership is constituted becomes common property of all the partners, together with the profits they may acquire therewith.',
        application: 'Here, Hidilyn and Vico agreed to place in a common fund all the properties they already owned when the partnership was constituted. They further agreed that these properties would become common property and that they would divide both the properties and the profits generated from them. Their agreement therefore contains the characteristics of a universal partnership of all present property under Articles 1778 and 1779.',
        conclusion: 'Thus, Hidilyn and Vico created a universal partnership of all present property.',
        provisions: ['Article 1778, Civil Code', 'Article 1779, Civil Code'],
        statutoryElements: [
            'Universal partnership of all present property',
            'Contribution of all property actually belonging to partners to common fund',
            'Existing property becomes common property of all partners',
            'Intention to divide properties and profits acquired therewith',
        ],
        conceptVariations: ['Created a universal partnership of all present property', 'Common fund of all present properties', 'Articles 1778 and 1779'],
        assignToTest1: true,
        matchKey: 'Hidilyn Diaz',
    },
    {
        num: 7,
        code: 'TEST1-Q07',
        title: 'Universal Partnership: Profits vs. All Present Property Presumption',
        subject: 'Philippine Partnership Law',
        topic: 'Universal Partnership',
        scenario: 'While operating separate businesses, Brent Manalo and Mika Salamanca agreed to combine and divide equally all profits they would earn from their businesses and personal industry during the existence of their partnership. At the time of the agreement, Brent already owned a commercial warehouse, while Mika already owned several delivery vans used in her business. Their agreement did not provide that ownership of these existing properties would pass to the partnership, and each continued to own and possess the respective property while allowing its use in the business. After the partnership ended, Mika claimed that the warehouse and delivery vans had become common partnership property because their agreement created a universal partnership. Was their agreement a universal partnership of all present property rather than a universal partnership of profits?',
        answer: 'No. Their agreement created a universal partnership of profits, not a universal partnership of all present property.',
        rule: 'Under Article 1780 of the Civil Code, a universal partnership of profits comprises all that the partners may acquire by their industry or work during the existence of the partnership. Movable or immovable property that each partner possessed when the contract was celebrated continues to belong exclusively to each partner, although its usufruct passes to the partnership. Under Article 1781, if the articles of universal partnership do not specify its nature, the partnership constitutes only a universal partnership of profits.',
        application: 'Here, Brent and Mika agreed to combine and divide the profits they would earn from their respective businesses and personal industry. Brent already owned the warehouse and Mika already owned the delivery vans when they entered into the partnership, and they did not agree to transfer ownership of those properties to the partnership. Under Article 1780, the existing properties therefore remained exclusively theirs, respectively, even though their use could benefit the partnership.',
        conclusion: 'Thus, Brent and Mika created a universal partnership of profits, not a universal partnership of all present property, and ownership of the warehouse and delivery vans remained with their respective owners.',
        provisions: ['Article 1780, Civil Code', 'Article 1781, Civil Code'],
        statutoryElements: [
            'Universal partnership of profits comprises acquisitions by industry or work',
            'Property possessed at celebration continues to belong exclusively to each partner',
            'Usufruct passes to partnership',
            'Presumption of universal partnership of profits under Article 1781',
        ],
        conceptVariations: ['Universal partnership of profits', 'Not a universal partnership of all present property', 'Ownership remains with respective owners'],
        assignToTest1: true,
        matchKey: 'Brent Manalo',
    },
    {
        num: 8,
        code: 'TEST1-Q08',
        title: 'Particular Partnership: Development of a Single Parcel of Land',
        subject: 'Philippine Partnership Law',
        topic: 'Particular Partnership',
        scenario: 'A and B executed a public instrument establishing a partnership to develop and sell a single parcel of land in the Philippines, with a signed inventory of the contributed land attached to the instrument. A contributed the land, while B contributed the funds required for surveying, construction, and marketing. They agreed to divide the net proceeds from the sale of the completed units. After completing the project, A claimed that their agreement could not establish a particular partnership because it involved only one real-estate project. Is the development and sale of the parcel a specific undertaking that may constitute the object of a particular partnership?',
        answer: 'Yes, the development and sale of the parcel is a specific undertaking that may constitute the object of a particular partnership.',
        rule: 'Under Article 1783 of the Civil Code, a particular partnership has for its object determinate things, their use or fruits, a specific undertaking, or the exercise of a profession or vocation.',
        application: 'Here, A and B agreed to undertake one defined project: the development and sale of a particular parcel of land. A contributed the land, while B contributed the funds necessary to complete and market the project. The limitation of their venture to a single real-estate project does not prevent the formation of a particular partnership because Article 1783 expressly recognizes a specific undertaking as its proper object.',
        conclusion: 'Thus, A and B may form a particular partnership for the specific undertaking of developing and selling the parcel of land.',
        provisions: ['Article 1783, Civil Code'],
        statutoryElements: [
            'Particular partnership',
            'Object is determinate things, their use or fruits, or a specific undertaking',
            'Development and sale of a single parcel of land constitutes a specific undertaking',
        ],
        conceptVariations: ['Specific undertaking', 'Particular partnership valid', 'Article 1783'],
        assignToTest1: true,
        matchKey: 'develop and sell a single parcel',
    },
    {
        num: 9,
        code: 'TEST1-Q09',
        title: 'Separate Juridical Personality of Partnership',
        subject: 'Philippine Partnership Law',
        topic: 'Juridical Personality',
        scenario: 'While operating a construction venture in Quezon City, Belle Mariano and Donny Pangilinan formed a partnership that entered into a ₱4,000,000 supply contract in the partnership’s own name. Both partners personally negotiated with the supplier, signed several delivery receipts, and later used their individual bank accounts to advance partial payments when partnership funds were temporarily insufficient. After the partnership defaulted, the supplier sued Belle and Donny directly, arguing that their personal participation in the transaction showed that the partnership was merely their business arrangement and had no separate legal existence. Donny agreed and insisted that only the individual partners could be treated as parties to the contract. Is Donny correct?',
        answer: 'No. Donny is not correct because the partnership has a juridical personality separate and distinct from its partners.',
        rule: 'Under Article 1768 of the Civil Code, the partnership has a juridical personality separate and distinct from that of each partner. In Saludo, Jr. v. Philippine National Bank, G.R. No. 193138, August 20, 2018, the Supreme Court held that “[t]he perfection and validity of a contract of partnership brings about the creation of a juridical person separate and distinct from the individuals comprising the partnership.”',
        application: 'Here, the supply contract was executed in the partnership’s own name. Although Belle and Donny personally negotiated with the supplier, signed delivery receipts, and advanced payments from their individual accounts, those circumstances do not erase the partnership’s separate juridical personality. The partnership remained a juridical person distinct from the individuals composing it.',
        conclusion: 'Thus, Donny is not correct. The partnership has a juridical personality separate and distinct from Belle and Donny.',
        provisions: ['Article 1768, Civil Code'],
        caseCitations: ['Saludo, Jr. v. Philippine National Bank, G.R. No. 193138, August 20, 2018'],
        statutoryElements: [
            'Partnership has a juridical personality separate and distinct from partners',
            'Contract executed in partnership name binds the separate entity',
            'Individual acts do not erase juridical personality',
        ],
        conceptVariations: ['Not correct', 'Separate and distinct juridical personality', 'Article 1768', 'Saludo v. PNB'],
        assignToTest1: true,
        matchKey: 'Belle Mariano',
    },
    {
        num: 10,
        code: 'TEST1-Q10',
        title: 'Limited Partnership: General Partner Contravening Certificate',
        subject: 'Philippine Partnership Law',
        topic: 'Limited Partnership',
        scenario: 'A and B formed a limited partnership in which A was the general partner and B was the sole limited partner. The partnership certificate stated that its business was limited to the sale of medical supplies and that it would not engage in real-estate development. Without B’s written consent or ratification, A used partnership funds to acquire land for a real-estate development project and signed documents in the partnership’s name for that purpose. Did A have authority to undertake the real-estate development project on behalf of the limited partnership without B’s written consent or ratification?',
        answer: 'No, A had no authority to undertake the real-estate development project on behalf of the limited partnership without B’s written consent or ratification.',
        rule: 'Under Article 1850(1) of the Civil Code, a general partner has no authority, without the written consent or ratification of all the limited partners, to do any act in contravention of the certificate of limited partnership.',
        application: 'Here, the certificate expressly limited the partnership’s business to the sale of medical supplies and prohibited it from engaging in real-estate development. Nevertheless, A used partnership funds to acquire land and signed documents in the partnership’s name for a real-estate development project. Because these acts contravened the partnership certificate, A could not undertake them without the written consent or ratification of B, the sole limited partner.',
        conclusion: 'Thus, A had no authority to undertake the real-estate development project on behalf of the limited partnership without B’s written consent or ratification.',
        provisions: ['Article 1850(1), Civil Code'],
        statutoryElements: [
            'General partner in limited partnership',
            'No authority without written consent or ratification of all limited partners',
            'Act in contravention of the certificate of limited partnership',
        ],
        conceptVariations: ['No authority without written consent', 'Contravention of partnership certificate', 'Article 1850(1)'],
        assignToTest1: true,
        matchKey: 'medical supplies',
    },
    {
        num: 11,
        code: 'TEST1-Q11',
        title: 'Industrial Partner Engaging in Separate Business: Remedies of Capitalist Partners',
        subject: 'Philippine Partnership Law',
        topic: 'Obligations of Partners',
        scenario: 'A and B contributed capital, while C contributed industry, to a partnership formed in the Philippines to operate a retail pharmacy. Without the partnership’s express permission, C opened and operated a separate retail pharmacy for C’s own account and earned profits from it. Upon discovering C’s separate business, A and B proposed either to exclude C from the partnership or to avail themselves of the profits C had earned, with damages in either case. Is their proposed election authorized under the Civil Code?',
        answer: 'Yes, A and B may either exclude C from the partnership or avail themselves of the profits C earned from the separate pharmacy, with a right to damages in either case.',
        rule: 'Under Article 1789 of the Civil Code, an industrial partner cannot engage in business for himself or herself unless the partnership expressly permits it. If the industrial partner does so, the capitalist partners may either exclude the industrial partner from the partnership or avail themselves of the benefits obtained in violation of the prohibition, with a right to damages in either case.',
        application: 'Here, C was the industrial partner and operated a separate retail pharmacy for C’s own account without the partnership’s express permission. C therefore violated the prohibition under Article 1789. Consequently, A and B, as the capitalist partners, may either exclude C from the partnership or avail themselves of the profits C obtained from the separate pharmacy. They may also claim damages under either remedy.',
        conclusion: 'Thus, A and B may either exclude C from the partnership or avail themselves of the profits C earned from the separate pharmacy, with a right to damages in either case.',
        provisions: ['Article 1789, Civil Code'],
        statutoryElements: [
            'Industrial partner prohibited from engaging in business for himself without express permission',
            'Capitalist partners may exclude industrial partner or avail of benefits/profits',
            'Right to damages under either remedy',
        ],
        conceptVariations: ['Proposed election authorized', 'Exclude or avail of profits with damages', 'Article 1789'],
        assignToTest1: true,
        matchKey: 'retail pharmacy',
    },
    {
        num: 12,
        code: 'TEST1-Q12',
        title: 'Restriction on Managing Partner’s Authority: Third Party with Knowledge',
        subject: 'Philippine Partnership Law',
        topic: 'Relations with Third Persons',
        scenario: 'A, B, and C formed a partnership in the Philippines to distribute agricultural equipment. Their partnership agreement appointed A as manager but prohibited A from selling partnership equipment below a stated minimum price without the consent of B and C. Despite this restriction, A sold several units to D at a substantially lower price without obtaining the required consent. Before completing the transaction, D knew that A’s authority was subject to the minimum-price restriction. Was the partnership bound by A’s sale to D?',
        answer: 'No, the partnership was not bound by A’s sale to D.',
        rule: 'Under Article 1818 of the Civil Code, no act of a partner performed in contravention of a restriction on authority shall bind the partnership with respect to persons having knowledge of the restriction.',
        application: 'Here, A’s authority as manager was expressly restricted because A could not sell partnership equipment below the stated minimum price without the consent of B and C. A nevertheless sold several units to D below that price without obtaining the required consent. Because D knew of the restriction before completing the transaction, A’s unauthorized sale did not bind the partnership as against D.',
        conclusion: 'Thus, the partnership was not bound by A’s sale because A violated a restriction on authority of which D had knowledge.',
        provisions: ['Article 1818, Civil Code'],
        statutoryElements: [
            'Act in contravention of restriction on authority',
            'Third person had knowledge of the restriction',
            'Partnership is not bound by unauthorized act',
        ],
        conceptVariations: ['Partnership not bound', 'Restriction on authority with knowledge', 'Article 1818'],
        assignToTest1: true,
        matchKey: 'agricultural equipment',
    },
    {
        num: 13,
        code: 'TEST1-Q13',
        title: 'Partner’s Liability for Damages Caused by Fault / Negligence',
        subject: 'Philippine Partnership Law',
        topic: 'Obligations of Partners',
        scenario: 'A, B, and C formed a partnership in the Philippines to operate a cold-storage facility. The partnership assigned A to supervise and maintain its refrigeration equipment. Despite repeated warnings that one refrigeration unit required immediate repair, A neither arranged the repair nor took measures to protect the goods stored in the facility. The unit subsequently malfunctioned, causing damage to the partnership’s goods and resulting in financial loss. A denied responsibility and argued that the malfunction was an unavoidable equipment failure. Is A liable to the partnership for the resulting loss?',
        answer: 'Yes, A is liable to the partnership for the loss caused by A’s fault.',
        rule: 'Under Article 1794 of the Civil Code, every partner is responsible to the partnership for damages suffered by it through the partner’s fault. The partner cannot compensate such damages with the profits and benefits earned for the partnership through the partner’s industry.',
        application: 'Here, A was responsible for supervising and maintaining the refrigeration equipment. Despite repeated warnings that the unit required immediate repair, A failed to arrange the repair or take measures to protect the stored goods. The unit then malfunctioned and damaged the partnership’s goods. A’s claim that the malfunction was unavoidable fails because A had received prior warnings and could have acted to repair the unit or protect the goods.',
        conclusion: 'Thus, A is liable to the partnership under Article 1794 for the financial loss caused by A’s failure to act despite the repeated warnings.',
        provisions: ['Article 1794, Civil Code'],
        statutoryElements: [
            'Partner responsible to partnership for damages through fault',
            'Damages cannot be compensated with profits/benefits earned through industry',
            'Failure to act despite repeated warnings constitutes fault',
        ],
        conceptVariations: ['Liable for loss caused by fault', 'Article 1794', 'Partner negligence'],
        assignToTest1: true,
        matchKey: 'cold-storage facility',
    },
    {
        num: 14,
        code: 'TEST1-Q14',
        title: 'Partnership by Estoppel: Liability of Apparent Partner',
        subject: 'Philippine Partnership Law',
        topic: 'Partnership by Estoppel',
        scenario: 'A and B operated a business in the Philippines under the name “A and B Trading,” although no actual partnership existed between them. They represented to C, a supplier, that they were partners in the business. Relying on that representation, C delivered merchandise on credit to the apparent partnership. After the obligation became due, A and B failed to pay, and A denied liability on the ground that no partnership had been formally organized. Is A liable to C as a partner by estoppel?',
        answer: 'Yes, A is liable to C as a partner by estoppel.',
        rule: 'Under Article 1825 of the Civil Code, a person who represents himself or herself, or consents to being represented, as a partner in an existing partnership or with persons who are not actual partners is liable to anyone to whom the representation is made and who, relying on it, gives credit to the actual or apparent partnership.',
        application: 'Here, A represented to C that A and B were partners in “A and B Trading.” C relied on that representation and delivered merchandise to the apparent partnership on credit. Because A’s representation induced C to extend credit, A cannot avoid liability by claiming that no actual partnership had been formally organized.',
        conclusion: 'Thus, A is liable to C as a partner by estoppel for the unpaid merchandise delivered on credit.',
        provisions: ['Article 1825, Civil Code'],
        statutoryElements: [
            'Person represents himself or consents to being represented as partner',
            'Reliance by third person who gives credit',
            'Liability as partner by estoppel',
        ],
        conceptVariations: ['Liable as partner by estoppel', 'Article 1825', 'Estoppel against denying partnership after credit extended'],
        assignToTest1: true,
        matchKey: 'A and B Trading',
    },
    {
        num: 15,
        code: 'TEST1-Q15',
        title: 'Mutual Agency: Undisclosed Internal Credit Restriction',
        subject: 'Philippine Partnership Law',
        topic: 'Relations with Third Persons',
        scenario: 'A and B are partners in a Philippine business that regularly purchases office supplies for resale. Their partnership agreement placed an internal limit on the amount of credit purchases that either partner could make without the other partner’s consent, but this restriction was not disclosed to third persons. Acting in the partnership’s name, A entered into a credit agreement with C, a supplier, to purchase office supplies for resale in an amount exceeding the internal limit. C had no knowledge that A’s authority was restricted. After the partnership failed to pay, B argued that the agreement did not bind the partnership because A had exceeded the internal limitation. Was the partnership bound by A’s credit agreement with C?',
        answer: 'Yes, the partnership was bound by A’s credit agreement with C.',
        rule: 'Under Article 1818 of the Civil Code, every partner is an agent of the partnership for the purpose of its business. An act of a partner that apparently carries on the partnership business in the usual way binds the partnership unless the partner had no authority to act in the particular matter and the person dealing with the partner knew that the partner lacked authority.',
        application: 'Here, the partnership regularly purchased office supplies for resale, and A entered into the credit agreement in the partnership’s name for the same purpose. The transaction therefore apparently carried on the partnership’s business in the usual way. Although A exceeded the internal limitation on credit purchases, C had no knowledge of that restriction. Consequently, the undisclosed limitation did not prevent A’s act from binding the partnership as to C.',
        conclusion: 'Thus, the partnership was bound by A’s credit agreement with C because the transaction was within the usual course of its business and C had no knowledge of the restriction on A’s authority.',
        provisions: ['Article 1818, Civil Code'],
        statutoryElements: [
            'Every partner is an agent of the partnership',
            'Transaction in usual course of partnership business binds partnership',
            'Undisclosed internal restriction does not affect third person lacking knowledge',
        ],
        conceptVariations: ['Partnership was bound', 'Usual course of business', 'Article 1818', 'Undisclosed restriction'],
        assignToTest1: true,
        matchKey: 'office supplies for resale',
    },
    {
        num: 16,
        code: 'BANK-Q16',
        title: 'Duty to Render Full and True Information',
        subject: 'Philippine Partnership Law',
        topic: 'Obligations of Partners',
        scenario: 'A, B, and C formed a partnership in the Philippines to operate a wholesale agricultural-supply business. A managed the partnership’s finances and learned that the partnership had substantial unpaid debts, overdue taxes, and insufficient funds to meet its obligations. B demanded complete information concerning the partnership’s financial condition, but A disclosed only its sales figures and concealed its debts and tax liabilities. Relying on the incomplete disclosure, B approved an additional inventory purchase on credit. Whether A violated the duty to render true and full information concerning matters affecting the partnership?',
        answer: 'Yes, A violated the duty to render true and full information concerning matters affecting the partnership.',
        rule: 'Under Article 1806 of the Civil Code, partners shall render, on demand, true and full information of all things affecting the partnership to any partner or the legal representative of a deceased partner or of a partner under legal disability.',
        application: 'Here, B demanded complete information concerning the partnership’s financial condition. Its substantial unpaid debts, overdue taxes, and insufficient funds directly affected the partnership. A disclosed only the partnership’s sales figures while concealing its debts and tax liabilities. Because the disclosure was incomplete, A failed to render the true and full information demanded by B.',
        conclusion: 'Thus, A violated Article 1806 by withholding material information concerning the partnership’s financial condition from B.',
        provisions: ['Article 1806, Civil Code'],
        statutoryElements: [
            'Partners shall render on demand true and full information of all things affecting the partnership',
            'Concealing debts and tax liabilities violates Article 1806',
        ],
        conceptVariations: ['Violated duty to render true and full information', 'Article 1806'],
        assignToTest1: false,
        matchKey: 'wholesale agricultural-supply business',
    },
    {
        num: 17,
        code: 'BANK-Q17',
        title: 'Validity of Oral Partnership: Absence of SEC Registration',
        subject: 'Philippine Partnership Law',
        topic: 'Formalities of Partnership',
        scenario: 'A and B orally agreed in the Philippines to operate a food-delivery business. A contributed money, while B contributed delivery equipment and services. They agreed to combine their contributions for the business, divide the profits equally, and thereafter began operations. They did not execute a written partnership agreement or register the partnership with the Securities and Exchange Commission. After the business became profitable, A claimed that no partnership existed because their agreement was oral and unregistered. Was a valid partnership formed between A and B?',
        answer: 'Yes, a valid partnership was formed between A and B despite the absence of a written agreement and registration with the Securities and Exchange Commission.',
        rule: 'Under Article 1767 of the Civil Code, a partnership exists when two or more persons bind themselves to contribute money, property, or industry to a common fund with the intention of dividing the profits among themselves. Under Article 1771, a partnership may be constituted in any form unless immovable property or real rights are contributed, in which case a public instrument is necessary. Under Article 1768, a partnership has a juridical personality separate and distinct from that of each partner even when the requirements of the first paragraph of Article 1772 concerning a public instrument and registration with the Securities and Exchange Commission are not complied with.',
        application: 'Here, A contributed money, while B contributed delivery equipment and services to their common food-delivery business. They also agreed to divide the profits equally and began operating the business. These facts satisfy the requirements of Article 1767. Because neither partner contributed immovable property or real rights, their oral agreement was sufficient under Article 1771. Their failure to register the partnership with the Securities and Exchange Commission did not prevent the partnership from acquiring a juridical personality under Article 1768.',
        conclusion: 'Thus, a valid partnership was formed between A and B despite their oral agreement and failure to register the partnership with the Securities and Exchange Commission.',
        provisions: ['Article 1767, Civil Code', 'Article 1768, Civil Code', 'Article 1771, Civil Code', 'Article 1772, Civil Code'],
        statutoryElements: [
            'Partnership constituted in any form unless real property contributed',
            'Juridical personality acquired despite failure to register with SEC',
        ],
        conceptVariations: ['Valid partnership formed', 'Oral agreement valid under Article 1771', 'Article 1768'],
        assignToTest1: false,
        matchKey: 'food-delivery business',
    },
    {
        num: 18,
        code: 'BANK-Q18',
        title: 'Continuation of Partnership Beyond Fixed Term: Partnership at Will',
        subject: 'Philippine Partnership Law',
        topic: 'Partnership at Will',
        scenario: 'A, B, and C formed a partnership in the Philippines to complete a construction project within a fixed term of two years. After the term expired and the project was completed, they continued using the partnership’s equipment, collecting receivables, and undertaking additional construction work without executing a new agreement or settling and liquidating the partnership’s affairs. A later claimed that the partnership and the partners’ existing rights and duties ended upon the expiration of the original term. Was the partnership continued as a partnership at will despite the absence of an express agreement?',
        answer: 'Yes, the partnership was continued as a partnership at will despite the absence of an express agreement.',
        rule: 'Under Article 1785 of the Civil Code, when a partnership for a fixed term or particular undertaking is continued after the termination of the term or undertaking without an express agreement, the partners’ rights and duties remain the same as they were at the time of termination, insofar as they are consistent with a partnership at will. The partners’ continuation of the business without any settlement or liquidation of the partnership affairs is prima facie evidence that the partnership continued.',
        application: 'Here, A, B, and C continued using the partnership’s equipment, collecting receivables, and undertaking additional construction work after the two-year term expired and the original project was completed. They did so without executing a new agreement or settling and liquidating the partnership’s affairs. Their conduct constitutes prima facie evidence that they continued the partnership. Accordingly, their existing rights and duties remained the same insofar as they were consistent with a partnership at will.',
        conclusion: 'Thus, the partnership continued as a partnership at will, and the partners’ rights and duties remained the same insofar as consistent with that form of partnership.',
        provisions: ['Article 1785, Civil Code'],
        statutoryElements: [
            'Continuation of partnership beyond fixed term without express agreement',
            'Prima facie evidence of continuation',
            'Partnership at will under Article 1785',
        ],
        conceptVariations: ['Partnership continued as partnership at will', 'Article 1785', 'Prima facie evidence of continuation'],
        assignToTest1: false,
        matchKey: 'fixed term of two years',
    },
    {
        num: 19,
        code: 'BANK-Q19',
        title: 'Partner as Debtor for Promised Specific Contribution',
        subject: 'Philippine Partnership Law',
        topic: 'Obligations of Partners',
        scenario: 'A and B formed a partnership in the Philippines to operate a food-processing business. Under their written partnership agreement, A promised to contribute a specific delivery vehicle, while B promised to contribute money. A failed to deliver the vehicle and argued that the partnership could not require its delivery because it remained registered in A’s name. The partnership demanded that A comply with the promised contribution. Is A a debtor of the partnership for the delivery vehicle?',
        answer: 'Yes, A is a debtor of the partnership for the delivery vehicle that A promised to contribute.',
        rule: 'Under Article 1786 of the Civil Code, every partner is a debtor of the partnership for whatever the partner has promised to contribute to it.',
        application: 'Here, A expressly promised in the written partnership agreement to contribute the specific delivery vehicle. That promise made A a debtor of the partnership for the vehicle. The fact that the vehicle remained registered in A’s name did not extinguish A’s obligation to make the promised contribution.',
        conclusion: 'Thus, A is a debtor of the partnership for the delivery vehicle and must comply with the promised contribution.',
        provisions: ['Article 1786, Civil Code'],
        statutoryElements: [
            'Every partner is a debtor of the partnership for whatever promised to contribute',
            'Registration in partner name does not extinguish obligation',
        ],
        conceptVariations: ['A is debtor of partnership', 'Obligation to make promised contribution', 'Article 1786'],
        assignToTest1: false,
        matchKey: 'delivery vehicle',
    },
    {
        num: 20,
        code: 'BANK-Q20',
        title: 'Appraisal of Goods Contributed and Subsequent Increase in Value',
        subject: 'Philippine Partnership Law',
        topic: 'Capital Contributions',
        scenario: 'A, B, and C formed a partnership in the Philippines to operate a rice-trading business. Under their partnership agreement, A promised to contribute rice stocks as part of the partnership capital, but the agreement did not prescribe a method for appraising them. A proposed using the price at which A had acquired the stocks, while B and C insisted that experts chosen by the partners should appraise them according to current prices. After A contributed the rice stocks, their market price increased, and A claimed that the increase should accrue solely to A as their original owner. Is the appraisal method proposed by B and C correct, and is the subsequent increase in value for the account of the partnership?',
        answer: 'Yes, the rice stocks must be appraised by experts chosen by the partners according to current prices, and the subsequent increase in value is for the account of the partnership.',
        rule: 'Under Article 1787 of the Civil Code, when all or part of a partner’s capital contribution consists of goods, the goods must be appraised in the manner prescribed by the partnership agreement. In the absence of a stipulation, experts chosen by the partners must appraise the goods according to current prices, and subsequent changes in their value are for the account of the partnership.',
        application: 'Here, A’s contribution consisted of rice stocks, which are goods, and the partnership agreement did not prescribe an appraisal method. Therefore, experts chosen by A, B, and C must appraise the stocks according to current prices. After the rice stocks were contributed, the subsequent increase in their market value became for the account of the partnership and did not accrue solely to A.',
        conclusion: 'Thus, the appraisal method proposed by B and C is correct, and the subsequent increase in the value of the rice stocks is for the account of the partnership.',
        provisions: ['Article 1787, Civil Code'],
        statutoryElements: [
            'Appraisal of contributed goods in prescribed manner or by chosen experts at current prices',
            'Subsequent changes in value are for account of partnership',
        ],
        conceptVariations: ['Appraisal by experts chosen by partners', 'Increase in value for account of partnership', 'Article 1787'],
        assignToTest1: false,
        matchKey: 'rice-trading business',
    },
    {
        num: 21,
        code: 'BANK-Q21',
        title: 'Liability for Interest and Damages on Unpaid Contribution and Withdrawn Funds',
        subject: 'Philippine Partnership Law',
        topic: 'Obligations of Partners',
        scenario: 'A and B formed a partnership in the Philippines to operate a construction-supply business. Under their partnership agreement, A undertook to contribute ₱500,000.00 on January 1 but failed to do so. On March 1, A also withdrew ₱100,000.00 from the partnership coffers and used it for a personal expense. The partnership demanded payment of the promised contribution and the return of the amount withdrawn, together with the corresponding interest and damages. Is A liable for interest and damages on the unpaid contribution beginning January 1 and on the amount withdrawn beginning March 1?',
        answer: 'Yes, A is liable for interest and damages on the unpaid contribution beginning January 1 and on the amount withdrawn beginning March 1.',
        rule: 'Under Article 1788 of the Civil Code, a partner who undertakes to contribute a sum of money and fails to do so becomes liable for interest and damages from the time the partner should have complied with the obligation. The same rule applies to any amount taken from the partnership coffers, with liability beginning from the time the partner converted the amount to personal use.',
        application: 'Here, A undertook to contribute ₱500,000.00 on January 1 but failed to make the contribution. A therefore became liable for interest and damages on that amount beginning January 1. A also withdrew ₱100,000.00 from the partnership coffers and used it for a personal expense on March 1. Consequently, A became liable for interest and damages on the withdrawn amount beginning March 1.',
        conclusion: 'Thus, A is liable for interest and damages on the unpaid ₱500,000.00 contribution beginning January 1 and on the ₱100,000.00 withdrawn from the partnership coffers beginning March 1.',
        provisions: ['Article 1788, Civil Code'],
        statutoryElements: [
            'Liability for interest and damages from due date of contribution',
            'Liability for interest and damages from date of conversion of partnership funds',
        ],
        conceptVariations: ['Liable for interest and damages', 'Article 1788', 'Default on contribution and conversion of coffers'],
        assignToTest1: false,
        matchKey: 'withdrew ₱100,000.00',
    },
    {
        num: 22,
        code: 'BANK-Q22',
        title: 'Presumption of Equal Capital Contributions',
        subject: 'Philippine Partnership Law',
        topic: 'Capital Contributions',
        scenario: 'A, B, and C formed a partnership in the Philippines to operate a bakery. Their partnership agreement fixed the partnership capital at ₱900,000.00 but did not specify how much each partner would contribute. A contributed ₱300,000.00, while B contributed ₱150,000.00 and C contributed ₱100,000.00. B and C claimed that they were not required to contribute the same amount as A because the agreement did not expressly require equal contributions. Is each partner required to contribute ₱300,000.00 to the partnership capital?',
        answer: 'Yes, each partner is required to contribute ₱300,000.00 to the partnership capital.',
        rule: 'Under Article 1790 of the Civil Code, unless there is a stipulation to the contrary, the partners shall contribute equal shares to the capital of the partnership.',
        application: 'Here, the partnership agreement fixed the total capital at ₱900,000.00 but did not allocate unequal contributions among A, B, and C. In the absence of a contrary stipulation, the three partners must contribute equal shares. Dividing the ₱900,000.00 capital equally among them requires each partner to contribute ₱300,000.00. Therefore, B and C must complete their respective contributions to reach that amount.',
        conclusion: 'Thus, A, B, and C must each contribute ₱300,000.00 to the partnership capital.',
        provisions: ['Article 1790, Civil Code'],
        statutoryElements: [
            'Presumption of equal capital contributions in absence of contrary stipulation',
            'Equal division of partnership capital among partners',
        ],
        conceptVariations: ['Each partner required to contribute equal shares', 'Article 1790', 'Equal division of capital'],
        assignToTest1: false,
        matchKey: 'partnership capital at ₱900,000.00',
    },
    {
        num: 23,
        code: 'BANK-Q23',
        title: 'Refusal of Capitalist Partner to Contribute Additional Capital to Save Venture',
        subject: 'Philippine Partnership Law',
        topic: 'Obligations of Partners',
        scenario: 'A, B, and C formed a partnership in the Philippines to operate a printing business. A and B were capitalist partners who contributed money, while C was an industrial partner who contributed services. When the partnership suffered substantial losses and faced the imminent loss of its business, A proposed that each capitalist partner contribute an additional ₱200,000.00 to save the venture. The partnership agreement contained no stipulation excusing any capitalist partner from making an additional contribution under such circumstances. A contributed the additional amount, but B refused. Is B obliged to sell B’s partnership interest to the other partners?',
        answer: 'Yes, B is obliged to sell B’s partnership interest to the other partners.',
        rule: 'Under Article 1791 of the Civil Code, in the absence of an agreement to the contrary, any partner who refuses to contribute an additional share to the capital to save the venture from an imminent loss of the partnership business must sell that partner’s interest to the other partners. This rule does not apply to an industrial partner.',
        application: 'Here, the partnership faced the imminent loss of its printing business, and an additional capital contribution was required to save the venture. B, a capitalist partner, refused to contribute the additional ₱200,000.00 despite the absence of an agreement excusing B from doing so. Because B was not an industrial partner, B falls within the rule under Article 1791.',
        conclusion: 'Thus, B is obliged to sell B’s partnership interest to the other partners because B refused to make the additional capital contribution needed to save the venture.',
        provisions: ['Article 1791, Civil Code'],
        statutoryElements: [
            'Imminent loss of partnership business',
            'Refusal of capitalist partner to contribute additional share to save venture',
            'Obligation to sell interest to other partners',
            'Industrial partners exempt',
        ],
        conceptVariations: ['Obliged to sell partnership interest', 'Article 1791', 'Additional contribution to save venture'],
        assignToTest1: false,
        matchKey: 'printing business',
    },
    {
        num: 24,
        code: 'BANK-Q24',
        title: 'Partner Receiving Share of Partnership Credit: Debtor Becoming Insolvent',
        subject: 'Philippine Partnership Law',
        topic: 'Obligations of Partners',
        scenario: 'A, B, and C are partners in a Philippine trading partnership that held a demandable credit of ₱300,000.00 against D. Each partner was entitled to collect a ₱100,000.00 share of the partnership credit. Before B and C collected their shares, A received ₱100,000.00 from D and issued a receipt covering A’s share alone. D thereafter became insolvent and could no longer pay the remaining balance. A claimed that A was entitled to retain the amount because the receipt identified only A’s share. Is A obliged to bring the ₱100,000.00 received from D to the partnership capital?',
        answer: 'Yes, A is obliged to bring the ₱100,000.00 received from D to the partnership capital.',
        rule: 'Under Article 1793 of the Civil Code, a partner who receives all or part of that partner’s share of a partnership credit before the other partners have collected their shares must bring the amount received to the partnership capital if the debtor thereafter becomes insolvent. This obligation applies even if the partner issued a receipt for that partner’s share alone.',
        application: 'Here, A received ₱100,000.00 representing A’s share of the partnership credit before B and C collected their respective shares. D thereafter became insolvent and could no longer pay the remaining balance. Therefore, A must bring the amount received to the partnership capital notwithstanding the receipt covering A’s share alone.',
        conclusion: 'Thus, A must bring the ₱100,000.00 received from D to the partnership capital.',
        provisions: ['Article 1793, Civil Code'],
        statutoryElements: [
            'Partner receives share of credit before others collect',
            'Debtor thereafter becomes insolvent',
            'Obligation to bring amount received to partnership capital even if receipt given for own share',
        ],
        conceptVariations: ['Obliged to bring amount to partnership capital', 'Article 1793', 'Debtor insolvency after partial collection'],
        assignToTest1: false,
        matchKey: 'demandable credit of ₱300,000.00',
    },
    {
        num: 25,
        code: 'BANK-Q25',
        title: 'Dissolution vs. Termination: Partner Withdrawal',
        subject: 'Philippine Partnership Law',
        topic: 'Dissolution and Winding Up',
        scenario: 'A, B, and C formed a partnership in the Philippines to operate a construction-supply business. After a disagreement, C expressly withdrew from the partnership and ceased to be associated with A and B in carrying on its business. A and B thereafter collected receivables, paid existing obligations, and sold the remaining inventory solely to settle the partnership’s affairs. C claimed that the partnership was immediately terminated upon C’s withdrawal. Was the partnership dissolved by C’s withdrawal but continued until the winding up of its affairs was completed?',
        answer: 'Yes, the partnership was dissolved by C’s withdrawal but continued until the winding up of its affairs was completed.',
        rule: 'Under Article 1828 of the Civil Code, dissolution is the change in the relationship of the partners caused by any partner ceasing to be associated in carrying on the partnership business, as distinguished from winding up the business. Under Article 1829, dissolution does not terminate the partnership, which continues until the winding up of its affairs is completed.',
        application: 'Here, C expressly withdrew and ceased to be associated with A and B in carrying on the partnership business. This change in their relationship caused the partnership’s dissolution. However, A and B continued collecting receivables, paying existing obligations, and selling the remaining inventory solely to settle its affairs. These were acts of winding up, during which the partnership continued to exist.',
        conclusion: 'Thus, C’s withdrawal dissolved the partnership but did not immediately terminate it. The partnership continued until the winding up of its affairs was completed.',
        provisions: ['Article 1828, Civil Code', 'Article 1829, Civil Code'],
        statutoryElements: [
            'Dissolution is change in relationship of partners by ceasing to be associated',
            'Dissolution does not terminate partnership',
            'Partnership continues until winding up is completed',
        ],
        conceptVariations: ['Dissolved but continued until winding up completed', 'Articles 1828 and 1829', 'Dissolution vs. termination'],
        assignToTest1: false,
        matchKey: 'After a disagreement, C expressly withdrew',
    },
    {
        num: 26,
        code: 'BANK-Q26',
        title: 'Effect of Dissolution: Non-Termination of Partnership Entity',
        subject: 'Philippine Partnership Law',
        topic: 'Dissolution and Winding Up',
        scenario: 'A, B, and C formed a partnership in the Philippines to operate a construction-supply business. After a dispute, C expressly withdrew from the partnership, causing its dissolution. A and B thereafter collected receivables, paid existing partnership obligations, and sold the remaining inventory solely to settle the partnership’s affairs. C claimed that the dissolution immediately terminated the partnership and deprived A and B of authority to complete the winding up. Was the partnership immediately terminated upon its dissolution?',
        answer: 'No, the partnership was not immediately terminated upon its dissolution.',
        rule: 'Under Article 1829 of the Civil Code, dissolution does not terminate the partnership. The partnership continues until the winding up of its affairs is completed.',
        application: 'Here, C’s withdrawal dissolved the partnership, but its affairs had not yet been completely wound up. A and B were still collecting receivables, paying existing obligations, and selling the remaining inventory to settle the partnership’s affairs. Therefore, the partnership continued to exist for purposes of winding up despite its dissolution.',
        conclusion: 'Thus, the partnership was not immediately terminated upon its dissolution but continued until the winding up of its affairs was completed.',
        provisions: ['Article 1829, Civil Code'],
        statutoryElements: [
            'Dissolution does not terminate the partnership',
            'Partnership continues until winding up of affairs is completed',
        ],
        conceptVariations: ['Not immediately terminated upon dissolution', 'Article 1829', 'Continues until winding up completed'],
        assignToTest1: false,
        matchKey: 'After a dispute, C expressly withdrew',
    },
    {
        num: 27,
        code: 'BANK-Q27',
        title: 'Binding Effect of Post-Dissolution Transactions: Prior Creditor Without Notice',
        subject: 'Philippine Partnership Law',
        topic: 'Dissolution and Winding Up',
        scenario: 'A, B, and C were partners in a Philippine hardware business. The partnership was dissolved after A withdrew. Before the dissolution, D had extended credit to the partnership for construction materials. After the dissolution, B purchased additional construction materials from D on credit in the partnership’s name, a transaction that would have bound the partnership if it had not been dissolved. D had no knowledge or notice of the dissolution. A and C refused to recognize the transaction, claiming that B could no longer bind the partnership. Was the partnership bound by B’s post-dissolution transaction with D?',
        answer: 'Yes, the partnership was bound by B’s post-dissolution transaction with D.',
        rule: 'Under Article 1834(2)(a) of the Civil Code, after dissolution, a partner may bind the partnership through a transaction that would have bound it if dissolution had not occurred, provided that the other party had extended credit to the partnership before dissolution and had no knowledge or notice of the dissolution.',
        application: 'Here, B purchased construction materials on credit in the partnership’s name, and the transaction would have bound the partnership had dissolution not occurred. D had extended credit to the partnership before its dissolution and had no knowledge or notice of the dissolution when the subsequent transaction was made. Therefore, the requirements of Article 1834(2)(a) were satisfied.',
        conclusion: 'Thus, the partnership was bound by B’s post-dissolution transaction with D.',
        provisions: ['Article 1834(2)(a), Civil Code'],
        statutoryElements: [
            'Partner may bind partnership after dissolution',
            'Transaction would have bound if dissolution had not occurred',
            'Other party extended credit before dissolution and had no knowledge or notice',
        ],
        conceptVariations: ['Partnership was bound', 'Article 1834(2)(a)', 'Prior creditor without notice'],
        assignToTest1: false,
        matchKey: 'hardware business',
    },
    {
        num: 28,
        code: 'BANK-Q28',
        title: 'Discharge of Partner’s Existing Liability Upon Dissolution',
        subject: 'Philippine Partnership Law',
        topic: 'Dissolution and Winding Up',
        scenario: 'A, B, and C were partners in a Philippine construction-supply business. Before the partnership was dissolved, it incurred a ₱600,000.00 debt to D. After the dissolution, B and C continued the business, while A claimed that the dissolution automatically discharged A from liability for the existing debt. D did not agree with A, B, C, or the continuing business to discharge A, and no course of dealing existed from which such a discharge could be inferred. Was A discharged from liability for the existing debt solely because the partnership was dissolved?',
        answer: 'No, A was not discharged from liability for the existing debt solely because the partnership was dissolved.',
        rule: 'Under Article 1835 of the Civil Code, dissolution of a partnership does not by itself discharge the existing liability of any partner. A partner may be discharged through an agreement among the partner, the partnership creditor, and the person or partnership continuing the business. The agreement may also be inferred from the course of dealing between a creditor who knows of the dissolution and the person or partnership continuing the business.',
        application: 'Here, the partnership incurred the ₱600,000.00 debt to D before its dissolution. D did not agree to discharge A, and no course of dealing existed from which a discharge could be inferred. The fact that B and C continued the business did not, by itself, release A from liability for the existing debt.',
        conclusion: 'Thus, A remained liable for the partnership’s existing ₱600,000.00 debt to D because dissolution alone did not discharge A’s liability.',
        provisions: ['Article 1835, Civil Code'],
        statutoryElements: [
            'Dissolution of partnership does not by itself discharge existing liability of any partner',
            'Discharge requires tripartite agreement with creditor or inferred from course of dealing',
        ],
        conceptVariations: ['Not discharged solely because partnership dissolved', 'Article 1835', 'Existing liabilities survive dissolution'],
        assignToTest1: false,
        matchKey: 'debt to D. After the dissolution',
    },
    {
        num: 29,
        code: 'BANK-Q29',
        title: 'Right to Wind Up Partnership Affairs',
        subject: 'Philippine Partnership Law',
        topic: 'Dissolution and Winding Up',
        scenario: 'A, B, and C were partners in a Philippine construction-supply business. C caused the dissolution of the partnership in violation of the partnership agreement, while A and B did not wrongfully cause the dissolution. Afterward, A and B sought to collect receivables, pay partnership creditors, and dispose of the remaining inventory to settle the partnership’s affairs. C objected and claimed the exclusive right to conduct the winding up. The partners had no agreement designating C or any other person to perform that task. Is the right to wind up the partnership’s affairs vested in A and B despite C’s objection?',
        answer: 'Yes, the right to wind up the partnership’s affairs is vested in A and B despite C’s objection.',
        rule: 'Under Article 1836 of the Civil Code, unless otherwise agreed, the partners who have not wrongfully dissolved the partnership have the right to wind up its affairs. Upon cause shown, any partner or the partner’s legal representative or assignee may obtain winding up by the court.',
        application: 'Here, C wrongfully caused the dissolution, while A and B did not. The partners had no agreement designating C or another person to conduct the winding up. Therefore, A and B have the right to collect receivables, pay partnership creditors, and dispose of the remaining inventory as part of winding up the partnership’s affairs. C’s objection does not deprive them of that right.',
        conclusion: 'Thus, A and B have the right to wind up the partnership’s affairs despite C’s objection.',
        provisions: ['Article 1836, Civil Code'],
        statutoryElements: [
            'Right to wind up affairs vested in partners who have not wrongfully dissolved partnership',
            'Unless otherwise agreed or court orders upon cause shown',
        ],
        conceptVariations: ['Right to wind up vested in innocent partners', 'Article 1836', 'Wrongful dissolution partner excluded from winding up'],
        assignToTest1: false,
        matchKey: 'violation of the partnership agreement',
    },
    {
        num: 30,
        code: 'BANK-Q30',
        title: 'Accrual of Partner’s Right to an Account of Interest',
        subject: 'Philippine Partnership Law',
        topic: 'Dissolution and Winding Up',
        scenario: 'A, B, and C formed a partnership in the Philippines to operate a commercial laundry service. The partnership was dissolved on January 1, after which B and C began winding up its affairs. The partners had no agreement postponing or otherwise altering their right to an accounting. On February 1, A demanded an account of A’s partnership interest, but B and C refused, arguing that the right would arise only after the winding up had been completed. Was A’s right to an account of A’s partnership interest established on the date of dissolution?',
        answer: 'Yes, A’s right to an account of A’s partnership interest was established on the date of dissolution.',
        rule: 'Under Article 1842 of the Civil Code, in the absence of an agreement to the contrary, a partner’s right to an account of that partner’s interest accrues on the date of dissolution as against the winding-up partners, surviving partners, or the person or partnership continuing the business.',
        application: 'Here, the partnership was dissolved on January 1, and no agreement postponed or altered A’s right to an account. Consequently, A’s right accrued on January 1 against B and C as the partners winding up the partnership’s affairs. Their continued winding up did not postpone the accrual of A’s right until its completion.',
        conclusion: 'Thus, A’s right to an account of A’s partnership interest accrued on January 1, the date of dissolution.',
        provisions: ['Article 1842, Civil Code'],
        statutoryElements: [
            'Partner\'s right to an account of interest accrues on date of dissolution',
            'Accrues against winding-up partners in absence of contrary agreement',
        ],
        conceptVariations: ['Right to account accrued on date of dissolution', 'Article 1842', 'Accounting accrual'],
        assignToTest1: false,
        matchKey: 'commercial laundry service',
    },
];
async function main() {
    console.log('================================================================');
    console.log('MIGRATING QUESTION BANK TO 30 LAWYER-APPROVED PDF QUESTIONS');
    console.log('================================================================\n');
    const existingQs = await prisma.question.findMany();
    console.log(`Found ${existingQs.length} total questions currently in DB.`);
    // Step 1: Temporarily prefix all existing codes to avoid any UNIQUE constraint violations during code re-assignments
    console.log('\n--- 1. Staging existing question codes to avoid collisions ---');
    for (const q of existingQs) {
        await prisma.question.update({
            where: { id: q.id },
            data: { code: `TEMP-${q.id.slice(0, 8)}-${q.code}` },
        });
    }
    console.log('✓ All existing question codes temporarily staged.');
    // Step 2: Identify and map the 30 PDF questions to existing matching records
    console.log('\n--- 2. Updating the 30 authoritative questions from PDF ---');
    const matchedIds = new Set();
    for (const pdfQ of AUTHORITATIVE_PDF_QUESTIONS) {
        const match = existingQs.find((eq) => eq.scenario.toLowerCase().includes(pdfQ.matchKey.toLowerCase()));
        const modelAnswer = `ANSWER:\n${pdfQ.answer}\n\nRULE:\n${pdfQ.rule}\n\nAPPLICATION:\n${pdfQ.application}\n\nCONCLUSION:\n${pdfQ.conclusion}`;
        if (match) {
            matchedIds.add(match.id);
            await prisma.question.update({
                where: { id: match.id },
                data: {
                    code: pdfQ.code,
                    title: pdfQ.title,
                    subject: pdfQ.subject,
                    topic: pdfQ.topic,
                    scenario: pdfQ.scenario,
                    answerComponent: pdfQ.answer,
                    ruleComponent: pdfQ.rule,
                    applicationComponent: pdfQ.application,
                    conclusionComponent: pdfQ.conclusion,
                    modelAnswer,
                    statutoryElements: JSON.stringify(pdfQ.statutoryElements),
                    relevantProvisions: JSON.stringify(pdfQ.provisions),
                    caseCitations: JSON.stringify(pdfQ.caseCitations || []),
                    conceptVariations: JSON.stringify(pdfQ.conceptVariations),
                    approvalStatus: 'APPROVED',
                    testSet: pdfQ.assignToTest1 ? 'TEST_1' : null,
                    orderIndex: pdfQ.assignToTest1 ? pdfQ.num : 0,
                    isActive: true,
                    isArchived: false,
                },
            });
            console.log(`✓ Updated PDF Q${String(pdfQ.num).padStart(2, '0')} [${pdfQ.code}] (id: ${match.id}) -> Set: ${pdfQ.assignToTest1 ? 'TEST_1' : 'UNASSIGNED (BANK)'}, Order: ${pdfQ.assignToTest1 ? pdfQ.num : 0}`);
        }
        else {
            // Create new record if somehow not matched
            const created = await prisma.question.create({
                data: {
                    code: pdfQ.code,
                    title: pdfQ.title,
                    subject: pdfQ.subject,
                    topic: pdfQ.topic,
                    scenario: pdfQ.scenario,
                    answerComponent: pdfQ.answer,
                    ruleComponent: pdfQ.rule,
                    applicationComponent: pdfQ.application,
                    conclusionComponent: pdfQ.conclusion,
                    modelAnswer,
                    statutoryElements: JSON.stringify(pdfQ.statutoryElements),
                    relevantProvisions: JSON.stringify(pdfQ.provisions),
                    caseCitations: JSON.stringify(pdfQ.caseCitations || []),
                    conceptVariations: JSON.stringify(pdfQ.conceptVariations),
                    approvalStatus: 'APPROVED',
                    testSet: pdfQ.assignToTest1 ? 'TEST_1' : null,
                    orderIndex: pdfQ.assignToTest1 ? pdfQ.num : 0,
                    isActive: true,
                    isArchived: false,
                    isDemo: true,
                },
            });
            matchedIds.add(created.id);
            console.log(`+ Created PDF Q${String(pdfQ.num).padStart(2, '0')} [${pdfQ.code}] (id: ${created.id}) -> Set: ${pdfQ.assignToTest1 ? 'TEST_1' : 'UNASSIGNED (BANK)'}`);
        }
    }
    // Step 3: Archive remaining non-PDF questions so historical evaluations remain valid
    console.log('\n--- 3. Archiving historical non-PDF questions (Preserving 600 evaluations) ---');
    let archivedCount = 0;
    for (const q of existingQs) {
        if (!matchedIds.has(q.id)) {
            archivedCount++;
            const cleanOriginalCode = q.code.replace(/^TEMP-[a-z0-9]+-/, '');
            await prisma.question.update({
                where: { id: q.id },
                data: {
                    code: `ARCHIVED-OLD-${cleanOriginalCode}`,
                    testSet: null,
                    orderIndex: 0,
                    isActive: false,
                    isArchived: true,
                    approvalStatus: 'ARCHIVED',
                },
            });
            console.log(`  - Archived non-PDF question: [ARCHIVED-OLD-${cleanOriginalCode}] (id: ${q.id})`);
        }
    }
    console.log(`✓ Preserved and archived ${archivedCount} non-PDF historical question records.`);
    // Step 4: Ensure Test 2 and Test 3 have NO questions assigned
    console.log('\n--- 4. Enforcing Test 2 and Test 3 have no active assignments ---');
    const t2Count = await prisma.question.count({ where: { testSet: 'TEST_2' } });
    const t3Count = await prisma.question.count({ where: { testSet: 'TEST_3' } });
    console.log(`Test 2 questions assigned: ${t2Count}`);
    console.log(`Test 3 questions assigned: ${t3Count}`);
    // Step 5: Update system settings
    console.log('\n--- 5. Updating System Settings for Test 1 ---');
    await prisma.systemSetting.upsert({
        where: { id: 'global' },
        update: {
            activeTestSet: 'TEST_1',
            testSetStatuses: JSON.stringify({
                TEST_1: 'ACTIVE',
                TEST_2: 'DRAFT',
                TEST_3: 'DRAFT',
                TEST_4: 'ARCHIVED',
            }),
        },
        create: {
            id: 'global',
            studentDisplayModel: 'MODEL_A',
            accuracyLevel: 'STANDARD',
            activeTestSet: 'TEST_1',
            testSetStatuses: JSON.stringify({
                TEST_1: 'ACTIVE',
                TEST_2: 'DRAFT',
                TEST_3: 'DRAFT',
                TEST_4: 'ARCHIVED',
            }),
        },
    });
    console.log('✓ System settings updated: TEST_1 is ACTIVE, TEST_2 and TEST_3 are DRAFT.');
    // Step 6: Verification
    console.log('\n--- 6. Running Post-Migration Database Audit ---');
    const evalCount = await prisma.evaluation.count();
    console.log(`Historical evaluations count: ${evalCount} (Expected: 600)`);
    const activeTest1Qs = await prisma.question.findMany({
        where: { testSet: 'TEST_1', isActive: true },
        orderBy: { orderIndex: 'asc' },
    });
    console.log(`Active Test 1 questions count: ${activeTest1Qs.length} (Expected: 15)`);
    for (const q of activeTest1Qs) {
        console.log(`  ${String(q.orderIndex).padStart(2, '0')}. [${q.code}] ${q.title}`);
    }
    const unassignedBankQs = await prisma.question.findMany({
        where: { testSet: null, isArchived: false },
        orderBy: { code: 'asc' },
    });
    console.log(`Unassigned Question Bank records: ${unassignedBankQs.length} (Expected: 15)`);
    for (const q of unassignedBankQs) {
        console.log(`  - [${q.code}] ${q.title}`);
    }
    const totalLawyerApproved = await prisma.question.count({
        where: { approvalStatus: 'APPROVED', isArchived: false },
    });
    console.log(`Total lawyer-approved questions in Question Bank: ${totalLawyerApproved} (Expected: 30)`);
    console.log('\n================================================================');
    console.log('MIGRATION COMPLETED SUCCESSFULLY!');
    console.log('================================================================\n');
}
main()
    .catch((e) => {
    console.error('Migration error:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
