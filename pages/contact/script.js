/* ════════════════════════════════════════════════════════════════════════
   CONTACT — pages/contact/script.js
   Envoi via Web3Forms (pas de backend requis)
   Clé API : 3481c2ae-b1bf-4a73-adaf-e02da91d0d4b
══════════════════════════════════════════════════════════════════════════ */

function initContact() {
  var btn          = document.getElementById('assistance-btn');
  var form         = document.getElementById('assistance-form');
  var send         = document.getElementById('assistance-send');
  var cancel       = document.getElementById('assistance-cancel');
  var inputEmail   = document.getElementById('assistance-email');
  var inputMessage = document.getElementById('assistance-message');

  if (!btn || !form) return;

  /* ── Ouvrir / fermer l'accordéon ─────────────────────────────── */
  btn.addEventListener('click', function () {
    form.classList.contains('open') ? closeForm() : openForm();
  });

  if (cancel) {
    cancel.addEventListener('click', closeForm);
  }

  /* ── Envoi via Web3Forms ─────────────────────────────────────── */
  if (send) {
    send.addEventListener('click', function () {
      var email   = inputEmail   ? inputEmail.value.trim()   : '';
      var message = inputMessage ? inputMessage.value.trim() : '';

      /* Validation email */
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        inputEmail.focus();
        inputEmail.style.borderColor = '#e00';
        return;
      }
      inputEmail.style.borderColor = '';

      /* Désactiver le bouton pendant l'envoi */
      send.disabled = true;
      send.textContent = 'Envoi...';

      /* Requête Web3Forms */
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          access_key: '3481c2ae-b1bf-4a73-adaf-e02da91d0d4b',
          subject:    'Assistance Opacorm — ' + email,
          from_name:  'Site Opacorm',
          email:      email,
          message:    message || '(aucun message)'
        })
      })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data.success) {
          /* Succès — message de confirmation */
          showStatus('Message envoyé. Nous vous répondrons bientôt.', 'ok');
          closeForm();
        } else {
          /* Erreur retournée par Web3Forms */
          showStatus('Erreur lors de l\'envoi. Réessayez.', 'err');
          resetSendBtn();
        }
      })
      .catch(function () {
        showStatus('Pas de connexion. Réessayez.', 'err');
        resetSendBtn();
      });
    });
  }

  /* ── Helpers ─────────────────────────────────────────────────── */
  function openForm() {
    form.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    if (inputEmail) setTimeout(function () { inputEmail.focus(); }, 300);
  }

  function closeForm() {
    form.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    if (inputEmail)   inputEmail.value   = '';
    if (inputMessage) inputMessage.value = '';
    if (inputEmail)   inputEmail.style.borderColor = '';
    resetSendBtn();
    removeStatus();
  }

  function resetSendBtn() {
    send.disabled = false;
    send.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="22" y1="2" x2="11" y2="13"/>' +
        '<polygon points="22 2 15 22 11 13 2 9 22 2"/>' +
      '</svg> Envoyer';
  }

  function showStatus(text, type) {
    removeStatus();
    var el = document.createElement('p');
    el.id = 'assistance-status';
    el.textContent = text;
    el.style.cssText =
      'margin-top:10px;font-size:13px;font-weight:600;' +
      (type === 'ok'
        ? 'color:#1a7a1a;'
        : 'color:#cc0000;');
    var wrap = document.getElementById('assistance-form');
    if (wrap) wrap.parentNode.insertBefore(el, wrap.nextSibling);
  }

  function removeStatus() {
    var el = document.getElementById('assistance-status');
    if (el) el.remove();
  }
}

document.addEventListener('DOMContentLoaded', initContact);
