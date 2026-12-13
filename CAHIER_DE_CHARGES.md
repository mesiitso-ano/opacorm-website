# CAHIER DE CHARGES — Opacorm Website
## Projet : Integration logo opacorm.svg + nettoyage logo_opacorm.html
## Depot GitHub : https://github.com/mesiitso-ano/opacorm-website (branche main)
## Date de session : 2026-12-13

---

## Contexte

Site statique Opacorm (HTML/CSS/JS, 4 sections : Hero, Mission, Produits, Contact).  
Heberge sur Vercel via depot GitHub `mesiitso-ano/opacorm-website`.  
Objectifs de la session :
1. Memoriser les dimensions du logo hero existant (page 1) avant toute modification
2. Supprimer `logo_opacorm.html` (export Word invalide : 214 erreurs, 786 avertissements HTML, non reference dans le site)
3. Ajouter `opacorm.svg` sur la page Mission (page 2), entre les piliers et le bas de la section
4. Commiter et pousser vers GitHub (declenchement deploy Vercel automatique)

---

## Journal des operations (ordre chronologique, ISO 8601)

| # | Timestamp ISO 8601       | Priorite | Fichier / Ressource                        | Action                                                                 | Resultat           |
|---|--------------------------|----------|--------------------------------------------|------------------------------------------------------------------------|--------------------|
| 1 | 2026-12-13T16:44:04      | P0       | Projet                                     | Lecture du projet : index.html, styles.css, app.js, vercel.json, .git/config | Depot identifie : mesiitso-ano/opacorm-website (main) |
| 2 | 2026-12-13T16:44:30      | P0       | index.html                                 | Memorisation dimensions logo hero (bloc 480x530px, img noire 415x415px, img rouge 300x300px) | OK |
| 3 | 2026-12-13T16:44:45      | P0       | NOTES_LOGO_DIMENSIONS.txt (creation)       | Creation fichier de sauvegarde dimensions logo hero page 1             | Fichier cree a la racine |
| 4 | 2026-12-13T16:45:10      | P0       | NOTES_LOGO_DIMENSIONS.txt                  | Verification : image noire logo_dans_word1.png 415x415 top:0 left:0   | Confirme present   |
| 5 | 2026-12-13T16:45:30      | P0       | NOTES_LOGO_DIMENSIONS.txt                  | Verification : image rouge logo_dans_word0.png 300x300 top:125px left:20px | Confirme present |
| 6 | 2026-12-13T16:46:00      | P1       | logo_dans_word.files/                      | Verification presence logo_dans_word0.png et logo_dans_word1.png avant suppression | Deux fichiers confirmes, dossier intact |
| 7 | 2026-12-13T16:46:20      | P1       | logo_opacorm.html (suppression)            | Suppression du fichier (export Word/python-docx invalide, non utilise par le site) | Fichier supprime, Test-Path = False |
| 8 | 2026-12-13T16:46:40      | P1       | index.html + app.js                        | Verification : aucune reference a logo_opacorm.html dans le site       | Aucune reference trouvee |
| 9 | 2026-12-13T16:47:10      | P1       | index.html (modification, ligne 96-98)     | Insertion bloc HTML apres div.pillars : `<div class="mission-logo"><img src="opacorm.svg" alt="Logo Opacorm" /></div>` | Insere ligne 96 |
|10 | 2026-12-13T16:47:40      | P1       | styles.css (modification, lignes 184-197)  | Insertion regles CSS .mission-logo et .mission-logo img (height:90px, flex, object-fit:contain) apres section PAGE 2, avant PAGE 3 | Insere lignes 185-197 |
|11 | 2026-12-13T16:48:00      | P1       | index.html                                 | FORTRESS : balise img valide (src + alt + autofermante)                | OK ligne 97        |
|12 | 2026-12-13T16:48:10      | P1       | styles.css                                 | FORTRESS : proprietes CSS stables uniquement (flex, height, object-fit) | OK                |
|13 | 2026-12-13T16:48:20      | P1       | opacorm.svg                                | FORTRESS : fichier SVG present a la racine                             | Test-Path = True   |
|14 | 2026-12-13T16:48:30      | P1       | index.html                                 | FORTRESS : structure HTML intacte (pillars, page-heading, 4 sections)  | Toutes les classes/ids confirmes |
|15 | 2026-12-13T16:53:00      | P2       | CAHIER_DE_CHARGES.md (creation)            | Creation du present document                                           | En cours           |
|16 | 2026-12-13T16:53:18      | P2       | Git                                        | git add + git commit + git push origin main                            | Prevu              |

---

## Specification technique des modifications

### index.html — ligne 96-98 (insertion pure)
```html
<div class="mission-logo">
  <img src="opacorm.svg" alt="Logo Opacorm" />
</div>
```
Emplacement : apres `</div>` fermant `.pillars`, avant `</div>` fermant `.page-inner`, dans `<section id="about">`.

### styles.css — lignes 185-197 (insertion pure)
```css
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
Emplacement : section PAGE 2 MISSION, apres `.pillar p`, avant commentaire PAGE 3.

### NOTES_LOGO_DIMENSIONS.txt (creation)
Fichier de memoire permanente des dimensions du logo hero (page 1) :
- Bloc .hero-logo-block : 480x530px, position:relative
- Image noire logo_dans_word1.png : 415x415px, top:0, left:0
- Image rouge logo_dans_word0.png : 300x300px, top:125px, left:20px

### logo_opacorm.html (suppression)
Fichier genere par Microsoft Word 14 / python-docx, 100+ namespaces Office non-standard.  
214 erreurs HTML, 786 avertissements. Non reference dans index.html ni app.js.  
Supprime proprement. Dossier logo_dans_word.files/ conserve intact.

---

## Verification finale FORTRESS

| Critere                                      | Resultat |
|----------------------------------------------|----------|
| logo_opacorm.html supprime                   | PASS     |
| logo_dans_word.files/ intact                 | PASS     |
| opacorm.svg present a la racine              | PASS     |
| mission-logo insere dans index.html          | PASS     |
| balise img : src + alt corrects              | PASS     |
| regles CSS stables inserees dans styles.css  | PASS     |
| Aucun element existant modifie               | PASS     |
| Structure HTML 4 sections intacte            | PASS     |

---

## Depot GitHub et deploiement Vercel

- **Depot** : https://github.com/mesiitso-ano/opacorm-website
- **Branche** : main
- **Configuration Vercel** : vercel.json present (cleanUrls, headers securite)
- **Deploy automatique** : Vercel ecoute les pushs sur main
- **Commit message** : `feat: add opacorm.svg on mission page, remove logo_opacorm.html`
