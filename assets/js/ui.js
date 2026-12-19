/* ============================================================
   NazheliUI — просмотр документов, карточки услуг и врачей, галерея, reveal
   (адаптировано для стоматологического кабинета ООО «Нажели»)
   ============================================================ */
(function () {
  'use strict';
  var C = window.CLINIC || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var IMG = (C && C.imgBase) || 'assets/img/';

  /* ---------- PDF viewer ---------- */
  var docDialog = null;
  function ensureDocDialog() {
    if (docDialog) return docDialog;
    docDialog = $('#docDialog');
    if (!docDialog) {
      docDialog = document.createElement('dialog');
      docDialog.id = 'docDialog';
      docDialog.className = 'dlg dlg--doc';
      docDialog.setAttribute('aria-label', 'Просмотр документа');
      docDialog.innerHTML =
        '<div class="dlg__inner">' +
          '<div class="dlg__head">' +
            '<div class="dlg__heading"><span class="dlg__kicker">Документ · PDF</span><h3 class="dlg__title" data-doc-title></h3></div>' +
            '<div class="dlg__tools">' +
              '<a class="dlg__btn" data-doc-new target="_blank" rel="noopener">В новой вкладке ↗</a>' +
              '<a class="dlg__btn" data-doc-dl download>Скачать</a>' +
              '<button type="button" class="dlg__x" data-close aria-label="Закрыть">✕</button>' +
            '</div>' +
          '</div>' +
          '<iframe class="dlg__frame" title="Документ"></iframe>' +
        '</div>';
      document.body.appendChild(docDialog);
      docDialog.addEventListener('click', function (e) { if (e.target === docDialog) closeDoc(); });
      docDialog.addEventListener('close', function () { var f = $('.dlg__frame', docDialog); if (f) { f.removeAttribute('srcdoc'); f.src = 'about:blank'; } });
    }
    return docDialog;
  }
  var LOCAL_MODE = !/^https?:$/.test(location.protocol);
  function openDoc(url, title) {
    // не-PDF файлы (например, прайс-лист XLSX) открываем/скачиваем в новой вкладке
    if (!/\.pdf($|[?#])/i.test(url)) {
      var w0 = null;
      try { w0 = window.open(url, '_blank'); } catch (e) {}
      if (!w0) location.href = url;
      return;
    }
    // при открытии сайта с диска (file://) встроенный просмотр PDF в iframe заблокирован браузером —
    // открываем документ в новой вкладке браузера (встроенный PDF-просмотрщик)
    if (LOCAL_MODE) {
      var w = null;
      try { w = window.open(url, '_blank'); } catch (e) {}
      if (!w) {
        var d0 = ensureDocDialog();
        $('[data-doc-title]', d0).textContent = (title || 'Документ') + ' — нажмите «Открыть в новой вкладке»';
        var f0 = $('.dlg__frame', d0);
        f0.srcdoc = '<!doctype html><meta charset="utf-8"><body style="font:16px/1.5 system-ui,sans-serif;padding:28px;color:#0C2B36;background:#fff"><b>' + esc(title || 'Документ') + '</b><p>Документ откроется в новой вкладке браузера. Если вкладка не открылась автоматически — нажмите кнопку «В новой вкладке» вверху окна.</p></body>';
        var a1 = $('[data-doc-new]', d0); a1.href = url;
        var a2 = $('[data-doc-dl]', d0); a2.href = url; a2.setAttribute('download', (title || 'document').replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.pdf');
        if (d0.open) {} else if (d0.showModal) d0.showModal(); else location.href = url;
      }
      return;
    }
    var d = ensureDocDialog();
    $('[data-doc-title]', d).textContent = title || 'Документ';
    var frame = $('.dlg__frame', d);
    frame.removeAttribute('srcdoc');
    frame.src = url + '#toolbar=1&navpanes=0&view=FitH';
    var a1 = $('[data-doc-new]', d); a1.href = url;
    var a2 = $('[data-doc-dl]', d); a2.href = url; a2.setAttribute('download', (title || 'document').replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.pdf');
    if (d.open) { /* already open: just swap */ } else if (d.showModal) d.showModal(); else window.open(url, '_blank');
    document.dispatchEvent(new CustomEvent('doc:open', { detail: { url: url, title: title } }));
  }
  function closeDoc() { if (docDialog && docDialog.open) docDialog.close(); }

  /* ---------- info sheet (service / doctor) ---------- */
  var sheetDialog = null;
  function ensureSheetDialog() {
    if (sheetDialog) return sheetDialog;
    sheetDialog = $('#infoDialog');
    if (!sheetDialog) {
      sheetDialog = document.createElement('dialog');
      sheetDialog.id = 'infoDialog';
      sheetDialog.className = 'dlg dlg--sheet';
      document.body.appendChild(sheetDialog);
      sheetDialog.addEventListener('click', function (e) { if (e.target === sheetDialog) sheetDialog.close(); });
    }
    return sheetDialog;
  }
  function openSheet(html) {
    var d = ensureSheetDialog();
    d.innerHTML = '<button type="button" class="dlg__x dlg__x--float" data-close aria-label="Закрыть">✕</button>' + html;
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    var body = $('.sheet__body', d); if (body) body.scrollTop = 0;
  }
  var clockSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 1.9"/></svg>';

  function openService(id) {
    var s = (C.services || []).filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var idx = (C.services || []).indexOf(s);
    var paras = (s.paragraphs && s.paragraphs.length ? s.paragraphs : (s.desc ? [s.desc] : []))
      .map(function (p) { return '<p class="sheet__text">' + esc(p) + '</p>'; }).join('');
    var bullets = '';
    if (s.bullets && s.bullets.length) {
      bullets = (s.bulletsTitle ? '<p class="sheet__sub">' + esc(s.bulletsTitle) + '</p>' : '') +
        '<ul class="sheet__list">' + s.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
    }
    var figure = '';
    if (s.figure && s.figure.src) {
      figure = '<figure class="sheet__figure"><img src="' + IMG + esc(s.figure.src) + '" alt="' + esc(s.figure.alt || '') + '" loading="lazy">' +
        (s.figure.caption ? '<figcaption>' + esc(s.figure.caption) + '</figcaption>' : '') + '</figure>';
    }
    var infoBlock = s.note
      ? '<div class="sheet__sched sheet__sched--note">' + clockSvg + '<div><b>' + esc(s.noteTitle || 'Обратите внимание') + '</b>' + esc(s.note) + '</div></div>'
      : '<div class="sheet__sched">' + clockSvg + '<div><b>Как проходит запись</b>Оставьте заявку на сайте или позвоните — администратор подберёт врача и удобное время, а стоимость приёма уточнит заранее. Приём ведётся по графику: пн–пт 08:00–20:00, сб 08:00–18:00, вс — выходной.</div></div>';
    var bookBtn = s.bookable !== false
      ? '<button type="button" class="dlg__btn dlg__btn--primary" data-book-service="' + esc(s.id) + '">Записаться на приём</button>'
      : '<button type="button" class="dlg__btn dlg__btn--primary" data-book-service="consult">Записаться на консультацию</button>';
    var priceHref = 'price.html' + (s.priceAnchor ? '#' + esc(s.priceAnchor) : '');
    var phone2 = C.phone2 ? '<a class="dlg__btn" href="' + esc(C.phone2Href) + '">' + esc(C.phone2) + '</a>' : '';
    var html =
      '<article class="sheet sheet--service">' +
        '<div class="sheet__media sheet__media--icon"><img src="' + IMG + esc(s.img) + '" alt="' + esc(s.title) + '"></div>' +
        '<div class="sheet__body">' +
          '<span class="sheet__kicker">Направление · ' + esc(String(idx + 1).padStart(2, '0')) + '</span>' +
          '<h3 class="sheet__title">' + esc(s.title) + '</h3>' +
          paras + bullets + figure + infoBlock +
          '<div class="sheet__actions">' + bookBtn +
            '<a class="dlg__btn" href="' + priceHref + '">Прайс-лист</a>' +
            '<a class="dlg__btn" href="' + esc(C.phoneHref) + '">' + esc(C.phone) + '</a>' + phone2 +
          '</div>' +
        '</div>' +
      '</article>';
    openSheet(html);
  }

  function openDoctor(id) {
    var d = (C.doctors || []).filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    var bio = (d.bio || []).map(function (p) { return '<p class="sheet__text">' + esc(p) + '</p>'; }).join('');
    var tags = (d.tags || []).map(function (t) { return '<span class="sheet__tag">' + esc(t) + '</span>'; }).join('');
    var sched = d.scheduleText ? '<div class="sheet__sched">' + clockSvg + '<div><b>Дни приёма</b>' + esc(d.scheduleText) + '</div></div>' : '';
    var cta = d.bookable
      ? '<button type="button" class="dlg__btn dlg__btn--primary" data-book-doctor="' + esc(d.id) + '">Записаться к врачу</button>'
      : '';
    var html =
      '<article class="sheet sheet--doctor">' +
        '<div class="sheet__media"><img src="' + IMG + esc(d.photo) + '" alt="' + esc(d.name) + '"></div>' +
        '<div class="sheet__body">' +
          '<span class="sheet__kicker">' + esc(d.kicker || 'Специалист кабинета') + '</span>' +
          '<h3 class="sheet__title">' + esc(d.name) + '</h3>' +
          '<p class="sheet__role">' + esc(d.role) + '</p>' +
          (tags ? '<div class="sheet__tags">' + tags + '</div>' : '') +
          sched + bio +
          '<div class="sheet__actions">' + cta + '<a class="dlg__btn" href="' + esc(C.phoneHref) + '">' + esc(C.phone) + '</a></div>' +
        '</div>' +
      '</article>';
    openSheet(html);
  }

  function closeAllDialogs() {
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
  }
  function book(opts) {
    closeAllDialogs();
    opts = opts || {};
    if (!window.booking) {
      // на внутренних страницах без виджета — уводим на главную с предвыбором
      var q = [];
      if (opts.service) q.push('book_service=' + encodeURIComponent(opts.service));
      if (opts.doctor) q.push('book_doctor=' + encodeURIComponent(opts.doctor));
      location.href = (window.SITE_HOME || 'index.html') + (q.length ? '?' + q.join('&') : '') + '#booking';
      return;
    }
    window.booking.preselect(opts);
  }

  /* ---------- gallery lightbox (группы: 'gallery' — улыбки, 'docs' — документы) ---------- */
  var imgDialog = null, imgIndex = 0, galGroup = 'gallery';
  function galleryList(group) {
    if (group === 'docs') return C.docGallery || [];
    if (C.galleries && C.galleries[group]) return C.galleries[group];
    if (group === 'gallery' || !group) return C.gallery || [];
    return [];
  }
  function ensureImgDialog() {
    if (imgDialog) return imgDialog;
    imgDialog = $('#imgDialog');
    if (!imgDialog) {
      imgDialog = document.createElement('dialog');
      imgDialog.id = 'imgDialog'; imgDialog.className = 'dlg dlg--img';
      imgDialog.setAttribute('aria-label', 'Просмотр изображения');
      imgDialog.innerHTML =
        '<div class="dlg__inner">' +
          '<button type="button" class="dlg__x" data-close aria-label="Закрыть">✕</button>' +
          '<button type="button" class="dlg-img__nav dlg-img__nav--prev" data-gal-prev aria-label="Предыдущее фото">‹</button>' +
          '<img alt="">' +
          '<button type="button" class="dlg-img__nav dlg-img__nav--next" data-gal-next aria-label="Следующее фото">›</button>' +
          '<div class="dlg-img__cap"></div>' +
        '</div>';
      document.body.appendChild(imgDialog);
      imgDialog.addEventListener('click', function (e) {
        if (e.target === imgDialog) imgDialog.close();
        if (e.target.closest('[data-gal-prev]')) showImg(imgIndex - 1);
        if (e.target.closest('[data-gal-next]')) showImg(imgIndex + 1);
        if (e.target.closest('[data-close]')) imgDialog.close();
      });
      imgDialog.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') showImg(imgIndex - 1);
        if (e.key === 'ArrowRight') showImg(imgIndex + 1);
      });
    }
    return imgDialog;
  }
  function showImg(i) {
    var list = galleryList(galGroup);
    if (!list.length) return;
    imgIndex = (i + list.length) % list.length;
    var d = ensureImgDialog();
    var item = list[imgIndex];
    var img = $('img', d); img.src = item.src; img.alt = item.alt || '';
    $('.dlg-img__cap', d).textContent = (imgIndex + 1) + ' / ' + list.length + ' — ' + (item.alt || '');
  }
  function openGallery(group, i) {
    if (typeof group === 'number') { i = group; group = 'gallery'; }
    galGroup = group || 'gallery';
    var list = galleryList(galGroup);
    if (!list.length) return;
    var d = ensureImgDialog();
    showImg(i || 0);
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  }

  /* ---------- global click delegation ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-doc], [data-open-service], [data-open-doctor], [data-gallery-index], [data-book-service], [data-book-doctor], [data-close], [data-open-gallery]');
    if (!t) return;
    if (t.hasAttribute('data-doc')) {
      e.preventDefault();
      openDoc(t.getAttribute('data-doc'), t.getAttribute('data-doc-title') || t.textContent.trim());
      return;
    }
    if (t.hasAttribute('data-open-service')) { e.preventDefault(); openService(t.getAttribute('data-open-service')); return; }
    if (t.hasAttribute('data-open-doctor')) { e.preventDefault(); openDoctor(t.getAttribute('data-open-doctor')); return; }
    if (t.hasAttribute('data-gallery-index')) { e.preventDefault(); openGallery(t.getAttribute('data-gallery-group') || 'gallery', +t.getAttribute('data-gallery-index')); return; }
    if (t.hasAttribute('data-open-gallery')) { e.preventDefault(); openGallery(t.getAttribute('data-gallery-group') || 'gallery', 0); return; }
    if (t.hasAttribute('data-book-service')) {
      e.preventDefault();
      var doc = t.getAttribute('data-book-doctor') || undefined;
      book({ service: t.getAttribute('data-book-service'), doctor: doc });
      return;
    }
    if (t.hasAttribute('data-book-doctor')) { e.preventDefault(); book({ doctor: t.getAttribute('data-book-doctor') }); return; }
    if (t.hasAttribute('data-close')) {
      e.preventDefault();
      var d = t.closest('dialog'); if (d) d.close();
      return;
    }
  });

  /* ---------- reveal on scroll ---------- */
  function initReveal() {
    var els = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initReveal); else initReveal();

  window.StomUI = {
    openDoc: openDoc, openService: openService, openDoctor: openDoctor, openGallery: openGallery,
    closeAllDialogs: closeAllDialogs, initReveal: initReveal
  };
  window.NazheliUI = window.StomUI;
})();
