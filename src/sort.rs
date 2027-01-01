use super::*;
use std::os::windows::fs::MetadataExt;
use windows::{
    core::HSTRING,
    Win32::{System::Com::*, UI::Shell::*},
};
fn retry_busy<T>(mut operation: impl FnMut() -> std::io::Result<T>) -> Result<T> {
    for delay in [0, 80, 180, 400, 800] {
        thread::sleep(Duration::from_millis(delay));
        match operation() {
            Ok(value) => return Ok(value),
            Err(e) if matches!(e.raw_os_error(), Some(32 | 33)) => continue,
            Err(e) => return Err(err(e)),
        }
    }
    Err(
        "Fichier utilisé par une autre application (Windows 32). Ferme son aperçu, puis réessaie."
            .into(),
    )
}
// MoveFileW refuses to overwrite a destination that appeared after the initial check.
fn move_new(from: &Path, to: &Path) -> Result<()> {
    use std::os::windows::ffi::OsStrExt;
    #[link(name = "kernel32")]
    extern "system" {
        fn MoveFileW(src: *const u16, dst: *const u16) -> i32;
    }
    let wide = |p: &Path| p.as_os_str().encode_wide().chain([0]).collect::<Vec<_>>();
    retry_busy(|| {
        if unsafe { MoveFileW(wide(from).as_ptr(), wide(to).as_ptr()) } == 0 {
            Err(std::io::Error::last_os_error())
        } else {
            Ok(())
        }
    })
}
fn recycle(p: &Path) -> Result<()> {
    unsafe {
        CoInitializeEx(None, COINIT_APARTMENTTHREADED)
            .ok()
            .map_err(err)?;
        let r = (|| {
            let op: IFileOperation =
                CoCreateInstance(&FileOperation, None, CLSCTX_ALL).map_err(err)?;
            let item: IShellItem = SHCreateItemFromParsingName(
                &HSTRING::from(p.to_string_lossy().replace('/', "\\").as_str()),
                None,
            )
            .map_err(err)?;
            op.SetOperationFlags(
                FOFX_RECYCLEONDELETE
                    | FOF_ALLOWUNDO
                    | FOF_NOCONFIRMATION
                    | FOF_NOERRORUI
                    | FOF_SILENT
                    | FOFX_EARLYFAILURE,
            )
            .map_err(err)?;
            op.DeleteItem(&item, None)
                .map_err(|e| format!("Corbeille : {e}"))?;
            op.PerformOperations()
                .map_err(|e| format!("Opération : {e}"))?;
            if op.GetAnyOperationsAborted().map_err(err)?.as_bool() || p.exists() {
                return Err("Mise à la corbeille impossible".into());
            }
            Ok(())
        })();
        CoUninitialize();
        r
    }
}
fn kind(p: &Path) -> u8 {
    let ext = p
        .extension()
        .and_then(|x| x.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    match ext.as_str() {
        "mp4" | "mov" | "mkv" | "webm" | "m4v" | "avi" | "ts" | "wmv" => 1,
        "png" | "jpg" | "jpeg" | "webp" | "avif" | "gif" | "bmp" => 2,
        "mp3" | "m4a" | "flac" | "ogg" | "opus" | "wav" | "aac" => 3,
        _ => 0,
    }
}
fn stamp(p: &Path) -> Result<String> {
    let m = p.symlink_metadata().map_err(err)?;
    if !m.is_file() || m.file_attributes() & 0x400 != 0 || kind(p) == 0 {
        return Err("Fichier non pris en charge".into());
    }
    Ok(file_stamp(&m))
}
pub(super) fn file_stamp(m: &fs::Metadata) -> String {
    format!("{}-{}", m.len(), m.last_write_time())
}
fn folder(p: &Path) -> Result<()> {
    engine::local(p)?;
    for a in p.ancestors() {
        let m = a.symlink_metadata().map_err(err)?;
        if !m.is_dir() || m.file_attributes() & 0x400 != 0 {
            return Err("Choisis un dossier local sans lien symbolique.".into());
        }
    }
    Ok(())
}
fn entry(files: &Files, p: PathBuf) -> Result<V> {
    let token = stamp(&p)?;
    let mut r = register(files, vec![p.clone()])[0].clone();
    if r.is_null() {
        return Err("Fichier indisponible".into());
    }
    r["stamp"] = json!(token);
    r["path"] = json!(p);
    Ok(r)
}
fn scan(v: &V, files: &Files, cancel: &AtomicBool) -> Result<V> {
    let p = PathBuf::from(s(v, "folder"));
    folder(&p)?;
    let mut dirs = vec![p];
    let mut out = vec![];
    let mut skipped = 0;
    while let Some(dir) = dirs.pop() {
        for e in fs::read_dir(dir).map_err(err)? {
            if cancel.load(Ordering::Relaxed) {
                return Err("Annulé".into());
            }
            let Ok(e) = e else {
                skipped += 1;
                continue;
            };
            let Ok(m) = e.metadata() else {
                skipped += 1;
                continue;
            };
            if m.file_attributes() & 0x1406 != 0 {
                continue;
            }
            let p = e.path();
            if m.is_dir() && v["deep"] == true {
                dirs.push(p)
            } else if m.is_file() && kind(&p) > 0 {
                // Windows already returned the file size and timestamp with
                // this entry. Recheck the stamp from disk before any write.
                let id = {
                    let mut paths = files.lock().unwrap();
                    let id = paths.len();
                    paths.push(p.clone());
                    id
                };
                out.push(json!({
                    "id":id, "name":e.file_name().to_string_lossy(),
                    "path":p, "stamp":file_stamp(&m), "size":m.len(),
                    "url":format!("/media/{id}")
                }));
            }
        }
    }
    Ok(json!({"items":out,"skipped":skipped}))
}
fn same(a: &Path, b: &Path, cancel: &AtomicBool) -> Result<bool> {
    let mut x = fs::File::open(a).map_err(err)?;
    let mut y = fs::File::open(b).map_err(err)?;
    let mut buf = vec![0; 131072];
    let mut other = buf.clone();
    loop {
        if cancel.load(Ordering::Relaxed) {
            return Err("Annulé".into());
        }
        let n = x.read(&mut buf).map_err(err)?;
        if n == 0 {
            return Ok(y.read(&mut other[..1]).map_err(err)? == 0);
        }
        y.read_exact(&mut other[..n]).map_err(err)?;
        if buf[..n] != other[..n] {
            return Ok(false);
        }
    }
}
fn fingerprint(p: &Path, smart: bool) -> Option<(f64, Vec<u8>)> {
    let k = kind(p);
    let duration = if k == 2 {
        0.
    } else if let Some(m) = smart.then(|| fast_media::inspect(p)).flatten() {
        s(&m["format"], "duration").parse::<f64>().ok()?
    } else {
        let raw = exe("ffprobe")
            .args([
                "-v",
                "error",
                "-protocol_whitelist",
                "file,pipe",
                "-show_entries",
                "format=duration",
                "-of",
                "csv=p=0",
            ])
            .arg(p)
            .output()
            .ok()?;
        String::from_utf8(raw.stdout)
            .ok()?
            .trim()
            .parse::<f64>()
            .ok()?
    };
    let mut result = vec![];
    for t in if k == 1 {
        vec![0.15, 0.5, 0.85]
    } else {
        vec![0.]
    } {
        let mut c = exe("ffmpeg");
        c.args([
            "-nostdin",
            "-v",
            "error",
            "-protocol_whitelist",
            "file,pipe",
        ]);
        if t > 0. {
            c.args(["-ss", &(duration * t).to_string()]);
        }
        c.arg("-i").arg(p);
        if k == 3 {
            c.args([
                "-vn", "-ac", "1", "-ar", "1000", "-t", "16", "-f", "s16le", "pipe:1",
            ]);
        } else {
            c.args([
                "-an",
                "-frames:v",
                "1",
                "-vf",
                "scale=12:9:flags=area,format=rgb24",
                "-f",
                "rawvideo",
                "pipe:1",
            ]);
        }
        let o = c.output().ok()?;
        if !o.status.success() || o.stdout.is_empty() {
            return None;
        }
        if k == 3 {
            for chunk in o.stdout.chunks(250) {
                let sum: usize = chunk
                    .chunks_exact(2)
                    .map(|b| i16::from_le_bytes([b[0], b[1]]).unsigned_abs() as usize)
                    .sum();
                result.push((sum * 2 / chunk.len() / 32).min(255) as u8)
            }
        } else {
            result.extend(o.stdout)
        }
    }
    Some((duration, result))
}
fn duplicates(v: &V, files: &Files, cancel: &AtomicBool, emit: impl Fn(V)) -> Result<V> {
    let ids = v["ids"].as_array().ok_or("Sélection")?;
    let mut sizes: HashMap<u64, Vec<(PathBuf, usize)>> = HashMap::new();
    let mut samples: Vec<(u8, f64, Vec<u8>, usize)> = vec![];
    let mut groups: HashMap<usize, V> = HashMap::new();
    let mut skipped = 0;
    for (idx, id) in ids.iter().enumerate() {
        if cancel.load(Ordering::Relaxed) {
            return Err("Annulé".into());
        }
        emit(json!({"done":idx,"total":ids.len()}));
        let p = session::path(files, id)?;
        if stamp(&p).is_err() {
            skipped += 1;
            continue;
        }
        let n = id.as_u64().unwrap() as usize;
        let bucket = sizes.entry(p.metadata().map_err(err)?.len()).or_default();
        let mut exact = false;
        for (b, j) in bucket.iter() {
            if same(&p, b, cancel)? {
                for i in [n, *j] {
                    groups.insert(i, json!([i, "Exact", j + 1]));
                }
                exact = true;
                break;
            }
        }
        if exact {
            continue;
        }
        bucket.push((p.clone(), n));
        let Some((d, x)) = fingerprint(&p, v["smart"] == true) else {
            skipped += 1;
            continue;
        };
        let k = kind(&p);
        if let Some((_, _, _, j)) = samples.iter().find(|(l, t, y, _)| {
            *l == k
                && (*t - d).abs() < 0.5
                && x.len() == y.len()
                && x.iter()
                    .zip(y)
                    .map(|(a, b)| a.abs_diff(*b) as usize)
                    .sum::<usize>()
                    < x.len() * if k == 3 { 4 } else { 12 }
        }) {
            for i in [n, *j] {
                groups.entry(i).or_insert(json!([i, "Similaire", j + 1]));
            }
        } else {
            samples.push((k, d, x, n))
        }
    }
    Ok(json!({"matches":groups.into_values().collect::<Vec<_>>(),"skipped":skipped}))
}

fn pending() -> PathBuf {
    std::env::temp_dir().join("Grabbit-Explorer-folder.txt")
}
pub fn request() {
    let mut args = std::env::args_os().skip(1);
    if args.next().as_deref() == Some(std::ffi::OsStr::new("--sort")) {
        if let Some(p) = args.next().map(PathBuf::from) {
            if folder(&p).is_ok() {
                let _ = fs::write(pending(), p.to_string_lossy().as_bytes());
            }
        }
    }
}
static WRITE: Mutex<()> = Mutex::new(());
pub fn run(v: &V, files: &Files, cancel: &AtomicBool, emit: impl Fn(V)) -> Result<V> {
    match s(v, "action") {
        "pending" => {
            let _lock = WRITE.lock().unwrap();
            let Ok(p) = fs::read_to_string(pending()) else {
                return Ok(V::Null);
            };
            let _ = fs::remove_file(pending());
            folder(Path::new(&p))?;
            return Ok(json!(p));
        }
        "info" => {
            let p = session::path(files, &v["source"])?;
            stamp(&p)?;
            let meta = p.metadata().map_err(err)?;
            let millis = |t: std::io::Result<std::time::SystemTime>| {
                t.ok()?
                    .duration_since(std::time::UNIX_EPOCH)
                    .ok()
                    .map(|t| t.as_millis() as u64)
            };
            let _guard = modules::MEDIA.read().unwrap();
            let mut info =
                json!({"created":millis(meta.created()),"modified":millis(meta.modified())});
            let probe = tools().join("ffprobe.exe").is_file();
            if v["smart"] == true && (!probe || v["details"] != true) {
                if let Some(m) = fast_media::inspect(&p) {
                    info["media"] = m;
                    return Ok(info);
                }
            }
            if probe {
                let mut c = exe("ffprobe");
                c.args(["-v","error","-protocol_whitelist","file,pipe","-show_entries",
                    "format=duration,bit_rate,format_long_name:stream=codec_type,codec_name,profile,width,height,avg_frame_rate,pix_fmt,color_space,bit_rate,sample_rate,channels,channel_layout,bits_per_sample:stream_tags=language",
                    "-of","json"]).arg(p);
                let mut output = String::new();
                if engine::run(c, cancel, |line| output.push_str(&line)).is_ok() {
                    info["media"] = serde_json::from_str(&output).unwrap_or(V::Null);
                }
            }
            return Ok(info);
        }
        "scan" => return scan(v, files, cancel),
        "duplicates" => {
            let _media = modules::MEDIA.read().unwrap();
            return duplicates(v, files, cancel, emit);
        }
        "save" | "trash" | "move" => (),
        _ => return Err("Action inconnue".into()),
    }
    let _lock = WRITE.lock().unwrap();
    let src = session::path(files, &v["source"])?;
    let parent = src.parent().ok_or("Dossier")?;
    folder(parent)?;
    let check = || -> Result<()> {
        if stamp(&src)? != s(v, "stamp") {
            return Err("Fichier modifié depuis l’ouverture. Recharge le dossier.".into());
        }
        Ok(())
    };
    check()?;
    if v["action"] == "trash" {
        recycle(&src)?;
        return Ok(V::Null);
    }
    let moving = v["action"] == "move";
    let dir = if moving {
        Path::new(s(v, "folder"))
    } else {
        parent
    };
    folder(dir)?;
    let name = s(v, "name");
    if name.trim().is_empty()
        || name.ends_with([' ', '.'])
        || name
            .chars()
            .any(|c| c.is_control() || r#"\/:*?"<>|"#.contains(c))
    {
        return Err("Nom de fichier invalide".into());
    }
    let _access = session::ACCESS.read().unwrap();
    let rendered = v["preview"].is_number();
    let input = if rendered {
        let p = session::path(files, &v["preview"])?;
        if !p.starts_with(session::base())
            || !match p.file_stem().and_then(|x| x.to_str()) {
                Some("preview") => true,
                Some("recovered") => v["action"] == "save",
                _ => false,
            }
            || p.metadata().map_err(err)?.len() == 0
            || kind(&p) != kind(&src)
        {
            return Err("Aperçu invalide".into());
        }
        if v["copy"] != true {
            session::verify_replacement(&p, &src, v["replaceRecovered"] == true)?;
        }
        p
    } else {
        if v["replaceRecovered"] == true {
            return Err("Copie récupérée absente.".into());
        }
        src.clone()
    };
    let ext = input
        .extension()
        .and_then(|x| x.to_str())
        .ok_or("Extension")?;
    let copy = v["copy"] == true;
    let mut dest = dir.join(format!("{name}.{ext}"));
    if copy {
        let mut i = 1;
        while dest.try_exists().map_err(err)? {
            dest = dir.join(format!("{name} ({i}).{ext}"));
            i += 1
        }
    }
    let original = src == dest;
    if !original && dest.try_exists().map_err(err)? {
        return Err("Un fichier existe déjà sous ce nom.".into());
    }
    if !rendered && !copy {
        if !original {
            move_new(&src, &dest)?;
        }
        return entry(files, dest);
    }
    let tmp = dir.join(format!(
        ".grabbit-{}-{}.tmp",
        std::process::id(),
        v["id"].as_u64().unwrap_or_default()
    ));
    let mut file = fs::File::create_new(&tmp).map_err(err)?;
    let result = (|| {
        let mut from = retry_busy(|| fs::File::open(&input))?;
        let n = std::io::copy(&mut from, &mut file).map_err(err)?;
        file.sync_all().map_err(err)?;
        drop(file);
        if n == 0 || n != input.metadata().map_err(err)?.len() || cancel.load(Ordering::Relaxed) {
            return Err("Copie interrompue".into());
        }
        check()?;
        if !copy && v["compress"] == true && v["replaceRecovered"] != true
            && n >= src.metadata().map_err(err)?.len()
        {
            return Err("Aucun gain de taille. Original conservé.".into());
        }
        if original {
            let backup = src.with_file_name(format!(
                ".grabbit-original-{}-{}.{ext}",
                std::process::id(),
                v["id"]
            ));
            retry_busy(|| fs::hard_link(&src, &backup))?;
            if let Err(e) = retry_busy(|| fs::rename(&tmp, &dest)) {
                let _ = fs::remove_file(&backup);
                return Err(err(e));
            }
            if recycle(&backup).is_err() {
                return Err(format!(
                    "Sauvegardé. Original conservé dans {}",
                    backup.display()
                ));
            }
        } else {
            move_new(&tmp, &dest)?;
            if !copy {
                recycle(&src)?
            }
        }
        entry(files, dest)
    })();
    let _ = fs::remove_file(tmp);
    result
}

#[cfg(test)]
mod lock_tests {
    use super::*;
    use std::os::windows::fs::OpenOptionsExt;

    #[test]
    #[ignore = "requires a local test clip, FFmpeg, FFprobe and Windows Recycle Bin"]
    fn replace_repaired_clip() {
        let files = Files::default();
        let cancel = AtomicBool::new(false);
        let dir = session::base().join("replacement-test");
        fs::create_dir_all(&dir).unwrap();
        let src = dir.join("clip.mp4");
        let clip = std::env::var_os("GRABBIT_TEST_CLIP").unwrap();
        fs::copy(clip, &src).unwrap();
        let original = entry(&files, src.clone()).unwrap();
        let args = json!({"id":121, "action":"recover", "source":original["id"]});
        let repaired = session::run(args, &files, &cancel, |_| {}).unwrap();
        let output = session::path(&files, &repaired["id"]).unwrap();
        let before = fs::read(&src).unwrap();
        let expected = fs::read(&output).unwrap();
        assert_ne!(before, expected);
        let mut save = json!({"id":122,"action":"save","copy":false,"source":original["id"],
            "preview":repaired["id"],"stamp":original["stamp"],"name":"clip"});
        assert!(run(&save, &files, &cancel, |_| {}).is_err());
        save["replaceRecovered"] = json!(true);
        assert!(session::verify_replacement(&output, &dir.join("other.mp4"), true).is_err());
        let mut stale = save.clone();
        stale["stamp"] = json!("old");
        assert!(run(&stale, &files, &cancel, |_| {}).is_err());
        assert_eq!(fs::read(&src).unwrap(), before);
        let result = run(&save, &files, &cancel, |_| {}).unwrap();
        assert_eq!(result["path"], json!(src));
        assert_eq!(fs::read(&src).unwrap(), expected);
        assert_eq!(fs::read_dir(&dir).unwrap().count(), 1);
        fs::write(&output, b"invalid").unwrap();
        assert!(session::verify_replacement(&output, &src, true).is_err());
        session::cleanup();
    }

    #[test]
    fn transient_sharing_violation() {
        let path =
            std::env::temp_dir().join(format!("Grabbit-lock-test-{}.tmp", std::process::id()));
        let file = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .share_mode(0)
            .open(&path)
            .unwrap();
        assert_eq!(fs::File::open(&path).unwrap_err().raw_os_error(), Some(32));
        let release = thread::spawn(move || {
            thread::sleep(Duration::from_millis(90));
            drop(file)
        });
        let result = retry_busy(|| fs::File::open(&path));
        release.join().unwrap();
        assert!(result.is_ok());
        drop(result);
        fs::remove_file(path).unwrap();
    }

    #[test]
    #[ignore = "creates a temporary directory of synthetic clips"]
    fn benchmark_scan() {
        let temp=std::env::temp_dir().join(format!("grabbit-scan-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        fs::create_dir(&temp).unwrap();
        for i in 0..2000 { fs::write(temp.join(format!("Clip {i}.mp4")),b"test").unwrap(); }
        let v=json!({"folder":temp});
        for _ in 0..6{
            let files=Files::default();
            let t=std::time::Instant::now();
            let data=scan(&v,&files,&AtomicBool::new(false)).unwrap();
            println!("scan: {:?}",t.elapsed());
            let items=data["items"].as_array().unwrap();
            assert_eq!(items.len(),2000);
            for item in items.iter().take(8){
                let path=session::path(&files,&item["id"]).unwrap();
                assert_eq!(item["stamp"],stamp(&path).unwrap());
                assert_eq!(item["size"],4);
                assert_eq!(item["path"],json!(path));
            }
        }
        fs::remove_dir_all(temp).unwrap();
    }
}
