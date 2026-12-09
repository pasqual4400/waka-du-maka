# Code source de La Waka du Maka’a

Cette branche garde le projet complet ; la branche `gh-pages` ne contient que la version construite.

- Jouer en local pendant le développement : servir ce dossier avec un petit serveur web (les modules ES ne s'ouvrent pas en double-clic).
- Construire la version web et PC : `node outils/build_pc.mjs <dossier node_modules contenant three@0.170.0 et esbuild>`, puis copier `dist/La-Waka-du-Makaa/` dans la branche `gh-pages`.
- Dossier de production, tests et limites : `PRODUCTION.md`.
