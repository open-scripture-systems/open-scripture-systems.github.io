Open Logos (みことば工房), by Open Scripture Systems, formerly Open Word Study: https://open-scripture-systems.github.io/ (earlier at https://vadneyk.github.io/open-word-study-site/ and https://vadneyk.github.io/open-scripture-systems/, which redirect)

# Data sources and licences

| Source | Used for | Licence |
|---|---|---|
| STEPBible TAGNT, Tyndale House Cambridge, https://github.com/STEPBible/STEPBible-Data | Greek words, lemma, Strong's, morphology, glosses | CC BY 4.0 |
| STEPBible TIPNR, Tyndale House Cambridge, https://github.com/STEPBible/STEPBible-Data | People, places and things, with every name and reference | CC BY 4.0 |
| OpenBible.info cross references, https://www.openbible.info/labs/cross-references/ | Cross references ranked by reader votes | CC BY 4.0 |
| unfoldingWord Translation Notes, https://git.door43.org/unfoldingWord/en_tn | Notes on hard phrases; MTS stage (b) context notes | CC BY-SA 4.0 |
| unfoldingWord Translation Words, https://git.door43.org/unfoldingWord/en_tw | MTS stage (b) context notes: definitions of key terms, names and other terms | CC BY-SA 4.0 |
| unfoldingWord Translation Questions, https://git.door43.org/unfoldingWord/en_tq | Questions a listener should be able to answer: MTS passage context and commentary sources, BB passage checks (modified: one slip corrected) | CC BY-SA 4.0 |
| Wikipedia, 名古屋弁, 三河弁, 大阪弁, 近畿方言 and Kansai dialect (https://ja.wikipedia.org/wiki/名古屋弁, https://en.wikipedia.org/wiki/Kansai_dialect) and 熱田神宮, 知立神社, 砥鹿神社, Wikipedia contributors | Single facts, restated, in the dialect files (mts/dialects/) and local guides (mts/guides/) | CC BY-SA 4.0 |
| 方言文法全国地図 (Grammar Atlas of Japanese Dialects), National Institute for Japanese Language and Linguistics, https://www2.ninjal.ac.jp/hogen/dp/gaj_all/gaj_all.html | Single facts, cited with map numbers, in mts/dialects/; no data rows are copied | Research and education, credit to NINJAL |
| unfoldingWord Translation Words Links, https://git.door43.org/unfoldingWord/en_twl | Which Translation Words article belongs to which word in a verse; MTS checkpoint cross-check | CC BY-SA 4.0 |
| MACULA Greek Linguistic Datasets, available at https://github.com/Clear-Bible/macula-greek/ (Biblica, Inc) | MTS stage (b): clause predicates, verb phrases and pronoun referents (SBLGNT syntax trees) | CC BY 4.0 (Louw-Nida fields not used; see below) |
| SBL Greek New Testament (SBLGNT), Society of Biblical Literature and Logos Bible Software, https://github.com/LogosBible/SBLGNT | Greek words quoted in MTS stage (b) context notes, as carried in the MACULA trees | CC BY 4.0 |
| Creeds.json, https://github.com/NonlinearFruit/Creeds.json | Exact Nicene and Apostles' Creed lines quoted in mts/checkpoints.json | Texts marked Public Domain; repo under the Unlicense |
| STEPBible TAHOT, Tyndale House Cambridge, https://github.com/STEPBible/STEPBible-Data | Hebrew OT words, lemmas, glosses, morphology | CC BY 4.0 |
| STEPBible TBESH, Tyndale House Cambridge, https://github.com/STEPBible/STEPBible-Data | Hebrew word class, relations and the gloss that names the word a sense belongs to | CC BY 4.0 |
| STEPBible TBESG, Tyndale House Cambridge, https://github.com/STEPBible/STEPBible-Data | Abbott-Smith lexicon entries (1922) on the Greek Word Study page; markup simplified, NT references turned into reader links (scripts/tbesg.py) | CC BY 4.0 |
| UBS Dictionary of New Testament Greek and UBS Dictionary of Biblical Hebrew (c) United Bible Societies, 2023, https://github.com/ubsicap/ubs-open-license | Senses box on the Word Study pages: domain, definition, glosses, reference counts (scripts/export_ubs.py). The files made from them (word-study/ubs/, hebrew/ubs/) are CC BY-SA 4.0 too and are kept apart from all other data | CC BY-SA 4.0 |
| Open Scriptures Hebrew Lexicon (BrownDriverBriggs.xml, LexicalIndex.xml), Open Scriptures Hebrew Bible Project, https://github.com/openscriptures/HebrewLexicon | Brown-Driver-Briggs entries (1906, public domain text) on the Hebrew Word Study page; markup simplified, references turned into reader links (scripts/bdb.py) | CC BY 4.0 |
| Open Scriptures Hebrew Bible lexical index, https://github.com/openscriptures/HebrewLexicon | Hebrew words from the same root, with part of speech | CC BY 4.0 |
| hebrew-transliteration, Charles Loder, https://www.npmjs.com/package/hebrew-transliteration | Hebrew pronunciation letters in the Interlinear Reader | MIT |
| Berean Standard Bible and Berean interlinear tables, https://berean.bible | English renderings aligned to Greek | Public domain |
| unfoldingWord Literal Text (ULT), https://git.door43.org/unfoldingWord/en_ult | English renderings aligned to Greek | CC BY-SA 4.0 |
| unfoldingWord Simplified Text (UST), https://git.door43.org/unfoldingWord/en_ust | English renderings aligned to Greek | CC BY-SA 4.0 |
| Biblica® Open Urdu Contemporary Version™ (eBible.org urdoucv), https://ebible.org/details.php?id=urdoucv | Urdu text in the Study Workspace (all 66 books), kept in its own folder; John 3:16-17 in the Urdu unit of the learning app (a machine draft, labelled as one on every screen), cut into pieces and shown with a Roman line of our own | CC BY-SA 4.0 (https://ebible.org/urdoucv/copyright.htm, read 2026-12-04). Biblica® Open Urdu Contemporary Version™ Copyright © 1999, 2005, 2022, 2024 by Biblica, Inc. “Biblica” is a trademark registered in the United States Patent and Trademark Office by Biblica, Inc. Used with permission. The data we publish from it is shared under CC BY-SA 4.0. |
| Palabra de Dios para ti (eBible.org spapddpt), https://ebible.org/details.php?id=spapddpt | Since 2026-12-10: John 3:16-17 in the Spanish unit of the learning app (frontends/learn/text-spa-pdt.json, read from spapddpt_usfm.zip with the markup taken off: no red letters for the words of Jesus, no italics for the added word su in 3:17, no word changed), cut into pieces and shown with a say-it line of our own; John 3:16 in the Spanish Speaking lesson (lessons/gospel-spanish/pack.json) | CC BY 4.0 (https://ebible.org/spapddpt/copr.htm, read 2026-12-10): "This translation is made available to you under the terms of the Creative Commons Attribution license 4.0." Credit as the page asks: "The Holy Bible in Spanish, Palabra de Dios para ti translation, copyright © 2020 Asociacion Biblica Latinoamericana", translation by Asociacion Biblica Latinoamericana, contributor Latinamerican Textual Bible Foundation, Inc. The changes are listed in the app and on the sources page, which say the licensor does not necessarily endorse them. |
| Biblica® Open Chinese Contemporary Bible™ (圣经当代译本开放资源), simplified script (eBible.org cmncbs, https://ebible.org/details.php?id=cmncbs) and traditional script (eBible.org cmncbt, https://ebible.org/details.php?id=cmncbt) | Since 2026-12-10: John 3:16-17 in the Mandarin Chinese unit of the learning app (frontends/learn/text-cmn-ccb.json: the simplified verses from cmncbs, the traditional verses from cmncbt, each as its USFM file gives them, no character changed), cut into pieces and shown with a pinyin line of our own | CC BY-SA 4.0 (https://ebible.org/cmncbs/copr.htm and https://ebible.org/cmncbt/copr.htm, read 2026-12-10). Biblica® Open Chinese Contemporary Bible™ (Simplified Script) Copyright © 1979, 2005, 2007, 2011, 2022 by Biblica, Inc. Biblica® Open Chinese Contemporary Bible™ (Traditional Script) Copyright © 1979, 2005, 2007, 2012, 2023 by Biblica, Inc. “Biblica” is a trademark registered in the United States Patent and Trademark Office by Biblica, Inc. Used with permission. The original work by Biblica, Inc. is available for free at www.biblica.com and open.bible. Following Biblica's terms for a derivative work, the Biblica® mark is not used as the name of what the app shows (it says "Open Chinese Contemporary Bible"), the changes are listed in the app and on the sources page with the line that Biblica does not necessarily endorse them, and what we publish from it is shared under CC BY-SA 4.0. |
| Reina-Valera 1909 (eBible.org spaRV1909), https://ebible.org/details.php?id=spaRV1909 | Fallback since 2026-12-10: John 3:16-17 for the Spanish unit of the learning app (frontends/learn/text-spa.json, the two verses unchanged, with its own unit spanish-unit1-rv1909.json); not shown unless OPEN_FALLBACK in scripts/learn_pack.py is turned on | Public domain (the details page says "public domain" and "Dominio Público", read 2026-12-09) |
| Chinese Union Version of 1919 (和合本, 神 edition), text from Chinese Wikisource, https://zh.wikisource.org/wiki/聖經_(和合本) | Fallback since 2026-12-10, with its own unit chinese-unit1-cuv1919.json and not shown unless OPEN_FALLBACK in scripts/learn_pack.py is turned on: John 3:16-17 for the Mandarin Chinese unit of the learning app (frontends/learn/text-cmn.json: the two verses as on Wikisource in traditional characters, and the simplified form shown, made with OpenCC with the 1919 comma mark written as today's comma, no word changed, footnote left out; the unit is a machine draft that no Chinese reader has checked, labelled as one on every screen), cut into pieces and shown with a pinyin line | Public domain (Wikisource marks the work public domain worldwide: published before 1931, translators dead over 100 years; page revision 1338105, read 2026-12-09). Until 2026-12-09 the unit used eBible.org cmn-cu89s, the 1988 edition with new punctuation, whose public-domain status is disputed; it is no longer used. |
| OpenCC (opencc-python-reimplemented 0.1.7), https://github.com/yichen0831/opencc-python | Changed the two verses of the fallback Chinese Union Version from traditional to simplified characters (t2s); not shipped with the site | Apache 2.0 |
| pypinyin 0.55.0, mozillazg and contributors, https://github.com/mozillazg/python-pinyin | Made the first draft of the pinyin line of the fallback Chinese unit on the Chinese Union Version (then four readings were changed by hand); and used to check the pinyin line of the Open Chinese Contemporary Bible unit (it agrees except where the tones of 一 and 不 in the sentence and the reading chāi of 差 were chosen by hand); not shipped with the site | MIT |
| CC-CEDICT, MDBG, https://www.mdbg.net/chinese/dictionary?page=cc-cedict | Looked up to choose the reading of characters with more than one (no text copied into the unit) | CC BY-SA 4.0 |
| Freedom Bible (フリーダム・バイブル, eBible.org jpnm), https://ebible.org/details.php?id=jpnm | Japanese text in the Study Workspace (all 66 books, a draft translation, no word alignment) and in Freedom Bible Review | Public domain (https://ebible.org/jpnm/copyright.htm, read 2026-11-25) |
| PokéAPI, Paul Hallett and PokéAPI contributors, https://github.com/PokeAPI/pokeapi | Type matchup table on the tract card (data/tract/pokeapi) | BSD 3-Clause (data/tract/pokeapi/LICENSE.md) |
| BIZ UDPGothic, Morisawa, https://github.com/google/fonts/tree/main/ofl/bizudpgothic | Font in the tract card files | SIL Open Font License 1.1 |
| Gospelingo verse units for any pair of languages (frontends/learn/pair-verses.json, scripts/learn_pairs.py), since 2026-12-10 | The 21 verses of the five Reading units of the learning app in the Palabra de Dios para ti (eBible.org spapddpt, read from spapddpt_usfm.zip with the markup taken off), the Open Chinese Contemporary Bible (cmncbs and cmncbt, Chinese line breaks of the poetry not written as spaces), the Freedom Bible (jpnm) and the Open Urdu Contemporary Version (urdoucv), with the Berean Standard Bible (frontends/learn/text-eng.json); no word changed. For a pair with no course of its own, the verse being learned is cut into pieces and the learner's own Bible is shown beside it, and both Bibles are credited on every screen (Biblica's copyright, trademark and original-work lines in full on the credit screen, with the line that Biblica does not necessarily endorse the changes) | Each Bible's own licence, as in its row above: CC BY 4.0 (Palabra de Dios para ti), CC BY-SA 4.0 (the two Biblica texts), public domain (Freedom Bible, Berean Standard Bible). The file is shared under CC BY-SA 4.0. |
| Partial Strong's concordance (data/concordance/strongs.tsv, see data/concordance/README.md), since 2026-12-10 | For each Strong's number in each of those 21 verses: the original word and the English words for it from the Berean interlinear tables (bsb.tsv, public domain), and the Spanish words tagged with that number in the Palabra de Dios para ti USFM file (its \\w ...\|strong="..." tags, CC BY 4.0). Japanese, Chinese and Urdu columns are empty: no openly licensed text in those languages tagged with Strong's numbers was found. Used for the words of a verse in the verse units where both languages have them (Spanish speakers learning English) | Berean tables public domain; Palabra de Dios para ti CC BY 4.0, copyright © 2020 Asociacion Biblica Latinoamericana. The file is shared under CC BY-SA 4.0 with the rest of data/concordance/. Not used: STEPANO, MACULA's Louw-Nida fields, the Kougo-yaku alignment (a machine draft on a text the app does not show). |

The MTS pilot (mts/) uses STEPBible TAGNT for its stage (a)+(b) files (mts/pilot/stage_b/) and for the test
fixture tests/fixtures/tagnt-mini.txt (verbatim TAGNT lines). Changes made by mts/meaning.py: Greek normalized to
Unicode NFC, edition and word-order tags parsed into lists, morphology codes described in plain English.

mts/context_notes.json is built by mts/build_context_notes.py. It is a modified derivative of unfoldingWord
Translation Notes and Translation Words (the original work by unfoldingWord is available from
https://www.unfoldingword.org/utn and https://www.unfoldingword.org/utw), shared under CC BY-SA 4.0 and not endorsed by
unfoldingWord. Changes: notes filtered by support reference, Markdown removed, Translation Words definitions shortened,
en and em dashes replaced. The same licence applies to mts/pilot/stage_b/*.json and mts/pilot/SIDE-BY-SIDE.md, which
show these notes. From MACULA Greek the syntax trees and participant referents are used, restated in OSS sentences;
the notes quote the SBLGNT Greek words carried in the trees (SBLGNT, CC BY 4.0, Society of Biblical Literature and Logos
Bible Software) and their Berean interlinear glosses (public domain). MACULA's Louw-Nida `ln` and `domain` fields come from the UBS MARBLE project, "used with
permission", are not under CC BY 4.0, and are not used or copied. OpenBible.info cross references are also used to
check the Bible references in the few OSS-written notes (mts/oss_notes.json).

Anything derived from the ULT or UST is shared under CC BY-SA 4.0. Copyrighted translations (ESV, NIV
and others) are not used. From Logos Bible Software only the SBLGNT text (CC BY 4.0) is used, as above; no other data, text or interface.

## Gospel Japanese (gospel-japanese/)

The Bible verses on this page are the Kougo-yaku verse cards of the Study Workspace (frontends/workspace/cards.json,
checked by a person), shown unaltered; see the Kougo-yaku row in SOURCES.md for its status. The lesson phrases and
notes are written by Open Scripture Systems (MIT, like the code) and are a draft until a phrase has a mark in
checked_by. Romaji for the pieces of a verse is written by hand
in lessons.json (a draft); romaji for its single words is made in the browser by WanaKana 5.3.1 (https://github.com/WaniKani/WanaKana,
MIT, copyright 2013 WaniKani Community Github), copied unchanged to frontends/workspace/vendor/wanakana with its licence. The Study Workspace uses the same file for its optional romaji over the reading (rail, Display, off by default). The
review gaps follow the interval ladder of Verse Mastery (MIT). Speech is the reader's own device voice (Web Speech API);
no audio is shipped.

## Code from other projects

mts/numbers_names.py (the number and name checks of the MTS script role) is a Python port of checks in Aquilla,
https://github.com/genesis-ai-dev/aquilla, Copyright (c) 2026 Frontier R&D, MIT licence, from commit
07762a685ec32265a5863d7c7c2320cb545247a9: db/shared/bible-checks/greek-numbers.ts, number-match.ts,
evaluate-pack-a.ts, evaluate-names.ts, name-match.ts and text-match.ts. The idea of counting negatives in
mts/pipeline.py and of planting errors in mts/planted_errors.py is also Aquilla's. Its table of Greek numeral values is
in its MIT code (greek-numbers.ts), not in its data pack; we key it by Strong's number. Nothing is copied from Aquilla's
Bible data pack, which is under CC BY and CC BY-SA. The Japanese name forms in mts/keyterms/ja-names.json are names
as the Freedom Bible (eBible.org jpnm, public domain) writes them, each counted against STEPBible TAGNT (CC BY 4.0).

## Code licence

The code in this repository is under the MIT licence (see LICENSE). The data above keeps its own terms;
the MIT licence does not cover it. The tools are free to use: no charge, no ads, no login.
The study workspace has its own fuller list in SOURCES.md.
