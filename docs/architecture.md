# Architecture

The checker is a static, single-page React application. Vite bundles the client and its reference tables into `dist/`. It needs no account, backend, database, environment variables or registry connection. The [README](../README.md#architecture) shows the flow from pasted text to results.

## Module boundaries

| Module | Responsibility |
| --- | --- |
| [App](../src/App.tsx) | Owns draft text, checked batch, busy state and error recovery. Reads the year once per submission. |
| [Entry](../src/components/Entry.tsx) | Handles the labelled editor, physical line numbers, live count, sample and keyboard shortcut. |
| [Batch](../src/batch/process.ts) | Splits lines, detects likely families, calls validators, groups duplicates and aggregates totals. |
| [Validation](../src/validation/) | Provides ASCII normalization, the India year helper, typed CIN and LLPIN checks and ordered errors. |
| [Reference](../src/reference/) | Maps observed CIN registries and company categories to display labels. |
| [Components](../src/components/) | Render the guide, summary, filters, pagination and row details. A media query selects cards below 1120 CSS pixels and a table otherwise. |
| [Results](../src/results/) | Selects matching rows, maps decoded fields and produces a local CSV download. |
| [Browser tests](../e2e/checker.spec.ts) | Exercise the production preview. Vitest runs the colocated unit tests under `src/`. |

## Batch contract

```ts
import { processBatch } from './src/batch/process'
import { currentIndiaYear } from './src/validation/shared'

const text = 'AAC-9147\n\n aac-9147 \nAAA1234'
const { rows, summary } = processBatch(text, currentIndiaYear())
// Physical lines 1, 3 and 4. Line 3 repeats line 1.
// Three rows, two valid, one invalid, one duplicate.
```

The detector uses several clues, including width, numeric runs and the separator. It can route malformed input to a relevant validator without changing a character. A row has a kind (`CIN`, `LLPIN` or `Unknown`), original and normalized strings, physical line number, first occurrence line, duplicate flag and validity. Narrow on `valid` before reading `details`. Invalid rows have null decoded details and ordered errors containing field, code and message.

A map keyed by normalized text stores one first line per distinct value. Only subsequent occurrences are marked. Blank lines have no results and still count towards physical positions. CRLF, LF and CR are accepted.

- Valid + invalid = total.
- Companies + LLPs + unknown = total. Family counts include malformed candidates.
- Duplicate occurrences overlap those counts.

## State and resource use

Editing a checked list immediately removes the old batch and its actions. The summary always describes the full checked batch. Search and filters derive a subset in input order. Page changes affect only the visible slice, initially 25 rows. Copy and export use the entire matching subset. Individual copy uses one normalized value.

Processing scans input once with expected constant-time map operations per row. Memory scales with the input and retained results. Each filter change scans the checked rows. Pagination bounds the number of rendered results. Large batches yield a browser frame before synchronous checking. See [measurements](testing-report.md) and [trade-offs](development-decisions.md).

No result is posted to a server or written to browser storage by the app. User-initiated copies and downloads persist outside the page according to the user's browser and operating system.
