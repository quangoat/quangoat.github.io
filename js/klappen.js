/* Aufklappen, Menü, Großansicht der Bilder und die alten Links wie #camunda */
(function () {
  'use strict';
  var ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var alle = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };

  /* ---------- Fächer ---------- */

  // Alles, was beim Öffnen nacheinander erscheint
  alle('.fach').forEach(function (f) {
    var innen = f.firstElementChild, teile = f.classList.contains('details') ? alle('.reihe', innen) : [];
    if (!teile.length) [].forEach.call(innen.children, function (k) { if (/^(UL|DIV)$/.test(k.tagName) && k.children.length) teile = teile.concat([].slice.call(k.children)); else teile.push(k); });
    teile.forEach(function (t, i) { t.classList.add('kommt'); t.style.setProperty('--k', Math.min(i, 12)); }); f._teile = teile;
  });

  function klappen(knopf, auf) {
    var f = document.getElementById(knopf.getAttribute('aria-controls'));
    if (auf === undefined) auf = knopf.getAttribute('aria-expanded') !== 'true';
    if (auf === (knopf.getAttribute('aria-expanded') === 'true')) return;
    knopf.setAttribute('aria-expanded', auf); f.classList.toggle('offen', auf);
    f._teile.forEach(function (t) { t.classList.toggle('da', auf); });
    // Das 3D-Objekt daneben dreht sich mit
    var platz = knopf.closest('.projekt') && knopf.closest('.projekt').querySelector('.platz');
    if (platz) platz.dispatchEvent(new CustomEvent('anstoss', { detail: auf ? 1 : -0.6 }));
    // Wird weiter oben zugeklappt, bleibt der Knopf im Bild
    if (!auf && knopf.getBoundingClientRect().top < 0) knopf.scrollIntoView({ block: 'center', behavior: ruhig ? 'auto' : 'smooth' });
  }
  alle('.mehr, .zeile').forEach(function (k) { k.addEventListener('click', function () { klappen(k); }); });

  /* ---------- Links auf ein Projekt, auch die alten ---------- */

  var ALT = { camunda: ['packtotheroots', 2], uipath: ['packtotheroots', 3] };
  function ausAdresse() {
    var id = decodeURIComponent(location.hash.slice(1)), z = ALT[id] || [id, 0], karte = id && document.getElementById(z[0]);
    if (!karte || !karte.classList.contains('haupt')) return;
    klappen(karte.querySelector('.mehr'), true);
    var reihe = z[1] ? document.querySelector('[aria-controls="' + z[0] + '-' + z[1] + '"]') : null; if (reihe) klappen(reihe, true);
    setTimeout(function () { (reihe || karte).scrollIntoView({ block: reihe ? 'center' : 'start', behavior: ruhig ? 'auto' : 'smooth' }); }, ruhig ? 0 : 620);
  }
  addEventListener('hashchange', ausAdresse); ausAdresse();

  /* ---------- Menü ---------- */

  var liste = document.querySelector('.liste'), knopf = liste.querySelector('.listenknopf');
  alle('.ausklapp a', liste).forEach(function (a, i) { a.style.setProperty('--k', i); a.addEventListener('click', function () { menue(false); }); });
  function menue(auf) { liste.classList.toggle('offen', auf); knopf.setAttribute('aria-expanded', auf); }
  knopf.addEventListener('click', function () { menue(knopf.getAttribute('aria-expanded') !== 'true'); });
  document.addEventListener('pointerdown', function (e) { if (!liste.contains(e.target)) menue(false); });
  liste.addEventListener('focusout', function (e) { if (e.relatedTarget && !liste.contains(e.relatedTarget)) menue(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && liste.classList.contains('offen')) { menue(false); knopf.focus(); } });

  /* ---------- Bilder in groß ---------- */

  var d = document.querySelector('.gross-bild'), bild = d.querySelector('img'), text = d.querySelector('figcaption'), reihe = [], nr = 0, schliesst = false;
  function zeigen(n, richtung) {
    nr = (n + reihe.length) % reihe.length; var k = reihe[nr].querySelector('img');
    bild.src = reihe[nr].getAttribute('href'); bild.width = k.getAttribute('width'); bild.height = k.getAttribute('height'); bild.alt = k.alt; text.textContent = k.alt;
    if (richtung && !ruhig) bild.animate([{ opacity: 0, transform: 'translateX(' + richtung * 60 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  // Das Bild wächst aus seiner Vorschau heraus und schrumpft dorthin zurück
  function flug() {
    var a = reihe[nr].getBoundingClientRect(), b = bild.getBoundingClientRect(); if (!b.width || !a.width) return null;
    return { transform: 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px) scale(' + Math.min(a.width / b.width, 1) + ')', opacity: 0.3 };
  }
  function zu() {
    if (schliesst) return; var von = ruhig ? null : flug(); if (!von) { d.close(); return; }
    schliesst = true; bild.animate([{ transform: 'none', opacity: 1 }, von], { duration: 260, easing: 'cubic-bezier(.4,0,.7,.4)' }).finished.finally(function () { schliesst = false; d.close(); });
  }
  alle('.gallery a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
      reihe = alle('a', a.parentElement); zeigen(reihe.indexOf(a), 0); d.showModal(); document.body.classList.add('locked');
      var von = ruhig ? null : flug(); if (von) bild.animate([von, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.2,1)' });
    });
  });
  d.querySelector('.close').addEventListener('click', zu);
  d.querySelector('.zurueck').addEventListener('click', function () { zeigen(nr - 1, -1); });
  d.querySelector('.vor').addEventListener('click', function () { zeigen(nr + 1, 1); });
  d.addEventListener('click', function (e) { if (e.target === d || e.target.tagName === 'FIGURE') zu(); });
  d.addEventListener('cancel', function (e) { e.preventDefault(); zu(); });
  d.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') zeigen(nr - 1, -1); if (e.key === 'ArrowRight') zeigen(nr + 1, 1); });
  d.addEventListener('close', function () { document.body.classList.remove('locked'); });
})();
