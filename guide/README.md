<p align="center"><img src="../docs/grabbit.svg" width="960" alt="Grabbit"></p>

[← Home](../README.md) · [Français](fr/README.md)

# Grabbit user guide

## Install or run the portable version

<a href="https://github.com/smehk/Grabbit/releases/download/v0.3.1/Grabbit-0.3.1-Setup-r2-x64.exe"><img width="285" src="../docs/art/setup-en.svg" alt="Setup"></a> <a href="https://github.com/smehk/Grabbit/releases/download/v0.3.1/Grabbit-0.3.1-core-x64.zip"><img width="195" src="../docs/art/zip-en.svg" alt="ZIP"></a>

- **Setup** — Choose your language and folder, then select any optional modules and shortcuts. Start menu is checked by default. Stay online while Setup downloads Grabbit and, if needed, WebView2.
- **Portable** — Right-click the ZIP → **Extract All**. Open the extracted folder and run **Grabbit.exe**. Keep the tools folder and DLL next to it. [Get WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) if needed.

## Language and updates

Choose a language during setup or when you open the portable edition for the first time. Change it in **Settings → Appearance**. The screenshots below use French.

Automatic updates are on by default. Grabbit checks GitHub at startup, downloads the verified release in the background and installs it on exit. The top-right notice reopens the release notes. To stop automatic checks, uncheck **Automatic updates** and use the manual check button instead.

If you have 0.1.0, close it and install 0.3.1 manually once.

## Install only what you use

The base download is **166 MB**. Leave both boxes unchecked if you only want to download media. Select **FFprobe** for editing or **Whisper Base** for offline transcription. Setup keeps existing modules.

You can also click **Install** in any tool later and switch tabs during the download. No browser opens. The module comes from GitHub, and your media stays local.

| Module | Download | On disk | Used for |
| --- | ---: | ---: | --- |
| Whisper Base | 148 MB | 148 MB | Transcription and subtitles |
| FFprobe | 95 MB | 231 MB | Conversion, compression, trimming, GIFs and audio separation |

Use **Settings → Modules** to uninstall or reinstall. Wait for media jobs to finish before removing a module. The modules you keep work offline. Allow extra free space for extraction.

The automatic upgrade from 0.2.0 still uses a 408 MB compatibility archive once. To free space after upgrading, remove the modules you do not use.

## Download a batch

![Grabbit](../docs/accueil.png)

The steps below refer to the labels in the screenshots.

1. Paste one link per line. Enable **Inclure les playlists** only for complete playlists.
2. Pick **Vidéo** (video), **Audio** or **Sans son** (muted), quality and one folder for the batch.
3. Click **Grab**. Track or pause transfers in the queue. Resume support depends on the site.
4. Save frequent folders under **Réglages → Téléchargements**.

## Edit a local file

Drop a file into a tool. Click **Exporter…** and choose a new name before switching tools. Unsaved edits are discarded.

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

Select the spoken language. Choose **TXT** for a transcript or **SRT** for timed subtitles. Whisper Base runs locally. Review the result for errors.

<a id="split"></a>

### Split stereo

<img src="../docs/art/split.svg" width="190" alt="Split stereo">

Open a stereo file. **Centre** sums the channels and **Côtés** uses their difference. Vocals and instruments may still overlap.

## Verify and uninstall

The files are unsigned. Compare the PowerShell result with the matching .sha256 file from the [GitHub release](https://github.com/smehk/Grabbit/releases/tag/v0.3.1).

```powershell
Get-FileHash .\Grabbit-0.3.1-Setup-r2-x64.exe -Algorithm SHA256
Get-FileHash .\Grabbit-0.3.1-core-x64.zip -Algorithm SHA256
```

Close Grabbit. For Setup, use **Windows Settings → Apps → Installed apps → Grabbit → Uninstall**. For the ZIP, save any media you need and remove the extracted folder. Preferences may remain in your Windows profile.
