# Construire et distribuer Grabbit

## Paquet Windows

La version de travail se trouve dans dist/Grabbit. Une fois extraite, elle doit contenir Grabbit.exe, WebView2Loader.dll, LIRE-MOI.txt et le dossier tools. L’application charge les moteurs depuis tools. Le code de l’interface, les dessins et les icônes sont intégrés à Grabbit.exe.

Les dépendances lourdes sont volontairement absentes du dépôt source. Pour reconstruire cette version sur Windows x64, utiliser Rust stable GNU, MinGW-w64 avec windres, Python 3 et les fichiers du paquet portable décompressé. Les empreintes attendues figurent dans moteurs.sha256. Pour créer une première version sans archive préalable, placer WebView2Loader.dll à la racine du dossier de référence et deno.exe, ffmpeg.exe et yt-dlp.exe dans son sous-dossier tools.

Depuis la racine du projet dans PowerShell, avec la chaîne Rust x86_64-pc-windows-gnu active, exécuter la commande suivante.

```powershell
.\scripts\release.ps1 -Runtime 'D:\Grabbit-reference'
```

L’option -Offline exige un cache Cargo déjà alimenté. Le script vérifie les moteurs, lance la compilation, rassemble les notices, assemble le ZIP à partir d’une liste explicite et calcule son empreinte. Les deux fichiers ICO fournis contiennent dix résolutions chacun. Pour régénérer les icônes depuis le logo de navigation, utiliser node scripts/icon.cjs avec Playwright et Microsoft Edge.

## Dépôt GitHub et publication

Importer le contenu de l’archive des sources à la racine du dépôt. Conserver Cargo.lock, app, assets, src, scripts, tests, docs et les fichiers racine. Les versions compilées, les caches, les anciennes maquettes et les médias de contrôle sont exclus.

Avant une diffusion publique, vérifier les licences, notices et sources correspondant aux versions binaires redistribuées, en particulier FFmpeg, yt-dlp et leurs dépendances. Le relevé local ne prouve pas à lui seul que tous les éléments nécessaires à une redistribution sont réunis. Le code propre à Grabbit est sous licence GPL-3.0-only. Le texte GPL fourni dans docs accompagne FFmpeg.

Créer une release v0.3.1 en brouillon et joindre Grabbit-0.3.1-core-x64.zip et son fichier .sha256. Pour une version signée, signer l’exécutable avant la création du ZIP et recalculer l’empreinte. Vérifier le lancement à partir de l’archive extraite. Publier seulement après ces contrôles.

## Tests

Le mode Cargo smoke est réservé aux essais. Il injecte src/smoke.js et utilise fixture.mp4 et voice-test.wav à côté de l’exécutable, dans un dossier temporaire accessible en écriture. Utiliser une vidéo stéréo d’au moins 10 secondes et un extrait de parole en français. Créer le dossier GrabbitBuild sous LOCALAPPDATA pour la trace et isoler le profil de test avec WEBVIEW2_USER_DATA_FOLDER.

Pour les essais de charge, travailler dans une copie temporaire du projet. Copier tests/stress.js à la place de src/smoke.js dans cette copie, puis compiler avec cargo build --release --locked --features smoke. Lancer le binaire de contrôle accompagné des moteurs, de la DLL et des deux médias. Le dernier message report dans la trace contient le bilan JSON dans son champ text. Enregistrer ce champ dans .build/stress.json puis exécuter tests/verify_media.py avec le chemin du dossier de contrôle comme argument. Ce contrôle utilise Python, Pillow, FFmpeg et FFprobe.

La même méthode avec src/review.js permet de contrôler les mouvements, l’historique et les lots rapprochés. Pour les captures, placer ce binaire dans .build/controle/check-identity.exe avec la DLL, créer captures et lancer tests/verify-window.ps1. Toujours reconstruire sans smoke pour une distribution.

## Installateur Windows

Le script scripts/Grabbit.iss cible Inno Setup 7.1.1 x64. Lancer `.\scripts\installer.ps1` avec ISCC.exe dans le PATH ou fournir son chemin via -Compiler. Le script récupère le programme d’amorçage de WebView2 depuis Microsoft et vérifie sa signature. La compilation produit le programme Setup et son empreinte dans dist.

