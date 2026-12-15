# Requirements — Opacorm Logo Mission Page

## R1 — Mémoriser dimensions du logo hero (page 1)
Avant toute modification, les dimensions et positions exactes des images du bloc hero DOIVENT être écrites dans un fichier texte persistant à la racine du projet.

- Bloc conteneur hero-logo-block : width=480px, height=530px, position=relative
- Image noire (logo_dans_word1.png) : width=415px, height=415px, top=0, left=0
- Image rouge (logo_dans_word0.png) : width=300px, height=300px, top=125px, left=20px

## R2 — Supprimer logo_opacorm.html
Le fichier `logo_opacorm.html` est un export Word/python-docx invalide (214 erreurs HTML, 786 avertissements), non référencé dans le site. Il DOIT être supprimé.

- Contrainte : NE PAS supprimer le dossier `logo_dans_word.files/` car il contient logo_dans_word0.png et logo_dans_word1.png utilisés par le hero (page 1).
- Seul `logo_opacorm.html` est supprimé.

## R3 — Ajouter opacorm.svg sur la page Mission (page 2)
Le fichier `opacorm.svg` existant à la racine DOIT être affiché sur la page Mission (section #about), dans l'espace entre la grille `.pillars` et le bas visible de la page.

- Positionnement : centré horizontalement, en dessous des 4 piliers
- Taille : height=90px, width=auto (proportionnel) — doit tenir sans provoquer de scroll ni de débordement
- Couleurs : originales (noir + rouge telles que définies dans le SVG)
- Contrainte FORTRESS : rien ne doit bouger — aucun élément existant ne doit être déplacé, ni provoquer d'overflow

## R4 — Connexion GitHub → Vercel vérifiée
Le dépôt `mesiitso-ano/opacorm-website` sur GitHub (branche main) DOIT être connecté à Vercel et déclencher un déploiement automatique sur push.

## R5 — Cahier de charges horodaté
Un fichier `CAHIER_DE_CHARGES.md` DOIT être créé à la racine du projet, commité dans Git, avec chaque action tracée (fichier modifié, action réalisée, timestamp ISO 8601 à la seconde).
