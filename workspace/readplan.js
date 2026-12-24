/* Reading plan for a class: a teacher lists chapters (with dates if wanted), shares the plan as a file or a link,
 * and each student ticks off what they have read. Clicking a reading opens that chapter.
 *
 * Three year-long plans come ready (plans.json, from LyteWord's public collection, CC0; scripts/import_reading_plans.py): pick
 * one and a first day, and it becomes a plan like any other, with a date on the first reading of each day.
 *
 * A plan is plain data: a title and readings ({ d: optional date text, b: book code, c: chapter, v and w: first and last
 * verse when a reading is part of a chapter }). Plans and ticks
 * are kept on this device only (ws.plans, ws.plan.done.<id>). A shared link carries the plan after #plan=, which
 * browsers do not send to the server. Nothing is collected; a teacher does not see who read what.
 */
(function () {
  var state = WS.state, esc = WS.esc;
  function L(x) { return WS.pick(x); }
  var S = {
    title: { en: 'Reading plan', ja: '通読計画' },
    none: { en: 'No plan yet. Start a ready one here, or write one or open a plan file below.', ja: 'まだ計画がありません。ここで用意された計画を始めるか、下で作るか、計画のファイルを開いてください。' },
    ready: { en: 'Start a ready plan', ja: '用意された計画を始める' }, rday: { en: 'First day', ja: '始める日' }, start: { en: 'Start', ja: '始める' },
    y1: { en: 'The Bible in a year, from Genesis to Revelation', ja: '一年で聖書通読：創世記から黙示録まで順番に' },
    y2: { en: 'The Bible in a year, in the order of events', ja: '一年で聖書通読：出来事の順に' },
    y3: { en: 'M\'Cheyne\'s plan (1842): four readings a day, the New Testament and Psalms twice', ja: 'マクチェインの通読計画（1842年）：一日四か所、新約と詩篇は二回' },
    ysrc: { en: 'Plans: LyteWord, public domain (CC0).', ja: '計画：LyteWord（CC0、パブリックドメイン）。' },
    today: { en: 'The next day to read', ja: '次に読む日' }, every: { en: 'All readings', ja: 'すべての箇所' },
    pick: { en: 'Plan', ja: '計画' }, read: { en: 'read', ja: '読了' }, of: { en: 'of', ja: '／' },
    next: { en: 'Next reading', ja: '次に読む箇所' }, all: { en: 'All read. Well done.', ja: 'すべて読み終えました。' },
    teach: { en: 'For teachers: write and share a plan', ja: '先生向け：計画を作る・共有する' },
    newPlan: { en: 'New plan', ja: '新しい計画' }, edit: { en: 'Edit', ja: '編集' }, del: { en: 'Delete this plan', ja: 'この計画を削除' },
    saveFile: { en: 'Save as a file', ja: 'ファイルに保存' }, link: { en: 'Copy a link to this plan', ja: 'この計画のリンクをコピー' },
    load: { en: 'Open a plan file', ja: '計画のファイルを開く' },
    pTitle: { en: 'Title', ja: '題' },
    pLines: { en: 'One reading per line: an optional date, then a book and chapter. A range like "John 1-3" becomes three readings.',
      ja: '一行に一つ：日付（任意）、書名と章。「ヨハネ 1-3」のような範囲は三つに分かれます。' },
    pEx: { en: '2026-12-01 John 1\n2026-12-02 John 2-3\nRomans 8', ja: '2026-12-01 ヨハネ 1\n2026-12-02 ヨハネ 2-3\nローマ 8' },
    save: { en: 'Save', ja: '保存' }, cancel: { en: 'Cancel', ja: 'やめる' },
    bad: { en: 'Not understood:', ja: '読み取れない行：' }, empty: { en: 'Give the plan a title and at least one reading.', ja: '題と、一つ以上の箇所を入れてください。' },
    added: { en: 'Plan added: ', ja: '計画を追加しました：' }, badLink: { en: 'This file or link is not a reading plan this workspace can read.', ja: 'このファイルやリンクは、ここで読める通読計画ではありません。' },
    linkDone: { en: 'Link copied. Anyone who opens it gets this plan on their own device. Nothing is sent to this site.', ja: 'リンクをコピーしました。開いた人の端末に、この計画が入ります。このサイトには何も送られません。' },
    linkShow: { en: 'Copy this link:', ja: 'このリンクをコピーしてください：' }, tooLong: { en: 'This plan is too long for a link. Save it as a file instead.', ja: 'この計画はリンクには長すぎます。ファイルに保存して渡してください。' },
    sure: { en: 'Delete this plan and its ticks on this device?', ja: 'この計画と、この端末の読了の印を削除しますか。' },
    tick: { en: 'Mark as read', ja: '読了にする' }
  };

  function plans() {   /* a damaged entry is passed over, not a page that stops */
    var m = WS.store.get('ws.plans', {}), o = {};
    Object.keys(m).forEach(function (k) { if (m[k] && Array.isArray(m[k].items)) o[k] = m[k]; });
    return o;
  }
  function setPlans(m) { WS.store.set('ws.plans', m); }
  function cur() { var id = WS.store.get('ws.plan.cur', ''), p = plans(); return p[id] ? id : Object.keys(p)[0] || ''; }
  function done(id) { return WS.store.get('ws.plan.done.' + id, {}); }

  /* A plan from outside is rebuilt from checked fields only. Books must exist in this build's manifest. */
  function clean(raw) {
    var books = (WS.manifest || {}).books || {};
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) return null;
    var title = typeof raw.title === 'string' ? raw.title.slice(0, 120) : '';
    var items = raw.items.slice(0, 2000).map(function (x) {
      if (!x || typeof x.b !== 'string' || !books[x.b]) return null;
      var c = +x.c; if (!(c >= 1 && c <= books[x.b].chapters)) return null;
      var o = { d: typeof x.d === 'string' ? x.d.slice(0, 20) : '', b: x.b, c: c }, last = books[x.b].verses[c];
      if (+x.v >= 1 && +x.v <= last) { o.v = +x.v; o.w = Math.max(o.v, Math.min(+x.w || o.v, last)); }
      return o;
    }).filter(Boolean);
    return title && items.length ? { title: title, items: items } : null;
  }
  function add(p) {
    var m = plans(), same = JSON.stringify(p), id = Object.keys(m).filter(function (k) { return JSON.stringify(m[k]) === same; })[0];
    if (!id) { id = 'plan-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); m[id] = p; setPlans(m); }
    WS.store.set('ws.plan.cur', id); return id;
  }
  /* Lines like "2026-12-01 ヨハネ 2-3" into readings; a promise of { items, bad } */
  function parseLines(text) {
    var lines = text.split(/\n/).filter(function (raw) { return raw.trim(); });
    return Promise.all(lines.map(function (raw) {
      var line = raw.normalize('NFKC').trim();
      var dm = line.match(/^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2})\s+(.*)$/), d = dm ? dm[1] : '', rest = dm ? dm[2] : line;
      var rm = rest.match(/^(.*?\D)\s*(\d+)\s*[-\u2013~〜ー]\s*(\d+)\s*章?$/);
      if (rm && /\d\s*[:.章]\s*$/.test(rm[1])) rm = null;   /* John 3:16-18 is verses, not chapters */
      if (/^[\d\s:.\-]*$/.test(rest)) return null;           /* a number with no book */
      return WS.readRef(rm ? rm[1] + rm[2] : rest).then(function (r) {
        if (!r || !r.book) return null;
        var vm = /\d\s*:\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(rest);   /* part of a chapter, as this panel writes it: Luke 1:1-38 */
        if (vm && !rm) return [{ d: d, b: r.book, c: r.ch, v: +vm[1], w: +(vm[2] || vm[1]) }];
        var to = rm ? Math.min(+rm[3], WS.manifest.books[r.book].chapters) : r.ch, items = [];
        for (var c = r.ch; c <= to; c++) items.push({ d: c === r.ch ? d : '', b: r.book, c: c });
        return items.length ? items : null;
      });
    })).then(function (got) {
      return { items: [].concat.apply([], got.filter(Boolean)), bad: lines.filter(function (raw, i) { return !got[i]; }) };
    });
  }
  function place(x, brief) { return WS.bookName(x.b, brief) + ' ' + x.c + (x.v ? ':' + x.v + (x.w > x.v ? '-' + x.w : '') : ''); }
  function toLines(p) { return p.items.map(function (x) { return (x.d ? x.d + ' ' : '') + place(x, true); }).join('\n'); }

  /* ---------- ready plans: one line a day, "Gen.1-3 Luk.1:1-38" ---------- */
  var READY = [['canonical', 'y1'], ['chronological', 'y2'], ['m-cheyne', 'y3']], job = null;
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ready(name, from) {
    if (!job) job = fetch('plans.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    job.catch(function () { job = null; });
    return job.then(function (all) {
      var p = from.split('-').map(Number), items = [];
      all.plans[name].forEach(function (line, n) {
        var first = true, d = iso(new Date(p[0], p[1] - 1, p[2] + n));
        line.split(' ').forEach(function (s) {
          var m = /^(\w+)\.(\d+)(?::(\d+))?(?:-(\d+))?$/.exec(s), x = { d: '', b: m[1], c: +m[2] };
          if (m[3]) { x.v = +m[3]; x.w = +(m[4] || m[3]); }
          for (var c = +m[2]; c <= (m[3] ? +m[2] : +(m[4] || m[2])); c++) { items.push(Object.assign({}, x, { c: c, d: first ? d : '' })); first = false; }
        });
      });
      return clean({ title: L(S[READY.filter(function (r) { return r[0] === name; })[0][1]]), items: items });
    });
  }

  /* A link that carries a plan: kept until the workspace has started, then the panel opens. */
  var fromLink = null;
  (function () {
    var m = location.hash.match(/(?:^#|&)plan=([A-Za-z0-9_-]+)/);
    if (!m) return;
    fromLink = m[1];
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file: page */ }
    var wait = setInterval(function () {
      if (!WS.dock || !WS.manifest) return;
      clearInterval(wait);
      var p = WS.ensurePanel('readplan'); if (p) p.api.setActive();
    }, 100);
    setTimeout(function () { clearInterval(wait); }, 15000);
  })();

  function plan(el) {
    el.classList.add('rplan');
    var mode = 'run', editId = null, notice = '';
    if (fromLink) {
      var p0 = null;
      try { p0 = clean(WS.guideStudies.unpack(fromLink)); } catch (e) { p0 = null; }
      notice = p0 ? L(S.added) + p0.title : L(S.badLink);
      if (p0) add(p0);
      fromLink = null;
    }
    function say(msg) { var s = el.querySelector('#rsay'); if (s) s.textContent = msg; }
    function download(name, text) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      a.download = name; document.body.appendChild(a); a.click(); a.remove();
    }
    el.addEventListener('change', function (ev) {
      if (ev.target.id === 'rpick') { WS.store.set('ws.plan.cur', ev.target.value); draw(); }
      else if (ev.target.id === 'rfile') {
        var f = ev.target.files[0]; ev.target.value = '';
        if (!f || f.size > 500000) return say(L(S.badLink));
        f.text().then(function (t) { var p = clean(JSON.parse(t)); if (!p) throw new Error('bad'); add(p); draw(); say(L(S.added) + p.title); })
          .catch(function () { say(L(S.badLink)); });
      } else if (ev.target.dataset.tick) {
        var id = cur(), d = done(id); d[ev.target.dataset.tick] = ev.target.checked; WS.store.set('ws.plan.done.' + id, d); draw();
      }
    });
    el.addEventListener('toggle', function (ev) {
      if (!ev.target.matches || !ev.target.matches('[data-every]') || !ev.target.open || ev.target.querySelector('.rlist')) return;
      var id = cur(), d = done(id);
      ev.target.querySelector('.rall').innerHTML = '<ul class="rlist">' + plans()[id].items.map(function (x, i) { return row(x, i, d); }).join('') + '</ul>';
    }, true);
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-r]'); if (!b) return;
      var k = b.dataset.r, id = cur(), p = plans()[id];
      if (k === 'go') { WS.go(b.dataset.b, +b.dataset.c, +b.dataset.v || 1); return; }
      if (k === 'start') {
        var from = el.querySelector('#rfrom').value; if (!from) return el.querySelector('#rfrom').focus();
        ready(el.querySelector('#rready').value, from).then(function (np) { add(np); draw(); say(L(S.added) + np.title); el.querySelector('#rpick').focus(); })
          .catch(function (e) { say(WS.t('loadFail') + ' ' + (e && e.message || e)); });
        return;
      }
      if (k === 'new') { mode = 'edit'; editId = null; drawEdit({ title: '', items: [] }); return; }
      if (k === 'edit') { mode = 'edit'; editId = id; drawEdit(p); return; }
      if (k === 'cancel') { mode = 'run'; draw(); return; }
      if (k === 'save') {
        var title = el.querySelector('#rtitle').value.trim().slice(0, 120);
        parseLines(el.querySelector('#rlines').value).then(function (parsed) {
          if (parsed.bad.length) return say(L(S.bad) + ' ' + parsed.bad.slice(0, 3).join(' / '));
          if (!title || !parsed.items.length) return say(L(S.empty));
          var np = { title: title, items: parsed.items };
          if (editId) { var m = plans(); m[editId] = np; setPlans(m); WS.store.set('ws.plan.cur', editId); } else add(np);
          mode = 'run'; draw();
        }).catch(function (e) { say(WS.t('loadFail') + ' ' + (e && e.message || e)); });
        return;
      }
      if (k === 'del') { if (!window.confirm(L(S.sure))) return; var m2 = plans(); delete m2[id]; setPlans(m2); WS.store.drop('ws.plan.done.' + id); WS.store.drop('ws.plan.cur'); draw(); return; }
      if (k === 'file') { download('reading-plan.json', JSON.stringify({ kind: 'ows-plan', v: 1, title: p.title, items: p.items }, null, 1)); return; }
      if (k === 'loadf') { el.querySelector('#rfile').click(); return; }
      if (k === 'link') {
        var url = location.origin + location.pathname + location.search + '#plan=' + WS.guideStudies.pack({ kind: 'ows-plan', v: 1, title: p.title, items: p.items });
        if (url.length > 7000) return say(L(S.tooLong));
        var shown = function () { say(L(S.linkShow)); var box = el.querySelector('#rlink'); box.hidden = false; box.value = url; box.select(); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { say(L(S.linkDone)); }, shown); else shown();
      }
    });
    function starter(open) {
      return '<details class="gready"' + (open ? ' open' : '') + '><summary>' + esc(L(S.ready)) + '</summary>' +
        '<label class="ows-field">' + esc(L(S.pick)) + '<select id="rready" class="ows-select">' + READY.map(function (r) { return '<option value="' + r[0] + '">' + esc(L(S[r[1]])) + '</option>'; }).join('') + '</select></label>' +
        '<label class="ows-field">' + esc(L(S.rday)) + '<input type="date" id="rfrom" class="ows-input" value="' + iso(new Date()) + '" required></label>' +
        '<div class="grow"><button class="btn" data-r="start">' + esc(L(S.start)) + '</button></div><p class="small">' + esc(L(S.ysrc)) + '</p></details>';
    }
    function row(x, i, d) {
      return '<li' + (d[i] ? ' class="rdone"' : '') + '><input type="checkbox" data-tick="' + i + '"' + (d[i] ? ' checked' : '') + ' aria-label="' + esc(L(S.tick) + WS.colon() + place(x)) + '">' +
        (x.d ? '<span class="small">' + esc(x.d) + '</span> ' : '') +
        '<button class="rgo" data-r="go" data-b="' + esc(x.b) + '" data-c="' + x.c + '"' + (x.v ? ' data-v="' + x.v + '"' : '') + '>' + esc(place(x)) + '</button></li>';
    }
    /* the readings of the day that holds reading i: from the date before it to the next date */
    function dayOf(items, i) {
      var a = i, b = i + 1;
      while (a > 0 && !items[a].d) a--;
      while (b < items.length && !items[b].d) b++;
      return [a, b];
    }
    function teach(id) {
      return '<details class="gteach"><summary>' + esc(L(S.teach)) + '</summary><div class="grow">' +
        '<button class="btn" data-r="new">' + esc(L(S.newPlan)) + '</button>' +
        (id ? '<button class="btn" data-r="edit">' + esc(L(S.edit)) + '</button><button class="btn" data-r="file">' + esc(L(S.saveFile)) + '</button>' +
          '<button class="btn" data-r="link">' + esc(L(S.link)) + '</button><button class="btn" data-r="del">' + esc(L(S.del)) + '</button>' : '') +
        '<button class="btn" data-r="loadf">' + esc(L(S.load)) + '</button><input type="file" id="rfile" accept=".json,application/json" hidden></div>' +
        '<textarea id="rlink" class="glink" readonly hidden aria-label="' + esc(L(S.link)) + '"></textarea></details>';
    }
    function draw() {
      if (mode === 'edit') return;
      var id = cur(), all = plans(), p = all[id];
      if (!p) { el.innerHTML = '<h2>' + esc(L(S.title)) + '</h2><p class="small">' + esc(L(S.none)) + '</p>' + starter(true) + teach('') + '<p id="rsay" class="small" role="status" aria-live="polite"></p>'; if (notice) { say(notice); notice = ''; } return; }
      var d = done(id), n = p.items.filter(function (x, i) { return d[i]; }).length, nextI = p.items.findIndex(function (x, i) { return !d[i]; });
      var x1 = p.items[nextI], day = x1 && p.items.length > 60 ? dayOf(p.items, nextI) : null, box = el.querySelector('[data-every]'), openAll = !!box && box.open;
      var focus = el.contains(document.activeElement) && document.activeElement.dataset.tick;
      var list = function (from, to) { return '<ul class="rlist">' + p.items.slice(from, to).map(function (x, i) { return row(x, from + i, d); }).join('') + '</ul>'; };
      el.innerHTML = '<h2>' + esc(L(S.title)) + '</h2>' +
        '<label class="gpick"><span class="small">' + esc(L(S.pick)) + '</span> <select id="rpick">' + Object.keys(all).map(function (k) {
          return '<option value="' + esc(k) + '"' + (k === id ? ' selected' : '') + '>' + esc(all[k].title) + '</option>'; }).join('') + '</select></label>' +
        '<p class="small">' + n + ' ' + esc(L(S.of)) + ' ' + p.items.length + ' ' + esc(L(S.read)) + '</p>' +
        '<progress max="' + p.items.length + '" value="' + n + '" aria-label="' + esc(L(S.read)) + '"></progress>' +
        (nextI < 0 ? '<p>' + esc(L(S.all)) + '</p>' : day ? '<h3>' + esc(L(S.today)) + '</h3>' + list(day[0], day[1]) : '<p><b>' + esc(L(S.next)) + WS.colon() + '</b>' +
          '<button class="btn" data-r="go" data-b="' + esc(x1.b) + '" data-c="' + x1.c + '"' + (x1.v ? ' data-v="' + x1.v + '"' : '') + '>' + esc(place(x1)) + '</button></p>') +
        /* a year has more than a thousand readings: the full list is drawn when it is asked for */
        (p.items.length > 60 ? '<details class="gready" data-every' + (openAll ? ' open' : '') + '><summary>' + esc(L(S.every)) + '</summary><div class="rall">' + (openAll ? list(0) : '') + '</div></details>' : list(0)) +
        starter(false) + teach(id) + '<p id="rsay" class="small" role="status" aria-live="polite"></p>';
      var back = focus && el.querySelector('[data-tick="' + focus + '"]');
      if (back) back.focus(); else if (focus) { var nx = el.querySelector('[data-tick]'); if (nx) nx.focus(); }   /* the day is done: on to the next one */
      if (notice) { say(notice); notice = ''; }
    }
    function drawEdit(p) {
      el.innerHTML = '<h2>' + esc(L(editId ? S.edit : S.newPlan)) + '</h2>' +
        '<label class="gfield">' + esc(L(S.pTitle)) + '<input id="rtitle" value="' + esc(p.title) + '"></label>' +
        '<label class="gfield">' + esc(L(S.pLines)) + '<textarea id="rlines" rows="10" placeholder="' + esc(L(S.pEx)) + '">' + esc(p.items.length ? toLines(p) : '') + '</textarea></label>' +
        '<div class="grow"><button class="btn" data-r="save">' + esc(L(S.save)) + '</button><button class="btn" data-r="cancel">' + esc(L(S.cancel)) + '</button></div>' +
        '<p id="rsay" class="small" role="status" aria-live="polite"></p>';
    }
    return { render: draw };
  }
  WS.panel({ id: 'readplan', component: 'readplan', title: { en: 'Reading plan', ja: '通読計画' }, group: 'study', build: plan });
})();
