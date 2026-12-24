# bible-passage-reference-parser 4.0.0

Reads Bible references as people type them, by Stephen Smith (OpenBible.info), MIT licence (LICENSE.md in this folder).
Source: https://github.com/openbibleinfo/Bible-Passage-Reference-Parser, npm package `bible-passage-reference-parser` 4.0.0, files
`esm/bcv_parser.js` and `esm/lang/` en, ja, zh, es, fr and ur, unchanged. Used by `frontends/workspace/bibleref.js`, which fetches
the parser and one or two languages when a reference is typed (38 to 46 KB compressed), never with the page.

When 4.1.0 is on npm: it reads 3章16節 and the Urdu Bible's own book names, so `colons()` and the Urdu line in `bibleref.js` can go
(tried on 4.1.0-beta2, 2026-12-23). The Japanese names of `scripts/workspace_books.py` are still needed then.
