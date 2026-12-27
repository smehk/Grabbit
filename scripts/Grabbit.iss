#define Version "0.5.0"
#define Package "Grabbit-" + Version + "-core-x64.zip"
#define Digest "1ab12312d3e164607bafe22de2caf57960561229598c69f952780a51107331d0"
#define Runtime "..\.build\installer\MicrosoftEdgeWebview2Setup.exe"

#define ModulesURL "https://github.com/smehk/Grabbit/releases/download/v0.3.0/"
#define ProbeHash "ff181a5b52664aae7a9f673c3a718440706b33511e8a3e38064ff4f21f1a7bed"
#define ModelHash "60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe"

[Setup]
AppId=Grabbit.smehk
AppName=Grabbit
AppVersion={#Version}
AppPublisher=smehk
AppPublisherURL=https://github.com/smehk/Grabbit
DefaultDirName={localappdata}\Programs\Grabbit
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
DisableProgramGroupPage=yes
DisableWelcomePage=no
WizardStyle=modern dynamic
SetupIconFile=..\assets\grabbit.ico
UninstallDisplayIcon={app}\Grabbit\Grabbit.exe
OutputDir=..\dist
OutputBaseFilename=Grabbit-{#Version}-Setup-x64
ArchiveExtraction=auto
Compression=lzma2
SolidCompression=yes
CloseApplications=no
AllowNetworkDrive=no
AllowUNCPath=no


ShowLanguageDialog=yes
LanguageDetectionMethod=uilanguage

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"
Name: "de"; MessagesFile: "compiler:Languages\German.isl"
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"
Name: "pt"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
Name: "zh"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"
Name: "ja"; MessagesFile: "compiler:Languages\Japanese.isl"
Name: "ko"; MessagesFile: "compiler:Languages\Korean.isl"
Name: "ar"; MessagesFile: "compiler:Languages\Arabic.isl"
Name: "hi"; MessagesFile: "..\.build\installer\Hindi.islu"
Name: "ru"; MessagesFile: "compiler:Languages\Russian.isl"

[Messages]
en.WelcomeLabel2=Downloading Grabbit and its tools from GitHub. Microsoft WebView2 will be installed if necessary.%n%nClose Grabbit before continuing.%n%nYou can change the language in Settings.
fr.WelcomeLabel2=Téléchargement de Grabbit et de ses outils depuis GitHub. Microsoft WebView2 sera installé si nécessaire.%n%nFerme Grabbit avant de continuer.%n%nTu pourras changer de langue dans les réglages.
de.WelcomeLabel2=Grabbit und seine Tools werden von GitHub heruntergeladen. Microsoft WebView2 wird installiert, wenn nötig.%n%nSchließe Grabbit vor dem Fortfahren.%n%nIn den Einstellungen anpassbar
es.WelcomeLabel2=Descarga de Grabbit y sus herramientas desde GitHub. Microsoft WebView2 se instalará si es necesario.%n%nCierra Grabbit antes de continuar.%n%nModificable en ajustes
it.WelcomeLabel2=Download di Grabbit e dei suoi strumenti da GitHub. Microsoft WebView2 sarà installato se necessario.%n%nChiudi Grabbit prima di continuare.%n%nModificabile nelle impostazioni
pt.WelcomeLabel2=Download do Grabbit e de suas ferramentas do GitHub. O Microsoft WebView2 será instalado se necessário.%n%nFeche Grabbit antes de continuar.%n%nModificável nas configurações
zh.WelcomeLabel2=从GitHub下载Grabbit及其工具。若需要，将安装Microsoft WebView2。%n%n请先关闭Grabbit再继续%n%n可在设置中修改
ja.WelcomeLabel2=GrabbitとツールがGitHubからダウンロードされます。Microsoft WebView2が必須の場合、インストールされます。%n%n続行する前にGrabbitを閉じます%n%n設定で変更可能
ko.WelcomeLabel2=Grabbit과 도구를 GitHub에서 다운로드하고 Microsoft WebView2가 필요할 경우 설치됩니다.%n%nGrabbit을 종료한 후에 계속하세요.%n%n설정에서 수정 가능
ar.WelcomeLabel2=تثبيت Grabbit و أدواته من GitHub. سيتم تثبيت Microsoft WebView2 إذا لزم الأمر.%n%nإغلاق Grabbit قبل المتابعة.%n%nمُعدّل في الإعدادات
hi.WelcomeLabel2=Grabbit और उसके टूल्स को GitHub से डाउनलोड करें। Microsoft WebView2 अगर जरूरी हो तो इंस्टॉल किया जाएगा।%n%nकंटिन्यू करने से पहले Grabbit को बंद करें।%n%nसेटिंग्स में संपादित करें
ru.WelcomeLabel2=Загрузка Grabbit и его инструментов с GitHub. Microsoft WebView2 будет установлен, если необходимо.%n%nЗакройте Grabbit перед продолжением.%n%nИзменяется в настройках

[CustomMessages]
en.Shortcuts=Shortcuts
en.StartShortcut=Add Grabbit to Start Menu
en.DesktopShortcut=Create shortcut on Desktop
en.RuntimeError=WebView2 installation failed. Check your connection and retry.
en.Updates=Auto Updates
en.Github=Auto updates contact GitHub.
fr.Shortcuts=Raccourcis
fr.StartShortcut=Ajouter Grabbit au menu Démarrer
fr.DesktopShortcut=Créer un raccourci sur le Bureau
fr.RuntimeError=Échec de l’installation de WebView2. Vérifie ta connexion et réessaie.
fr.Updates=Mises à jour automatiques
fr.Github=Les mises à jour automatiques contactent GitHub.
de.Shortcuts=Verknüpfungen
de.StartShortcut=Grabbit im Startmenü hinzufügen
de.DesktopShortcut=Desktopverknüpfung erstellen
de.RuntimeError=WebView2-Installation fehlgeschlagen. Überprüfe deine Verbindung und versuche es erneut.
de.Updates=Automatische Updates
de.Github=Automatische Updates kontaktieren GitHub.
es.Shortcuts=Accesos directos
es.StartShortcut=Añadir Grabbit al Menú Inicio
es.DesktopShortcut=Crear un acceso directo en el Escritorio
es.RuntimeError=Error al instalar WebView2. Verifica tu conexión e intenta de nuevo.
es.Updates=Actualizaciones automáticas
es.Github=Las actualizaciones automáticas contactan a GitHub.
it.Shortcuts=Collegamenti
it.StartShortcut=Aggiungi Grabbit al menu Start
it.DesktopShortcut=Crea un collegamento sul desktop
it.RuntimeError=Installazione fallita di WebView2. Verifica la connessione e riprova.
it.Updates=Aggiornamenti automatici
it.Github=Gli aggiornamenti automatici contattano GitHub.
pt.Shortcuts=Atalhos
pt.StartShortcut=Adicionar Grabbit ao Menu Iniciar
pt.DesktopShortcut=Criar atalho no Desktop
pt.RuntimeError=Falha ao instalar WebView2. Verifique sua conexão e tente novamente.
pt.Updates=Atualizações automáticas
pt.Github=As atualizações automáticas contatam o GitHub.
zh.Shortcuts=快捷方式
zh.StartShortcut=将Grabbit添加到开始菜单
zh.DesktopShortcut=在桌面创建快捷方式
zh.RuntimeError=WebView2安装失败。请检查网络连接并重试。
zh.Updates=自动更新
zh.Github=自动更新会联系 GitHub。
ja.Shortcuts=ショートカット
ja.StartShortcut=スタートメニューにGrabbitを追加
ja.DesktopShortcut=デスクトップにショートカットを作成
ja.RuntimeError=WebView2のインストールに失敗しました。インターネット接続を確認して再試行してください。
ja.Updates=自動更新
ja.Github=自動更新はGitHubに連絡します。
ko.Shortcuts=바로 가기
ko.StartShortcut=시작 메뉴에 Grabbit 추가
ko.DesktopShortcut=바탕 화면에 바로 가기 만들기
ko.RuntimeError=WebView2 설치 실패. 인터넷 연결을 확인하고 다시 시도하세요.
ko.Updates=자동 업데이트
ko.Github=자동 업데이트는 GitHub와 연락합니다.
ar.Shortcuts=الاختصارات
ar.StartShortcut=إضافة Grabbit إلى قائمة ابدأ
ar.DesktopShortcut=إنشاء رابط على الجهاز
ar.RuntimeError=فشل تثبيت WebView2. تأكد من اتصالك وحاول مرة أخرى.
ar.Updates=تحديثات تلقائية
ar.Github=التحديثات التلقائية تواصل مع GitHub.
hi.Shortcuts=शॉर्टकट्स
hi.StartShortcut=स्टार्ट मेनू में Grabbit जोड़ें
hi.DesktopShortcut=डेस्कटॉप पर शॉर्टकट बनाएं
hi.RuntimeError=WebView2 इंस्टॉलेशन विफल। कनेक्शन चेक करें और पुनः प्रयास करें।
hi.Updates=ऑटो अपडेट
hi.Github=ऑटो अपडेट GitHub से संपर्क करते हैं।
ru.Shortcuts=Ярлыки
ru.StartShortcut=Добавить Grabbit в меню «Пуск»
ru.DesktopShortcut=Создать ярлык на рабочем столе
ru.RuntimeError=Не удалось установить WebView2. Проверьте соединение и повторите попытку.
ru.Updates=Автоматические обновления
ru.Github=Автоматические обновления связываются с GitHub.

en.OptTitle=Optional modules
en.OptLater=You can also install these later in Settings → Modules.
en.OptProbe=Reads media details so you can convert, compress, trim, create GIFs and separate audio tracks.
en.OptWhisper=Turns speech into text or subtitles on your PC, even offline.
en.OptBase=Neither module is needed to download videos or audio.
en.OptInstalled=Already installed
en.OptUnit=MB
fr.OptTitle=Modules facultatifs
fr.OptLater=Tu pourras aussi les installer dans Réglages → Modules.
fr.OptProbe=Analyse tes fichiers pour les convertir, les compresser, les découper, créer des GIF et séparer les pistes audio.
fr.OptWhisper=Transforme la parole en texte ou en sous-titres sur ton PC, même hors ligne.
fr.OptBase=Tu peux télécharger des vidéos et de l’audio sans ces modules.
fr.OptInstalled=Déjà installé
fr.OptUnit=Mo
de.OptTitle=Optionale Module
de.OptLater=Auch später unter Einstellungen → Module verfügbar.
de.OptProbe=Analysiert Medien zum Konvertieren, Komprimieren, Schneiden, Erstellen von GIFs und Trennen von Tonspuren.
de.OptWhisper=Wandelt Sprache auf deinem PC in Text oder Untertitel um, auch offline.
de.OptBase=Für Video- und Audiodownloads sind keine Module nötig.
de.OptInstalled=Bereits installiert
de.OptUnit=MB
es.OptTitle=Módulos opcionales
es.OptLater=También puedes instalarlos en Ajustes → Módulos.
es.OptProbe=Analiza archivos para convertir, comprimir, recortar, crear GIF y separar pistas de audio.
es.OptWhisper=Convierte voz en texto o subtítulos en tu PC, incluso sin conexión.
es.OptBase=No necesitas estos módulos para descargar vídeo o audio.
es.OptInstalled=Ya instalado
es.OptUnit=MB
it.OptTitle=Moduli facoltativi
it.OptLater=Puoi installarli anche da Impostazioni → Moduli.
it.OptProbe=Analizza i file per convertirli, comprimerli, tagliarli, creare GIF e separare le tracce audio.
it.OptWhisper=Trasforma la voce in testo o sottotitoli sul PC, anche offline.
it.OptBase=Puoi scaricare video e audio senza questi moduli.
it.OptInstalled=Già installato
it.OptUnit=MB
pt.OptTitle=Módulos opcionais
pt.OptLater=Instale também em Configurações → Módulos.
pt.OptProbe=Analisa arquivos para converter, comprimir, cortar, criar GIFs e separar faixas de áudio.
pt.OptWhisper=Transforma a fala em texto ou legendas no PC, mesmo sem internet.
pt.OptBase=Você pode baixar vídeos e áudios sem estes módulos.
pt.OptInstalled=Já instalado
pt.OptUnit=MB
zh.OptTitle=可选模块
zh.OptLater=稍后也可在“设置 → 模块”中安装。
zh.OptProbe=分析媒体文件，用于转换、压缩、剪辑、制作 GIF 和分离音轨。
zh.OptWhisper=在本机将语音转为文字或字幕，离线也能使用。
zh.OptBase=下载视频或音频无需安装这些模块。
zh.OptInstalled=已安装
zh.OptUnit=MB
ja.OptTitle=オプションのモジュール
ja.OptLater=後から「設定 → モジュール」でもインストールできます。
ja.OptProbe=メディアを解析し、変換、圧縮、カット、GIF 作成、音声分離を可能にします。
ja.OptWhisper=PC 上で音声をテキストや字幕に変換します。オフラインでも利用できます。
ja.OptBase=動画や音声のダウンロードにはどちらも不要です。
ja.OptInstalled=インストール済み
ja.OptUnit=MB
ko.OptTitle=선택 모듈
ko.OptLater=나중에 설정 → 모듈에서도 설치할 수 있습니다.
ko.OptProbe=파일을 분석하여 변환, 압축, 자르기, GIF 만들기 및 오디오 분리를 지원합니다.
ko.OptWhisper=오프라인에서도 PC에서 음성을 텍스트 또는 자막으로 변환합니다.
ko.OptBase=동영상이나 오디오 다운로드에는 모듈이 필요하지 않습니다.
ko.OptInstalled=이미 설치됨
ko.OptUnit=MB
ar.OptTitle=وحدات اختيارية
ar.OptLater=يمكنك تثبيتها لاحقًا من الإعدادات ← الوحدات.
ar.OptProbe=يحلّل الملفات لتحويلها وضغطها وقصّها وإنشاء صور GIF وفصل المسارات الصوتية.
ar.OptWhisper=يحوّل الكلام إلى نص أو ترجمات على جهازك حتى من دون إنترنت.
ar.OptBase=يمكنك تنزيل الفيديو والصوت دون هذه الوحدات.
ar.OptInstalled=مثبّت مسبقًا
ar.OptUnit=MB
hi.OptTitle=वैकल्पिक मॉड्यूल
hi.OptLater=इन्हें बाद में सेटिंग → मॉड्यूल से भी इंस्टॉल कर सकते हैं।
hi.OptProbe=फ़ाइल का विश्लेषण करके रूपांतरण, संपीड़न, कटिंग, GIF बनाने और ऑडियो ट्रैक अलग करने में मदद करता है।
hi.OptWhisper=आपके पीसी पर ऑफ़लाइन भी आवाज़ को टेक्स्ट या सबटाइटल में बदलता है।
hi.OptBase=वीडियो या ऑडियो डाउनलोड करने के लिए इनकी ज़रूरत नहीं है।
hi.OptInstalled=पहले से इंस्टॉल है
hi.OptUnit=MB
ru.OptTitle=Дополнительные модули
ru.OptLater=Их можно установить позже в разделе «Настройки → Модули».
ru.OptProbe=Анализирует файлы для конвертации, сжатия, обрезки, создания GIF и разделения звука.
ru.OptWhisper=Преобразует речь в текст или субтитры на вашем ПК даже без интернета.
ru.OptBase=Для скачивания видео и аудио эти модули не нужны.
ru.OptInstalled=Уже установлен
ru.OptUnit=МБ

[Tasks]
Name: "startmenu"; Description: "{cm:StartShortcut}"; GroupDescription: "{cm:Shortcuts}"
Name: "desktopicon"; Description: "{cm:DesktopShortcut}"; GroupDescription: "{cm:Shortcuts}"; Flags: unchecked

Name: "updates"; Description: "{cm:Updates}"; GroupDescription: "{cm:Github}"

[INI]
Filename: "{app}\Grabbit\language.ini"; Section: "Grabbit"; Key: "locale"; String: "{language}"
Filename: "{app}\Grabbit\language.ini"; Section: "Grabbit"; Key: "auto"; String: "{code:AutoPreference}"

[UninstallDelete]
Type: files; Name: "{app}\Grabbit\tools\ggml-base.bin"
Type: files; Name: "{app}\Grabbit\tools\ffprobe.exe"
Type: files; Name: "{app}\Grabbit\language.ini"

[Files]
Source: "{#Runtime}"; Flags: dontcopy
Source: "https://github.com/smehk/Grabbit/releases/download/v{#Version}/{#Package}"; DestName: "{#Package}"; DestDir: "{app}"; Hash: "{#Digest}"; ExternalSize: 362287626; Flags: external download extractarchive recursesubdirs ignoreversion

Source: "{#ModulesURL}ffprobe.zip"; DestName: "ffprobe.zip"; DestDir: "{app}\Grabbit\tools"; Hash: "5d4f09300433285438ed5282612ff6c338c9f2ec67d2801f8b9865077b7a5e94"; ExternalSize: 230862848; Flags: external download extractarchive recursesubdirs ignoreversion; Check: NeedProbe
Source: "{#ModulesURL}ggml-base.bin"; DestName: "ggml-base.bin"; DestDir: "{app}\Grabbit\tools"; Hash: "{#ModelHash}"; ExternalSize: 147951465; Flags: external download ignoreversion; Check: NeedWhisper

[Icons]
Name: "{userprograms}\Grabbit"; Filename: "{app}\Grabbit\Grabbit.exe"; WorkingDir: "{app}\Grabbit"; Tasks: startmenu
Name: "{userdesktop}\Grabbit"; Filename: "{app}\Grabbit\Grabbit.exe"; WorkingDir: "{app}\Grabbit"; Tasks: desktopicon

[Registry]
Root: HKCU; Subkey: "Software\Classes\Directory\shell\GrabbitSort"; ValueType: string; ValueData: "Trier avec Grabbit"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\Directory\shell\GrabbitSort"; ValueType: string; ValueName: "Icon"; ValueData: """{app}\Grabbit\Grabbit.exe"",0"
Root: HKCU; Subkey: "Software\Classes\Directory\shell\GrabbitSort\command"; ValueType: string; ValueData: """{app}\Grabbit\Grabbit.exe"" --sort ""%1"""
Root: HKCU; Subkey: "Software\Classes\Directory\Background\shell\GrabbitSort"; ValueType: string; ValueData: "Trier avec Grabbit"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\Directory\Background\shell\GrabbitSort"; ValueType: string; ValueName: "Icon"; ValueData: """{app}\Grabbit\Grabbit.exe"",0"
Root: HKCU; Subkey: "Software\Classes\Directory\Background\shell\GrabbitSort\command"; ValueType: string; ValueData: """{app}\Grabbit\Grabbit.exe"" --sort ""%V"""

[Run]
Filename: "{app}\Grabbit\Grabbit.exe"; Description: "{cm:LaunchProgram,Grabbit}"; Flags: postinstall nowait skipifsilent

[Code]
var
  ModulesPage: TWizardPage;
  ProbeBox, WhisperBox: TNewCheckBox;
  ProbeWanted, WhisperWanted: Boolean;

function AddLabel(Y, Indent: Integer; Text: String): Integer;
var
  L: TNewStaticText;
begin
  L := TNewStaticText.Create(ModulesPage);
  L.Parent := ModulesPage.Surface;
  L.Left := ScaleX(Indent);
  L.Top := Y;
  L.Width := ModulesPage.SurfaceWidth - L.Left;
  L.AutoSize := False;
  L.WordWrap := True;
  L.Caption := Text;
  L.AdjustHeight;
  Result := L.Top + L.Height;
end;

function AddModule(var Box: TNewCheckBox; Y: Integer; Text: String): Integer;
begin
  Box := TNewCheckBox.Create(ModulesPage);
  Box.Parent := ModulesPage.Surface;
  Box.SetBounds(0, Y, ModulesPage.SurfaceWidth, ScaleY(22));
  Box.Font.Style := [fsBold];
  Result := AddLabel(Y + Box.Height, 19, Text) + ScaleY(14);
end;

procedure InitializeWizard;
var
  Y: Integer;
  Choice: String;
begin
  ModulesPage := CreateCustomPage(wpSelectDir, CustomMessage('OptTitle'), CustomMessage('OptLater'));
  Y := AddModule(ProbeBox, 0, CustomMessage('OptProbe'));
  Y := AddModule(WhisperBox, Y, CustomMessage('OptWhisper'));
  Y := AddLabel(Y, 0, CustomMessage('OptBase'));
  Choice := Lowercase(ExpandConstant('{param:MODULES|}'));
  ProbeWanted := (Choice = 'probe') or (Choice = 'both');
  WhisperWanted := (Choice = 'whisper') or (Choice = 'both');
  ProbeBox.Checked := ProbeWanted;
  WhisperBox.Checked := WhisperWanted;
end;

function Present(Name, Digest: String): Boolean;
var
  Path: String;
begin
  Path := AddBackslash(WizardDirValue) + 'Grabbit\tools\' + Name;
  Result := False;
  if FileExists(Path) then
    try
      Result := CompareText(GetSHA256OfFile(Path), Digest) = 0;
    except
      Log('Could not verify ' + Name);
    end;
end;

procedure Describe(Box: TNewCheckBox; Name, Size: String; Installed, Wanted: Boolean);
begin
  Box.Enabled := not Installed;
  Box.Checked := Installed or Wanted;
  if Installed then
    Box.Caption := Name + '  —  ' + CustomMessage('OptInstalled')
  else
    Box.Caption := Name + '  —  ' + Size + ' ' + CustomMessage('OptUnit');
end;

procedure CurPageChanged(CurPageID: Integer);
begin
  if CurPageID = ModulesPage.ID then begin
    if ProbeBox.Enabled then ProbeWanted := ProbeBox.Checked;
    if WhisperBox.Enabled then WhisperWanted := WhisperBox.Checked;
    Describe(ProbeBox, 'FFprobe', '95', Present('ffprobe.exe', '{#ProbeHash}'), ProbeWanted);
    Describe(WhisperBox, 'Whisper Base', '148', Present('ggml-base.bin', '{#ModelHash}'), WhisperWanted);
  end;
end;

function NeedProbe: Boolean;
begin
  Result := ProbeBox.Checked and ProbeBox.Enabled;
end;

function NeedWhisper: Boolean;
begin
  Result := WhisperBox.Checked and WhisperBox.Enabled;
end;

function AutoPreference(Param: String): String;
begin
  if WizardIsTaskSelected('updates') then Result := '1' else Result := '0';
end;

function RuntimePresent: Boolean;
var
  V: String;
  Key: String;
begin
  Key := 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';
  Result := (RegQueryStringValue(HKLM32, Key, 'pv', V) and (V <> '') and (V <> '0.0.0.0'))
         or (RegQueryStringValue(HKCU32, Key, 'pv', V) and (V <> '') and (V <> '0.0.0.0'));
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Code: Integer;
begin
  Result := '';
  if RuntimePresent then Exit;
  ExtractTemporaryFile('MicrosoftEdgeWebview2Setup.exe');
  if not Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebview2Setup.exe'), '/silent /install', '',
              SW_HIDE, ewWaitUntilTerminated, Code) or not RuntimePresent then
    Result := CustomMessage('RuntimeError');
end;
