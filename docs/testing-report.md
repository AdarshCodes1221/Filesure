# Validation and interface verification

27 December 2026 · Windows x64 · Node 22.23.3 · npm 10.9.9 · Microsoft Edge 159.0.4402.78

## Checks and outcomes

| Check | Observed result |
| --- | --- |
| Original release installation | `npm ci --no-fund` in a separate working folder succeeded and the project built there |
| `npm test -- --silent=false` | 214 passed across 8 files in 1.49 s |
| `npm run lint -- --format json` | 37 files checked, no diagnostics |
| `npx tsc --noEmit` | Local TypeScript compiler exited successfully |
| `npm run build` | Type-check passed and Vite produced static HTML, CSS and JavaScript in `dist/` |
| `npm run test:e2e` | 29 passed in 1.0 min against the production preview, one worker |
| `npm audit` | 0 known vulnerabilities reported |

Run the build before the browser tests. The suite starts its own server on port 14173 and uses the system clipboard. Windows had reserved the previous port 4173, so Vite preview and Playwright now use the same available alternative. No page exceptions, browser console errors, HTTP failures or external HTTP requests were reported by the test assertions.

## What was exercised

- **Validation.** Tests cover the six CIN segments, all 42 registry spellings, 12 company types, LLPIN, year boundaries in India, leading zeroes, Unicode lookalikes, multiple errors and malformed lengths. [Evidence](registry-evidence.md) records examples and source quality.
- **Batch processing.** Tests cover CRLF, LF and CR, blank lines, original line positions, valid and invalid duplicates, unsupported text, single edits at every CIN position, a 150,000-character line and mixed batches. Unrecognized identifier formats are invalid. An otherwise sound CIN with an unfamiliar registry pair goes to Review. Later occurrences count as duplicates.
- **Interaction.** [Playwright](../e2e/checker.spec.ts) tested an empty check, sample data, actual paste, expanded fields, keyboard navigation, combined filters, pagination, copied values, downloaded CSV contents, clearing, stale results and a simulated clock failure followed by recovery.
- **Privacy and safety.** Tests exercise denied clipboard access, escaped HTML, formula starters and CSV quoting. The privacy scenario observed no HTTP requests during checking and found empty local and session storage with default preferences. Explicit preference changes wrote only the two expected keys. Reloading kept these choices and cleared the input. These checks cover the exercised paths only.
- **Accessibility.** Keyboard tests verified focus, guide dismissal, submission, header selectors and row expansion. The original browser suite also ran axe on expanded results at 320 and 1440 px.

## Year, registry and invisible character regressions

- [CIN tests](../src/validation/cin.test.ts) and [batch tests](../src/batch/diagnostics.test.ts) cover early years, the 1857 boundary, five-digit years, historical records, warnings and hidden characters.
- [Browser tests](../e2e/diagnostics.spec.ts) checked summary focus, line-level explanations, Review filtering and copy exclusions, explicit cleanup and undo at 320 and 1440 px. The Hindi dark results passed the selected axe checks at both widths.
- A browser test expanded SVG-like input as text, checked that the handler never ran and inspected a downloaded CSV for apostrophes before formulas hidden by invisible characters. Native spreadsheet applications were outside this check.

## Bilingual display matrix

See the [localization unit tests](../src/i18n/results.test.ts), [preference and accessibility tests](../e2e/preferences.spec.ts) and [touch and zoom tests](../e2e/display.spec.ts).

Each size ran in English light, English dark, Hindi light and Hindi dark in Edge. All 36 requested combinations passed. Two additional sizes brought the total to 44.

| Surface | Viewports in CSS pixels | Results |
| --- | --- | --- |
| Phones | 320 × 568, 360 × 800, 390 × 844, 430 × 932 | Single-column cards |
| Tablets | 768 × 1024, 1024 × 768 | Two-column cards |
| Laptop and desktops | 1366 × 768, 1920 × 1080, 2560 × 1440 | Table |
| Additional regression cases | 375 × 900, 1440 × 900 | Cards and table |

Playwright checked document width, clipped content, overlapping controls, button and selector heights, result layout and font availability. Editor and results screenshots for all nine requested sizes and four combinations were reviewed visually in contact sheets, with individual views checked at larger scale. The [screenshot gallery](interface.md) contains selected captures from the production preview. Full test images are local artifacts in `test-results/`.

