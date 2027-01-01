use super::*;
use std::sync::RwLock;
static WHISPER: Mutex<()> = Mutex::new(());
static STEMS: Mutex<()> = Mutex::new(());
const AI:Module=Module{file:"spleeter",bytes:0,download:53086347,lock:&STEMS};
static PROBE: Mutex<()> = Mutex::new(());
pub static MEDIA: RwLock<()> = RwLock::new(());

struct Module {
    file: &'static str,
    bytes: u64,
    download: u64,
    lock: &'static Mutex<()>,
}
const MODEL: Module = Module { file:"ggml-base.bin", bytes:147951465, download:147951465, lock:&WHISPER };
const ANALYSIS: Module = Module { file:"ffprobe.exe", bytes:230862848, download:264268459, lock:&PROBE };
// Required, not optional. bytes:0 means "any size": the hash is checked when it is installed.
const FFMPEG: Module = Module { file:"ffmpeg.exe", bytes:0, download:264268459, lock:&PROBE };

fn hash_of(file:&str)->Option<&'static str>{
    include_str!("../docs/moteurs.sha256").lines().find(|l| l.ends_with(file)).and_then(|l|l.split_whitespace().next())
}

/// Downloads FFmpeg (and FFprobe, from the same archive) the first time it is needed.
pub fn ensure_ffmpeg(cancel:&AtomicBool,emit:impl Fn(V))->Result<()>{
    if FFMPEG.present() { return Ok(()) }
    let _guard=FFMPEG.lock.try_lock().map_err(|_|"Busy")?;
    FFMPEG.install(cancel,emit)
}

impl Module {
    fn present(&self) -> bool {
        if self.file=="spleeter"{return ["sherpa-onnx-offline-source-separation.exe","onnxruntime.dll","vocals.fp16.onnx","accompaniment.fp16.onnx"].iter().all(|f|tools().join(self.file).join(f).is_file())}
        fs::symlink_metadata(tools().join(self.file))
            .is_ok_and(|m| m.is_file() && (self.bytes == 0 || m.len() == self.bytes))
    }

