# Sécurité de Grabbit

## Signaler un problème

Utilise le signalement privé de GitHub dans l’onglet Security du dépôt lorsqu’il est disponible. Indique la version de Grabbit, la version de Windows et le comportement observé. N’envoie aucun identifiant, lien privé, média personnel ou journal non expurgé. Ne publie pas de détails sensibles dans une issue.

## Contrôles de la version 0.1.0

- L’interface intégrée charge les scripts du projet. Les nouvelles fenêtres et les connexions directes du contenu web sont bloquées. L’application communique avec son moteur Rust par messages locaux.
- Les chemins réseau UNC, les lecteurs réseau identifiés par Windows, les chemins relatifs et les flux alternatifs sont refusés par les contrôles de chemin. Les médias ouverts dans l’interface sont référencés par un numéro local.
- Les liens doivent utiliser HTTP ou HTTPS. Le contrôle initial refuse les identifiants dans les URL et plusieurs types d’adresses locales explicites. Il ne filtre pas chaque résolution DNS, jonction de fichiers, redirection ou connexion d’un processus tiers.
- Les outils locaux utilisent une liste restreinte de protocoles FFmpeg. Les programmes sont invoqués avec des arguments séparés. Les extensions de sortie sont contrôlées. Le téléchargement ignore les configurations et les répertoires de plugins de yt-dlp.
- La préparation du ZIP compare les moteurs aux empreintes de [moteurs.sha256](docs/moteurs.sha256). Le ZIP et son empreinte sont publiés ensemble. Cette vérification ne remplace pas une signature numérique.

## Limites

Les composants multimédias et WebView2 s’exécutent sur ton ordinateur. Ne remplace pas les fichiers de l’application par des copies non vérifiées. Extrais le ZIP dans un dossier neuf qui ne peut pas être modifié par d’autres utilisateurs. Garde Windows et WebView2 à jour.

Le contrôle du 15 décembre 2026 a couvert le code de l’application, le graphe Rust pour Windows, l’interface, des exports locaux et une analyse antivirus. Aucun test d’intrusion indépendant n’a été effectué. Les dépendances natives, les codecs et les sites tiers ne bénéficient d’aucune garantie d’absence de vulnérabilités.