Pour chaque version, préparer le ZIP portable puis mettre à jour Version, Digest et ExternalSize dans le fichier ISS et le nom de sortie dans installer.ps1. Le téléchargement et la vérification SHA-256 du ZIP se font pendant l’installation. Les mises à jour automatiques consultent GitHub par défaut.

Les illustrations de la documentation sont régénérées par `python scripts/docs_art.py`. Les guides anglais et français se trouvent dans guide et guide/fr.

## Distribuer une mise à jour

1. Incrémenter la version dans Cargo, les ressources Windows, les scripts de packaging, l’interface et la documentation. Conserver le format X.Y.Z et vérifier la liste des fichiers de src/update.ps1. Les clients existants remplacent uniquement les fichiers qu’ils connaissent.
2. Construire le ZIP final. Adapter les notes JSON par langue, puis lancer `./scripts/sign-release.ps1 -NotesFile docs/updates-0.3.1.json` en adaptant le chemin. Ne plus modifier le ZIP après la signature.
3. La signature officielle nécessite le conteneur Windows local Grabbit.Release.v1 correspondant à src/release.pub. Ne jamais publier de clé privée. En cas de perte, les anciens clients devront installer manuellement une version avec une nouvelle clé. Les forks doivent adapter la source des mises à jour et leur clé avant distribution.
4. Joindre le ZIP core, son empreinte, Grabbit-core-update.txt, le programme Setup et son empreinte. Pour la compatibilité avec la 0.2.0, conserver aussi le manifeste Grabbit-update.txt de la migration 0.3.0 sur les versions suivantes. Il pointe vers l’archive complète hébergée sur la version v0.3.0.
5. Publier comme dernière version stable et vérifier les liens publics des deux manifestes et de l’installateur.

## Modules et migration 0.3.0

Conserver les deux ressources ggml-base.bin et ffprobe.zip de la version v0.3.0 sur GitHub. Le ZIP contient uniquement ffprobe.exe. Son empreinte et sa taille sont liées à cette archive précise. Les empreintes des fichiers installés figurent dans docs/moteurs.sha256. Pour changer de source, mettre à jour src/module.ps1, src/modules.rs et les informations de taille dans app/addons.js. Les modules installés sont conservés lors des mises à jour du paquet core.

La migration des clients 0.2.0 utilise une archive de 14 fichiers. Pour la reconstruire, placer les deux modules dans dist/Grabbit/tools, lancer python scripts/package.py --legacy, puis ./scripts/sign-release.ps1 -Legacy -NotesFile docs/updates-0.3.0.json. Joindre le ZIP windows-x64, son empreinte et Grabbit-update.txt à la version v0.3.0.

Pour contrôler la gestion des modules, lancer node tests/modules.cjs avec Playwright et Edge. Le test Rust local_modules requiert ADDON_FIXTURES pointant vers les deux ressources. Le test publié contacte GitHub uniquement sur demande avec cargo test published_modules -- --ignored. Ces tests utilisent un répertoire tools neuf à côté du binaire de test.

Pour contrôler le moteur dans un environnement temporaire, lancer `pwsh -File tests/updates.ps1`. Pour contrôler les langues avec Playwright et Edge, lancer `node tests/languages.cjs`. Le test d’interface simule les réponses du moteur.

## Installateur 0.3.1 révision 2

Le fichier Grabbit-0.3.1-Setup-r2-x64.exe utilise le paquet core existant. Il propose FFprobe et Whisper Base depuis les ressources de la version 0.3.0. Garder leurs empreintes synchronisées avec docs/moteurs.sha256 et src/module.ps1. Pour une installation silencieuse, /MODULES=probe, /MODULES=whisper ou /MODULES=both sélectionne les téléchargements additionnels. Sans ce paramètre, aucun module supplémentaire n’est demandé.

Sur un compte de test sans installation existante, lancer tests/setup-modules.ps1 avec ISCC dans .build/installer/compiler et les deux ressources dans .build/modules. Le test local couvre les quatre choix et la réinstallation. L’option -Online utilise le véritable programme d’installation et télécharge les deux modules.
