param([string]$Compiler='ISCC.exe')
$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot\.."
try {
    $dir=New-Item -ItemType Directory .build/installer -Force
    $runtime=Join-Path $dir.FullName 'MicrosoftEdgeWebview2Setup.exe'
    if(!(Test-Path -LiteralPath $runtime)){
        Invoke-WebRequest -Uri 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $runtime
    }
    $sig=Get-AuthenticodeSignature -FilePath $runtime
    if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch '^CN=Microsoft Corporation,'){
        throw 'Invalid Microsoft WebView2 bootstrapper signature'
    }
    & $Compiler /Qp scripts/Grabbit.iss
    if($LASTEXITCODE){throw 'Inno Setup failed'}
    $name='Grabbit-0.1.0-Setup-x64.exe'
    $hash=(Get-FileHash "dist/$name" -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  $name" | Set-Content "dist/$name.sha256" -Encoding ASCII
}finally{Pop-Location}
