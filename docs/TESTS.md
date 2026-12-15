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

