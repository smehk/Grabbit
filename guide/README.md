<p align="center"><img src="../docs/grabbit.svg" width="960" alt="Grabbit"></p>

[← Home](../README.md) · [Français](fr/README.md)

# Grabbit user guide

## Install or run the portable version

<a href="https://github.com/smehk/Grabbit/releases/download/v0.5.0/Grabbit-0.5.0-Setup-x64.exe"><img width="285" src="../docs/art/setup-en.svg" alt="Setup"></a> <a href="https://github.com/smehk/Grabbit/releases/download/v0.5.0/Grabbit-0.5.0-core-x64.zip"><img width="195" src="../docs/art/zip-en.svg" alt="ZIP"></a>

- **Setup** — Choose your language and folder, then select any optional modules and shortcuts. Start menu is checked by default. Stay online while Setup downloads Grabbit and, if needed, WebView2.
- **Portable** — Right-click the ZIP → **Extract All**. Open the extracted folder and run **Grabbit.exe**. Keep the tools folder and DLL next to it. [Get WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) if needed.

## Language and updates

Choose a language during setup or when you open the portable edition for the first time. Change it in **Settings → Appearance**. The screenshots below use French.

Automatic updates are on by default. Grabbit checks GitHub at startup, downloads the verified release in the background and installs it on exit. The top-right notice reopens the release notes. To stop automatic checks, uncheck **Automatic updates** and use the manual check button instead.

If you have 0.1.0, close it and install 0.5.0 manually once.

## Install only what you use

The base download is **166 MB**. Leave both boxes unchecked if you only want to download media. Select **FFprobe** for editing or **Whisper Base** for offline transcription. Setup keeps existing modules.

You can also click **Install** in any tool later and switch tabs during the download. No browser opens. The module comes from GitHub, and your media stays local.

| Module | Download | On disk | Used for |
| --- | ---: | ---: | --- |
| Whisper Base | 148 MB | 148 MB | Transcription and subtitles |
| FFprobe | 95 MB | 231 MB | Conversion, compression, trimming, GIFs and audio separation |
| Spleeter | 53 MB | 55 MB | Local AI separation via Settings → Modules |

Use **Settings → Modules** to uninstall or reinstall. Wait for media jobs to finish before removing a module. The modules you keep work offline. Allow extra free space for extraction.

The automatic upgrade from 0.2.0 still uses a 408 MB compatibility archive once. To free space after upgrading, remove the modules you do not use.

## Download a batch

![Grabbit](../docs/accueil.png)

The steps below refer to the labels in the screenshots.

1. Paste one link per line. Enable **Inclure les playlists** only for complete playlists.
2. Pick **Vidéo** (video), **Audio** or **Sans son** (muted), quality and one folder for the batch.
3. Click **Grab**. Track or pause transfers in the queue. Resume support depends on the site.
4. Save frequent folders under **Réglages → Téléchargements**.

## Start from a file or a link

Drop a file or paste a link and click the tool’s action button. For links, Grabbit downloads the media before processing it. Use **Edit** to change the result, then **Export** to save a copy.

Switch tools without losing your work. **Send to** and **Reuse** let you work with the same media across tabs. **Clear** resets the current tool immediately. Export before closing Grabbit. You can free unused temporary files in Settings → Modules.

<a id="convert"></a>

### Convert

<img src="../docs/art/convert.svg" width="190" alt="Convert">

Pick **Audio → MP3** to extract audio from a video. For a still frame, choose **Image → PNG**.

<a id="compress"></a>

### Compress

<img src="../docs/art/compress.svg" width="190" alt="Compress">

Type your target size in MB, for example **20**. If the video cannot fit, increase the limit or shorten the clip.

<a id="trim"></a>

### Trim and mute

<img src="../docs/art/trim.svg" width="190" alt="Trim and mute">

Move to 2 s and click **Marquer un point**. Move to 4 s, then choose **Retirer le passage** to remove the scene or **Couper le son** to mute it. Click a range below the timeline to undo that edit.

| On the timeline | Step |
| --- | --- |
| Wheel | 10 ms |
| Shift + wheel | 1 ms |
| Ctrl + wheel | 1 s |

<a id="gif"></a>

### Make a GIF

<img src="../docs/art/gif.svg" width="190" alt="Make a GIF">

Choose a three-second clip, 15 fps and a width of 480 px. Lower the width or frame rate for a smaller file. GIFs have no audio.

<a id="transcribe"></a>

### Transcribe

<img src="../docs/art/transcribe.svg" width="190" alt="Transcribe">

Select the spoken language. Edit the full text or timed segments. Click a timestamp to listen. Word highlighting is approximate. Review your changes and export TXT, SRT or VTT.

<a id="split"></a>

### Separate tracks

<img src="../docs/art/split.svg" width="190" alt="Separate tracks">

Choose the stereo filter or install Spleeter for local AI separation. Compare the vocals and backing track with the original. Export one or both tracks. Some sounds may overlap.

<a id="sort"></a>

## Sort a folder

Open **Trier** and choose a folder and media type. With Setup, you can also right-click a folder in File Explorer. Some new controls use French labels.

- **List and gallery** · Hover over a video for 1.3 seconds. Click or drag the progress bar to seek.
- **Individual view** · Use the arrows to change files. Drag the divider to compare the original and compressed versions.
- **Queue** · Keep browsing while compression, saves and duplicate checks run in the background. Comparisons last for the session.
- **Recovery** · If playback fails, Grabbit tries to repair the file locally. Check the start and end before saving. Choose **Créer une copie** to keep both versions or **Remplacer l’original** to send the old version to the Recycle Bin. The format may change.
- **Settings** · Customize shortcuts and notifications for each tool. Ctrl + H opens history by default.

## Verify and uninstall

The files are unsigned. Compare the PowerShell result with the matching .sha256 file from the [GitHub release](https://github.com/smehk/Grabbit/releases/tag/v0.5.0).

```powershell
Get-FileHash .\Grabbit-0.5.0-Setup-x64.exe -Algorithm SHA256
Get-FileHash .\Grabbit-0.5.0-core-x64.zip -Algorithm SHA256
```

Close Grabbit. For Setup, use **Windows Settings → Apps → Installed apps → Grabbit → Uninstall**. For the ZIP, save any media you need and remove the extracted folder. Preferences may remain in your Windows profile.
