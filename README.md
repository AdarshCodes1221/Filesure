# FileSure CIN & LLPIN Checker

**[Open the live CIN & LLPIN Checker](https://filesure-pink.vercel.app/)**

A browser-based checker for Indian Corporate Identity Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). It helps reviewers find transcription errors and duplicate entries in a mixed list while keeping each result tied to the original line.

[Try the sample](#try-it) · [Screenshots](#screenshots) · [Validation methodology](#validation-methodology) · [Local setup](#local-setup) · [Test results](#verification)

## The problem

A missing hyphen, a mistyped year or an extra space can be hard to find in a spreadsheet of thousands of identifiers. Paste the column once to see which lines need attention, why they failed and where each duplicate first appeared.

**Valid means the format passed local checks.** Confirm registration, activity, ownership, compliance and current listing separately with the Ministry of Corporate Affairs (MCA). The checker runs in the browser without a sign-in or registry request.

![Empty desktop editor with CIN and LLPIN examples](docs/screenshots/desktop-light-empty.png)

## Core features

- Check a mixed list, keep line numbers and inspect all applicable errors for each entry.
- Look up CIN industry descriptions offline. Search English activities or Hindi labels and include the description in CSV.
- Review a paginated table or cards below 1120 CSS pixels. Search, combine filters and export all matches, including other pages.
- Switch between **English** and **हिन्दी** or **Light**, **Dark** and **System** without losing the batch. System follows the device's colour preference. Only explicitly selected language and theme preferences are saved.
- Restore the previous text after clearing or replacing it with the sample. Editing or checking again ends the undo opportunity.

## Try it

1. Select **Try sample** or paste one identifier per line.
2. Select **Check identifiers** or press Ctrl + Enter (Cmd + Enter on macOS) in the editor.
3. Open **Details** to compare the original and normalized text, inspect segments or read all errors.
4. Search or filter by status, entity and duplicates. Copy normalized identifiers or export matching rows across all pages.

The sample yields **8 checked, 5 valid, 3 invalid and 1 duplicate**. A repeat still counts towards validity. The first occurrence stays unflagged. Changing the input clears stale results.

## Offline industry lookup

For a CIN marked Valid or Review, the checker reads positions 2–6 as a five-digit string. It searches local tables adapted from MoSPI’s [NIC-2004 classification](https://www.mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2004_struc_detail.pdf) and [NIC-2008 workbook](https://www.mospi.gov.in/nic-2008-codefinder). Once the app loads, lookup, search and CSV export work offline.

| Coverage | Industry codes | What appears in the results |
| --- | ---: | --- |
| Exact five-digit matches | 2,343 | The description and source edition. Open **Details** to compare overlapping entries such as `01111`. |
| Broader class only | 391 | For some codes ending in zero, the first four digits identify a class. The original code stays visible. |
| **Total with industry information** | **2,734** | The bundled tables contain 2,917 description records across both editions. |

For example, `L22210MH1995PLC084781` contains `22210`. Neither edition lists that exact subclass. The checker shows **Printing** under NIC-2004 class `2221` and explains the difference.

![Expanded CIN details showing code 22210 and the broader NIC-2004 class 2221 for Printing](docs/screenshots/industry-22210.png)

The incorporation year does not determine the edition. A match cannot establish current business activity. Missing descriptions and historical `00000` codes leave the format result unchanged. LLPINs have no industry field. Invalid identifiers receive no inferred industry.

[Sources, reuse terms and how the data was checked](docs/industry.md)

## Screenshots

![A year outside the accepted range and a separate registry warning](docs/screenshots/year-review.png)

<details>
<summary>Locate and remove a zero-width character</summary>

![Expanded result marking a zero-width space as U+200B and linking to the cleanup action](docs/screenshots/invisible-character.png)

</details>

![Dark desktop results showing three errors for a single CIN](docs/screenshots/desktop-dark-details.png)

| English editor | हिन्दी में डार्क मोड | Expanded CIN card |
| --- | --- | --- |
| ![Light mobile editor](docs/screenshots/mobile-light-editor.png) | ![Hindi mobile editor in dark mode](docs/screenshots/mobile-dark-hindi.png) | ![Mobile details with the original CIN and its six fields](docs/screenshots/mobile-dark-details.png) |

<details>
<summary>Compare NIC editions in English and Hindi</summary>

![Desktop comparison of the two NIC descriptions for 01111](docs/screenshots/industry-comparison.png)

![Hindi mobile card with both NIC editions and their English descriptions](docs/screenshots/industry-hindi.png)

</details>

<details>
<summary>Review mixed results, Hindi error details and a 10,000-row batch</summary>

![Desktop sample with five valid rows, three invalid rows and one repeat](docs/screenshots/desktop-light-mixed.png)

![Hindi desktop results with three expanded validation errors](docs/screenshots/desktop-hindi-results.png)

![Large batch with 10,000 checked identifiers and the first page of results](docs/screenshots/large-batch-10000.png)

</details>

## Local setup

Use Node.js 22.12 or newer within the 22.x line and npm. The local checks used Node 22.23.3 and npm 10.9.9.

```sh
git clone https://github.com/AdarshCodes1221/Filesure.git
cd Filesure
npm ci
npm run dev
```

Open the local URL printed by Vite. No environment file is required. For the production version, run `npm run build`, then `npm run preview`.

## Architecture

The checker runs entirely in the browser. React manages the interface. Pure TypeScript functions validate each line using bundled reference data. The original input and line numbers stay available throughout the check.

```mermaid
flowchart TD
  A["Normalize lines"] --> B["Detect format"]
  B --> C["CIN checks"]
  B --> D["LLPIN checks"]
  B --> E["Unknown format"]
  C --> F["Flag duplicates"]
  D --> F
  E --> F
  F --> G["Batch summary"]
  F --> H["Search and filter"]
  I["Offline NIC data"] --> H
  H --> J["Table or cards"]
  H --> K["Copy or CSV"]
```

The summary counts every checked row. Filters narrow the results shown on screen and the rows available to copy or export. Industry descriptions come from local NIC tables for CINs marked **Valid** or **Review**.

Vite builds the static site with React, strict TypeScript, Tailwind CSS and Lucide React. Vitest, Playwright, axe and Oxlint cover verification.

See [module responsibilities](docs/architecture.md) and [engineering decisions](docs/development-decisions.md).

## Accessibility and Shneiderman’s Eight Golden Rules

| Rule | How the checker applies it |
| --- | --- |
| Strive for consistency | Tables and cards share labels, status icons and colours. Each status includes text. |
| Seek universal usability | English and Hindi, bundled fonts, keyboard controls, visible focus and responsive layouts support different readers and displays. |
| Offer informative feedback | A live count excludes blank lines. Status messages announce progress, filter matches and copy or export outcomes. |
| Design dialogs to yield closure | A completed check shows totals and links to the rows that need review. |
| Prevent errors | Examples show the required formats. Empty submissions focus the editor. Edits remove stale export actions. |
| Permit easy reversal | Undo restores cleared or replaced text. Reset filters brings back all rows. |
| Keep users in control | Users choose when to validate, change appearance, copy or download. |
| Reduce short-term memory load | The format guide, original input, first occurrence and field breakdown are available during review. |

See [interface decisions](docs/interface.md) for storage, focus and language behaviour.

## Validation methodology

| Identifier | Example | Checks |
| --- | --- | --- |
| CIN | `L65993PN2007PLC130076` | 21 characters with L (listed) or U (unlisted), five industry digits, two registry letters, four year digits, three company-type letters and six registration digits |
| LLPIN | `AAC-9147` | Three ASCII letters, a standard hyphen and four ASCII digits |

1. **Keep the source.** Skip blank lines, retain the original text and line numbers, trim surrounding whitespace and uppercase ASCII letters. Leading zeroes survive. Repeated normalized values point to the first matching line.
2. **Identify the format.** Length, numeric runs and separators help route damaged identifiers. Check every reliably positioned field. For a shifted CIN, report a length issue unless the surrounding fields clearly isolate a year of the wrong width. LLPINs encode neither state nor year. Listing is inapplicable.
3. **Check the year.** Positions 9–12 must contain exactly four ASCII digits from **1857 through the current year in India**. `0000` is zero, `0001` and `1000` are too early, and `10000` has five digits. A future year gets its own message. The [MCA registration list](https://www.mca.gov.in/Ministry/pdf/llpreg_1980.pdf#page=1) includes a CIN dated 1857. The [Supreme Court’s legislative history](https://api.sci.gov.in/supremecourt/2020/212/212_2020_31_1503_27229_Judgement_26-Mar-2021.pdf#page=104) explains the 1857 incorporation law. We use 1857 as a [plausibility threshold](docs/research.md#incorporation-year). The sources do not establish a universal MCA minimum.
4. **Compare reference data.** The checker recognizes 42 registry spellings including `PN`, `CT`, `UR` and `TS`. It accepts 12 company types (`PLC`, `PTC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `FLC`, `GAP`, `GAT`, `ULL`, `ULT`) and historical industry code `00000`.

| Status | Meaning | Example |
| --- | --- | --- |
| **Valid** | All local checks passed. | `L22210MH1995PLC084781` |
| **Review** | Two registry letters are missing from the local list. Compare them with the original MCA record. | `L22210ZZ1995PLC084781` |
| **Invalid** | At least one check failed. Details shows the issue and any separate registry warning. | `L22210MH0001PLC084781` or a registry containing a digit such as `M1` |

Filter **Review** to inspect these rows. They appear in CSV and can be copied individually. Neither bulk copy action includes them.

**Hidden characters** such as zero-width spaces are errors, even at the edges. Details shows a marker such as `[U+200B]` and the first affected position, counting Unicode code points in the normalized value from 1. **Remove from all lines** is optional. Inspect the edit, use **Undo** if needed, then check again.

The [MoSPI ASI manual](https://mospi.gov.in/sites/default/files/publication_reports/ASI/ASI_Manual_2021-22.pdf#page=23) describes CIN segments. An [MCA public notice](https://www.mca.gov.in/Ministry/pdf/PublicNoticeLLPAct_06122018.pdf#page=2) supplies LLPIN examples. See [research and conflicting definitions](docs/research.md) and [registry evidence](docs/registry-evidence.md) for the supporting records.

## Input and export safety

- **HTML and XSS.** React renders pasted values as text. A [browser regression test](e2e/diagnostics.spec.ts) expands markup containing an SVG event handler and checks that it stays inert. See [OWASP’s XSS guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).
- **CSV formula injection.** The [exporter](src/results/csv.ts) quotes every cell, doubles embedded quotes and prefixes risky cells with an apostrophe. It checks for `=`, `+`, `-`, `@` and full-width equivalents even after whitespace, controls or invisible characters. See [OWASP’s CSV guidance](https://owasp.org/www-community/attacks/CSV_Injection).
- **Spreadsheet imports.** Import identifiers and codes as text to keep leading zeroes. Clipboard copy supplies plain identifiers without CSV safeguards. Spreadsheet behaviour can vary, especially after saving and reopening a CSV.

## Known limitations

Reference lists reflect observed records and can miss historical or newly assigned codes. Only the five-digit shape affects industry validation. Lookup requires a successful initial page load. Hindi descriptions cover 81 edition-specific subclasses and four additional class labels. Other matches show their Hindi group with the precise English activity. The year check depends on the device clock. Checking runs on the main thread, so very large lists can pause interaction.

CSV appends an English **Industry description** column after Errors. Exported labels and messages stay in English in both languages.

## Verification

| Command | Purpose | Release result |
| --- | --- | --- |
| `npm test` | Vitest unit and regression tests | 214 passed |
| `npm run lint` | Oxlint | No diagnostics |
| `npx tsc --noEmit` | Strict TypeScript check | Passed |
| `npm run build` | Type-check and bundle to `dist/` | Passed |
| `npm run test:e2e` | Playwright against the production build | 29 passed |
| `npm audit` | Dependency advisories | 0 known vulnerabilities reported |

Build before running the browser suite. Close any existing preview on port 14173. On Windows the configuration uses installed Microsoft Edge. On other platforms run `npx playwright install chromium` first. Clipboard tests replace clipboard contents with sample data.

On 27 December 2026, Playwright exercised 11 viewport sizes in both languages and both explicit themes in desktop Edge. The 44 combinations include all 36 requested cases. Selected axe checks reported zero violations. Touch and orientation were emulated. Native zoom ran from 100% to 400%.

In a single local run, **10,000 mixed rows** took **90.45 ms** in the batch engine. Separate browser measurements recorded **209 ms** to paste, **116 ms** from submit to rendered results and **12 ms** to filter. A separate 10,000-CIN benchmark produced English descriptions in **16.49 ms** and searched them in **12.13 ms**. Timings vary by device and workload. See the [testing report](docs/testing-report.md) for smaller batches, methods and coverage limits.

## Deploy on Vercel

Import [AdarshCodes1221/Filesure](https://github.com/AdarshCodes1221/Filesure) as a Git project in Vercel. Confirm these settings before selecting **Deploy**.

| Setting | Value |
| --- | --- |
| Root directory | Repository root |
| Framework preset | Vite |
| Node.js | 22.x |
| Production branch | `main` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | None required |


