(function () {
  var FISH_KEY = 'pvCustomFish';
  var MAX_PAGES = 20;

  function readFish() {
    var fish = JSON.parse(localStorage.getItem(FISH_KEY) || '[]');
    if (!Array.isArray(fish)) throw new TypeError('A lista de peixes guardada não é válida.');
    return fish;
  }

  function reloadGame() {
    var frame = document.querySelector('.game-frame');
    if (frame) frame.src = frame.src;
  }

  function showMessage(message, isError) {
    var output = document.getElementById('adm-content-message');
    output.textContent = message;
    output.classList.toggle('error', !!isError);
  }

  function saveComics(comics) {
    try {
      window.ComicLibrary.save(comics);
      renderComics();
      showMessage('Alterações às bandas desenhadas guardadas.');
    } catch (error) {
      console.error('Não foi possível guardar as bandas desenhadas.', error);
      showMessage('Não foi possível guardar. As imagens podem exceder o espaço disponível.', true);
    }
  }

  function imageData(file) {
    return new Promise(function (resolve, reject) {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Escolhe apenas ficheiros de imagem.'));
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        reject(new Error('Cada imagem tem de ter menos de 12 MB.'));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Não foi possível ler uma das imagens.')); };
      reader.onload = function () {
        var image = new Image();
        image.onerror = function () { reject(new Error('Uma das imagens não pôde ser aberta.')); };
        image.onload = function () {
          var scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          var context = canvas.getContext('2d');
          if (!context) {
            reject(new Error('O navegador não conseguiu processar a imagem.'));
            return;
          }
          context.fillStyle = '#fff';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          var data = canvas.toDataURL('image/webp', 0.88);
          if (data.length > 1800000) {
            reject(new Error('Uma imagem continua demasiado grande após a compressão.'));
            return;
          }
          resolve(data);
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function selectedImages(input) {
    var files = Array.from(input.files || []);
    if (!files.length) return Promise.reject(new Error('Seleciona pelo menos uma imagem.'));
    if (files.length > MAX_PAGES) return Promise.reject(new Error('Podes adicionar até 20 páginas de cada vez.'));
    return Promise.all(files.map(imageData));
  }

  function renderComics() {
    var comics = window.ComicLibrary.get();
    var select = document.getElementById('adm-comic-select');
    var list = document.getElementById('adm-comic-list');
    select.replaceChildren();
    list.replaceChildren();

    comics.forEach(function (comic, comicIndex) {
      var option = document.createElement('option');
      option.value = String(comicIndex);
      option.textContent = comic.title;
      select.appendChild(option);

      var entry = document.createElement('section');
      entry.className = 'adm-entry';
      var heading = document.createElement('div');
      heading.className = 'adm-entry-head';
      var title = document.createElement('strong');
      title.textContent = comic.title;
      var removeComic = document.createElement('button');
      removeComic.type = 'button';
      removeComic.textContent = 'Apagar BD';
      removeComic.className = 'adm-danger';
      removeComic.addEventListener('click', function () {
        if (!window.confirm('Apagar esta banda desenhada e todas as suas páginas?')) return;
        var next = window.ComicLibrary.get();
        next.splice(comicIndex, 1);
        saveComics(next);
      });
      heading.append(title, removeComic);
      entry.appendChild(heading);

      (comic.pages || []).forEach(function (page, pageIndex) {
        var pageRow = document.createElement('div');
        pageRow.className = 'adm-page-row';
        var label = document.createElement('span');
        label.textContent = 'Página ' + (pageIndex + 1);
        var removePage = document.createElement('button');
        removePage.type = 'button';
        removePage.textContent = 'Apagar página';
        removePage.className = 'adm-danger';
        removePage.addEventListener('click', function () {
          var next = window.ComicLibrary.get();
          next[comicIndex].pages.splice(pageIndex, 1);
          saveComics(next);
        });
        pageRow.append(label, removePage);
        entry.appendChild(pageRow);
      });
      list.appendChild(entry);
    });

    if (!comics.length) {
      var empty = document.createElement('p');
      empty.textContent = 'Ainda não há bandas desenhadas.';
      list.appendChild(empty);
    }
  }

  function renderFish() {
    var fish;
    var list = document.getElementById('adm-fish-list');
    list.replaceChildren();
    try {
      fish = readFish();
    } catch (error) {
      console.error('Não foi possível carregar os peixes personalizados.', error);
      showMessage('A lista de peixes guardada está danificada.', true);
      return;
    }

    if (!fish.length) {
      var empty = document.createElement('p');
      empty.textContent = 'Ainda não criaste peixes personalizados.';
      list.appendChild(empty);
      return;
    }

    fish.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'adm-entry-head';
      var title = document.createElement('strong');
      title.textContent = item.emoji + ' ' + item.name + ' · ' + item.price + ' moedas';
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Apagar peixe';
      remove.className = 'adm-danger';
      remove.addEventListener('click', function () {
        try {
          var next = readFish().filter(function (saved) { return saved.id !== item.id; });
          localStorage.setItem(FISH_KEY, JSON.stringify(next));
          var owned = JSON.parse(localStorage.getItem('pvOwned') || '["voador"]');
          if (!Array.isArray(owned)) owned = ['voador'];
          localStorage.setItem('pvOwned', JSON.stringify(owned.filter(function (id) { return id !== item.id; })));
          if (localStorage.getItem('pvSkin') === item.id) localStorage.setItem('pvSkin', 'voador');
          renderFish();
          reloadGame();
          showMessage('Peixe personalizado apagado.');
        } catch (error) {
          console.error('Não foi possível apagar o peixe personalizado.', error);
          showMessage('Não foi possível apagar o peixe. Tenta novamente.', true);
        }
      });
      row.append(title, remove);
      list.appendChild(row);
    });
  }

  function init() {
    var bar = document.getElementById('adm-bar');
    if (!bar || !window.Admin || !window.Admin.isAdmin() || !window.ComicLibrary) return;

    var style = document.createElement('style');
    style.textContent =
      '#adm-bar .adm-manage{background:#1f7a9a!important}' +
      '#adm-content{position:fixed;inset:0;z-index:10001;display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:72px 14px 24px;background:rgba(0,0,0,.68);font:15px system-ui,sans-serif;color:#14263a}' +
      '#adm-content.open{display:flex}' +
      '#adm-content-panel{width:min(960px,100%);max-height:calc(100vh - 96px);overflow:auto;background:#fff;border-radius:16px;padding:22px;box-shadow:0 12px 50px rgba(0,0,0,.4)}' +
      '#adm-content h2,#adm-content h3{margin:0 0 10px}' +
      '#adm-content h2{color:#1f526b}' +
      '#adm-content p{line-height:1.45}' +
      '#adm-content .adm-head,#adm-content .adm-entry-head{display:flex;align-items:center;justify-content:space-between;gap:12px}' +
      '#adm-content .adm-head{margin-bottom:12px}' +
      '#adm-content .adm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:16px}' +
      '#adm-content .adm-card{border:1px solid #d5dee5;border-radius:12px;padding:16px;min-width:0}' +
      '#adm-content form{display:grid;gap:9px;margin:12px 0 18px}' +
      '#adm-content input,#adm-content select{box-sizing:border-box;width:100%;padding:9px;border:1px solid #b9c5cf;border-radius:8px;font:inherit}' +
      '#adm-content input[type=color]{height:42px;padding:4px}' +
      '#adm-content button{border:0;border-radius:8px;padding:9px 12px;background:#1f7a9a;color:#fff;font:inherit;cursor:pointer}' +
      '#adm-content button:disabled{opacity:.55;cursor:wait}' +
      '#adm-content .adm-danger{background:#a83232;padding:6px 9px;font-size:13px}' +
      '#adm-content .adm-entry{border-top:1px solid #e1e7ec;padding:10px 0}' +
      '#adm-content .adm-page-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0 0 12px;font-size:14px}' +
      '#adm-content-message{min-height:1.4em;color:#176b3a;font-weight:600}' +
      '#adm-content-message.error{color:#b42318}' +
      '#adm-content .adm-note{color:#526575;font-size:13px}' +
      '@media(max-width:520px){#adm-content-panel{padding:16px}#adm-content .adm-head{align-items:flex-start}}';
    document.head.appendChild(style);

    var openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'adm-manage';
    openButton.textContent = 'Gerir conteúdo';
    bar.insertBefore(openButton, bar.querySelector('a'));

    var panel = document.createElement('div');
    panel.id = 'adm-content';
    panel.innerHTML =
      '<section id="adm-content-panel" role="dialog" aria-modal="true" aria-labelledby="adm-content-title">' +
      '<div class="adm-head"><div><h2 id="adm-content-title">Gestão do conteúdo</h2><p class="adm-note">As alterações ficam guardadas neste navegador.</p></div><button type="button" id="adm-content-close">Fechar</button></div>' +
      '<p id="adm-content-message" role="status"></p>' +
      '<div class="adm-grid">' +
      '<section class="adm-card"><h3>Bandas desenhadas</h3>' +
      '<form id="adm-new-comic"><strong>Criar BD</strong><input id="adm-new-title" placeholder="Título" maxlength="80" required>' +
      '<input id="adm-new-subtitle" placeholder="Subtítulo (opcional)" maxlength="120">' +
      '<label>Páginas (imagens): <input id="adm-new-pages" type="file" accept="image/*" multiple required></label>' +
      '<button type="submit">Criar banda desenhada</button></form>' +
      '<form id="adm-add-pages"><strong>Adicionar páginas a uma BD</strong><select id="adm-comic-select"></select>' +
      '<label>Imagens das páginas: <input id="adm-extra-pages" type="file" accept="image/*" multiple required></label>' +
      '<button type="submit">Adicionar páginas</button></form>' +
      '<div id="adm-comic-list"></div></section>' +
      '<section class="adm-card"><h3>Peixes personalizados</h3>' +
      '<form id="adm-new-fish"><input id="adm-fish-name" placeholder="Nome do peixe" maxlength="24" required>' +
      '<input id="adm-fish-emoji" placeholder="Emoji" value="🐠" maxlength="4" required>' +
      '<label>Cor do corpo: <input id="adm-fish-color" type="color" value="#2fa3d8"></label>' +
      '<label>Preço em moedas: <input id="adm-fish-price" type="number" min="0" max="999999" step="1" value="0" required></label>' +
      '<button type="submit">Adicionar peixe ao jogo</button></form>' +
      '<div id="adm-fish-list"></div></section></div></section>';
    document.body.appendChild(panel);

    openButton.addEventListener('click', function () {
      panel.classList.add('open');
      renderComics();
      renderFish();
      showMessage('');
    });
    document.getElementById('adm-content-close').addEventListener('click', function () {
      panel.classList.remove('open');
    });
    panel.addEventListener('click', function (event) {
      if (event.target === panel) panel.classList.remove('open');
    });

    document.getElementById('adm-new-comic').addEventListener('submit', async function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      var submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        var pages = await selectedImages(document.getElementById('adm-new-pages'));
        var comics = window.ComicLibrary.get();
        comics.push({
          title: document.getElementById('adm-new-title').value.trim(),
          subtitle: document.getElementById('adm-new-subtitle').value.trim(),
          pages: pages
        });
        window.ComicLibrary.save(comics);
        form.reset();
        renderComics();
        showMessage('Banda desenhada criada.');
      } catch (error) {
        console.error('Não foi possível criar a banda desenhada.', error);
        showMessage(error.message || 'Não foi possível criar a banda desenhada.', true);
      } finally {
        submit.disabled = false;
      }
    });

    document.getElementById('adm-add-pages').addEventListener('submit', async function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      var submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        var pages = await selectedImages(document.getElementById('adm-extra-pages'));
        var comics = window.ComicLibrary.get();
        var index = Number(document.getElementById('adm-comic-select').value);
        if (!comics[index]) throw new Error('Escolhe uma banda desenhada válida.');
        comics[index].pages = (comics[index].pages || []).concat(pages);
        window.ComicLibrary.save(comics);
        form.reset();
        renderComics();
        showMessage('Páginas adicionadas.');
      } catch (error) {
        console.error('Não foi possível adicionar as páginas.', error);
        showMessage(error.message || 'Não foi possível adicionar as páginas.', true);
      } finally {
        submit.disabled = false;
      }
    });

    document.getElementById('adm-new-fish').addEventListener('submit', function (event) {
      event.preventDefault();
      var name = document.getElementById('adm-fish-name').value.trim();
      var emoji = document.getElementById('adm-fish-emoji').value.trim();
      var price = Number(document.getElementById('adm-fish-price').value);
      if (!name || !emoji || !Number.isInteger(price) || price < 0) {
        showMessage('Preenche o nome, o emoji e um preço válido.', true);
        return;
      }
      try {
        var fish = readFish();
        fish.push({
          id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
          name: name,
          emoji: emoji,
          color: document.getElementById('adm-fish-color').value,
          price: price
        });
        localStorage.setItem(FISH_KEY, JSON.stringify(fish));
        event.currentTarget.reset();
        document.getElementById('adm-fish-emoji').value = '🐠';
        document.getElementById('adm-fish-color').value = '#2fa3d8';
        document.getElementById('adm-fish-price').value = '0';
        renderFish();
        reloadGame();
        showMessage('Peixe personalizado adicionado ao jogo.');
      } catch (error) {
        console.error('Não foi possível adicionar o peixe.', error);
        showMessage(error.message || 'Não foi possível guardar o peixe.', true);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
