use super::*;
fn num(v: &V, k: &str, d: f64) -> f64 {
    v[k].as_f64().unwrap_or(d)
}
#[link(name = "kernel32")]
extern "system" {
    fn GetDriveTypeW(root: *const u16) -> u32;
}

pub(super) fn local(p: &Path) -> Result<()> {
    use std::path::{Component, Prefix};
    let Some(Component::Prefix(prefix)) = p.components().next() else {
        return Err("Chemin local requis".into());
    };
    let Prefix::Disk(letter) = prefix.kind() else {
        return Err("Disque local requis".into());
    };
    let drive = [letter as u16, 58, 92, 0];
    if !p.is_absolute()
        || !matches!(unsafe { GetDriveTypeW(drive.as_ptr()) }, 2 | 3 | 5 | 6)
        || p.components().skip(1).any(|c| c == Component::ParentDir || c.as_os_str().to_string_lossy().contains(':'))
    {
        return Err("Choisis un chemin sur un disque local.".into());
    }
    Ok(())
}

pub(super) fn source_url(link: &str) -> Result<url::Url> {
    let u = url::Url::parse(link).map_err(err)?;
    let blocked = match u.host() {
        Some(url::Host::Domain(name)) => {
            let host = name.trim_end_matches('.');
            !host.contains('.') || host.ends_with(".localhost") || host.ends_with(".local")
        }
        Some(url::Host::Ipv4(ip)) => ip.is_private() || ip.is_loopback() || ip.is_link_local()
            || ip.is_unspecified() || ip.is_multicast() || ip.is_broadcast(),
        Some(url::Host::Ipv6(ip)) => ip.is_loopback() || ip.is_unspecified() || ip.is_multicast()
            || ip.is_unique_local() || ip.is_unicast_link_local() || ip.to_ipv4().is_some(),
        None => true,
    };
    if blocked || !matches!(u.scheme(), "https" | "http") || !u.username().is_empty()
        || u.password().is_some() || link.chars().any(char::is_control)
    {
        return Err("Lien HTTP ou HTTPS public sans identifiants requis".into());
    }
    Ok(u)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn addresses() {
        assert!(source_url("https://example.org/video?a=1").is_ok());
        for s in ["file:///C:/abc", "https://user:pw@example.org/", "http://localhost/",
                  "http://127.0.0.1/", "http://192.168.0.5/", "http://[::1]/", "http://[fe80::1]/"] {
            assert!(source_url(s).is_err());
        }
    }
    #[test]
    fn paths() {
        assert!(local(Path::new(r"C:\Films\extrait.mp4")).is_ok());
        for s in [r"\\server\share\test",r"C:\Films\..\test",r"C:\video.mp4:stream",r"C:video.mp4","test"] {
            assert!(local(Path::new(s)).is_err());
        }
    }
}

