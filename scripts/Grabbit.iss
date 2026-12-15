#define Version "0.1.0"
#define Package "Grabbit-" + Version + "-windows-x64.zip"
#define Digest "6e05015787950835a31237525fa89fabea0a0f08ad568a2f98bfaabc4e80811e"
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


[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"

[Messages]
en.WelcomeLabel2=Setup will download Grabbit and its media tools from GitHub (408 MB). Microsoft WebView2 will be installed if needed.%n%nClose Grabbit before continuing. You can choose your shortcuts on the next screens.
fr.WelcomeLabel2=L’assistant téléchargera Grabbit et ses outils depuis GitHub (408 Mo). Microsoft WebView2 sera installé si nécessaire.%n%nFerme Grabbit avant de continuer. Tu pourras choisir tes raccourcis aux étapes suivantes.

[CustomMessages]
en.Shortcuts=Shortcuts
fr.Shortcuts=Raccourcis
en.DesktopShortcut=Create a desktop shortcut
fr.DesktopShortcut=Créer un raccourci sur le Bureau
en.StartShortcut=Add Grabbit to the Start menu
fr.StartShortcut=Ajouter Grabbit au menu Démarrer
en.RuntimeError=WebView2 installation failed. Check your Internet connection and try again.
fr.RuntimeError=Échec de l’installation de WebView2. Vérifie ta connexion et réessaie.

[Tasks]
Name: "startmenu"; Description: "{cm:StartShortcut}"; GroupDescription: "{cm:Shortcuts}"
Name: "desktopicon"; Description: "{cm:DesktopShortcut}"; GroupDescription: "{cm:Shortcuts}"; Flags: unchecked

[Files]
Source: "{#Runtime}"; Flags: dontcopy
Source: "https://github.com/smehk/Grabbit/releases/download/v{#Version}/{#Package}"; DestName: "{#Package}"; DestDir: "{app}"; Hash: "{#Digest}"; ExternalSize: 739986681; Flags: external download extractarchive recursesubdirs ignoreversion

[Icons]
Name: "{userprograms}\Grabbit"; Filename: "{app}\Grabbit\Grabbit.exe"; WorkingDir: "{app}\Grabbit"; Tasks: startmenu
Name: "{userdesktop}\Grabbit"; Filename: "{app}\Grabbit\Grabbit.exe"; WorkingDir: "{app}\Grabbit"; Tasks: desktopicon

[Run]
Filename: "{app}\Grabbit\Grabbit.exe"; Description: "{cm:LaunchProgram,Grabbit}"; Flags: postinstall nowait skipifsilent

[Code]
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
