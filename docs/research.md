# CIN and LLPIN evidence

Reviewed 27 December 2026. These are format checks only. A published record is evidence of a spelling at a point in time. It cannot establish current registration, listing, compliance or ownership. Use [MCA company and LLP search](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/company-llp-name-search.html) separately for registry enquiries. The checker makes no lookup requests.

## CIN

[MoSPI ASI Manual 2021–22, §3.3.3](https://mospi.gov.in/sites/default/files/publication_reports/ASI/ASI_Manual_2021-22.pdf#page=23) describes the 21 positions. Positions below start at 1.

| Positions | Field | Implemented check |
| --- | --- | --- |
| 1 | Listing | L means listed, U means unlisted as encoded |
| 2–6 | Industry | Five ASCII digits. The manual refers to NIC-2004. Do not infer a current activity or enforce one vintage of NIC. |
| 7–8 | State or registry | Require two ASCII letters. Compare with the [observed code list](registry-evidence.md) and flag unrecognized pairs for review. |
| 9–12 | Incorporation | Four ASCII digits from 1857 through the current calendar year in India, inclusive. |
| 13–15 | Company type | Three ASCII letters. Support the twelve codes below. |
| 16–21 | Registration | Six ASCII digits. Keep leading zeroes. No inferred allocation range. |

Year bounds and ASCII restrictions are project rules. [MCA company list, page 93](https://www.mca.gov.in/LLP/dca/Defaulters_List/CompanyListS_Z.pdf#page=93) includes Sebok International (P) Ltd. with **U00000DL2000PTC108492**. Accept 00000 without assigning it an industry. Its precise meaning remains unclear. See [offline industry research](industry.md) for the two MoSPI tables, corrections, edition conflicts and sources for the lookup.

The [validator](../src/validation/cin.ts) checks structure and supported codes. It does not infer that a numeric registration has been assigned or that the combination of fields was issued.

### Incorporation year

The [MoSPI ASI instruction manual](https://mospi.gov.in/sites/default/files/asi_results/Instruction-Manual-2023-24.pdf#page=23) identifies the four digits after the state code as the year of incorporation. It does not supply a minimum. The lower bound is an explicit plausibility policy for this application.

- The [Supreme Court of India, judgment of 26 March 2021, paragraphs 15.16–15.17](https://api.sci.gov.in/supremecourt/2020/212/212_2020_31_1503_27229_Judgement_26-Mar-2021.pdf#page=104) distinguishes registration of unincorporated companies under the 1850 Act from provision for incorporation under Act XIX of 1857.
- The first entry in the [MCA list of registrations up to 1980](https://www.mca.gov.in/Ministry/pdf/llpreg_1980.pdf#page=1) is `U74999RJ1857PLC000649` dated 25 March 1857. The next entries include `L50403WB1862PLC000114` and `L99999MH1863PLC000002`. These are regression fixtures.
- Together these support 1857 as a practical floor. The list alone cannot prove a universal minimum for every charter or legacy record. An earlier founding date can also predate incorporation. Confirm exceptional records with the MCA.
- The upper bound is the year in `Asia/Kolkata` when the batch is submitted. Exactly four ASCII digits are required. The checker distinguishes an impossible early year (`0001`, `1000`), zero, a future year and incorrect width (`10000`). Industry and registration numbers retain leading zeroes.

### Registry coverage

An unrecognized pair such as `ZZ` may reflect a transcription error or incomplete reference data. The checker retains the letters and asks for a source check. A non-letter such as the digit in `M1` fails the format check. A definite error takes precedence over a registry warning, and Details retains both. A warning does not assert that a code was ever issued.

### Company codes

The [MoSPI ASI instructions 2016–17, ownership table](https://www.mospi.gov.in/sites/default/files/publication_reports/instruction_for_filling_part-I-II_ASI_Schd16-17.pdf#page=4) document eleven codes. [CAG Report 16 of 2021, Annexure XXII](https://cag.gov.in/webroot/uploads/download_audit_report/2021/13_Annexures-061c1b9cd751e70.53281461.pdf#page=50) pairs U74140DL2015OPC284935 with the one-person class.

| Code | Meaning in the sources |
| --- | --- |
| PLC | Indian public limited, non-government |
| PTC | Indian private limited, non-government |
| OPC | One Person Company |
| GOI | Union government company |
| SGC | State government company |
| NPL | Non-profit, historically labelled Section 25 |
| FTC | Foreign private limited company incorporated in India |
| FLC | Foreign public limited company incorporated in India |
| GAP | Public guarantee and association category |
| GAT | Private guarantee and association category |
| ULL | Public company with unlimited liability |
| ULT | Private company with unlimited liability |

Keep the public/private distinction for FTC and FLC. The table does not establish a particular parent company or subsidiary relationship. NPL alone cannot prove a current licence or tax exemption. GAP and GAT are broad historical labels. Do not infer share capital or an exact legal arrangement. These sources do not prove that the twelve codes exhaust every period.

#### Conflicting labels

The [ASI Manual 2024–25, §3.3.3.1](https://mahaces.maharashtra.gov.in/files/survey/ASI%20Manual%202024-25.pdf#page=25) repeats the older ASI ownership table. The [FIU-India FINGate reporting manual, p. 70](https://fiuindia.gov.in/pdfs/quicklinks/User_Manual_Reports_FINGate_Portal.pdf#page=70) uses different terminology for the same positions.

- ASI puts FLC in the foreign public category. FINGate describes public financial leasing. For FTC, FINGate specifically describes a foreign subsidiary, while ASI uses a wider private foreign category. The checker follows the consistent ASI editions and the assignment's foreign-associated labels. It does not assert leasing activity or present ownership.
- FINGate describes GAP and GAT as general associations. The checker follows ASI's guarantee and association wording. Both distinguish public from private.
- For NPL the checker uses a general non-profit label, avoiding a claim about a specific licence or statute.

### Registry evidence

| Code | Interpretation | Published example |
| --- | --- | --- |
| PN | Pune registry, Maharashtra | [Bajaj Auto](https://investors.bajajauto.com/ar26/board-of-directors/) L65993PN2007PLC130076 |
| CT | Chhattisgarh | [State power generation company filing](https://cserc.gov.in/upload/upload_news/24-02-2026_1771933376.pdf#page=24) U40108CT2003SGC015821 |
| UR | Uttarakhand | [UJVN](https://cdnbbsr.s3waas.gov.in/s3cf05968255451bdefe3c5bc64d550517/uploads/2026/03/202603171102747915.pdf#page=1) U40101UR2001SGC025866 |
| TS | Telangana, secondary evidence | [Hyderabad Biostatisticians on ZaubaCorp](https://www.zaubacorp.com/HYDERABAD-BIOSTATISTICIANS-OPC-PRIVATE-LIMITED-U72100TS2024OPC191181) U72100TS2024OPC191181 |
| TG | Telangana | [Southern Power Distribution Company of Telangana](https://icadr.telangana.gov.in/Home/NotificationDownload?id=10106#page=1) U40109TG2000SGC034116 |

Accept all five spellings unchanged. The [full evidence table](registry-evidence.md) has a sample for each of the 42 supported codes. The examples do not establish effective dates or universal replacements. No comprehensive historical MCA codebook was located. Postal and vehicle abbreviations do not establish CIN usage.

An unrecognized registry pair prompts **Review** when all other checks pass. An unrecognized company type still fails the supported-type check. Neither result establishes whether a company is registered.

## LLPIN

[MCA public notice, page 2](https://www.mca.gov.in/Ministry/pdf/PublicNoticeLLPAct_06122018.pdf#page=2) lists ABK Holdings LLP as AAC-9147 and Ace Edufluence LLP as AAJ-7333. [MCA Find LLPIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html) provides separate registry lookup.

The assignment requires three ASCII letters, one ASCII hyphen and four ASCII digits. The notice supports this pattern by example. The reviewed sources do not include an exhaustive government issuance specification. Do not infer reserved numbers or reject 0000 on allocation grounds. State and year are not encoded. Listing is inapplicable.

## Design references

[FileSure search](https://www.filesure.in/search) foregrounds identifier entry and [compliance check](https://www.filesure.in/tools/compliance-check) focuses on a single task. This independent technical assignment uses a local batch workflow, restrained purple accents and a visible format-only explanation. It has no connection to FileSure data services.
