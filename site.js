(function () {
  var pages = ['inicio', 'sermao', 'bds', 'jogo'];

  function route() {
    var hash = (location.hash || '').slice(1);
    if (pages.indexOf(hash) < 0) hash = 'inicio';
    pages.forEach(function (page) {
      document.getElementById('p-' + page).classList.toggle('on', page === hash);
    });
    document.querySelectorAll('.tn a').forEach(function (link) {
      link.classList.toggle('cur', link.getAttribute('href') === '#' + hash);
    });
    window.scrollTo(0, 0);
  }

  addEventListener('hashchange', route);
  route();

  var site = window.SITE || {};
  var instagram = document.getElementById('ig');
  if (site.instagram) instagram.href = site.instagram;
  if (site.handle) document.getElementById('igt').textContent = site.handle;

  var hero = document.querySelector('.hero');
  for (var i = 0; i < 22; i++) {
    var bubble = document.createElement('span');
    bubble.className = 'bub';
    var size = 6 + Math.random() * 22;
    bubble.style.cssText = 'left:' + Math.random() * 100 + '%;width:' + size +
      'px;height:' + size + 'px;animation-duration:' + (6 + Math.random() * 9) +
      's;animation-delay:-' + Math.random() * 10 + 's';
    hero.appendChild(bubble);
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('on');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.rv').forEach(function (section) {
    observer.observe(section);
  });

  var comics = window.COMICS || [];
  try {
    var savedComics = localStorage.getItem('pvComics');
    if (savedComics) {
      var parsedComics = JSON.parse(savedComics);
      if (Array.isArray(parsedComics)) comics = parsedComics;
      else console.error('O catálogo guardado de bandas desenhadas não é válido.');
    }
  } catch (error) {
    console.error('Não foi possível carregar o catálogo guardado de bandas desenhadas.', error);
  }
  var shelf = document.getElementById('shelf');
  var bookOverlay = document.getElementById('bk');
  var pageElement = document.getElementById('pg');
  var pageCount = document.getElementById('ct');
  var previousButton = document.getElementById('pv');
  var nextButton = document.getElementById('nx');
  var currentPage = 0;
  var currentBook = null;
  var turning = false;

  function imageUrl(path) {
    return path.indexOf('static:') === 0 ? path.slice(7) : path;
  }

  function renderShelf() {
    shelf.replaceChildren();
    if (!comics.length) {
      shelf.textContent = 'Em breve vão aparecer aqui novas bandas desenhadas.';
      return;
    }

    comics.forEach(function (comic) {
      var item = document.createElement('div');
      item.className = 'shelf-item';
      var button = document.createElement('button');
      button.className = 'book';
      button.type = 'button';
      var cover = document.createElement('span');

      if (comic.cover) {
        cover.className = 'cover img';
        var image = document.createElement('img');
        image.src = imageUrl(comic.cover);
        image.alt = comic.title;
        cover.appendChild(image);
      } else {
        cover.className = 'cover';
        cover.innerHTML = '<span class="ti"></span><span class="fi">🐟</span><span class="pn"></span>';
        cover.querySelector('.ti').textContent = comic.title;
        cover.querySelector('.pn').textContent = comic.pages.length +
          (comic.pages.length === 1 ? ' página' : ' páginas');
      }

      var subtitle = document.createElement('small');
      subtitle.textContent = comic.subtitle || '';
      button.append(cover, subtitle);
      button.addEventListener('click', function () { openBook(comic); });
      item.appendChild(button);
      shelf.appendChild(item);
    });
  }

  window.ComicLibrary = {
    get: function () { return JSON.parse(JSON.stringify(comics)); },
    save: function (nextComics) {
      if (!Array.isArray(nextComics)) throw new TypeError('O catálogo tem de ser uma lista.');
      localStorage.setItem('pvComics', JSON.stringify(nextComics));
      comics = nextComics;
      renderShelf();
    }
  };

  function renderPage(index) {
    if (index === 0) {
      pageElement.innerHTML = '<div class="cv"><b></b><i>🐟</i><span></span></div>';
      pageElement.querySelector('b').textContent = currentBook.title;
      pageElement.querySelector('span').textContent = currentBook.subtitle || '';
    } else {
      pageElement.replaceChildren();
      var image = document.createElement('img');
      image.src = imageUrl(currentBook.pages[index - 1]);
      image.alt = currentBook.title + ', página ' + index;
      pageElement.appendChild(image);
    }

    pageCount.textContent = index === 0
      ? 'Capa'
      : 'Página ' + index + ' / ' + currentBook.pages.length;
    previousButton.disabled = index === 0;
    nextButton.disabled = index === currentBook.pages.length;
  }

  function openBook(comic) {
    currentBook = comic;
    currentPage = 0;
    turning = false;
    pageElement.className = '';
    renderPage(0);
    bookOverlay.classList.add('on');
    document.body.classList.add('lock');
  }

  function closeBook() {
    bookOverlay.classList.remove('on');
    document.body.classList.remove('lock');
  }

  function turnPage(direction) {
    var nextPage = currentPage + direction;
    if (turning || !currentBook || nextPage < 0 || nextPage > currentBook.pages.length) return;
    turning = true;
    pageElement.className = direction > 0 ? 'fo' : 'fp';
    setTimeout(function () {
      currentPage = nextPage;
      renderPage(nextPage);
      pageElement.className = direction > 0 ? 'fin' : 'fip';
      setTimeout(function () {
        pageElement.className = '';
        turning = false;
      }, 380);
    }, 280);
  }

  previousButton.addEventListener('click', function () { turnPage(-1); });
  nextButton.addEventListener('click', function () { turnPage(1); });
  document.getElementById('bx').addEventListener('click', function (event) {
    event.stopPropagation();
    closeBook();
  });
  document.addEventListener('keydown', function (event) {
    if (!bookOverlay.classList.contains('on')) return;
    if (event.key === 'Escape') closeBook();
    if (event.key === 'ArrowRight') turnPage(1);
    if (event.key === 'ArrowLeft') turnPage(-1);
  });

  var touchStart = null;
  bookOverlay.addEventListener('touchstart', function (event) {
    touchStart = event.touches[0].clientX;
  }, { passive: true });
  bookOverlay.addEventListener('touchend', function (event) {
    if (touchStart === null) return;
    var distance = event.changedTouches[0].clientX - touchStart;
    if (Math.abs(distance) > 50) turnPage(distance < 0 ? 1 : -1);
    touchStart = null;
  });

  renderShelf();
})();
