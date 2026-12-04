/* Login de administrador partilhado · auth.js
   Mete este ficheiro no fim do <body> de todas as páginas. */
(function () {
  var EMAIL = 'a14770@oficina.pt';   // ⚠️ troca pelo teu Gmail
  var HASH = '3c104aaa6974bbd84a3b129f06d09840a3a41b2bb71adf1f43a45fda008df3f5';
  var KEY = 'peixe-admin-sessao', DIAS = 30;

  function sessao() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.email === EMAIL && s.ate > Date.now()) return s;
      localStorage.removeItem(KEY);
    } catch (e) {
      console.error('Não foi possível ler a sessão de administrador.', e);
    }
    return null;
  }

  async function sha256(txt) {
    var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }

  async function login(email, pass) {
    if (!window.isSecureContext || !window.crypto || !window.crypto.subtle) return 'Abre o site por HTTPS (ou localhost) para entrar.';
    if ((email || '').trim().toLowerCase() !== EMAIL.toLowerCase()) return 'Email não autorizado.';
    if (HASH.indexOf('COLOCA') === 0) return 'Falta configurar a palavra-passe em auth.js.';
    if (await sha256(pass) !== HASH) return 'Palavra-passe errada.';
    try {
      localStorage.setItem(KEY, JSON.stringify({ email: EMAIL, ate: Date.now() + DIAS * 864e5 }));
    } catch (e) {
      console.error('Não foi possível guardar a sessão de administrador.', e);
      return 'O navegador bloqueou a sessão. Abre o site em HTTPS ou localhost e tenta novamente.';
    }
    return null;
  }

  function logout() {
    localStorage.removeItem(KEY);
    location.reload();
  }

  window.Admin = {
    isAdmin: function () { return !!sessao(); },
    login: login,
    logout: logout,
    email: EMAIL
  };

  var CSS =
    '#adm-foot{text-align:center;padding:18px 10px 26px}' +
    '#adm-foot button{background:none;border:1px solid rgba(128,128,128,.45);color:inherit;opacity:.7;font:13px system-ui,sans-serif;padding:6px 12px;border-radius:999px;cursor:pointer}' +
    '#adm-foot button:hover{opacity:1}' +
    '#adm-modal{position:fixed;inset:0;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;z-index:10000;padding:16px}' +
    '#adm-modal.on{display:flex}' +
    '#adm-form{background:#fff;color:#14263a;border-radius:14px;padding:22px;width:min(340px,100%);font:15px system-ui,sans-serif;display:grid;gap:10px;box-shadow:0 10px 40px rgba(0,0,0,.4)}' +
    '#adm-form h3{margin:0;font-size:1.1rem}' +
    '#adm-form input{padding:10px;border:1px solid #c5ced9;border-radius:8px;font:inherit}' +
    '#adm-form .b{display:flex;gap:8px;justify-content:flex-end}' +
    '#adm-form button{padding:9px 14px;border-radius:8px;border:0;background:#1f7a9a;color:#fff;font:inherit;cursor:pointer}' +
    '#adm-form button.s{background:#e6ebf0;color:#14263a}' +
    '#adm-err{color:#b42318;margin:0;min-height:1em;font-size:14px}' +
    '#adm-bar{position:fixed;top:0;left:0;right:0;z-index:9999;background:#14263a;color:#fff;font:14px system-ui,sans-serif;display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;padding:7px 10px}' +
    '#adm-bar a{color:#ffe066}' +
    '#adm-bar button{background:#b42318;border:0;color:#fff;border-radius:6px;padding:4px 10px;cursor:pointer}' +
    'body.adm-on{padding-top:42px}' +
    'body.adm-on header{top:42px !important}';

  function montar() {
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    var foot = document.createElement('div');
    foot.id = 'adm-foot';
    foot.innerHTML = '<button id="adm-btn" type="button"></button>';
    document.body.appendChild(foot);

    var modal = document.createElement('div');
    modal.id = 'adm-modal';
    modal.innerHTML =
      '<form id="adm-form"><h3>Acesso de administrador</h3>' +
      '<input type="email" id="adm-email" placeholder="O teu Gmail" required autocomplete="username">' +
      '<input type="password" id="adm-pass" placeholder="Palavra-passe" required autocomplete="current-password">' +
      '<p id="adm-err"></p>' +
      '<div class="b"><button type="button" class="s" id="adm-cancel">Cancelar</button><button type="submit">Entrar</button></div></form>';
    document.body.appendChild(modal);
    document.getElementById('adm-email').value = EMAIL;

    var btn = document.getElementById('adm-btn');
    btn.onclick = function () {
      if (sessao()) return logout();
      modal.classList.add('on');
      document.getElementById('adm-email').focus();
    };
    document.getElementById('adm-cancel').onclick = function () { modal.classList.remove('on'); };
    document.getElementById('adm-form').onsubmit = async function (e) {
      e.preventDefault();
      var err;
      try {
        err = await login(document.getElementById('adm-email').value, document.getElementById('adm-pass').value);
      } catch (error) {
        console.error('Falha ao iniciar sessão de administrador.', error);
        err = 'Não foi possível verificar a senha. Abre o site por HTTPS ou localhost e tenta novamente.';
      }
      if (err) { document.getElementById('adm-err').textContent = err; return; }
      location.reload();
    };

    if (sessao()) {
      document.body.classList.add('adm-on');
      btn.textContent = 'Sair do modo admin';
      var bar = document.createElement('div');
      bar.id = 'adm-bar';
      bar.innerHTML =
        '<span>🛠 Modo admin · </span>' +
        '<a href="index.html#jogo" target="_top">🎮 Jogo e loja</a>' +
        '<a href="index.html" target="_top">🌊 Ver site</a>' +
        '<button type="button" id="adm-out">Sair</button>';
      bar.querySelector('span').append(document.createTextNode(EMAIL));
      document.body.appendChild(bar);
      document.getElementById('adm-out').onclick = logout;
    } else {
      btn.textContent = '🛠 Painel admin';
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
