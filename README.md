<p align="center">
  <img src="docs/grabbit.svg" width="960" alt="Grabbit — le robot fête un téléchargement puis s’endort">
</p>

<p align="center"><strong>Télécharge, coupe et convertis tes médias sur Windows.</strong><br>
Interface en français · Portable x64 · Sans publicité · Traitement local</p>

<p align="center">
  <strong><a href="https://github.com/smehk/Grabbit/releases/latest/download/Grabbit-0.1.0-windows-x64.zip">↓ Télécharger Grabbit pour Windows</a></strong>
  &nbsp; · &nbsp; <a href="https://github.com/smehk/Grabbit/releases/latest">Notes de version et SHA-256</a>
  &nbsp; · &nbsp; <a href="docs/LIRE-MOI.txt">Guide</a>
</p>

## Ton premier téléchargement

1. Extrais le ZIP avec **Extraire tout**. Garde le dossier `tools` et `WebView2Loader.dll` à côté de `Grabbit.exe`.
2. Ouvre **Grabbit.exe** et colle un ou plusieurs liens, un par ligne.
3. Choisis le format, la qualité et le dossier du lot. Clique sur **Grab**.

La file affiche la progression de chaque transfert. Tu peux mettre le lot en pause, l’annuler ou choisir une qualité différente pour chaque vidéo. Si tu relances Grabbit, tu retrouves la fenêtre ouverte.

![Fenêtre principale de Grabbit avec les sélecteurs de format, de qualité et de destination](docs/accueil.png)

## Six outils pour tes fichiers

| Outil | Ce que tu peux faire |
| --- | --- |
| Convertir | Changer de format ou extraire la piste audio. |
| Compresser | Saisir une taille cible en Mo et choisir la vitesse d’encodage. |
| Couper | Retirer une scène au milieu, couper le son d’un passage ou recadrer la vidéo. |
| Créer un GIF | Choisir un extrait, sa largeur et sa cadence. |
| Transcrire | Produire du texte ou des sous-titres SRT avec Whisper Base, sur ton PC. |
| Séparer | Extraire le centre ou les côtés d’une piste stéréo. La voix peut rester audible dans les deux pistes. |

**Astuce de montage** — Survole la ligne de temps et tourne la molette pour avancer ou reculer de 10 ms. Maintiens Maj pour passer à 1 ms ou Ctrl pour passer à 1 seconde.

## Ce qui reste sur le PC

Le collage d’un lien ne déclenche aucune requête de téléchargement. Quand tu lances un transfert, yt-dlp contacte le site et les services nécessaires à la livraison du média. Les redirections et les serveurs de diffusion dépendent de la plateforme. Les fichiers locaux et les transcriptions sont traités sur le PC. L’historique et la lecture du presse-papiers sont facultatifs.

Grabbit nécessite Windows x64 et Microsoft Edge WebView2. La version portable est non signée. Vérifie l’empreinte du ZIP avant extraction. Les formats et les qualités disponibles varient selon la source. Utilise uniquement des médias que tu es autorisé à télécharger et à modifier.

<details>
<summary>Vérifier le téléchargement avec PowerShell</summary>

Dans le dossier contenant le ZIP, exécute cette commande et compare le résultat au fichier SHA-256 de la version.

```powershell
Get-FileHash .\Grabbit-0.1.0-windows-x64.zip -Algorithm SHA256
```
</details>

<details>
<summary>Réveiller le robot</summary>

<p align="center"><img src="docs/arcade.gif" width="260" alt="Le robot se relève en prenant appui sur sa main, saute et sourit."></p>

Clique sur le robot pour le faire sourire. Tu peux désactiver ses animations dans les réglages.
</details>

## Construire et vérifier

Le moteur est écrit en Rust. L’interface et les dessins sont intégrés à l’exécutable. Les archives de code source ne contiennent pas les moteurs multimédias.

[Compilation](docs/PUBLICATION.md) · [Tests](docs/TESTS.md) · [Sécurité](SECURITY.md) · [Composants tiers](docs/NOTICE.txt)

Grabbit est distribué sous [GPLv3](LICENSE). Les composants tiers conservent leurs licences respectives.

<sub>Inspiré par <a href="https://cobalt.tools/">Cobalt</a> et <a href="https://yoink.tools/">Yoink</a>.</sub>
