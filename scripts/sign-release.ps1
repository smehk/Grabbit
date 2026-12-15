param([string]$Version,[string]$NotesFile,[switch]$Legacy)
$ErrorActionPreference='Stop'
if(!$Version){$Version=([regex]::Match((Get-Content "$PSScriptRoot/../Cargo.toml" -Raw),'(?m)^version = "([\d.]+)"')).Groups[1].Value}
if($Version -notmatch '^\d+\.\d+\.\d+$'){throw 'Version'}
$root=(Resolve-Path "$PSScriptRoot/..").Path
$kind=if($Legacy){'windows'}else{'core'}
$manifest=if($Legacy){'Grabbit-update.txt'}else{'Grabbit-core-update.txt'}
$digest=(Get-FileHash "$root/dist/Grabbit-$Version-$kind-x64.zip" -Algorithm SHA256).Hash.ToLowerInvariant()
$params=[Security.Cryptography.CspParameters]::new(24)
$params.KeyContainerName='Grabbit.Release.v1'
$params.Flags=[Security.Cryptography.CspProviderFlags]::UseExistingKey
$rsa=[Security.Cryptography.RSACryptoServiceProvider]::new($params)
try {
    if($rsa.ToXmlString($false) -cne [IO.File]::ReadAllText("$root/src/release.pub").Trim()){throw 'Wrong signing key'}
    $notes=if($NotesFile){[IO.File]::ReadAllText((Resolve-Path $NotesFile).Path)}else{'{"en":["Improvements and fixes"],"fr":["Améliorations et correctifs"]}'}
    $null=$notes|ConvertFrom-Json
    $encoded=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($notes))
    if($encoded.Length -gt 32000){throw 'Release notes too long'}
    $signature=$rsa.SignData([Text.Encoding]::ASCII.GetBytes("Grabbit/windows-x64 $Version $digest $encoded"),'SHA256')
    [IO.File]::WriteAllText("$root/dist/$manifest","$Version $digest $encoded "+[Convert]::ToBase64String($signature))
}finally{$rsa.Dispose()}
