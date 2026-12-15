# Architecture Opacorm — 2025-07-14

## Structure des fichiers

```
Opacorm/
├── index.html              ← Shell SPA : nav + #page-slot + dots uniquement
├── styles.css              ← Reset, variables, nav, #page-slot, dots UNIQUEMENT
├── app.js                  ← Navigation SPA par fetch injection + orb
├── vercel.json             ← Config Vercel (cleanUrls, headers sécurité)
│
├── pages/
│   ├── hero/
│   │   ├── section.html   ← Fragment HTML injecté dans #page-slot
│   │   ├── style.css      ← Styles propres à Hero (aucune classe partagée)
│   │   └── script.js      ← Script propre à Hero (chargé dynamiquement)
│   ├── about/             ← Même structure
│   ├── products/          ← Même structure
│   └── contact/           ← Même structure
│
└── api/
    ├── server.js          ← Backend Express + Multer + Nodemailer
    ├── package.json
    └── .gitignore
```

## Règles de mise en page (NE PAS VIOLER)

### Règle 1 — Isolation totale des pages
Chaque page est un fichier `section.html` autonome. Ce qui se passe dans une page n'affecte jamais une autre.

### Règle 2 — Chaque élément est libre dans sa div
Tout bouton, cadre ou section = sa propre `div`, sa propre `class`, son propre CSS.
Aucun style imposé par un parent.
Le conteneur positionne, l'élément se dimensionne selon son contenu.

### Règle 3 — styles.css ne contient que le global
`styles.css` = reset + `:root` + `.nav-*` + `#page-slot` + `.dots`
INTERDIT dans styles.css : `.btn`, `.page-inner`, `.page-heading`, `.page-label`
Chaque page définit ses équivalents avec ses propres classes préfixées.

### Règle 4 — Préfixes de classes par page
- Hero :     `.hero-*`
- About :    `.about-*`
- Products : `.products-*`, `.product-*`
- Contact :  `.contact-*`

## Navigation SPA

`app.js` charge chaque page via `fetch('pages/<page>/section.html')` et injecte le HTML dans `#page-slot`.
Le script de chaque page est chargé dynamiquement (`<script>` tag) après injection.
L'animation est gérée par les classes CSS `.page-section`, `.exit-up`, `.exit-down` dans `styles.css`.

### Comportement scroll
- Hero : `height: calc(100vh - var(--nav-h)); overflow: hidden` → pas de scroll
- About, Products, Contact : `min-height: calc(100vh - var(--nav-h))` → scroll si contenu dépasse

## Backend (Render)

URL de production : `https://api-opacorm.onrender.com`
Endpoint : `POST /send`
Payload : FormData (nom, prenom, email, telephone, objet, message HTML, files[])
Variables Render : SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, DEST_EMAIL, ALLOWED_ORIGIN

## Formulaire Contact

Champs : Email, Nom, Prénom, Téléphone, Objet, Message (contenteditable riche), Pièces jointes
Barre d'outils : Gras, Italique, Souligné, Liste à puces, Liste numérotée, Effacer la mise en forme
Fichiers : drag & drop + parcourir, prévisualisation images, suppression individuelle
Footer : scroll-triggered reveal via `IntersectionObserver` (opacity + translateY)
