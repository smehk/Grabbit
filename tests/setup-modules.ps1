param([switch]$Online)
$ErrorActionPreference='Stop'
$reg='HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Grabbit.smehk_is1'
if(Test-Path $reg){throw 'Existing installation. Use a clean test account.'}
$exe=(Resolve-Path 'dist/Grabbit-0.3.1-Setup-r2-x64.exe').Path
if(!$Online){
 $iss=[IO.File]::ReadAllText("$PWD/scripts/Grabbit.iss")
 $s=$iss.Replace('Grabbit-{#Version}-Setup-r2-x64','Grabbit-test-options').Replace('https://github.com/smehk/Grabbit/releases/download/v{#Version}/{#Package}"; DestName: "{#Package}', '{src}\{#Package}').Replace('{#ModulesURL}ffprobe.zip"; DestName: "ffprobe.zip','{src}\..\.build\modules\ffprobe.zip').Replace('{#ModulesURL}ggml-base.bin"; DestName: "ggml-base.bin','{src}\..\.build\modules\ggml-base.bin').Replace('external download','external')
 if($s.Contains('Source: "https:') -or $s.Contains('Source: "{#ModulesURL}')){throw 'Unexpected network source'}
 [IO.File]::WriteAllText("$PWD/.build/modules-test.iss",$s,[Text.UTF8Encoding]::new($true))
 & .build/installer/compiler/ISCC.exe /Q .build/modules-test.iss
 if($LASTEXITCODE){throw 'Compile'}
 $exe=(Resolve-Path 'dist/Grabbit-test-options.exe').Path
}
$choices=if($Online){@('both')}else{@('none','probe','whisper','both')}
foreach($choice in $choices){
 if(Test-Path $reg){throw 'Previous setup still registered'}
 $dir="$env:LOCALAPPDATA\GrabbitBuild\setup-"+[guid]::NewGuid().ToString('N')
 $log="$env:TEMP\Grabbit-$choice.log"
 function Invoke-SetupCheck($mode){
  $argsList='/LANG=fr /VERYSILENT /SUPPRESSMSGBOXES /NORESTART /TASKS="" /DIR="'+$dir+'" /LOG="'+$log+'"'
  if($mode -ne 'none'){$argsList+=" /MODULES=$mode"}
  $p=Start-Process $exe -ArgumentList $argsList -WindowStyle Hidden -PassThru -Wait
  if($p.ExitCode){Get-Content $log -Tail 18;throw "Setup $mode exited $($p.ExitCode)"}
 }
 try{
  Invoke-SetupCheck $choice
  $path="$dir\Grabbit\tools"
  $probe=$choice -in 'probe','both'
  $model=$choice -in 'whisper','both'
  if(!(Test-Path "$dir\Grabbit\Grabbit.exe")){throw 'Core absent'}
  if((Get-Content "$dir\Grabbit\language.ini") -notcontains 'locale=fr'){throw 'Locale'}
  foreach($line in Get-Content docs/moteurs.sha256){
   $digest,$file=$line -split '\s+'
   $item=if($file.EndsWith('.dll')){"$dir\Grabbit\$file"}else{"$path\$file"}
   $wanted=if($file -eq 'ffprobe.exe'){$probe}elseif($file -eq 'ggml-base.bin'){$model}else{$true}
   if((Test-Path $item) -ne $wanted){throw "$choice / $file"}
   if($wanted -and (Get-FileHash $item).Hash -ne $digest){throw "Digest $file"}
  }
  "OK $choice"
  if(!$Online -and $choice -eq 'both'){
   $stamp=(Get-Item "$path\ggml-base.bin").CreationTimeUtc
   Invoke-SetupCheck none
   if(!(Test-Path "$path\ffprobe.exe") -or (Get-Item "$path\ggml-base.bin").CreationTimeUtc -ne $stamp){throw 'Reinstall'}
   'OK reinstall'
  }
 }finally{
  $u="$dir\unins000.exe"
  if((Test-Path $u) -and $dir.StartsWith("$env:LOCALAPPDATA\GrabbitBuild\setup-")){
   $q=Start-Process $u -ArgumentList '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART' -WindowStyle Hidden -PassThru -Wait
   if($q.ExitCode -or (Test-Path $reg) -or (Test-Path "$dir\Grabbit\Grabbit.exe")){throw 'Uninstall'}
  }
 }
}
