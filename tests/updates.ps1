$ErrorActionPreference='Stop'
$base=Join-Path $env:LOCALAPPDATA ('GrabbitBuild\update-test-'+[guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($base)
$env:LOCALAPPDATA=$base
$env:GRABBIT_CURRENT='0.2.0'
$env:GRABBIT_ROOT=Join-Path $base 'Portable'
$env:GRABBIT_PID='2147483640'
$env:GRABBIT_RESTART='0'
$worker=[IO.File]::ReadAllText("$PWD\src\update.ps1")
$rsa=[Security.Cryptography.RSACryptoServiceProvider]::new(3072)
$rsa.PersistKeyInCsp=$false
$worker=$worker.Replace('__PUBLIC_KEY__',$rsa.ToXmlString($false)).Replace('$text=Fetch-Release','$text=[IO.File]::ReadAllText("$env:LOCALAPPDATA\mock.txt")').Replace('Fetch-Package "$base/download/v$v/Grabbit-$v-core-x64.zip" $tmp','[IO.File]::Copy("$env:LOCALAPPDATA\mock.zip",$tmp)')
$expected=Get-ChildItem dist/Grabbit -Recurse -File | Where-Object Name -notin 'ggml-base.bin','ffprobe.exe'
foreach($f in $expected){
 $rel=$f.FullName.Substring("$PWD\dist\Grabbit\".Length)
 foreach($d in 'Portable','Source\Grabbit'){
  $p=Join-Path "$base\$d" $rel
  [void][IO.Directory]::CreateDirectory((Split-Path $p))
  [IO.File]::WriteAllText($p,$d)
 }
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory("$base\Source","$base\mock.zip")
$sha=(Get-FileHash "$base\mock.zip").Hash.ToLowerInvariant()
function Write-TestManifest($version){
 $notes='e30='
 $sig=[Convert]::ToBase64String($rsa.SignData([Text.Encoding]::ASCII.GetBytes("Grabbit/windows-x64 $version $sha $notes"),'SHA256'))
 [IO.File]::WriteAllText("$base\mock.txt","$version $sha $notes $sig")
}
function Invoke-TestWorker($action,$shouldPass){
 $env:GRABBIT_ACTION=$action
 $p=[Diagnostics.ProcessStartInfo]::new()
 $p.FileName="$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
 $p.UseShellExecute=$false
 $p.CreateNoWindow=$true
 $p.RedirectStandardOutput=$true
 $p.RedirectStandardError=$true
 foreach($arg in @('-NoProfile','-NonInteractive','-Command',$worker)){$p.ArgumentList.Add($arg)}
 $proc=[Diagnostics.Process]::Start($p)
 $msg=$proc.StandardOutput.ReadToEnd()
 $err=$proc.StandardError.ReadToEnd()
 $proc.WaitForExit()
 if(($proc.ExitCode -eq 0) -ne $shouldPass){throw "$action failed $msg $err"}
 "$action expected success=$shouldPass $msg"
}
Write-TestManifest '0.2.0'
Invoke-TestWorker check $true
Write-TestManifest '0.2.1'
[IO.File]::WriteAllText("$base\mock.txt",([IO.File]::ReadAllText("$base\mock.txt")).Replace("0.2.1","0.3.1"))
Invoke-TestWorker check $false
Write-TestManifest '0.2.1'
Invoke-TestWorker check $true
Invoke-TestWorker stage $true
Add-Content "$base\Grabbit\Updates\Grabbit-0.2.1-core-x64.zip" 'damaged'
Invoke-TestWorker apply $false
Invoke-TestWorker stage $true
$lock=[IO.File]::OpenRead("$base\Portable\Grabbit.exe")
try{Invoke-TestWorker apply $false}finally{$lock.Dispose()}
foreach($f in Get-ChildItem "$base\Portable" -Recurse -File){if([IO.File]::ReadAllText($f.FullName) -ne 'Portable'){throw 'rollback'}}
Invoke-TestWorker apply $true
foreach($f in Get-ChildItem "$base\Portable" -Recurse -File){if([IO.File]::ReadAllText($f.FullName) -ne 'Source\Grabbit'){throw 'apply'}}
"Rollback and replacement passed"
$rsa.Dispose()
