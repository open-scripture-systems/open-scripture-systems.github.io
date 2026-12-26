/* Study workspace, core: tiles of tabs (dockview-core), a left rail, one command box, Japanese and English
 * side by side. Every panel reads the same data layer (data/, built by scripts/build_workspace.py) and follows
 * one link set: the shared `state` below. A panel names the texts it shows and the core loads only those.
 *
 * The Kougo-yaku word links are fetched only after
 * the reader switches the "Japanese word links" flag on. The flag is off on every page load and is never saved
 * (a build whose manifest says alignment.default "on" starts with it on: scripts/pack_preview.py --draft).
 *
 * Panels live in panels.js and the files after it; they register themselves with WS.panel(). boot.js starts it.
 */
window.WS = (function () {
  'use strict';
  var DV = window['dockview-core'];
  var $ = function (id) { return document.getElementById(id); };

  var store = {
    get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window */ } },
    keys: function () { try { return Object.keys(localStorage); } catch (e) { return []; } },
    drop: function (k) { try { localStorage.removeItem(k); } catch (e) { /* private window */ } }
  };
  var narrowQ = window.matchMedia('(max-width: 900px)');
  function narrow() { return narrowQ.matches; }
  /* a phone (under 768px) shows one tile: every panel is a tab of it, and a tapped word's card is a sheet at the bottom */
  var phoneQ = window.matchMedia('(max-width: 767px)');
  function phone() { return phoneQ.matches; }

  /* ---------- words on the page, in both languages ---------- */
  var T = {
    linkHint: { en: 'Show word links, then tap a word', ja: '語の対応を表示して、語をタップする' },
    cmd: { en: 'John 3:16, Rom 8:28, G3056, or a word to search', ja: 'ヨハネ 3:16、ロマ8章28節、G3056、恵み（本文検索）' },
    a_rail: { en: 'Menu', ja: 'メニュー' }, a_cmd: { en: 'Go to a reference, a Strong\'s number, or search a word', ja: '聖書箇所へ移動、ストロング番号、または語を検索' },
    a_prev: { en: 'Previous chapter', ja: '前の章' }, a_next: { en: 'Next chapter', ja: '次の章' }, a_lang: { en: 'Language', ja: '表示言語' },
    a_notices: { en: 'Notices', ja: 'お知らせ' }, a_nav: { en: 'Library and layouts', ja: 'ライブラリとレイアウト' },
    display: { en: 'Display', ja: '表示' }, ruby: { en: 'Furigana', ja: 'ふりがな' }, romaji: { en: 'Romaji', ja: 'ローマ字' }, sel_head: { en: 'Showing', ja: '表示中' }, sel_none: { en: 'None', ja: 'なし' }, sel_on: { en: 'Shown', ja: '表示' }, sel_off: { en: 'Hidden', ja: '非表示' }, sel_src: { en: 'Sources and licences', ja: '出典とライセンス' }, sel_read: { en: 'Furigana and romaji only in', ja: 'ふりがなとローマ字があるのは' }, sel_also: { en: 'also open', ja: 'ほかに表示中' }, a_selbar: { en: 'What is shown: translations and display options', ja: '表示中の訳と表示の設定' }, rubyOn: { en: 'shown', ja: '表示' }, rubyOff: { en: 'hidden', ja: '非表示' },
    layout: { en: 'Layout', ja: 'レイアウト' },
    flag: { en: 'Japanese word links', ja: '日本語の語の対応' }, flagAny: { en: 'Word links', ja: '語の対応' },
    big: { en: 'Larger text', ja: '文字を大きく' }, bigOff: { en: 'Normal text', ja: '標準の文字' },
    banner: { en: '', ja: '' }, bannerSite: { en: '', ja: '' },
    library: { en: 'Library', ja: 'ライブラリ' }, guides: { en: 'Guides', ja: 'ガイド' },
    notes: { en: 'Notes', ja: 'メモ' }, layouts: { en: 'Layouts', ja: 'レイアウト' },
    book: { en: 'Book', ja: '書' }, chapters: { en: 'Chapter', ja: '章' },
    guidesSoon: { en: 'Not built yet.', ja: 'まだありません。' },
    siteTools: { en: 'Single tools', ja: '単体ツール' }, siteHome: { en: 'Home', ja: 'ホーム' },
    L_start: { en: 'Start here', ja: 'はじめに' },
    goTo: { en: 'Go to', ja: '読む箇所' }, openHead: { en: 'Open', ja: '開く' },
    M_study: { en: 'Study tools', ja: '学びの道具' }, M_texts: { en: 'Bible texts', ja: '聖書本文' },
    M_original: { en: 'Greek and Hebrew', ja: 'ギリシア語・ヘブライ語' }, M_more: { en: 'More tools', ja: 'その他の道具' },
    lang_ja: { en: 'Japanese', ja: '日本語' }, lang_en: { en: 'English', ja: '英語' }, lang_grc: { en: 'Greek', ja: 'ギリシア語' }, lang_hbo: { en: 'Hebrew', ja: 'ヘブライ語' }, lang_ur: { en: 'Urdu', ja: 'ウルドゥー語' }, lang_zh: { en: 'Chinese', ja: '中国語' }, lang_fr: { en: 'French', ja: 'フランス語' }, lang_es: { en: 'Spanish', ja: 'スペイン語' },
    version: { en: 'Bible version', ja: '聖書の訳' },
    alreadyOpen: { en: '{p} is already open: it is now in front.', ja: '{p}はすでに開いています。前に出しました。' },
    close: { en: 'Close', ja: '閉じる' }, draftChip: { en: '', ja: '' }, draftChipHint: { en: '', ja: '' },
    noteChip: { en: 'About this text', ja: 'この訳について' }, maxOn: { en: 'Fill the screen with this tile', ja: 'このタイルを画面いっぱいに' }, maxOff: { en: 'Show all tiles again', ja: 'すべてのタイルを表示' },
    options: { en: 'Options', ja: '表示の設定' }, linkSet: { en: 'Link set', ja: 'リンクセット' },
    setHelp: { en: 'Tiles with the same letter move together. Choose B or C to keep a second passage open.', ja: '同じ文字のタイルは一緒に動きます。BかCを選ぶと、別の箇所を開いたままにできます。' },
    L_passage: { en: 'Passage study', ja: '聖書箇所の研究' }, L_word: { en: 'Word study', ja: '語句研究' },
    L_nichiei: { en: 'Japanese and English', ja: '日英対照' }, L_guided: { en: 'Guided study', ja: '学びの手引き' }, reset: { en: 'Reset this layout', ja: 'このレイアウトを初期化' },
    copyRef: { en: 'Copy a link to this verse', ja: 'この節へのリンクをコピー' }, copiedRef: { en: 'Link copied. It opens this verse, in this language.', ja: 'リンクをコピーしました。この節が、この言語で開きます。' },
    notFound: { en: 'Nothing found for', ja: '見つかりません：' },
    notBuilt: { en: 'This build does not hold', ja: 'このサイトにはまだない書です：' },
    found: { en: 'matches; showing', ja: '件。表示中：' },
    noVerse: { en: 'not in this text', ja: 'この本文にはありません' },
    seeVerse: { en: 'in', ja: '→' },
    notInText: { en: 'This text does not include this book. The Denmo Bible has Matthew to Acts and Hebrews to Jude only.', ja: 'この本文には、この書は入っていません。電網聖書にあるのは、マタイから使徒行伝までと、ヘブル書からユダ書までです。' },
    notInBook: { en: 'This text does not include this book.', ja: 'この本文には、この書は入っていません。' },
    kougoOT: { en: 'The Kougo-yaku Old Testament is not on this site yet. You can read the Bungo-yaku (Meiji translation) instead.', ja: '口語訳の旧約は、まだこのサイトに載せていません。文語訳（明治元訳）で読めます。' },
    ntOnly: { en: 'The Greek is the New Testament only. For the Old Testament, open the Hebrew.', ja: 'ギリシア語本文は新約だけです。旧約は、ヘブライ語のパネルで読めます。' },
    openBungo: { en: 'Open the Bungo-yaku', ja: '文語訳を開く' }, openHebrew: { en: 'Open the Hebrew', ja: 'ヘブライ語を開く' },
    loadFail: { en: 'Could not load', ja: '読み込めません：' },
    /* review state of one alignment link, and why a word is shown as unlinked */
    st_m: { en: 'linked', ja: '対応あり' },
    st_q: { en: 'linked', ja: '対応あり' },
    st_ok: { en: 'checked by a person', ja: '人が確認済み' },
    st_un: { en: 'a reviewer was unsure', ja: '確認者が保留' },
    u_a: { en: 'unlinked: the article is not guessed at', ja: '未リンク：冠詞は推測しません' },
    u_p: { en: 'unlinked: a particle alone is not guessed at', ja: '未リンク：助詞だけの対応は推測しません' },
    u_w: { en: 'unlinked: marked wrong in review', ja: '未リンク：確認で誤りと判定' },
    unlinked: { en: 'unlinked', ja: '未リンク' },
    setHint: { en: 'Link set: panels with the same letter move together. Click for the next set (A, B, C).', ja: 'リンクセット：同じ文字のパネルは一緒に動きます。押すと次のセット（A、B、C）に替わります。' },
    setNow: { en: '{p} now follows link set {s}.', ja: '{p}をリンクセット{s}に連動させました。' },
    setNone: { en: 'Pick a Bible text or the Greek panel first, then type: set B', ja: 'まず聖書本文かギリシア語のパネルを選んでから、「set B」と入力してください。' },
    inVerse: { en: 'the Japanese is in verse', ja: '訳語のある節：' },
    legend: { en: 'This chapter', ja: 'この章' },
    lg_m: { en: 'linked', ja: '対応あり' }, lg_q: { en: 'linked, common words', ja: '対応あり（よく出る語）' },
    lg_ok: { en: 'checked', ja: '確認済み' }, lg_un: { en: 'unsure', ja: '保留' },
    lg_u: { en: 'not linked (articles, particles)', ja: '対応なし（冠詞・助詞）' },
    notSbl: { en: 'not in SBLGNT', ja: 'SBLGNTにない節' }, brandSub: { en: 'Study Workspace', ja: 'ワークスペース' },
    pd: { en: 'Public domain', ja: 'パブリックドメイン' }, pdJp: { en: 'Public domain in Japan', ja: '日本ではパブリックドメイン' },
    pdSince: { en: 'Public domain since {d}', ja: '{d} からパブリックドメイン' },
    noData: { en: 'Data not found. Run: python3 scripts/build_workspace.py', ja: 'データが見つかりません。実行: python3 scripts/build_workspace.py' },
    /* the interface in Spanish, Chinese and French is a draft until speakers of each have reviewed it */
    uiDraft: { en: 'Draft', ja: '下書き' }, uiReport: { en: 'Report a wrong line', ja: '訳の誤りを知らせる' },
    uiReportHint: { en: 'The screen text in this language is a draft. Tell us which line is wrong and what you would say.', ja: 'この言語の画面の文言は草稿です。おかしい行と、あなたならどう言うかを教えてください。' },
    uiReportText: { en: 'Interface language: {l}\nPlace: {r}\nPanel: {p}\nThe line that is wrong: \nWhat I would say: ', ja: '画面の言語：{l}\n箇所：{r}\nパネル：{p}\nおかしい行：\n私ならこう言う：' },
    dataEn: { en: 'Glosses, lexicon entries and source notes are in English.', ja: '語釈、辞書の項目、出典の注記は英語です。' }
  };
  var GRAM = {
    noun: '名詞', verb: '動詞', adjective: '形容詞', adverb: '副詞', article: '冠詞', conjunction: '接続詞', interjection: '間投詞',
    particle: '小辞', preposition: '前置詞', pronoun: '代名詞',
    nominative: '主格', genitive: '属格', dative: '与格', accusative: '対格', vocative: '呼格',
    singular: '単数', plural: '複数', masculine: '男性', feminine: '女性', neuter: '中性',
    present: '現在', imperfect: '未完了過去', future: '未来', aorist: 'アオリスト', perfect: '現在完了', pluperfect: '過去完了',
    active: '能動態', middle: '中動態', passive: '受動態', 'middle or passive': '中動態または受動態',
    'middle deponent': '中動態（異態）', 'passive deponent': '受動態（異態）', 'middle or passive deponent': '中動態または受動態（異態）',
    indicative: '直説法', subjunctive: '接続法', optative: '希求法', imperative: '命令法', infinitive: '不定詞', participle: '分詞',
    first: '一人称', second: '二人称', third: '三人称'
  };
  /* ---------- interface languages ----------
   * Japanese and English are written inline, as { en, ja } entries here and in every module. Spanish, Chinese and
   * French are overlay files next to this one (ui-es.json, ui-zh.json, ui-fr.json): "ui" maps the English string to its
   * translation, "grammar" the grammar terms, "books" the book names by code, "data" the English names that come with
   * the data (texts, notes, tools). A string an overlay lacks is shown in English, never in Japanese.
   * scripts/workspace_strings.py lists the English strings; tests/test_workspace_i18n.py checks each overlay has them all.
   * For layout (which texts open first, furigana, punctuation) an overlay language behaves like English. */
  var OVERLAY = ['es', 'zh', 'fr'], LANG_NAME = { 'ja': '日本語', 'en': 'English', 'both': '日本語 + English', 'es': 'Español', 'zh': '中文', 'fr': 'Français' },
    LANG_SHORT = { 'ja': '日本語', 'en': 'EN', 'both': '日英', 'es': 'ES', 'zh': '中文', 'fr': 'FR' }, OV = {}, ovJob = {};
  function overlaid() { return OVERLAY.indexOf(state.lang) >= 0; }
  /* true when the page reads like the English one: English itself and every overlay language */
  function enLike() { return state.lang !== 'ja' && state.lang !== 'both'; }
  function ovPart(part) { var o = OV[state.lang]; return (o && o[part]) || {}; }
  /* An English string in the language in view, when that is an overlay language and it has the string; else as given. */
  function tr(en) {
    if (!overlaid() || en == null) return en;
    var o = OV[state.lang] || {};
    return (o.ui && o.ui[en]) || (o.data && o.data[en]) || en;
  }
  /* One { en, ja } entry in the language in view. With both languages showing, the Japanese (pair() gives the two). */
  function pick(e) {
    if (!e) return '';
    if (typeof e === 'string') return e;
    if (!enLike()) return e.ja || e.en || '';
    var en = e.en || e.ja || '';
    return state.lang === 'en' ? en : tr(en);
  }
  /* The same, but with both languages showing it is "Japanese sep English". */
  function pair(e, sep) {
    if (state.lang !== 'both' || !e || typeof e === 'string') return pick(e);
    return e.ja === e.en ? e.ja : e.ja + (sep == null ? ' · ' : sep) + e.en;
  }
  /* The overlay of a language, fetched once. A language without one (ja, en, both) resolves at once; a file that does
   * not load leaves the page in English. */
  function loadLang(code) {
    if (OVERLAY.indexOf(code) < 0 || OV[code]) return Promise.resolve();
    if (!ovJob[code]) {
      ovJob[code] = fetch('ui-' + code + '.json').then(function (r) { if (!r.ok) throw new Error('ui-' + code + ' ' + r.status); return r.json(); })
        .then(function (d) { OV[code] = d; }, function () { delete ovJob[code]; });
    }
    return ovJob[code];
  }
  /* The colon between a label and its value. The page was written with the full-width one of Japanese, in English too;
   * Spanish and French get their own (French sets a space before it). */
  function colon() { return state.lang === 'es' ? ': ' : state.lang === 'fr' ? ' : ' : '：'; }
  /* The code the other site pages know this choice by (?lang=, ows-lang): "both" is a view of this page alone. */
  function siteLang() { return state.lang === 'both' ? 'ja' : state.lang; }
  /* A list of grammar terms (English, from the data) in the language in view. */
  function gram(terms) {
    var en = terms.join(', '), ja = terms.map(function (x) { return GRAM[x] || x; }).join('・');
    if (overlaid()) { var g = ovPart('grammar'); return terms.map(function (x) { return g[x] || x; }).join(state.lang === 'zh' ? '、' : ', '); }
    return state.lang === 'en' ? en : state.lang === 'ja' ? ja : ja + ' · ' + en;
  }
  function t(key) {
    var e = T[key];
    if (!e) return key;
    return pair(e);
  }

  /* The language the page opens in: ?lang=<code> wins, then the choice made on any site page (ows-lang, which the site's
   * own early script also hands over as WS_LANG_FORCE), then this page's own choice, then English (Kentaro, 2026-12-25). */
  function startLang() {
    var ok = ['ja', 'en', 'both'].concat(OVERLAY), m = /[?&]lang=([a-z]{2})\b/.exec(location.search), o = null;
    try { o = localStorage.getItem('ows-lang'); } catch (e) { /* private window */ }
    var own = store.get('ws.lang', null), want = [m && m[1], window.WS_LANG_FORCE, own === 'both' && o === 'ja' ? 'both' : null, o, own, window.WS_LANG, 'en'];
    for (var i = 0; i < want.length; i++) if (want[i] && ok.indexOf(want[i]) >= 0) return want[i];
    return 'en';
  }
  /* ---------- shared state (link set A) ---------- */
  var state = { book: 'Jhn', ch: 1, v: 1, strong: null, word: null, lang: startLang(), align: false };
  var subs = [];
  function on(fn) { subs.push(fn); return function () { subs.splice(subs.indexOf(fn), 1); }; }
  /* Link sets: a Bible text or the Greek panel can follow set B or C instead of A, so two passages stay open side by
   * side. `state` always holds the set being worked on; use(id, fn) swaps that set's place in for the length of fn.
   * The word picked for study (strong) is shared, since it is a word, not a place. Every panel starts in A. */
  var SETS = { A: null, B: null, C: null }, KEYS = ['book', 'ch', 'v', 'word'], view = 'A', active = 'A', routeSet = 'A';
  function snap() { var o = {}; KEYS.forEach(function (k) { o[k] = state[k]; }); return o; }
  function put(o) { KEYS.forEach(function (k) { state[k] = o[k]; }); }
  function use(id, fn) {
    id = SETS.hasOwnProperty(id) ? id : 'A';
    if (id === view) return fn();
    var prev = view;
    SETS[prev] = snap(); put(SETS[id] || SETS[prev]); view = id;
    try { return fn(); } finally { SETS[id] = snap(); put(SETS[prev]); view = prev; }
  }
  /* A move made from inside a pane (or from the top bar) goes to that pane's set; anything else moves A. */
  function route(fn, args) { var s = view !== 'A' ? view : routeSet; return use(s, function () { return fn.apply(null, args); }); }
  function setOf(id) { var d = ITEM[id]; return d && d.sets && store.get('ws.psets', {})[id] || 'A'; }
  function setAt() { if (view !== 'A') store.set('ws.set.' + view, snap()); }
  function emit(kind, origin) { var from = view; subs.slice().forEach(function (fn) { fn(kind, origin, from); }); }
  function here() { return state.book + '/' + state.ch; }

  /* ---------- data layer ---------- */
  var manifest = null, lex = {}, morph = {}, lexAlign = null, cache = {}, pending = {};
  /* A host that limits the number of files can be given the data as a few packs: window.WS_PACK maps a path
   * prefix to one JSON file holding { path: content }. A path that is not in its pack fails like a missing file. */
  var packs = {};
  function fromPack(path) {
    var map = window.WS_PACK || {}, prefix = Object.keys(map).filter(function (k) { return path.indexOf(k) === 0; }).sort(function (a, b) { return b.length - a.length; })[0];
    if (prefix === undefined) return null;
    var file = map[prefix];
    if (!packs[file]) packs[file] = fetch(file).then(function (r) { if (!r.ok) throw new Error(file + ' ' + r.status); return r.json(); });
    return packs[file].then(function (d) { if (!(path in d)) throw new Error(path + ' 404'); return d[path]; });
  }
  function getJSON(path) {
    if (cache[path]) return Promise.resolve(cache[path]);
    var packed = !pending[path] && fromPack(path);
    if (packed) pending[path] = packed.then(function (d) { cache[path] = d; delete pending[path]; return d; }, function (e) { delete pending[path]; throw e; });
    if (!pending[path]) {
      pending[path] = fetch('data/' + path).then(function (r) {
        if (!r.ok) throw new Error(path + ' ' + r.status);
        return r.json();
      }).then(function (d) { cache[path] = d; delete pending[path]; return d; }, function (e) { delete pending[path]; throw e; });
    }
    return pending[path];
  }
  /* The Japanese text the layouts, search and the draft alignment start from. The build names it (manifest.ja), so a
   * site can be published with one Japanese translation or another without a change to the page. */
  function J() { return (manifest && manifest.ja) || 'kougo'; }
  /* The Japanese text a new layout opens with: the Freedom Bible when the build has it (Kentaro, 2026-11-25:
   * "フリーダム訳を最初に"), else J(). J() stays one tab behind it and keeps the draft alignment and search.
   * A layout the reader already has (saved in this browser) is kept as it is. */
  function JJ() { return manifest && manifest.texts && manifest.texts.jpnm ? 'jpnm' : J(); }
  function JD() { return own() || JJ(); }
  /* With the interface in English, Chinese, French or Spanish the first text is that language's own Bible, when the build has it
   * (Kentaro, 2026-12-17: do not open on Japanese; English since 2026-12-24), and the modern one where there are two (2026-12-10); no
   * Japanese tab goes with it. */
  function own() {
    var x = manifest && manifest.texts;
    return ({ en: ['bsb'], zh: ['ccb', 'cmn'], fr: ['fra'], es: ['pdt', 'spa'] }[state.lang] || []).filter(function (id) { return x && x[id]; })[0] || '';
  }
  /* The texts a layout starts with, the one in front first. "Japanese and English" keeps its Japanese on an English page too. */
  function firsts(name) {
    var x = own();
    return x && !(name === 'nichiei' && x === 'bsb') ? [x] : JJ() !== J() ? [JJ(), J()] : [J()];
  }
  function addJa(position, name) {
    var f = firsts(name);
    f.forEach(function (id, n) { if (!dock.getPanel(id)) add(id, n ? { referencePanel: f[0], direction: 'within' } : position); });
    dock.getPanel(f[0]).api.setActive();
  }
  function textPath(id, key) { return 't/' + id + '/' + (key || here()) + '.json'; }
  /* Load the named texts for the chapter in view, and the draft alignment only while the flag is on. */
  /* Does this text have the book? A text that lists its books has only those (Greek: the NT; Hebrew: the OT). */
  function covers(id, book) {
    var x = manifest && manifest.texts[id], b = x && x.books;
    return !!x && (!b || b.indexOf(book || state.book) >= 0);
  }
  function load(ids) {
    var jobs = (ids || []).filter(function (id) { return covers(id); }).map(function (id) { return getJSON(textPath(id)); });
    if (state.align) {
      /* the links of the texts asked for and of the reader's own text, and no other language's */
      var ls = (ids || []).concat(LT()).filter(function (id, n, all) { return linked(id) && shows(id) && covers(id) && all.indexOf(id) === n; });
      ls.forEach(function (id) { jobs.push(getJSON(linkPath(id)), getJSON(textPath(id))); });
      if (ls.length) jobs.push(getJSON(textPath(original())));   /* the words the links point at, for the card of a tapped word */
      if (ls.indexOf(J()) >= 0 && !lexAlign) jobs.push(getJSON('lex.align.json').then(function (d) { lexAlign = d.strongs; }));
    }
    return Promise.all(jobs);
  }
  /* ---------- word links: one path for every language ----------
   * A text of the manifest that has links says where its files are and which original they point at:
   * "links": { "path": "links/spa/", "to": ["grc", "hbo"] }. Every file has the same shape: { verses: { v: [{ g: word
   * numbers, s: Strong's numbers, sp: [[start, end]], ov: the original's verse number where it is another one }] }, count }. */
  function original() { return covers('grc') ? 'grc' : 'hbo'; }
  function linked(id) { var i = manifest.texts[id]; return !!(i && i.links && i.links.to.indexOf(original()) >= 0); }
  function linkPath(id) { return manifest.texts[id].links.path + here() + '.json'; }
  function hasLinks() { return Object.keys(manifest.texts).some(function (id) { return manifest.texts[id].links; }); }
  /* The text whose words stand under the Greek and Hebrew, in Word Study and in the chapter's count: the interface
   * language's own Bible when it has links, else the Japanese one. */
  function LT() { var o = location.hash === '#kougo-draft' ? '' : own(); return o && manifest.texts[o].links ? o : J(); }
  /* state.align: true, the links of every text that has them; 'bsb', those of the English Bible alone; or false. An English page
   * starts on 'bsb': these links are the publisher's own. The others wait for the switch or for links=1 in the address. */
  function shows(id) { return state.align === true || (!!state.align && state.align === id); }
  function startAlign() { return own() === 'bsb' && linked('bsb') && store.get('ws.links', true) ? 'bsb' : false; }
  function linksOf(id) { return shows(id) && linked(id) ? cache[linkPath(id)] : null; }
  function flagName() { return t(LT() === J() && !openIds().some(function (id) { return id !== J() && manifest.texts[id].links; }) ? 'flag' : 'flagAny'); }
  function openIds() { return dock ? ITEMS.filter(function (i) { return i.component === 'bible' && i.text && manifest.texts[i.text] && dock.getPanel(i.id); }).map(function (i) { return i.text; }) : []; }
  function text(id) { return cache[textPath(id)] || null; }
  /* One verse of one text: Greek {v, w: [...]}, Japanese [[text, reading]...], English a string; or null. */
  function verse(id, v) {
    var d = text(id);
    if (!d) return null;
    if (d.verses) {
      if (!d.byV) { d.byV = {}; d.verses.forEach(function (x) { d.byV[x.v] = x; }); }
      return d.byV[v] || null;
    }
    return d.v[v] == null ? null : d.v[v];
  }
  function label(id, v) { var d = text(id); return (d && d.lab && d.lab[v]) || ''; }
  function pointer(id, v) { var n = manifest.notes[state.book + '.' + state.ch + '.' + v]; return (n && n[id]) || ''; }
  function lastVerse() { return manifest.books[state.book].verses[state.ch]; }
  function links(v, id) {
    var a = linksOf(id || LT());
    return (a && a.verses[v]) || [];
  }
  /* The same from the other side: the links that open a word of verse v of the original, each with the text's own verse number.
   * They differ where a text counts another way (l.ov): the French Psaume 51:3 is Hebrew verse 1. */
  function linksTo(v, id) {
    var a = linksOf(id || LT()), out = [];
    Object.keys((a && a.verses) || {}).forEach(function (k) {
      a.verses[k].forEach(function (l) { if ((l.ov || +k) === +v) out.push({ l: l, v: +k }); });
    });
    return out;
  }
  function unlinked(v) {
    var a = linksOf(LT());
    return (a && a.u && a.u[v]) || {};
  }
  /* What the links of LT() say about Greek or Hebrew word i of verse v: { ja, st, by } for a link shown, { u: 'a' | 'p' | 'w' }
   * for a word shown as unlinked on purpose, or null when the draft has nothing. */
  function linkFor(v, i) {
    var ls = linksTo(v);
    for (var k = 0; k < ls.length; k++) {
      var l = ls[k].l, str = plainJa(ls[k].v);
      /* a link whose Japanese stands in a neighbouring verse carries its text and says where it is */
      if (l.g.indexOf(i) >= 0) return { ja: l['in'] ? l.t : l.sp.map(function (p) { return str.slice(p[0], p[1]); }).join('…'), where: l['in'] || (l.ov ? state.ch + ':' + ls[k].v : ''), st: l.st || 'm', by: l.by || '' };
    }
    var u = unlinked(v)[i];
    if (u) return { u: u };
    /* every article reads the same, whether or not the draft had guessed at it */
    var gv = LT() === J() && verse('grc', v), w = gv && gv.w.filter(function (x) { return x.i === i; })[0];
    return w && w.s === 'G3588' ? { u: 'a' } : null;
  }
  function stateText(l) { return l.u ? t('u_' + l.u) : t('st_' + l.st) + (l.by ? ' · ' + l.by : '') + (l.where ? ' · ' + t('inVerse') + ' ' + l.where : ''); }
  function plainJa(v) { var ja = verse(LT(), v) || []; return typeof ja === 'string' ? ja : ja.map(function (s) { return s[0]; }).join(''); }
  function jaFor(v, i, id) {
    var ls = linksTo(v, id);
    for (var k = 0; k < ls.length; k++) if (ls[k].l.g.indexOf(i) >= 0) {
      var x = verse(id || LT(), ls[k].v) || '', str = typeof x === 'string' ? x : x.map(function (q) { return q[0]; }).join('');
      return ls[k].l.sp.map(function (p) { return str.slice(p[0], p[1]); }).join('…');
    }
    return '';
  }
  function refs(book) { return getJSON('refs/' + book + '.json'); }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bookName(code, short) {
    var b = manifest.books[code || state.book];
    var o = overlaid() && ovPart('books')[code || state.book];   /* [name, short name] in an overlay language */
    if (o) return short ? o[1] || o[0] : o[0];
    if (short) return enLike() ? b.en : b.short;
    return enLike() ? b.en : state.lang === 'ja' ? b.ja : b.ja + ' / ' + b.en;
  }
  function say(msg) { $('status').textContent = msg || ''; }
  function fail(e) { say(t('loadFail') + ' ' + (e && e.message || e)); }

  /* ---------- the way back: the browser's own history ----------
   * Each chapter opened is one step, so Back (the button, the keys, a swipe on a phone) returns to the passage the reader came
   * from, at the verse that was in view, instead of leaving the site; the browser's own list of pages names each passage. Only
   * link set A is followed. STEP Bible keeps its passages in the browser's history in the same way. */
  var stepping = false, pageTitle = document.title;
  function spot() { return { ows: [state.book, state.ch, state.v] }; }
  function keepSpot() { try { history.replaceState(spot(), ''); } catch (e) { /* file: page */ } }
  function newStep(book, ch, v) {
    if (stepping || view !== 'A') return;
    keepSpot();
    try { history.pushState({ ows: [book, ch, v] }, ''); } catch (e) { return; }
    document.title = bookName(book) + ' ' + ch + ' | ' + pageTitle;
  }
  function stepBack(ev) {
    var a = ev.state && ev.state.ows;
    if (!a || !manifest.books[a[0]]) return;
    stepping = true;
    try { use('A', function () { goIn(a[0], a[1], a[2]); }); } finally { stepping = false; }
    document.title = bookName(a[0]) + ' ' + a[1] + ' | ' + pageTitle;
  }
  function go() { return route(goIn, arguments); }
  function goIn(book, ch, v, origin) {
    if (!manifest.books[book]) return say(t('notBuilt') + ' ' + book);
    var changed = book !== state.book || ch !== state.ch;
    if (changed) newStep(book, ch, v || 1);
    state.book = book; state.ch = ch; state.v = v || 1;
    if (changed) { state.word = null; en = null; }
    if (view === 'A') store.set('ws.at', [state.book, state.ch, state.v]); else setAt();
    emit(changed ? 'chapter' : 'verse', origin);
    if (changed) originalFront();
    syncChrome();
  }
  function step() { return route(stepIn, arguments); }
  function stepIn(d) {
    var order = manifest.order, n = order.indexOf(state.book), ch = state.ch + d;
    if (ch < 1) { if (n === 0) return; n--; ch = manifest.books[order[n]].chapters; }
    else if (ch > manifest.books[state.book].chapters) { if (n === order.length - 1) return; n++; ch = 1; }
    go(order[n], ch, 1);
  }
  /* Go to one occurrence of a word, in any book, and select it there. */
  function goWord() { return route(goWordIn, arguments); }
  function goWordIn(book, ch, v, i, strong, origin) {
    if (!manifest.books[book]) return say(t('notBuilt') + ' ' + book);
    var changed = book !== state.book || ch !== state.ch;
    if (changed) newStep(book, ch, v);
    state.book = book; state.ch = ch; state.v = v; state.word = v + ':' + i; state.strong = strong;
    if (view === 'A') store.set('ws.at', [book, ch, v]); else setAt();
    emit(changed ? 'chapter' : 'word', origin);
    if (changed) originalFront();
    syncChrome();
    findEnglish();
  }
  function selectVerse() { return route(selectVerseIn, arguments); }
  function selectVerseIn(v, origin) { if (state.v !== v) { state.v = v; if (view === 'A') store.set('ws.at', [state.book, state.ch, v]); else setAt(); emit('verse', origin); } }
  function selectWord() { return route(selectWordIn, arguments); }
  function selectWordIn(v, i, strong, origin, quiet) {
    state.v = v; state.word = i ? v + ':' + i : null; state.strong = strong;
    /* quiet: a tap in a text on a phone keeps the text in front (the word's card opens as a sheet and leads on) */
    if (!(quiet && phone())) ensurePanel('word');
    emit('word', origin);
    findEnglish();
  }

  /* The same for a word of the Hebrew: it opens in Hebrew Word Study. */
  function selectHebrew() { return route(selectHebrewIn, arguments); }
  /* at: the number the tapped text gives the verse, where it is not the Hebrew's (Psaume 51:12 opens Hebrew 10): the reader stays there */
  function selectHebrewIn(v, n, strong, origin, quiet, at) {
    state.v = at || v; state.word = v + ':' + n; state.strong = null;
    if (view === 'A') store.set('ws.at', [state.book, state.ch, state.v]); else setAt();
    WS.hsel = strong;
    if (!(quiet && phone())) { var p = ensurePanel('hword'); if (p) p.api.setActive(); }
    emit('verse', origin);
    window.dispatchEvent(new Event('ows-hword'));
  }

  /* ---------- verse rendering shared by panels ---------- */
  /* Romaji over the reading (rail, Display; off by default). WanaKana (vendor/wanakana, MIT) turns the reading the text
     already carries into romaji, so kanji are read as the source reads them. Particles: a segment that is only は is
     "wa", and を is "o". Hidden from screen readers; the Japanese is read as it is. */
  var RM_K = /[぀-ヿー]/, RM_P = /[　-〿！-／\s]/;
  function rmText(k) {
    var wk = window.wanakana, core = k.replace(/[　-〿！-／\s]+/g, '');
    if (!wk || !core || !RM_K.test(core)) return '';
    if (core === 'は') return 'wa';
    if (core === 'へ') return 'e';
    var r = wk.toRomaji(core.replace(/を/g, ' を ')).replace(/\bwo\b/g, 'o').replace(/\s+/g, ' ').trim();
    if (/.は$/.test(core)) r = r.replace(/ha$/, ' wa');  /* は closing a run (before punctuation or kanji) is the particle */
    return r.replace(/\s+/g, ' ').trim();
  }
  /* Where a segment with no reading may be cut so each kana run gets its own romaji: at a change between kana and
     anything else, and after punctuation. Kanji the source gives no reading for get none. */
  function rmCuts(str) {
    var cut = {};
    for (var c = 1; c < str.length; c++) {
      var k0 = RM_K.test(str[c - 1]) || RM_P.test(str[c - 1]), k1 = RM_K.test(str[c]) || RM_P.test(str[c]);
      if (k0 !== k1 || (RM_P.test(str[c - 1]) && !RM_P.test(str[c]))) cut[c] = true;
    }
    return cut;
  }
  function rmBox(r, html) { return r ? '<span class="rmw"><span class="rm" aria-hidden="true">' + esc(r) + '</span>' + html + '</span><!--rmw-->' : html; }
  /* closing punctuation stays in the box before it, so a 。 never starts a line on its own */
  function rmGlue(h) { return h.replace(/<\/span><!--rmw-->([、。，．！？」』）]+)/g, '$1</span>').replace(/<!--rmw-->/g, ''); }
  function rmWrap(seg, html) { return rmBox(rmText(seg[1]), html); }
  function rmPlain(str) {
    var cut = rmCuts(str), out = '', start = 0;
    for (var c = 1; c <= str.length; c++) if (c === str.length || cut[c]) { var t = str.slice(start, c); out += rmBox(rmText(t), esc(t)); start = c; }
    return out;
  }
  function rubyHTML(segs) { return rmGlue(segs.map(function (s) { return s[1] ? rmWrap(s, '<ruby>' + esc(s[0]) + '<rt>' + esc(s[1]) + '</rt></ruby>') : rmPlain(s[0]); }).join('')); }
  /* Where a link opens when it holds several Greek words (滅びないで: μὴ ἀπόληται): its first noun, verb or adjective, so
   * the reader lands on "perish" and not on "not"; the first word when it has none. The place in l.g. */
  function mainWord(v, l) {
    var gv = l.g.length > 1 && verse('grc', v), at = 0;
    if (!gv || !gv.w) return 0;
    l.g.some(function (i, k) {
      var w = gv.w.filter(function (x) { return x.i === i; })[0], pos = w && (morph[w.m] || {}).pos;
      if (pos === 'noun' || pos === 'verb' || pos === 'adjective') { at = k; return true; }
      return false;
    });
    return at;
  }
  /* A verse with its linked words marked. A text with readings comes as [[text, reading], ...], any other as a string. */
  function linkedHTML(v, id, x) {
    var ls = links(v, id), plain = typeof x === 'string', segs = plain ? [[x, '']] : x;
    if (!ls.length) return plain ? esc(x) : rubyHTML(segs);
    var owner = [];
    ls.forEach(function (l, n) { l.sp.forEach(function (p) { for (var c = p[0]; c < p[1]; c++) owner[c] = n; }); });
    var at = 0, out = '';
    segs.forEach(function (seg) {
      var str = seg[0], inner = '', start = 0, cut = seg[1] || plain ? {} : rmCuts(str);
      for (var c = 1; c <= str.length; c++) {
        if (c === str.length || owner[at + c] !== owner[at + start] || cut[c]) {
          var n = owner[at + start], raw = str.slice(start, c), piece = esc(raw), h;
          if (n === undefined) h = piece;
          else {
            var l = ls[n], mw = mainWord(v, l), ov = l.ov || v;   /* the verse of the original it opens */
            h = '<span class="jl st-' + (l.st || 'm') + '" title="' + esc(stateText({ st: l.st || 'm', by: l.by })) + '" data-v="' + ov + '" data-i="' + l.g[mw] + (l.ov ? '" data-at="' + v : '') + '" data-s="' + esc(l.s[mw]) + '"' + (plain ? ' data-to="' + original() + '"' : '') + ' data-in="' + id + '" data-g="' +
              l.g.map(function (i) { return ov + ':' + i; }).join(' ') + '">' + piece + '</span>';
          }
          inner += seg[1] || plain ? h : rmBox(rmText(raw), h);
          start = c;
        }
      }
      out += seg[1] ? rmWrap(seg, '<ruby>' + inner + '<rt>' + esc(seg[1]) + '</rt></ruby>') : inner;
      at += str.length;
    });
    return rmGlue(out);
  }
  /* A verse the SBLGNT does not print is shown from TAGNT, marked, with the editions that carry it. */
  function notSbl(gv) {
    return gv.src === 'tagnt' ? '<span class="ns" title="' + esc(gv.ed) + '">' + esc(pick(T.notSbl)) + ' · TAGNT</span> ' : '';
  }
  function grHTML(gv) {
    return notSbl(gv) + gv.w.map(function (w) {
      if (!w.i) return esc(w.t);
      return '<span class="gw" data-v="' + gv.v + '" data-i="' + w.i + '" data-s="' + esc(w.s) + '" data-g="' + gv.v + ':' + w.i + '">' + esc(w.t) + '</span>';
    }).join(' ');
  }
  /* The inside of one verse of one text, or a pointer to where its words are, or '' when it has none. */
  function verseHTML(id, v) {
    var info = textInfo(id), x = verse(id, v), lab = label(id, v);
    if (x == null) {
      var p = pointer(id, v);
      return p ? '<span class="vp">' + esc(t('seeVerse') + ' ' + p) + '</span>' : '';
    }
    var body = info.kind === 'greek' ? grHTML(x) : linkedHTML(v, id, x);
    return (lab ? '<span class="vl">' + esc(lab) + '</span> ' : '') + body;
  }
  function textInfo(id) { return manifest.texts[id]; }
  function textName(id) {
    var i = textInfo(id);
    return pair(i);
  }
  /* The short name of a text (its tab in a list, the label of a column). The data's short names are Japanese; an
   * overlay language has its own ("short" in its file), or the full name. */
  function textShort(id) { var i = textInfo(id), o = overlaid() && ovPart('short')[id]; return o || i.short || pair(i); }
  function textClass(id) { var i = textInfo(id); return i.lang === 'ja' ? 't-ja' : i.lang === 'grc' ? 't-gr' : i.lang === 'ur' ? 't-ur' : i.lang === 'zh' ? 't-zh' : 't-en'; }

  /* The BSB words that render the Greek word in view, from the Berean translation tables (the Word Study data).
   * Marked in the BSB verse only when the phrase stands there exactly once and inside one run of text; otherwise
   * nothing is marked, since a wrong mark is worse than none. */
  var en = null;
  function findEnglish() {
    en = null;
    var s = state.strong, e = s && lex[s], w = state.word;
    if (!w || !e || !e.w) return;
    var want = here() + '|' + w;
    getJSON('ws/' + e.w + '.json').then(function (d) {
      if (want !== here() + '|' + state.word || !d[s]) return;
      var p = w.split(':'), b = (manifest.texts.grc.books || manifest.order).indexOf(state.book), o = d[s].o, r = d[s].r.BSB;  /* Word Study files count books in New Testament order */
      for (var k = 0; k < o.length; k++) {
        if (o[k][0] === b && o[k][1] === state.ch && o[k][2] === +p[0] && o[k][3] === +p[1]) {
          if (r.x[k] >= 0) { en = { v: +p[0], text: r.t[r.x[k]].replace(/[\[\]{}]/g, '').replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g, '') }; emit('en'); }
          return;
        }
      }
    }).catch(function () { /* no Word Study data in this build: no mark */ });
  }
  function markEnglish(root) {
    root.querySelectorAll('mark.enhit').forEach(function (m) { var par = m.parentNode; par.replaceChild(document.createTextNode(m.textContent), m); par.normalize(); });
    if (!en || !en.text || linksOf('bsb')) return;   /* with its links on, the BSB marks the word itself */
    var rx = new RegExp('(^|[^A-Za-z])(' + en.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![A-Za-z])', 'i');
    root.querySelectorAll('[data-text="bsb"][data-verse="' + en.v + '"]').forEach(function (el) {
      var all = el.textContent, first = rx.exec(all);
      if (!first || rx.test(all.slice(first.index + first[0].length))) return;   /* absent, or there twice */
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node;
      while ((node = walker.nextNode())) {
        var m = rx.exec(node.nodeValue);
        if (!m || (node.parentNode.closest && node.parentNode.closest('.vn,.tl,.vl'))) continue;
        var hit = node.splitText(m.index + m[1].length);
        hit.splitText(m[2].length);
        var mark = document.createElement('mark');
        mark.className = 'enhit';
        hit.parentNode.replaceChild(mark, hit);
        mark.appendChild(hit);
        return;
      }
    });
  }
  /* the verse of this tile that holds the selected word, when it is not the reader's own number */
  function away(root) {
    var h = state.word && +state.word.split(':')[0] !== state.v && root.querySelector('[data-verse] .hit');
    return h ? h.closest('[data-verse]').dataset.verse : '';
  }
  function paint(root) {
    root.querySelectorAll('.hit,.same').forEach(function (n) { n.classList.remove('hit', 'same'); });
    if (state.strong) root.querySelectorAll('.gw[data-s="' + state.strong + '"],.iw[data-s="' + state.strong + '"]').forEach(function (n) { n.classList.add('same'); });
    if (state.word) root.querySelectorAll('[data-g~="' + state.word + '"]').forEach(function (n) { n.classList.add('hit'); });
    root.querySelectorAll('.cur').forEach(function (n) { n.classList.remove('cur'); });
    root.querySelectorAll('[data-verse="' + (away(root) || state.v) + '"]').forEach(function (n) { n.classList.add('cur'); });
    markEnglish(root);
  }
  function reveal(root) {
    var n = root.querySelector('[data-verse="' + (away(root) || state.v) + '"]') || root.querySelector('.cur');
    if (!n || !n.scrollIntoView) return;
    /* a verse already in view stays where it is; one out of view comes to the middle of its tile, not to its last line */
    var a = n.getBoundingClientRect(), r = root.getBoundingClientRect();
    if (a.top >= r.top && a.bottom <= r.bottom) return;
    n.scrollIntoView({ block: a.height > r.height ? 'start' : 'center' });
  }
  function wireClicks(root, self) {
    root.addEventListener('click', function (ev) {
      var w = ev.target.closest('[data-i][data-v]');  /* a word carries its verse; other buttons with data-i (the guide's step numbers) are not words */
      if (w && w.dataset.to === 'hbo') { selectHebrew(+w.dataset.v, +w.dataset.i, w.dataset.s, self, true, +w.dataset.at); return; }
      if (w) { selectWord(+w.dataset.v, +w.dataset.i, w.dataset.s, self, true); return; }
      var v = ev.target.closest('[data-verse]');
      if (v) { selectVerse(+v.dataset.verse, self); linkHint(root, v); }
    });
  }
  /* A tap on a word of a Bible that has word links, while they are off, does nothing a reader can see (a new reader's report,
   * 2026-12-25). One button under the tapped verse says what is there and switches it on; it goes with the next tap. */
  function linkHint(root, vs) {
    var old = root.querySelector('.linkhint'), id = vs.dataset.text;
    if (old) old.remove();
    if (!id || shows(id) || !manifest.texts[id] || !linked(id) || String(window.getSelection())) return;
    var p = document.createElement('p');
    p.className = 'linkhint';
    p.innerHTML = '<button type="button" class="btn">' + esc(t('linkHint')) + '</button>';
    p.firstChild.onclick = function (ev) { ev.stopPropagation(); setAlign(true); root.focus({ preventScroll: true }); };
    vs.insertAdjacentElement('afterend', p);
  }

  /* ---------- panels ----------
   * build(el, params, self) returns { texts(): ids to load, render(), onWord: redraw on a word pick,
   * ready(): an extra promise to wait for, paint(): extra marking after the verse in view changes }. The core loads, then calls render, and drops a load that
   * finishes after the reader has already moved on. */
  var COMPONENTS = {}, ITEMS = [], ITEM = {};
  function makePanel(build) {
    return function () {
      var el = document.createElement('div');
      el.className = 'pane';
      el.tabIndex = 0;  /* a scrolling region must be reachable by keyboard */
      var self = {}, off = null, api = null, pid = null;
      function mine() { return setOf(pid); }
      /* One small menu under the head of a tile: the panel's own display switches (api.options) and, for a tile that
       * can follow another link set, the set. Closed until asked for; it stays open across a redraw. */
      function decorate() {
        var d = ITEM[pid], extra = api.options ? api.options() : '';
        if (!d || (!extra && !d.sets)) return;
        var s = mine(), html = '<details class="ows-more popt" data-popt' + (poptOpen[pid] ? ' open' : '') + '><summary>' + esc(t('options')) + '</summary><div class="mbody">' + extra +
          (d.sets ? '<label class="setpick"><span>' + esc(t('linkSet')) + '</span> <select class="ows-select" data-setpick>' + ['A', 'B', 'C'].map(function (k) {
            return '<option' + (k === s ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></label><p class="small">' + esc(t('setHelp')) + '</p>' : '') + '</div></details>';
        var head = el.querySelector('.phead'), anchor = el.querySelector('h2');
        if (head) head.insertAdjacentHTML('beforeend', html);   /* beside the version picker */
        else if (anchor) anchor.insertAdjacentHTML('afterend', html); else el.insertAdjacentHTML('afterbegin', html);
      }
      function refresh(origin, quiet) {
        var s = mine();
        use(s, function () {
          el.dataset.set = s;
          var want = here() + '|' + state.align;
          var jobs = [load(api.texts ? api.texts() : [])];
          if (api.ready) jobs.push(api.ready());
          Promise.all(jobs).then(function () {
            use(s, function () {
              if (want !== here() + '|' + state.align || s !== mine()) return;
              var keep = el.contains(document.activeElement) && document.activeElement.matches('[data-setpick], [data-popt] > summary, [data-popt] button') ? focusKey(document.activeElement) : '';
              var was = el.querySelector('[data-popt]');   /* the same for a tile's options menu: its toggle event may not have arrived yet */
              if (was) poptOpen[pid] = was.open;
              api.render();
              decorate();
              paint(el);
              if (api.paint) api.paint();
              if (!quiet && origin !== self) reveal(el);
              var back = wantFocus === pid ? el.querySelector('[data-version]') : keep ? el.querySelector(keep) : null;
              if (wantFocus === pid) wantFocus = null;
              if (back) back.focus();
            });
          }).catch(fail);
        });
      }
      return {
        element: el,
        init: function (p) {
          pid = p.api.id; self.id = pid;
          api = build(el, p.params || {}, self);
          wireClicks(el, self);
          el.addEventListener('toggle', function (ev) { if (ev.target.matches && ev.target.matches('[data-popt]')) { poptOpen[pid] = ev.target.open; store.set('ws.popt', poptOpen); } }, true);
          el.addEventListener('change', function (ev) {
            var n = ev.target;
            if (n.matches('[data-setpick]')) setPanelSet(pid, n.value);
            else if (n.matches('[data-version]')) { if (!swapText(pid, n.value)) n.value = pid; }
          });
          refresh(null, true);
          /* a tile behind another tab has no size, so it could not bring the verse in view: it does when it comes forward */
          if (p.api.onDidVisibilityChange) p.api.onDidVisibilityChange(function (e) { if (e.isVisible) setTimeout(function () { use(mine(), function () { reveal(el); }); }, 0); });
          off = on(function (kind, origin, from) {
            var s = mine();
            if (kind === 'set') { if (origin === pid) refresh(null, true); return; }
            if ((kind === 'chapter' || kind === 'verse') && (from || 'A') !== s) return;  /* another link set moved */
            use(s, function () {
              if (kind === 'chapter' || kind === 'align' || (api.onWord && kind === 'word')) refresh(origin);
              else if (kind === 'lang') refresh(origin, true);
              else { paint(el); if (api.paint) api.paint(); if (origin !== self && kind !== 'en') reveal(el); }  /* 'en' only marks the English word a moment after the pick: it must not move the text */
            });
          });
        },
        dispose: function () { if (off) off(); if (api && api.dispose) api.dispose(); }
      };
    };
  }
  var poptOpen = store.get('ws.popt', {}), wantFocus = null;  /* each tile's options menu stays as the reader left it */
  /* Where focus was, as a selector that still fits after the markup is drawn again. */
  function focusKey(n) {
    if (n.id) return '#' + n.id;
    var keys = ['open', 'menu', 'ruby', 'reset', 'setpick', 'version', 'parts', 'kana'];
    for (var k = 0; k < keys.length; k++) {
      var a = 'data-' + keys[k];
      if (n.hasAttribute(a)) return '[' + a + (n.getAttribute(a) ? '="' + n.getAttribute(a) + '"' : '') + ']';
    }
    return n.tagName === 'SUMMARY' && n.parentNode.dataset.menu ? 'details[data-menu="' + n.parentNode.dataset.menu + '"] > summary' : n.tagName === 'SUMMARY' ? '[data-popt] > summary' : '';
  }
  /* The version picker of a text tile: every Bible text of this build in one native select, grouped by language, the
   * one in the tile selected. A tile holds one text; choosing another puts that text in the tile's place. */
  function versionPicker(id) {
    var langs = [], by = {};
    ITEMS.forEach(function (i) {
      if (i.component !== 'bible' || !i.text || !manifest.texts[i.text]) return;
      var l = manifest.texts[i.text].lang;
      if (!by[l]) { by[l] = []; langs.push(l); }
      by[l].push(i.id);
    });
    var order = ['ja', 'en', 'grc', 'hbo', 'ur', 'zh', 'fr', 'es'];
    langs.sort(function (a, b) { return (order.indexOf(a) + 9) % 9 - (order.indexOf(b) + 9) % 9; });
    return '<select class="ows-select" data-version aria-label="' + esc(t('version')) + '">' + langs.map(function (l) {
      return '<optgroup label="' + esc(T['lang_' + l] ? t('lang_' + l) : l) + '">' + by[l].map(function (x) {
        return '<option value="' + x + '"' + (x === id ? ' selected' : '') + '>' + esc(itemName(x)) + '</option>'; }).join('') + '</optgroup>';
    }).join('') + '</select>';
  }
  /* Put another text where this tile's text is: same tile, same place among its tabs, same link set. A text that is
   * already open elsewhere is brought to the front instead (a text has one tile), and the picker goes back. */
  function swapText(fromId, toId, quiet) {
    var from = dock && dock.getPanel(fromId), there = dock && dock.getPanel(toId);
    if (!from || !ITEM[toId] || fromId === toId) return false;
    if (there) { there.api.setActive(); say(t('alreadyOpen').replace('{p}', itemName(toId))); return false; }
    var g = from.group, at = g.panels.indexOf(from), s = setOf(fromId), m = store.get('ws.psets', {});
    delete m[fromId]; if (s !== 'A') m[toId] = s; else delete m[toId];
    store.set('ws.psets', m);
    if (!quiet) { wantFocus = toId; picked(); }
    var front = g.activePanel, last = dock.activePanel;
    var p = add(toId, { referencePanel: fromId, direction: 'within' });
    if (at >= 0 && p.api.moveTo) p.api.moveTo({ group: g, index: at });
    from.api.close();
    if (quiet && front && front !== from) front.api.setActive();   /* the text was behind another tab: it stays there */
    else p.api.setActive();
    if (quiet && last && last !== from && dock.activePanel !== last) last.api.setActive();
    return true;
  }
  /* The Bible a layout began with goes with the language of the page until the reader picks a text. "ws.auto" keeps, for each
   * layout, the text that was put there by itself; a text picked, opened or closed by the reader ends it, and a layout saved
   * before this note existed has none, so it stays as it is. */
  function picked() { var m = store.get('ws.auto', {}); delete m[layoutKey(currentLayout)]; store.set('ws.auto', m); }
  function followLang() {
    var m = store.get('ws.auto', {}), key = layoutKey(currentLayout), was = m[key], want = firsts(currentLayout)[0], old = was && dock && dock.getPanel(was);
    if (!old || was === want) return;
    if (!dock.getPanel(want)) swapText(was, want, true);
    else if (old.api.isVisible) dock.getPanel(want).api.setActive();
    m[key] = want; store.set('ws.auto', m);
  }

  /* Register a library item. def: { id, component, params, title (a T key or {en, ja}), build, group } */
  function panel(def) {
    if (def.build) COMPONENTS[def.component] = makePanel(def.build);
    if (def.component === 'bible' || def.component === 'greek' || def.component === 'hebrew') def.sets = true;  /* these can follow link set B or C */
    ITEMS.push(def); ITEM[def.id] = def;
  }
  function itemName(id) {
    var d = ITEM[id];
    if (d.text) return textName(d.text);
    if (typeof d.title === 'string') return t(d.title);
    return state.lang === 'both' ? d.title.ja + ' · ' + d.title.en : pick(d.title);
  }
  function title(id) {
    var d = ITEM[id], one = narrow() && state.lang === 'both';  /* a phone tab has room for one language */
    var name = !one ? itemName(id) : d.text ? textInfo(d.text).ja : typeof d.title === 'string' ? T[d.title].ja : d.title.ja;
    /* A text's tab carries a short name so the tabs of a tile fit its width: the bracket at the end goes, and a year in
     * it stays ("Kougo-yaku (1954)" is "Kougo-yaku 1954", "BSB (English)" is "BSB"). The full name is the tab's tooltip
     * and stands in the tile's own version picker. */
    if (d.text) name = name.split(' · ').map(function (n) {
      return n.replace(/\s*[（(]([^（()）]*)[)）]\s*$/, function (m, inner) { var y = /(1[5-9]\d\d|20\d\d)/.exec(inner); return y ? ' ' + y[1] : ''; });
    }).join(' · ');
    return name;  /* a tile that follows link set B or C shows the letter on its tab (.tabset) */
  }

  /* The tab: a title and a mouse-only x. Dockview's own tab nests a focusable button inside role=tab, which
   * screen readers cannot reach reliably, so the close control here is not focusable and Delete does the same. */
  function makeTab() {
    var el = document.createElement('div'), off = null;
    el.className = 'tab';
    return {
      element: el,
      init: function (p) {
        el.dataset.panel = p.api.id;
        var name = document.createElement('span'), x = document.createElement('span');
        name.textContent = p.title || p.api.title || '';
        var full = function () { if (ITEM[p.api.id]) el.title = itemName(p.api.id); };
        full();
        x.className = 'tabx'; x.textContent = '×'; x.setAttribute('aria-hidden', 'true');
        x.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
        x.addEventListener('click', function (ev) { ev.stopPropagation(); p.api.close(); });
        el.appendChild(name);
        var id = p.api.id;
        if (ITEM[id] && ITEM[id].sets) {
          /* the link set letter: a click moves the panel to the next set (A, B, C). Not focusable, like the x; the
           * command box does the same by keyboard ("set B"). */
          var b = document.createElement('span');
          /* the letter is drawn by CSS (.tabset::after), so the tab's visible text is its title, the same as the name
           * dockview gives it (aria-label); a letter in the text made the two differ for screen readers */
          b.className = 'tabset'; b.dataset.set = setOf(id);
          b.title = t('setHint');
          b.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
          b.addEventListener('click', function (ev) { ev.stopPropagation(); cycleSet(id); b.dataset.set = setOf(id); });
          el.appendChild(b);
        }
        el.appendChild(x);
        off = p.api.onDidTitleChange(function (e) { name.textContent = e.title; full(); });
      },
      dispose: function () { if (off) off.dispose(); }
    };
  }

  /* The right end of each tile's tab strip: one button that fills the screen with this tile (the others fold away)
   * and brings them all back. On a phone this is how the texts or the study tile is collapsed; the choice is kept with
   * the layout on this device. */
  function makeMax(group) {
    var el = document.createElement('div'), b = document.createElement('button'), offs = [];
    el.className = 'tmax'; b.type = 'button'; b.className = 'tmaxbtn ows-hit'; el.appendChild(b);
    function draw() {
      var m = group.api.isMaximized();
      b.textContent = m ? '\u2921' : '\u2922'; b.dataset.max = m ? '1' : '';
      b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', t(m ? 'maxOff' : 'maxOn')); b.title = t(m ? 'maxOff' : 'maxOn');
      el.hidden = dock && dock.groups.length < 2 && !m;
    }
    b.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
    b.addEventListener('click', function () {
      if (group.api.isMaximized()) { group.api.exitMaximized(); store.drop(layoutKey(currentLayout) + '.max'); }
      else { group.api.maximize(); var p = group.activePanel; if (p) store.set(layoutKey(currentLayout) + '.max', p.id); }
      redrawMax();
    });
    MAXES.push(draw);
    return { element: el, init: function () { draw(); }, dispose: function () { var i = MAXES.indexOf(draw); if (i >= 0) MAXES.splice(i, 1); } };
  }
  var MAXES = [];
  function redrawMax() { MAXES.forEach(function (f) { f(); }); }
  function setPanelSet(id, s) {
    if (!ITEM[id] || !ITEM[id].sets || !SETS.hasOwnProperty(s)) return;
    if (s !== 'A' && !SETS[s]) SETS[s] = view === 'A' ? snap() : SETS.A;  /* a new set starts where A is */
    var m = store.get('ws.psets', {}); if (s === 'A') delete m[id]; else m[id] = s; store.set('ws.psets', m);
    active = s; emit('set', id); syncChrome();
    document.querySelectorAll('.tab[data-panel="' + id + '"] .tabset').forEach(function (b) { b.dataset.set = s; });
    say(t('setNow').replace('{p}', itemName(id)).replace('{s}', s));
  }
  function cycleSet(id) { var s = setOf(id); setPanelSet(id, s === 'A' ? 'B' : s === 'B' ? 'C' : 'A'); }

  /* ---------- layouts ---------- */
  var LAYOUT_VERSION = 3;  /* raise when panel ids or components change, so an old saved layout is not loaded */
  var LAYOUTS = ['start', 'nichiei', 'passage', 'word', 'guided'];  /* 'start' is what a new reader sees: few things */
  var dock = null, applying = false, currentLayout = store.get('ws.layoutName', 'start');
  function add(id, position) {
    var it = ITEM[id];
    return dock.addPanel({ id: id, component: it.component, params: it.params || {}, title: title(id), position: position });
  }
  function ensurePanel(id) {
    var p = dock.getPanel(id);
    if (p) { if (!p.api.isActive && id !== 'word') p.api.setActive(); else if (id === 'word' && !p.api.isVisible) p.api.setActive(); return p; }
    if (ITEM[id] && ITEM[id].text) picked();
    var g = dock.activeGroup, w = id === 'hword' && !narrow() && dock.getPanel('word');
    if (w) g = w.group;  /* Hebrew Word Study goes to the tile where Word Study is: a tapped word does not cover the Bible it stands in */
    return add(id, id === 'word' && dock.panels.length ? { referencePanel: dock.panels[dock.panels.length - 1].id, direction: narrow() ? 'below' : 'right' } : (g ? { referenceGroup: g.id } : undefined));
  }
  /* The original language follows the book. In an Old Testament chapter the Hebrew stands in front where the Greek
   * would, so a reader never lands on the "New Testament only" note first (on a phone the Greek is a tab of the top
   * tile); back in the New Testament the Greek comes to the front again. A layout with a Greek panel and no Hebrew
   * gets a Hebrew tab beside the Greek once. Only the tab in front of that group changes; the panel the reader was
   * in keeps the focus. */
  function originalFront() {
    if (!dock || !ITEM.hebrew || !manifest) return;
    var g = dock.getPanel('greek'), h = dock.getPanel('hebrew'), ot = !covers('grc') && covers('hbo');
    if (!g) return;
    var was = dock.activePanel, front = g.group.activePanel;
    if (ot && !h) {
      h = dock.addPanel({ id: 'hebrew', component: 'hebrew', params: {}, title: title('hebrew'),
        position: { referencePanel: 'greek', direction: 'within' }, inactive: true });
      var at = g.group.panels.indexOf(g);   /* just before the Greek tab, so on a phone it is not left in the overflow */
      if (h.group === g.group && at >= 0 && h.api.moveTo) h.api.moveTo({ group: g.group, index: at });
    }
    var want = !h || h.group !== g.group ? front : ot && front === g ? h : !ot && front === h ? g : front;
    if (want && dock.getPanel(want.id) && want.group.activePanel !== want) want.api.setActive();
    if (was && was !== want && dock.getPanel(was.id) && dock.activePanel !== was) was.api.setActive();
  }
  var DEFAULTS = {
    /* Start here: one Japanese text, the Greek, one study panel. Everything else is one choice away (the version
     * picker in a text tile, the menus in the rail, the other layouts). */
    start: function () {
      add(JD()); add('greek', { referencePanel: JD(), direction: 'right' });
      add('word', { referencePanel: 'greek', direction: 'right' });
      dock.getPanel(JD()).api.setActive();
    },
    nichiei: function () {
      addJa(undefined, 'nichiei'); add('greek', { referencePanel: firsts('nichiei')[0], direction: 'right' });
      add('bsb', { referencePanel: 'greek', direction: 'right' }); add('word', { referencePanel: 'bsb', direction: 'below' });
    },
    /* Passage study: Bible, commentary, details */
    passage: function () {
      add('bsb'); addJa({ referencePanel: 'bsb', direction: 'within' });
      add('parallel', { referencePanel: 'bsb', direction: 'within' });
      add('commentary', { referencePanel: 'bsb', direction: 'right' });
      add('word', { referencePanel: 'commentary', direction: 'right' });
      add('notes', { referencePanel: 'word', direction: 'below' });
      dock.getPanel('bsb').api.setActive();
    },
    /* Guided study: the guide beside the text, the Greek, cross references and notes */
    guided: function () {
      add('guide'); addJa({ referencePanel: 'guide', direction: 'right' });
      add('greek', { referencePanel: JD(), direction: 'within' });
      add('xrefs', { referencePanel: JD(), direction: 'below' }); add('notes', { referencePanel: 'xrefs', direction: 'within' });
      dock.getPanel(JD()).api.setActive(); dock.getPanel('xrefs').api.setActive();
    },
    /* Word study: Bible, Word Study, lexicon */
    word: function () {
      add('greek'); add('word', { referencePanel: 'greek', direction: 'right' });
      add('lexicon', { referencePanel: 'word', direction: 'right' });
      addJa({ referencePanel: 'greek', direction: 'below' }); add('notes', { referencePanel: JD(), direction: 'within' });
      dock.getPanel(JD()).api.setActive();
    }
  };
  /* Phone: the same panels as tabs in two stacked tiles (texts above, study below), as Logos and AndBible do.
   * A phone layout is saved under its own key so it never overwrites the desktop arrangement. */
  var PHONE_ = {
    start: [['@jd', 'greek'], ['word']],
    nichiei: [['@ja', 'greek', 'bsb'], ['word', 'notes']],
    passage: [['bsb', '@ja', 'parallel'], ['commentary', 'word', 'notes']],
    word: [['greek', '@ja'], ['word', 'lexicon', 'notes']],
    guided: [['guide', '@ja', 'greek'], ['xrefs', 'notes', 'word']]
  };
  var PHONE = {};
  function phoneRows(name) {
    return PHONE_[name].map(function (ids) {
      var row = [];
      ids.forEach(function (id) { if (id === '@jd') row.push(JD()); else if (id !== '@ja') row.push(id); else row = row.concat(firsts(name)); });
      return row.filter(function (id, n) { return row.indexOf(id) === n; });
    });
  }
  function layoutKey(name) { return 'ws.layout.' + name + (phone() ? '.one' : narrow() ? '.phone' : ''); }
  function phoneLayout(name) {
    PHONE[name] = phoneRows(name);
    if (phone()) {
      var all = [].concat.apply([], PHONE[name]);
      all.forEach(function (id, n) { add(id, n ? { referencePanel: all[0], direction: 'within' } : undefined); });
      dock.getPanel(all[0]).api.setActive();
      return;
    }
    PHONE[name].forEach(function (ids, row) {
      ids.forEach(function (id, n) {
        add(id, n ? { referencePanel: ids[0], direction: 'within' } : (row ? { referencePanel: PHONE[name][0][0], direction: 'below' } : undefined));
      });
      dock.getPanel(ids[0]).api.setActive();
    });
    /* the texts get the larger share of a phone screen: the study tile below starts at two fifths of the height */
    var below = dock.getPanel(PHONE[name][1] && PHONE[name][1][0]);
    if (below && dock.height > 0) below.group.api.setSize({ height: Math.round(dock.height * 0.4) });
  }
  function applyLayout(name, fresh) {
    if (!DEFAULTS[name]) name = 'start';   /* a name this build does not know (an older or newer save) */
    applying = true;
    currentLayout = name; store.set('ws.layoutName', name);
    var saved = fresh ? null : store.get(layoutKey(name), null);
    dock.clear();
    var ok = false;
    if (saved) { try { dock.fromJSON(saved); ok = dock.panels.length > 0 && dock.panels.every(function (p) { return ITEM[p.id] && (!ITEM[p.id].text || manifest.texts[ITEM[p.id].text]); }); } catch (e) { ok = false; } }
    if (!ok) {
      dock.clear(); (narrow() ? phoneLayout : DEFAULTS[name])(name);
      var auto = store.get('ws.auto', {}); auto[layoutKey(name)] = firsts(name)[0]; store.set('ws.auto', auto);
    } else followLang();
    originalFront();
    var mx = store.get(layoutKey(name) + '.max', null), mp = mx && dock.getPanel(mx);
    if (mp && dock.groups.length > 1) mp.group.api.maximize();
    applying = false;
    redrawMax();
    retitle();
    if (!ok) store.set(layoutKey(name), dock.toJSON());
    /* the new tiles get their size after this call: bring the verse in view back once they have it (a layout switch
     * used to leave every text at verse 1 while the bar still named the verse) */
    [80, 500].forEach(function (ms) { setTimeout(function () { document.querySelectorAll('#dock .pane').forEach(reveal); }, ms); });
  }
  function retitle() { dock.panels.forEach(function (p) { if (ITEM[p.id]) p.api.setTitle(title(p.id)); }); }

  /* ---------- chrome ---------- */
  /* The rail's four menus. A reader meets the study tools first (open), then the texts, the original languages and
   * the rest; a panel that is not placed here by name goes under "More tools", so a new panel is never lost. */
  var MENUS = ['study', 'texts', 'original', 'more'];
  var MENU_OF = { word: 'study', lexicon: 'study', xrefs: 'study', parallel: 'study', search: 'study', notes: 'study', copyverses: 'study', guide: 'study', vcard: 'study',
    greek: 'original', hebrew: 'original', sblgnt: 'original', hover: 'original', wordtable: 'original' };
  var MENU_ORDER = ['word', 'lexicon', 'xrefs', 'parallel', 'search', 'notes', 'copyverses', 'guide', 'vcard', 'greek', 'hebrew', 'sblgnt', 'hover', 'wordtable'];
  function menuOf(d) { return MENU_OF[d.id] || (d.component === 'bible' && d.text ? 'texts' : 'more'); }
  var railOpen = store.get('ws.rail', { study: true });
  /* ---------- the selection bar: every choice that decides what the reader sees, in one row ----------
   * The Japanese and English text of the tiles that are open, and the display switches (furigana, romaji, the draft
   * word links). Each is a select showing its current value and can be changed right there; each text names its
   * licence, from the manifest, with a link to the sources page. Only texts this build carries are offered. */
  function openTexts(lang) {
    return dock ? dock.panels.map(function (p) { return p.id; }).filter(function (id) { var it = ITEM[id]; return it && it.component === 'bible' && it.text && manifest.texts[it.text] && manifest.texts[it.text].lang === lang; }) : [];
  }
  function shortLicence(src) {
    var m = (manifest.sources || []).filter(function (x) { return x.id === src; })[0];
    if (!m || !m.license) return '';
    var en = m.license.split(/[:(;]|\. /)[0].trim();
    if (state.lang === 'en' || state.lang === 'both') return en;
    var d = en.match(/^Public domain since (\S+)$/);
    return d ? pick(T.pdSince).replace('{d}', d[1]) : en === 'Public domain in Japan' ? pick(T.pdJp) : en === 'Public domain' ? pick(T.pd) : en;
  }
  function selBar() {
    var el = $('selbar');
    if (!el || !manifest || !manifest.texts) return;
    var keep = el.contains(document.activeElement) && document.activeElement.id ? document.activeElement.id : '';
    var wasOpen = el.dataset.ready ? el.open : false;  /* opens closed: its summary line says what is showing */
    function sel(id, label, opts, cur, extra) {
      return '<span class="sb-item"><label for="' + id + '">' + esc(label) + '</label> <select id="' + id + '" class="ows-select">' +
        opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' + (extra || '') + '</span>';
    }
    var onoff = [['1', t('sel_on')], ['0', t('sel_off')]], parts = [], summary = [];
    /* the reader's language, English, and Japanese where the page or an open tile is in Japanese (the rail opens any text) */
    var jaHere = !enLike() || openTexts('ja').length > 0;
    (enLike() ? [state.lang, 'en'] : ['ja', 'en']).concat(jaHere ? ['ja'] : []).filter(function (l, n, all) { return all.indexOf(l) === n; }).forEach(function (l) {
      var all = ITEMS.filter(function (i) { return i.component === 'bible' && i.text && manifest.texts[i.text] && manifest.texts[i.text].lang === l; });
      if (!all.length) return;
      var open = openTexts(l), cur = open[0] || '';
      var lic = cur ? shortLicence(manifest.texts[ITEM[cur].text].source) : '';
      var extra = (lic ? ' <span class="sb-lic">' + esc(lic) + '</span>' : '') + (open.length > 1 ? ' <span class="sb-lic">' + esc(t('sel_also')) + (overlaid() ? colon() : ': ') + open.slice(1).map(itemName).map(esc).join(', ') + '</span>' : '');
      parts.push(sel('sb-' + l, t('lang_' + l), [['', t('sel_none')]].concat(all.map(function (i) { return [i.id, itemName(i.id)]; })), cur, extra));
      summary.push(cur ? textShort(ITEM[cur].text) : t('lang_' + l) + ' ' + t('sel_none'));
    });
    var ruby = !!rubyOn(), rm = !!store.get('ws.romaji', false);
    /* only some Japanese texts carry readings: with none of them open the two switches change nothing, so say which do */
    var hasRead = function (id) { return manifest.texts[ITEM[id].text].kind === 'ruby'; }, read = openTexts('ja').some(hasRead);
    var withRead = ITEMS.filter(function (i) { return i.component === 'bible' && i.text && manifest.texts[i.text] && hasRead(i.id); });
    if (jaHere) parts.push(sel('sb-ruby', t('ruby'), onoff, ruby ? '1' : '0'), sel('sb-romaji', t('romaji'), onoff, rm ? '1' : '0',
      !read && withRead.length ? ' <span class="sb-lic">' + esc(t('sel_read') + (state.lang === 'ja' || overlaid() ? colon() : ': ') + withRead.map(function (i) { return itemName(i.id); }).join(state.lang === 'ja' || state.lang === 'zh' ? '、' : ', ')) + '</span>' : ''));
    if (ruby && read) summary.push(t('ruby'));
    if (rm && read) summary.push(t('romaji'));
    if (hasLinks()) { parts.push(sel('sb-align', flagName(), onoff, state.align ? '1' : '0')); if (state.align) summary.push(flagName()); }
    parts.push('<a class="sb-src" href="../sources/">' + esc(t('sel_src')) + '</a>');
    $('selwrap').setAttribute('aria-label', t('a_selbar'));
    el.innerHTML = '<summary><b>' + esc(t('sel_head')) + '</b> <span class="sb-sum">' + esc(summary.join(' · ')) + '</span></summary><div class="sb-row">' + parts.join('') + '</div>';
    el.open = wasOpen; el.dataset.ready = '1';
    if (keep && $(keep)) $(keep).focus();
  }
  function selChange(ev) {
    var n = ev.target, v = n.value;
    if (/^sb-(ja|en|zh|fr|es)$/.test(n.id)) {
      var open = openTexts(n.id.slice(3));
      if (!v) open.forEach(function (id) { var p = dock.getPanel(id); if (p) p.api.close(); });
      else if (open.length) { if (open.indexOf(v) < 0) swapText(open[0], v); }
      else { var p = ensurePanel(v); if (p) p.api.setActive(); }
      selBar();
    } else if (n.id === 'sb-ruby') { store.set('ws.ruby', v === '1'); syncChrome(); }
    else if (n.id === 'sb-romaji') { store.set('ws.romaji', v === '1'); syncChrome(); }
    else if (n.id === 'sb-align') { if (v === '1') showLinked(); setAlign(v === '1'); }
  }
  /* Furigana is on unless the reader chose otherwise, or a text of this build asks to start without it (ruby_default
     false in the manifest: readings nobody has checked against the printed edition yet, build_workspace.py). */
  function rubyDefault() { var tx = (manifest && manifest.texts) || {}; return !Object.keys(tx).some(function (id) { return tx[id].ruby_default === false; }); }
  function rubyOn() { return !!store.get('ws.ruby', rubyDefault()); }
  function syncChrome() { return use(active, syncChromeIn); }
  function syncChromeIn() {
    var bn = document.getElementById('brandName'); if (bn) bn.textContent = enLike() ? 'Open Word' : 'みんなのみことば';
    var bs = document.getElementById('brandSub'); if (bs) bs.textContent = pick(T.brandSub);
    document.documentElement.lang = siteLang();
    syncLangMenu();
    $('cmdBox').placeholder = t('cmd');
    [['railToggle', 'a_rail'], ['cmdBox', 'a_cmd'], ['prevCh', 'a_prev'], ['nextCh', 'a_next'], ['layoutPick', 'layout'],
      ['notices', 'a_notices'], ['rail', 'a_nav']].forEach(function (x) { $(x[0]).setAttribute('aria-label', t(x[1])); });
    document.documentElement.classList.toggle('noruby', !rubyOn());
    document.documentElement.classList.toggle('romaji', !!store.get('ws.romaji', false));
    selBar();
    $('chLabel').textContent = bookName(null, narrow()) + ' ' + state.ch + ':' + state.v + (active !== 'A' ? ' · ' + active : '');
    $('layLabel').textContent = t('layout');
    var big = document.documentElement.classList.contains('owsbig');
    $('bigText').querySelector('.lbl').textContent = t(big ? 'bigOff' : 'big');
    $('bigText').setAttribute('aria-pressed', String(big));   /* its name is its own text; the Aa glyph is hidden from screen readers */
    syncNotices();
    var lay = $('layoutPick');   /* not "pick": that is the helper that chooses a string's language, used above */
    /* "Japanese and English" comes last unless the page is in Japanese */
    lay.innerHTML = (enLike() ? LAYOUTS.filter(function (n) { return n !== 'nichiei'; }).concat('nichiei') : LAYOUTS).map(function (n) { return '<option value="' + n + '">' + esc(t('L_' + n)) + '</option>'; }).join('');
    lay.value = currentLayout;
    var b = manifest.books[state.book], chs = '';
    for (var c = 1; c <= b.chapters; c++) chs += '<option value="' + c + '"' + (c === state.ch ? ' selected' : '') + '>' + c + '</option>';
    /* A menu's toggle event can arrive after a redraw has already begun (it is queued), so the menus on screen are
     * read here: what the reader sees open stays open. */
    document.querySelectorAll('#rail details[data-menu]').forEach(function (d) { railOpen[d.dataset.menu] = d.open; });
    var item = function (i) { return '<button class="item" data-open="' + i.id + '">' + esc(itemName(i.id)) + '</button>'; };
    var shown = ITEMS.filter(function (i) { return !i.text || manifest.texts[i.text]; });  // a text left out of this build has no entry
    var lib = MENUS.map(function (m, n) {
      var items = shown.filter(function (i) { return menuOf(i) === m; });
      if (!items.length) return '';
      items.sort(function (x, y) { return (MENU_ORDER.indexOf(x.id) + 99) % 99 - (MENU_ORDER.indexOf(y.id) + 99) % 99; });
      var body = '';
      if (m === 'texts') {
        var seen = [];
        items.forEach(function (i) { var l = manifest.texts[i.text].lang; if (seen.indexOf(l) < 0) seen.push(l); });
        body = seen.map(function (l) {
          return '<div class="lgroup">' + esc(T['lang_' + l] ? t('lang_' + l) : l) + '</div>' + items.filter(function (i) { return manifest.texts[i.text].lang === l; }).map(item).join('');
        }).join('');
      } else body = items.map(item).join('');
      return '<details class="ows-more' + (n === MENUS.length - 1 ? ' last' : '') + '" data-menu="' + m + '"' + (railOpen[m] ? ' open' : '') + '><summary>' + esc(t('M_' + m)) +
        '<span class="ows-count">' + items.length + '</span></summary><div class="mbody">' + body + '</div></details>';
    }).join('');
    /* On the website the rail also lists the single tools, so the workspace and the tools share one navigation. */
    var site = window.WS_SITE, q = '?lang=' + siteLang();
    var homeBtn = !site ? '' : '<a class="item homebtn" href="' + site.home + q + '">' + (site.house || '') + '<span>' + esc(t('siteHome')) + '</span></a>';
    var tools = !site ? '' : '<details class="ows-more last" data-menu="tools"' + (railOpen.tools ? ' open' : '') + '><summary>' + esc(t('siteTools')) + '<span class="ows-count">' + site.tools.length + '</span></summary><div class="mbody">' + site.tools.map(function (x) {
        return '<a class="item" href="' + site.home + x[0] + '/' + q + '">' + esc(pair({ en: x[1], ja: x[2] })) + '</a>';
      }).join('') + '</div></details>';
    var rail = $('rail'), keep = rail.contains(document.activeElement) ? focusKey(document.activeElement) : '';
    rail.innerHTML = homeBtn + '<h2>' + esc(t('goTo')) + '</h2><div class="goto"><label><span>' + esc(t('book')) + '</span><select id="bookPick" class="ows-select">' + manifest.order.map(function (code) {
        return '<option value="' + code + '"' + (code === state.book ? ' selected' : '') + '>' + esc(bookName(code)) + '</option>';
      }).join('') + '</select></label><label><span>' + esc(t('chapters')) + '</span><select id="chPick" class="ows-select">' + chs + '</select></label></div>' +
      '<button class="item" data-copyref="1">' + esc(t('copyRef')) + '</button>' +
      '<h2>' + esc(t('openHead')) + '</h2>' + lib +
      '<h2>' + esc(t('display')) + '</h2><button class="item" data-ruby="1" aria-pressed="' + !!rubyOn() + '">' +
        esc(t('ruby') + colon() + t(rubyOn() ? 'rubyOn' : 'rubyOff')) + '</button>' +
      '<button class="item" data-romaji="1" aria-pressed="' + !!store.get('ws.romaji', false) + '">' +
        esc(t('romaji') + colon() + t(store.get('ws.romaji', false) ? 'rubyOn' : 'rubyOff')) + '</button>' +
      (hasLinks() ? '<label class="flag" id="flagWrap"><input type="checkbox" id="alignFlag"' + (state.align ? ' checked' : '') + '> <span id="flagLabel">' + esc(flagName()) + '</span></label>' : '') +
      '<button class="item" data-reset="1">' + esc(t('reset')) + '</button>' + (tools ? '<h2>' + esc(t('siteTools')) + '</h2>' + tools : '');
    var back = keep && rail.querySelector(keep);
    if (back) back.focus();
  }
  /* ---------- notices a reader can close ----------
   * Closed is kept per notice on this device as a fingerprint of its text, so a notice whose text changes shows again.
   * A closed draft notice leaves a small Draft chip in its place; the chip opens it again, so the warning is never gone. */
  function fp(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); }
  function isShut(key, text) { return store.get('ws.notice.' + key, '') === fp(text); }
  function shut(key, text, yes) { if (yes) store.set('ws.notice.' + key, fp(text)); else store.drop('ws.notice.' + key); }
  var NOTE = {};
  /* a note inside a tile (the one-line note of a text): the note with a close button, or the chip that brings it back */
  function noteHTML(key, text, chip) {
    NOTE[key] = { text: text, chip: chip };
    return isShut(key, text)
      ? '<p class="nchip"><button type="button" class="ows-label ows-label-draft ows-hit" data-note-open="' + esc(key) + '" aria-expanded="false">' + esc(chip) + '</button></p>'
      : '<div class="ows-notice tnote" data-note="' + esc(key) + '"><p>' + esc(text) + '</p><button type="button" class="ows-notice-x" data-note-x="' + esc(key) + '" aria-label="' + esc(t('close')) + '">×</button></div>';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-note-x], [data-note-open]'); if (!b) return;
    var key = b.dataset.noteX || b.dataset.noteOpen, n = NOTE[key], box = b.closest('[data-note], .nchip');
    if (!n || !box) return;
    shut(key, n.text, !!b.dataset.noteX);
    box.insertAdjacentHTML('afterend', noteHTML(key, n.text, n.chip));
    var next = box.nextElementSibling; box.remove();
    var f = next && next.querySelector('button'); if (f) f.focus();
  });
  /* ---------- the language menu (the site's globe menu: design/components.md, "Header controls") ---------- */
  function langMenu(open) {
    var g = $('langBtn'), m = $('langMenu');
    m.hidden = !open; g.setAttribute('aria-expanded', String(!!open));
  }
  function syncLangMenu() {
    var g = $('langBtn'); if (!g) return;
    g.querySelector('.owsglobe-cur').textContent = LANG_SHORT[state.lang] || state.lang;
    /* its name starts with the letters it shows ("ES (Español), Idioma"), as the site's globe button does */
    var shown = LANG_SHORT[state.lang] || state.lang, full = LANG_NAME[state.lang] || state.lang;
    g.setAttribute('aria-label', (shown === full ? full : shown + ' (' + full + ')') + ', ' + t('a_lang'));
    document.querySelectorAll('#langSeg [data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)); });
    /* an overlay language is a draft until its speakers have reviewed it: the one label, and where to send a wrong line */
    var row = $('uiDraft'); if (!row) return;
    row.hidden = !overlaid();
    if (!overlaid()) return;
    $('uiDraftLabel').textContent = pick(T.uiDraft);
    $('uiDraftText').textContent = pick(T.uiReportHint);
    $('uiDataEn').textContent = pick(T.dataEn);
    var b = $('uiReport'); b.textContent = pick(T.uiReport); b.title = pick(T.uiReportHint);
    b.hidden = typeof window.owsFeedback !== 'function';
  }
  /* Choose the interface language: the overlay is fetched first, so the page is never drawn half in English. */
  function setLang(code) {
    if (!LANG_NAME[code]) return Promise.resolve();
    return loadLang(code).then(function () {
      state.lang = code; store.set('ws.lang', code);
      if (state.align !== true) state.align = startAlign();
      // the other site pages read this key, so the language carries over between them and the workspace
      try { localStorage.setItem('ows-lang', siteLang()); } catch (e) { /* private window */ }
      followLang(); syncChrome(); retitle(); redrawMax(); emit('lang');
    });
  }
  function wireLangMenu() {
    var box = $('langSeg'), g = $('langBtn'), m = $('langMenu');
    var opts = function () { return [].slice.call(m.querySelectorAll('[data-lang]')); };
    g.addEventListener('click', function () { langMenu(m.hidden); if (!m.hidden) (m.querySelector('[aria-pressed="true"]') || opts()[0]).focus(); });
    m.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-lang]'); if (!b) return;
      langMenu(false); g.focus(); setLang(b.dataset.lang);
    });
    box.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !m.hidden) { langMenu(false); g.focus(); return; }
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      ev.preventDefault();
      if (m.hidden) langMenu(true);
      var o = opts(), n = o.indexOf(document.activeElement);
      o[(n + (ev.key === 'ArrowDown' ? 1 : o.length - 1) + (n < 0 && ev.key === 'ArrowUp' ? 1 : 0)) % o.length].focus();
    });
    document.addEventListener('click', function (ev) { if (!m.hidden && !box.contains(ev.target)) langMenu(false); });
    box.addEventListener('focusout', function (ev) { if (!m.hidden && ev.relatedTarget && !box.contains(ev.relatedTarget)) langMenu(false); });
    /* The reviewer's path: the site's own Feedback panel, opened with the language, the place and the panel written in. */
    $('uiReport').addEventListener('click', function () {
      if (typeof window.owsFeedback !== 'function') return;
      var ap = dock && dock.activePanel;
      window.owsFeedback('[workspace ui ' + state.lang + '] ' + pick(T.uiReportText).replace('{l}', LANG_NAME[state.lang] + ' (' + state.lang + ')')
        .replace('{r}', bookName() + ' ' + state.ch + ':' + state.v).replace('{p}', ap && ITEM[ap.id] ? itemName(ap.id) : ''));
    });
  }
  function syncNotices() {
    /* No notice for the Japanese word links (Kentaro, 2026-12-10: no made-by-AI or not-checked labels in prominent places). */
    $('draftBanner').hidden = true; $('draftChip').hidden = true;
    $('draftClose').setAttribute('aria-label', t('close'));
    var open = store.get('ws.legend', true), tg = $('legendToggle');
    tg.textContent = t('legend'); tg.setAttribute('aria-expanded', String(open));
    $('alignLegend').hidden = !open || !legendShown;
    tg.hidden = !legendShown;
    $('nrow').hidden = !legendShown;
  }
  var legendShown = false;
  /* Sideways strips (the tabs of a tile, the chapter's counts): a class on each edge that has more beyond it. */
  var CUE = '.dv-tabs-container, #alignLegend';
  function cue(el) {
    var max = el.scrollWidth - el.clientWidth;
    el.classList.toggle('more-l', max > 1 && el.scrollLeft > 1);
    el.classList.toggle('more-r', max > 1 && el.scrollLeft < max - 1);
  }
  function cueAll() { requestAnimationFrame(function () { document.querySelectorAll(CUE).forEach(cue); }); }
  /* The review states of the chapter in view, counted, so the reader sees how much of it a person has checked. */
  function legend() {
    var box = $('alignLegend'), a = linksOf(LT());
    legendShown = !!a; syncNotices();
    /* the counts row takes a line from the left menu: the switch the reader just used stays in view */
    var fw = $('flagWrap'); if (fw && fw.contains(document.activeElement)) fw.scrollIntoView({ block: 'nearest' });
    if (!a) return;
    var c = a.count || {}, held = (c.a || 0) + (c.p || 0) + (c.w || 0);
    var part = function (cls, key, n) { return '<span class="lg ' + cls + '"><span class="jl st-' + cls + '">' + esc(t(key)) + '</span> ' + n + '</span>'; };
    var full = LT() === J();   /* only the Japanese links have review states and words left unlinked on purpose */
    if (!full) { box.innerHTML = part('m', 'lg_m', c.m || 0); return cue(box); }
    box.innerHTML = part('m', 'lg_m', c.m || 0) + part('q', 'lg_q', c.q || 0) +
      part('ok', 'lg_ok', c.ok || 0) + (c.un ? part('un', 'lg_un', c.un) : '') + '<span class="lg">' + esc(t('lg_u')) + ' ' + held + '</span>';
    cue(box);
  }
  function setAlign(onNow) {
    state.align = onNow;
    if (own() === 'bsb') store.set('ws.links', !!onNow);   /* an English page starts with its links on until the reader switches them off */
    if (!onNow) dropParam('links');
    syncChrome(); emit('align');
    load([]).then(legend).catch(fail);
  }
  /* Only one Japanese text has word links (J(), the Kougo-yaku). Switching the links on brings it to the front in place of
   * the Japanese text in view, so the reader sees the links the switch names. In the Old Testament nothing moves. */
  function showLinked() {
    if (!dock || !covers('grc') || !covers(J())) return;
    var there = dock.getPanel(J()), ja = openTexts('ja').filter(function (id) { return setOf(id) === 'A'; });
    if (there) there.api.setActive();
    else if (ja.length) { swapText(ja[0], J()); wantFocus = null; }  /* focus stays on the switch */
    else beside(J());
  }
  /* A Bible opened by the word links goes to the tile where a Bible is, not over Word Study, which a tapped word then brings up. */
  function beside(id) {
    var t = dock.getPanel(id) ? null : dock.panels.filter(function (p) { return ITEM[p.id] && ITEM[p.id].component === 'bible' && ITEM[p.id].text && setOf(p.id) === 'A'; })[0];
    var p = t ? add(id, { referencePanel: t.id, direction: 'within' }) : ensurePanel(id);
    if (p) p.api.setActive();
  }

  /* ---------- command box ---------- */
  var nameKey = WSRef.nameKey;
  function bare(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ'); }
  /* the book names of the overlay language in view, as a reader types them ("Juan 3:16", "约翰福音 3:16", "Jean 3:16") */
  function ovAlias() {
    var o = OV[state.lang];
    if (!o || !o.books) return {};
    if (!o.alias) { o.alias = {}; Object.keys(o.books).forEach(function (code) { o.books[code].forEach(function (n) { if (n) o.alias[nameKey(n)] = code; }); }); }
    return o.alias;
  }
  function bookNames() { return Object.assign({}, manifest.alias, ovAlias()); }
  /* A reference as people type it ("John 3:16-18", "ヨハネ3章16節", "3:16", "Jude 5"), read by the library behind bibleref.js: a promise
   * of { book, ch, v } at its first verse, { unknown } when this build has no such chapter, or null when it is no reference. */
  function readRef(q) {
    return WSRef.read(q, { names: bookNames(), book: state.book, lang: state.lang }).then(function (r) {
      var b = r && manifest.books[r.book];
      if (!r) return null;
      if (!b || r.ch < 1 || r.ch > b.chapters) return { unknown: q };
      return { book: r.book, ch: r.ch, v: Math.max(1, Math.min(r.v || 1, b.verses[r.ch])) };
    });
  }
  var asked = 0;
  function command(raw) {
    var q = raw.trim(), turn = ++asked, set = view !== 'A' ? view : routeSet;
    if (!q) return;
    say('');
    var ls = q.normalize('NFKC').match(/^(?:set|セット)\s*([ABCabc])$/);
    if (ls) {
      var ap = dock && dock.activePanel;
      if (!ap || !ITEM[ap.id] || !ITEM[ap.id].sets) return say(t('setNone'));
      return setPanelSet(ap.id, ls[1].toUpperCase());
    }
    var m = q.normalize('NFKC').match(/^[Gg]\s?(\d{1,4})([A-Za-z]?)$/);
    if (m) {
      var base = 'G' + ('0000' + m[1]).slice(-4), key = lex[base + m[2].toUpperCase()] ? base + m[2].toUpperCase() : Object.keys(lex).filter(function (k) { return k.indexOf(base) === 0; })[0];
      if (!key) return say(t('notFound') + ' ' + q);
      return selectWord(state.v, null, key);
    }
    if (!WSRef.hasNumber(q)) return look(q);
    return use(set, function () { return readRef(q); }).then(function (r) {
      if (turn !== asked) return;   /* the reader has typed something else since */
      use(set, function () {
        if (r && r.book) go(r.book, r.ch, r.v);
        else if (r || /\d\s*[章節节]?$/.test(q.normalize('NFKC'))) say(t('notFound') + ' ' + q);
        else look(q);
      });
    }).catch(fail);
  }
  /* A book name alone, a Greek word, an English gloss, or words to search for. */
  function look(q) {
    var bookOnly = bookNames()[nameKey(q)];
    if (bookOnly) return go(bookOnly, 1, 1);
    var nq = bare(q), hits = Object.keys(lex).filter(function (k) {
      var e = lex[k];
      return bare(e.l) === nq || e.g.toLowerCase().split(/[\/,; ]+/).indexOf(nq) >= 0 ||
        (state.align && lexAlign && lexAlign[k] && lexAlign[k].r.some(function (x) { return x.ja === q; }));
    }).sort(function (a, b) { return lex[b].n - lex[a].n; });
    if (!hits.length) {
      /* not a place, a number or a Greek word: look for it in the text. Japanese in the 口語訳 (kanji alone, on a Chinese page, in the
       * Chinese Bible), anything else in the Bible of the page's language, or the BSB */
      var kana = /[\u3040-\u30ff]/.test(q), han = /[\u3400-\u9fff]/.test(q), zh = state.lang === 'zh';
      if (api.search) return api.search(q, kana || (han && !zh) ? J() : zh && !han ? 'bsb' : own() || 'bsb');
      return say(t('notFound') + ' ' + q);
    }
    selectWord(state.v, null, hits[0]);
    if (hits.length > 1) say(hits.length + ' ' + t('found') + ' ' + lex[hits[0]].l + ' (' + hits.slice(0, 8).join(', ') + ')');
  }

  /* ---------- a link to a passage ----------
   * workspace/?ref=Jhn.3.16&lang=es opens that verse in that language. ref is a code of this page (Jhn.3.16, Jhn.3) or a reference
   * as people type it (John 3:16-18, Juan 3:16). Anything else, or a chapter this build lacks, opens the page as without it.
   * links=1 shows the word links from the start; the choice is not saved. With word=<Strong's number> too (G2889, H430) the card
   * of the first word of the verse with that number is open: ?ref=Jhn.3.16&links=1&word=G2889&lang=fr
   * What the link says is only looked up, never shown. The reader's own place stays saved until they move, and then the
   * address drops its ref, so that it never names a passage they have left. */
  var linked0 = null;
  function refFromAddress() {
    var q = '';
    try { q = (new URLSearchParams(location.search).get('ref') || '').normalize('NFKC').trim(); } catch (e) { /* an old browser */ }
    if (!q || q.length > 60) return Promise.resolve(null);
    var m = /^([1-3]?[A-Za-z]{2,3})\.(\d{1,3})(?:\.(\d{1,3}))?$/.exec(q);
    if (m && Object.prototype.hasOwnProperty.call(manifest.books, m[1])) return Promise.resolve(inBuild({ book: m[1], ch: +m[2], v: +m[3] || 1 }));
    var name = bookNames(), key = nameKey(q);
    if (Object.prototype.hasOwnProperty.call(name, key)) return Promise.resolve(inBuild({ book: name[key], ch: 1, v: 1 }));
    if (/^[\d\s:.,;-]*$/.test(q)) return Promise.resolve(null);   /* numbers without a book */
    return readRef(q).then(function (r) { return r && r.book ? r : null; }).catch(function () { return null; });
  }
  function inBuild(r) {
    var b = manifest.books[r.book];
    return b && r.ch >= 1 && r.ch <= b.chapters ? { book: r.book, ch: r.ch, v: Math.max(1, Math.min(r.v, b.verses[r.ch])) } : null;
  }
  function dropRef() {
    if (!linked0 || (state.book === linked0.book && state.ch === linked0.ch && state.v === linked0.v)) return;
    linked0 = null;
    dropParam('ref');
  }
  function dropParam(name) {
    try {
      var u = new URL(location.href); if (!u.searchParams.has(name)) return;
      u.searchParams.delete(name);
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) { /* file: page */ }
  }
  /* The word links asked for by the address. The Japanese page opens on a text without links: the linked one comes forward. */
  function linksAsked() { return /[?&]links=1(?:&|$)/.test(location.search) && hasLinks(); }
  function linksInFront() {
    var mine = linked(LT()) && LT();   /* on a Japanese page the BSB beside it has links too, but the Japanese text comes to the front */
    if (openIds().some(function (id) { var o = dock.getPanel(id); return linked(id) && (!mine || id === mine) && o && o.api.isVisible; })) return;
    var id = [own(), J()].filter(function (x) { return x && manifest.texts[x] && linked(x); })[0];
    if (id) beside(id);
  }
  function verseUrl(v) { return location.origin + location.pathname + '?ref=' + state.book + '.' + state.ch + '.' + v + '&lang=' + siteLang() + (state.align === true ? '&links=1' : ''); }
  function copyRef() {
    var url = verseUrl(state.v);
    var shown = function () { window.prompt(t('copyRef'), url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { say(t('copiedRef')); }, shown);
    else shown();
  }

  /* ---------- start ---------- */
  function begin() {
    if (store.get('ws.v', 0) !== LAYOUT_VERSION) {
      store.keys().forEach(function (k) { if (k.indexOf('ws.layout.') === 0) store.drop(k); });
      store.set('ws.v', LAYOUT_VERSION);
    }
    currentLayout = store.get('ws.layoutName', currentLayout);   /* a shared study link may have chosen one */
    if (!DEFAULTS[currentLayout]) currentLayout = 'start';        /* a name this build does not know */
    var at = store.get('ws.at', null);
    if (at && manifest.books[at[0]] && at[1] <= manifest.books[at[0]].chapters) { state.book = at[0]; state.ch = at[1]; state.v = at[2] || 1; }
    if (linked0) { state.book = linked0.book; state.ch = linked0.ch; state.v = linked0.v; }   /* the passage of the link */
    ['B', 'C'].forEach(function (k) {
      var o = store.get('ws.set.' + k, null);
      if (o && manifest.books[o.book] && o.ch <= manifest.books[o.book].chapters) SETS[k] = { book: o.book, ch: o.ch, v: o.v || 1, word: null };
    });
    /* Which set an action belongs to: the pane it happens in, or for the top bar the set of the pane used last. */
    var setFrom = function (tg) {
      var pane = tg && tg.closest && tg.closest('.pane[data-set]');
      if (pane) return pane.dataset.set;
      return tg && tg.closest && tg.closest('#cmd, #prevCh, #nextCh, #rail') ? active : 'A';
    };
    ['click', 'keydown', 'change', 'submit', 'input'].forEach(function (type) {
      document.addEventListener(type, function (ev) { routeSet = setFrom(ev.target); setTimeout(function () { routeSet = 'A'; }, 0); }, true);
    });
    ['pointerdown', 'focusin'].forEach(function (type) {
      document.addEventListener(type, function (ev) {
        var pane = ev.target.closest && ev.target.closest('.pane[data-set]');
        if (pane && pane.dataset.set !== active) { active = pane.dataset.set; syncChrome(); }
      }, true);
    });
    /* A build may ask for the draft to be showing from the start (a private preview for its reviewers). The banner,
     * the legend and the review state of every link still show; the choice is never saved. */
    if (manifest.alignment.present && manifest.alignment.default === 'on') state.align = true;   /* a build without the draft has no switch for it (the rail) */
    if (linksAsked()) state.align = true;
    if (!state.align) state.align = startAlign();
    var theme = document.documentElement.getAttribute('data-theme');   /* a host may set the theme itself */
    var dark = theme ? theme === 'dark' : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    dock = DV.createDockview($('dock'), {
      theme: dark ? DV.themeDark : DV.themeLight,
      createComponent: function (o) { return COMPONENTS[o.name](); },
      defaultTabComponent: 'tab',
      createTabComponent: function () { return makeTab(); },
      createRightHeaderActionComponent: function (g) { return makeMax(g); },
      scrollbars: 'native'   /* the tab strip is the browser's own scroller, so a finger can swipe it sideways */
    });
    api.dock = dock;
    /* Delete on a focused tab closes it (the x in the tab is for the mouse; the rail reopens anything). */
    $('dock').addEventListener('keydown', function (ev) {
      if (ev.key !== 'Delete') return;
      var tab = ev.target.closest && ev.target.closest('.dv-tab'), mine = tab && tab.querySelector('[data-panel]');
      var p = mine && dock.getPanel(mine.dataset.panel);
      if (p) p.api.close();
    });
    var setRail = function () { $('rail').hidden = narrow(); $('railToggle').setAttribute('aria-expanded', String(!narrow())); };
    setRail();
    narrowQ.addEventListener('change', function () { setRail(); applyLayout(currentLayout); syncChrome(); });
    phoneQ.addEventListener('change', function () { applyLayout(currentLayout); syncChrome(); });
    dock.onDidLayoutChange(function () { if (!applying) store.set(layoutKey(currentLayout), dock.toJSON()); cueAll(); redrawMax(); selBar(); });
    $('selbar').addEventListener('change', selChange);
    /* a strip that scrolls sideways fades at the edge where more is hidden (.more-l, .more-r) */
    document.addEventListener('scroll', function (ev) { if (ev.target.matches && ev.target.matches(CUE)) cue(ev.target); }, true);
    window.addEventListener('resize', cueAll);
    dock.onDidActivePanelChange(function (p) {
      var tab = p && document.querySelector('.dv-tab [data-panel="' + p.id + '"]');
      if (tab && tab.scrollIntoView) tab.closest('.dv-tab').scrollIntoView({ block: 'nearest', inline: 'nearest' });
      cueAll();
    });
    syncChrome();
    applyLayout(currentLayout);

    $('draftClose').addEventListener('click', function () { shut('draft', $('draftText').textContent, true); syncNotices(); $('draftChip').focus(); });
    $('draftChip').addEventListener('click', function () { shut('draft', $('draftText').textContent, false); syncNotices(); $('draftClose').focus(); });
    $('legendToggle').addEventListener('click', function () { store.set('ws.legend', !store.get('ws.legend', true)); syncNotices(); cueAll(); });
    $('cmd').addEventListener('submit', function (ev) { ev.preventDefault(); command($('cmdBox').value); });
    $('prevCh').addEventListener('click', function () { step(-1); });
    $('nextCh').addEventListener('click', function () { step(1); });
    wireLangMenu();
    $('layoutPick').addEventListener('change', function (ev) { applyLayout(ev.target.value); });
    // the same key and class as the Larger text button on the other site pages, so the choice carries over
    $('bigText').addEventListener('click', function () {
      var on = document.documentElement.classList.toggle('owsbig');
      try { localStorage.setItem('ows-text', on ? 'large' : 'normal'); } catch (e) { /* private window */ }
      syncChrome(); if (dock) dock.layout(dock.width, dock.height);
    });
    $('railToggle').addEventListener('click', function () {
      var r = $('rail'); r.hidden = !r.hidden; $('railToggle').setAttribute('aria-expanded', String(!r.hidden));
    });
    $('rail').addEventListener('change', function (ev) {
      if (ev.target.id === 'bookPick') go(ev.target.value, 1, 1);
      else if (ev.target.id === 'chPick') go(state.book, +ev.target.value, 1);
      else if (ev.target.id === 'alignFlag') {
        if (ev.target.checked) showLinked();
        setAlign(ev.target.checked);
        if (narrow() && ev.target.checked) { $('rail').hidden = true; $('railToggle').setAttribute('aria-expanded', 'false'); $('railToggle').focus(); }  /* the menu lies over the text on a phone and a tablet */
      }
    });
    /* a menu of the rail stays as the reader left it (open or closed), on this device */
    $('rail').addEventListener('toggle', function (ev) {
      var m = ev.target.dataset && ev.target.dataset.menu;
      if (m) { railOpen[m] = ev.target.open; store.set('ws.rail', railOpen); }
    }, true);
    $('rail').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.open) { var p = ensurePanel(b.dataset.open); if (p) p.api.setActive(); }
      else if (b.dataset.copyref) { copyRef(); return; }
      else if (b.dataset.reset) applyLayout(currentLayout, true);
      else if (b.dataset.ruby) { store.set('ws.ruby', !rubyOn()); syncChrome(); return; }
      else if (b.dataset.romaji) { store.set('ws.romaji', !store.get('ws.romaji', false)); syncChrome(); return; }
      if (narrow()) { $('rail').hidden = true; $('railToggle').setAttribute('aria-expanded', 'false'); }
    });
    on(function (kind, o, from) { if ((kind === 'chapter' && (from || 'A') === 'A') || kind === 'lang') use('A', function () { load([]).then(legend).catch(fail); }); });
    on(function (kind, o, from) { if ((kind === 'verse' || kind === 'word') && (from || 'A') === active) syncChrome(); });
    on(function (kind, o, from) { if ((kind === 'chapter' || kind === 'verse' || kind === 'word') && (from || 'A') === 'A') use('A', dropRef); });
    if (state.align) load([]).then(legend).catch(fail);
    if (linksAsked()) linksInFront();
    keepSpot();
    window.addEventListener('popstate', stepBack);
    firstWord();
    openFromAddress();
  }
  /* A link from another page can open one word: workspace/?word=G746 opens Word Study on it, and #kougo-draft then
   * brings the Kougo-yaku renderings (a draft, labelled) into view once they are drawn. Nothing is saved. */
  /* The workspace opens with a word already chosen, so Word Study is never an empty tile: the Word (G3056) in
   * John 1:1, and in any other New Testament verse its first noun. The chapter's Greek is read first; nothing is saved. */
  function firstWord() {
    if (state.strong || !dock.getPanel('word')) return;   /* a reader who closed Word Study does not get it back */
    load(['grc']).then(function () {
      if (state.strong) return;
      var gv = verse('grc', state.v), ws = gv && gv.w ? gv.w.filter(function (w) { return w.s && w.i; }) : [];
      var pickW = ws.filter(function (w) { return w.s === 'G3056'; })[0] || ws.filter(function (w) { return (morph[w.m] || {}).pos === 'noun'; })[0] || ws[0];
      if (pickW) selectWord(state.v, pickW.i, pickW.s, undefined, true);
    }).catch(function () {});
  }
  function openFromAddress() {
    var m = /[?&]word=([GgHh]\d{1,4}[A-Za-z]?)(?:&|$)/.exec(location.search);
    if (!m) return;
    if (linked0 && linksAsked()) return openLinked(m[1]);
    wordStudy(m[1]);
  }
  /* The linked word of the verse in the address, tapped for the reader once the links are drawn. A verse without that word
   * opens Word Study on the number, as word= alone does. */
  function openLinked(num) {
    var want = num[0].toUpperCase() + parseInt(num.slice(1), 10), at = linked0, tries = 0, timer = setInterval(function () {
      if (linked0 !== at) return clearInterval(timer);   /* the reader has gone on */
      var all = [].slice.call(document.querySelectorAll('.pane[data-set="A"] .jl[data-s]')).filter(function (el) { return el.offsetParent && +(el.dataset.at || el.dataset.v) === at.v; });
      var el = all.filter(function (x) { return x.dataset.s[0] + parseInt(x.dataset.s.slice(1), 10) === want; })[0];
      if (el) { clearInterval(timer); el.scrollIntoView({ block: 'center' }); el.click(); }
      else if (all.length || ++tries > 60) { clearInterval(timer); wordStudy(num); }
    }, 200);
  }
  function wordStudy(num) {
    if (!/^[Gg]/.test(num)) return;
    command(num);
    var p = dock.getPanel('word');
    if (p) p.api.setActive();
    if (location.hash !== '#kougo-draft') return;
    var tries = 0, timer = setInterval(function () {
      var box = document.getElementById('kougo-draft');
      if (box && !box.hidden && box.querySelector('.draft, [data-flag-on]')) {
        clearInterval(timer);
        box.scrollIntoView({ block: 'start' });
        try { box.focus({ preventScroll: true }); } catch (e) { /* older browsers */ }
      } else if (++tries > 60) clearInterval(timer);
    }, 200);
  }
  function start() {
    Promise.all([getJSON('manifest.json'), getJSON('lex.json'), getJSON('morph.json'), loadLang(state.lang)]).then(function (r) {
      manifest = r[0]; lex = r[1]; morph = r[2];
      api.manifest = manifest; api.lex = lex; api.morph = morph;
      return refFromAddress();
    }).then(function (r) {
      linked0 = r;
      begin();
    }).catch(function (e) {
      say(pick(T.noData) + ' (' + (e.message || e) + ')');
    });
  }

  var api = {
    ja: J, own: own, state: state, store: store, T: T, t: t, pick: pick, pair: pair, tr: tr, enLike: enLike, siteLang: siteLang, setLang: setLang, colon: colon, on: on, emit: emit, esc: esc, $: $, narrow: narrow,
    getJSON: getJSON, load: load, text: text, verse: verse, label: label, pointer: pointer, lastVerse: lastVerse,
    covers: covers, use: use, setOf: setOf, setPanelSet: setPanelSet, links: links, plainJa: plainJa, jaFor: jaFor, linkFor: linkFor, stateText: stateText, refs: refs, lexAlign: function () { return lexAlign; },
    bookName: bookName, textName: textName, textShort: textShort, textInfo: textInfo, textClass: textClass, verseHTML: verseHTML, notSbl: notSbl,
    go: go, goWord: goWord, selectVerse: selectVerse, selectWord: selectWord, selectHebrew: selectHebrew, LT: LT, phone: phone, setAlign: setAlign, command: command, readRef: readRef, verseUrl: verseUrl,
    panel: panel, ensurePanel: ensurePanel, noteHTML: noteHTML, itemName: itemName, versionPicker: versionPicker, swapText: swapText, layouts: LAYOUTS, say: say, start: start, gram: gram
  };
  window.workspace = api;  /* for tests and the console */
  return api;
})();
