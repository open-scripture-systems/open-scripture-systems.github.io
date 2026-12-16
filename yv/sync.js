/* Optional "Sign in with YouVersion" for Open Scripture Systems (Kentaro, board card yv-signin, 2026-12-15: option B).
 *
 * What it does: a reader who chooses to sign in keeps their progress and settings (Gospelingo lessons, Open Word
 * workspace, reader options, language and text size) on every device. Nothing changes for anyone who does not sign in:
 * the site keeps working from local storage alone, as before.
 *
 * How: the YouVersion OAuth flow for a public client with PKCE (developers.youversion.com/sign-in-apis.md), scope
 * "openid" only, so no name, email or YouVersion data is asked for; the id_token is checked here (RS256 against the
 * published JWKS, issuer, audience, expiry, nonce). Progress goes to a small store keyed by the YouVersion user id
 * (workers/ows-sync/), only when SYNC_URL below is set; until then signing in only proves who the reader is.
 *
 * Behind a flag while it is new: the button shows only after a visit with ?signin=1 (?signin=0 turns it off again).
 * The app key is the OAuth client_id; it is read at run time from yv/config.js, which the deploy fills from the repo
 * secret, never from this file. No Bible text passes through here.
 */
(function () {
  'use strict';
  if (window.OWSSignin) return;

  var API = 'https://api.youversion.com';
  var ISSUER = API + '/auth/token';
  var JWKS_URL = API + '/.well-known/jwks.json';
  // The progress store (workers/ows-sync/worker.js). Empty until the Worker is deployed: then sign-in works and nothing syncs.
  var SYNC_URL = '';
  // The local storage keys that hold a reader's own progress and settings. Review and checking pages are left out.
  var SYNC_KEYS = ['ows-learn', 'ows-lang', 'ows-text', 'ww-state', 'reader-opts', 'reader-at', 'pw-psg', 'pc-psg'];
  var FLAG = 'ows-signin', SESSION = 'ows-yv-session', BASE = 'ows-yv-base', PENDING = 'ows-yv-pending';

  var WORDS = {
    en: { signin: 'Sign in with YouVersion to keep your progress on every device', optional: 'Optional. Everything works without an account.',
          signedin: 'Signed in with YouVersion. Your progress is kept with your account.', signout: 'Sign out', erase: 'Delete my saved progress',
          working: 'Finishing sign-in…', failed: 'Sign-in did not finish. Nothing was changed on this device.', back: 'Go back',
          notset: 'Sign-in is not set up on this copy of the site.', erased: 'Your saved progress was deleted from the store.' },
    ja: { signin: 'YouVersion でサインインすると、どの端末でも進み具合が続きます', optional: '任意です。アカウントなしでもすべて使えます。',
          signedin: 'YouVersion でサインインしています。進み具合はアカウントに保存されます。', signout: 'サインアウト', erase: '保存した進み具合を削除する',
          working: 'サインインを完了しています…', failed: 'サインインが完了しませんでした。この端末では何も変わっていません。', back: '戻る',
          notset: 'このサイトではサインインが設定されていません。', erased: '保存した進み具合を削除しました。' },
    es: { signin: 'Inicia sesión con YouVersion para conservar tu progreso en todos tus dispositivos', optional: 'Opcional. Todo funciona sin cuenta.',
          signedin: 'Sesión iniciada con YouVersion. Tu progreso se guarda con tu cuenta.', signout: 'Cerrar sesión', erase: 'Borrar mi progreso guardado',
          working: 'Terminando el inicio de sesión…', failed: 'El inicio de sesión no terminó. No se cambió nada en este dispositivo.', back: 'Volver',
          notset: 'El inicio de sesión no está configurado en esta copia del sitio.', erased: 'Se borró tu progreso guardado.' },
    zh: { signin: '使用 YouVersion 登录，在每台设备上保留你的进度', optional: '可选。不登录也可使用全部功能。',
          signedin: '已使用 YouVersion 登录。你的进度会保存在你的帐户中。', signout: '退出登录', erase: '删除我保存的进度',
          working: '正在完成登录…', failed: '登录未完成。此设备上没有任何更改。', back: '返回',
          notset: '此网站副本未设置登录。', erased: '已删除你保存的进度。' }
  };
  function t(k) { var l = (document.documentElement.lang || 'en').slice(0, 2); return (WORDS[l] || WORDS.en)[k]; }

  // The site root: the live site at /, the staging copy at /staging/. The callback addresses registered in the
  // YouVersion portal are <root>auth/ for both.
  function root() { return location.origin + (/^\/staging\//.test(location.pathname) ? '/staging/' : '/'); }
  function redirectUri() { return root() + 'auth/'; }

  function store(k, v) { try { if (v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { /* private mode: nothing kept */ } }
  function read(k) { try { var s = localStorage.getItem(k); return s && s.charAt(0) === '{' ? JSON.parse(s) : s; } catch (e) { return null; } }

  function enabled() {
    try {
      var q = new URLSearchParams(location.search).get('signin');
      if (q === '1') localStorage.setItem(FLAG, '1');
      if (q === '0') localStorage.removeItem(FLAG);
      return localStorage.getItem(FLAG) === '1';
    } catch (e) { return false; }
  }

  function b64url(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function random(n) { return b64url(crypto.getRandomValues(new Uint8Array(n))); }

  // The app key (OAuth client_id) from yv/config.js, which the deploy fills; loaded only when it is needed.
  function appKey() {
    function have() { try { return window.YV && window.YV.provider && window.YV.provider().key; } catch (e) { return null; } }
    if (have()) return Promise.resolve(have());
    window.YV = window.YV || {};
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = root() + 'yv/config.js';
      s.onload = function () { var k = have(); if (k) ok(k); else no(new Error('notset')); };
      s.onerror = function () { no(new Error('notset')); };
      document.head.appendChild(s);
    });
  }

  // OpenID Connect id_token check (sign-in-apis.md, "Validate the ID token").
  function verifyIdToken(jwt, clientId, nonce) {
    var parts = (jwt || '').split('.');
    if (parts.length !== 3) return Promise.reject(new Error('token'));
    var head = JSON.parse(new TextDecoder().decode(unb64url(parts[0])));
    var claims = JSON.parse(new TextDecoder().decode(unb64url(parts[1])));
    if (head.alg !== 'RS256') return Promise.reject(new Error('alg'));
    return fetch(JWKS_URL).then(function (r) { if (!r.ok) throw new Error('jwks'); return r.json(); }).then(function (set) {
      var jwk = (set.keys || []).filter(function (k) { return k.kid === head.kid; })[0];
      if (!jwk) throw new Error('kid');
      return crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    }).then(function (key) {
      return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64url(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
    }).then(function (good) {
      var aud = [].concat(claims.aud || []), now = Date.now() / 1000;
      if (!good) throw new Error('signature');
      if (claims.iss !== ISSUER) throw new Error('issuer');
      if (aud.indexOf(clientId) < 0 || (aud.length > 1 && claims.azp && claims.azp !== clientId)) throw new Error('audience');
      if (!(claims.exp > now - 60)) throw new Error('expired');
      if (nonce !== undefined && claims.nonce !== nonce) throw new Error('nonce');
      return claims;
    });
  }

  function start() {
    return appKey().then(function (clientId) {
      var verifier = random(32), state = random(16), nonce = random(16);
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (hash) {
        sessionStorage.setItem(PENDING, JSON.stringify({ verifier: verifier, state: state, nonce: nonce, back: location.href }));
        location.assign(API + '/auth/authorize?' + new URLSearchParams({
          response_type: 'code', client_id: clientId, redirect_uri: redirectUri(), scope: 'openid',
          nonce: nonce, state: state, code_challenge: b64url(hash), code_challenge_method: 'S256'
        }));
      });
    });
  }

  function tokenRequest(body) {
    return fetch(API + '/auth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) })
      .then(function (r) { if (!r.ok) throw new Error('token ' + r.status); return r.json(); });
  }

  // The page at <root>auth/ is loaded twice (sign-in-apis.md, "Copy-paste callback handler"): first with state only,
  // which is replayed to /auth/callback as a top-level navigation; then with code and state, which is exchanged.
  function callback(say) {
    var p = new URLSearchParams(location.search), pend = null;
    try { pend = JSON.parse(sessionStorage.getItem(PENDING) || 'null'); } catch (e) { pend = null; }
    if (!pend || !p.get('state') || p.get('state') !== pend.state) return Promise.reject(new Error('state'));
    if (p.get('error')) return Promise.reject(new Error(p.get('error')));
    if (!p.get('code')) { location.assign(API + '/auth/callback?state=' + encodeURIComponent(pend.state)); return Promise.resolve('replay'); }
    say(t('working'));
    return appKey().then(function (clientId) {
      return tokenRequest({ grant_type: 'authorization_code', code: p.get('code'), redirect_uri: redirectUri(), client_id: clientId, code_verifier: pend.verifier })
        .then(function (tok) {
          return verifyIdToken(tok.id_token, clientId, pend.nonce).then(function (claims) {
            store(SESSION, { sub: claims.sub || claims.yvp_id, id_token: tok.id_token, exp: claims.exp, refresh_token: tok.refresh_token || '' });
            sessionStorage.removeItem(PENDING);
            return sync().catch(function () { /* progress stays local; the next visit tries again */ });
          });
        });
    }).then(function () {
      var back = pend.back && pend.back.indexOf(root()) === 0 && pend.back.indexOf(root() + 'auth/') !== 0 ? pend.back : root();
      location.replace(back);
      return 'done';
    });
  }

  // A fresh id_token for the store, by refresh token when the old one has expired.
  function idToken() {
    var s = read(SESSION);
    if (!s || !s.id_token) return Promise.reject(new Error('signed out'));
    if (s.exp > Date.now() / 1000 + 60) return Promise.resolve(s.id_token);
    if (!s.refresh_token) return Promise.reject(new Error('expired'));
    return appKey().then(function (clientId) {
      return tokenRequest({ grant_type: 'refresh_token', refresh_token: s.refresh_token, client_id: clientId }).then(function (tok) {
        return verifyIdToken(tok.id_token, clientId).then(function (claims) {
          store(SESSION, { sub: s.sub, id_token: tok.id_token, exp: claims.exp, refresh_token: tok.refresh_token || s.refresh_token });
          return tok.id_token;
        });
      });
    });
  }

  function localState() { var out = {}; SYNC_KEYS.forEach(function (k) { try { var v = localStorage.getItem(k); if (v !== null) out[k] = v; } catch (e) { /* none */ } }); return out; }

  // Three-way merge per key: base is what this device last agreed with the store. A key this device has not changed
  // since then takes the stored value; a key changed here keeps the local value (it is the newer edit).
  function merge(local, base, remote) {
    var out = {}, k;
    for (k in local) out[k] = local[k];
    for (k in remote) {
      if (!(k in local) || local[k] === base[k]) out[k] = remote[k];
    }
    return out;
  }

  function sync() {
    if (!SYNC_URL) return Promise.resolve('no store');
    return idToken().then(function (jwt) {
      var auth = { Authorization: 'Bearer ' + jwt };
      return fetch(SYNC_URL + '/v1/state', { headers: auth }).then(function (r) {
        if (r.status === 404) return { keys: {} };
        if (!r.ok) throw new Error('store ' + r.status);
        return r.json();
      }).then(function (remote) {
        var local = localState(), merged = merge(local, read(BASE) || {}, (remote && remote.keys) || {});
        Object.keys(merged).forEach(function (k) { if (local[k] !== merged[k]) { try { localStorage.setItem(k, merged[k]); } catch (e) { /* full */ } } });
        if (JSON.stringify(merged) === JSON.stringify((remote && remote.keys) || {})) { store(BASE, merged); return 'same'; }
        return fetch(SYNC_URL + '/v1/state', { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, auth), body: JSON.stringify({ v: 1, keys: merged }), keepalive: true })
          .then(function (r) { if (!r.ok) throw new Error('store ' + r.status); store(BASE, merged); return 'saved'; });
      });
    });
  }

  function signOut() { store(SESSION); store(BASE); }
  function erase() {
    return idToken().then(function (jwt) {
      return SYNC_URL ? fetch(SYNC_URL + '/v1/state', { method: 'DELETE', headers: { Authorization: 'Bearer ' + jwt } }) : null;
    }).then(function () { signOut(); });
  }

  // The sign-in line: the button for a reader who is signed out, the state and two plain choices for one who is in.
  function draw() {
    // Under the site header, so a reader who turned the trial on finds it at once (Kentaro, 2026-12-16: "I dont see the
    // sign in button", it was the last line of a long page); a page without the header keeps it in the footer.
    var bar = document.querySelector('.a2bar'), foot = bar || document.querySelector('.ows-foot-legal');
    if (!foot || !enabled() || /\/auth\/$/.test(location.pathname)) return;
    var box = document.createElement('div'); box.className = 'ows-signin';
    function paint(note) {
      var s = read(SESSION);
      box.innerHTML = '';
      if (s && s.sub) {
        var p = document.createElement('p'); p.className = 'a2foot'; p.textContent = note || t('signedin'); box.appendChild(p);
        [['signout', function () { signOut(); paint(); }], ['erase', function () { erase().then(function () { paint(t('erased')); }, function () { paint(t('failed')); }); }]].forEach(function (a) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'ows-btn'; b.textContent = t(a[0]); b.onclick = a[1]; box.appendChild(b);
        });
      } else {
        var go = document.createElement('button'); go.type = 'button'; go.className = 'ows-btn ows-btn-main'; go.textContent = t('signin');
        go.onclick = function () { start().catch(function (e) { paint(e.message === 'notset' ? t('notset') : t('failed')); }); };
        var q = document.createElement('p'); q.className = 'a2foot'; q.textContent = note || t('optional');
        box.appendChild(go); box.appendChild(q);
      }
    }
    paint();
    if (bar) { box.style.cssText = 'max-width:46rem;margin:12px auto;padding:0 16px'; bar.parentNode.insertBefore(box, bar.nextSibling); }
    else foot.appendChild(box);
    if (read(SESSION)) {
      sync().catch(function () { /* stays local */ });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') sync().catch(function () { /* next time */ }); });
    }
  }

  window.OWSSignin = { start: start, callback: callback, sync: sync, signOut: signOut, enabled: enabled, _merge: merge, _verify: verifyIdToken, redirectUri: redirectUri, SYNC_KEYS: SYNC_KEYS };

  function run() {
    if (/\/auth\/$/.test(location.pathname)) {
      var msg = document.getElementById('authmsg');
      var say = function (s) { if (msg) msg.textContent = s; };
      callback(say).catch(function (e) {
        sessionStorage.removeItem(PENDING);
        say(e.message === 'notset' ? t('notset') : t('failed'));
        var a = document.getElementById('authback'); if (a) { a.hidden = false; a.textContent = t('back'); }
      });
      return;
    }
    draw();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
