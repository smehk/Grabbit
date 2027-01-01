use super::*;
#[path = "recovery.rs"]
mod recovery;
#[path = "upscale.rs"]
mod upscale;
use std::sync::{OnceLock, RwLock};
static ROOT: OnceLock<PathBuf> = OnceLock::new();
pub(super) static ACCESS: RwLock<()> = RwLock::new(());
pub(super) fn base() -> &'static PathBuf {
    ROOT.get_or_init(|| {
        std::env::temp_dir().join(format!(
            "Grabbit-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ))
    })
}
// Keep the original path and the output stamp for each repair, including edited versions.
struct Repair {
    original: PathBuf,
    stamp: String,
}
static REPAIRS: std::sync::LazyLock<Mutex<HashMap<PathBuf, Repair>>> =
    std::sync::LazyLock::new(|| Mutex::new(HashMap::new()));

pub(super) fn verify_replacement(p: &Path, src: &Path, confirmed: bool) -> Result<()> {
    let repairs = REPAIRS.lock().unwrap();
    if let Some(repair) = repairs.get(p) {
        if !confirmed || repair.original != src || repair.stamp != sort::file_stamp(&p.metadata().map_err(err)?) {
            return Err("Récupération non confirmée ou modifiée. Original conservé.".into());
        }
    } else if confirmed || p.file_stem().is_some_and(|s| s == "recovered") {
        return Err("Récupération introuvable. Original conservé.".into());
    }
    Ok(())
}
pub fn cleanup() {
    if let Some(path) = ROOT.get() {
        let _ = fs::remove_dir_all(path);
    }
}
pub(super) fn path(files: &Files, id: &V) -> Result<PathBuf> {
    files
        .lock()
        .unwrap()
        .get(id.as_u64().ok_or("ID")? as usize)
        .cloned()
        .ok_or("Source absente".into())
}
const FORMATS:&str="mp4 webm mkv mov avi flv ts m4v ogv gif webp apng mp3 m4a wav flac ogg opus png jpg avif bmp srt";
fn export(v: &V, files: &Files, cancel: &AtomicBool) -> Result<V> {
    let output = PathBuf::from(s(v, "output"));
    engine::local(&output)?;
    let ext = output
        .extension()
        .and_then(|x| x.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    let mut input: Box<dyn Read> = if let Some(t) = v["text"].as_str() {
        if !matches!(&*ext, "txt" | "srt" | "vtt") {
            return Err("Format".into());
        }
        Box::new(t.as_bytes())
    } else {
        let p = path(files, &v["source"])?;
        if !FORMATS.split_whitespace().any(|x| x == ext)
            || !p.starts_with(base())
            || !p.file_stem().is_some_and(|x| x == "preview")
            || p.extension() != Some(ext.as_ref())
        {
            return Err("Format".into());
        }
        Box::new(fs::File::open(p).map_err(err)?)
    };
    let mut out = fs::OpenOptions::new()
        .create_new(true)
        .write(true)
        .open(&output)
        .map_err(err)?;
    let done = (|| -> Result<()> {
        use std::io::Write;
        let mut buf = vec![0; 262144];
        loop {
            if cancel.load(Ordering::SeqCst) {
                return Err("Annulé".into());
            }
            let n = input.read(&mut buf).map_err(err)?;
            if n == 0 {
                break;
            }
            out.write_all(&buf[..n]).map_err(err)?;
        }
        out.sync_all().map_err(err)
    })();
    drop(out);
    if done.is_err() {
        let _ = fs::remove_file(&output);
    }
    done.map(|_| json!(output))
}
fn cache(v: &V, files: &Files) -> Result<V> {
    let _guard = ACCESS.try_write().map_err(|_| "Busy")?;
    let keep = v["keep"].as_array().map(|ids| {
        ids.iter()
            .filter_map(|x| path(files, x).ok())
            .collect::<Vec<_>>()
    });
    let mut total = 0;
    if base().exists() {
        for job in fs::read_dir(base()).map_err(err)?.flatten() {
            let p = job.path();
            if !job.file_type().is_ok_and(|x| x.is_dir()) {
                continue;
            }
            if keep
                .as_ref()
                .is_some_and(|k| !k.iter().any(|x| x.starts_with(&p)))
                && fs::remove_dir_all(&p).is_ok()
            {
                continue;
            }
            for file in fs::read_dir(p).map_err(err)?.flatten() {
                total += file.metadata().map(|m| m.len()).unwrap_or(0)
            }
        }
    }
    if keep.is_some() {
        REPAIRS.lock().unwrap().retain(|p, _| p.is_file());
    }
    Ok(json!(total))
}
fn split(dir: &Path, src: &Path, cancel: &AtomicBool) -> Result<Vec<PathBuf>> {
    let mut ff = exe("ffmpeg");
    ff.current_dir(dir)
        .args([
            "-nostdin",
            "-v",
            "error",
            "-protocol_whitelist",
            "file,pipe",
            "-i",
        ])
        .arg(src)
        .args([
            "-vn",
            "-ar",
            "44100",
            "-ac",
            "2",
            "-c:a",
            "pcm_s16le",
            "input.wav",
        ]);
    engine::run(ff, cancel, |_| {})?;
    let model = tools().join("spleeter");
    let mut ai = Command::new(model.join("sherpa-onnx-offline-source-separation.exe"));
    ai.creation_flags(0x08000000)
        .current_dir(model)
        .arg(format!("--input-wav={}", dir.join("input.wav").display()))
        .args([
            "--num-threads=2",
            "--spleeter-vocals=vocals.fp16.onnx",
            "--spleeter-accompaniment=accompaniment.fp16.onnx",
        ]);
    let outputs = vec![dir.join("vocals.wav"), dir.join("instrumental.wav")];
    for (key, file) in ["vocals", "accompaniment"].iter().zip(&outputs) {
        ai.arg(format!("--output-{key}-wav={}", file.display()));
    }
    engine::run(ai, cancel, |_| {})?;
    let _ = fs::remove_file(dir.join("input.wav"));
    Ok(outputs)
}
pub fn run(mut v: V, files: &Files, cancel: &AtomicBool, emit: impl Fn(V)) -> Result<V> {
    if matches!(s(&v,"action"),"upFolder"|"upModels"|"upImport"|"upRemove"|"upParent"|"upRecommend") {
        return upscale::manage(&v,files)
    }
    if v["action"] == "cache" {
        return cache(&v, files);
    }
    let _guard = ACCESS.read().unwrap();
    if v["action"] == "export" {
        return export(&v, files, cancel);
    }
    let _media = modules::MEDIA.read().unwrap();
    let dir = base().join(v["id"].as_u64().ok_or("ID")?.to_string());
    fs::create_dir_all(base()).map_err(err)?;
    fs::create_dir(&dir).map_err(err)?;
    let result = (|| {
        let mut offset = None;
        let mut repaired_from = None;
        let p = match s(&v, "action") {
            "recover" => {
                let src = path(files, &v["source"])?;
                let (output, start) = recovery::recover(&src, &dir, cancel, &emit)?;
                offset = Some(start);
                repaired_from = Some(src);
                output
            }
            "fetch" => {
                if !v["url"].is_string() {
                    return Err("URL".into());
                }
                v["path"] = json!(dir);
                v["playlist"] = json!(false);
                v["pref"] = json!({"codec":"H.264"});
                let out = engine::execute(&v, files, cancel, emit)?;
                PathBuf::from(out.as_str().ok_or("Source")?)
            }
            "split" => {
                let out = split(&dir, &path(files, &v["source"])?, cancel)?;
                return Ok(register(files, out));
            }
            "render" => {
                let ext = s(&v, "ext").to_owned();
                if !FORMATS.split_whitespace().any(|x| x == ext) {
                    return Err("Format".into());
                }
                if let Ok(input) = path(files, &v["source"]) {
                    if let Some(repair) = REPAIRS.lock().unwrap().get(&input) {
                        if repair.stamp != sort::file_stamp(&input.metadata().map_err(err)?) {
                            return Err("La copie récupérée a changé. Rouvre le média.".into());
                        }
                        repaired_from = Some(repair.original.clone());
                    }
                }
                let out = dir.join(format!("preview.{ext}"));
                v["url"] = V::Null;
                v["output"] = json!(out);
                if v["upscale"].is_object() {
                    upscale::render(&v, &path(files, &v["source"])?, &out, cancel, &emit)?;
                } else {
                    engine::execute(&v, files, cancel, emit)?;
                }
                if ext == "srt" {
                    return fs::read_to_string(out).map(|s| json!(s)).map_err(err);
                }
                out
            }
            _ => return Err("Action".into()),
        };
        if p.parent() != Some(dir.as_path()) || !p.is_file() {
            return Err("Source absente".into());
        }
        if let Some(original) = repaired_from {
            let stamp = sort::file_stamp(&p.metadata().map_err(err)?);
            REPAIRS.lock().unwrap().insert(p.clone(), Repair { original, stamp });
        }
        let mut entry = register(files, vec![p])[0].clone();
        if entry.is_null() {
            return Err("Source absente".into());
        }
        if let Some(start) = offset {
            entry["offset"] = json!(start);
        }
        Ok(entry)
    })();
    if result.is_err() {
        let _ = fs::remove_dir_all(dir);
    }
    result
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn safe_export_and_cache() {
        let cancel = AtomicBool::new(false);
        let files: Files = Default::default();
        let dir = base().join("72");
        fs::create_dir_all(&dir).unwrap();
        let input = dir.join("preview.mp4");
        fs::write(&input, b"example").unwrap();
        let id = register(&files, vec![input.clone()])[0]["id"].clone();
        let out = base().join("out.mp4");
        let v = json!({"source":id,"output":out});
        export(&v, &files, &cancel).unwrap();
        assert_eq!(fs::read(&out).unwrap(), b"example");
        assert!(export(&v, &files, &cancel).is_err());
        assert!(export(
            &json!({"source":id,"output":out.with_extension("exe")}),
            &files,
            &cancel
        )
        .is_err());
        let sub = base().join("out.vtt");
        export(
            &json!({"text":"WEBVTT\n\nÉté","output":sub}),
            &files,
            &cancel,
        )
        .unwrap();
        assert_eq!(fs::read_to_string(sub).unwrap(), "WEBVTT\n\nÉté");
        assert_eq!(cache(&json!({"keep":[id]}), &files).unwrap(), 7);
        assert_eq!(cache(&json!({"keep":[]}), &files).unwrap(), 0);
        assert!(out.is_file() && !input.exists());
        cleanup();
    }
}
