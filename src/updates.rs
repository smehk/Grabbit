use super::*;
use std::sync::atomic::AtomicU8;

const VERSION: &str = env!("CARGO_PKG_VERSION");
static INSTALL: AtomicU8 = AtomicU8::new(0);
static LOCK: Mutex<()> = Mutex::new(());

fn worker(mode: &str) -> Command {
    let system = PathBuf::from(std::env::var_os("SystemRoot").unwrap());
    let mut cmd = Command::new(system.join(r"System32\WindowsPowerShell\v1.0\powershell.exe"));
    cmd.current_dir(system.join("System32"))
        .creation_flags(0x08000000)
        .stdin(Stdio::null())
        .stderr(Stdio::null())
        .env("GRABBIT_ACTION", mode)
        .env("GRABBIT_PID", std::process::id().to_string())
        .env("GRABBIT_CURRENT", VERSION)
        .env("GRABBIT_ROOT", root())
        .args(["-NoLogo", "-NoProfile", "-NonInteractive", "-Command"])
        .arg(include_str!("update.ps1").replace("__PUBLIC_KEY__",include_str!("release.pub").trim()));
    cmd
}

pub fn configuration() -> V {
    let bytes = fs::read(root().join("language.ini")).unwrap_or_default();
    let language=if bytes.starts_with(&[255,254]) {
        String::from_utf16_lossy(&bytes[2..].chunks_exact(2).map(|c|u16::from_le_bytes([c[0],c[1]])).collect::<Vec<_>>())
    } else {String::from_utf8_lossy(&bytes).into_owned()};
    let locale = language.lines().find_map(|line| line.strip_prefix("locale=")).unwrap_or("");
    let failed = PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap()).join("Grabbit/Updates/failed");
    json!({"locale":locale,"enabled":!language.lines().any(|l|l=="auto=0"), "version":VERSION, "failed":fs::remove_file(failed).is_ok(), "test":cfg!(feature="smoke")})
}

pub fn run(action: &str) -> Result<V> {
    if cfg!(feature="smoke") {return Ok(json!("current"))}
    match action {
        "cancel" => { INSTALL.store(0, Ordering::SeqCst); Ok(V::Null) }
        "install" | "restart" => {
            INSTALL.store(if action=="restart"{2}else{1},Ordering::SeqCst);
            Ok(V::Null)
        }
        "check" | "stage" => {
            let _lock = LOCK.try_lock().map_err(|_|"Busy")?;
            let output=worker(action).output().map_err(err)?;
            let value=String::from_utf8_lossy(&output.stdout);
            if !output.status.success() || value.trim().is_empty(){return Err("Update failed".into())}
            if let Some((version,notes))=value.trim().split_once(' ') {
                return Ok(json!({"version":version,"notes":notes}));
            }
            Ok(json!(value.trim()))
        }
        _ => Err("Unknown action".into())
    }
}

pub fn on_exit() {
    let mode=INSTALL.swap(0,Ordering::SeqCst);
    if mode>0 {
        let _=worker("apply").env("GRABBIT_RESTART",if mode==2{"1"}else{"0"})
            .stdout(Stdio::null()).spawn();
    }
}
