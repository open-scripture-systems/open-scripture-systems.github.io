# Web fonts

The site's own copies of its web fonts, so pages load them from the site and no other company sees a visit
(docs/REDEMPTIVE-DESIGN.md, principle 4). Made by `scripts/fetch_fonts.py` from the Google Fonts CSS API, the method of
google-webfonts-helper and Fontsource: woff2 files, one per unicode-range subset, so a browser downloads only the subsets
a page uses. Do not edit these files; run the script again to change a family.

- `fonts.css` (every page): Archivo, Inter, IBM Plex Mono, Gentium Book Plus.
- `urdu.css` (only where Urdu is on screen): Noto Nastaliq Urdu, Noto Naskh Arabic.

Every family is under the SIL Open Font License 1.1 (https://openfontlicense.org), which allows the fonts to be
copied and served with a web page. Their copyright belongs to their authors, named in each font's own metadata and on
its page at https://fonts.google.com. Japanese text uses the reader's own system fonts (design/tokens.css).
