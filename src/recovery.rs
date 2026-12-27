//! Local, best-effort recovery. Never open the source for writing.
//! Only the interactive player requests it; directory scans never do.
use super::*;
use std::os::windows::ffi::OsStrExt;

const FORMATS: &str =
    "mov,matroska,webm,avi,mpegts,asf,mp3,wav,flac,aac,ogg,jpeg_pipe,png_pipe,bmp_pipe";
const RESERVE: u64 = 256 * 1024 * 1024;
static RECOVERY: Mutex<()> = Mutex::new(());

#[link(name = "kernel32")]
extern "system" {
    fn GetDiskFreeSpaceExW(
        path: *const u16,
        free: *mut u64,
        total: *mut u64,
        avail: *mut u64,
    ) -> i32;
}

fn available(dir: &Path) -> Result<u64> {
    let path: Vec<u16> = dir.as_os_str().encode_wide().chain([0]).collect();
    let mut bytes = 0;
    // path is NUL-terminated, bytes is writable for the duration of the call.
    if unsafe {
        GetDiskFreeSpaceExW(
            path.as_ptr(),
            &mut bytes,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
        )
    } == 0
    {
        return Err("Impossible de vérifier l’espace disponible.".into());
    }
    Ok(bytes.saturating_sub(RESERVE))
}

fn command(tool: &str) -> Command {
    let mut c = exe(tool);
    c.args([
        "-v",
        "quiet",
        "-protocol_whitelist",
        "file,pipe",
        "-format_whitelist",
        FORMATS,
    ]);
    c
}

fn check(p: &Path, audio: bool, cancel: &AtomicBool) -> Result<()> {
    let mut c = command("ffmpeg");
    c.args(["-nostdin", "-xerror", "-progress", "pipe:1", "-i"])
        .arg(p)
        .args([
            "-t",
            "1",
            "-map",
            if audio { "0:a:0" } else { "0:v:0" },
            "-f",
            "null",
            "-",
        ]);
    let mut decoded = false;
    engine::run(c, cancel, |line| {
        if let Some(value) = line.strip_prefix(if audio { "out_time_us=" } else { "frame=" }) {
            decoded |= value.trim().parse::<u64>().unwrap_or(0) > 0;
        }
    })?;
    if decoded {
        Ok(())
    } else {
        Err("Aucune image ou piste lisible.".into())
    }
}

// Some DVR captures contain intact MP4 sample lengths but random data instead
// of H.264 slices at the beginning. Their keyframe flags alone are unreliable.
// Check the length-prefixed NAL units without loading whole frames into memory.
fn avc_sample(file: &mut fs::File, mut pos: u64, mut size: u64) -> Option<bool> {
    for _ in 0..32 {
        if size < 5 {
            return None;
        }
        let mut header = [0; 5];
        file.seek(SeekFrom::Start(pos)).ok()?;
        file.read_exact(&mut header).ok()?;
        let n = u32::from_be_bytes(header[..4].try_into().ok()?) as u64;
        if n == 0 || n + 4 > size || header[4] & 128 != 0 {
            return None;
        }
        match header[4] & 31 {
            5 if header[4] & 96 != 0 => return Some(true),
            1 => return Some(false),
            6..=9 | 12 => {}
            _ => return None,
        }
        size -= 4 + n;
        pos = pos.checked_add(4 + n)?;
    }
    None
}

fn find_start(src: &Path, cancel: &AtomicBool) -> Result<f64> {
    if !tools().join("ffprobe.exe").is_file() {
        return Err("Installe FFprobe dans les réglages pour analyser le début du fichier.".into());
    }
    let mut info = command("ffprobe");
    info.args([
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=codec_name,nal_length_size,start_time",
        "-of",
        "default=nw=1",
    ])
    .arg(src);
    let (mut avc, mut four, mut origin) = (false, false, 0.);
    engine::run(info, cancel, |line| {
        avc |= line == "codec_name=h264";
        four |= line == "nal_length_size=4";
        if let Some(t) = line.strip_prefix("start_time=") {
            origin = t.parse::<f64>().unwrap_or(0.)
        }
    })?;
    if !avc || !four {
        return Ok(0.);
    }
    let mut input = fs::File::open(src).map_err(err)?;
    let mut probe = command("ffprobe");
    probe
        .args([
            "-select_streams",
            "v:0",
            "-show_entries",
            "packet=pts_time,size,pos,flags",
            "-of",
            "csv=p=0",
        ])
        .arg(src);
    let (mut candidate, mut run) = (None, 0);
    engine::run(probe, cancel, |line| {
        if run >= 12 || cancel.load(Ordering::Relaxed) {
            return;
        }
        let mut v = line.split(',');
        let (Some(time), Some(size), Some(pos), Some(flag)) =
            (v.next(), v.next(), v.next(), v.next())
        else {
            return;
        };
        let (Ok(t), Ok(len), Ok(offset)) =
            (time.parse::<f64>(), size.parse::<u64>(), pos.parse::<u64>())
        else {
            return;
        };
        if run == 0 && !flag.starts_with('K') {
            return;
        }
        match avc_sample(&mut input, offset, len) {
            Some(true) if run == 0 && t.is_finite() => {
                candidate = Some((t - origin).max(0.));
                run = 1
            }
            Some(_) if run > 0 => run += 1,
            _ => {
                candidate = None;
                run = 0
            }
        }
    })?;
    Ok(candidate.unwrap_or(0.))
}

