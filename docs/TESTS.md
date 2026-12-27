# Contrôles de Grabbit 0.5.0

- Lance les scénarios Playwright avec Edge dans tests/tri.cjs, tests/recovery.cjs et tests/workspace.cjs. Pour ce dernier, fournis les chemins de deux clips de test de résolutions différentes.
- Le test Rust replace_repaired_clip utilise une copie temporaire de GRABBIT_TEST_CLIP et la corbeille Windows. Utilise un clip de test endommagé et place les outils FFmpeg et FFprobe à côté du binaire de test dans tools.

# Contrôles de Grabbit 0.4.0

- `cargo test --locked --release` vérifie notamment la protection des fichiers existants et le nettoyage sélectif du cache.
- `node tests/studio.cjs` utilise Edge et un moteur simulé pour tester les liens des six outils, la conservation des onglets, les corrections de transcription et les lecteurs.
- Le test Windows avec la fonctionnalité `smoke` et la variable de compilation `GRABBIT_STUDIO_TEST=1` nécessite fixture.mp4, voice-test.wav et les modules installés dans le dossier de test. Il couvre les six traitements locaux.

# Contrôles de Grabbit 0.3.1

Le 15 décembre 2026, le test Edge de tests/peek.cjs a capturé les 16 poses de la montée. Il vérifie que le robot disparaît de la barre latérale sur l’accueil, apparaît en quittant cet écran et ne recommence pas sa montée à chaque changement d’outil. Le test couvre aussi les fenêtres Réglages et Historique, les mouvements réduits de Windows, la désactivation dans Grabbit et une fenêtre simulée de 1024 × 620 pixels.

Après publication de la 0.3.0, le moteur Rust a téléchargé les deux modules depuis GitHub dans le dossier de test, vérifié les fichiers et testé leur suppression. L’installateur connecté à GitHub a installé les 12 fichiers attendus sans les modules facultatifs.

---

# Contrôles de Grabbit 0.3.0

Essais du 15 décembre 2026 sur Windows x64.

| Vérification | Résultat |
| --- | --- |
| Installateur alimenté par une copie locale du ZIP | 12 fichiers, 165 596 101 octets à télécharger et 361 537 799 octets extraits. Whisper Base et FFprobe absents. |
| Téléchargement sans modules | Vidéo MP4 et extraction MP3 réussies sur un média servi en boucle locale. Les sites externes ne sont pas couverts par ce test. |
| Interface des modules | Installation, progression, changement d’onglet et suppression vérifiés dans Edge avec réponses simulées. |
| Moteur des modules | Archives locales réelles, contrôle des empreintes, annulation, installation, protection pendant le traitement et suppression. |
| Exports | GIF, transcription, MP3 et MKV produits sur le PC avec les modules présents. |
| Mise à jour | Migration de la 0.2.0 avec les 14 fichiers testée sur copie. Une mise à jour du noyau seul a conservé Whisper et laissé FFprobe absent. |
| Analyse du paquet | Microsoft Defender n’a signalé aucune menace sur l’installateur et le dossier de distribution au moment du contrôle. |

---

# Contrôles de Grabbit 0.2.0

Essais du 15 décembre 2026 sur Windows x64.

| Vérification | Résultat |
| --- | --- |
| Interface dans Edge, réponses du moteur simulées | 12 langues, 6 outils, sélection du format audio et réglages vérifiés. Aucune erreur JavaScript pendant le parcours. |
| Premier lancement portable | Langue conservée, mises à jour cochées au départ, désactivation conservée après rechargement. |
| Nouvelle version simulée | Fenêtre affichée une fois, texte pixel mesuré, réouverture possible. |
| Installation espagnole avec une archive locale de test | Langue et désactivation enregistrées. Contenu des 14 fichiers comparé, puis désinstallation de la copie. |
| Mise à jour locale | Manifeste modifié et archive altérée refusés. Restauration vérifiée après verrouillage de l’exécutable. |
| Archive finale et manifeste signé | Remplacement sur une copie temporaire en simulant une version antérieure et en fournissant le ZIP localement. Les 14 fichiers correspondent, le réglage de langue est conservé. |
| Moteur Rust | Contrôles des adresses et chemins réussis. |
| Instance unique | Huit lancements, une seule fenêtre, restauration et redémarrage vérifiés. |
| Microsoft Defender | Aucune menace signalée dans le dossier de distribution ni dans l’installateur au moment du contrôle. |

Les traductions ont été préparées avec une assistance automatique et revues en partie. Ces contrôles ne constituent ni une validation linguistique exhaustive, ni un audit indépendant. La version 0.1.0 ne contient aucun mécanisme de mise à jour automatique.

---

# Rapport de contrôle de Grabbit 0.1.0

