# Installs a published Setup and removes it. Only for a disposable machine.
param([Parameter(Mandatory)][string]$Setup)
$ErrorActionPreference = 'Stop'
$dir = "$env:LOCALAPPDATA\Programs\Grabbit"
if (Test-Path $dir) { throw 'Grabbit is already installed here.' }
$p = Start-Process $Setup -ArgumentList '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /TASKS="" /LOG=setup.log' -PassThru -Wait
if ($p.ExitCode) { Get-Content setup.log -Tail 30; throw "Setup exited $($p.ExitCode)" }
if (-not (Test-Path "$dir\Grabbit\Grabbit.exe")) { throw 'Grabbit.exe missing' }
if (Test-Path "$dir\Grabbit\tools\ffmpeg.exe") { throw 'FFmpeg must not be installed by Setup' }
$app = Start-Process "$dir\Grabbit\Grabbit.exe" -PassThru
Start-Sleep 15
if ($app.HasExited) { throw "Grabbit closed with code $($app.ExitCode)" }
Stop-Process -Id $app.Id -Force
Start-Sleep 3
$u = Start-Process "$dir\unins000.exe" -ArgumentList '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART' -PassThru -Wait
Start-Sleep 5
if ($u.ExitCode -or (Test-Path "$dir\Grabbit\Grabbit.exe")) { throw 'Uninstall failed' }
'Install, launch and uninstall OK'
