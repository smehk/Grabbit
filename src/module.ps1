$ErrorActionPreference='Stop'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$dir=$env:MODULE_DIR
$zip=$env:MODULE_FILE -ne 'ggml-base.bin'
# FFmpeg and FFprobe come from the official Gyan release, not from Grabbit's own releases.
$asset=if($zip){'ffmpeg-9.1-full_build.zip'}else{'ggml-base.bin'}
$base=if($zip){'https://github.com/GyanD/codexffmpeg/releases/download/9.1'}else{'https://github.com/smehk/Grabbit/releases/download/v0.3.0'}
$path=Join-Path $dir 'download'
function Verify($file,$digest){
    $stream=[IO.File]::OpenRead($file)
    $sha=[Security.Cryptography.SHA256]::Create()
    try{
        if([BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') -ne $digest){throw 'Hash'}
    }finally{$stream.Dispose();$sha.Dispose()}
}
try{
    $request=[Net.WebRequest]::Create("$base/$asset")
    $request.UserAgent='Grabbit-Modules'
    $request.Timeout=30000
    $request.ReadWriteTimeout=45000
    $response=$request.GetResponse()
    try{
        if($response.ResponseUri.Scheme -ne 'https'){throw 'Protocol'}
        $inputStream=$response.GetResponseStream()
        $out=[IO.File]::Open($path,'CreateNew','Write','Read')
        try{
            $buffer=[byte[]]::new(131072)
            while(($n=$inputStream.Read($buffer,0,$buffer.Length)) -gt 0){
                if($out.Length+$n -gt [long]$env:MODULE_BYTES){throw 'Size'}
                $out.Write($buffer,0,$n)
            }
            if($out.Length -ne [long]$env:MODULE_BYTES){throw 'Incomplete'}
        }finally{$out.Dispose()}
    }finally{$response.Dispose()}
    if($zip){
        Verify $path 'F9A83BE8F97B8989A223A15E4AF234ACCD0842BACF7C126AF5A3AAE759785E48'
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $archive=[IO.Compression.ZipFile]::OpenRead($path)
        try{
            $bin='ffmpeg-9.1-full_build/bin'
            if($env:MODULE_FILE -eq 'ffmpeg.exe'){
                $extra=Join-Path $dir 'extra'
                [IO.Compression.ZipFileExtensions]::ExtractToFile($archive.GetEntry("$bin/ffprobe.exe"),$extra)
                Verify $extra $env:PROBE_HASH
            }
            $path=Join-Path $dir 'extracted'
            [IO.Compression.ZipFileExtensions]::ExtractToFile($archive.GetEntry("$bin/$env:MODULE_FILE"),$path)
        }finally{$archive.Dispose()}
    }
    Verify $path $env:MODULE_HASH
    [IO.File]::Move($path,(Join-Path $dir 'verified'))
    exit 0
}catch{exit 1}
