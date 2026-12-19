/* ============================================================
   Сайт стоматологического кабинета «Нажели» — общие сценарии:
   шапка, мобильное меню, поиск по документам и прайс-листу
   ============================================================ */
(function () {
  'use strict';

  /* ---------- шапка и мобильное меню ---------- */
  var header = document.getElementById('header');
  var burger = document.querySelector('[data-burger]');
  var nav = document.getElementById('nav');
  if (header && burger && nav) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    var setNav = function (open) {
      nav.classList.toggle('is-open', open);
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      document.body.classList.toggle('nav-open', open);
    };
    burger.addEventListener('click', function () { setNav(!nav.classList.contains('is-open')); });
    nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) setNav(false); });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !burger.contains(e.target)) setNav(false);
    });
  }

  /* ---------- карта 2ГИС («Мы на карте»): масштабирование виджета на узких экранах ----------
     Если контейнер уже 500 px, виджет рисует карточку организации в «широком» макете и она
     обрезается. Поэтому iframe фиксируется в ширине 500 px и пропорционально уменьшается
     через zoom, а высота контейнера подстраивается под масштаб. */
  var mapBox = document.querySelector('.map-wide__frame');
  if (mapBox) {
    var mapFrame = mapBox.querySelector('iframe');
    var fit2gis = function () {
      if (!mapFrame) return;
      var w = mapBox.clientWidth;
      if (w && w < 500) {
        var z = w / 500;
        mapFrame.style.width = '500px';
        mapFrame.style.height = '470px';
        mapFrame.style.zoom = z;
        mapBox.style.height = Math.round(470 * z) + 'px';
      } else {
        mapFrame.style.width = '';
        mapFrame.style.height = '';
        mapFrame.style.zoom = '';
        mapBox.style.height = '';
      }
    };
    fit2gis();
    window.addEventListener('resize', fit2gis);
    window.addEventListener('orientationchange', fit2gis);
    window.addEventListener('load', fit2gis);
  }

  /* ---------- поиск по документам ---------- */
  var docSearch = document.querySelector('[data-docs-search]');
  if (docSearch) {
    var docItems = Array.prototype.slice.call(document.querySelectorAll('[data-doc-item]'));
    var docGroups = Array.prototype.slice.call(document.querySelectorAll('[data-doc-group]'));
    var docCount = document.querySelector('[data-docs-count]');
    var docEmpty = document.querySelector('[data-docs-empty]');
    var total = docItems.length;
    var applyDocs = function () {
      var q = docSearch.value.trim().toLowerCase();
      var shown = 0;
      docItems.forEach(function (it) {
        var hay = (it.textContent || '').toLowerCase();
        var ok = !q || hay.indexOf(q) !== -1;
        it.hidden = !ok;
        if (ok) shown++;
      });
      docGroups.forEach(function (g) {
        var any = g.querySelector('[data-doc-item]:not([hidden])');
        g.hidden = !any;
      });
      if (docCount) docCount.textContent = 'Показано ' + shown + ' из ' + total;
      if (docEmpty) docEmpty.hidden = shown !== 0;
    };
    docSearch.addEventListener('input', applyDocs);
  }

  /* ---------- прайс-лист: поиск и категории ---------- */
  var priceSearch = document.querySelector('[data-price-search]');
  if (priceSearch) {
    var rows = Array.prototype.slice.call(document.querySelectorAll('[data-price-row]'));
    var cats = Array.prototype.slice.call(document.querySelectorAll('[data-price-cat]'));
    var pCount = document.querySelector('[data-price-count]');
    var pEmpty = document.querySelector('[data-price-empty]');
    var chips = Array.prototype.slice.call(document.querySelectorAll('[data-price-jump]'));
    var pTotal = rows.length;
    var activeCat = 'all';

    var applyPrice = function () {
      var q = priceSearch.value.trim().toLowerCase();
      var terms = q.split(/\s+/).filter(Boolean);
      var shown = 0;
      cats.forEach(function (c) {
        var inCat = activeCat === 'all' || c.id === activeCat;
        var any = false;
        Array.prototype.slice.call(c.querySelectorAll('[data-price-row]')).forEach(function (r) {
          var hay = r.getAttribute('data-search') || '';
          var ok = inCat && terms.every(function (t) { return hay.indexOf(t) !== -1; });
          r.hidden = !ok;
          if (ok) { shown++; any = true; }
        });
        c.hidden = !any;
      });
      if (pCount) pCount.textContent = 'Показано ' + shown + ' из ' + pTotal;
      if (pEmpty) pEmpty.hidden = shown !== 0;
    };
    priceSearch.addEventListener('input', applyPrice);

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeCat = chip.getAttribute('data-price-jump') || 'all';
        chips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        applyPrice();
        var bar = document.querySelector('.price-toolbar');
        if (bar) {
          var y = bar.getBoundingClientRect().top + window.pageYOffset - 150;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
      });
    });

    // если открыта страница с якорем категории (price.html#terapiya) — сразу показываем её
    var hash = (location.hash || '').replace('#', '');
    if (hash) {
      var target = document.getElementById(hash);
      if (target && target.hasAttribute('data-price-cat')) {
        var hit = chips.filter(function (c) { return c.getAttribute('data-price-jump') === hash; })[0];
        if (hit) hit.click();
      }
    }
  }
})();
