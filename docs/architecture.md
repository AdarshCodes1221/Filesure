# Architecture

The checker is a static, single-page React application. Vite bundles the client and its reference tables into `dist/`. It needs no account, backend, database, environment variables or registry connection. The [README](../README.md#architecture) shows the flow from pasted text to results.

## Module boundaries

| Module | Responsibility |
| --- | --- |
| [App](../src/App.tsx) | Owns draft text, checked batch, busy state and error recovery. Reads the year once per submission. |
| [Entry](../src/components/Entry.tsx) | Handles the labelled editor, physical line numbers, live count, sample, one-step undo and keyboard shortcut. |
| [Batch](../src/batch/process.ts) | Splits lines, detects likely families, calls validators, groups duplicates and aggregates totals. |
| [Validation](../src/validation/) | Provides ASCII normalization, the India year helper, typed CIN and LLPIN checks and ordered errors. |
| [Reference](../src/reference/) | Contains the registry and company type maps plus a separate offline industry dataset. |
| [Presentation preferences](../src/i18n/) | Typed English and Hindi labels, localized error and code displays, and browser theme preferences. See [interface decisions](interface.md). |
| [Components](../src/components/) | Render the guide, summary, filters, pagination and row details. A media query selects cards below 1120 CSS pixels and a table otherwise. |
| [Industry](../src/results/industry.ts) | Uses exact string keys only after validation. [The UI](../src/components/Industry.tsx) shows versioned matches or uncertainty. [Data provenance](industry.md) covers generation and attribution. |
| [Results](../src/results/) | Searches identifiers and industry descriptions, maps decoded fields and appends one English industry column to the protected CSV. |
| [Browser tests](../e2e/checker.spec.ts) | Exercise the production preview alongside [preferences and accessibility](../e2e/preferences.spec.ts) [touch, rotation and zoom](../e2e/display.spec.ts) and [disconnected lookup](../e2e/industry.spec.ts). Vitest runs the colocated unit tests under `src/`. |

## Batch contract

```ts
import { processBatch } from './src/batch/process'
import { currentIndiaYear } from './src/validation/shared'

const text = 'AAC-9147\n\n aac-9147 \nAAA1234'
const { rows, summary } = processBatch(text, currentIndiaYear())
// Physical lines 1, 3 and 4. Line 3 repeats line 1.
// Three rows, two valid, one invalid, one duplicate.
```

The detector uses several clues, including width, numeric runs and the separator. It can route malformed input to a relevant validator without changing a character. A row has a kind (`CIN`, `LLPIN` or `Unknown`), original and normalized strings, physical line number, first occurrence line, duplicate flag and validity. `valid` is true for valid, false for invalid and null for a review-only CIN. Check `valid !== false` before reading details. A review-only CIN retains its raw registry pair and an independent warning. A warning may also accompany an invalid CIN. Invalid rows have null decoded details and ordered errors containing field, code and message.

A map keyed by normalized text stores one first line per distinct value. Only subsequent occurrences are marked. Blank lines have no results and still count towards physical positions. CRLF, LF and CR are accepted.

- Valid + review + invalid = total.
- Companies + LLPs + unknown = total. Family counts include malformed candidates.
- Duplicate occurrences overlap those counts.

## State and resource use

Editing a checked list immediately removes the old batch and its actions. The summary always describes the full checked batch. Search and filters derive a subset in input order. Page changes affect only the visible slice, initially 25 rows. Bulk copy selects the requested validity across the matching subset. Review-only rows are available through individual copy and CSV. Export includes all matching rows. Individual copy uses one normalized value.

Processing scans input once with expected constant-time map operations per row. Memory scales with the input and retained results. Each filter change scans the checked rows. Search checks three exact NIC maps per valid CIN. For unmatched nonzero codes ending in zero it can also read two separate four-digit class maps. It never chooses a classification by year. The NIC module and local fonts load at startup so neither lookup nor language switching requires another connection. Pagination bounds the number of rendered results. Large batches yield a browser frame before synchronous checking. See [measurements](testing-report.md) and [trade-offs](development-decisions.md).

Only language and theme preferences may be saved in local storage. No result is posted to a server or written to browser storage by the app. User-initiated copies and downloads persist outside the page according to the user's browser and operating system.
