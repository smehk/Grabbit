//! Local image enlargement using the user's existing Upscayl installation.
use super::*;

static GPU: Mutex<()> = Mutex::new(());
const MODELS: [&str; 7] = [
    "upscayl-standard-4x",
    "upscayl-lite-4x",
    "digital-art-4x",
    "high-fidelity-4x",
    "remacri-4x",
    "ultramix-balanced-4x",
    "ultrasharp-4x",
];

#[path = "up_models.rs"]
mod library;
pub(super) fn manage(v: &V, files: &Files) -> Result<V> {
    if v["action"] == "upRecommend" {
        return recommend(v);
    }
    library::manage(v, files)
}

// Read only the small grayscale preview sent by the model picker.
// Use the same local classifiers as Auto without running the export pipeline.
fn recommend(v: &V) -> Result<V> {
    let invalid = "Aperçu invalide.";
    let dimension = |key: &str| {
        v[key]
            .as_u64()
            .filter(|n| (4..=256).contains(n))
            .ok_or(invalid)
    };
    let w = dimension("width")? as usize;
    let h = dimension("height")? as usize;
    let values = v["gray"].as_array().ok_or(invalid)?;
    if w % 4 != 0 || values.len() != w * h {
        return Err(invalid.into());
    }
    let pixels = values
        .iter()
        .map(|p| p.as_u64().and_then(|n| u8::try_from(n).ok()).ok_or(invalid))
        .collect::<std::result::Result<Vec<_>, _>>()?;
    let fallback = classify(&pixels, w);
    let face = w.min(h) >= 32 && detect(w, h, pixels).is_ok_and(|boxes| !boxes.is_empty());
    Ok(json!(MODELS[if face { 3 } else { fallback }]))
}

fn size(file: &Path) -> Result<(u32, u32)> {
    let mut h = [0; 24];
    fs::File::open(file)
        .and_then(|mut f| f.read_exact(&mut h))
        .map_err(err)?;
    if &h[..8] != b"\x89PNG\r\n\x1a\n" || &h[12..16] != b"IHDR" {
        return Err("Image PNG invalide.".into());
    }
    Ok((
        u32::from_be_bytes(h[16..20].try_into().unwrap()),
        u32::from_be_bytes(h[20..24].try_into().unwrap()),
    ))
}

// Every pass builds a 4× buffer. Bound the intermediate and final allocations
// before starting either pass, even for images coming from links or folders.
fn output_scale(w: u32, h: u32, step: u32, double: bool) -> Result<u32> {
    if w == 0 || h == 0 || w.max(h) > 8192 || w as u64 * h as u64 > 16_000_000 {
        return Err("Image trop grande pour ce traitement. Recadre-la à 16 Mpx maximum et 8 192 px par côté.".into());
    }
    if !double {
        return Ok(step);
    }
    let total = step * step;
    // For step >= 2 this also keeps pass two's input within 16 MP and 8192 px.
    if w.max(h) * total > 16_383 || (w as u64 * h as u64) * (total * total) as u64 > 64_000_000 {
        return Err("Double Upscale limité à 64 Mpx et 16 383 px par côté. Réduis l’échelle ou désactive l’option.".into());
    }
    Ok(total)
}

