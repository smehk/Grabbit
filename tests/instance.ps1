$ErrorActionPreference="Stop"
$exe=(Resolve-Path "dist/Grabbit/Grabbit.exe").Path
if(Get-Process Grabbit -ErrorAction SilentlyContinue){throw 'Session Grabbit en cours'}
$env:WEBVIEW2_USER_DATA_FOLDER="$env:LOCALAPPDATA\GrabbitBuild\profil-once"
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class GrabWindow {
 [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h,int n);
 [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
}
"@
function Start-GrabbitCheck {Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) -PassThru -WindowStyle Hidden}
$batch=@(1..8|ForEach-Object {Start-GrabbitCheck})
try{
 Start-Sleep -Seconds 3
 $alive=@($batch|Where-Object {!$_.HasExited})
 if($alive.Count -ne 1){throw "Instances $($alive.Count)"}
 $p=$alive[0]
 $p.Refresh()
 $h=$p.MainWindowHandle
 if(!$h){throw 'Aucune fenêtre'}
 [void][GrabWindow]::ShowWindowAsync($h,6)
 Start-Sleep -Milliseconds 600
 if(![GrabWindow]::IsIconic($h)){throw 'Non réduite'}
 $again=Start-GrabbitCheck
 $batch+=$again
 if(!$again.WaitForExit(3000)){throw 'Doublon'}
 Start-Sleep -Milliseconds 700
 if([GrabWindow]::IsIconic($h)){throw 'Encore réduite'}
 '8 launches -> 1 window, relaunch restored'
 [void]$p.CloseMainWindow()
 if(!$p.WaitForExit(4000)){throw 'Sortie impossible'}
 $p=Start-GrabbitCheck
 $batch+=$p
 Start-Sleep -Seconds 2
 if($p.HasExited -or !$p.MainWindowHandle){throw 'Relance impossible'}
 'Restart OK'
}finally{
 foreach($app in $batch){if(!$app.HasExited){[void]$app.CloseMainWindow()}}
}
