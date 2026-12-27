<p align="center"><img src="../../docs/grabbit.svg" width="960" alt="Grabbit"></p>

[← Accueil](../../README.fr.md) · [English](../README.md)

# Guide de Grabbit

## Installer ou utiliser le ZIP

<a href="https://github.com/smehk/Grabbit/releases/download/v0.5.0/Grabbit-0.5.0-Setup-x64.exe"><img width="285" src="../../docs/art/setup-fr.svg" alt="Setup"></a> <a href="https://github.com/smehk/Grabbit/releases/download/v0.5.0/Grabbit-0.5.0-core-x64.zip"><img width="195" src="../../docs/art/zip-fr.svg" alt="ZIP"></a>

1. **Installateur** — Ouvre le fichier Setup. Choisis la langue et le dossier, puis les modules facultatifs et les raccourcis. Le menu Démarrer est coché par défaut. Une connexion est nécessaire pour télécharger Grabbit et, si besoin, WebView2.
2. **Alternative portable** — Clique droit sur le ZIP → **Extraire tout**. Ouvre le dossier extrait et lance **Grabbit.exe**. Conserve le dossier tools et la DLL à côté de lui. [Obtenir WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) si nécessaire.

## Langue et mises à jour

Choisis ta langue dans l’installateur ou au premier lancement du ZIP. Tu peux la modifier dans **Réglages → Apparence**.

Les mises à jour automatiques sont activées par défaut. Grabbit consulte GitHub au démarrage, télécharge la version en arrière-plan et l’installe à la fermeture après vérification. Clique sur **Mise à jour disponible** en haut à droite pour revoir les nouveautés. Pour passer en mode manuel, décoche **Mises à jour automatiques**, puis utilise **Vérifier maintenant** quand tu le souhaites.

Si tu utilises la 0.1.0, ferme Grabbit et installe la 0.5.0 manuellement une fois.

## Installer uniquement les outils utiles

Le téléchargement de base pèse **166 Mo**. Pour télécharger uniquement des médias, laisse les deux cases décochées. Coche **FFprobe** pour le montage ou **Whisper Base** pour la transcription hors ligne. Les modules déjà présents sont conservés.

Tu peux aussi cliquer sur **Installer** dans un outil plus tard et changer d’onglet pendant le téléchargement. Grabbit récupère le module sur GitHub sans ouvrir le navigateur. Tes médias restent sur ton PC.

| Module | Téléchargement | Sur disque | Utilisation |
| --- | ---: | ---: | --- |
| Whisper Base | 148 Mo | 148 Mo | Transcription et sous-titres |
| FFprobe | 95 Mo | 231 Mo | Conversion, compression, découpe, GIF et séparation audio |
| Spleeter | 53 Mo | 55 Mo | Séparation locale par IA depuis Réglages → Modules |

Dans **Réglages → Modules**, tu peux supprimer ou réinstaller chaque module. Attends la fin des traitements avant de supprimer un module. Une fois installés, les modules fonctionnent hors ligne. Prévois de la place pour les fichiers temporaires pendant l’extraction.

La mise à jour automatique depuis la 0.2.0 utilise encore une fois une archive de compatibilité de 408 Mo. Pour récupérer de l’espace après la migration, supprime les modules inutilisés.

## Télécharger un lot

![Grabbit](../../docs/accueil.png)

1. Colle un lien par ligne. Active **Inclure les playlists** uniquement si tu veux la liste entière.
2. Choisis **Vidéo**, **Audio** ou **Sans son**, puis la qualité. Choisis un dossier pour le lot.
3. Clique sur **Grab**. Dans la file, suis les transferts ou mets-les en pause. La reprise dépend du site.
4. Pour réutiliser un dossier, ajoute-le dans **Réglages → Téléchargements**.

## Partir d’un fichier ou d’un lien

Dépose un fichier ou colle un lien, puis clique sur le bouton de l’outil. Grabbit télécharge le média avant le traitement. Clique sur **Modifier** pour ajuster le résultat, puis sur **Exporter…** pour enregistrer une copie.