pub(super) fn render(
    v: &V,
    src: &Path,
    out: &Path,
    cancel: &AtomicBool,
    emit: &impl Fn(V),
) -> Result<()> {
    let opts = &v["upscale"];
    let model = s(opts, "model");
    let scale = opts["scale"]
        .as_u64()
        .filter(|x| (2..=4).contains(x))
        .ok_or("Choisis ×2, ×3 ou ×4.")?;
    let fmt = s(v, "ext");
    if !matches!(fmt, "png" | "jpg" | "avif" | "webp") || out.extension().is_none_or(|e| e != fmt) {
        return Err("Modèle ou format invalide.".into());
    }
    engine::local(src)?;
    let ext = src
        .extension()
        .unwrap_or_default()
        .to_string_lossy()
        .to_ascii_lowercase();
    if !matches!(&*ext, "jpg" | "jpeg" | "png" | "webp" | "bmp" | "avif") || !src.is_file() {
        return Err("Choisis une image fixe JPG, PNG, WebP, BMP ou AVIF.".into());
    }
    let root = std::env::var_os("ProgramFiles")
        .map(PathBuf::from)
        .ok_or("Dossier Program Files introuvable.")?
        .join("Upscayl/resources");
    let bin = root.join("bin/upscayl-bin.exe");
    if !bin.is_file() {
        return Err(
            "Moteur Upscale ou modèle introuvable. Vérifie ton installation dans Program Files."
                .into(),
        );
    }
    let _slot = loop {
        if cancel.load(Ordering::Relaxed) {
            return Err("Annulé".into());
        }
        match GPU.try_lock() {
            Ok(slot) => break slot,
            Err(std::sync::TryLockError::WouldBlock) => thread::sleep(Duration::from_millis(80)),
            Err(_) => return Err("Upscale indisponible.".into()),
        }
    };
    emit(json!({"progress":0.01,"encoder":"Upscale"}));
    let dir = out.parent().ok_or("Dossier de travail absent")?;
    let input = dir.join("input.png");
    let mut ff = exe("ffmpeg");
    ff.args([
        "-nostdin",
        "-n",
        "-v",
        "error",
        "-protocol_whitelist",
        "file,pipe",
        "-format_whitelist",
        "jpeg_pipe,png_pipe,webp_pipe,bmp_pipe,mov,image2",
        "-max_pixels",
        "64000000",
        "-i",
    ])
    .arg(src)
    .args(["-map", "0:v:0", "-frames:v", "1", "-map_metadata", "-1"]);
    let mut filters = Vec::new();
    let clean = opts["noise"].as_u64().unwrap_or(0).min(100);
    let sharp = opts["sharp"].as_u64().unwrap_or(0).min(100);
    let quality = opts["quality"].as_u64().unwrap_or(92).clamp(1, 100);
    let alpha = opts["alpha"].as_bool().unwrap_or(true) && matches!(fmt, "png" | "webp");
    if let Some(rect) = v["crop"].as_array() {
        if rect.len() != 4 {
            return Err("Cadre invalide".into());
        }
        let [x, y, w, h] = std::array::from_fn(|i| rect[i].as_f64().unwrap_or(-1.));
        if x < 0. || y < 0. || w <= 0. || h <= 0. || x + w > 1.00001 || y + h > 1.00001 {
            return Err("Cadre hors limites".into());
        }
        filters.push(format!(
            "crop=round(iw*{w}):round(ih*{h}):iw*{x}:ih*{y}:exact=1"
        ));
    }
    let crop = filters.clone();
    if clean > 0 {
        filters.push(format!(
            "hqdn3d={}:{}:0:0",
            clean as f64 * 0.09,
            clean as f64 * 0.065
        ));
    }
    filters.push("format=rgb24".into());
    ff.arg("-vf")
        .arg(filters.join(","))
        .args(["-c:v", "png", "-update", "1"])
        .arg(&input);
    engine::run(ff, cancel, |_| {})?;
    let (w, h) = size(&input)?;
    let double = opts["double"].as_bool().unwrap_or(false);
    let step = scale as u32;
    let total = output_scale(w, h, step, double)?;
    let face = opts["face"].as_bool().unwrap_or(false);
    let auto = model == "auto";
    let mut mask = None;
    let mut index = 0;
    if face || auto {
        match analyze(dir, w, h, cancel, face) {
            Ok((chosen, res)) => {
                index = chosen;
                mask = res;
            }
            Err(e) if face || cancel.load(Ordering::Relaxed) => return Err(e),
            Err(_) => (), // Fall back to Standard if analysis is unavailable.
        }
    }
    let model = if auto { MODELS[index] } else { model };
    let models = library::folder(model)?;
    if !["bin", "param"]
        .iter()
        .all(|ext| models.join(format!("{model}.{ext}")).is_file())
    {
        return Err(
            "Modèle introuvable. Vérifie ton installation ou choisis un autre modèle.".into(),
        );
    }
    emit(json!({"progress":0.04,"upModel":model}));
    let passes = if double { 2 } else { 1 };
    let (ow, oh) = (w * total, h * total);
    for pass in 0..passes {
        if cancel.load(Ordering::Relaxed) {
            return Err("Annulé".into());
        }
        let source = if pass == 0 { "input.png" } else { "pass1.png" };
        let dest = if pass + 1 == passes {
            "up.png"
        } else {
            "pass1.png"
        };
        if double {
            emit(json!({"progress":0.05 + pass as f64 * 0.425,
                        "encoder":format!("Upscale {} / 2", pass+1)}));
        }
        let mut cmd = Command::new(&bin);
        cmd.creation_flags(0x08000000)
            .stdin(Stdio::null())
            .current_dir(dir)
            .args(["-i", source, "-o", dest, "-m"])
            .arg(&models)
            .args([
                "-n",
                model,
                "-s",
                &scale.to_string(),
                "-z",
                "4",
                "-f",
                "png",
                "-t",
                "192",
                "-v",
            ]);
        let mut last = 0;
        engine::run_streams(cmd, cancel, true, |line| {
            if let Some(n) = line
                .trim()
                .strip_suffix('%')
                .and_then(|s| s.replace(',', ".").parse::<f64>().ok())
            {
                let percent = (n as i32).clamp(1, 99);
                if percent > last {
                    let fraction = (pass as f64 + percent as f64 / 100.) / passes as f64;
                    emit(json!({"progress":0.05 + fraction * 0.85}));
                    last = percent;
                }
            }
        })
        .map_err(|e| {
            if e == "Annulé" {
                e
            } else {
                "Échec du traitement. Vérifie le pilote Vulkan ou essaie le modèle Lite."
                    .to_string()
            }
        })?;
        let factor = if pass == 0 { step } else { total };
        if size(&dir.join(dest)).ok() != Some((w * factor, h * factor)) {
            return Err("La résolution obtenue ne correspond pas à la taille demandée.".into());
        }
        let _ = fs::remove_file(dir.join(source));
    }
    if cancel.load(Ordering::Relaxed) {
        return Err("Annulé".into());
    }
    let keep_alpha = alpha && matches!(ext.as_str(), "png" | "webp" | "avif" | "bmp");
    // The model already wrote the final RGB PNG. Only encode again when
    // a pixel operation, transparency or conversion is actually requested.
    if fmt == "png" && sharp == 0 && mask.is_none() && !keep_alpha {
        fs::rename(dir.join("up.png"), out).map_err(err)?;
    } else {
        let mut post = exe("ffmpeg");
        post.current_dir(dir)
            .args(["-nostdin", "-v", "error", "-n", "-i", "up.png"]);
        let mut graph = String::from("[0:v]format=gbrp");
        let mut index = 1;
        if let Some(res) = mask {
            post.args([
                "-f", "rawvideo", "-pix_fmt", "gray", "-s", &res, "-i", "mask.raw",
            ]);
            index += 1;
            graph.push_str(&format!(",split[base][soft];[soft]hqdn3d=1.8:1.5:0:0,unsharp=5:5:0.82:3:3:0,format=gbrp[detail];[1:v]scale={ow}:{oh},format=gbrp[mask];[base][detail][mask]maskedmerge"));
        }
        if sharp > 0 {
            graph.push_str(&format!(",unsharp=5:5:{}:3:3:0", sharp as f64 * 0.015))
        }
        if keep_alpha {
            post.args([
                "-protocol_whitelist",
                "file,pipe",
                "-format_whitelist",
                "jpeg_pipe,png_pipe,webp_pipe,bmp_pipe,mov,image2",
                "-max_pixels",
                "64000000",
                "-i",
            ])
            .arg(src);
            let mut chain = crop;
            chain.push(format!(
                "format=rgba,alphaextract,scale={ow}:{oh}:flags=bicubic"
            ));
            graph.push_str(&format!(
                ",format=rgb24[color];[{index}:v]{}[a];[color][a]alphamerge,format=rgba",
                chain.join(",")
            ));
        }
        graph.push_str("[image]");
        post.args([
            "-filter_complex",
            &graph,
            "-map",
            "[image]",
            "-frames:v",
            "1",
            "-map_metadata",
            "-1",
        ]);
        match fmt {
            "jpg" => {
                post.args([
                    "-c:v",
                    "mjpeg",
                    "-pix_fmt",
                    "yuvj444p",
                    "-q:v",
                    &(2 + (100 - quality) * 29 / 99).to_string(),
                    "-update",
                    "1",
                ]);
            }
            "webp" => {
                post.args([
                    "-c:v",
                    "libwebp",
                    "-quality",
                    &quality.to_string(),
                    "-lossless",
                    if quality == 100 { "1" } else { "0" },
                    "-update",
                    "1",
                ]);
            }
            "avif" => {
                post.args([
                    "-c:v",
                    "libaom-av1",
                    "-cpu-used",
                    "6",
                    "-row-mt",
                    "1",
                    "-still-picture",
                    "1",
                    "-pix_fmt",
                    "yuv444p",
                    "-crf",
                    &((100 - quality) * 63 / 99).to_string(),
                ]);
            }
            _ => {
                post.args(["-c:v", "png", "-update", "1"]);
            }
        }
        post.arg(out);
        engine::run(post, cancel, |_| {})?;
    }
    if fs::metadata(out).map_err(err)?.len() == 0 {
        return Err("Image vide.".into());
    }
    for name in ["input.png", "pass1.png", "up.png", "mask.raw", "gray.raw"] {
        let _ = fs::remove_file(dir.join(name));
    }
    emit(json!({"progress":1.0}));
    Ok(())
}

