/* ════════════════════════════════════════════════════════════════════════
   PRODUCTS — pages/products/script.js
   Chargé dynamiquement par app.js après injection du fragment.
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

(function initProducts() {
  /* Ouvrir un panneau produit au clic sur l'icône */
  document.querySelectorAll('.product-icon-wrap:not(.product-icon-wrap--muted)').forEach(function(wrap) {
    wrap.addEventListener('click', function() {
      var appId   = wrap.dataset.app;
      var panel   = document.getElementById('panel-' + appId);
      var overlay = document.getElementById('overlay-' + appId);
      if (!panel) return;

      var isOpen = panel.classList.contains('open');

      /* Fermer tous les panneaux ouverts */
      document.querySelectorAll('.product-panel').forEach(function(p) {
        p.classList.remove('open');
      });
      document.querySelectorAll('.product-overlay').forEach(function(o) {
        o.classList.remove('open');
      });

      if (!isOpen) {
        panel.classList.add('open');

        /* Positionner le panneau à côté de l'icône */
        var rect   = wrap.getBoundingClientRect();
        var panelW = 480;
        var margin = 16;
        var left   = rect.right + margin;
        var top    = rect.top;

        if (left + panelW > window.innerWidth - margin) {
          left = rect.left - panelW - margin;
        }
        if (top + panel.offsetHeight > window.innerHeight - margin) {
          top = window.innerHeight - panel.offsetHeight - margin;
        }
        if (top < 70) top = 70;

        panel.style.left      = left + 'px';
        panel.style.top       = top + 'px';
        panel.style.transform = 'none';

        if (overlay) overlay.classList.add('open');
      }
    });
  });

  /* Fermeture du panneau */
  document.querySelectorAll('[data-close]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var id      = btn.dataset.close;
      var panel   = document.getElementById('panel-' + id);
      var overlay = document.getElementById('overlay-' + id);
      if (panel)   panel.classList.remove('open');
      if (overlay) overlay.classList.remove('open');
    });
  });

  /* Fermer si clic sur l'overlay */
  document.querySelectorAll('.product-overlay').forEach(function(o) {
    o.addEventListener('click', function() {
      document.querySelectorAll('.product-panel').forEach(function(p) {
        p.classList.remove('open');
      });
      o.classList.remove('open');
    });
  });
})();
