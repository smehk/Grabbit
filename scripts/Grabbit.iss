#define Version "0.3.0"
#define Package "Grabbit-" + Version + "-core-x64.zip"
#define Digest "08a3eb632e094b3b677c3d2a08dfb7766c140286a458a2f9077115ed5ba943a8"
#define Runtime "..\.build\installer\MicrosoftEdgeWebview2Setup.exe"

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
Source: "https://github.com/smehk/Grabbit/releases/download/v{#Version}/{#Package}"; DestName: "{#Package}"; DestDir: "{app}"; Hash: "{#Digest}"; ExternalSize: 361537799; Flags: external download extractarchive recursesubdirs ignoreversion

[Icons]
Name: "{userprograms}\Grabbit"; Filename: "{app}\Grabbit\Grabbit.exe"; WorkingDir: "{app}\Grabbit"; Tasks: startmenu
Name: "{userdesktop}\Grabbit"; Filename: "{app}\Grabbit\Grabbit.exe"; WorkingDir: "{app}\Grabbit"; Tasks: desktopicon

[Run]
Filename: "{app}\Grabbit\Grabbit.exe"; Description: "{cm:LaunchProgram,Grabbit}"; Flags: postinstall nowait skipifsilent

[Code]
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