    fn install(&self, cancel:&AtomicBool, emit:impl Fn(V)) -> Result<()> {
        self.fetch(cancel,emit,if self.file=="spleeter"{include_str!("stems.ps1")}else{include_str!("module.ps1")})
    }
    fn fetch(&self,cancel:&AtomicBool,emit:impl Fn(V),script:&str)->Result<()>{
        if self.present() { return Ok(()) }
        let dir = tools().join(format!(".install-{}-{}",self.file,std::process::id()));
        fs::create_dir(&dir).map_err(err)?;
        let result = (|| {
            let hash=if self.file=="spleeter"{""}else{hash_of(self.file).ok_or("Hash")?};
            let system=PathBuf::from(std::env::var_os("SystemRoot").ok_or("Windows")?);
            let mut child=Command::new(system.join(r"System32\WindowsPowerShell\v1.0\powershell.exe"))
                .current_dir(system.join("System32"))
                .creation_flags(0x08000000)
                .env("MODULE_DIR",&dir).env("MODULE_FILE",self.file)
                .env("MODULE_BYTES",self.download.to_string()).env("MODULE_HASH",hash)
                .env("PROBE_HASH",hash_of("ffprobe.exe").ok_or("Hash")?)
                .stdin(Stdio::null()).stderr(Stdio::null()).stdout(Stdio::null())
                .args(["-NoLogo","-NoProfile","-NonInteractive","-Command",script])
                .spawn().map_err(err)?;
            let mut previous=0;
            loop {
                if cancel.load(Ordering::SeqCst) {
                    let _=child.kill();
                    let _=child.wait();
                    return Err("Annuler".into());
                }
                if let Some(status)=child.try_wait().map_err(err)? {
                    if !status.success(){return Err("Installation impossible".into())}
                    break
                }
                let size=fs::metadata(dir.join("download")).map(|m|m.len()).unwrap_or(0)+fs::metadata(dir.join("model")).map(|m|m.len()).unwrap_or(0);
                if size!=previous {
                    emit(json!({"progress":size as f64/self.download as f64}));
                    previous=size;
                }
                thread::sleep(Duration::from_millis(120));
            }
            let file=dir.join("verified");
            if self.file!="spleeter" && self.bytes!=0 && fs::metadata(&file).map_err(err)?.len()!=self.bytes || cancel.load(Ordering::SeqCst) {
                return Err("Installation impossible".into())
            }
            let extra=dir.join("extra");
            if extra.is_file(){fs::rename(extra,tools().join(ANALYSIS.file)).map_err(err)?}
            fs::rename(file,tools().join(self.file)).map_err(err)
        })();
        let _=fs::remove_dir_all(dir);
        result
    }
}
pub fn run(v:&V,cancel:&AtomicBool,emit:impl Fn(V))->Result<V>{
    if v["action"]=="list" {
        return Ok(json!({"whisper":MODEL.present(),"probe":ANALYSIS.present(),"ai":AI.present()}))
    }
    let module=match s(v,"module") {
        "whisper"=>&MODEL,"ai"=>&AI,"probe"=>&ANALYSIS,_=>return Err("Module".into())
    };
    let _guard=module.lock.try_lock().map_err(|_|"Busy")?;
    match s(v,"action"){
        "install"=>module.install(cancel,emit)?,
        "remove"=>{
            let _exclusive=MEDIA.try_write().map_err(|_|"Busy")?;
            if module.present()&&module.file=="spleeter"{fs::remove_dir_all(tools().join(module.file)).map_err(err)?}else if module.present(){fs::remove_file(tools().join(module.file)).map_err(err)?}
        }
        _=>return Err("Action".into())
    }
    Ok(json!(module.present()))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn fixed_modules_only(){
        let stop=AtomicBool::new(false);
        assert!(run(&json!({"module":"other","action":"remove"}),&stop,|_|{}).is_err());
    }
    #[test]
    #[ignore="downloads both optional modules into the test executable directory"]
    fn published_modules(){
        exercise(None);
    }
    #[test]
    #[ignore="requires local module fixtures"]
    fn local_modules(){
        let script=include_str!("module.ps1");
        let (before,_)=script.split_once("    $request=").unwrap();
        let (_,after)=script.split_once("    if($zip){").unwrap();
        let fixture=format!("{}    [IO.File]::Copy((Join-Path $env:ADDON_FIXTURES $asset),$path)\n    if($zip){{{}",before,after);
        exercise(Some(&fixture));
    }
    #[test]
    #[ignore="downloads FFmpeg from the Gyan release"]
    fn published_ffmpeg(){
        let path=tools();
        fs::create_dir(&path).expect("test directory must be fresh");
        ensure_ffmpeg(&AtomicBool::new(false),|_|{}).unwrap();
        assert!(FFMPEG.present() && ANALYSIS.present());
        fs::remove_dir_all(path).unwrap();
    }
    fn exercise(script:Option<&str>){
        let stop=AtomicBool::new(false);
        let path=tools();
        fs::create_dir(&path).expect("test directory must be fresh");
        for (id,module) in [("probe",&ANALYSIS),("whisper",&MODEL)]{
            assert!(!module.present());
            let canceled=AtomicBool::new(true);
            assert!(module.fetch(&canceled,|_|{},"Start-Sleep 5").is_err());
            assert!(module.fetch(&stop,|_|{},"exit 1").is_err());
            assert_eq!(fs::read_dir(&path).unwrap().count(),0);
            let tick=AtomicBool::new(false);
            let emit=|event:V|{assert!(event["progress"].as_f64().unwrap()>0.);tick.store(true,Ordering::Relaxed);};
            module.fetch(&stop,emit,script.unwrap_or(include_str!("module.ps1"))).unwrap();
            assert!(tick.load(Ordering::Relaxed));
            assert!(module.present());
            let req=json!({"module":id,"action":"remove"});
            let reader=MEDIA.read().unwrap();
            assert!(run(&req,&stop,|_|{}).is_err());
            drop(reader);
            assert_eq!(run(&req,&stop,|_|{}).unwrap(),false);
            assert!(!module.present());
        }
        fs::remove_dir(&path).unwrap();
    }
}
