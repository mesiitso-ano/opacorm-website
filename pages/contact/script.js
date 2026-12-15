/* ════════════════════════════════════════════════════════════════════════
   CONTACT — pages/contact/script.js
══════════════════════════════════════════════════════════════════════════ */

function initContact() {
  var btn    = document.getElementById('assistance-btn');
  var form   = document.getElementById('assistance-form');
  var send   = document.getElementById('assistance-send');
  var cancel = document.getElementById('assistance-cancel');
  var inputEmail   = document.getElementById('assistance-email');
  var inputMessage = document.getElementById('assistance-message');

  if (!btn || !form) return;

  // Ouvrir / fermer le formulaire
  btn.addEventListener('click', function() {
    var isOpen = form.classList.contains('open');
    if (isOpen) {
      closeForm();
    } else {
      openForm();
    }
  });

  // Annuler
  if (cancel) {
    cancel.addEventListener('click', function() {
      closeForm();
    });
  }

  // Envoyer via mailto
  if (send) {
    send.addEventListener('click', function() {
      var email   = inputEmail   ? inputEmail.value.trim()   : '';
      var message = inputMessage ? inputMessage.value.trim() : '';

      // Validation simple
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        inputEmail.focus();
        inputEmail.style.borderColor = '#e00';
        return;
      }
      if (inputEmail) inputEmail.style.borderColor = '';

      // Construction du mailto
      var dest    = 'dommesiitsobonaventure@opacorm.com';
      var subject = encodeURIComponent('Assistance Opacorm — ' + email);
      var body    = encodeURIComponent(
        'Demande d\'assistance\n' +
        'De : ' + email + '\n\n' +
        (message || '(aucun message)')
      );

      window.location.href = 'mailto:' + dest +
        '?subject=' + subject +
        '&body=' + body;

      closeForm();
    });
  }

  function openForm() {
    form.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    if (inputEmail) setTimeout(function() { inputEmail.focus(); }, 300);
  }

  function closeForm() {
    form.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    if (inputEmail)   inputEmail.value   = '';
    if (inputMessage) inputMessage.value = '';
    if (inputEmail)   inputEmail.style.borderColor = '';
  }
}

document.addEventListener('DOMContentLoaded', initContact);
