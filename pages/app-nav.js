/* app-nav.js — Burger mobile uniquement (SPA : nav geree par app.js) */
(function () {
  var toggle = document.getElementById('navToggle');
  var links  = document.querySelector('.nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', function () {
    links.classList.toggle('open');
  });

  links.querySelectorAll('button, a').forEach(function (el) {
    el.addEventListener('click', function () {
      links.classList.remove('open');
    });
  });
}());