- **Touch and rotation** ran in all four combinations. The tests tapped controls, expanded a card, applied a filter, opened the guide and restored cleared input across 390 × 844, 844 × 390, 568 × 320 and 320 × 568.
- **Native browser zoom** used separate temporary profiles at 100%, 125%, 200% and 400%. Measured widths were 1340, 1072, 670 and 335 CSS pixels. English light and Hindi dark results reflowed without document overflow. At high zoom, ordinary screenshot clipping initially captured blank backgrounds. Capturing the browser surface directly produced readable images for inspection.
- **Accessibility** checks in all four combinations ran axe on the initial desktop view and expanded results at 320, 768, 1440 and 1920 px. No violations were reported for the selected WCAG tags (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`).

Foreground and background contrast measurements in Edge covered muted text, action text, placeholder, footer, error text and status badges. The lowest sampled contrast was 5.84:1 in light mode and 7.39:1 in dark mode. Both were the invalid badge. These samples are not a complete contrast audit.

Initial viewport tests found that the native header selectors had only 42 px inside their borders. The surrounding control now allocates enough height for a 44 px target. Screenshot review also found a partially visible seventh sample line. The desktop editor now fits all eight sample rows. A regression checks this at 1440 px.

On the 320 × 568 display, the primary action initially fell below the viewport and the mobile editor showed part of another line. Moving padding outside the scroll area and using three complete lines on short phones kept the button visible. The test now checks its full visibility on that screen. A separate visual check showed the full CIN alongside line number 10,000. Expanded cards now stack the original and normalized values when two columns would split the identifier. Wider desktop layouts use up to 1480 px for the checker.

The tests confirmed that changing language and appearance retained input, output, filtering, pagination and expanded details. Filtered exports matched across languages. System mode followed an emulated OS change, and the controls remained usable when storage was blocked.

## Offline industry checks

Ten [unit tests](../src/results/industry.test.ts) exercise 2,343 exact codes, 391 broader class references, printed alternatives, translations, leading zeroes, unknown codes, the historical zero code, LLPINs, invalid inputs, filtering, duplicates, year independence and CSV.

Two additional [browser tests](../e2e/industry.spec.ts) disabled the network after loading the production build at 320 and 1120 px. The first check, opening details, English and Hindi searches, theme changes, filtering duplicates and CSV download succeeded without HTTP requests. The tests then restored connectivity for axe scans of the Hindi dark comparison. Neither scan reported selected-rule violations. An earlier offline probe found the Devanagari font was first requested on a language change. It now loads at startup.

Both offline tests searched for Printing and expanded the result for [L22210MH1995PLC084781](screenshots/industry-22210.png). A separate manual comparison of the regenerated tables caught six 2004 labels that included a following heading across a page break. The generator now recognises headings at the top of the next page and a regression checks code 26939.

An independent Vitest run within the suite created 10,000 valid-format CINs cycling through the NIC-2008 keys. Producing the English descriptions took **16.49 ms** and filtering for “wheat” took **12.13 ms**. Both measurements exclude batch validation and rendering. The cacheable production NIC module measured 278.39 kB before compression and 75.69 kB gzip.

## Mixed-batch measurements

| Rows | Batch engine | Paste to value | Submit to rendered results | Filter to rendered match |
| ---: | ---: | ---: | ---: | ---: |
| 100 | 1.13 ms | 38 ms | 46 ms | 14 ms |
| 1,000 | 9.07 ms | 41 ms | 30 ms | 13 ms |
| 10,000 | 90.45 ms | 209 ms | 116 ms | 12 ms |

Each five-row group used a listed CIN, a distinct LLPIN, a malformed LLPIN, a malformed CIN and an unknown value. At 10,000 rows the expected and actual totals agreed on 4,000 valid, 6,000 invalid and 7,996 repeat occurrences. They comprised 4,000 company candidates, 4,000 LLP candidates and 2,000 unknowns. The initial page contained 25 result rows.

Vitest timed the processing function with a fixed year. Browser paste timing includes automation and waiting for the textarea value. Submit and filter timings use the browser clock and animation frames after the expected DOM update. The filter selected one matching row. These are independent measurements from a single run, not averages or service guarantees. Startup and scheduling can make a smaller run slower.

An earlier simulated fill timed out on 10,000 lines. The browser suite now uses actual clipboard paste. It also exposed a clipboard newline defect subsequently fixed in the application. See [development decisions](development-decisions.md).

## Limits

This run used desktop Edge with emulated viewport sizes. Physical devices, professional Hindi language review, Firefox, Safari, manual screen-reader sessions, native spreadsheet round trips and a live Vercel deployment were not tested. Automated accessibility and dependency checks cannot establish full conformance or security. A valid identifier still requires separate registry verification.
