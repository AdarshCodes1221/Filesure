# Interface review and bilingual support

The review used the working checker and the [FileSure search](https://www.filesure.in/search) and [compliance](https://www.filesure.in/tools/compliance-check) pages as references for task-focused entry. The checker keeps its local batch workflow.

## Review the current interface

| View | Screenshots |
| --- | --- |
| Desktop | [Empty editor](screenshots/desktop-light-empty.png) · [Mixed results](screenshots/desktop-light-mixed.png) · [10,000 rows](screenshots/large-batch-10000.png) |
| Expanded errors | [English, dark](screenshots/desktop-dark-details.png) · [Hindi, light](screenshots/desktop-hindi-results.png) |
| Validation feedback | [Incorporation year and registry review](screenshots/year-review.png) · [Invisible character in an LLPIN](screenshots/invisible-character.png) |
| Industry comparison | [Desktop](screenshots/industry-comparison.png) · [Hindi mobile card](screenshots/industry-hindi.png) |
| Mobile | [English, light](screenshots/mobile-light-editor.png) · [हिन्दी, dark](screenshots/mobile-dark-hindi.png) · [Expanded card](screenshots/mobile-dark-details.png) |

Playwright captured the production preview with the built-in sample, selected classification examples and a generated mixed batch. Some captures include the full scrollable page. Others frame the results to show a complete detail panel.

The original editor showed line numbers beside placeholder identifiers. Four zero totals appeared even before a check. These cues could make the page look like a completed submission. Examples now sit in a reference panel, with a labelled preview on narrow screens. The editor counts actual entries. Checked totals appear only after submission. Clear previously discarded work immediately. Undo now restores the preceding text.

## Shneiderman’s eight rules in this workflow

| Principle | Application |
| --- | --- |
| Consistency | Shared colour tokens, action styles, icons, status labels and monospaced identifier values apply across cards and tables. |
| Universal usability | Native language and theme selectors, scalable fonts, high-contrast feedback, keyboard operation and compact layouts support different reading and input needs. |
| Informative feedback | The editor counts nonblank lines. Status regions announce processing, totals, filter matches and clipboard or export outcomes. |
| Closure | A completed check states how many entries need review and links to the result rows. Counts distinguish repeat occurrences from invalid formats. |
| Error prevention | Input guidance sits next to the editor. Blank checks retain focus and explain what to enter. Editing removes outdated totals and export controls. |
| Reversal | Clear, hidden-character cleanup and sample replacement offer a single undo for previous input. Filter reset restores the full selection. |
| User control | Language and appearance can change mid-review without resetting the batch, selected filters, page, page size or open row. Users decide when to submit. |
| Recognition over recall | Examples, the keyboard shortcut, inline error cues and expandable field explanations reduce the need to remember codes or lengths. |

Undo holds only the preceding text in component memory until typing, another replacement, a nonblank check or page reload. It restores the input for review. A new check is required to rebuild the results.

## Language and data boundaries

[Preferences](../src/i18n/Preferences.tsx) provides the current language and theme without remounting the form. It updates the document title and language. The [English and Hindi catalogs](../src/i18n/messages.ts) share a TypeScript contract. A [display adapter](../src/i18n/results.ts) maps error codes and field names to Hindi corrections, and maps all 42 registry codes and 12 company types to Hindi labels. The UI keeps the original identifiers, code segments, numeric strings and leading zeroes intact.

Validation remains independent of localization. [Industry descriptions](industry.md) show both edition labels when needed. Hindi group labels are marked separately from translated subclass descriptions. The industry column in the CSV always uses English. Clipboard actions use normalized identifiers. CSV headings, exported descriptions and error messages retain the existing English format. A browser test compares the downloaded files byte for byte as UTF-8 text before and after a language change.

## Theme and accessibility

The default is English with system appearance. [Styles](../src/styles.css) use semantic tokens, CSS `color-scheme` and `light-dark()`. System mode follows operating-system changes. Explicit choices use only `filesure.language` and `filesure.theme` in local storage. If browser policy blocks storage, the current page still works. Inputs, results and filters are never saved to local or session storage.

Inter and Noto Sans Devanagari are bundled through Fontsource with system fallbacks. No remote font service is required. The interface uses visible focus outlines, native controls, labelled feedback and status text alongside icons. It respects reduced motion and supports forced-colour focus outlines. Use a current browser with CSS `light-dark()` support.

The [testing report](testing-report.md) records the viewport matrix, automated audits, sampled contrast and limits. Accessibility checks do not establish full WCAG conformance.
