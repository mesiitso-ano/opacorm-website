# Design — Opacorm Logo Mission Page

## Changements HTML (index.html)

### Section #about — ajout du logo

Après le bloc `.pillars` existant, ajouter :

```html
<div class="mission-logo">
  <img src="opacorm.svg" alt="Logo Opacorm" />
</div>
```

Le logo est inséré en tant qu enfant direct de `.page-inner`, après `.pillars`.

## Changements CSS (styles.css)

### Ajout dans la section PAGE 2 — MISSION

```css
/* Logo centré sous les piliers */
.mission-logo {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 24px;
}
.mission-logo img {
  height: 90px;
  width: auto;
  display: block;
  flex-shrink: 0;
  object-fit: contain;
}
```

Justification des valeurs :
- margin-top: 24px — espace respiratoire après les piliers
- height: 90px — estimation de l espace disponible (viewport ~700px, nav 64px, heading ~110px, pillars ~180px, margin ~100px, reste ~90px)
- object-fit: contain — préserve les proportions SVG sans déformer

## Fichier texte notes (NOTES_LOGO_DIMENSIONS.txt)

Contenu exact à écrire :

```
DIMENSIONS DU LOGO HERO - PAGE 1 (index.html)
Mémorisées le 2026-12-13
Source : index.html, section #hero, div.hero-logo-block

Bloc conteneur (.hero-logo-block) :
  width  : 480px
  height : 530px
  style  : position:relative

Image noire (logo_dans_word.files/logo_dans_word1.png) :
  width  : 415px
  height : 415px
  top    : 0
  left   : 0
  style  : position:absolute; object-fit:contain

Image rouge (logo_dans_word.files/logo_dans_word0.png) :
  width  : 300px
  height : 300px
  top    : 125px
  left   : 20px
  style  : position:absolute; object-fit:contain
```

## Fichier suppressions
- Supprimer : `logo_opacorm.html`
- Conserver : `logo_dans_word.files/` (entier)

## Git
- Branch : main
- Commit message : "feat: add opacorm.svg on mission page, remove logo_opacorm.html"
- Push : origin main

## Cahier de charges (CAHIER_DE_CHARGES.md)
Format tableau Markdown :

| Timestamp ISO 8601 | Priorité | Action | Fichier | Détail |
|--------------------|----------|--------|---------|--------|
