# Release verification

27 December 2026 · Windows x64 · Node 22.23.3 · npm 10.9.9 · Microsoft Edge 159.0.4402.78

## Checks and outcomes

| Check | Observed result |
| --- | --- |
| Clean installation | `npm ci --no-fund` in a separate working folder succeeded and the project built there |
| `npm test -- --silent=false` | 179 passed across 5 files in 1.09 s |
| `npm run lint -- --format json` | 25 files checked, no diagnostics |
| `npx tsc --noEmit` | Local TypeScript compiler exited successfully |
| `npm run build` | Type-check passed and Vite produced static HTML, CSS and JavaScript in `dist/` |
| `npm run test:e2e` | 11 passed in 20.5 s against the production preview, one worker |
| `npm audit` | 0 known vulnerabilities reported |

Run the build before the browser tests. The suite starts its own server on port 4173 and uses the system clipboard. The web server logged a terminal colour preference warning. No page exceptions, browser console errors, HTTP failures or external HTTP requests were reported by the test assertions.

## What was exercised

- **Validation.** The original 126 tests cover the six CIN segments, all 42 registry spellings, 12 company types, LLPIN, year boundaries in India, leading zeroes, Unicode lookalikes, multiple errors and malformed lengths. [Evidence](registry-evidence.md) records examples and source quality.
- **Batch processing.** Tests cover CRLF, LF and CR, blank lines, original line positions, valid and invalid duplicates, unsupported text, single edits at every CIN position, a 150,000-character line and mixed batches. Unknown values are invalid. Later occurrences count as duplicates.
- **Interaction.** [Playwright](../e2e/checker.spec.ts) tested an empty check, sample data, actual paste, expanded fields, keyboard navigation, combined filters, pagination, copied values, downloaded CSV contents, clearing, stale results and a simulated clock failure followed by recovery.
- **Privacy and safety.** Tests exercise denied clipboard access, escaped HTML, formula starters and CSV quoting. The privacy scenario observed no HTTP requests during checking and found empty local and session storage. These checks cover the exercised paths only.
- **Responsive layout.** Browser tests captured screenshots at widths of 320, 375, 390, 768, 1024 and 1440 CSS pixels. They checked horizontal overflow, control heights, long inputs, result layouts, details and filtered downloads. The [desktop](screenshots/desktop.png) and [mobile](screenshots/mobile.png) captures use the built-in sample.
- **Accessibility.** The axe checks on expanded results at 320 and 1440 pixels returned no violations for the selected WCAG tags. Keyboard tests verified focus, opening and closing the guide, submission and row expansion.

## Mixed-batch measurements

| Rows | Batch engine | Paste to value | Submit to rendered results | Filter to rendered match |
| ---: | ---: | ---: | ---: | ---: |
| 100 | 0.86 ms | 44 ms | 54 ms | 8 ms |
| 1,000 | 6.16 ms | 45 ms | 29 ms | 11 ms |
| 10,000 | 66.61 ms | 248 ms | 111 ms | 14 ms |

Each five-row group used a listed CIN, a distinct LLPIN, a malformed LLPIN, a malformed CIN and an unknown value. At 10,000 rows the expected and actual totals agreed on 4,000 valid, 6,000 invalid and 7,996 repeat occurrences. They comprised 4,000 company candidates, 4,000 LLP candidates and 2,000 unknowns. The initial page contained 25 result rows.

Vitest timed the processing function with a fixed year. Browser paste timing includes automation and waiting for the textarea value. Submit and filter timings use the browser clock and animation frames after the expected DOM update. The filter selected one matching row. These are independent measurements from a single run, not averages or service guarantees. Startup and scheduling can make a smaller run slower.

An earlier simulated fill timed out on 10,000 lines. The browser suite now uses actual clipboard paste. It also exposed a clipboard newline defect subsequently fixed in the application. See [development decisions](development-decisions.md).

## Limits

This run used desktop Edge with emulated viewport sizes. Physical devices, Firefox, Safari, manual screen-reader sessions, native spreadsheet round trips and a live Vercel deployment were not tested. Automated accessibility and dependency checks cannot establish full conformance or security. A valid identifier still requires separate registry verification.
