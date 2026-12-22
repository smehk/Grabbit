$ErrorActionPreference='Stop'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$dir=$env:MODULE_DIR
$target=Join-Path $dir verified
[void][IO.Directory]::CreateDirectory($target)
function Get-VerifiedArchive($asset,$name,$size,$hash){
 $path=Join-Path $dir $name
 $request=[Net.WebRequest]::Create("https://github.com/k2-fsa/sherpa-onnx/releases/download/$asset.tar.bz2")
 $request.UserAgent='Grabbit-Modules'
 $request.Timeout=30000
 $request.ReadWriteTimeout=45000
 $response=$request.GetResponse()
 try{
  if($response.ResponseUri.Scheme -ne 'https'){throw 'Protocol'}
  $stream=$response.GetResponseStream()
  $out=[IO.File]::Open($path,'CreateNew','Write','Read')
  try{
   $buffer=[byte[]]::new(131072)
   while(($n=$stream.Read($buffer,0,$buffer.Length)) -gt 0){
    if($out.Length+$n -gt $size){throw 'Size'}
    $out.Write($buffer,0,$n)
   }
  }finally{$out.Dispose()}
 }finally{$response.Dispose()}
 if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $hash){throw 'Hash'}
}
$bin='sherpa-onnx-v1.12.39-win-x64-shared-MD-Release-no-tts'
$model='sherpa-onnx-spleeter-2stems-fp16'
Get-VerifiedArchive "v1.12.39/$bin" download 17814609 28FA9B34C36F59E6F492C2CF98B0699A8F6BA389C575BB20E634164C0F7FE966
Get-VerifiedArchive "source-separation-models/$model" model 35271738 D54561979BD2E08A51E7DBD99AC36BB47564E089EEFD403636DBCA93E811BBA2
$tar="$env:SystemRoot\System32\tar.exe"
& $tar -xf "$dir\download" -C $target --strip-components 2 "$bin/bin/sherpa-onnx-offline-source-separation.exe" "$bin/bin/onnxruntime.dll" "$bin/bin/onnxruntime_providers_shared.dll"
if($LASTEXITCODE){throw 'Extraction'}
& $tar -xf "$dir\model" -C $target --strip-components 1 "$model/vocals.fp16.onnx" "$model/accompaniment.fp16.onnx"
if($LASTEXITCODE){throw 'Extraction'}