fn analysis_size(w: u32, h: u32) -> (usize, usize) {
    let k = (1280.0 / w.max(h) as f64).min(1.);
    let a = ((w as f64 * k).round() as usize).max(4).next_multiple_of(4);
    let b = ((h as f64 * k).round() as usize).max(4);
    (a, b)
}

// Heuristic over the same bounded grayscale frame used for face detection.
// Conservative fallback for small, low-contrast or unidentified photographs.
fn classify(gray: &[u8], width: usize) -> usize {
    if width < 8 || gray.len() < 8 * width {
        return 0;
    }
    let mut flat = 0;
    let mut sharp = 0;
    let mut aligned = 0;
    let mut total = 0;
    for i in width..gray.len() {
        if i % width == 0 {
            continue;
        }
        let dx = gray[i].abs_diff(gray[i - 1]);
        let dy = gray[i].abs_diff(gray[i - width]);
        total += 1;
        if dx.max(dy) <= 2 {
            flat += 1;
        }
        if dx.max(dy) >= 40 {
            sharp += 1;
            if dx.min(dy) <= 4 {
                aligned += 1;
            }
        }
    }
    if flat * 100 >= total * 72 && sharp * 1000 >= total * 2 {
        2 // Digital Art: broad fields of color separated by hard edges
    } else if sharp * 100 >= total * 4 && aligned * 100 >= sharp * 65 {
        6 // Ultrasharp: strong horizontal and vertical lines
    } else {
        0 // Standard
    }
}

