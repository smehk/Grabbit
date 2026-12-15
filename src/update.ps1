$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$base='https://github.com/smehk/Grabbit/releases'
$dir=Join-Path $env:LOCALAPPDATA 'Grabbit\Updates'
$manifest=Join-Path $dir 'release.txt'
$mode=$env:GRABBIT_ACTION
function Read-Release([string]$text) {
    if ($text.Trim() -cnotmatch '^(\d{1,5}\.\d{1,5}\.\d{1,5}) ([a-f0-9]{64}) ([A-Za-z0-9+/=]{4,32000}) ([A-Za-z0-9+/=]{512})$') {throw 'Manifest'}
    $version=$Matches[1]
    $digest=$Matches[2]
    $notes=$Matches[3]
    $signature=[Convert]::FromBase64String($Matches[4])
    $rsa=[Security.Cryptography.RSACryptoServiceProvider]::new()
    $rsa.PersistKeyInCsp=$false
    try {
        $rsa.FromXmlString('__PUBLIC_KEY__')
        $bytes=[Text.Encoding]::ASCII.GetBytes("Grabbit/windows-x64 $version $digest $notes")
        if(!$rsa.VerifyData($bytes,'SHA256',$signature)){throw 'Signature'}
    }finally{$rsa.Dispose()}
    return @{Version=$version;Digest=$digest;Notes=$notes}
}
function Fetch-Release {
    $web=[Net.WebClient]::new()
    try {
        $web.Headers['User-Agent']='Grabbit-Updater'
        $web.DownloadString("$base/latest/download/Grabbit-update.txt")
    }finally{$web.Dispose()}
}
function Fetch-Package($url,$path){
    $web=[Net.WebClient]::new()
    try{$web.DownloadFile($url,$path)}finally{$web.Dispose()}
}
function Test-Package($path,$hash){
    if(![IO.File]::Exists($path)){return $false}
    $stream=[IO.File]::OpenRead($path)
    $sha=[Security.Cryptography.SHA256]::Create()
    try{return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') -eq $hash}
    finally{$stream.Dispose();$sha.Dispose()}
}
function Install-Package($archive,$app,$new){
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $stage=Join-Path $app ('.update-'+[guid]::NewGuid().ToString('N'))
    $backup=Join-Path $stage 'old'
    $files=@('tools\deno.exe','tools\ffmpeg.exe','tools\ffprobe.exe','tools\ggml-base.bin','tools\yt-dlp.exe',
        'tools\FFmpeg-build.txt','tools\NOTICE.txt','tools\GPL-3.0.txt','tools\moteurs.sha256','tools\Rust-LICENSES.txt',
        'LIRE-MOI.txt','LICENSE','WebView2Loader.dll','Grabbit.exe')
    $done=@()
    $old=@()
    $clean=$true
    [void][IO.Directory]::CreateDirectory($stage)
    try {
        [IO.Compression.ZipFile]::ExtractToDirectory($archive,$stage)
        [void][IO.Directory]::CreateDirectory((Join-Path $backup 'tools'))
        $payload=Join-Path $stage 'Grabbit'
        foreach($f in $files){if(![IO.File]::Exists((Join-Path $payload $f))){throw 'Incomplete'}}
        foreach($f in $files){
            $to=Join-Path $app $f
            if([IO.File]::Exists($to)){
                [IO.File]::Move($to,(Join-Path $backup $f))
                $old+=$f
            }
            [IO.File]::Move((Join-Path $payload $f),$to)
            $done+=$f
        }
    }catch{
        $clean=$false
        foreach($f in $done){[IO.File]::Delete((Join-Path $app $f))}
        foreach($f in $old){[IO.File]::Move((Join-Path $backup $f),(Join-Path $app $f))}
        $clean=$true
        throw
    }finally{
        if($clean){[IO.Directory]::Delete($stage,$true)}
    }
    $reg=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Software\Microsoft\Windows\CurrentVersion\Uninstall\Grabbit.smehk_is1',$true)
    if($reg){
        try{
            $location=$reg.GetValue('InstallLocation')
            if($location -and (Join-Path $location 'Grabbit') -eq $app){$reg.SetValue('DisplayVersion',$new)}
        }finally{$reg.Close()}
    }
}
try{
    [void][IO.Directory]::CreateDirectory($dir)
    if($mode -eq 'check'){
        $text=Fetch-Release
        $r=Read-Release $text
        if([version]$r.Version -le [version]$env:GRABBIT_CURRENT){'current';exit 0}
        [IO.File]::WriteAllText($manifest,$text)
        "$($r.Version) $($r.Notes)"
        exit 0
    }
    $r=Read-Release ([IO.File]::ReadAllText($manifest))
    $v=$r.Version
    if([version]$v -le [version]$env:GRABBIT_CURRENT){throw 'Old'}
    $zip=Join-Path $dir "Grabbit-$v-windows-x64.zip"
    if($mode -eq 'stage'){
        if(!(Test-Package $zip $r.Digest)){
            $tmp="$zip.$PID.part"
            try{
                Fetch-Package "$base/download/v$v/Grabbit-$v-windows-x64.zip" $tmp
                if(!(Test-Package $tmp $r.Digest)){throw 'Hash'}
                [IO.File]::Copy($tmp,$zip,$true)
            }finally{[IO.File]::Delete($tmp)}
        }
        'ready'
        exit 0
    }
    if($mode -ne 'apply'){throw 'Mode'}
    $process=Get-Process -Id ([int]$env:GRABBIT_PID) -ErrorAction SilentlyContinue
    if($process -and !$process.WaitForExit(30000)){throw 'Busy'}
    if(!(Test-Package $zip $r.Digest)){throw 'Hash'}
    Install-Package $zip $env:GRABBIT_ROOT $v
    [IO.File]::Delete($zip)
    if($env:GRABBIT_RESTART -eq '1'){Start-Process -FilePath (Join-Path $env:GRABBIT_ROOT 'Grabbit.exe') -WorkingDirectory $env:GRABBIT_ROOT}
}catch{
    if($mode -eq 'apply'){[IO.File]::WriteAllText((Join-Path $dir 'failed'),'1')}
    exit 1
}