pub fn recover(
    src: &Path,
    dir: &Path,
    cancel: &AtomicBool,
    emit: &impl Fn(V),
) -> Result<(PathBuf, f64)> {
    engine::local(src)?;
    let meta = src.symlink_metadata().map_err(err)?;
    if !meta.is_file() || meta.len() == 0 {
        return Err("Source vide ou indisponible.".into());
    }
    let ext = src
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    let (output, audio, image) = match ext.as_str() {
        "mp4" | "mov" | "m4v" | "avi" | "mkv" | "ts" | "wmv" => ("mp4", false, false),
        "webm" => ("webm", false, false),
        "m4a" | "aac" => ("m4a", true, false),
        "mp3" | "flac" | "wav" => (ext.as_str(), true, false),
        "ogg" | "opus" => ("ogg", true, false),
        "jpg" | "jpeg" | "png" | "bmp" => ("png", false, true),
        _ => return Err("Récupération indisponible pour ce format.".into()),
    };
    let _slot = loop {
        if cancel.load(Ordering::Relaxed) {
            return Err("Annulé".into());
        }
        match RECOVERY.try_lock() {
            Ok(slot) => break slot,
            Err(std::sync::TryLockError::WouldBlock) => thread::sleep(Duration::from_millis(60)),
            Err(_) => return Err("Récupération indisponible.".into()),
        }
    };
    let free = available(dir)?;
    if free < meta.len().saturating_add(1024 * 1024) {
        return Err("Espace insuffisant pour la copie temporaire.".into());
    }
    let mut start = 0.;
    if matches!(ext.as_str(), "mp4" | "m4v" | "mov") && check(src, false, cancel).is_err() {
        start = find_start(src, cancel)?;
    }
    emit(json!({"stage":"copy","offset":start}));
    let dst = dir.join(format!("recovered.{output}"));
    let mut c = command("ffmpeg");
    c.args(["-nostdin", "-n", "-fflags", "+discardcorrupt"]);
    if start > 0. {
        c.arg("-ss").arg(format!("{:.6}", start + 0.001));
    }
    c.arg("-i").arg(src);
    if image {
        c.args([
            "-map",
            "0:v:0",
            "-frames:v",
            "1",
            "-c:v",
            "png",
            "-update",
            "1",
        ]);
    } else {
        if audio {
            c.args(["-map", "0:a"]);
        } else {
            c.args(["-map", "0:v:0", "-map", "0:a?"]);
        }
        c.args(["-c", "copy", "-avoid_negative_ts", "make_zero"]);
    }
    c.arg("-fs").arg(free.to_string()).arg(&dst);
    engine::run(c, cancel, |_| {})?;
    let len = dst.metadata().map_err(err)?.len();
    if len == 0 || len >= free {
        return Err("Copie incomplète.".into());
    }
    check(&dst, audio, cancel).map_err(|_| "La copie reste illisible.".to_string())?;
    let current = src.metadata().map_err(err)?;
    if current.len() != meta.len() || current.modified().ok() != meta.modified().ok() {
        return Err("Source modifiée. Rouvre le dossier.".into());
    }
    Ok((dst, start))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn parameter_sets_then_idr() {
        let file = std::env::temp_dir().join(format!("grabbit-nals-{}", std::process::id()));
        let mut f = fs::OpenOptions::new()
            .create_new(true)
            .write(true)
            .read(true)
            .open(&file)
            .unwrap();
        std::io::Write::write_all(
            &mut f,
            &[0, 0, 0, 2, 103, 10, 0, 0, 0, 1, 101, 0, 0, 0, 1, 0x81],
        )
        .unwrap();
        assert_eq!(avc_sample(&mut f, 0, 11), Some(true));
        assert_eq!(avc_sample(&mut f, 11, 5), None);
        assert_eq!(avc_sample(&mut f, 0, 10), None);
        drop(f);
        fs::remove_file(file).unwrap();
    }

    #[test]
    #[ignore = "requires a local clip, FFmpeg and FFprobe beside the test binary"]
    fn recover_clip() {
        let src = PathBuf::from(std::env::var_os("GRABBIT_TEST_CLIP").unwrap());
        let files = Files::default();
        let f = register(&files, vec![src.clone()])[0].clone();
        let before = src.metadata().unwrap();
        let cancel = AtomicBool::new(false);
        let t = std::time::Instant::now();
        let args = json!({"id":51,"action":"recover","source":f["id"]});
        let result = super::super::run(args, &files, &cancel, |_| {}).unwrap();
        println!("recovered: {result} in {:?}", t.elapsed());
        let p = super::super::path(&files, &result["id"]).unwrap();
        assert_ne!(src, p);
        assert_eq!(before.len(), src.metadata().unwrap().len());
        assert_eq!(
            before.modified().unwrap(),
            src.metadata().unwrap().modified().unwrap()
        );
        let mut c = command("ffmpeg");
        c.args(["-nostdin", "-xerror", "-i"])
            .arg(&p)
            .args(["-f", "null", "-"]);
        let checked = engine::run(c, &cancel, |_| {});
        super::super::cleanup();
        checked.unwrap();
    }
}