// WinRT activation factories and the detector stay in one MTA for the life
// of the app, instead of tearing down the apartment between batch items.
type Rect = (u32, u32, u32, u32);
struct FaceJob {
    width: usize,
    height: usize,
    pixels: Vec<u8>,
    reply: std::sync::mpsc::Sender<Result<Vec<Rect>>>,
}
fn detect(width: usize, height: usize, pixels: Vec<u8>) -> Result<Vec<Rect>> {
    use std::sync::{mpsc, OnceLock};
    static WORKER: OnceLock<Option<mpsc::Sender<FaceJob>>> = OnceLock::new();
    let worker = WORKER.get_or_init(|| {
        let (tx, rx) = mpsc::channel::<FaceJob>();
        thread::Builder::new()
            .name("grabbit-face".into())
            .spawn(move || {
                use windows::Win32::System::WinRT::{
                    RoInitialize, RoUninitialize, RO_INIT_MULTITHREADED,
                };
                if unsafe { RoInitialize(RO_INIT_MULTITHREADED) }.is_err() {
                    return;
                }
                struct Apartment;
                impl Drop for Apartment {
                    fn drop(&mut self) {
                        unsafe { RoUninitialize() }
                    }
                }
                let _apt = Apartment;
                let Ok(detector) = windows::Media::FaceAnalysis::FaceDetector::CreateAsync()
                    .and_then(|op| op.get())
                else {
                    return;
                };
                for job in rx {
                    let _ = job.reply.send(face_boxes(&detector, &job));
                }
            })
            .ok()?;
        Some(tx)
    });
    let unavailable = || "Détection des visages indisponible sur ce PC.".to_string();
    let (reply, rx) = mpsc::channel();
    worker
        .as_ref()
        .ok_or_else(unavailable)?
        .send(FaceJob {
            width,
            height,
            pixels,
            reply,
        })
        .map_err(|_| unavailable())?;
    rx.recv().map_err(|_| unavailable())?
}

