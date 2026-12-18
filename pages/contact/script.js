/* ════════════════════════════════════════════════════════════════════════
   CONTACT — pages/contact/script.js
   Formulaire carousel étape par étape + confettis au succès
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

var BACKEND_URL = 'https://opacorm-website.onrender.com/send';

(function initContact() {

  var track       = document.getElementById('cformTrack');
  var progressBar = document.getElementById('cformProgressBar');
  var stepCurrent = document.getElementById('cformStepCurrent');
  var btnBack     = document.getElementById('cformBack');
  var btnNext     = document.getElementById('cformNext');
  var btnSend     = document.getElementById('cformSend');
  var statusEl    = document.getElementById('contact-status');
  var toolbar     = document.getElementById('cformToolbar');
  var msgEditor   = document.getElementById('cf-message');
  var filesInput  = document.getElementById('cform-files-input');
  var filesDrop   = document.getElementById('cformFilesDrop');
  var filesPreview= document.getElementById('cformFilesPreview');
  var footer      = document.getElementById('contact-footer');

  if (!track || !btnNext) return;

  var TOTAL_STEPS  = 7;
  var currentStep  = 1;
  var selectedFiles = [];

  /* ── Sélecteur de pays ───────────────────────────────────────────── */
  var COUNTRIES = [
    { flag:'🇨🇩', name:'RD Congo',          code:'+243' },
    { flag:'🇨🇬', name:'Congo Brazzaville', code:'+242' },
    { flag:'🇧🇯', name:'Bénin',             code:'+229' },
    { flag:'🇹🇬', name:'Togo',              code:'+228' },
    { flag:'🇸🇳', name:'Sénégal',           code:'+221' },
    { flag:'🇨🇮', name:"Côte d'Ivoire",     code:'+225' },
    { flag:'🇬🇭', name:'Ghana',             code:'+233' },
    { flag:'🇨🇲', name:'Cameroun',          code:'+237' },
    { flag:'🇬🇦', name:'Gabon',             code:'+241' },
    { flag:'🇧🇫', name:'Burkina Faso',      code:'+226' },
    { flag:'🇲🇱', name:'Mali',              code:'+223' },
    { flag:'🇳🇪', name:'Niger',             code:'+227' },
    { flag:'🇬🇳', name:'Guinée',            code:'+224' },
    { flag:'🇷🇼', name:'Rwanda',            code:'+250' },
    { flag:'🇧🇮', name:'Burundi',           code:'+257' },
    { flag:'🇺🇬', name:'Ouganda',           code:'+256' },
    { flag:'🇰🇪', name:'Kenya',             code:'+254' },
    { flag:'🇹🇿', name:'Tanzanie',          code:'+255' },
    { flag:'🇿🇦', name:'Afrique du Sud',    code:'+27'  },
    { flag:'🇳🇬', name:'Nigeria',           code:'+234' },
    { flag:'🇪🇹', name:'Éthiopie',          code:'+251' },
    { flag:'🇲🇦', name:'Maroc',             code:'+212' },
    { flag:'🇩🇿', name:'Algérie',           code:'+213' },
    { flag:'🇹🇳', name:'Tunisie',           code:'+216' },
    { flag:'🇫🇷', name:'France',            code:'+33'  },
    { flag:'🇧🇪', name:'Belgique',          code:'+32'  },
    { flag:'🇨🇭', name:'Suisse',            code:'+41'  },
    { flag:'🇨🇦', name:'Canada',            code:'+1'   },
    { flag:'🇺🇸', name:'États-Unis',        code:'+1'   },
    { flag:'🇬🇧', name:'Royaume-Uni',       code:'+44'  },
    { flag:'🇩🇪', name:'Allemagne',         code:'+49'  },
    { flag:'🇪🇸', name:'Espagne',           code:'+34'  },
    { flag:'🇵🇹', name:'Portugal',          code:'+351' },
    { flag:'🇧🇷', name:'Brésil',            code:'+55'  },
    { flag:'🇨🇳', name:'Chine',             code:'+86'  },
    { flag:'🇯🇵', name:'Japon',             code:'+81'  },
    { flag:'🇮🇳', name:'Inde',              code:'+91'  }
  ];

  var selectedCountry = COUNTRIES[0];

  function initCountrySelector() {
    var selectEl  = document.getElementById('cformCountrySelect');
    var flagEl    = document.getElementById('cformFlag');
    var codeEl    = document.getElementById('cformCode');
    var dropdown  = document.getElementById('cformDropdown');
    var searchEl  = document.getElementById('cformCountrySearch');
    var listEl    = document.getElementById('cformCountryList');

    if (!selectEl) return;

    /* Détacher le popup dans <body> : position fixed, insensible au
       transform du carousel et au overflow:hidden de la fenêtre. */
    Array.prototype.forEach.call(
      document.querySelectorAll('#cformDropdown'),
      function(oldEl) { if (oldEl !== dropdown) oldEl.remove(); }
    );
    document.body.appendChild(dropdown);

    function closeDropdown() {
      selectEl.classList.remove('open');
      dropdown.classList.remove('open');
    }

    function positionDropdown() {
      var r = selectEl.getBoundingClientRect();
      var w = dropdown.offsetWidth  || 280;
      dropdown.style.left = Math.max(8, Math.min(r.left, window.innerWidth  - w - 8)) + 'px';
      dropdown.style.top  = (r.bottom + 8) + 'px';
    }

    function openDropdown() {
      selectEl.classList.add('open');
      dropdown.classList.add('open');
      positionDropdown();
      renderList('');
      setTimeout(function() { searchEl.focus(); }, 50);
    }

    function renderList(filter) {
      listEl.innerHTML = '';
      var filtered = filter
        ? COUNTRIES.filter(function(c) {
            var q = filter.toLowerCase();
            return c.name.toLowerCase().includes(q) || c.code.includes(q);
          })
        : COUNTRIES;

      filtered.forEach(function(c) {
        var item = document.createElement('div');
        item.className = 'cform-country-item' + (c === selectedCountry ? ' selected' : '');
        item.innerHTML =
          '<span class="cform-country-item-flag">' + c.flag + '</span>' +
          '<span class="cform-country-item-name">' + c.name + '</span>' +
          '<span class="cform-country-item-code">' + c.code + '</span>';
        item.addEventListener('click', function(e) {
          e.stopPropagation();
          selectedCountry = c;
          flagEl.textContent = c.flag;
          codeEl.textContent = c.code;
          closeDropdown();
          /* Formatter le numéro si déjà saisi */
          formatTelInput();
        });
        listEl.appendChild(item);
      });
    }

    /* Ouvrir/fermer */
    selectEl.addEventListener('click', function(e) {
      if (e.target.closest('.cform-country-dropdown')) return;
      if (selectEl.classList.contains('open')) closeDropdown();
      else openDropdown();
    });

    /* Fermer si clic ailleurs */
    document.addEventListener('click', function(e) {
      if (!selectEl.contains(e.target) && !dropdown.contains(e.target)) {
        closeDropdown();
      }
    });

    /* Recherche */
    if (searchEl) {
      searchEl.addEventListener('input', function() {
        renderList(searchEl.value);
      });
    }

    renderList('');
  }

  /* Formater le numéro avec espaces selon l'indicatif */
  function formatTelInput() {
    var input = document.getElementById('cf-tel');
    if (!input) return;
    var raw = input.value.replace(/\D/g, '');
    /* Regrouper en blocs de 2-3 selon la longueur */
    var formatted = raw.replace(/(\d{2})(?=\d)/g, '$1 ').trim();
    input.value = formatted;
  }

  /* Init sélecteur + format auto à la frappe */
  initCountrySelector();

  var telInput = document.getElementById('cf-tel');
  if (telInput) {
    telInput.addEventListener('input', function() {
      var raw = telInput.value.replace(/\D/g, '');
      var formatted = raw.replace(/(\d{2})(?=\d)/g, '$1 ').trim();
      if (telInput.value !== formatted) telInput.value = formatted;
    });
  }

  /* ── Toolbar message riche ───────────────────────────────────────── */
  if (toolbar && msgEditor) {
    toolbar.addEventListener('mousedown', function(e) {
      var btn = e.target.closest('.cform-toolbar-btn');
      if (!btn) return;
      e.preventDefault();
      var cmd = btn.dataset.cmd;
      if (cmd) { document.execCommand(cmd, false, null); msgEditor.focus(); }
    });
    msgEditor.addEventListener('keyup',   syncToolbar);
    msgEditor.addEventListener('mouseup', syncToolbar);
    msgEditor.addEventListener('focus',   function() { toolbar.classList.add('focused'); });
    msgEditor.addEventListener('blur',    function() { toolbar.classList.remove('focused'); });
  }

  function syncToolbar() {
    if (!toolbar) return;
    ['bold','italic','underline','insertUnorderedList'].forEach(function(cmd) {
      var b = toolbar.querySelector('[data-cmd="' + cmd + '"]');
      if (b) b.classList.toggle('active', document.queryCommandState(cmd));
    });
  }

  /* ── Fichiers ────────────────────────────────────────────────────── */
  if (filesInput) {
    filesInput.addEventListener('change', function() {
      addFiles(Array.from(filesInput.files));
      filesInput.value = '';
    });
  }

  if (filesDrop) {
    filesDrop.addEventListener('click', function(e) {
      if (e.target.closest('.cform-files-browse')) return;
      filesInput.click();
    });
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
    item.className  = 'cform-file-item';
    item.dataset.name = file.name;

    if (file.type.startsWith('image/')) {
      var reader = new FileReader();
      reader.onload = function(e) {
        var img = document.createElement('img');
        img.src = e.target.result;
        img.className = 'cform-file-thumb';
        img.alt = file.name;
        item.prepend(img);
      };
      reader.readAsDataURL(file);
    } else {
      var iconWrap = document.createElement('div');
      iconWrap.className = 'cform-file-icon';
      iconWrap.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
      item.appendChild(iconWrap);
    }

    var name = document.createElement('span');
    name.className   = 'cform-file-name';
    name.textContent = file.name;
    item.appendChild(name);

    var rmBtn = document.createElement('button');
    rmBtn.className   = 'cform-file-remove';
    rmBtn.innerHTML   = '✕';
    rmBtn.title       = 'Supprimer';
    rmBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      selectedFiles = selectedFiles.filter(function(f2) { return !(f2.name === file.name && f2.size === file.size); });
      item.remove();
    });
    item.appendChild(rmBtn);
    filesPreview.appendChild(item);
  }

  /* ── Navigation carousel ─────────────────────────────────────────── */
  function goToStep(step) {
    if (step < 1 || step > TOTAL_STEPS) return;
    currentStep = step;

    /* Déplacer le track */
    track.style.transform = 'translateX(' + (-(step - 1) * 100) + '%)';

    /* Barre de progression */
    var pct = (step / TOTAL_STEPS) * 100;
    progressBar.style.width = pct + '%';

    /* Indicateur */
    stepCurrent.textContent = step;

    /* Boutons */
    btnBack.style.display = step > 1 ? 'inline-flex' : 'none';
    btnNext.style.display = step < TOTAL_STEPS ? 'inline-flex' : 'none';
    btnSend.style.display = step === TOTAL_STEPS ? 'inline-flex' : 'none';

    /* Focus auto sur l'input de l'étape */
    setTimeout(function() {
      var slide = track.querySelector('.cform-slide[data-step="' + step + '"]');
      if (!slide) return;
      var input = slide.querySelector('.cform-input, .cform-message-editor');
      if (input) input.focus();
    }, 420);
  }

  function validateCurrentStep() {
    clearStatus();
    var slide = track.querySelector('.cform-slide[data-step="' + currentStep + '"]');
    if (!slide) return true;

    var input = slide.querySelector('.cform-input');
    if (!input) return true; /* étapes sans input obligatoire */

    /* Étapes optionnelles */
    if (currentStep === 4 || currentStep === 7) return true;

    var val = input.value.trim();
    if (!val) {
      input.classList.add('error');
      input.focus();
      setStatus('Ce champ est obligatoire.', 'err');
      return false;
    }

    input.classList.remove('error');

    /* Validation email */
    if (currentStep === 3 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      input.classList.add('error');
      setStatus('Adresse email invalide.', 'err');
      return false;
    }

    /* Message non vide */
    if (currentStep === 6) {
      var msg = msgEditor ? msgEditor.innerText.trim() : '';
      if (!msg) {
        setStatus('Veuillez écrire un message.', 'err');
        return false;
      }
    }

    return true;
  }

  btnNext.addEventListener('click', function() {
    if (!validateCurrentStep()) return;
    goToStep(currentStep + 1);
  });

  btnBack.addEventListener('click', function() {
    goToStep(currentStep - 1);
  });

  /* Avancer avec Entrée */
  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Enter') return;
    if (currentStep === 6) return; /* message : Enter = saut de ligne */
    if (currentStep < TOTAL_STEPS) {
      if (!validateCurrentStep()) return;
      goToStep(currentStep + 1);
    }
  });

  /* ── Envoi ───────────────────────────────────────────────────────── */
  if (btnSend) {
    btnSend.addEventListener('click', function() {
      clearStatus();

      var nom    = val('cf-nom');
      var prenom = val('cf-prenom');
      var email  = val('cf-email');
      var tel    = selectedCountry ? selectedCountry.code + ' ' + val('cf-tel') : val('cf-tel');
      var objet  = val('cf-objet');
      var msg    = msgEditor ? msgEditor.innerHTML : '';

      if (!nom || !prenom || !email || !objet) {
        setStatus('Certains champs obligatoires sont vides. Revenez en arrière pour les remplir.', 'err');
        return;
      }

      btnSend.disabled    = true;
      btnSend.textContent = 'Envoi...';

      var fd = new FormData();
      fd.append('nom',       nom);
      fd.append('prenom',    prenom);
      fd.append('email',     email);
      fd.append('telephone', tel);
      fd.append('objet',     objet);
      fd.append('message',   msg);
      selectedFiles.forEach(function(f) { fd.append('files', f, f.name); });

      fetch(BACKEND_URL, { method: 'POST', body: fd })
        .then(function(r) { return r.json(); })
        .then(function(data) {
          if (data.success) {
            setStatus('Message envoyé ! Nous vous répondrons bientôt. 🎉', 'ok');
            launchConfetti();
            resetForm();
          } else {
            setStatus('Erreur : ' + (data.error || 'Réessayez.'), 'err');
            resetSendBtn();
          }
        })
        .catch(function() {
          setStatus('Pas de connexion. Réessayez dans quelques instants.', 'err');
          resetSendBtn();
        });
    });
  }

  /* ── Helpers ─────────────────────────────────────────────────────── */
  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function resetForm() {
    ['cf-nom','cf-prenom','cf-email','cf-tel','cf-objet'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) { el.value = ''; el.classList.remove('error'); }
    });
    if (msgEditor) msgEditor.innerHTML = '';
    selectedFiles = [];
    if (filesPreview) filesPreview.innerHTML = '';
    goToStep(1);
    resetSendBtn();
  }

  function resetSendBtn() {
    if (!btnSend) return;
    btnSend.disabled = false;
    btnSend.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="22" y1="2" x2="11" y2="13"/>' +
        '<polygon points="22 2 15 22 11 13 2 9 22 2"/>' +
      '</svg> Envoyer';
  }

  function setStatus(text, type) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className   = 'contact-status ' + type;
  }

  function clearStatus() {
    if (!statusEl) return;
    statusEl.textContent = '';
    statusEl.className   = 'contact-status';
  }

  /* ── Confettis ───────────────────────────────────────────────────── */
  function launchConfetti() {
    if (typeof confetti === 'undefined') {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js';
      s.onload = fireConfetti;
      document.head.appendChild(s);
    } else {
      fireConfetti();
    }
  }

  function fireConfetti() {
    /* Pluie depuis le haut — y:0 = bord supérieur de l'écran */
    var colors = ['#0a0a0a', '#cc0000', '#e60000', '#ffffff', '#ff4444'];

    /* Vague centrale */
    confetti({
      particleCount: 120,
      spread: 160,
      origin: { x: 0.5, y: 0 },
      colors: colors,
      startVelocity: 20,
      gravity: 0.6,
      ticks: 300
    });

    /* Vague gauche légèrement décalée */
    setTimeout(function() {
      confetti({
        particleCount: 60,
        spread: 100,
        origin: { x: 0.2, y: 0 },
        colors: colors,
        startVelocity: 18,
        gravity: 0.65,
        ticks: 280
      });
    }, 150);

    /* Vague droite */
    setTimeout(function() {
      confetti({
        particleCount: 60,
        spread: 100,
        origin: { x: 0.8, y: 0 },
        colors: colors,
        startVelocity: 18,
        gravity: 0.65,
        ticks: 280
      });
    }, 300);
  }

  /* ── Footer scroll-triggered ─────────────────────────────────────── */
  if (footer) {
    var obs = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) { footer.classList.add('visible'); obs.disconnect(); }
      });
    }, { root: document.getElementById('page-slot'), threshold: 0.2 });
    obs.observe(footer);
  }

  /* ── Init ────────────────────────────────────────────────────────── */
  goToStep(1);

})();


/* ── Chargement du trou noir WebGL dans la colonne droite ───────────────── */
(function loadBlackhole() {
  var s = document.createElement('script');
  s.src = 'pages/contact/blackhole-contact.js';
  s.async = true;
  document.body.appendChild(s);
}());