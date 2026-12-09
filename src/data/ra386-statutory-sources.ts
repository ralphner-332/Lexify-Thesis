/**
 * RA 386 (Civil Code of the Philippines) Authoritative Statutory Sources
 * Title IX: Partnership (Articles 1767 - 1867)
 * Authoritative Source: Supreme Court of the Philippines E-Library / Senate Legislative Reference Bureau
 * URL: https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386
 */

export interface LegalSourceRecord {
  articleNumber: string;
  statute: string;
  title: string;
  statutoryText: string;
  sourceUrl: string;
  sourceName: string;
  verified: boolean;
  flaggedForReview: boolean;
  reviewNotes?: string;
  supportingCases?: string[];
}

export const RA386_PARTNERSHIP_PROVISIONS: Record<string, Omit<LegalSourceRecord, 'supportingCases'>> = {
  'Article 1767': {
    articleNumber: 'Article 1767',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Definition and Requisites of Contract of Partnership',
    statutoryText:
      'By the contract of partnership two or more persons bind themselves to contribute money, property, or industry to a common fund, with the intention of dividing the profits among themselves.\nTwo or more persons may also form a partnership for the exercise of a profession.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1768': {
    articleNumber: 'Article 1768',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Separate Juridical Personality of Partnership',
    statutoryText:
      'The partnership has a juridical personality separate and distinct from that of each of the partners, even in case of failure to comply with the requirements of article 1772, first paragraph.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1769(2)': {
    articleNumber: 'Article 1769(2)',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Rules in Determining Existence of Partnership - Co-Ownership vs. Partnership',
    statutoryText:
      'In determining whether a partnership exists, these rules shall apply:\n(1) Except as provided by article 1825, persons who are not partners as to each other are not partners as to third persons;\n(2) Co-ownership or co-possession does not of itself establish a partnership, whether such-co-owners or co-possessors do or do not share any profits made by the use of the property;\n(3) The sharing of gross returns does not of itself establish a partnership, whether or not the persons sharing them have a joint or common right or interest in any property from which the returns are derived;\n(4) The receipt by a person of a share of the profits of a business is prima facie evidence that he is a partner in the business, but no such inference shall be drawn if such profits were received in payment:\n(a) As a debt by installments or otherwise;\n(b) As wages of an employee or rent to a landlord;\n(c) As an annuity to a widow or representative of a deceased partner;\n(d) As interest on a loan, though the amount of payment vary with the profits of the business;\n(e) As the consideration for the sale of a goodwill of a business or other property by installments or otherwise.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1771': {
    articleNumber: 'Article 1771',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Form of Partnership Contract; Public Instrument for Immovable Property',
    statutoryText:
      'A partnership may be constituted in any form, except where immovable property or real rights are contributed thereto, in which case a public instrument shall be necessary.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1772': {
    articleNumber: 'Article 1772',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Partnership with Capital of P3,000 or More; Recording in SEC',
    statutoryText:
      'Every contract of partnership having a capital of three thousand pesos or more, in money or property, shall appear in a public instrument, which must be recorded in the Office of the Securities and Exchange Commission.\nFailure to comply with the requirements of the preceding paragraph shall not affect the liability of the partnership and the members thereof to third persons.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1773': {
    articleNumber: 'Article 1773',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Requirement of Inventory Where Immovable Property Is Contributed; Void Contract',
    statutoryText:
      'A contract of partnership is void, whenever immovable property is contributed thereto, if an inventory of said property is not made, signed by the parties, and attached to the public instrument.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1775': {
    articleNumber: 'Article 1775',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Secret Articles of Partnership - Lack of Juridical Personality',
    statutoryText:
      'Associations and societies, whose articles are kept secret among the members, and wherein any one of the members may contract in his own name with third persons, shall have no juridical personality, and shall be governed by the provisions relating to co-ownership.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1778': {
    articleNumber: 'Article 1778',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Universal Partnership of All Present Property Defined',
    statutoryText:
      'A universal partnership of all present property is that in which the partners contribute all the property which actually belongs to them to a common fund, with the intention of dividing the same among themselves, as well as all the profits which they may acquire therewith.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1779': {
    articleNumber: 'Article 1779',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Scope of Universal Partnership of All Present Property; Future Property Exclusion',
    statutoryText:
      'In a universal partnership of all present property, the property which belonged to each of the partners at the time of the constitution of the partnership, becomes the common property of all the partners, as well as all the profits which they may acquire therewith.\nA stipulation for the common enjoyment of any other profits may also be made; but the property which the partners may acquire subsequently by inheritance, legacy, or donation cannot be included in such stipulation, except the fruits thereof.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1780': {
    articleNumber: 'Article 1780',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Universal Partnership of Profits Defined',
    statutoryText:
      'A universal partnership of profits comprises all that the partners may acquire by their industry or work during the existence of the partnership.\nMovable or immovable property which each of the partners may possess at the time of the celebration of the contract shall continue to pertain exclusively to each, only the usufruct passing to the partnership.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1781': {
    articleNumber: 'Article 1781',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Presumption in Favor of Universal Partnership of Profits',
    statutoryText:
      'Articles of universal partnership, entered into without specification of its nature, only constitute a universal partnership of profits.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1783': {
    articleNumber: 'Article 1783',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Particular Partnership Defined',
    statutoryText:
      'A particular partnership has for its object determinate things, their use or fruits, or a specific undertaking, or the exercise of a profession or vocation.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1785': {
    articleNumber: 'Article 1785',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Continuation of Partnership Beyond Fixed Term: Partnership at Will',
    statutoryText:
      'When a partnership for a fixed term or particular undertaking is continued after the termination of such term or particular undertaking without any express agreement, the rights and duties of the partners remain the same as they were at such termination, so far as is consistent with a partnership at will.\nA continuation of the business by the partners or such of them as habitually acted therein during the term, without any settlement or liquidation of the partnership affairs, is prima facie evidence of a continuation of the partnership.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1786': {
    articleNumber: 'Article 1786',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Partner as Debtor for Promised Specific Contribution; Warranty and Fruits',
    statutoryText:
      'Every partner is a debtor of the partnership for whatever he may have promised to contribute thereto.\nHe shall also be bound for warranty in case of eviction with regard to specific and determinate things which he may have contributed to the partnership, in the same cases and in the same manner as the vendor is bound with respect to the vendee. He shall also be liable for the fruits thereof from the time they should have been delivered, without the need of any demand.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1787': {
    articleNumber: 'Article 1787',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Appraisal of Goods Contributed as Capital',
    statutoryText:
      'When the capital or a part thereof which a partner is bound to contribute consists of goods, their appraisal must be made in the manner prescribed in the contract of partnership, and in the absence of stipulation, it shall be made by experts chosen by the partners, and according to current prices, the subsequent changes thereof being for account of the partnership.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1788': {
    articleNumber: 'Article 1788',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Liability for Interest and Damages on Unpaid Money Contribution or Converted Funds',
    statutoryText:
      'A partner who has undertaken to contribute a sum of money and fails to do so becomes a debtor for the interest and damages from the time he should have complied with his obligation.\nThe same rule applies to any amount he may have taken from the partnership coffers, and his liability shall begin from the time he converted the amount to his own use.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1789': {
    articleNumber: 'Article 1789',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Industrial Partner Prohibited from Engaging in Separate Business; Remedies',
    statutoryText:
      'An industrial partner cannot engage in business for himself, unless the partnership expressly permits him to do so; and if he should do so, the capitalist partners may either exclude him from the firm or avail themselves of the benefits which he may have obtained in violation of this provision, with a right to damages in either case.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1790': {
    articleNumber: 'Article 1790',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Presumption of Equal Capital Contributions',
    statutoryText:
      'Unless there is a stipulation to the contrary, the partners shall contribute equal shares to the capital of the partnership.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1791': {
    articleNumber: 'Article 1791',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Obligation of Capitalist Partners to Contribute Additional Capital to Save Venture',
    statutoryText:
      'If there is no agreement to the contrary, in case of an imminent loss of the business of the partnership, any partner who refuses to contribute an additional share to the capital, except an industrial partner, to save the venture, shall he obliged to sell his interest to the other partners.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1793': {
    articleNumber: 'Article 1793',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Partner Receiving Share of Partnership Credit; Debtor Insolvent',
    statutoryText:
      'A partner who has received, in whole or in part, his share of a partnership credit, when the other partners have not collected theirs, shall be obliged, if the debtor should thereafter become insolvent, to bring to the partnership capital what he received even though he may have given receipt for his share only.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1794': {
    articleNumber: 'Article 1794',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Partner’s Liability for Damages Caused by Fault; No Compensation with Profits',
    statutoryText:
      'Every partner is responsible to the partnership for damages suffered by it through his fault, and he cannot compensate them with the profits and benefits which he may have earned for the partnership by his industry. However, the courts may equitably lessen this responsibility if through the partner’s extraordinary efforts in other activities of the partnership, unusual profits have been realized.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1804': {
    articleNumber: 'Article 1804',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Sub-partnership (Associate of Partner); Delectus Personae',
    statutoryText:
      'Every partner may associate another person with him in his share, but the associate shall not be admitted into the partnership without the consent of all the other partners, even if the partner having an associate should be a manager.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1806': {
    articleNumber: 'Article 1806',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Duty to Render Full and True Information on Demand',
    statutoryText:
      'Partners shall render on demand true and full information of all things affecting the partnership to any partner or the legal representative of any deceased partner or of any partner under legal disability.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1813': {
    articleNumber: 'Article 1813',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Conveyance of Partner’s Whole Interest; Rights and Limitations of Assignee',
    statutoryText:
      'A conveyance by a partner of his whole interest in the partnership does not of itself dissolve the partnership, nor, as against the other partners in the absence of agreement, entitle the assignee, during the continuance of the partnership, to interfere in the management or administration of the partnership business or affairs, or to require any information or account of partnership transactions, or to inspect the partnership books; but it merely entitles the assignee to receive in accordance with his contract the profits to which the assigning partner would otherwise be entitled. However, in case of fraud in the management of the partnership, the assignee may avail himself of the usual remedies.\nIn case of a dissolution of the partnership, the assignee is entitled to receive his assignor’s interest and may require an account from the date only of the last account agreed to by all the partners.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1818': {
    articleNumber: 'Article 1818',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Mutual Agency; Authority of Partner in Ordinary Course of Business',
    statutoryText:
      'Every partner is an agent of the partnership for the purpose of its business, and the act of every partner, including the execution in the partnership name of any instrument, for apparently carrying on in the usual way the business of the partnership of which he is a member binds the partnership, unless the partner so acting has in fact no authority to act for the partnership in the particular matter, and the person with whom he is dealing has knowledge of the fact that he has no such authority.\nAn act of a partner which is not apparently for the carrying on of business of the partnership in the usual way does not bind the partnership unless authorized by the other partners.\nExcept when authorized by the other partners or unless they have abandoned the business, one or more but less than all the partners have no authority to:\n(1) Assign the partnership property in trust for creditors or on the assignee’s promise to pay the debts of the partnership;\n(2) Dispose of the good-will of the business;\n(3) Do any other act which would make it impossible to carry on the ordinary business of a partnership;\n(4) Confess a judgment;\n(5) Enter into a compromise concerning a partnership claim or liability;\n(6) Submit a partnership claim or liability to arbitration;\n(7) Renounce a claim of the partnership.\nNo act of a partner in contravention of a restriction on authority shall bind the partnership to persons having knowledge of the restriction.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1825': {
    articleNumber: 'Article 1825',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Partnership by Estoppel; Liability of Apparent Partner',
    statutoryText:
      'When a person, by words spoken or written or by conduct, represents himself, or consents to another representing him to any one, as a partner in an existing partnership or with one or more persons not actual partners, he is liable to any such persons to whom such representation has been made, who has, on the faith of such representation, given credit to the actual or apparent partnership, and if he has made such representation or consented to its being made in a public manner he is liable to such person, whether the representation has or has not been made or communicated to such person so giving credit by or with the knowledge of the apparent partner making the representation or consenting to its being made:\n(1) When a partnership liability results, he is liable as though he were an actual member of the partnership;\n(2) When no partnership liability results, he is liable pro rata with the other persons, if any, so consenting to the contract or representation as to incur liability, otherwise separately.\nWhen a person has been thus represented to be a partner in an existing partnership, or with one or more persons not actual partners, he is an agent of the persons consenting to such representation to bind them to the same extent and in the same manner as though he were a partner in fact, with respect to persons who rely upon the representation. When all the members of the existing partnership consent to the representation, a partnership act or obligation results; but in all other cases it is the joint obligation of the person acting and the persons consenting to the representation.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1828': {
    articleNumber: 'Article 1828',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Dissolution of Partnership Defined',
    statutoryText:
      'The dissolution of a partnership is the change in the relation of the partners caused by any partner ceasing to be associated in the carrying on as distinguished from the winding up of the business.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1829': {
    articleNumber: 'Article 1829',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Effect of Dissolution: Non-Termination of Partnership Entity',
    statutoryText:
      'On dissolution the partnership is not terminated, but continues until the winding up of partnership affairs is completed.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1834(2)(a)': {
    articleNumber: 'Article 1834(2)(a)',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Binding Effect of Post-Dissolution Transactions; Prior Creditor Without Notice',
    statutoryText:
      'After dissolution, a partner can bind the partnership by any act appropriate for winding up partnership affairs or completing transactions unfinished at dissolution;\nAlso by any transaction which would bind the partnership if dissolution had not taken place, provided the other party to the transaction:\n(1) Had extended credit to the partnership prior to dissolution and had no knowledge or notice of the dissolution; or\n(2) Though he had not so extended credit, had nevertheless known of the partnership prior to dissolution, and, having no knowledge or notice of dissolution, the fact of dissolution had not been advertised in a newspaper of general circulation in the place (or in each place if more than one) at which the partnership business was regularly carried on.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1835': {
    articleNumber: 'Article 1835',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Discharge of Partner’s Existing Liability Upon Dissolution',
    statutoryText:
      'The dissolution of the partnership does not of itself discharge the existing liability of any partner.\nA partner is discharged from any existing liability upon dissolution of the partnership by an agreement to that effect between himself, the partnership creditor and the person or partnership continuing the business; and such agreement may be inferred from the course of dealing between the creditor having knowledge of the dissolution and the person or partnership continuing the business.\nThe individual property of a deceased partner shall be liable for all obligations of the partnership incurred while he was a partner, but subject to the prior payment of his separate debts.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1836': {
    articleNumber: 'Article 1836',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Right to Wind Up Partnership Affairs',
    statutoryText:
      'Unless otherwise agreed, the partners who have not wrongfully dissolved the partnership or the legal representative of the last surviving partner, not insolvent, has the right to wind up the partnership affairs, provided, however, that any partner, his legal representative or his assignee, upon cause shown, may obtain winding up by the court.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1842': {
    articleNumber: 'Article 1842',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Accrual of Partner’s Right to an Account of Interest',
    statutoryText:
      'The right to an account of his interest shall accrue to any partner, or his legal representative as against the winding up partners or the surviving partners or the person or partnership continuing the business, at the date of dissolution, in the absence of any agreement to the contrary.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
  'Article 1850(1)': {
    articleNumber: 'Article 1850(1)',
    statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
    title: 'Limited Partnership: General Partner Contravening Certificate',
    statutoryText:
      'A general partner shall have all the rights and powers and be subject to all the restrictions and liabilities of a partner in a partnership without limited partners, except that without the written consent or ratification of the specific act by all the limited partners, a general partner or all of the general partners have no authority to:\n(1) Do any act in contravention of the certificate;\n(2) Do any act which would make it impossible to carry on the ordinary business of the partnership;\n(3) Confess a judgment against the partnership;\n(4) Possess partnership property, or assign their rights in specific partnership property, for other than a partnership purpose;\n(5) Admit a person as a general partner;\n(6) Admit a person as a limited partner, unless the right so to do is given in the certificate;\n(7) Continue the business with partnership property on the death, retirement, insanity, civil interdiction or insolvency of a general partner, unless the right so to do is given in the certificate.',
    sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
    sourceName: 'Supreme Court E-Library (Republic Act No. 386)',
    verified: true,
    flaggedForReview: false,
  },
};

/**
 * Resolves full authoritative LegalSourceRecord array for given provision strings and case citations.
 */
export function resolveLegalSourcesForQuestion(
  provisions: string[],
  caseCitations: string[] = []
): LegalSourceRecord[] {
  const sources: LegalSourceRecord[] = [];

  for (const rawProv of provisions) {
    // Normalize e.g. "Article 1767, Civil Code" -> "Article 1767"
    const matchedKey = Object.keys(RA386_PARTNERSHIP_PROVISIONS).find((k) =>
      rawProv.toLowerCase().includes(k.toLowerCase())
    );

    if (matchedKey && RA386_PARTNERSHIP_PROVISIONS[matchedKey]) {
      const template = RA386_PARTNERSHIP_PROVISIONS[matchedKey];
      sources.push({
        ...template,
        supportingCases: caseCitations.length > 0 ? caseCitations : undefined,
      });
    } else {
      // Flag unverified provision for manual review without hallucinating
      sources.push({
        articleNumber: rawProv,
        statute: 'Republic Act No. 386 (Civil Code of the Philippines)',
        title: 'Unverified Provision Reference',
        statutoryText: '',
        sourceUrl: 'https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/386',
        sourceName: 'Supreme Court E-Library',
        verified: false,
        flaggedForReview: true,
        reviewNotes: `Provision "${rawProv}" requires manual legal verification against Republic Act No. 386 text.`,
        supportingCases: caseCitations.length > 0 ? caseCitations : undefined,
      });
    }
  }

  return sources;
}
