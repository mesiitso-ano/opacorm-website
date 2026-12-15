# Tasks — Opacorm Logo Mission Page

## Task 1: Mémoriser les dimensions du logo hero dans NOTES_LOGO_DIMENSIONS.txt
**Priority:** P0 — CRITIQUE (doit être fait avant toute suppression)
**Depends on:** rien

Créer le fichier `NOTES_LOGO_DIMENSIONS.txt` à la racine `c:\Users\DOM\Desktop\Opacorm\` avec le contenu exact décrit dans design.md. Ce fichier sert de sauvegarde permanente des dimensions avant modification.

### Subtasks
- [x] 1.1 Créer NOTES_LOGO_DIMENSIONS.txt avec les dimensions du bloc hero-logo-block (480x530px)
- [x] 1.2 Documenter image noire logo_dans_word1.png (415x415px, top:0, left:0)
- [x] 1.3 Documenter image rouge logo_dans_word0.png (300x300px, top:125px, left:20px)

**Vérification FORTRESS :** Le fichier existe à la racine et contient les 3 séries de dimensions.

---

## Task 2: Supprimer logo_opacorm.html
**Priority:** P1 — BLOQUANT
**Depends on:** Task 1

Supprimer uniquement `logo_opacorm.html`. Ne pas toucher au dossier `logo_dans_word.files/`.

### Subtasks
- [x] 2.1 Confirmer que logo_dans_word.files/ contient bien logo_dans_word0.png et logo_dans_word1.png (ne pas les supprimer)
- [x] 2.2 Supprimer logo_opacorm.html
- [x] 2.3 Vérifier que index.html ne contient aucune référence à logo_opacorm.html

**Vérification FORTRESS :** `logo_opacorm.html` n'existe plus. `logo_dans_word.files/` intact. Site hero intact.

---

## Task 3: Ajouter opacorm.svg sur la page Mission (index.html + styles.css)
**Priority:** P1 — BLOQUANT
**Depends on:** Task 2

Modifier `index.html` et `styles.css` selon le design.

### Subtasks
- [x] 3.1 Dans index.html section #about : ajouter `<div class="mission-logo"><img src="opacorm.svg" alt="Logo Opacorm" /></div>` après `.pillars`
- [x] 3.2 Dans styles.css section PAGE 2 : ajouter les règles `.mission-logo` et `.mission-logo img`
- [x] 3.3 Vérification FORTRESS frontend : pas d'erreur HTML, pas de class orpheline, pas de débordement visible

**Vérification FORTRESS :**
- [x] Le HTML est valide (balises fermées, attribut alt présent)
- [x] Le CSS utilise uniquement des propriétés stables (flex, height, object-fit)
- [x] La source SVG existe bien à la racine (`opacorm.svg` présent)
- [x] Aucun élément existant n'a été modifié ou déplacé

---

## Task 4: Créer CAHIER_DE_CHARGES.md et commiter tout
**Priority:** P2 — IMPORTANT
**Depends on:** Task 3

### Subtasks
- [x] 4.1 Créer CAHIER_DE_CHARGES.md à la racine avec tableau horodaté de toutes les actions
- [x] 4.2 `git add NOTES_LOGO_DIMENSIONS.txt CAHIER_DE_CHARGES.md index.html styles.css`
- [x] 4.3 `git commit -m "feat: add opacorm.svg on mission page, remove logo_opacorm.html"`
- [x] 4.4 `git push origin main`
- [x] 4.5 Vérifier que le push a réussi (exit code 0 ou message de confirmation)

**Vérification FORTRESS :**
- [x] `git status` = working tree clean
- [x] Push accepté par origin sans erreur
