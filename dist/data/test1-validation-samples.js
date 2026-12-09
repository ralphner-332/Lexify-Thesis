"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TEST1_VALIDATION_SAMPLES = void 0;
exports.TEST1_VALIDATION_SAMPLES = [
    // =========================================================================
    // TEST1-Q01: Partnership Formation: Lending Agreement vs. Capital Contribution
    // =========================================================================
    {
        questionCode: 'TEST1-Q01',
        category: 'CORRECT',
        answerText: 'No. A partnership was not created between Alyssa and Bam. Under Article 1767 of the Civil Code of the Philippines, a partnership requires an agreement where two or more persons bind themselves to contribute money, property, or industry to a common fund with the intention of dividing profits among themselves. In Santiago v. Garcia, G.R. No. 228356, March 9, 2020, the Supreme Court held that there must be an unmistakable intention to form a partnership, and the absence of profit sharing and mutual agency militates against its existence. Here, Alyssa merely extended a financial accommodation by advancing ₱1,000,000 subject to fixed monthly interest and return of principal. She had no management rights, did not share in losses or profits, and had no authority to bind Bam. Therefore, Alyssa is strictly a creditor and not a partner.',
        expectedScoreRange: [75, 100],
        rationale: 'Fully satisfies ARAC with Article 1767, Santiago v. Garcia citation, fact-rule synthesis, and correct stance.',
    },
    {
        questionCode: 'TEST1-Q01',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Alyssa is not a partner because she only lent money to Bam. She gave him ₱1,000,000 under an agreement where he pays monthly interest and returns the principal. Since she only gave a loan and did not participate in managing the lending business or share in its losses, Bam cannot claim she is his partner.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct conclusion and factual recognition of loan, but completely omits Article 1767 statutory elements and legal authorities.',
    },
    {
        questionCode: 'TEST1-Q01',
        category: 'INCORRECT',
        answerText: 'Yes, a partnership was created between Alyssa and Bam. Under Philippine law, anyone who contributes money to finance another person’s commercial business automatically becomes a partner. Because Alyssa contributed ₱1,000,000 to Bam’s lending business, that money became partnership capital, making Alyssa liable as a general partner for all business debts.',
        expectedScoreRange: [0, 30],
        rationale: 'Legally erroneous stance; misstates partnership formation law by equating loans with capital contributions.',
    },
    // =========================================================================
    // TEST1-Q02: Co-Ownership vs. Partnership: Sharing Payments from Inherited Land
    // =========================================================================
    {
        questionCode: 'TEST1-Q02',
        category: 'CORRECT',
        answerText: 'No, a partnership was not formed among A, B, and C by reason of their co-ownership and division of payments derived from the property. Under Article 1769(2) of the Civil Code, co-ownership or co-possession does not of itself establish a partnership, whether such co-owners do or do not share any profits made by the use of the property. Here, A, B, and C merely inherited an undivided parcel of land as co-owners and divided the monthly parking payments received from D according to their respective ownership shares. They never agreed to contribute the land to a common fund or operate a business as partners. Thus, A, B, and C remained co-owners, and no partnership arose from their sharing of lease payments.',
        expectedScoreRange: [75, 100],
        rationale: 'Accurately articulates Article 1769(2), distinguishes co-ownership from partnership, and applies rule to facts.',
    },
    {
        questionCode: 'TEST1-Q02',
        category: 'PARTIALLY_CORRECT',
        answerText: 'A, B, and C did not form a partnership. They just inherited the land together as co-owners and allowed D to use it as a parking area for monthly payments. Simply dividing the monthly rent among themselves according to their shares does not turn their co-ownership into a partnership business.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and factual application, but omits Article 1769(2) statutory citation and doctrinal requisites.',
    },
    {
        questionCode: 'TEST1-Q02',
        category: 'INCORRECT',
        answerText: 'Yes, a partnership was formed among A, B, and C. By leasing their inherited land to D for a commercial parking lot and dividing the monthly revenues among themselves, they engaged in a commercial business and shared profits, which under the Civil Code legally establishes a partnership among the co-owners.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1769(2) which expressly states co-ownership and profit sharing do not create a partnership.',
    },
    // =========================================================================
    // TEST1-Q03: Secret Articles of Partnership: Lack of Juridical Personality
    // =========================================================================
    {
        questionCode: 'TEST1-Q03',
        category: 'CORRECT',
        answerText: 'No, the association has no juridical personality separate and distinct from A, B, and C. Under Article 1775 of the Civil Code, associations and societies whose articles are kept secret among the members, and wherein any one of the members may contract in his own name with third persons, shall have no juridical personality and shall be governed by the provisions relating to co-ownership. In this case, A, B, and C kept their governing articles secret among themselves and authorized members to contract with third persons in their individual names, which A did with D. Consequently, the association lacks separate juridical personality and is governed strictly by the rules on co-ownership.',
        expectedScoreRange: [75, 100],
        rationale: 'Accurately cites Article 1775, applies the secret articles rule, and correctly concludes co-ownership governance.',
    },
    {
        questionCode: 'TEST1-Q03',
        category: 'PARTIALLY_CORRECT',
        answerText: 'No, the association is not a separate juridical person from A, B, and C. Because they kept their agreement secret from the public and allowed members to sign contracts in their own personal names, Philippine law treats them as ordinary co-owners rather than a separate legal entity.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and recognizes co-ownership result, but omits Article 1775 citation and exact statutory requisites.',
    },
    {
        questionCode: 'TEST1-Q03',
        category: 'INCORRECT',
        answerText: 'Yes, the association has a separate juridical personality distinct from A, B, and C. Under the Civil Code, all commercial partnerships acquire separate legal personality upon agreement of the partners. The internal secrecy of their articles does not affect their corporate existence, so D can sue the association as an independent juridical person.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1775 by asserting secret associations possess separate juridical personality.',
    },
    // =========================================================================
    // TEST1-Q04: Delectus Personae: Transfer of Partnership Interest
    // =========================================================================
    {
        questionCode: 'TEST1-Q04',
        category: 'CORRECT',
        answerText: 'No, Kiefer did not become a partner by virtue of the transfer. Under the fundamental principle of delectus personae, partnership is founded on mutual trust and personal choice. Article 1804 of the Civil Code provides that an associate cannot be admitted into the partnership without the consent of all other partners. Furthermore, Article 1813 provides that a conveyance of a partner’s whole interest does not entitle the assignee to interfere in management or inspect partnership books, but merely to receive the assignor’s share of profits. Because Mikee and Gretchen never consented to admitting Kiefer, he acquired only Erwan’s economic rights and did not become a partner.',
        expectedScoreRange: [75, 100],
        rationale: 'Cites delectus personae doctrine, Articles 1804 and 1813, and distinguishes economic rights from partnership status.',
    },
    {
        questionCode: 'TEST1-Q04',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Kiefer did not become a partner. Erwan transferred his interest, but the restaurant agreement required unanimous consent to admit anyone new. Since Mikee and Gretchen did not approve, Kiefer cannot demand to manage the restaurant or see partnership books, although he can receive profits.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and distinguishes profit entitlement from management, but omits Articles 1804/1813 and delectus personae.',
    },
    {
        questionCode: 'TEST1-Q04',
        category: 'INCORRECT',
        answerText: 'Yes, Kiefer became a partner by virtue of the transfer. When Erwan transferred his entire partnership interest to Kiefer, Kiefer completely stepped into Erwan’s shoes and succeeded to all partnership rights, including the legal right to inspect partnership records and manage the restaurant alongside Mikee and Gretchen.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1813 and delectus personae by claiming assignee automatically becomes a managing partner.',
    },
    // =========================================================================
    // TEST1-Q05: Mutual Agency: Authority of Partner in Ordinary Course of Business
    // =========================================================================
    {
        questionCode: 'TEST1-Q05',
        category: 'CORRECT',
        answerText: 'Yes, Atom had authority to bind the partnership to the equipment lease. Under Article 1818 of the Civil Code, every partner is an agent of the partnership for the purpose of its business, and the act of every partner for apparently carrying on in the usual way the business of the partnership binds the firm. In Mendoza v. Paule, G.R. No. 175885, February 13, 2009, the Supreme Court confirmed that partners may execute acts of administration separately unless specifically restricted. Since leasing construction machinery was an act of administration in the ordinary course of the building project, and the agreement did not require unanimous consent, Atom validly bound the partnership.',
        expectedScoreRange: [75, 100],
        rationale: 'Fully articulates Article 1818 mutual agency rule, cites Mendoza v. Paule, and applies rule of administration.',
    },
    {
        questionCode: 'TEST1-Q05',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Yes, Atom had authority to bind the partnership to the lease. As a partner in the construction project, leasing machinery is a normal activity for building construction. Because their agreement did not say all partners must agree on leases, Atom can make the contract even if Gretchen objected later.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and ordinary course reasoning, but lacks Article 1818 and Mendoza v. Paule citations.',
    },
    {
        questionCode: 'TEST1-Q05',
        category: 'INCORRECT',
        answerText: 'No, Atom had no authority to bind the partnership to the equipment lease. Under the Civil Code, partners must act with unanimous consent for all major commercial obligations and lease contracts. Because Atom acted unilaterally without prior written approval from Gretchen and EJ, the lease contract is null and void as against the partnership.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1818 by erroneously asserting that ordinary course acts of administration require unanimity.',
    },
    // =========================================================================
    // TEST1-Q06: Universal Partnership of All Present Property: Requisites and Effects
    // =========================================================================
    {
        questionCode: 'TEST1-Q06',
        category: 'CORRECT',
        answerText: 'Yes, Hidilyn and Vico created a universal partnership of all present property. Under Article 1778 of the Civil Code, a universal partnership of all present property is that in which the partners contribute all the property which actually belongs to them to a common fund, with the intention of dividing the same among themselves, as well as all profits acquired therewith. Under Article 1779, the property belonging to each partner at constitution becomes common property of all partners. Here, Hidilyn and Vico contributed all their existing properties to a common fund, agreed that these properties would become common property, and agreed to divide the properties and profits. Thus, their contract fulfills Articles 1778 and 1779.',
        expectedScoreRange: [75, 100],
        rationale: 'Accurately defines Articles 1778 and 1779, matches elements of all present property, and confirms common property effect.',
    },
    {
        questionCode: 'TEST1-Q06',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Yes, Hidilyn and Vico formed a universal partnership of all present property. They pooled all the real estate properties they currently owned into a common fund and agreed to share both the properties and the profits earned from them.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and factual summary, but omits Articles 1778 and 1779 citations and statutory requisites.',
    },
    {
        questionCode: 'TEST1-Q06',
        category: 'INCORRECT',
        answerText: 'No, Hidilyn and Vico did not create a universal partnership of all present property. Under Philippine law, immovables such as houses and commercial buildings can never be contributed to a universal partnership, and universal partnerships are restricted solely to future professional profits.',
        expectedScoreRange: [0, 30],
        rationale: 'Legally erroneous; falsely asserts that immovable property cannot be contributed to a universal partnership under Art. 1778.',
    },
    // =========================================================================
    // TEST1-Q07: Universal Partnership: Profits vs. All Present Property Presumption
    // =========================================================================
    {
        questionCode: 'TEST1-Q07',
        category: 'CORRECT',
        answerText: 'No, their agreement created a universal partnership of profits, not of all present property. Under Article 1780 of the Civil Code, a universal partnership of profits comprises all that partners acquire by industry or work during the partnership; movable or immovable property possessed at celebration continues to belong exclusively to each partner, only usufruct passing. Furthermore, under Article 1781, articles of universal partnership entered into without specification of nature constitute only a universal partnership of profits. Because Brent and Mika never stipulated that title to the warehouse and vans would pass to the partnership, ownership remained exclusively theirs.',
        expectedScoreRange: [75, 100],
        rationale: 'Cites Articles 1780 and 1781 presumption, explains usufruct rule, and correctly denies common ownership of prior assets.',
    },
    {
        questionCode: 'TEST1-Q07',
        category: 'PARTIALLY_CORRECT',
        answerText: 'No, Mika is wrong. Their partnership was only a universal partnership of profits. Brent and Mika only agreed to divide profits earned from their businesses and industry. They never agreed to give away ownership of the warehouse or the delivery vans, so each partner keeps their own property.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and application, but omits Articles 1780/1781 and the statutory presumption of profits.',
    },
    {
        questionCode: 'TEST1-Q07',
        category: 'INCORRECT',
        answerText: 'Yes, their agreement was a universal partnership of all present property. Under the Civil Code, whenever two business owners form a universal partnership and allow their properties to be used in the business, ownership of the warehouse and delivery vans automatically transfers to the partnership as common property.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1780 and 1781 presumption by asserting automatic transfer of title.',
    },
    // =========================================================================
    // TEST1-Q08: Particular Partnership: Development of a Single Parcel of Land
    // =========================================================================
    {
        questionCode: 'TEST1-Q08',
        category: 'CORRECT',
        answerText: 'Yes, the development and sale of the parcel is a specific undertaking that may constitute the object of a particular partnership. Under Article 1783 of the Civil Code, a particular partnership has for its object determinate things, their use or fruits, or a specific undertaking, or the exercise of a profession or vocation. Here, A and B executed a public instrument with an inventory to develop and market one defined parcel of land and divide proceeds. The fact that their venture was limited to a single real-estate project does not prevent partnership formation, because Article 1783 expressly authorizes a specific undertaking as a valid object.',
        expectedScoreRange: [75, 100],
        rationale: 'Accurately defines Article 1783, validates specific undertaking as proper object, and affirms inventory compliance.',
    },
    {
        questionCode: 'TEST1-Q08',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Yes, developing and selling the parcel of land can be a particular partnership. Even though it is just one piece of property and a single project, Philippine law allows partners to form a partnership for a single specific undertaking.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and mentions specific undertaking, but omits Article 1783 citation and statutory requisites.',
    },
    {
        questionCode: 'TEST1-Q08',
        category: 'INCORRECT',
        answerText: 'No, developing a single parcel of land cannot constitute a particular partnership. Under Philippine partnership law, a partnership requires a continuous series of commercial activities. A single isolated construction project is legally classified as a mere co-ownership or joint venture, not a partnership.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1783, which explicitly recognizes a specific undertaking as the object of a particular partnership.',
    },
    // =========================================================================
    // TEST1-Q09: Separate Juridical Personality of Partnership
    // =========================================================================
    {
        questionCode: 'TEST1-Q09',
        category: 'CORRECT',
        answerText: 'No, Donny is not correct because the partnership possesses a juridical personality separate and distinct from its partners. Under Article 1768 of the Civil Code, the partnership has a juridical personality separate and distinct from that of each of the partners. In Saludo, Jr. v. Philippine National Bank, G.R. No. 193138, August 20, 2018, the Supreme Court ruled that the perfection of a partnership creates an independent juridical person. Here, the supply contract was executed in the partnership’s own name. The partners’ personal negotiations and temporary financial advances did not dissolve or merge its legal personality. Thus, the partnership is a distinct legal entity.',
        expectedScoreRange: [75, 100],
        rationale: 'Cites Article 1768, Saludo v. PNB doctrine, and explains that individual actions do not destroy separate entity personality.',
    },
    {
        questionCode: 'TEST1-Q09',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Donny is not correct. The partnership has its own separate legal personality apart from Belle and Donny. Even though they negotiated the contract and helped pay using personal accounts, the contract was signed in the partnership’s name, so the partnership exists as a distinct entity.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and understands separate legal personality, but omits Article 1768 and Saludo v. PNB citations.',
    },
    {
        questionCode: 'TEST1-Q09',
        category: 'INCORRECT',
        answerText: 'Yes, Donny is correct. Because Belle and Donny personally negotiated the deal, signed delivery receipts, and paid from their personal bank accounts, the partnership had no separate existence. Under the law, they acted as sole proprietors and are the only true parties to the contract.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1768 and Saludo v. PNB by asserting individual actions destroy partnership entity status.',
    },
    // =========================================================================
    // TEST1-Q10: Limited Partnership: General Partner Contravening Certificate
    // =========================================================================
    {
        questionCode: 'TEST1-Q10',
        category: 'CORRECT',
        answerText: 'No, A had no authority to undertake the real-estate development project without B’s written consent or ratification. Under Article 1850(1) of the Civil Code, a general partner has no authority to do any act in contravention of the certificate of limited partnership without the written consent or ratification of all limited partners. Here, the certificate expressly restricted partnership business to medical supplies and prohibited real-estate development. A’s acquisition of land for real-estate development contravened the certificate, and without B’s written consent or ratification, A acted without authority.',
        expectedScoreRange: [75, 100],
        rationale: 'Accurately cites Article 1850(1), applies rule on acts in contravention of certificate, and notes written consent requirement.',
    },
    {
        questionCode: 'TEST1-Q10',
        category: 'PARTIALLY_CORRECT',
        answerText: 'A had no authority to start the real estate project. The partnership certificate clearly stated that the business was only for medical supplies and prohibited real estate. A cannot change the business or violate the certificate without the written consent of B, the limited partner.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and notes written consent requirement, but omits Article 1850(1) citation.',
    },
    {
        questionCode: 'TEST1-Q10',
        category: 'INCORRECT',
        answerText: 'Yes, A had authority to undertake the real estate project. As the sole general partner, A possesses exclusive management control over all partnership investments. Limited partners have no management power, so A does not need B’s consent to expand into profitable real estate.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1850(1) by ignoring statutory prohibition against acts contravening the certificate.',
    },
    // =========================================================================
    // TEST1-Q11: Industrial Partner Engaging in Separate Business: Remedies
    // =========================================================================
    {
        questionCode: 'TEST1-Q11',
        category: 'CORRECT',
        answerText: 'Yes, A and B’s proposed election is authorized under the Civil Code. Under Article 1789 of the Civil Code, an industrial partner cannot engage in business for himself unless the partnership expressly permits him to do so. If the industrial partner violates this rule, the capitalist partners may either exclude him from the firm or avail themselves of the benefits he obtained, with a right to damages in either case. Here, C, the industrial partner, operated a separate retail pharmacy for his own account without express permission. Consequently, A and B as capitalist partners are legally entitled to either exclude C or claim his profits, plus damages in either case.',
        expectedScoreRange: [75, 100],
        rationale: 'Cites Article 1789, correctly identifies the alternative remedies of exclusion or taking profits, and confirms damages.',
    },
    {
        questionCode: 'TEST1-Q11',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Yes, A and B are authorized to choose either remedy. C is an industrial partner and is prohibited from running a personal business without permission. Since C opened another pharmacy, the capitalist partners can either expel him or take the profits he made, and they can also demand damages.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and outlines remedies, but omits Article 1789 citation.',
    },
    {
        questionCode: 'TEST1-Q11',
        category: 'INCORRECT',
        answerText: 'No, their proposed election is unauthorized. Under the Civil Code, an industrial partner is free to operate any business during his spare time as long as it does not directly steal customers. A and B have no legal right to exclude C or take his profits unless their contract had an express non-compete clause.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1789 which imposes an absolute statutory prohibition on industrial partners engaging in any business.',
    },
    // =========================================================================
    // TEST1-Q12: Restriction on Managing Partner’s Authority: Third Party Knowledge
    // =========================================================================
    {
        questionCode: 'TEST1-Q12',
        category: 'CORRECT',
        answerText: 'No, the partnership was not bound by A’s sale to D. Under Article 1818 of the Civil Code, no act of a partner in contravention of a restriction on authority shall bind the partnership to persons having knowledge of the restriction. Here, the partnership agreement explicitly restricted A from selling equipment below a minimum price without B and C’s consent. A sold below that price without consent, and D had actual knowledge of this limitation before completing the purchase. Because D knew of the restriction, A’s unauthorized act does not bind the partnership.',
        expectedScoreRange: [75, 100],
        rationale: 'Accurately cites Article 1818, applies the bad-faith third-party exception, and correctly concludes non-binding effect.',
    },
    {
        questionCode: 'TEST1-Q12',
        category: 'PARTIALLY_CORRECT',
        answerText: 'The partnership is not bound by the sale to D. A was forbidden from selling below the minimum price without the other partners’ approval, and D knew about this restriction before buying. Since the buyer knew A lacked authority, the partnership cannot be forced to honor the sale.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and applies knowledge of restriction, but omits Article 1818 citation.',
    },
    {
        questionCode: 'TEST1-Q12',
        category: 'INCORRECT',
        answerText: 'Yes, the partnership was bound by A’s sale to D. Under the doctrine of apparent authority, an appointed managing partner has unrestricted power to sell merchandise to customers. Internal price restrictions are purely private matters between partners and cannot defeat a completed commercial sale to a buyer.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1818 by ignoring that third parties with knowledge cannot enforce acts in contravention of restrictions.',
    },
    // =========================================================================
    // TEST1-Q13: Partner’s Liability for Damages Caused by Fault / Negligence
    // =========================================================================
    {
        questionCode: 'TEST1-Q13',
        category: 'CORRECT',
        answerText: 'Yes, A is liable to the partnership for the loss caused by A’s fault. Under Article 1794 of the Civil Code, every partner is responsible to the partnership for damages suffered by it through the partner’s fault, and the partner cannot compensate such damages with profits and benefits earned through his industry. Here, A was responsible for equipment maintenance and received repeated warnings that the unit needed immediate repair, yet took no preventive measures. His inaction constitutes actionable negligence under Article 1794, rendering him liable for the resulting loss.',
        expectedScoreRange: [75, 100],
        rationale: 'Cites Article 1794, applies negligence rule, and notes prohibition on compensating damages with profits of industry.',
    },
    {
        questionCode: 'TEST1-Q13',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Yes, A is liable to the partnership. He was assigned to maintain the cold storage equipment and ignored multiple warnings that the unit was failing. Because the damage to the goods happened due to his carelessness and failure to repair the unit, he must pay for the partnership’s losses.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and factual negligence analysis, but omits Article 1794 citation.',
    },
    {
        questionCode: 'TEST1-Q13',
        category: 'INCORRECT',
        answerText: 'No, A is not liable to the partnership. Mechanical malfunctions in commercial refrigeration units are considered fortuitous events beyond human control. Furthermore, under the Civil Code, a partner’s industry and overall contribution to business profits automatically offset any accidental operational losses.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1794 by asserting fortuitous event defense and claiming damages can be offset by industry profits.',
    },
    // =========================================================================
    // TEST1-Q14: Partnership by Estoppel: Liability of Apparent Partner
    // =========================================================================
    {
        questionCode: 'TEST1-Q14',
        category: 'CORRECT',
        answerText: 'Yes, A is liable to C as a partner by estoppel. Under Article 1825 of the Civil Code, a person who represents himself, or consents to being represented, as a partner to anyone who on the faith of such representation gives credit to the apparent partnership is liable as though he were an actual member. Here, A represented to C that A and B were partners in “A and B Trading,” and C delivered merchandise on credit in reliance on that representation. Having induced C to extend credit, A is estopped from denying liability on the ground that no partnership was formally organized.',
        expectedScoreRange: [75, 100],
        rationale: 'Accurately cites Article 1825, defines elements of partnership by estoppel (representation, reliance, credit), and concludes liability.',
    },
    {
        questionCode: 'TEST1-Q14',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Yes, A is liable as a partner by estoppel. He told C that he and B were partners, and C relied on that statement when giving them merchandise on credit. A cannot avoid paying just because they never formally registered a partnership.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and notes reliance on representation, but omits Article 1825 citation and full statutory elements.',
    },
    {
        questionCode: 'TEST1-Q14',
        category: 'INCORRECT',
        answerText: 'No, A is not liable. Under the Civil Code, no partnership can exist without a formal contract registered with the SEC. Because “A and B Trading” was never legally organized, no partnership existed, and A has no partnership liability to C for the unpaid goods.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1825 by asserting formal registration is required to hold an apparent partner liable by estoppel.',
    },
    // =========================================================================
    // TEST1-Q15: Mutual Agency: Undisclosed Internal Credit Restriction
    // =========================================================================
    {
        questionCode: 'TEST1-Q15',
        category: 'CORRECT',
        answerText: 'Yes, the partnership was bound by A’s credit agreement with C. Under Article 1818 of the Civil Code, every partner is an agent of the partnership, and an act of a partner for apparently carrying on in the usual way the business of the partnership binds the firm, unless the partner lacks authority and the third person has knowledge of the lack of authority. Here, purchasing office supplies was in the usual course of the resale business, and C had no knowledge of the internal credit limitation. Consequently, the undisclosed limitation does not protect the partnership, and A’s contract bound the firm.',
        expectedScoreRange: [75, 100],
        rationale: 'Cites Article 1818, applies the usual course of business test, and notes that undisclosed internal restrictions do not affect innocent third parties.',
    },
    {
        questionCode: 'TEST1-Q15',
        category: 'PARTIALLY_CORRECT',
        answerText: 'Yes, the partnership is bound to pay C. A bought office supplies on credit, which is the normal business of the partnership. Since C had no idea that A had an internal spending limit set by B, C acted in good faith and the partnership is responsible for the purchase.',
        expectedScoreRange: [35, 70],
        rationale: 'Correct stance and good-faith third party rationale, but omits Article 1818 citation.',
    },
    {
        questionCode: 'TEST1-Q15',
        category: 'INCORRECT',
        answerText: 'No, the partnership was not bound by the credit agreement. Under the Civil Code, partners are strictly bound by their internal partnership agreements. Because A exceeded the credit limit set by the partners, A acted without authority, making the transaction purely A’s personal obligation with no liability attaching to the partnership.',
        expectedScoreRange: [0, 30],
        rationale: 'Directly contradicts Article 1818 by erroneously asserting that undisclosed internal restrictions bind innocent third parties.',
    },
];
