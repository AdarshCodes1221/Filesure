# Offline industry reference

**Source and attribution.** Adapted from India's Ministry of Statistics and Programme Implementation (MoSPI), National Industrial Classification (NIC), 2004 and 2008. FileSure's local extraction, wording adjustments, Hindi summaries and uncertainty handling are independent work. They carry no government endorsement and do not constitute official statistics.

## What the checker can establish

The [MoSPI Annual Survey of Industries manual, page 23](https://mospi.gov.in/sites/default/files/publication_reports/ASI/ASI_Manual_2021-22.pdf#page=23) identifies positions 2–6 as an industry code based on NIC-2004. A five-digit string alone does not tell us which classification a particular filing used. NIC-2008 is an additional reference for comparison. A match describes an activity under that edition. Confirm actual activities and registration separately.

| Source | Coverage in this project |
| --- | --- |
| [NIC-2004 introduction](https://mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2004_intro.pdf) and [detailed structure](https://www.mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2004_struc_detail.pdf) | 1,191 subclass entries on printed pages 20–77, including seven separately printed (A) alternatives. They occupy 1,184 distinct five-digit keys. |
| [MoSPI NIC-2008 code finder](https://www.mospi.gov.in/nic-2008-codefinder), [workbook](https://www.mospi.gov.in/uploads/documents/publicDocuments/1760616763355-NIC_2008.xlsx), [printed classification](https://mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2008_17apr09.pdf) and [corrigendum](https://www.mospi.gov.in/uploads/documents/publicDocuments/1760616687188-corrigendum_NIC_2008_3may2011.pdf) | 1,304 five-digit workbook keys. The five-digit index excludes higher-level rows. The generator restores 32 long titles from the corresponding printed entries because spreadsheet cells cut off near 200 characters. |
| Combined | 145 keys appear in both editions. The union contains **2,343 distinct five-digit strings** with 2,495 source entries. |

The [separate class index](../src/reference/industryClasses.json) adds 188 NIC-2004 and 234 NIC-2008 entries for **391 distinct four-digit prefixes**. Of these, 31 occur in both editions. The two indexes contain **2,917 description records** with 2,584 different English text strings. Some activities share the same wording. These counts describe reference data, not companies.

The counts reconcile with the subclass totals in the publications. The build checks the source hashes, counts, duplicate keys, title presence and known alternatives. Counts alone cannot establish that every source label is error-free. Cross-checks included the cotton processing, investment company and electricity examples, the leading-zero crop codes, the nursery additions and corrections such as 65200 for reinsurance. Other NIC editions and MCA-specific extensions are outside this dataset.

## Match policy

- For valid CINs, read the validator's existing `industryCode` string without parsing it as a number. Never infer a classification from the incorporation date or substitute a nearby five-digit code.
- A single exact match displays the reference edition. For example, `65993` matches the 2004 entry for non-operating financial holding companies. `62012` matches web-page design in 2008.
- When both editions match, **Details** compares them. For `01111`, the 2004 entry covers grain crops including pulses, while the 2008 entry is specific to wheat. Some other pairs have similar meanings. Two matches alone do not prove a conflict.
- NIC-2004 distinguishes some repair activities with an extra (A) suffix. A CIN has no room for that suffix. Keep both possibilities for `28998`, `29198`, `29248`, `29268`, `29298`, `31908` and `32308`.
- The NIC-2008 workbook supplies the keys, including corrections from the corrigendum. Two other apparent inconsistencies remain. The printed text uses `20213` for plant growth regulators and `95494` for motor driving school, while the workbook uses `20313` and `85494`. The app warns on affected workbook matches and on `20213`, which has a separate 2004 meaning. It does not introduce a guessed `95494` alias.
- When a nonzero code ends in zero and neither edition has a five-digit match, display any documented four-digit classes sharing the prefix as broader context. Show both editions when applicable. This is a display rule, not a claim that the registry used a zero as padding. Unmatched codes with other endings get no fallback.
- For [`L22210MH1995PLC084781`](screenshots/industry-22210.png), [NIC-2004, PDF page 15](https://www.mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2004_struc_detail.pdf#page=15) identifies **2221** as **Printing**. Its subclasses are 22211, 22212, 22213 and 22219. The app retains `22210`, explains that the exact subclass is absent and shows only class 2221. The [company’s annual report](https://nsearchives.nseindia.in/annual_reports/AR_29263_TCS_2025_2026_A_17427580_15052026234830.pdf#page=107) illustrates why a code match cannot establish present activities.
- Similarly `L17110MH1973PLC019786` retains `17110` and shows only the broader [class 1711](https://www.mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2004_struc_detail.pdf#page=9). Exact matches always take precedence.
- [Historical MCA evidence](research.md) supports accepting `00000` without assigning an activity. Valid LLPINs carry no industry field. Invalid rows show no industry attribution. None of these outcomes affects validation.

## Implementation and language

[Industry lookup](../src/results/industry.ts) makes a fixed number of keyed reads from [local tables](../src/reference/industryCodes.json). Vite eagerly loads a separate cacheable module with both editions and [Hindi labels](../src/i18n/industryHindi.json). The tested module is 75.69 kB compressed with gzip. The application needs an initial page load. A fresh offline visit or reload is outside its scope.

The Hindi interface provides concise Hindi descriptions for 81 edition-specific subclasses. Four additional class labels have dedicated Hindi translations. The remaining entries show a clearly labelled Hindi group alongside the English activity. All 161 historical and 238 newer groups have Hindi labels. Expanded results retain the source English title. These are project translations, with no claim of certified translation. Compact rows shorten long labels. Expand for the full stored text.

Search considers the normalized identifier and both English and Hindi activity text for all matching editions. CSV retains the existing 15 columns and appends **Industry description** with the English edition labels, alternatives or exception message. Invalid rows get a blank final cell. The same quoting and formula protection applies to every column. Clipboard actions continue to use normalized identifiers only.

## Reuse and regeneration

MoSPI's [copyright policy](https://www.mospi.gov.in/CopyrightPolicy) permits attributed reuse and adaptation of ministry-owned Category A material, subject to publication-specific and third-party terms. Its [GSDD FAQ](https://mospi.gov.in/faq) describes freely accessible publications in that category. The project treats these public MoSPI classification tables as such material. The files have no separate per-file open licence identified in this review. No right to government branding or third-party material is implied. Retain the attribution and adaptation notice when redistributing the data.

Normal development and deployment use the committed JSON. To independently rebuild it, download the three linked source files as `2004.pdf` (detailed structure), `2008.xlsx` and `2008.pdf` in a separate directory. Use a Python environment with PyMuPDF (tested with Python 3.12 and PyMuPDF 2.3).

```sh
python scripts/build_industry.py /path/to/source-files
npm test
git diff -- src/reference/industryCodes.json src/reference/industryClasses.json
```

[The generator](../scripts/build_industry.py) checks the downloaded files against pinned SHA-256 digests. It reads the class and subclass columns separately and uses the printed subclass column to avoid collecting cross-references, joins wrapped lines, removes bracketed 2004 explanatory notes and normalizes whitespace. Inspect changed publications, errata, title boundaries, language coverage and conflicts before updating any digest. The source tables contain occasional spelling and punctuation inconsistencies. No classification text is generated at runtime.
