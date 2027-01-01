param(
 [string]$Runtime = "$PSScriptRoot\..\dist\Grabbit",
 [switch]$Offline
)
$ErrorActionPreference='Stop'
$oldFlags=$env:CARGO_ENCODED_RUSTFLAGS
Push-Location "$PSScriptRoot\.."
try {
 $Runtime=(Resolve-Path -LiteralPath $Runtime).Path
 $stage=Join-Path $PWD 'dist\Grabbit'
 New-Item -ItemType Directory -Force "$stage\tools" | Out-Null
 foreach($line in Get-Content docs/moteurs.sha256){
  $hash,$name=$line -split '\s+'
  if($name -in 'ggml-base.bin','ffmpeg.exe','ffprobe.exe'){continue}
  $part=if($name.EndsWith('.dll')){$name}else{"tools\$name"}
  $file=Join-Path $Runtime $part
  if((Get-FileHash -LiteralPath $file).Hash -ne $hash){throw "Vérifie la version de $part"}
  if($Runtime -ne $stage){Copy-Item -LiteralPath $file -Destination "$stage\$part" -Force}
 }
 $flags=@('build','--locked','--release')
 if($Offline){$flags+='--offline'}
 $env:CARGO_ENCODED_RUSTFLAGS="--remap-path-prefix=$env:USERPROFILE=/build"
 cargo @flags
 if($LASTEXITCODE){throw "Échec de compilation"}
 $target=if($env:CARGO_TARGET_DIR){$env:CARGO_TARGET_DIR}else{"target"}
 Copy-Item -LiteralPath "$target/release/grabbit.exe" -Destination "$stage\Grabbit.exe" -Force
 Copy-Item LICENSE,docs/LIRE-MOI.txt $stage -Force
 Copy-Item docs/FFmpeg-build.txt,docs/GPL-3.0.txt,docs/NOTICE.txt,docs/moteurs.sha256 "$stage\tools" -Force
 $cargoHome=if($env:CARGO_HOME){$env:CARGO_HOME}else{"$HOME\.cargo"}
 $lock=Get-Content Cargo.lock -Raw
 $notices=foreach($crate in Get-ChildItem "$cargoHome/registry/src/*/*" -Directory|Sort-Object Name){
  $name=$crate.Name -replace '-\d+\.\d+\.\d+.*$',''
  if(!$lock.Contains('name = "'+$name+'"')){continue}
  foreach($file in (Get-ChildItem $crate.FullName -File|Where-Object Name -match '^(LICENSE|NOTICE|COPYING)')){
   "=== $($crate.Name) / $($file.Name) ===";Get-Content $file.FullName -Raw -Encoding utf8
  }
 }
 if(!$notices){throw "Licences des dépendances Rust introuvables"}
 $notices|Set-Content "$stage/tools/Rust-LICENSES.txt" -Encoding utf8
 python scripts/package.py
 if($LASTEXITCODE){throw "Échec de création de l’archive"}
}finally{$env:CARGO_ENCODED_RUSTFLAGS=$oldFlags;Pop-Location}
