/* Optional "Sign in with YouVersion" for Open Scripture Systems (Kentaro, board card yv-signin, 2026-12-15: option B).
 *
 * What it does: a reader who chooses to sign in keeps their progress and settings (Gospelingo lessons, Open Word
 * workspace, reader options, language and text size) on every device. Nothing changes for anyone who does not sign in:
 * the site keeps working from local storage alone, as before.
 *
 * How: the YouVersion OAuth flow for a public client with PKCE (developers.youversion.com/sign-in-apis.md), scope
 * "openid" only, so no name, email or YouVersion data is asked for; the id_token's claims are checked here (issuer,
 * audience, expiry, nonce); its signature is checked by the progress store, not in the browser. Progress goes to a small store keyed by the YouVersion user id
 * (workers/ows-sync/), only when SYNC_URL below is set; until then signing in only proves who the reader is.
 *
 * On for every visitor since Kentaro's yes on 2026-12-23 (board card oss-site-19).
 * The app key is the OAuth client_id; it is read at run time from yv/config.js, which the deploy fills from the repo
 * secret, never from this file. No Bible text passes through here.
 */
(function () {
  'use strict';
  if (window.OWSSignin) return;

  var API = 'https://api.youversion.com';
  var ISSUER = API + '/auth/token';
  // The progress store (workers/ows-sync/worker.js). Empty until the Worker is deployed: then sign-in works and nothing syncs.
  var SYNC_URL = 'https://ows-sync.open-scripture-systems.workers.dev';
  // The local storage keys that hold a reader's own progress and settings. Review and checking pages are left out.
  var SYNC_KEYS = ['ows-learn', 'ows-lang', 'ows-text', 'ww-state', 'reader-opts', 'reader-at', 'pw-psg', 'pc-psg'];
  var SAVED = 'ows-yv-saved', SAVEERR = 'ows-yv-saveerr', SESSION = 'ows-yv-session', BASE = 'ows-yv-base', PENDING = 'ows-yv-pending';

  var WORDS = {
    en: { signin: 'Sign in with YouVersion to keep your progress on every device', nav: 'Sign in', navin: 'Signed in',
          signedin: 'Signed in with YouVersion. Your progress is kept with your account.', signout: 'Sign out', erase: 'Delete my saved progress',
          working: 'Finishing sign-in…', failed: 'Sign-in did not finish. Nothing was changed on this device.', back: 'Go back',
          notset: 'Sign-in is not set up on this copy of the site.', erased: 'Your saved progress was deleted from the store.',
          what: "What is saved", off: "You are signed in. Saving across devices is not turned on yet, so your progress stays on this device for now.", on: "You are signed in. Your progress is saved to your account.", last: "Last saved: ", pre: "Saving across devices is not turned on yet. Signing in today works, but nothing is saved to your account until it is.", h: "Sign in to keep your progress", lede: "Signing in is optional. Everything on this site works without an account. Sign in only if you want your progress and settings on more than one device.", savedh: "What is saved", s1: "Your Gospelingo lessons: your choices, what you have finished, what is due for review, and the notes you write in them", s2: "The word you left open in the Word Wheel", gone: "Your saved progress was deleted on another device, so this device was signed out. It still has its own copy.", s3: "Your Interlinear Reader settings, and the chapter or passage you were reading in the reading tools", s4: "Your language and text size", noth: "What is not saved", n1: "Your name, email or anything else from your YouVersion account. We ask YouVersion for an ID only.", n2: "Bible text, or what you read in YouVersion", n3: "Anything for ads or tracking", dele: "You can sign out or delete what is saved at any time, from the \"Signed in\" menu at the top of every page.", go: "Continue to YouVersion", goback: "Go back without signing in",
          again: "You are signed in, but saving stopped because the sign-in ran out. Sign out and sign in again to keep saving. Your progress is safe on this device.", later: "Saving did not go through just now. Your progress is safe on this device and is saved on your next visit.", whereh: "Where it is saved", where: "In a small database that Open Scripture Systems runs on Cloudflare, under your YouVersion ID and nothing else. YouVersion does not keep it. Delete my saved progress removes it.", note: "Optional: sign in with YouVersion, and your progress is also saved under your YouVersion ID, so it follows you to your other devices. Without signing in, nothing changes." },
    ja: { signin: 'YouVersion でサインインすると、どの端末でも進み具合が続きます', nav: 'サインイン', navin: 'サインイン済み',
          signedin: 'YouVersion でサインインしています。進み具合はアカウントに保存されます。', signout: 'サインアウト', erase: '保存した進み具合を削除する',
          working: 'サインインを完了しています…', failed: 'サインインが完了しませんでした。この端末では何も変わっていません。', back: '戻る',
          notset: 'このサイトではサインインが設定されていません。', erased: '保存した進み具合を削除しました。',
          what: "保存されるもの", off: "サインインしています。端末をまたいだ保存はまだ有効になっていないため、進み具合は今のところこの端末だけに残ります。", on: "サインインしています。進み具合はアカウントに保存されています。", last: "最後の保存：", pre: "端末をまたいだ保存は、まだ有効になっていません。今日サインインはできますが、有効になるまでアカウントには何も保存されません。", h: "サインインして進み具合を保存", lede: "サインインは任意です。このサイトはアカウントなしですべて使えます。進み具合や設定を複数の端末で使いたいときだけサインインしてください。", savedh: "保存されるもの", s1: "Gospelingo のレッスン：選んだ設定、終えたもの、復習の時期が来たもの、自分で書いたメモ", s2: "ワードホイールで開いていた単語", gone: "保存した進み具合が別の端末で削除されたため、この端末はサインアウトしました。この端末の中の記録は残っています。", s3: "インターリニア・リーダーの設定と、読書ツールで読んでいた章や箇所", s4: "言語と文字の大きさ", noth: "保存されないもの", n1: "お名前、メールアドレスなど、YouVersion アカウントの情報。YouVersion からは ID だけを受け取ります。", n2: "聖書の本文や、YouVersion で読んだ内容", n3: "広告や追跡のための情報", dele: "サインアウトと保存内容の削除は、各ページ上部の「サインイン済み」メニューからいつでもできます。", go: "YouVersion へ進む", goback: "サインインせずに戻る",
          again: "サインインしていますが、サインインの期限が切れたため保存が止まっています。続けて保存するには、サインアウトしてもう一度サインインしてください。進み具合はこの端末に残っています。", later: "今は保存できませんでした。進み具合はこの端末に残っていて、次に開いたときに保存されます。", whereh: "保存される場所", where: "Open Scripture Systems が Cloudflare で動かしている小さなデータベースに、YouVersion の ID だけをかぎにして保存します。YouVersion には保存されません。「保存した進み具合を削除」で消せます。", note: "任意：YouVersion でサインインすると、進み具合が YouVersion の ID ごとにも保存され、ほかの端末でも続けられます。サインインしなければ、今までと何も変わりません。" },
    es: { signin: 'Inicia sesión con YouVersion para conservar tu progreso en todos tus dispositivos', nav: 'Iniciar sesión', navin: 'Sesión iniciada',
          signedin: 'Sesión iniciada con YouVersion. Tu progreso se guarda con tu cuenta.', signout: 'Cerrar sesión', erase: 'Borrar mi progreso guardado',
          working: 'Terminando el inicio de sesión…', failed: 'El inicio de sesión no terminó. No se cambió nada en este dispositivo.', back: 'Volver',
          notset: 'El inicio de sesión no está configurado en esta copia del sitio.', erased: 'Se borró tu progreso guardado.',
          what: "Qué se guarda", off: "Has iniciado sesión. El guardado entre dispositivos aún no está activado, así que por ahora tu progreso se queda en este dispositivo.", on: "Has iniciado sesión. Tu progreso se guarda en tu cuenta.", last: "Último guardado: ", pre: "El guardado entre dispositivos aún no está activado. Hoy puedes iniciar sesión, pero no se guarda nada en tu cuenta hasta que lo esté.", h: "Inicia sesión para conservar tu progreso", lede: "Iniciar sesión es opcional. Todo en este sitio funciona sin cuenta. Inicia sesión solo si quieres tu progreso y tus ajustes en más de un dispositivo.", savedh: "Qué se guarda", s1: "Tus lecciones de Gospelingo: tus elecciones, lo que has terminado, lo que toca repasar y las notas que escribes en ellas", s2: "La palabra que dejaste abierta en la Rueda de palabras", gone: "Tu progreso guardado se borró en otro dispositivo, así que se cerró la sesión en este. Este dispositivo conserva su propia copia.", s3: "Tus ajustes del Lector interlineal y el capítulo o pasaje que leías en las herramientas de lectura", s4: "Tu idioma y tamaño de texto", noth: "Qué no se guarda", n1: "Tu nombre, correo ni nada más de tu cuenta de YouVersion. Solo pedimos a YouVersion un identificador.", n2: "Texto bíblico, ni lo que lees en YouVersion", n3: "Nada para anuncios ni seguimiento", dele: "Puedes cerrar sesión o borrar lo guardado en cualquier momento, desde el menú \"Sesión iniciada\" en la parte superior de cada página.", go: "Continuar a YouVersion", goback: "Volver sin iniciar sesión",
          again: "Has iniciado sesión, pero el guardado se detuvo porque la sesión caducó. Cierra sesión y vuelve a iniciarla para seguir guardando. Tu progreso está a salvo en este dispositivo.", later: "No se pudo guardar ahora. Tu progreso está a salvo en este dispositivo y se guardará en tu próxima visita.", whereh: "Dónde se guarda", where: "En una pequeña base de datos que Open Scripture Systems tiene en Cloudflare, solo con tu ID de YouVersion. YouVersion no lo guarda. «Borrar mi progreso guardado» lo elimina.", note: "Opcional: inicia sesión con YouVersion y tu progreso también se guarda con tu ID de YouVersion, para que te siga en tus otros dispositivos. Sin iniciar sesión, nada cambia." },
    zh: { signin: '使用 YouVersion 登录，在每台设备上保留你的进度', nav: '登录', navin: '已登录',
          signedin: '已使用 YouVersion 登录。你的进度会保存在你的帐户中。', signout: '退出登录', erase: '删除我保存的进度',
          working: '正在完成登录…', failed: '登录未完成。此设备上没有任何更改。', back: '返回',
          notset: '此网站副本未设置登录。', erased: '已删除你保存的进度。',
          what: "会保存什么", off: "你已登录。跨设备保存尚未开启，所以你的进度目前只留在这台设备上。", on: "你已登录。你的进度已保存到你的帐户。", last: "上次保存：", pre: "跨设备保存尚未开启。今天可以登录，但在开启之前不会向你的帐户保存任何内容。", h: "登录以保留你的进度", lede: "登录是可选的。本网站的一切无需帐户即可使用。只有当你想在多台设备上使用自己的进度和设置时才需要登录。", savedh: "会保存什么", s1: "你的 Gospelingo 课程：你的选择、已完成的、该复习的，以及你在其中写的笔记", s2: "你在 Word Wheel（词轮）中打开的词", gone: "你保存的进度已在另一台设备上删除，所以这台设备已退出登录。这台设备上仍保留着它自己的记录。", s3: "你的逐字对照阅读器设置，以及你在阅读工具中正在读的章或段落", s4: "你的语言和字号", noth: "不会保存什么", n1: "你的姓名、电子邮箱或 YouVersion 帐户中的其他任何信息。我们只向 YouVersion 索取一个 ID。", n2: "圣经经文，或你在 YouVersion 中阅读的内容", n3: "任何用于广告或跟踪的信息", dele: "你可以随时在每个页面顶部的“已登录”菜单中退出登录或删除已保存的内容。", go: "前往 YouVersion", goback: "不登录并返回",
          again: "你已登录，但登录已过期，保存已停止。请退出后重新登录以继续保存。你的进度仍保留在这台设备上。", later: "刚才没能保存。你的进度仍保留在这台设备上，下次访问时会保存。", whereh: "保存在哪里", where: "保存在 Open Scripture Systems 在 Cloudflare 上运行的一个小数据库里，只以你的 YouVersion ID 为键。YouVersion 不保存这些内容。点“删除我保存的进度”即可删除。", note: "可选：使用 YouVersion 登录后，你的进度也会按你的 YouVersion ID 保存，在你的其他设备上也能继续。不登录的话，一切照旧。" },
    fr: { signin: 'Connectez-vous avec YouVersion pour garder votre progression sur tous vos appareils', nav: 'Se connecter', navin: 'Connecté',
          signedin: 'Connecté avec YouVersion. Votre progression est gardée avec votre compte.', signout: 'Se déconnecter', erase: 'Supprimer ma progression enregistrée',
          working: 'Connexion en cours…', failed: "La connexion n'a pas abouti. Rien n'a changé sur cet appareil.", back: 'Retour',
          notset: "La connexion n'est pas configurée sur cette copie du site.", erased: 'Votre progression enregistrée a été supprimée.',
          what: "Ce qui est enregistré", off: "Vous êtes connecté. L'enregistrement entre appareils n'est pas encore activé : pour l'instant, votre progression reste sur cet appareil.", on: "Vous êtes connecté. Votre progression est enregistrée avec votre compte.", last: "Dernier enregistrement : ", pre: "L'enregistrement entre appareils n'est pas encore activé. La connexion fonctionne déjà, mais rien n'est enregistré avec votre compte tant qu'il ne l'est pas.", h: "Connectez-vous pour garder votre progression", lede: "La connexion est facultative. Tout le site fonctionne sans compte. Connectez-vous seulement si vous voulez votre progression et vos réglages sur plusieurs appareils.", savedh: "Ce qui est enregistré", s1: "Vos leçons Gospelingo : vos choix, ce que vous avez terminé, ce qui est à revoir et les notes que vous y écrivez", s2: "Le mot laissé ouvert dans la Roue des mots", gone: "Votre progression enregistrée a été supprimée sur un autre appareil ; cet appareil a donc été déconnecté. Il garde sa propre copie.", s3: "Vos réglages du lecteur interlinéaire, et le chapitre ou le passage que vous lisiez dans les outils de lecture", s4: "Votre langue et la taille du texte", noth: "Ce qui n'est pas enregistré", n1: "Votre nom, votre e-mail ou toute autre information de votre compte YouVersion. Nous demandons seulement un identifiant à YouVersion.", n2: "Le texte biblique, ou ce que vous lisez dans YouVersion", n3: "Rien pour la publicité ou le suivi", dele: "Vous pouvez vous déconnecter ou supprimer ce qui est enregistré à tout moment, depuis le menu « Connecté » en haut de chaque page.", go: "Continuer vers YouVersion", goback: "Revenir sans se connecter",
          again: "Vous êtes connecté, mais l'enregistrement s'est arrêté parce que la connexion a expiré. Déconnectez-vous puis reconnectez-vous pour continuer. Votre progression est en sécurité sur cet appareil.", later: "L'enregistrement n'a pas abouti pour l'instant. Votre progression est en sécurité sur cet appareil et sera enregistrée à votre prochaine visite.", whereh: "Où c'est enregistré", where: "Dans une petite base de données qu'Open Scripture Systems fait tourner sur Cloudflare, uniquement sous votre identifiant YouVersion. YouVersion ne la garde pas. « Supprimer ma progression enregistrée » l'efface.", note: "Facultatif : connectez-vous avec YouVersion, et votre progression est aussi enregistrée sous votre identifiant YouVersion, pour vous suivre sur vos autres appareils. Sans connexion, rien ne change." },
  };
  function t(k) { var l = (document.documentElement.lang || 'en').slice(0, 2); return (WORDS[l] || WORDS.en)[k]; }

  // The site root: the live site at /, the staging copy at /staging/. The callback addresses registered in the
  // YouVersion portal are <root>auth/ for both.
  function root() { return location.origin + (/^\/staging\//.test(location.pathname) ? '/staging/' : '/'); }
  function redirectUri() { return root() + 'auth/'; }

  function store(k, v) { try { if (v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { /* private mode: nothing kept */ } }
  function read(k) { try { var s = localStorage.getItem(k); return s && s.charAt(0) === '{' ? JSON.parse(s) : s; } catch (e) { return null; } }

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
    // The browser cannot read YouVersion's JWKS (no CORS header, checked 2026-12-16), so the signature is not checked
    // here. The token came straight from the token endpoint over TLS (OpenID Connect Core 3.1.3.7, step 6), and the
    // progress store checks the signature itself before it reads or writes anything (workers/ows-sync/worker.js).
    var parts = (jwt || '').split('.');
    if (parts.length !== 3) return Promise.reject(new Error('E-TOKEN'));
    var claims;
    try { claims = JSON.parse(new TextDecoder().decode(unb64url(parts[1]))); } catch (e) { return Promise.reject(new Error('E-TOKEN')); }
    var aud = [].concat(claims.aud || []), now = Date.now() / 1000;
    if (claims.iss !== ISSUER) return Promise.reject(new Error('E-ISSUER'));
    if (aud.indexOf(clientId) < 0 || (aud.length > 1 && claims.azp && claims.azp !== clientId)) return Promise.reject(new Error('E-AUDIENCE'));
    if (!(claims.exp > now - 60)) return Promise.reject(new Error('E-EXPIRED'));
    if (nonce !== undefined && claims.nonce !== nonce) return Promise.reject(new Error('E-NONCE'));
    if (!(claims.sub || claims.yvp_id)) return Promise.reject(new Error('E-SUB'));
    return Promise.resolve(claims);
  }

  function start(back) {
    return appKey().then(function (clientId) {
      var verifier = random(32), state = random(16), nonce = random(16);
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (hash) {
        sessionStorage.setItem(PENDING, JSON.stringify({ verifier: verifier, state: state, nonce: nonce, back: back || location.href }));
        location.assign(API + '/auth/authorize?' + new URLSearchParams({
          response_type: 'code', client_id: clientId, redirect_uri: redirectUri(), scope: 'openid',
          nonce: nonce, state: state, code_challenge: b64url(hash), code_challenge_method: 'S256'
        }));
      });
    });
  }

  function tokenRequest(body) {
    return fetch(API + '/auth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) })
      .then(function (r) { if (!r.ok) throw new Error('E-EXCHANGE-' + r.status); return r.json(); });
  }

  // The page at <root>auth/ is loaded twice (sign-in-apis.md, "Copy-paste callback handler"): first with state only,
  // which is replayed to /auth/callback as a top-level navigation; then with code and state, which is exchanged.
  function callback(say) {
    var p = new URLSearchParams(location.search), pend = null;
    try { pend = JSON.parse(sessionStorage.getItem(PENDING) || 'null'); } catch (e) { pend = null; }
    if (!pend || !p.get('state') || p.get('state') !== pend.state) return Promise.reject(new Error('E-STATE'));
    if (p.get('error')) return Promise.reject(new Error('E-DENIED'));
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
  // With no base (the first sync on this device after signing in) the store wins for every key both sides hold: a
  // new browser writes defaults (language, reader options) on its first visit, and those must not overwrite the
  // progress saved from another device. Gospelingo progress (ows-learn) is the one exception: when both sides changed it,
  // or on the first sync, the two are joined lesson by lesson (mergeLearn), so lessons done before signing in are kept.
  function merge(local, base, remote) {
    var out = {}, k, first = !base || !Object.keys(base).length;
    for (k in local) out[k] = local[k];
    for (k in remote) {
      if (k === LEARN && k in local && local[k] !== remote[k] && (first || local[k] !== base[k])) out[k] = mergeLearn(local[k], remote[k], first);
      else if (first || !(k in local) || local[k] === base[k]) out[k] = remote[k];
    }
    return out;
  }

  // Gospelingo progress from two devices, joined (Kentaro, 2026-12-18, "Build it": "merge local progress into the
  // account (newer wins per lesson)"). A lesson done on either device stays done; a day read on either counts; each
  // review card keeps the side reviewed last (its last review time, else its later due date); a note written on only
  // one side is kept. Settings and the minutes count follow the per-key rule: the store's copy on the first sync,
  // otherwise this device's.
  var LEARN = 'ows-learn';
  function mergeLearn(a, b, first) {
    var L, R;
    try { L = JSON.parse(a); R = JSON.parse(b); } catch (e) { return first ? b : a; }
    if (!L || !R || typeof L !== 'object' || typeof R !== 'object') return first ? b : a;
    var keep = first ? R : L, o = {}, k;
    for (k in L) o[k] = L[k];
    for (k in R) if (!(k in o) || first) o[k] = R[k];
    o.setup = keep.setup || (first ? L.setup : R.setup) || null;
    if (keep.time) o.time = keep.time;
    function join(x, y, pick) { var m = {}, i; x = x || {}; y = y || {}; for (i in x) m[i] = x[i]; for (i in y) m[i] = i in m ? pick(m[i], y[i]) : y[i]; return m; }
    function when(c) { return c ? (c.f && c.f.lr) || c.due || 0 : 0; }
    o.done = join(L.done, R.done, function (p, q) { return p || q; });
    o.days = join(L.days, R.days, function (p, q) { return p || q; });
    o.items = join(L.items, R.items, function (p, q) { return when(q) > when(p) ? q : p; });
    o.notes = join(first ? R.notes : L.notes, first ? L.notes : R.notes, function (p) { return p; });
    return JSON.stringify(o);
  }

  function sync() {
    if (!SYNC_URL) return Promise.resolve('no store');
    return idToken().then(function (jwt) {
      var auth = { Authorization: 'Bearer ' + jwt };
      return fetch(SYNC_URL + '/v1/state', { headers: auth }).then(function (r) {
        // This device has saved before and the record is gone: the reader deleted it on another device. Sending this
        // device's copy would bring back what they deleted, so it is signed out and keeps its own copy only.
        if (r.status === 404 && Object.keys(read(BASE) || {}).length) { signOut(); store(SAVEERR, 'gone'); throw new Error('gone'); }
        if (r.status === 404) return { keys: {} };
        if (!r.ok) throw new Error('store ' + r.status);
        return r.json();
      }).then(function (remote) {
        var local = localState(), merged = merge(local, read(BASE) || {}, (remote && remote.keys) || {}), changed = 0;
        Object.keys(merged).forEach(function (k) { if (local[k] !== merged[k]) { changed++; try { localStorage.setItem(k, merged[k]); } catch (e) { /* full */ } } });
        var done = function (how) { store(BASE, merged); store(SAVED, String(Date.now())); store(SAVEERR); return { how: how, changed: changed }; };
        if (JSON.stringify(merged) === JSON.stringify((remote && remote.keys) || {})) return done('same');
        var body = JSON.stringify({ v: 1, keys: merged });
        // keepalive lets a save finish as the page closes, but browsers cap its body near 64 KB
        return fetch(SYNC_URL + '/v1/state', { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, auth), body: body, keepalive: body.length < 60000 })
          .then(function (r) { if (!r.ok) throw new Error('store ' + r.status); return done('saved'); });
      });
    }).catch(function (e) {
      if (!/^(gone|signed out)$/.test(e.message)) store(SAVEERR, /expired|store 401/.test(e.message) ? 'again' : 'later');
      throw e;
    });
  }

  function signOut() { store(SESSION); store(BASE); store(SAVED); store(SAVEERR); }
  function erase() {
    return idToken().then(function (jwt) {
      return SYNC_URL ? fetch(SYNC_URL + '/v1/state', { method: 'DELETE', headers: { Authorization: 'Bearer ' + jwt } })
        .then(function (r) { if (!r.ok && r.status !== 404) throw new Error('store ' + r.status); }) : null;
    }).then(function () { signOut(); });
  }

  // The sign-in line: the button for a reader who is signed out, the state and two plain choices for one who is in.
  // One item at the right end of the site's nav line, in the same style as its neighbours (Kentaro, 2026-12-16: "This
  // needs to be in the Open Scripture Systems beta products, tools, projects, join us line"). Signed out it starts the
  // sign-in; signed in it opens a small menu with Sign out and Delete my saved progress. A page without the nav line
  // shows nothing; its progress still syncs.
  // What is true right now, in one sentence: shown first in the "Signed in" menu and on the sign-in page.
  function status() {
    var s = read(SESSION);
    if (!(s && s.sub)) return read(SAVEERR) === 'gone' ? t('gone') : SYNC_URL ? '' : t('pre');
    if (!SYNC_URL) return t('off');
    var err = read(SAVEERR);
    if (err === 'again') return t('again');
    if (err === 'later') return t('later');
    var at = Number(read(SAVED)) || 0, when = '';
    try { when = at ? new Date(at).toLocaleString(document.documentElement.lang || undefined, { dateStyle: 'medium', timeStyle: 'short' }) : ''; } catch (e) { when = ''; }
    return t('on') + (when ? ' ' + t('last') + when : '');
  }

  // The page at <root>signin/ (frontends/home/signin.html): its words in the reader's language, the state right now, and
  // the one action. The page a reader came from is kept, so they return to it after YouVersion.
  function page() {
    var KEYS = { h: 'h', lede: 'lede', savedh: 'savedh', s1: 's1', s2: 's2', s3: 's3', s4: 's4', noth: 'noth', n1: 'n1', n2: 'n2', n3: 'n3', whereh: 'whereh', where: 'where', del: 'dele', go: 'go', back: 'goback' };
    var from = '';
    try { from = sessionStorage.getItem('ows-yv-from') || ''; } catch (e) { from = ''; }
    if (from.indexOf(root()) !== 0) from = root();
    var go = document.getElementById('si-go'), back = document.getElementById('si-back'), st = document.getElementById('si-status');
    var paint = function (note) {
      [].forEach.call(document.querySelectorAll('[data-si]'), function (el) { var k = KEYS[el.getAttribute('data-si')]; if (k && t(k)) el.textContent = t(k); });
      var s = read(SESSION), inn = !!(s && s.sub), text = note || status();
      if (st) { st.textContent = text; st.hidden = !text; }
      if (go) go.hidden = inn;
      if (back) { back.href = from; if (inn) back.textContent = t('back'); }
    };
    if (go) go.onclick = function () { start(from).catch(function (e) { paint(e.message === 'notset' ? t('notset') : t('failed')); }); };
    paint();
    try { new MutationObserver(function () { paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { /* stays in the first language */ }
  }

  function draw() {
    if (/\/auth\/$/.test(location.pathname)) return;
    // A page that says where progress is kept (Gospelingo) carries an empty [data-sync-note]: it says here that signing
    // in is optional and what it adds.
    [].forEach.call(document.querySelectorAll('[data-sync-note]'), function (el) { el.textContent = t('note'); el.hidden = false; });
    var links = document.querySelector('.a2links');
    if (links && !links.querySelector('.a2sign')) {
      var wrap = document.createElement('span'); wrap.className = 'a2sign'; wrap.style.cssText = 'position:relative;display:inline-flex';
      // The menu rows look like the language menu's rows, under their own class: the language menu's script owns .owslang-btn.
      var css = document.createElement('style');
      css.textContent = '.a2sign-btn{display:flex;align-items:center;width:100%;min-height:var(--tap);padding:0 var(--sp-3);margin:0;border:0;border-radius:var(--r-sm);font:600 15px/1.2 var(--body);color:var(--ink);background:transparent;cursor:pointer;text-align:start;white-space:nowrap}' +
        '.a2sign-btn:hover{background:var(--accent-soft)}.a2sign-btn:focus-visible{outline:var(--focus-width) solid var(--focus);outline-offset:var(--focus-offset)}' +
        'html.owsja .a2sign-btn{font-family:var(--body),var(--ja-sans)}' +
        // An open menu sits over a page's own sticky bars (the reader's chapter bar covered its last row on a phone).
        '.a2bar:has(.owslang-menu:not([hidden])){position:relative;z-index:70}';
      document.head.appendChild(css);
      // Where the nav line is too narrow for one more item (Japanese on a phone), the item takes the right end of the next row.
      var place = function () { wrap.style.marginLeft = ''; if (links.firstElementChild && wrap.offsetTop > links.firstElementChild.offsetTop + 4) wrap.style.marginLeft = 'auto'; };
      var a = document.createElement('a'); a.href = '#signin'; a.setAttribute('role', 'button');
      var menu = document.createElement('ul'); menu.className = 'owslang-menu'; menu.id = 'a2sign-menu'; menu.hidden = true;
      var close = function () { menu.hidden = true; a.setAttribute('aria-expanded', 'false'); };
      var open = function () {
        var left = wrap.getBoundingClientRect().left < window.innerWidth / 2;
        menu.style.left = left ? '0' : 'auto'; menu.style.right = left ? 'auto' : '0';
        menu.hidden = false; a.setAttribute('aria-expanded', 'true');
      };
      var line = function (text) { var li = document.createElement('li'); li.setAttribute('role', 'status'); li.style.cssText = 'padding:8px 12px;max-width:17em;white-space:normal'; li.textContent = text; return li; };
      var item = function (key, act) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.className = 'a2sign-btn'; b.textContent = t(key); b.onclick = act; li.appendChild(b); return li;
      };
      var toPage = function () { try { sessionStorage.setItem('ows-yv-from', location.href); } catch (e) { /* returns to the home page */ } location.assign(root() + 'signin/'); };
      var paint = function (note) {
        var s = read(SESSION), inn = !!(s && s.sub);
        a.textContent = t(inn ? 'navin' : 'nav'); a.title = inn ? status() : t('signin'); place();
        a.setAttribute('aria-haspopup', 'true'); a.setAttribute('aria-controls', menu.id); a.setAttribute('aria-expanded', 'false');
        menu.innerHTML = ''; menu.hidden = true;
        menu.appendChild(line(note || status() || t('signin')));
        if (inn) {
          menu.appendChild(item('what', function () { toPage(); }));
          menu.appendChild(item('signout', function () { signOut(); paint(); }));
          menu.appendChild(item('erase', function () { erase().then(function () { paint(t('erased')); open(); }, function () { paint(t('failed')); open(); }); }));
        }
      };
      a.onclick = function (e) {
        e.preventDefault();
        if (menu.children.length && !menu.hidden) return close();
        if (read(SESSION)) return open();
        if (/\/signin\/$/.test(location.pathname)) return;  // already on the page that explains it
        toPage();
      };
      document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { close(); a.focus(); } });
      wrap.appendChild(a); wrap.appendChild(menu); links.appendChild(wrap);
      paint(); place();
      window.addEventListener('resize', place);
      // The nav's words arrive in the reader's language after this item is drawn and can push it to a second row.
      if (window.ResizeObserver) new ResizeObserver(place).observe(links);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    }
    if (read(SESSION)) {
      // When the store brought progress from another device, load the page again once so it shows it (and so the
      // page's own copy in memory does not write the older values back).
      sync().then(function (r) {
        var key = 'ows-yv-reloaded';
        if (r && r.changed && !sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); location.reload(); }
        else sessionStorage.removeItem(key);
      }).catch(function (e) { if (e.message === 'gone') location.reload(); /* else it stays local; the menu says so */ });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') sync().catch(function () { /* next time */ }); });
    }
  }

  window.OWSSignin = { start: start, callback: callback, sync: sync, signOut: signOut, _merge: merge, _verify: verifyIdToken, redirectUri: redirectUri, SYNC_KEYS: SYNC_KEYS };

  function run() {
    if (/\/auth\/$/.test(location.pathname)) {
      var msg = document.getElementById('authmsg');
      var say = function (s) { if (msg) msg.textContent = s; };
      callback(say).catch(function (e) {
        sessionStorage.removeItem(PENDING);
        say(e.message === 'notset' ? t('notset') : t('failed') + (/^E-[A-Z0-9-]+$/.test(e.message) ? ' (' + e.message + ')' : ''));
        var a = document.getElementById('authback'); if (a) { a.hidden = false; a.textContent = t('back'); }
      });
      return;
    }
    draw();
    if (/\/signin\/$/.test(location.pathname)) page();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
