/* Bible references as people type them: "John 3:16-18", "ヨハネ 3章16節", "Juan 3.16", "约翰福音 3:16", "یوحنا 3:16".
 * They are read by bible-passage-reference-parser (vendor/bcv-parser, MIT). It is fetched when a reference is first read, not
 * with the page: the parser and one or two languages, 38 to 46 KB compressed.
 *
 * What is ours: the workspace's own book names go first, because it knows names the library lacks (第一コリント, コリント人への手紙一,
 * マコ) and must keep opening the book it always opened. A known name is handed on as that book's code. */
window.WSRef = (function () {
  'use strict';
  var OSIS = 'Gen Gen Exo Exod Lev Lev Num Num Deu Deut Jos Josh Jdg Judg Rut Ruth 1Sa 1Sam 2Sa 2Sam 1Ki 1Kgs 2Ki 2Kgs 1Ch 1Chr 2Ch 2Chr Ezr Ezra Neh Neh Est Esth Job Job Psa Ps Pro Prov Ecc Eccl Sng Song Isa Isa Jer Jer Lam Lam Ezk Ezek Dan Dan Hos Hos Jol Joel Amo Amos Oba Obad Jon Jonah Mic Mic Nam Nah Hab Hab Zep Zeph Hag Hag Zec Zech Mal Mal Mat Matt Mrk Mark Luk Luke Jhn John Act Acts Rom Rom 1Co 1Cor 2Co 2Cor Gal Gal Eph Eph Php Phil Col Col 1Th 1Thess 2Th 2Thess 1Ti 1Tim 2Ti 2Tim Tit Titus Phm Phlm Heb Heb Jas Jas 1Pe 1Pet 2Pe 2Pet 1Jn 1John 2Jn 2John 3Jn 3John Jud Jude Rev Rev'.split(' ');
  var DIGIT = /[\d\u0660-\u0669\u06f0-\u06f9]/;   /* 3, and the 3 of Arabic and of Urdu */
  var URDU_MARKS = /[\u0610-\u061a\u064b-\u0652\u0656-\u065f\u0670]/g;
  var toOsis = {}, toCode = {}, parsers = {}, i;
  for (i = 0; i < OSIS.length; i += 2) { toOsis[OSIS[i]] = OSIS[i + 1]; toCode[OSIS[i + 1]] = OSIS[i]; }
  var OPTIONS = { book_alone_strategy: 'first_chapter', passage_existence_strategy: 'none', non_latin_digits_strategy: 'replace', captive_end_digits_strategy: 'include' };

  /* A book name as it is compared: no case, spaces, dots or の. The same rule as key() in scripts/workspace_books.py. */
  function nameKey(s) { return s.normalize('NFKC').toLowerCase().replace(/[\s.。・の]/g, ''); }

  function parser(lang) {
    if (!parsers[lang]) {
      parsers[lang] = Promise.all([import('./vendor/bcv-parser/bcv_parser.js'), import('./vendor/bcv-parser/lang/' + lang + '.js')]).then(function (m) {
        var p = new m[0].bcv_parser(m[1]);
        p.set_options(OPTIONS);
        return p;
      });
      parsers[lang].catch(function () { delete parsers[lang]; });   /* try again the next time */
    }
    return parsers[lang];
  }
  /* The languages to try, by the script of what was typed. A Spanish or French name is read on a page in that language. */
  function languages(q, ui) {
    if (/[\u0600-\u06ff]/.test(q)) return ['ur'];
    if (/[\u3040-\u30ff]/.test(q)) return ['ja'];
    if (/[\u3400-\u9fff]/.test(q)) return ui === 'zh' ? ['zh', 'ja'] : ['ja', 'zh'];
    return ui === 'es' || ui === 'fr' ? [ui, 'en'] : ['en'];
  }
  /* "第一コリント 13:4" -> "1Cor 13:4", with our own names */
  function known(q, names) {
    var number = /[\s.。]*(?=\d)/g, m;
    while ((m = number.exec(q))) {
      var rest = q.slice(m.index + m[0].length), code = names[nameKey(q.slice(0, m.index))];
      /* the shortest name that leaves a chapter, or a chapter and a verse: ヨハネ 3.16 is John, ヨハネ1 3:16 is 1 John */
      if (code && /^\d+(\s*[:.]\s*\d+)?(?!\s*[:.]?\s*\d)/.test(rest)) return toOsis[code] + ' ' + rest;
      number.lastIndex = m.index + m[0].length + 1;
    }
    return null;
  }
  /* The first passage, when the whole of what was typed is one: "40 days" and "is 2 cool" are words to search for. */
  function first(p, q) {
    var got = p.parse(q).osis_and_indices();
    if (!got.length || got[0].indices[0] !== 0 || got[got.length - 1].indices[1] < q.length) return null;
    var m = got[0].osis.match(/^([^.,-]+)(?:\.(\d+))?(?:\.(\d+))?/);
    return toCode[m[1]] ? { book: toCode[m[1]], ch: +m[2] || 1, v: +m[3] || 0 } : null;
  }
  /* "3章16節", "3,16" and "3、16" are written "3:16" for the library, which reads 3章16節 as chapter 3 and chapter 16 (4.0.0) */
  function colons(q) {
    return q.replace(/[節节]/g, '').replace(/(\d)\s*章\s*(?=\d)/g, '$1:').replace(/(\d)\s*章/g, '$1').replace(/^(\D*\d?\D+\d+|\d+)\s*[,、]\s*(?=\d)/, '$1:').trim();
  }
  /* A promise of { book, ch, v } (v is 0 for a whole chapter) or null. names: nameKey -> book code; book: the book in view,
   * for "3:16" alone; lang: the language of the page. It fails only when the library cannot be fetched. */
  function read(raw, o) {
    var q = colons(raw.normalize('NFKC').trim());
    if (!DIGIT.test(q)) return Promise.resolve(null);   /* a name alone is not read here: many are words, too */
    var of = languages(q, o.lang), text = /^[\d\s:.,;\-\u2013~]+$/.test(q) ? toOsis[o.book] + ' ' + q : known(q, o.names) || q;
    return of.reduce(function (before, lang) {
      return before.then(function (got) {
        /* printed Urdu Bibles write the vowel marks, which most of the library's Urdu names lack */
        return got || parser(lang).then(function (p) { return first(p, text) || (lang === 'ur' ? first(p, text.replace(URDU_MARKS, '')) : null); });
      });
    }, Promise.resolve(null));
  }
  return { read: read, nameKey: nameKey, hasNumber: function (q) { return DIGIT.test(q.normalize('NFKC')); } };
})();
