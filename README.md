# FileSure CIN & LLPIN Checker

A browser-based checker for Indian Corporate Identity Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). It helps reviewers find transcription errors and duplicate entries in a mixed list while keeping each result tied to the original line.

**Scope:** A valid result means the identifier passes the local format and reference checks. It does not confirm MCA registration, activity, compliance, ownership or current listing. The app processes identifiers locally without a sign-in or registry request.

![Desktop checker showing the built-in sample, validation totals and first results](docs/screenshots/desktop.png)

[View the mobile result card with expanded CIN details](docs/screenshots/mobile.png)

## Try it

1. Select **Try sample** or paste one identifier per line.
2. Select **Check identifiers** or press Ctrl + Enter (Cmd + Enter on macOS) in the editor.
3. Open **Details** to compare the original and normalized text, inspect segments or read all errors.
4. Search or filter by status, entity and duplicates. Copy normalized identifiers or export matching rows across all pages.

The sample yields **8 checked, 5 valid, 3 invalid and 1 duplicate**. A repeat still counts towards validity. The first occurrence stays unflagged. Changing the input clears stale results.

## Local setup

Use Node.js 22.12 or newer within the 22.x line and npm. The release checks used Node 22.23.3 and npm 10.9.9.

```sh
git clone https://github.com/AdarshCodes1221/Filesure.git
cd Filesure
npm ci
npm run dev
```

Open the local URL printed by Vite. No environment file is required. For the production version, run `npm run build`, then `npm run preview`.

## Architecture

React and strict TypeScript handle the interface and data contracts. Vite builds static assets, Tailwind CSS provides styling and Lucide React supplies icons. Vitest, Playwright, axe and Oxlint cover verification.

```mermaid
flowchart TD
  A[Multiline input] --> B[Keep line numbers and normalize nonblank rows]
  B --> C{Likely format}
  C -->|CIN| D[Check six segments and year]
  R[Registry and company type maps] --> D
  C -->|LLPIN| E[Check prefix, hyphen and digits]
  C -->|Unknown| F[Explain unsupported format]
  D --> G[Track first occurrence and aggregate results]
  E --> G
  F --> G
  G --> H[Full batch summary]
  G --> I[Search and filters]
  I --> J[Paginated table or cards]
  I --> K[Copy or export matching rows]
```

See [module responsibilities](docs/architecture.md) and [engineering decisions](docs/development-decisions.md).

## Validation rules

| Identifier | Example | Checks |
| --- | --- | --- |
| CIN | `L65993PN2007PLC130076` | L/U, five industry digits, two registry letters, four year digits, three company-type letters and six registration digits |
| LLPIN | `AAC-9147` | Three ASCII letters, a standard hyphen and four ASCII digits |

- Normalize ASCII case and surrounding whitespace. Preserve internal mistakes and leading zeroes. Blank lines are skipped.
- Check all reliable segments independently. A shifted CIN receives a length error. A recognizable malformed LLPIN can still get separator or suffix feedback.
- Accept historical industry code `00000`. Reject year `0000` and years after the current year in India.
- Recognize 42 registry spellings and 12 company types. An unsupported code may reflect a gap in the reference data. Detection of very damaged inputs is heuristic.
- LLPINs do not encode a state or year. Listing is inapplicable.

The [MoSPI ASI manual](https://mospi.gov.in/sites/default/files/publication_reports/ASI/ASI_Manual_2021-22.pdf#page=23) describes CIN segments. An [MCA public notice](https://www.mca.gov.in/Ministry/pdf/PublicNoticeLLPAct_06122018.pdf#page=2) supplies LLPIN examples. See [research and conflicting definitions](docs/research.md) and [registry evidence](docs/registry-evidence.md) for the supporting records.

**CSV import:** Select text columns in spreadsheet software to retain leading zeroes. Formula-like values are prefixed with an apostrophe. CSV has no built-in column types.

## Verification

| Command | Purpose | Release result |
| --- | --- | --- |
| `npm test` | Vitest unit and regression tests | 179 passed |
| `npm run lint` | Oxlint | No diagnostics |
| `npx tsc --noEmit` | Strict TypeScript check | Passed |
| `npm run build` | Type-check and bundle to `dist/` | Passed |
| `npm run test:e2e` | Playwright against the production build | 11 passed |

Build before running the browser suite. Close any existing preview on port 4173. On Windows the configuration uses installed Microsoft Edge. On other platforms run `npx playwright install chromium` first. Clipboard tests replace clipboard contents with sample data.

See the [testing report](docs/testing-report.md) for performance measurements, accessibility coverage and remaining limitations.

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

After deployment, run the sample and confirm the totals above. Test a filtered export and a mobile result card on the hosted URL. See [Vercel's Vite guide](https://vercel.com/docs/frameworks/frontend/vite) and [Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

## Assignment materials

[AI conversation index](ai-chats/README.md) · [Testing report](docs/testing-report.md) · [Development decisions](docs/development-decisions.md)