Tu peux changer d’onglet sans perdre ton travail. Utilise **Envoyer vers…** et **Réutiliser** pour partager un média entre outils. **Clear** vide immédiatement l’onglet actif. Exporte avant de fermer Grabbit. Libère le cache inutilisé dans Réglages → Modules.

<a id="convert"></a>

### Convertir

<img src="../../docs/art/convert.svg" width="190" alt="Convertir">

Choisis **Audio → MP3** pour récupérer le son d’une vidéo. Pour une image fixe, passe à **Image → PNG**.

<a id="compress"></a>

### Compresser

<img src="../../docs/art/compress.svg" width="190" alt="Compresser">

Saisis la taille cible au clavier, par exemple **20 Mo**. Si l’export échoue, augmente la limite ou raccourcis la vidéo.

<a id="trim"></a>

### Couper

<img src="../../docs/art/trim.svg" width="190" alt="Couper">

Place le curseur à 2 s, clique sur **Marquer un point**, puis avance à 4 s. Choisis **Retirer le passage** ou **Couper le son**. Clique sur la plage sous la ligne de temps pour annuler cette modification.

| Sur la ligne de temps | Pas |
| --- | --- |
| Molette | 10 ms |
| Maj + molette | 1 ms |
| Ctrl + molette | 1 s |

<a id="gif"></a>

### Créer un GIF

<img src="../../docs/art/gif.svg" width="190" alt="Créer un GIF">

Sélectionne un extrait de trois secondes, puis choisis 15 images/s et une largeur de 480 px. Réduis la largeur ou la cadence pour alléger le fichier. Le GIF est muet.

<a id="transcribe"></a>

### Transcrire

<img src="../../docs/art/transcribe.svg" width="190" alt="Transcrire">

Choisis la langue parlée. Corrige le texte complet ou les segments horodatés. Clique sur une heure pour écouter le passage. Le surlignage mot à mot est approximatif. Exporte en TXT, SRT ou VTT.

<a id="split"></a>

### Séparer

<img src="../../docs/art/split.svg" width="190" alt="Séparer">

Choisis le filtre stéréo ou installe Spleeter pour séparer les pistes localement par IA. Compare la voix et l’instrumental à l’original. Exporte une piste ou les deux. Certains sons peuvent rester mélangés.

<a id="trier"></a>

## Trier un dossier

Dans **Trier**, choisis ton dossier et les types de médias. Avec l’installeur, tu peux aussi faire un clic droit sur un dossier dans l’Explorateur.

- **Liste et Galerie** · Survole une vidéo pendant 1,3 seconde. Clique ou glisse sur la barre pour parcourir le clip.
- **Individuel** · Utilise les flèches pour changer de média. Déplace le séparateur pour comparer les versions avant et après compression.
- **File** · Continue le tri pendant la compression, la sauvegarde ou la vérification des doublons. Les comparaisons restent disponibles pendant la session.
- **Récupération** · Si la lecture échoue, Grabbit tente une réparation locale. Vérifie le résultat, surtout le début et la fin. Dans **Sauvegarder**, choisis **Créer une copie** pour garder les deux versions ou **Remplacer l’original** pour envoyer l’ancienne à la corbeille. Le format peut changer.
- **Réglages** · Personnalise les raccourcis et les notifications par outil. Ctrl + H ouvre l’historique par défaut.

## Vérifier et désinstaller

Les fichiers sont non signés. Compare le résultat de PowerShell au fichier .sha256 correspondant de la [version GitHub](https://github.com/smehk/Grabbit/releases/tag/v0.5.0).

```powershell
Get-FileHash .\Grabbit-0.5.0-Setup-x64.exe -Algorithm SHA256
Get-FileHash .\Grabbit-0.5.0-core-x64.zip -Algorithm SHA256
```

Ferme Grabbit. Pour la version installée, utilise **Paramètres Windows → Applications → Applications installées → Grabbit → Désinstaller**. Pour le ZIP, conserve tes médias et supprime le dossier extrait. Les préférences du profil Windows peuvent rester sur le PC.