pub(super) fn run(mut c: Command, cancel: &AtomicBool, mut notify: impl FnMut(String)) -> Result<()> {
    if cancel.load(Ordering::SeqCst) {
        return Err("Annulé".into());
    }
    let mut child = c
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(err)?;
    let stdout = child.stdout.take().unwrap();
    let stderr = child.stderr.take().unwrap();
    let reader = thread::spawn(move || {
        let mut tail = String::new();
        for line in BufReader::new(stderr).lines().map_while(|x| x.ok()) {
            if !line.is_empty() {
                if tail.len() > 1600 {
                    tail.clear()
                }
                tail.push_str(&line);
                tail.push_str(" ")
            }
        }
        tail
    });
    let (tx, rx) = std::sync::mpsc::channel();
    thread::spawn(move || {
        for line in BufReader::new(stdout).lines().map_while(|x| x.ok()) {
            if tx.send(line).is_err() {
                break;
            }
        }
    });
    loop {
        if cancel.load(Ordering::SeqCst) {
            let _ = Command::new(
                Path::new(&std::env::var_os("SystemRoot").unwrap()).join("System32/taskkill.exe"),
            )
            .creation_flags(0x08000000)
            .args(["/T", "/F", "/PID", &child.id().to_string()])
            .output();
            let _ = child.kill();
            let _ = child.wait();
            return Err("Annulé".into());
        }
        for line in rx.try_iter() {
            notify(line)
        }
        if let Some(status) = child.try_wait().map_err(err)? {
            for line in rx {
                notify(line)
            }
            let tail = reader.join().unwrap_or_default();
            if status.success() {
                return Ok(());
            }
            return Err(if tail.is_empty() {
                format!("Échec du traitement ({status})")
            } else {
                tail
            });
        }
        thread::sleep(Duration::from_millis(60))
    }
}
fn download(v: &V, cancel: &AtomicBool, emit: &impl Fn(V)) -> Result<V> {
    let link = s(v, "url");
    let u = source_url(link)?;
    let folder = PathBuf::from(s(v, "path"));
    local(&folder)?;
    if !folder.is_dir() {
        return Err("Dossier introuvable".into());
    }
    let gif=s(v,"format")=="GIF";
    if let Some(ext)=direct::extension(&u){
        if !s(v,"format").starts_with("Audio") && (!gif || ext=="gif"){return direct::fetch(&u,&folder,v,cancel)}
    }
    let twitter=u.host_str().is_some_and(|h|h=="x.com"||h=="twitter.com"||h.ends_with(".twitter.com")||h.ends_with(".x.com"));
    let pref = &v["pref"];
    let mode = s(v, "format");
    let ext = mode.split('-').last().unwrap_or("").to_lowercase();
    let mut c = exe("yt-dlp");
    c.current_dir(tools())
        .env("DENO_NO_UPDATE_CHECK", "1")
        .env("NO_COLOR", "1")
        .args([
            "--ignore-config",
            "--no-plugin-dirs",
            "--no-remote-components",
            "--no-cache-dir",
            "--no-overwrites",
            "--windows-filenames",
            "--newline",
            "--no-simulate",
            "--no-colors",
            "--encoding",
            "utf-8",
            "--progress",
            "--progress-delta",
            "0.35",
            "--progress-template",
            "download:STEP %(progress._percent_str)s %(progress._speed_str)s",
            "--print",
            "before_dl:TITLE %(title)s",
            "--print",
            "after_move:FILE %(filepath)s",
            "--ffmpeg-location",
        ])
        .arg(tools())
        .arg("--js-runtimes").arg(format!("deno:{}",tools().join("deno.exe").display()))
        .arg("-P")
        .arg(&folder);
    if !twitter && v["fallback"]==true { c.arg("--force-generic-extractor"); }
    if twitter {
        c.args(["--extractor-args",if v["fallback"]==true{"twitter:api=syndication"}else{"twitter:api=graphql"}]);
    }
    let name = s(v, "name");
    let template = if !name.is_empty() {
        format!(
            "{}.%(ext)s",
            name.chars()
                .filter(|x| x.is_alphanumeric() || " -_".contains(*x))
                .take(120)
                .collect::<String>()
        )
    } else {
        match s(pref, "naming") {
            "Technique" => "%(title).125s [%(id)s] [%(resolution)s].%(ext)s",
            "Lisible" => "%(uploader).40s - %(title).110s [%(id)s].%(ext)s",
            "Classique" => "%(extractor)s-%(id)s.%(ext)s",
            _ => "%(title).135s [%(id)s].%(ext)s",
        }
        .into()
    };
    let silent = mode.starts_with("Sans")||gif;
    if silent && v["playlist"] == true {
        return Err("Pour une exportation sans son, choisis une vidéo à la fois.".into());
    }
    if silent {
        c.arg("-o").arg(format!(
            ".grabbit-silent-{}-{}-%(id)s.%(ext)s",
            std::process::id(),
            v["id"]
        ));
    } else {
        c.arg("-o").arg(template);
    }
    if v["playlist"] == true {
        c.arg("--yes-playlist");
    } else {
        c.arg("--no-playlist");
    }
    if pref["metadata"] == true {
        c.arg("--embed-metadata");
    }
    if pref["cover"] == true {
        c.arg("--write-thumbnail");
    }
    if let Some(code) = language(s(pref, "subs")) {
        c.args(["--write-subs", "--sub-langs", code]);
        if s(pref, "embed").starts_with("Intégrer") {
            c.arg("--embed-subs");
        }
    }
    if mode.starts_with("Audio-") {
        c.args(["-f", "ba/b"]);
        if ext != "original" {
            let codec = if ext == "ogg" { "vorbis" } else { &ext };
            if !["mp3", "m4a", "wav", "flac", "vorbis", "opus"].contains(&codec) {
                return Err("Format audio invalide".into());
            }
            let rate = s(v, "detail")
                .split_whitespace()
                .next()
                .and_then(|x| x.parse::<u32>().ok())
                .or_else(|| s(pref, "rate").parse().ok())
                .unwrap_or(320);
            c.args([
                "-x",
                "--audio-format",
                codec,
                "--audio-quality",
                &format!("{rate}K"),
            ]);
        }
    } else {
        let height = match s(v, "quality") {
            "8K" => 4320,
            "4K" => 2160,
            q => q.trim_end_matches('p').parse::<u32>().unwrap_or(99999),
        };
        let filter = format!(
            "[height<=?{height}]{}",
            if pref["hevc"] == true {
                ""
            } else {
                "[vcodec!^=hev][vcodec!^=hvc]"
            }
        );
        let audio = language(s(pref, "dub"))
            .map(|x| format!("(ba[language^={x}]/ba)"))
            .unwrap_or("ba".into());
        let selector = if mode.starts_with("Sans") {
            format!("bv{filter}/b{filter}/b*{filter}[vcodec!=none]")
        } else {
            format!("bv{filter}+{audio}/b{filter}/bv{filter}/b*{filter}[vcodec!=none]")
        };
        c.args(["-f", &selector]);
        match s(pref, "codec").split_whitespace().next().unwrap_or("") {
            "H.264" => {
                c.args(["-S", "res,vcodec:h264,acodec:aac"]);
            }
            "AV1" => {
                c.args(["-S", "res,vcodec:av1,acodec:opus"]);
            }
            "VP9" => {
                c.args(["-S", "res,vcodec:vp9,acodec:opus"]);
            }
            _ => {}
        }
        if ["mp4", "webm", "mkv"].contains(&ext.as_str()) {
            c.args(["--merge-output-format", &ext, "--remux-video", &ext]);
        }
    }
    c.args(["--", u.as_str()]);
    let mut result = String::new();
    let attempt=run(c, cancel, |line| {
        if let Some(x) = line.strip_prefix("TITLE ") {
            emit(json!({"title":x}))
        }
        if let Some(x) = line.strip_prefix("FILE ") {
            result = x.to_owned()
        }
        if let Some(x) = line.strip_prefix("STEP ") {
            let mut parts = x.split_whitespace();
            let percent = parts
                .next()
                .unwrap_or("")
                .trim_end_matches('%')
                .parse::<f64>()
                .unwrap_or(0.0);
            emit(json!({"progress":percent/100.,"speed":parts.next()}))
        }
    });
    if attempt.is_err()&&(twitter||attempt.as_ref().err().is_some_and(|e|e.contains("Unsupported URL")||e.contains("Unable to extract")))&&v["fallback"]!=true&&result.is_empty()&&!cancel.load(Ordering::Relaxed){
        let mut retry=v.clone();retry["fallback"]=json!(true);return download(&retry,cancel,emit)
    }
    attempt?;
    if result.is_empty() {
        return Err("Aucun fichier téléchargé".into());
    }
    let p = PathBuf::from(&result);
    local(&p)?;
    if p.parent() != Some(folder.as_path()) || !p.is_file() {
        return Err("Destination inattendue".into());
    }
    if silent {
        let filename = p
            .file_stem()
            .and_then(|x| x.to_str())
            .ok_or("Nom de fichier absent")?;
        let prefix = format!(".grabbit-silent-{}-{}-", std::process::id(), v["id"]);
        let base = filename
            .strip_prefix(&prefix)
            .ok_or("Fichier temporaire inconnu")?;
        let suffix = p.extension().and_then(|x| x.to_str()).unwrap_or("mp4");
        let stem = if name.is_empty() {
            base.to_string()
        } else {
            name.chars()
                .filter(|x| x.is_alphanumeric() || " -_".contains(*x))
                .take(120)
                .collect()
        };
        let dest = if gif{folder.join(format!("{stem}.gif"))}else{folder.join(format!("{stem}-muet.{suffix}"))};
        if dest.exists(){let _=fs::remove_file(p);return Err("Nom déjà utilisé".into())}
        let mut copy = exe("ffmpeg");
        copy.args([
            "-v",
            "error",
            "-nostdin",
            "-n",
            "-protocol_whitelist",
            "file,pipe",
            "-i",
        ])
        .arg(&p);
        if gif{
            copy.args(["-an","-vf","fps=20,scale='min(960,iw)':-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer","-loop","0"]);
        }else{copy.args(["-map","0:v:0","-an","-c:v","copy"]);}
        copy.arg(&dest);
        let done = run(copy, cancel, |_| {});
        let _ = fs::remove_file(&p);
        done?;
        return Ok(json!(dest));
    }
    Ok(json!(result))
}
fn language(l: &str) -> Option<&'static str> {
    Some(match l {
        "Français" => "fr",
        "Russe" => "ru",
        "Hindi" => "hi",
        "Anglais" => "en",
        "Espagnol" => "es",
        "Allemand" => "de",
        "Italien" => "it",
        "Portugais" => "pt",
        "Japonais" => "ja",
        "Arabe" => "ar",
        "Coréen" => "ko",
        "Chinois" => "zh",
        _ => return None,
    })
}
pub fn execute(v: &V, files: &Files, cancel: &AtomicBool, emit: impl Fn(V)) -> Result<V> {
    let _id = v["id"].as_u64().ok_or("Identifiant absent")?;
    if v["url"].is_string() {
        return download(v, cancel, &emit);
    }
    let source = files
        .lock()
        .unwrap()
        .get(v["source"].as_u64().ok_or("Source absente")? as usize)
        .cloned()
        .ok_or("Fichier manquant")?;
    let dest = PathBuf::from(s(v, "output"));
    local(&source)?;
    local(&dest)?;
    if dest.exists() {
        return Err("Ce nom existe déjà. Choisis un autre nom.".into());
    }
    let ext = dest
        .extension()
        .and_then(|x| x.to_str())
        .unwrap_or("")
        .to_lowercase();
    let tmp = dest.with_file_name(format!(
        ".grabbit-{}-{}.{}",
        std::process::id(),
        v["id"],
        ext
    ));
    if tmp.exists() {
        return Err("Fichier temporaire existant".into());
    }
    let result = encode(&source, &tmp, v, cancel, &emit).and_then(|_| {
        let mb = num(v, "size", 0.);
        if mb > 0. {
            let limit = (mb * 1_000_000.) as u64;
            let actual = fs::metadata(&tmp).map_err(err)?.len();
            if actual > limit {
                // Réessayer depuis la source pour ne pas réencoder un fichier déjà compressé.
                fs::remove_file(&tmp).map_err(err)?;
                let mut retry = v.clone();
                retry["size"] = json!(mb * (limit as f64 / actual as f64) * 0.90);
                encode(&source, &tmp, &retry, cancel, &emit)?;
                if fs::metadata(&tmp).map_err(err)?.len() > limit {
                    return Err("Taille cible dépassée. Augmente la limite ou réduis la durée.".into());
                }
            }
        }
        if cancel.load(Ordering::SeqCst) { return Err("Annulé".into()); }
        fs::hard_link(&tmp, &dest)
            .or_else(|_| {
                if dest.exists() {
                    return Err(std::io::Error::from(std::io::ErrorKind::AlreadyExists));
                }
                fs::rename(&tmp, &dest)
            })
            .map_err(err)
    });
    let _ = fs::remove_file(tmp);
    result.map_err(|msg|if msg.contains("No such file or directory")||msg.contains("os error 2")||msg.contains("Permission denied"){format!("Écriture impossible. Essaie un dossier local accessible, par exemple Téléchargements. {msg}")}else{msg})?;
    Ok(json!(dest))
}
fn encode(src: &Path, out: &Path, v: &V, cancel: &AtomicBool, emit: &impl Fn(V)) -> Result<()> {
    let compression=num(v,"size",0.)>0. && out.extension().is_some_and(|e|e=="mp4");
    let mode=s(v,"encoder");
    if compression && mode!="CPU" {
        let simple=v["crop"].is_null() && s(v,"ratio").is_empty()
            && v["edits"].as_array().is_none_or(Vec::is_empty)
            && num(v,"start",0.)==0. && v["end"].is_null();
        // A filter graph needs host frames. Plain clips can stay on the GPU.
        for gpu_decode in [true,false] {
            if gpu_decode && !simple {continue}
            if cancel.load(Ordering::Relaxed){return Err("Annulé".into())}
            emit(json!({"encoder":"NVENC","progress":0.0}));
            match encode_mode(src,out,v,cancel,emit,true,gpu_decode) {
                Ok(())=>return Ok(()),
                Err(e)=>{
                    if out.exists(){fs::remove_file(out).map_err(err)?}
                    if cancel.load(Ordering::Relaxed){return Err("Annulé".into())}
                    if !gpu_decode && mode=="NVIDIA NVENC" {
                        return Err(format!("Échec NVENC. Essaie Auto ou CPU. {e}"));
                    }
                }
            }
        }
    }
    if compression{emit(json!({"encoder":"CPU","progress":0.0}));}
    encode_mode(src,out,v,cancel,emit,false,false)
}
fn encode_mode(src:&Path,out:&Path,v:&V,cancel:&AtomicBool,emit:&impl Fn(V),nvenc:bool,gpu_decode:bool)->Result<()>{
    let ext = out.extension().unwrap().to_str().unwrap();
    if matches!(ext, "txt" | "srt") {
        let model = tools().join("ggml-base.bin");
        if !model.exists() {
            return Err("Modèle Whisper Base manquant".into());
        }
        let language = language(s(v, "language")).unwrap_or("auto");
        let format = if ext == "txt" { "text" } else { "srt" };
        let mut c = exe("ffmpeg");
        let file = out.file_name().unwrap().to_str().unwrap();
        let path = model
            .to_string_lossy()
            .replace('\\', "/")
            .replace(':', "\\:")
            .replace('\'', "'\\''");
        c.current_dir(out.parent().unwrap()).args(["-v","error","-nostdin","-protocol_whitelist","file,pipe","-i"]).arg(src).args(["-vn","-af",&format!("whisper=model='{path}':language={language}:queue=12:use_gpu=false:format={format}:destination={file}"),"-f","null","-"]);
        run(c, cancel, |_| {})?;
        if !out.exists() {
            return Err("Aucune parole détectée.".into());
        }
        return Ok(());
    }
    let audio = ["mp3", "m4a", "ogg", "wav", "flac", "opus"].contains(&ext);
    let image = ["jpg", "png", "bmp", "avif"].contains(&ext) || ext == "webp" && v["gif"] != true && v["animated"] != true;
    let anim = ["gif", "apng", "webp"].contains(&ext) && !image;
    if !(audio
        || image
        || anim
        || [
            "mp4", "webm", "mkv", "mov", "avi", "flv", "ts", "m4v", "ogv",
        ]
        .contains(&ext))
    {
        return Err("Extension non prise en charge".into());
    }
    let info = exe("ffprobe")
        .args([
            "-v",
            "error",
            "-protocol_whitelist",
            "file,pipe",
            "-show_entries",
            "stream=codec_type,width,height,channels:format=duration",
            "-of",
            "json",
        ])
        .arg(src)
        .output()
        .map_err(err)?;
    let probe: V = serde_json::from_slice(&info.stdout).map_err(err)?;
    let streams = probe["streams"].as_array().ok_or("Média illisible")?;
    let sound = streams.iter().any(|x| x["codec_type"] == "audio")
        && !anim
        && !image
        && v["silent"] != true;
    let moving = !audio;
    if moving && !streams.iter().any(|x| x["codec_type"]=="video") {
        return Err("Ce format de sortie nécessite une image ou une vidéo.".into());
    }
    if audio && !sound {
        return Err("Piste audio absente".into());
    }
    let duration = s(&probe["format"], "duration").parse::<f64>().unwrap_or(0.);
    let start = num(v, "start", 0.);
    let end = num(v, "end", duration).min(duration);
    let mut c = exe("ffmpeg");
    if gpu_decode { c.args(["-hwaccel","cuda","-hwaccel_output_format","cuda"]); }
    c.args([
        "-v",
        "error",
        "-nostdin",
        "-n",
        "-progress",
        "pipe:1",
        "-protocol_whitelist",
        "file,pipe",
        "-i",
    ])
    .arg(src);
    let mut graph = Vec::new();
    let mut vf = Vec::<String>::new();
    let edits = v["edits"].as_array().cloned().unwrap_or_default();
    let mut spans = vec![(start, end)];
    for edit in edits.iter().filter(|x| x["type"] == "cut") {
        let (a, b) = (num(edit, "a", 0.), num(edit, "b", 0.));
        if a < b {
            spans = spans
                .into_iter()
                .flat_map(|(l, r)| [(l, r.min(a)), (l.max(b), r)])
                .filter(|(l, r)| r - l > 0.0001)
                .collect();
        }
    }
    if spans.is_empty() || duration > 0. && start >= end {
        return Err("Il ne reste aucun passage".into());
    }
    let total = spans.iter().map(|(a, b)| b - a).sum::<f64>();
    let mut video_in = "0:v:0".to_string();
    let mut audio_in = "0:a:0".to_string();
    if duration > 0. && (start > 0. || end < duration || !edits.is_empty()) {
        let mute = edits
            .iter()
            .filter(|x| x["type"] == "mute")
            .map(|e| {
                format!(
                    "volume=0:enable='between(t,{},{})',",
                    num(e, "a", 0.),
                    num(e, "b", 0.)
                )
            })
            .collect::<String>();
        let mut labels = String::new();
        for (idx, (l, r)) in spans.iter().enumerate() {
            if moving {
                graph.push(format!(
                    "[0:v]trim=start={l}:end={r},setpts=PTS-STARTPTS[v{idx}]"
                ));
                labels += &format!("[v{idx}]");
            }
            if sound {
                graph.push(format!(
                    "[0:a]atrim=start={l}:end={r},{mute}asetpts=PTS-STARTPTS[a{idx}]"
                ));
                labels += &format!("[a{idx}]");
            }
        }
        video_in = "cv".into();
        audio_in = "[ca]".into();
        graph.push(format!(
            "{labels}concat=n={}:v={}:a={}{}{}",
            spans.len(),
            moving as u8,
            sound as u8,
            if moving { "[cv]" } else { "" },
            if sound { "[ca]" } else { "" }
        ));
    }
    if moving {
        if let Some(rect)=v["crop"].as_array(){
            if rect.len()!=4{return Err("Cadre invalide".into())}
            let [x,y,w,h]=std::array::from_fn(|i|rect[i].as_f64().unwrap_or(-1.));
            if x<0.||y<0.||w<=0.||h<=0.||x+w>1.00001||y+h>1.00001{return Err("Cadre hors limites".into())}
            vf.push(format!("crop=trunc(iw*{w}/2)*2:trunc(ih*{h}/2)*2:iw*{x}:ih*{y}"));
        }
        if let Some((x, y)) = s(v, "ratio").split_once(':') {
            let ratio = x.parse::<f64>().map_err(err)? / y.parse::<f64>().map_err(err)?;
            let (h, w) = match s(v, "anchor") {
                "Haut" => ("0", "(iw-ow)/2"),
                "Bas" => ("ih-oh", "(iw-ow)/2"),
                "Gauche" => ("(ih-oh)/2", "0"),
                "Droite" => ("(ih-oh)/2", "iw-ow"),
                _ => ("(ih-oh)/2", "(iw-ow)/2"),
            };
            vf.push(format!(
                "crop='min(iw,ih*{ratio})':'min(ih,iw/{ratio})':{w}:{h}"
            ));
        }
        if v["gif"] == true {
            let fps = num(v, "fps", 15.).clamp(1., 60.);
            let width = num(v, "width", 480.).clamp(8., 4096.) as u32;
            let speed = num(v, "speed", 1.).clamp(0.05, 20.);
            vf.push(format!(
                "setpts=PTS/{speed},fps={fps},scale={width}:-2:flags=lanczos"
            ));
            if v["reverse"] == true {
                vf.push("reverse".into())
            }
            let fx = match s(v, "fx") {
                "90°" => "transpose=1",
                "270°" => "transpose=2",
                "180°" => "hflip,vflip",
                "Niveaux de gris" => "hue=s=0",
                "Négatif" => "negate",
                "Contraste" => "eq=contrast=1.4",
                "Sépia" => "colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131",
                _ => "",
            };
            if !fx.is_empty() {
                vf.push(fx.into())
            }
            if v["boomerang"] == true {
                vf.push("split[fwd][back];[back]reverse[rev];[fwd][rev]concat=n=2:v=1:a=0".into())
            }
        }
        if !image && !anim {
            if v["reduce"] == true {
                vf.push("scale='min(1280,iw)':-2".into())
            }
            vf.push("pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p".into());
        }
        if anim && ext != "gif" {
            let repeats=num(v,"loop",0.).clamp(0.,65535.) as u32;
            c.args([if ext=="apng" { "-plays" } else { "-loop" },&repeats.to_string()]);
        }
        if ext == "gif" {
            let colors = num(v, "colors", 256.).clamp(4., 256.) as u32;
            let dither = match s(v, "dither") {
                "Aucun" => "none",
                "Floyd-Steinberg" => "floyd_steinberg",
                _ => "bayer",
            };
            vf.push(format!("split[one][two];[one]palettegen=max_colors={colors}[pal];[two][pal]paletteuse=dither={dither}"));
            c.args(["-loop", &num(v, "loop", 0.).to_string()]);
        }
        if vf.is_empty() {
            vf.push("null".into())
        }
        if !gpu_decode {graph.push(format!("[{video_in}]{}[vo]", vf.join(",")));}
    }
    if audio && !s(v,"track").is_empty() {
        if !streams.iter().any(|x|x["codec_type"]=="audio" && x["channels"].as_u64().unwrap_or(0)>=2) {
            return Err("La séparation nécessite une piste stéréo.".into());
        }
        let input = if audio_in=="0:a:0" { "[0:a:0]" } else { &audio_in };
        let sign=if s(v,"track").starts_with("Centre") { "+" } else { "-" };
        graph.push(format!("{input}pan=mono|c0=0.5*c0{sign}0.5*c1[separated]"));
        audio_in="[separated]".into();
    }
    if !graph.is_empty() {
        c.arg("-filter_complex").arg(graph.join(";"));
    }
    if moving {
        c.args(["-map", if gpu_decode {"0:v:0"}else{"[vo]"}]);
    }
    if sound {
        c.args(["-map", &audio_in]);
    }

    if image {
        c.args(["-frames:v", "1"]);
        if ext=="webp"&&num(v,"size",0.)>0.{
            let fraction=num(v,"size",0.)*1e6/src.metadata().map_err(err)?.len().max(1) as f64;
            c.args(["-quality",&(fraction*100.).clamp(5.,96.).to_string()]);
        }
        if ext=="avif" {
            c.args(["-c:v","libaom-av1","-still-picture","1","-cpu-used","6","-crf","22"]);
        } else if ext!="webp" {
            c.args(["-update","1"]);
        }
    }
    if moving && !anim && !image {
        if ["mp4", "mkv", "mov", "m4v", "ts"].contains(&ext) {
            if nvenc {
                let (preset,lookahead)=match s(v,"preset"){
                    "Rapidité"=>("p3","8"),
                    _=>("p5","20"),
                };
                c.args(["-c:v","h264_nvenc","-preset",preset,"-tune","hq","-rc","vbr",
                    "-multipass","qres","-rc-lookahead",lookahead,"-bf","3","-b_ref_mode","middle"]);
            } else {
            c.args([
                "-c:v",
                "libx264",
                "-preset",
                match s(v, "preset") {
                    "Rapidité" => "veryfast",
                    "Qualité" => "slow",
                    _ => "medium",
                },
            ]);
            }
            if sound {
                c.args(["-c:a", "aac", "-b:a", "160k"]);
            }
            let mb = num(v, "size", 0.);
            if mb > 0. && total > 0. {
                let rate = (mb * 7450. / total) as i64 - if sound { 160 } else { 0 };
                if rate < 40 {
                    return Err("Taille trop petite pour cette durée".into());
                }
                let rate = rate.min(500_000);
                c.args(["-b:v",&format!("{rate}k")]);
                if nvenc {
                    c.args(["-maxrate",&format!("{}k",2*rate),"-bufsize",&format!("{}k",2*rate)]);
                } else if s(v,"preset")=="Qualité" && out.starts_with(session::base()) {
                    let log=out.with_extension("pass");
                    let mut pass=exe("ffmpeg");
                    pass.args(c.get_args()).args(["-pass","1","-passlogfile"]).arg(&log).args(["-f","null","-"]);
                    run(pass,cancel,|line|{
                        if let Some(t)=line.strip_prefix("out_time_us=").and_then(|x|x.parse::<f64>().ok()){
                            emit(json!({"progress":(t/1e6/total*0.4).clamp(0.,0.4)}))
                        }
                    })?;
                    c.args(["-pass","2","-passlogfile"]).arg(log);
                }
            } else {
                c.args(["-crf", "18"]);
            }
        }
    }
    if audio && ["mp3", "m4a", "opus", "ogg"].contains(&ext) {
        c.args([
            "-b:a",
            &format!("{}k", if total>0.&&num(v,"size",0.)>0.{(num(v,"size",0.)*7550./total).clamp(16.,320.).floor()}else{num(v,"rate",192.).clamp(8.,320.)}),
        ]);
    }
    if v["metadata"] == false {
        c.args(["-map_metadata", "-1"]);
    }
    let second=c.get_args().any(|a|a=="-pass");
    c.arg(out);
    run(c, cancel, |line| {
        if let Some(t) = line
            .strip_prefix("out_time_us=")
            .and_then(|x| x.parse::<f64>().ok())
        {
            if total > 0. {
                emit(json!({"progress":if second{0.4+0.6*(t/1e6/total).clamp(0.,0.99)}else{(t/1e6/total).clamp(0.,0.99)}}))
            }
        }
    })
}