fn face_boxes(
    detector: &windows::Media::FaceAnalysis::FaceDetector,
    job: &FaceJob,
) -> Result<Vec<Rect>> {
    use windows::{
        Graphics::Imaging::{BitmapPixelFormat, SoftwareBitmap},
        Storage::Streams::DataWriter,
    };
    let win = |_: windows::core::Error| "Détection des visages indisponible sur ce PC.".to_string();
    let writer = DataWriter::new().map_err(win)?;
    writer.WriteBytes(&job.pixels).map_err(win)?;
    let bitmap = SoftwareBitmap::CreateCopyFromBuffer(
        &writer.DetachBuffer().map_err(win)?,
        BitmapPixelFormat::Gray8,
        job.width as i32,
        job.height as i32,
    )
    .map_err(win)?;
    let faces = detector
        .DetectFacesAsync(&bitmap)
        .map_err(win)?
        .get()
        .map_err(win)?;
    let mut boxes = Vec::new();
    for j in 0..faces.Size().map_err(win)? {
        let r = faces.GetAt(j).map_err(win)?.FaceBox().map_err(win)?;
        boxes.push((r.X, r.Y, r.Width, r.Height));
    }
    Ok(boxes)
}

fn analyze(
    dir: &Path,
    w: u32,
    h: u32,
    cancel: &AtomicBool,
    enhance: bool,
) -> Result<(usize, Option<String>)> {
    let (a, b) = analysis_size(w, h);
    let mut ff = exe("ffmpeg");
    ff.current_dir(dir).args([
        "-nostdin",
        "-v",
        "error",
        "-n",
        "-i",
        "input.png",
        "-vf",
        &format!("scale={a}:{b},format=gray"),
        "-frames:v",
        "1",
        "-f",
        "rawvideo",
        "gray.raw",
    ]);
    engine::run(ff, cancel, |_| {})?;
    let pixels = fs::read(dir.join("gray.raw")).map_err(err)?;
    if pixels.len() != a * b {
        return Err("Aperçu incomplet.".into());
    }
    let fallback = classify(&pixels, a);
    let faces = match detect(a, b, pixels) {
        Ok(faces) => faces,
        Err(e) if enhance => return Err(e),
        Err(_) => vec![],
    };
    if faces.is_empty() {
        return Ok((fallback, None));
    }
    if !enhance {
        return Ok((3, None));
    }
    let mut mask = vec![0u8; a * b];
    for (left, top, width, height) in faces {
        let (rx, ry) = (width as f64 * 0.58, height as f64 * 0.65);
        for y in 0..b {
            let dy = (y as f64 - top as f64 - height as f64 * 0.5) / ry;
            if dy.abs() >= 1. {
                continue;
            }
            for x in 0..a {
                let dx = (x as f64 - left as f64 - width as f64 * 0.5) / rx;
                let mix = ((1. - dx * dx - dy * dy) * 2.).clamp(0., 1.);
                mask[y * a + x] = mask[y * a + x].max((255. * mix) as u8)
            }
        }
    }
    fs::write(dir.join("mask.raw"), mask).map_err(err)?;
    Ok((3, Some(format!("{a}x{b}"))))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn recommendation_preview() {
        let mut preview = json!({"width":8,"height":8,"gray":vec![120;64]});
        assert_eq!(recommend(&preview).unwrap(), MODELS[0]);
        preview["gray"][0] = json!(256);
        assert!(recommend(&preview).is_err());
        preview["gray"] = json!(vec![120; 56]);
        assert!(recommend(&preview).is_err());
        preview["width"] = json!(7);
        assert!(recommend(&preview).is_err());
        assert!(recommend(&json!({})).is_err());
    }

    #[test]
    fn auto_model_selection() {
        assert_eq!(classify(&[], 64), 0);
        assert_eq!(classify(&[120; 4096], 64), 0);
        let drawing: Vec<u8> = (0..4096)
            .map(|i| if i % 64 < 32 { 0 } else { 255 })
            .collect();
        assert_eq!(classify(&drawing, 64), 2);
        let lines: Vec<u8> = (0..4096).map(|i| if i % 4 < 2 { 0 } else { 255 }).collect();
        assert_eq!(classify(&lines, 64), 6);
    }

    #[test]
    fn double_dimensions() {
        assert_eq!(output_scale(1920, 1080, 2, true).unwrap(), 4);
        assert_eq!(output_scale(500, 500, 4, true).unwrap(), 16);
        assert!(output_scale(501, 500, 4, true).is_err());
        assert!(output_scale(1024, 100, 4, true).is_err());
        assert!(output_scale(1920, 1080, 3, true).is_err());
        assert_eq!(output_scale(1920, 1080, 3, false).unwrap(), 3);
    }

    #[test]
    #[ignore = "requires local Upscayl, Vulkan and FFmpeg"]
    fn local_upscayl() {
        let files = Files::default();
        let clip = PathBuf::from(std::env::var_os("GRABBIT_TEST_IMAGE").unwrap());
        let before = fs::read(&clip).unwrap();
        let src = register(&files, vec![clip.clone()])[0]["id"].clone();
        let cancel = AtomicBool::new(false);
        for (j, model) in MODELS.iter().enumerate() {
            let factor = 2 + j % 3;
            let v = json!({"id":900+j,"action":"render","source":src,"ext":"png","upscale":{"model":model,"scale":factor}});
            let entry = super::super::run(v, &files, &cancel, |_| {}).unwrap();
            let output = super::super::path(&files, &entry["id"]).unwrap();
            let (w, h) = size(&output).unwrap();
            println!("{model} {w}x{h}");
            assert_eq!((w, h), (156 * factor as u32, 98 * factor as u32));
        }
        for step in 2u32..=4 {
            let v = json!({"id":940+step,"action":"render","source":src,"ext":"png","upscale":{"model":MODELS[1],"scale":step,"double":true}});
            let progress = Mutex::new(Vec::new());
            let entry = super::super::run(v, &files, &cancel, |msg| {
                if let Some(p) = msg["progress"].as_f64() {
                    progress.lock().unwrap().push(p);
                }
            })
            .unwrap();
            let output = super::super::path(&files, &entry["id"]).unwrap();
            let factor = step * step;
            assert_eq!(size(&output).unwrap(), (156 * factor, 98 * factor));
            assert!(!output.with_file_name("pass1.png").exists());
            let steps = progress.into_inner().unwrap();
            assert!(steps.windows(2).all(|p| p[0] <= p[1]));
            assert_eq!(steps.last(), Some(&1.0));
            println!("Double ×{step} -> ×{factor} OK");
        }
        let v = json!({"id":910,"action":"render","source":src,"ext":"png","crop":[0.,0.,0.5,1.],"upscale":{"model":MODELS[0],"scale":2}});
        let entry = super::super::run(v, &files, &cancel, |_| {}).unwrap();
        assert_eq!(
            size(&super::super::path(&files, &entry["id"]).unwrap()).unwrap(),
            (156, 196)
        );
        for (j, ext) in ["png", "jpg", "webp", "avif"].iter().enumerate() {
            let v = json!({"id":920+j,"action":"render","source":src,"ext":ext,"upscale":{"model":MODELS[1],"scale":2,"face":true,"noise":30,"sharp":45,"quality":83,"alpha":true}});
            let entry = super::super::run(v, &files, &cancel, |_| {}).unwrap();
            let p = super::super::path(&files, &entry["id"]).unwrap();
            println!("{ext} {} bytes", fs::metadata(&p).unwrap().len());
            let mut check = exe("ffmpeg");
            check.args(["-nostdin", "-v", "error", "-i"]).arg(p).args([
                "-frames:v",
                "1",
                "-f",
                "null",
                "-",
            ]);
            engine::run(check, &cancel, |_| {}).unwrap();
        }
        if let Some(file) = std::env::var_os("GRABBIT_FACE_TEST") {
            let file = PathBuf::from(file);
            let temp = super::super::base().join("face");
            fs::create_dir(&temp).unwrap();
            let mut ff = exe("ffmpeg");
            ff.arg("-i")
                .arg(&file)
                .args(["-vf", "scale=320:320"])
                .arg(temp.join("input.png"));
            engine::run(ff, &cancel, |_| {}).unwrap();
            assert!(
                analyze(&temp, 320, 320, &cancel, true).unwrap().1.is_some(),
                "face not detected"
            );
            let photo = register(&files, vec![file])[0]["id"].clone();
            let v = json!({"id":930,"action":"render","source":photo,"ext":"png","upscale":{"model":"auto","scale":2,"face":true}});
            let portrait = AtomicBool::new(false);
            super::super::run(v, &files, &cancel, |m| {
                if m["upModel"] == MODELS[3] {
                    portrait.store(true, Ordering::Relaxed);
                }
            })
            .unwrap();
            assert!(portrait.load(Ordering::Relaxed));
            println!("face mask + enhancement OK");
        }
        assert_eq!(fs::read(&clip).unwrap(), before);
        super::super::cleanup();
    }
}

#[cfg(test)]
#[path = "upscale_bench.rs"]
mod benchmark;
