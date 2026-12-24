/* Copy verses: a run of verses of the chapter in view, with the reference and the name of the translation, ready to paste into
 * a handout, a message or a talk. It is the Interlinear Reader's verse copy (frontends/reader/template.html, citation and
 * copyVerse: reference and Bible on the first line, the text, the address), widened to several verses, every Bible of the
 * workspace and all its languages. The words are copied exactly as the text has them (furigana is left out, it is a reading aid). A text whose licence asks for credit (CC BY, CC BY-SA) carries its credit line. Data: the chapter files already read. */
(function () {
  'use strict';
  var state = WS.state, esc = WS.esc;
  var C = {
    title: { en: 'Copy verses', ja: '節をコピー' }, bible: { en: 'Bible', ja: '聖書' },
    from: { en: 'From verse', ja: '始めの節' }, to: { en: 'To verse', ja: '終わりの節' },
    nums: { en: 'Verse numbers', ja: '節番号を付ける' }, go: { en: 'Copy', ja: 'コピー' }, done: { en: 'Copied.', ja: 'コピーしました。' },
    out: { en: 'What will be copied', ja: 'コピーする内容' }, press: { en: 'The text is selected. Copy it with your keyboard or your phone.', ja: '本文を選択しました。キーボードまたは端末の操作でコピーしてください。' },
    none: { en: 'This Bible does not have these verses.', ja: 'この聖書には、この箇所がありません。' }
  };
  function L(k) { return WS.pick(C[k]); }
  function ids() { return Object.keys(WS.manifest.texts); }
  /* The text to start with: the one chosen last, or the Bible text in front on the screen. */
  function first() {
    var saved = WS.store.get('ws.copy.text', null), T = WS.manifest.texts;
    if (saved && T[saved]) return saved;
    var open = (WS.dock ? WS.dock.panels : []).filter(function (p) { return T[p.id] && p.api.isVisible; })[0];
    return open ? open.id : WS.own() || WS.ja();
  }
  /* one verse as plain text: a string, runs with readings [[base, reading]], or words { w: [{ t }] } */
  function plain(x) {
    if (typeof x === 'string') return x;
    if (Array.isArray(x)) return x.map(function (s) { return s[0]; }).join('');
    return x.w.map(function (w) { return w.t; }).join(' ').replace(/־ /g, '־');   /* no space after the Hebrew hyphen (maqaf) */
  }
  /* The verses a text really has in the range. Where it joins verses or numbers them differently, its own label ("1:13-14") counts. */
  function collect(id, a, b) {
    var out = [];
    for (var v = a; v <= b; v++) {
      var x = WS.verse(id, v); if (x == null) continue;
      var m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(WS.label(id, v)), own = m && +m[1] === state.ch;
      out.push({ lo: own ? +m[2] : v, hi: own ? +(m[3] || m[2]) : v, t: plain(x).trim() });
    }
    return out;
  }
  function compose(id, a, b, nums) {
    var got = collect(id, a, b), info = WS.textInfo(id); if (!got.length) return '';
    var tight = info.lang === 'ja' || info.lang === 'zh', lo = got[0].lo, hi = got[got.length - 1].hi;
    var body = got.map(function (x) { return (nums ? (x.hi > x.lo ? x.lo + '-' + x.hi : x.lo) + ' ' : '') + x.t; }).join(tight && !nums ? '' : ' ');
    var src = WS.manifest.sources.filter(function (s) { return s.id === info.source; })[0] || {};
    var credit = /^CC /.test(src.license || '') ? '\n' + src.credit + (src.license_url ? ' ' + src.license_url : '') : '';
    return WS.bookName() + ' ' + state.ch + ':' + lo + (hi > lo ? '-' + hi : '') + (WS.siteLang() === 'ja' ? '、' : ', ') + WS.textName(id) + '\n' +
      body + credit + '\n' + WS.verseUrl(state.v < a || state.v > b ? a : state.v);
  }
  function panel(el) {
    el.classList.add('copyv');
    var id = null, a = 1, b = 1, at = '';
    function follow() {   /* a verse picked in a text becomes the range; a range set here stays until then */
      var k = state.book + '.' + state.ch + '.' + (state.v || 1);
      if (k !== at) { at = k; a = b = state.v || 1; return true; }
      return false;
    }
    function options(sel, min) {
      var out = '';
      for (var v = min; v <= WS.lastVerse(); v++) out += '<option' + (v === sel ? ' selected' : '') + '>' + v + '</option>';
      return out;
    }
    function draw(msg) {
      var keep = el.contains(document.activeElement) ? document.activeElement.id : '', nums = WS.store.get('ws.copy.nums', true);
      var info = WS.textInfo(id), text = compose(id, a, b, nums);
      el.innerHTML = '<h2>' + esc(L('title') + ' · ' + WS.bookName() + ' ' + state.ch) + '</h2>' +
        '<label class="ows-field">' + esc(L('bible')) + '<select id="cvText" class="ows-select">' + ids().map(function (k) {
          return '<option value="' + k + '"' + (k === id ? ' selected' : '') + '>' + esc(WS.textName(k)) + '</option>'; }).join('') + '</select></label>' +
        '<div class="cv-range"><label class="ows-field">' + esc(L('from')) + '<select id="cvFrom" class="ows-select">' + options(a, 1) + '</select></label>' +
        '<label class="ows-field">' + esc(L('to')) + '<select id="cvTo" class="ows-select">' + options(b, a) + '</select></label></div>' +
        '<div class="cv-row"><label class="cv-nums"><input type="checkbox" id="cvNums"' + (nums ? ' checked' : '') + '> ' + esc(L('nums')) + '</label>' + (text ? '<button class="btn" id="cvGo" type="button">' + esc(L('go')) + '</button>' : '') + '</div>' +
        (text ? '<textarea id="cvOut" readonly rows="8" lang="' + info.lang + '" dir="' + (info.dir || (info.lang === 'hbo' ? 'rtl' : 'ltr')) + '" aria-label="' + esc(L('out')) + '">' + esc(text) + '</textarea>' : '<p>' + esc(L('none')) + '</p>') +
        '<p class="small" id="cvSay" role="status">' + esc(msg || '') + '</p>';
      var box = el.querySelector('#cvOut'), back = keep && document.getElementById(keep);
      if (box) box.style.height = Math.min(box.scrollHeight + 4, 560) + 'px';
      if (back) back.focus();
    }
    el.addEventListener('change', function (ev) {
      var n = ev.target;
      if (n.id === 'cvText') { id = n.value; WS.store.set('ws.copy.text', id); WS.load([id]).then(function () { draw(); }, function (e) { draw(WS.t('loadFail') + ' ' + (e && e.message || e)); }); return; }
      if (n.id === 'cvFrom') { a = +n.value; if (b < a) b = a; }
      else if (n.id === 'cvTo') b = +n.value;
      else if (n.id === 'cvNums') WS.store.set('ws.copy.nums', n.checked);
      else return;
      draw();
    });
    el.addEventListener('click', function (ev) {
      if (!ev.target.closest('#cvGo')) return;
      var box = el.querySelector('#cvOut'), say = function (k) { el.querySelector('#cvSay').textContent = L(k); };
      var byHand = function () {   /* no clipboard permission (an embedded or old browser): as the Reader does, then by hand */
        box.focus(); box.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* not there */ }
        say(ok ? 'done' : 'press');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function () { say('done'); }, byHand); else byHand();
    });
    return {
      texts: function () { id = id || first(); return [id]; },
      render: function () { follow(); draw(); },
      paint: function () { if (follow()) draw(); }
    };
  }
  WS.panel({ id: 'copyverses', component: 'copyverses', title: C.title, group: 'study', build: panel });
})();
