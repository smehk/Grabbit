$ErrorActionPreference="Stop"
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class GrabbitCapture {
 [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr hwnd,uint msg,IntPtr wp,IntPtr lp);
 [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hwnd,IntPtr dc,uint flag);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hwnd,out RECT r);
 [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hwnd,int n);
 [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr ctx);
 public struct RECT {public int l,t,r,b;}
}
'@
[void][GrabbitCapture]::SetThreadDpiAwarenessContext([IntPtr](-4))
$log="$env:LOCALAPPDATA\GrabbitBuild\trace.txt"
Set-Content -Path $log -Value 'test'
$p=Start-Process -FilePath "$PSScriptRoot\..\.build\controle\check-identity.exe" -WorkingDirectory "$PSScriptRoot\..\.build\controle" -WindowStyle Hidden -PassThru
$seen=@{}
for($k=0;$k -lt 380 -and !$p.HasExited;$k++){
 Start-Sleep -Milliseconds 100
 $p.Refresh()
 $hwnd=$p.MainWindowHandle
 if($hwnd -eq 0){continue}
 $line=Get-Content -Path $log -Tail 1
 if($line -match 'SCREEN (hoquet|identite|logos|sourire|historique|depot|desactive|accueil|reglages|couper|compresser|convertir|gif|transcrire|separer)' -and !$seen[$Matches[1]]){
 $name=$Matches[1]
 $r=New-Object GrabbitCapture+RECT
 [void][GrabbitCapture]::GetWindowRect($hwnd,[ref]$r)
 if($r.r-$r.l -lt 200 -or $r.b-$r.t -lt 200){continue}
 $bmp=[System.Drawing.Bitmap]::new($r.r-$r.l,$r.b-$r.t)
 $g=[System.Drawing.Graphics]::FromImage($bmp)
 $dc=$g.GetHdc()
 $ok=[GrabbitCapture]::PrintWindow($hwnd,$dc,2)
 $g.ReleaseHdc($dc)
 $g.Dispose()
 $bmp.Save("$PSScriptRoot\..\captures\$name.png",[System.Drawing.Imaging.ImageFormat]::Png)
 $bmp.Dispose()
 $icon=[GrabbitCapture]::SendMessage($hwnd,127,[intptr]1,[intptr]0)
 if($icon -eq [intptr]::Zero){throw "Icône de fenêtre absente"}
 $style=[GrabbitCapture]::GetWindowLong($hwnd,-16)
 "$name capture $ok resize $($style -band 0x40000) maximize $($style -band 0x10000)"
 $seen[$name]=$true
 }
}
if(!$p.HasExited){[void]$p.CloseMainWindow()}
Get-Content $log -Tail 1
