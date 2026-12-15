/* ════════════════════════════════════════════════════════════════════════
   CONTACT — pages/contact/script.js
   Chargé dynamiquement par app.js après injection du fragment.
   Envoi via backend Node.js sur Render (POST https://api-opacorm.onrender.com/send)
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

/* URL du backend Render — à mettre à jour quand le service est créé */
var BACKEND_URL = 'https://opacorm-website.onrender.com/send';

(function initContact() {

  /* ── Éléments ──────────────────────────────────────────────────── */
  var fieldNom       = document.getElementById('contact-nom');
  var fieldPrenom    = document.getElementById('contact-prenom');
  var fieldEmail     = document.getElementById('contact-email');
  var fieldTel       = document.getElementById('contact-telephone');
  var fieldObjet     = document.getElementById('contact-objet');
  var fieldMessage   = document.getElementById('contact-message');
  var filesInput     = document.getElementById('contact-files-input');
  var filesDrop      = document.getElementById('contact-files-drop');
  var filesPreview   = document.getElementById('contact-files-preview');
  var statusEl       = document.getElementById('contact-status');
  var submitBtn      = document.getElementById('contact-submit');
  var toolbar        = document.getElementById('contact-toolbar');
  var footer         = document.getElementById('contact-footer');

  if (!submitBtn) return;

  /* ── Tableau des fichiers sélectionnés ─────────────────────────── */
  var selectedFiles = [];

  /* ── Barre de mise en forme (contenteditable) ──────────────────── */
  if (toolbar && fieldMessage) {
    toolbar.addEventListener('mousedown', function(e) {
      var btn = e.target.closest('.contact-toolbar-btn');
      if (!btn) return;
      e.preventDefault(); /* conserver le focus sur l'éditeur */

      var cmd = btn.dataset.cmd;
      if (cmd) {
        document.execCommand(cmd, false, null);
        fieldMessage.focus();
      }
    });

    /* Mettre à jour l'état actif des boutons selon la sélection */
    fieldMessage.addEventListener('keyup', syncToolbar);
    fieldMessage.addEventListener('mouseup', syncToolbar);
    fieldMessage.addEventListener('selectionchange', syncToolbar);
  }

  function syncToolbar() {
    if (!toolbar) return;
    var cmds = ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList'];
    cmds.forEach(function(cmd) {
      var btn = toolbar.querySelector('[data-cmd="' + cmd + '"]');
      if (btn) {
        btn.classList.toggle('active', document.queryCommandState(cmd));
      }
    });
  }

  /* ── Gestion des fichiers ───────────────────────────────────────── */
  if (filesInput) {
    filesInput.addEventListener('change', function() {
      addFiles(Array.from(filesInput.files));
      filesInput.value = ''; /* reset pour permettre de re-sélectionner le même fichier */
    });
  }

  if (filesDrop) {
    /* Clic sur la zone → ouvrir le sélecteur */
    filesDrop.addEventListener('click', function(e) {
      if (e.target.closest('.contact-files-browse')) return; /* le label s'en charge */
      filesInput.click();
    });

    /* Drag & drop */
    filesDrop.addEventListener('dragover', function(e) {
      e.preventDefault();
      filesDrop.classList.add('dragover');
    });

    filesDrop.addEventListener('dragleave', function() {
      filesDrop.classList.remove('dragover');
    });

    filesDrop.addEventListener('drop', function(e) {
      e.preventDefault();
      filesDrop.classList.remove('dragover');
      addFiles(Array.from(e.dataTransfer.files));
    });
  }

  function addFiles(newFiles) {
    newFiles.forEach(function(f) {
      /* Éviter les doublons par nom */
      var exists = selectedFiles.some(function(sf) { return sf.name === f.name && sf.size === f.size; });
      if (!exists) {
        selectedFiles.push(f);
        renderFileItem(f);
      }
    });
  }

  function renderFileItem(file) {
    if (!filesPreview) return;

    var item = document.createElement('div');
    item.className = 'contact-file-item';
    item.dataset.name = file.name;

    var isImage = file.type.startsWith('image/');

    if (isImage) {
      var reader = new FileReader();
      reader.onload = function(e) {
        var img = document.createElement('img');
        img.src = e.target.result;
        img.className = 'contact-file-thumb';
        img.alt = file.name;
        item.prepend(img);
      };
      reader.readAsDataURL(file);
    } else {
      var iconWrap = document.createElement('div');
      iconWrap.className = 'contact-file-icon';
      iconWrap.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
      item.appendChild(iconWrap);
    }

    var name = document.createElement('span');
    name.className = 'contact-file-name';
    name.textContent = file.name;
    item.appendChild(name);

    var removeBtn = document.createElement('button');
    removeBtn.className = 'contact-file-remove';
    removeBtn.innerHTML = '&#10005;';
    removeBtn.title = 'Supprimer';
    removeBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      selectedFiles = selectedFiles.filter(function(f) { return !(f.name === file.name && f.size === file.size); });
      item.remove();
    });
    item.appendChild(removeBtn);

    filesPreview.appendChild(item);
  }

  /* ── Validation ─────────────────────────────────────────────────── */
  function validate() {
    var ok = true;

    [fieldNom, fieldPrenom, fieldEmail, fieldObjet].forEach(function(el) {
      if (!el) return;
      if (!el.value.trim()) {
        el.classList.add('error');
        ok = false;
      } else {
        el.classList.remove('error');
      }
    });

    if (fieldEmail && fieldEmail.value.trim()) {
      var re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!re.test(fieldEmail.value.trim())) {
        fieldEmail.classList.add('error');
        ok = false;
      }
    }

    return ok;
  }

  /* ── Envoi du formulaire ─────────────────────────────────────────── */
  if (submitBtn) {
    submitBtn.addEventListener('click', function() {
      clearStatus();

      if (!validate()) {
        setStatus('Veuillez remplir tous les champs obligatoires.', 'err');
        return;
      }

      /* Construire FormData (supporte les fichiers) */
      var fd = new FormData();
      fd.append('nom',       fieldNom    ? fieldNom.value.trim()    : '');
      fd.append('prenom',    fieldPrenom ? fieldPrenom.value.trim() : '');
      fd.append('email',     fieldEmail  ? fieldEmail.value.trim()  : '');
      fd.append('telephone', fieldTel    ? fieldTel.value.trim()    : '');
      fd.append('objet',     fieldObjet  ? fieldObjet.value.trim()  : '');
      /* message HTML depuis contenteditable */
      fd.append('message',   fieldMessage ? fieldMessage.innerHTML  : '');

      selectedFiles.forEach(function(file) {
        fd.append('files', file, file.name);
      });

      /* Désactiver le bouton pendant l'envoi */
      submitBtn.disabled = true;
      submitBtn.textContent = 'Envoi en cours...';

      fetch(BACKEND_URL, { method: 'POST', body: fd })
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (data.success) {
            setStatus('Message envoyé avec succès. Nous vous répondrons bientôt !', 'ok');
            resetForm();
          } else {
            setStatus('Erreur lors de l\'envoi : ' + (data.error || 'Réessayez.'), 'err');
            resetSubmitBtn();
          }
        })
        .catch(function() {
          setStatus('Pas de connexion au serveur. Réessayez dans quelques instants.', 'err');
          resetSubmitBtn();
        });
    });
  }

  /* ── Helpers ─────────────────────────────────────────────────────── */
  function resetForm() {
    [fieldNom, fieldPrenom, fieldEmail, fieldTel, fieldObjet].forEach(function(el) {
      if (el) { el.value = ''; el.classList.remove('error'); }
    });
    if (fieldMessage) fieldMessage.innerHTML = '';
    selectedFiles = [];
    if (filesPreview) filesPreview.innerHTML = '';
    resetSubmitBtn();
  }

  function resetSubmitBtn() {
    if (!submitBtn) return;
    submitBtn.disabled = false;
    submitBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="22" y1="2" x2="11" y2="13"/>' +
        '<polygon points="22 2 15 22 11 13 2 9 22 2"/>' +
      '</svg> Envoyer le message';
  }

  function setStatus(text, type) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = 'contact-status ' + type;
  }

  function clearStatus() {
    if (!statusEl) return;
    statusEl.textContent = '';
    statusEl.className = 'contact-status';
  }

  /* ── Footer scroll-triggered reveal (IntersectionObserver) ────────── */
  if (footer) {
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          footer.classList.add('visible');
          observer.disconnect(); /* déclenche une seule fois */
        }
      });
    }, {
      root:      document.getElementById('page-slot'),
      threshold: 0.2
    });

    observer.observe(footer);
  }

})();
