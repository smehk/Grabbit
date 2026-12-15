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
    $hindi=Join-Path $dir.FullName 'Hindi.islu'
    if(!(Test-Path -LiteralPath $hindi)){
        Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/jrsoftware/issrc/is-7_1_1/Files/Languages/Unofficial/Hindi.islu' -OutFile $hindi
    }
    if((Get-FileHash $hindi).Hash -ne 'FBB1045F3B25842BB926BDD5400D07875F4C8572B04FFAB14BB7ADD9882CC19B'){throw 'Hindi language file mismatch'}
    & $Compiler /Qp scripts/Grabbit.iss
    if($LASTEXITCODE){throw 'Inno Setup failed'}
    $name='Grabbit-0.3.1-Setup-r2-x64.exe'
    $hash=(Get-FileHash "dist/$name" -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  $name" | Set-Content "dist/$name.sha256" -Encoding ASCII
}finally{Pop-Location}
