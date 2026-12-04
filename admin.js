(function () {
  var FISH_KEY = 'pvCustomFish';
  var MAX_PAGES = 20;
  var fishFaceImage = '';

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

  function imageData(file, maxDimension, maxDataLength) {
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
          var scale = Math.min(1, (maxDimension || 1800) / Math.max(image.naturalWidth, image.naturalHeight));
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
          if (data.length > (maxDataLength || 1800000)) {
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
      var abilityNames = {voador:'Voo',roncador:'Ronco',pegador:'Íman',polvo:'Disfarce',sardinha:'Cardume',rj:'Câmara lenta',baiacu:'Escudo',santo:'Bênção',chuva:'Chuva de moedas',teleporte:'Teleporte trapalhão',piada:'Trocadilho do peixe'};
      title.textContent = (item.emoji ? item.emoji + ' ' : '') + item.name + ' · ' + item.price + ' moedas · ' + (abilityNames[item.ability] || 'Escudo');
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

  function updateFishPreview() {
    var tailShapes = {
      classic: 'M29 35L8 17Q14 35 8 53Z',
      forked: 'M29 35L8 17L18 35L8 53Z',
      rounded: 'M29 35C15 13 3 19 8 35C3 51 15 57 29 35Z'
    };
    var finShapes = {
      wing: 'M47 22Q47 3 77 17Q63 20 57 28Z',
      small: 'M49 22Q54 11 68 20L59 27Z',
      round: 'M49 23Q52 10 65 15Q74 19 63 27Z'
    };
    var patternShapes = {
      plain: '',
      stripes: 'M42 25V45M51 20V50M60 19V51M69 21V48',
      spots: 'M39 31a2 2 0 1 0 0 .1M49 40a2 2 0 1 0 0 .1M59 29a2 2 0 1 0 0 .1M69 40a2 2 0 1 0 0 .1',
      scales: 'M38 31q5-7 10 0m-7 10q5-7 10 0m2-11q5-7 10 0m-7 10q5-7 10 0m2-10q5-7 10 0'
    };
    var accessoryShapes = {
      none: '',
      sunglasses: 'M70 24h7v6h-7zM79 24h7v6h-7zM77 26h2',
      crown: 'M68 22L68 16L73 20L77 13L82 20L87 16L86 23Z',
      cap: 'M68 21Q76 14 84 21L88 24H67Z',
      bow: 'M72 20L66 15L66 25L72 22L79 25L79 15Z'
    };
    var accessoryColors = {none:'none',sunglasses:'#101b25',crown:'#ffd23f',cap:'#101b25',bow:'#ed493e'};
    var form = document.getElementById('adm-new-fish');
    var tail = form.querySelector('#adm-fish-tail').value;
    var fin = form.querySelector('#adm-fish-fin').value;
    var face = form.querySelector('#adm-fish-face').value;
    var faceImage = fishFaceImage;
    document.getElementById('adm-preview-tail').setAttribute('d', tailShapes[tail] || tailShapes.classic);
    document.getElementById('adm-preview-tail').setAttribute('fill', form.querySelector('#adm-fish-color').value);
    document.getElementById('adm-preview-fin').setAttribute('d', finShapes[fin] || finShapes.wing);
    document.getElementById('adm-preview-body').setAttribute('fill', form.querySelector('#adm-fish-color').value);
    document.getElementById('adm-preview-pattern').setAttribute('d', patternShapes[form.querySelector('#adm-fish-pattern').value] || '');
    var previewAccessory = document.getElementById('adm-preview-accessory');
    var accessory = form.querySelector('#adm-fish-accessory').value;
    previewAccessory.setAttribute('d', accessoryShapes[accessory] || '');
    previewAccessory.setAttribute('fill', accessoryColors[accessory] || 'none');
    document.getElementById('adm-preview-emoji').textContent = form.querySelector('#adm-fish-emoji').value;
    var previewFace = document.getElementById('adm-preview-face');
    if (faceImage) {
      previewFace.setAttribute('href', faceImage);
      previewFace.setAttribute('visibility', 'visible');
    } else {
      previewFace.removeAttribute('href');
      previewFace.setAttribute('visibility', 'hidden');
    }
    document.getElementById('adm-preview-eye').setAttribute('visibility', faceImage ? 'hidden' : 'visible');
    document.getElementById('adm-preview-brow').setAttribute('d', face === 'angry' ? 'M71 24L80 28' : '');
    document.getElementById('adm-preview-mouth').setAttribute('d', face === 'angry' ? 'M82 42L91 42' : 'M82 39Q87 44 92 39');
    document.getElementById('adm-preview-mouth-surprised').setAttribute('visibility', face === 'surprised' ? 'visible' : 'hidden');
  }

  function init() {
    var bar = document.getElementById('adm-bar');
    if (!bar || !window.Admin || !window.Admin.isAdmin() || !window.ComicLibrary) return;

    var style = document.createElement('style');
    style.textContent =
      '#adm-bar .adm-manage{background:linear-gradient(135deg,#0e7893,#165c81)!important;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:9px 16px;font-weight:700;box-shadow:0 5px 16px rgba(0,0,0,.16);transition:filter .2s,transform .2s}' +
      '#adm-bar .adm-manage:hover{filter:brightness(1.12);transform:translateY(-2px)}' +
      '#adm-content{position:fixed;inset:0;z-index:10001;display:none;align-items:center;justify-content:center;overflow:auto;overscroll-behavior:contain;padding:24px;background:rgba(4,20,34,.78);backdrop-filter:blur(10px);font:15px/1.55 system-ui,sans-serif;color:#14263a}' +
      '#adm-content.open{display:flex}' +
      '#adm-content-panel{width:min(1120px,100%);max-height:calc(100vh - 48px);max-height:calc(100dvh - 48px);overflow:auto;overscroll-behavior:contain;background:linear-gradient(145deg,#f7fbfd,#eef5f7);border:1px solid rgba(255,255,255,.8);border-radius:24px;padding:0;box-shadow:0 30px 100px rgba(0,0,0,.42)}' +
      '#adm-content h2,#adm-content h3{margin:0 0 10px;line-height:1.2}' +
      '#adm-content h2{color:#fff;font-size:clamp(1.5rem,3vw,2.1rem);letter-spacing:-.035em}' +
      '#adm-content h3{color:#174c65;font-size:1.1rem}' +
      '#adm-content p{line-height:1.5}' +
      '#adm-content .adm-head,#adm-content .adm-entry-head{display:flex;align-items:center;justify-content:space-between;gap:12px}' +
      '#adm-content .adm-head{position:sticky;top:0;z-index:3;margin:0 0 16px;padding:22px 28px;background:linear-gradient(115deg,#0b3047,#116b84 65%,#16879a);border:0;border-radius:23px 23px 0 0;box-shadow:0 8px 22px rgba(10,48,70,.16)}' +
      '#adm-content .adm-head .adm-note{color:#d2e8ee}' +
      '#adm-content .adm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start;padding:0 26px 26px}' +
      '#adm-content .adm-card{border:1px solid #dbe8ed;border-radius:20px;padding:23px;min-width:0;background:rgba(255,255,255,.94);box-shadow:0 10px 28px rgba(18,61,86,.07);transition:box-shadow .2s,transform .2s}' +
      '#adm-content .adm-card:hover{box-shadow:0 15px 34px rgba(18,61,86,.12);transform:translateY(-2px)}' +
      '#adm-content .adm-card h3{display:flex;align-items:center;gap:11px;margin-bottom:18px;font-size:1.16rem}' +
      '#adm-content .adm-card:first-child h3:before,#adm-content .adm-card:nth-child(2) h3:before{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:13px;font-size:19px;box-shadow:inset 0 0 0 1px rgba(20,80,100,.07)}' +
      '#adm-content .adm-card:first-child h3:before{content:"📚";background:#e2f5f7}' +
      '#adm-content .adm-card:nth-child(2) h3:before{content:"🐠";background:#fff3d4}' +
      '#adm-content form{display:grid;gap:12px;margin:14px 0 22px;padding:17px;border:1px solid #e0ebef;border-radius:16px;background:linear-gradient(145deg,#f8fbfc,#f2f8f9)}' +
      '#adm-content form>strong{color:#28546a;font-size:.95rem}' +
      '#adm-content form label{display:grid;gap:6px;color:#355667;font-size:.9rem;font-weight:650}' +
      '#adm-content input,#adm-content select{box-sizing:border-box;width:100%;min-width:0;padding:11px 13px;border:1px solid #c8d9df;border-radius:11px;background:#fff;color:#14263a;font:inherit;transition:border-color .2s,box-shadow .2s,background .2s}' +
      '#adm-content input::placeholder{color:#8296a0}' +
      '#adm-content input:focus,#adm-content select:focus{outline:none;border-color:#16849a;background:#fcffff;box-shadow:0 0 0 4px rgba(22,132,154,.13)}' +
      '#adm-content input[type=color]{height:46px;padding:5px;cursor:pointer}' +
      '#adm-content input[type=file]{padding:9px;font-size:.85rem}' +
      '#adm-content button{min-height:42px;border:0;border-radius:11px;padding:10px 15px;background:linear-gradient(135deg,#147b93,#12617e);color:#fff;font:650 .92rem system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 10px rgba(20,100,124,.12);transition:filter .2s,transform .2s,box-shadow .2s}' +
      '#adm-content button:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-2px);box-shadow:0 7px 15px rgba(20,100,124,.2)}' +
      '#adm-content button:focus-visible{outline:3px solid #f3bd38;outline-offset:2px}' +
      '#adm-content button:disabled{opacity:.55;cursor:wait}' +
      '#adm-content .adm-danger{min-height:36px;background:#fff0ee;color:#a83232;padding:7px 11px;font-size:.82rem;box-shadow:none}' +
      '#adm-content .adm-danger:hover:not(:disabled){background:#a83232;color:#fff;filter:none}' +
      '#adm-content .adm-entry{border-top:1px solid #e4edf1;padding:15px 2px}' +
      '#adm-content .adm-entry-head{flex-wrap:wrap}' +
      '#adm-content .adm-entry-head strong{min-width:0;overflow-wrap:anywhere;color:#25495d}' +
      '#adm-content .adm-fish-maker{display:grid;grid-template-columns:110px minmax(0,1fr);align-items:center;gap:12px}' +
      '#adm-content .adm-fish-preview{width:100%;overflow:visible;padding:7px;border-radius:18px;background:radial-gradient(circle at 30% 25%,#fff,#e4f4f6 75%);box-shadow:inset 0 0 0 1px #dcecef}' +
      '#adm-content .adm-fish-maker label{margin-bottom:5px}' +
      '#adm-content .adm-preview-body{animation:adm-fish-bob 1.4s ease-in-out infinite}' +
      '#adm-content .adm-preview-tail{transform-box:fill-box;transform-origin:100% 50%;animation:adm-tail-wag .45s ease-in-out infinite alternate}' +
      '@keyframes adm-fish-bob{50%{transform:translateY(-3px)}}@keyframes adm-tail-wag{to{transform:rotate(12deg)}}' +
      '#adm-content .adm-page-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0 0 12px;color:#526575;font-size:.88rem}' +
      '#adm-content-message{min-height:1.5em;margin:0 26px 12px;padding:8px 12px;border-radius:11px;color:#176b3a;background:#e8f6ec;font-weight:650}' +
      '#adm-content-message.error{color:#b42318;background:#fff0ee}' +
      '#adm-content .adm-note{color:#607987;font-size:.88rem;margin:5px 0 0}' +
      '#adm-content #adm-content-close{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.35);box-shadow:none;color:#fff}' +
      '#adm-content #adm-content-close:hover:not(:disabled){background:rgba(255,255,255,.25);filter:none}' +
      '@media(max-width:720px){#adm-content{align-items:flex-start;padding:12px}#adm-content-panel{max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);border-radius:20px}#adm-content .adm-head{padding:18px 20px;border-radius:19px 19px 0 0}#adm-content .adm-grid{grid-template-columns:minmax(0,1fr);gap:14px;padding:0 16px 16px}#adm-content-message{margin-right:16px;margin-left:16px}#adm-content .adm-card{padding:18px}}' +
      '@media(max-width:420px){#adm-content{padding:7px}#adm-content-panel{max-height:calc(100vh - 14px);max-height:calc(100dvh - 14px);border-radius:17px}#adm-content .adm-head{align-items:flex-start;padding:16px}#adm-content .adm-head>div{min-width:0}#adm-content .adm-head button{flex:none;padding:8px 11px}#adm-content .adm-grid{padding-right:10px;padding-left:10px}#adm-content-message{margin-right:10px;margin-left:10px}#adm-content .adm-card{padding:14px}#adm-content .adm-fish-maker{grid-template-columns:86px minmax(0,1fr);gap:8px}#adm-content .adm-page-row{align-items:flex-start;padding-left:4px}#adm-content .adm-danger{flex:none}}';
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
      '<div class="adm-fish-maker"><svg class="adm-fish-preview" viewBox="0 0 100 70" aria-hidden="true"><defs><clipPath id="adm-face-clip"><circle cx="77" cy="30" r="11"/></clipPath><clipPath id="adm-body-clip"><ellipse cx="58" cy="35" rx="30" ry="17"/></clipPath></defs><g class="adm-preview-body"><path id="adm-preview-tail" class="adm-preview-tail" fill="#2fa3d8" stroke="#0b2a3a" stroke-width="2"/><ellipse id="adm-preview-body" cx="58" cy="35" rx="30" ry="17" fill="#2fa3d8" stroke="#0b2a3a" stroke-width="2"/><path id="adm-preview-pattern" d="" fill="none" stroke="#fff" stroke-width="2" opacity=".55" clip-path="url(#adm-body-clip)"/><path id="adm-preview-fin" d="M47 22Q47 3 77 17Q63 20 57 28Z" fill="#bfeaff" stroke="#0b2a3a" stroke-width="2"/><circle id="adm-preview-eye" cx="77" cy="30" r="3" fill="#111"/><image id="adm-preview-face" x="66" y="19" width="22" height="22" preserveAspectRatio="xMidYMid slice" clip-path="url(#adm-face-clip)" visibility="hidden"/><path id="adm-preview-brow" fill="none" stroke="#0b2a3a" stroke-width="2" stroke-linecap="round"/><path id="adm-preview-mouth" fill="none" stroke="#0b2a3a" stroke-width="2" stroke-linecap="round"/><ellipse id="adm-preview-mouth-surprised" cx="87" cy="40" rx="2.5" ry="3" fill="none" stroke="#0b2a3a" stroke-width="2" visibility="hidden"/><path id="adm-preview-accessory" d="" fill="none" stroke="#0b2a3a" stroke-width="2" stroke-linejoin="round"/><text id="adm-preview-emoji" x="48" y="40" text-anchor="middle" font-size="12"></text></g></svg>' +
      '<div><label>Cauda: <select id="adm-fish-tail"><option value="classic">Clássica</option><option value="forked">Bifurcada</option><option value="rounded">Redonda</option></select></label>' +
      '<label>Cara: <select id="adm-fish-face"><option value="friendly">Alegre</option><option value="surprised">Surpreendida</option><option value="angry">Zangada</option></select></label>' +
      '<label>Barbatana: <select id="adm-fish-fin"><option value="wing">Voadora</option><option value="small">Pequena</option><option value="round">Arredondada</option></select></label>' +
      '<label>Padrão: <select id="adm-fish-pattern"><option value="plain">Liso</option><option value="stripes">Riscas</option><option value="spots">Bolinhas</option><option value="scales">Escamas</option></select></label>' +
      '<label>Acessório: <select id="adm-fish-accessory"><option value="none">Nenhum</option><option value="sunglasses">Óculos de sol</option><option value="crown">Coroa</option><option value="cap">Boné</option><option value="bow">Laço</option></select></label>' +
      '<label>Habilidade: <select id="adm-fish-ability"><option value="voador">Voo</option><option value="roncador">Ronco (afasta aves)</option><option value="pegador">Íman de moedas</option><option value="polvo">Invisibilidade</option><option value="sardinha">Moedas a dobrar</option><option value="rj">Câmara lenta</option><option value="baiacu">Escudo</option><option value="santo">Bênção (+10 pontos)</option><option value="chuva">Chuva de moedas (8 s de íman e moedas a dobrar)</option><option value="teleporte">Teleporte trapalhão (com proteção)</option><option value="piada">Trocadilho do peixe (+3 pontos e moedas)</option></select></label></div></div>' +
      '<label>A tua cara (imagem opcional): <input id="adm-fish-face-file" type="file" accept="image/*"></label>' +
      '<small class="adm-note">A imagem fica guardada apenas neste navegador.</small>' +
      '<input id="adm-fish-emoji" placeholder="Emoji decorativo (opcional)" maxlength="4">' +
      '<label>Cor do corpo: <input id="adm-fish-color" type="color" value="#2fa3d8"></label>' +
      '<label>Preço em moedas: <input id="adm-fish-price" type="number" min="0" max="999999" step="1" value="0" required></label>' +
      '<button type="submit">Adicionar peixe animado ao jogo</button></form>' +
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

    var fishForm = document.getElementById('adm-new-fish');
    var fishFaceTask = Promise.resolve('');
    fishForm.addEventListener('input', updateFishPreview);
    document.getElementById('adm-fish-face-file').addEventListener('change', function (event) {
      var input = event.currentTarget;
      var file = input.files && input.files[0];
      fishFaceImage = '';
      fishFaceTask = file ? imageData(file, 256, 300000) : Promise.resolve('');
      fishFaceTask = fishFaceTask.then(function (data) {
        fishFaceImage = data;
        updateFishPreview();
        return data;
      }).catch(function (error) {
        console.error('Não foi possível carregar a cara do peixe.', error);
        input.value = '';
        fishFaceImage = '';
        updateFishPreview();
        showMessage(error.message || 'Não foi possível carregar esta imagem.', true);
        return '';
      });
    });
    updateFishPreview();
    fishForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      var submit = fishForm.querySelector('button[type="submit"]');
      var name = document.getElementById('adm-fish-name').value.trim();
      var emoji = document.getElementById('adm-fish-emoji').value.trim();
      var price = Number(document.getElementById('adm-fish-price').value);
      if (!name || !Number.isInteger(price) || price < 0 || price > 999999) {
        showMessage('Preenche o nome e um preço válido.', true);
        return;
      }
      submit.disabled = true;
      try {
        await fishFaceTask;
        var fish = readFish();
        fish.push({
          id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
          name: name,
          emoji: emoji,
          color: document.getElementById('adm-fish-color').value,
          tail: document.getElementById('adm-fish-tail').value,
          face: document.getElementById('adm-fish-face').value,
          fin: document.getElementById('adm-fish-fin').value,
          pattern: document.getElementById('adm-fish-pattern').value,
          accessory: document.getElementById('adm-fish-accessory').value,
          ability: document.getElementById('adm-fish-ability').value,
          faceImage: fishFaceImage,
          price: price
        });
        localStorage.setItem(FISH_KEY, JSON.stringify(fish));
        event.currentTarget.reset();
        document.getElementById('adm-fish-emoji').value = '';
        document.getElementById('adm-fish-color').value = '#2fa3d8';
        document.getElementById('adm-fish-price').value = '0';
        fishFaceImage = '';
        fishFaceTask = Promise.resolve('');
        updateFishPreview();
        renderFish();
        reloadGame();
        showMessage('Peixe animado criado e adicionado ao jogo.');
      } catch (error) {
        console.error('Não foi possível adicionar o peixe.', error);
        showMessage(error.message || 'Não foi possível guardar o peixe.', true);
      } finally {
        submit.disabled = false;
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