Le 15 décembre 2026 sur le PC Windows x64 de développement, la dernière exécution de tests/stress.js a validé 77 contrôles sur 77. Les formulaires et la file ont utilisé des réponses simulées pour les sélecteurs de fichiers et le réseau. Les exports ont réellement utilisé FFmpeg, FFprobe et le modèle Whisper Base. Les chronométrages ne prédisent pas le débit des plateformes.

![Captures Windows](controle.png)

## Charge et utilisation

| Essai | Résultat |
| --- | --- |
| Interface | 90 changements d’outil, 80 visites de rubriques et six formulaires contrôlés |
| Historique | 250 ajouts, plafond de 200 entrées et retrait individuel vérifiés |
| Lots | 100 liens simulés, un seul dossier, plafond de quatre actifs, pause, annulation, rétablissement, erreur et nouvelle tentative |
| Parallélisme | 32 transferts simulés lancés en même temps, tous terminés |
| Montage | 100 pas de molette, huit modifications, réinitialisation, suppressions qui se chevauchent |
| Exports | 22 extensions de conversion puis contrôles additionnels de transcription, séparation, annulation et rejet des demandes invalides |

Le scénario simulé de 100 liens dure 1,71 s au dernier passage contre 3,60 s au premier. La file met à jour les lignes concernées et groupe les rafraîchissements rapprochés. La simulation de 19 fins de transfert rapprochées produit un sourire. Un contrôle séparé compare la position d’un bras avant et après interruption de la danse, puis à la fin du retour au repos.

## Défauts corrigés et contrôles indépendants

- Conflit entre les filtres de découpe et de séparation. Les pistes Centre en MP3 et Côtés en FLAC sont lisibles et mono.
- Dépassement de la cible de compression. Le même extrait est passé de 1 011 454 à 972 530 octets pour une limite de 1 000 000. Le moteur vérifie le poids puis retente depuis la source si nécessaire.
- Distinction des sorties WebP fixe et animée. Pillow lit une image pour la sortie fixe et 24 pour la conversion animée. Les GIF et APNG testés contiennent aussi plusieurs images.
- L’aperçu revient à la zone de dépôt après refus d’un média incompatible. Un export actif conserve son bouton d’annulation.
- Le recadrage vertical donne 304 × 540 pixels sans piste audio. Deux suppressions chevauchantes laissent 0,70 s de son. Sur un autre extrait, les mesures RMS avant, pendant et après la coupure audio sont 2050,25, 0 et 2048,36.
- Le ZIP corrigé a été décompressé dans un nouveau dossier. L’empreinte SHA-256, le lancement, les icônes de fenêtre de 32 et 64 pixels et le chargement de l’interface ont été vérifiés. Le test de démarrage a utilisé un profil WebView2 isolé.

## Limites

FFmpeg a refusé d’écrire dans le dossier d’essai sous Documents. Les mêmes cinq exports ont réussi sous AppData local. Aucune protection Windows n’a été changée. En cas d’erreur, essayer un autre dossier accessible. La cause exacte du refus reste inconnue.

Aucun appel aux plateformes de téléchargement. Les essais ne valident donc ni les extracteurs en ligne, ni la disponibilité des vidéos, ni les playlists réelles. Aucun essai sur une seconde machine, aucun test de longue durée, aucun audit complet des licences. La transcription a été vérifiée par production d’un texte et d’un fichier SRT, sans notation linguistique. Les fonctions GIF grisées et la séparation stéréo expérimentale sont décrites dans le guide.

## Robot assis et mouvements 2D

Le contrôle tests/motion.cjs dans Edge utilise Playwright et une horloge simulée à 60 Hz. Il examine 1 985 instants sur 12 séquences, puis 4 051 instants pendant 132 changements de pose. Aucune rupture de position au changement, aucun écran facial vide et aucune transformation en perspective détectés selon les seuils du test. Les matrices du corps, de la tête et de la visière conservent une échelle unitaire. Le test vérifie aussi le mode sans animations, les poses tenues et la stabilité de la paume pendant l’appui. Les gestes utilisent une base de 12 poses par seconde avec des étapes supplémentaires pour les déplacements rapides. Ces mesures ne garantissent pas une cadence de 60 images par seconde sur toutes les machines.

Le test Windows du robot assis a produit une seule réaction pour 19 transferts simulés. L’icône Windows reprend la tête seule, avec un dessin de 24 × 20 pixels sur un canevas de 24 × 24. La barre des tâches affiche le robot avec ses mains, comme le bouton Télécharger. Les formats de 32 et 64 pixels ont été relus directement depuis une fenêtre Windows.

[Planche des poses](mouvements.png) · [Mesures](mouvements.json)


Le test tests/idle.cjs accélère le temps pour contrôler la pause du compteur pendant le sommeil et dans les outils, le déclenchement du hoquet et la désactivation des animations. La respiration déplace la tête de 1,34 pixel CSS au maximum sur la fenêtre testée. [Aperçu du hoquet](hoquet.png)
