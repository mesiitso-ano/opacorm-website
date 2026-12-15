/* ════════════════════════════════════════════════════════════════════════
   PRODUCTS — pages/products/script.js
══════════════════════════════════════════════════════════════════════════ */

function initProducts() {
  // Ouvrir un panneau produit au clic sur l icone
  document.querySelectorAll('.app-icon-wrap:not(.muted)').forEach(function(wrap) {
    wrap.addEventListener('click', function() {
      var appId = wrap.dataset.app;
      var panel = document.getElementById('panel-' + appId);
      var overlay = document.getElementById('overlay-' + appId);
      if (!panel) return;

      var isOpen = panel.classList.contains('open');

      // Fermer tous les panneaux ouverts
      document.querySelectorAll('.app-panel').forEach(function(p) {
        p.classList.remove('open');
      });
      document.querySelectorAll('.panel-overlay').forEach(function(o) {
        o.classList.remove('open');
      });

      if (!isOpen) {
        panel.classList.add('open');

        // Positionner le panneau a cote de l icone
        var rect = wrap.getBoundingClientRect();
        var panelW = 480;
        var margin = 16;
        var left = rect.right + margin;
        var top = rect.top;

        if (left + panelW > window.innerWidth - margin) {
          left = rect.left - panelW - margin;
        }
        if (top + panel.offsetHeight > window.innerHeight - margin) {
          top = window.innerHeight - panel.offsetHeight - margin;
        }
        if (top < 70) top = 70;

        panel.style.left = left + 'px';
        panel.style.top = top + 'px';
        panel.style.transform = 'none';

        if (overlay) overlay.classList.add('open');
      }
    });
  });

  // Bouton fermeture panneau
  document.querySelectorAll('[data-close]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var id = btn.dataset.close;
      var panel = document.getElementById('panel-' + id);
      var overlay = document.getElementById('overlay-' + id);
      if (panel) panel.classList.remove('open');
      if (overlay) overlay.classList.remove('open');
    });
  });
}

document.addEventListener('DOMContentLoaded', initProducts);
