$ErrorActionPreference='Stop'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$dir=$env:MODULE_DIR
$zip=$env:MODULE_FILE -eq 'ffprobe.exe'
$asset=if($zip){'ffprobe.zip'}else{'ggml-base.bin'}
$path=Join-Path $dir 'download'
function Verify($file,$digest){
    $stream=[IO.File]::OpenRead($file)
    $sha=[Security.Cryptography.SHA256]::Create()
    try{
        if([BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') -ne $digest){throw 'Hash'}
    }finally{$stream.Dispose();$sha.Dispose()}
}
try{
    $request=[Net.WebRequest]::Create("https://github.com/smehk/Grabbit/releases/download/v0.3.0/$asset")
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
        Verify $path '5D4F09300433285438ED5282612FF6C338C9F2EC67D2801F8B9865077B7A5E94'
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $archive=[IO.Compression.ZipFile]::OpenRead($path)
        try{
            $path=Join-Path $dir 'probe'
            [IO.Compression.ZipFileExtensions]::ExtractToFile($archive.GetEntry('ffprobe.exe'),$path)
        }finally{$archive.Dispose()}
    }
    Verify $path $env:MODULE_HASH
    [IO.File]::Move($path,(Join-Path $dir 'verified'))
    exit 0
}catch{exit 1}
