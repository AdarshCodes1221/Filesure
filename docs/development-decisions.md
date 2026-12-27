# Engineering decisions

## Preserve evidence and report useful errors

A bulk checker should let a reviewer trace a result back to the pasted line. The batch code stores the original text alongside the normalized value. Only outer whitespace and ASCII letter case are normalized. General Unicode uppercasing could convert a dotless ı into I or expand ß into SS. Those transformations can hide errors or change field boundaries.

A regular expression checks structure. Independent checks explain field failures in order. An exact-width CIN with a bad listing, unknown registry and future year can report all three. An isolated extra or missing year digit receives a year-specific length diagnosis when the surrounding fields are aligned. Other shifted CINs receive an overall length error. An LLPIN hyphen can still separate a short prefix from an intact suffix.

The [year policy](research.md#incorporation-year) uses 1857 as a documented plausibility floor. The Indian calendar year is computed once per check and passed to the validators. This makes year rollover testable and keeps the same cutoff throughout a batch.

### Invisible characters

JavaScript trimming can remove a byte-order mark (U+FEFF) at either end. The validator preserves it, detects Unicode format controls and default-ignorable characters, and reports the first position counted in code points after trimming ordinary outer whitespace. The interface displays markers such as `[U+200B]`. Family detection can ignore these characters as a clue, while validation and duplicate detection keep them. Removing them from all lines is an explicit edit with one-step undo. This clears stale results and requires a fresh check.

## Decide when to identify a malformed value

Length alone incorrectly classified long digit strings as CINs. The detector now combines clues from positions near the start, middle and end. A regression test inserting a character inside the type code exposed a second problem. A narrow allowance for an edited type segment now routes that input to CIN length validation without changing the text.

Ambiguous text can still be classified as unknown. Detection chooses an explanation. It never makes a malformed identifier valid.

## Keep decisions reproducible

Registry spellings come from [published examples](registry-evidence.md). The maps are local and versioned. An unfamiliar two-letter registry code triggers a review warning. The summary, status filter, copy actions and export distinguish this case from a malformed registry. Unknown company types still fail the supported-type check. The [research notes](research.md) describe conflicting company labels and the evidence for industry code 00000.

## Count and display large batches

A map stores the first line for each normalized value. A second occurrence is a duplicate even if both entries fail validation. A set alone would not give the reviewer the first line number. The summary covers all checked rows, while search, filters and pagination select rows for display.

An early preview exercised the engine through scripts while the public page still showed a placeholder. The browser suite now interacts with visible controls and inspects results, clipboard contents and downloaded files. The desktop table summarizes multiple issues in a narrow column. Details retain the full messages. Narrow layouts render cards with the same controls.

Rendering the first 25 of 10,000 rows kept the page size bounded in [testing](testing-report.md). The current synchronous checker avoids worker setup and serialization. Very large inputs can still occupy the main thread. Reassess this choice if slower devices show sustained delays.

## Keep the scope of actions clear

Editing input discards the previous results and removes their copy and export controls. Bulk actions use matching rows across all pages. A clipboard test caught a literal backslash followed by n between identifiers. The fix writes real line breaks and the test accepts both Windows and Unix clipboard conventions.

CSV export quotes each field, doubles embedded quotes and prefixes formula-like values with an apostrophe. That protective character intentionally changes hazardous values in the download. Import identifiers and numeric codes as text to retain leading zeroes. Spreadsheet behavior varies, especially after saving a CSV again. See [OWASP CSV injection guidance](https://owasp.org/www-community/attacks/CSV_Injection).
