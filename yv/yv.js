/* YouVersion Platform for Open Scripture Systems: Bible text fetched at run time, shown unaltered, with its attribution.

   Rules (from the YouVersion Platform terms and each version's licence; the reasons are in the private research notes):
   - Run-time fetch only. Never write passage text to the repo, a JSON file, the built site, an offline pack, a PDF or
     a handout. The browser's own HTTP cache (the API sends Cache-Control) is the only copy.
   - Show the text as YouVersion sends it, with its notes. No alignment, interlinear, Strong's tags or re-cutting into
     Greek order. Our own Greek panel beside an unaltered YouVersion panel is fine.
   - No AI over this text: nothing under mts/ and no model, embedding or search pipeline may load this file.
   - Every passage carries its attribution (version.copyright, else promotional_content) as text, and a link to the
     version's youversion_deep_link with neutral words ("Read the full chapter"). No YouVersion or Bible App logos or
     names: the Platform terms do not allow their marks, business names included.
   - The app key is never in a public file. A page gets it, or a proxy that adds it, from YV.provider, which the
     delivery layer decided on the yv-oss-key card sets. The public site sets no provider, so nothing is fetched there.

   API: https://developers.youversion.com/guides/display-bible-html (GET /v1/bibles/{id} and
   /v1/bibles/{id}/passages/{USFM}, header X-YVP-App-Key, format=html, include_notes). */
(function (root) {
  'use strict';
  var API = 'https://api.youversion.com/v1';
  var PUBLISHER_LINKS = { 'Lockman': ['https://www.lockman.org/', 'Lockman.org'], 'Biblica': ['https://www.biblica.com/', 'Biblica'] };
  var YV = {
    /* async () => ({ base: 'https://api.youversion.com/v1' or a proxy, key: '<app key>' or null when the proxy adds it }) */
    provider: null,
    versions: null,  // set from versions.json: the only versions this site may show
    _meta: {}
  };

  function conn() {
    if (typeof YV.provider !== 'function') return Promise.reject(new Error('YouVersion is not connected on this page'));
    return Promise.resolve(YV.provider()).then(function (c) {
      if (!c || (!c.key && !c.base)) throw new Error('YouVersion is not connected on this page');
      return { base: (c.base || API).replace(/\/$/, ''), key: c.key || null };
    });
  }
  function allowed(id) {
    var ok = (YV.versions || []).some(function (v) { return String(v.id) === String(id); });
    if (!ok) throw new Error('version ' + id + ' is not approved for this site');
  }
  function get(path) {
    return conn().then(function (c) {
      var h = { Accept: 'application/json' };
      if (c.key) h['X-YVP-App-Key'] = c.key;
      return fetch(c.base + path, { headers: h, credentials: 'omit' });
    }).then(function (r) {
      if (!r.ok) throw new Error('YouVersion answered ' + r.status);
      return r.json();
    });
  }

  YV.version = function (id) {
    try { allowed(id); } catch (e) { return Promise.reject(e); }
    if (!YV._meta[id]) YV._meta[id] = get('/bibles/' + encodeURIComponent(id)).catch(function (e) { delete YV._meta[id]; throw e; });
    return YV._meta[id];
  };
  /* usfm: "JHN.3.16", "JHN.3.16-18" or "JHN.3" (a range across chapters is fetched chapter by chapter by the caller) */
  YV.passage = function (id, usfm) {
    try { allowed(id); } catch (e) { return Promise.reject(e); }
    if (!/^[1-3A-Z]{3}\.\d+(\.\d+(-\d+)?)?$/.test(usfm)) return Promise.reject(new Error('bad passage id ' + usfm));
    return get('/bibles/' + encodeURIComponent(id) + '/passages/' + encodeURIComponent(usfm) + '?format=html&include_notes=true&include_headings=true');
  };
  /* The attribution text a passage must carry. Throws when the version has none, so nothing shows without it. */
  YV.attribution = function (meta) {
    var t = ((meta && meta.copyright) || '').trim() || ((meta && meta.promotional_content) || '').trim();
    if (!t) throw new Error('no attribution for this version; the passage is not shown');
    return t;
  };
  /* Removes only what could run code (script, style, iframe, on* attributes, javascript: links); the text is untouched. */
  function clean(html) {
    var doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html'), box = doc.body.firstChild;
    box.querySelectorAll('script, style, iframe, object, embed, link, meta').forEach(function (n) { n.remove(); });
    box.querySelectorAll('*').forEach(function (n) {
      [].slice.call(n.attributes).forEach(function (a) {
        if (/^on/i.test(a.name) || (/^(href|src)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name);
      });
    });
    return box.innerHTML;
  }
  /* Draws one passage, unaltered, into el, with the attribution and a neutral link to the full chapter under it. */
  YV.render = function (el, id, usfm) {
    return Promise.all([YV.version(id), YV.passage(id, usfm)]).then(function (r) {
      var meta = r[0], p = r[1], att = YV.attribution(meta);
      el.setAttribute('data-yv-sdk', ''); el.setAttribute('data-slot', 'yv-bible-renderer');
      el.innerHTML = '';
      var ref = document.createElement('p'); ref.className = 'yv-ref'; ref.textContent = p.reference || usfm; el.appendChild(ref);
      var body = document.createElement('div'); body.className = 'yv-passage'; body.lang = meta.language_tag || ''; body.innerHTML = clean(p.content || ''); el.appendChild(body);
      var foot = document.createElement('p'); foot.className = 'yv-attribution'; foot.textContent = att; el.appendChild(foot);
      // A publisher whose licence asks for a clickable link to its site every time its text is shown (Lockman: "a
      // clickable link to LOCKMAN's web site home page" with the copyright notice; Biblica, once approved: a link with
      // the word "Biblica").
      var row = (YV.versions || []).filter(function (v) { return String(v.id) === String(id); })[0], pub = row && PUBLISHER_LINKS[row.licence];
      if (pub) {
        var pl = document.createElement('a'); pl.className = 'yv-publisher'; pl.href = pub[0]; pl.textContent = pub[1]; pl.rel = 'noopener';
        foot.appendChild(document.createTextNode(' ')); foot.appendChild(pl);
      }
      if (meta.youversion_deep_link) {
        var a = document.createElement('a'); a.className = 'yv-link'; a.href = meta.youversion_deep_link; a.textContent = 'Read the full chapter'; a.rel = 'noopener';  // never the YouVersion or Bible App name (Platform terms); Japanese: 章全体を読む
        foot.appendChild(document.createTextNode(' ')); foot.appendChild(a);
      }
      return { meta: meta, passage: p };
    });
  };
  /* YouVersion's reader stylesheet and its font (Untitled Serif, never self-hosted). The font sheet needs the key, so it
     is only loaded when the provider gives one directly. */
  YV.styles = function () {
    return conn().then(function (c) {
      var add = function (href) { if (document.querySelector('link[href="' + href + '"]')) return; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); };
      add('https://cdn.youversion.com/platform/1/bible.css');
      if (c.key) add(API + '/fonts/1/stylesheet?app_key=' + encodeURIComponent(c.key));
    });
  };
  root.YV = YV;
})(typeof window !== 'undefined' ? window : this);
