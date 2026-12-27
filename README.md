<p align="center"><img src="docs/grabbit.svg" width="960" alt="Grabbit"></p>

<p align="center"><b>English</b> · <a href="README.fr.md">Français</a></p>

<p align="center"><strong>Download videos in batches. Edit files on your PC.</strong></p>

<p align="center">
  <a href="https://github.com/smehk/Grabbit/releases/download/v0.5.0/Grabbit-0.5.0-Setup-x64.exe"><img src="docs/art/setup-en.svg" width="306" alt="Install for Windows"></a>
  <a href="https://github.com/smehk/Grabbit/releases/download/v0.5.0/Grabbit-0.5.0-core-x64.zip"><img src="docs/art/zip-en.svg" width="209" alt="Portable ZIP"></a>
  <a href="guide/README.md"><img src="docs/art/guide-en.svg" width="187" alt="User guide"></a>
</p>

<p align="center"><sub>Windows x64 · 12 languages · 166 MB</sub></p>

<p align="center">Paste your links → Pick the quality and folder → Click <b>Grab</b></p>

**[Sort a folder](guide/README.md#sort)** · Preview clips, find duplicates and compare compression results.

## Media tools

<table>
<tr>
<td align="center" width="33%"><a href="guide/README.md#convert"><img src="docs/art/convert.svg" alt="Convert"><br><strong>Convert</strong></a><br><sub>Save a video’s audio track</sub></td>
<td align="center" width="33%"><a href="guide/README.md#compress"><img src="docs/art/compress.svg" alt="Compress"><br><strong>Compress</strong></a><br><sub>Set a target size in MB</sub></td>
<td align="center" width="33%"><a href="guide/README.md#trim"><img src="docs/art/trim.svg" alt="Trim"><br><strong>Trim</strong></a><br><sub>Cut or mute a scene</sub></td>
</tr>
<tr>
<td align="center" width="33%"><a href="guide/README.md#gif"><img src="docs/art/gif.svg" alt="Make a GIF"><br><strong>Make a GIF</strong></a><br><sub>Loop a short clip</sub></td>
<td align="center" width="33%"><a href="guide/README.md#transcribe"><img src="docs/art/transcribe.svg" alt="Transcribe"><br><strong>Transcribe</strong></a><br><sub>Generate subtitles offline</sub></td>
<td align="center" width="33%"><a href="guide/README.md#split"><img src="docs/art/split.svg" alt="Separate tracks"><br><strong>Separate tracks</strong></a><br><sub>Preview vocals and backing tracks</sub></td>
</tr>
</table>

<details>
<summary>Preview the download window</summary>

![Grabbit](docs/accueil.png)

</details>

<details>
<summary>Wake the robot</summary>

<p align="center"><img src="docs/arcade.gif" width="260" alt="Grabbit"></p>

</details>

## More details

<details>
<summary>Setup and portable ZIP</summary>

**Installer** — Choose your language, optional modules and shortcuts. Setup downloads Grabbit and installs WebView2 if needed.

**Portable ZIP** — Extract the entire folder and open **Grabbit.exe**. Keep the files together. WebView2 is required.

</details>

<details>
<summary>Modules and disk space</summary>

Select modules during setup or click **Install** in the tool you want to use. Remove or reinstall modules in **Settings → Modules**.

| Module | Download | On disk | Used for |
| --- | ---: | ---: | --- |
| Whisper Base | 148 MB | 148 MB | Transcription and subtitles |
| FFprobe | 95 MB | 231 MB | The other five tools |
| Spleeter | 53 MB | 55 MB | Local AI separation via Settings → Modules |

</details>

<details>
<summary>Privacy and updates</summary>

Your media stays on your PC. Downloads contact the original site and its delivery services. Only download media you have permission to use.

Grabbit contacts GitHub to install modules and check for updates at startup. Turn off **Automatic updates** in **Settings → Appearance** to check manually.

On 0.1.0, install the new version manually. On 0.2.0, automatic updates go through 0.3.0 and keep your modules.

</details>

[Release and checksums](https://github.com/smehk/Grabbit/releases/tag/v0.5.0) · [Security](SECURITY.md) · [Build](docs/PUBLICATION.md) · [Tests](docs/TESTS.md) · [GPLv3](LICENSE) · [Third-party notices](docs/NOTICE.txt)

<sub>Inspired by <a href="https://cobalt.tools/">Cobalt</a> and <a href="https://yoink.tools/">Yoink</a>.</sub>
