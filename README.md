# Dave Darts

Compteur de fléchettes en web app (HTML/JS pur, aucun framework), à ajouter sur l'écran d'accueil de l'iPhone.

- Modes : Cricket (15–20 + Bulle), 501, 301 (option « finir sur un double »), Tour de l'horloge.
- Joueurs illimités avec photo, stats (MPR, moyenne 3 darts, % victoires), historique.
- Saisie manuelle : Simple / Double / Triple + chiffre, bouton Raté, Annuler.
- Hors ligne (service worker), données dans le `localStorage` du téléphone (`davedarts-v1`).

Tests : `node tools/test.mjs` (Playwright WebKit, profil iPhone 15).
Icônes : `node tools/make-icons.mjs` depuis `tools/icon.svg`.
