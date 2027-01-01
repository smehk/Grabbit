use super::*;
fn base_dir() -> Result<PathBuf> {
    let root = PathBuf::from(std::env::var_os("LOCALAPPDATA").ok_or("AppData")?)
        .join("Grabbit/UpscaleModels");
    engine::local(&root)?;
    Ok(root)
}
fn valid_id(id: &str) -> bool {
    id.strip_prefix("custom-")
        .is_some_and(|n| n.len() == 19 && n.bytes().all(|c| c.is_ascii_digit()))
}
pub(super) fn folder(id: &str) -> Result<PathBuf> {
    if MODELS.contains(&id) {
        return Ok(
            PathBuf::from(std::env::var_os("ProgramFiles").ok_or("Program Files")?)
                .join("Upscayl/resources/models"),
        );
    }
    if !valid_id(id) {
        return Err("Modèle absent.".into());
    }
    Ok(base_dir()?.join(id).join("models"))
}
fn install(src: &Path) -> Result<()> {
    engine::local(src)?;
    let bin = src.with_extension("bin");
    if !src
        .extension()
        .is_some_and(|e| e.eq_ignore_ascii_case("param"))
        || !src
            .symlink_metadata()
            .is_ok_and(|f| f.is_file() && f.len() < 4_000_000)
        || !bin
            .symlink_metadata()
            .is_ok_and(|f| f.is_file() && (512..=536870912).contains(&f.len()))
    {
        return Err("Choisis une paire NCNN ×4 .param et .bin de même nom.".into());
    }
    let data = fs::read_to_string(src).map_err(err)?;
    let mut lines = data.lines();
    let header = lines.next().unwrap_or("").trim();
    let counts: Vec<_> = lines
        .next()
        .unwrap_or("")
        .split_whitespace()
        .filter_map(|t| t.parse::<usize>().ok())
        .collect();
    let layers: Vec<_> = lines.filter(|l| !l.trim().is_empty()).collect();
    if header != "7767517"
        || counts.len() != 2
        || counts[0] != layers.len()
        || !(2..=20000).contains(&layers.len())
        || counts[1] > 100000
        || !layers[0].starts_with("Input")
        || !layers[0].split_whitespace().any(|s| s == "data")
        || !layers
            .iter()
            .any(|l| l.split_whitespace().any(|s| s == "output"))
    {
        return Err("Modèle NCNN incompatible. Entrée data et sortie output requises.".into());
    }
    let id = format!(
        "custom-{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_err(err)?
            .as_nanos()
    );
    let dir = folder(&id)?;
    fs::create_dir_all(base_dir()?).map_err(err)?;
    fs::create_dir(dir.parent().unwrap()).map_err(err)?;
    fs::create_dir(&dir).map_err(err)?;
    let result = (|| {
        fs::write(dir.join(format!("{id}.param")), data).map_err(err)?;
        fs::copy(&bin, dir.join(format!("{id}.bin"))).map_err(err)?;
        fs::write(
            dir.join("name.txt"),
            src.file_stem().unwrap().to_string_lossy().as_bytes(),
        )
        .map_err(err)
    })();
    if result.is_err() {
        let _ = fs::remove_dir_all(dir);
    }
    result
}
fn entries() -> Result<V> {
    let mut list = vec![];
    if let Ok(dir) = fs::read_dir(base_dir()?) {
        for e in dir.flatten() {
            let id = e.file_name().to_string_lossy().into_owned();
            if !valid_id(&id) || !e.file_type().is_ok_and(|t| t.is_dir()) {
                continue;
            }
            if let Ok(title) = fs::read_to_string(e.path().join("models/name.txt")) {
                list.push(json!({"id":id,"name":title}))
            }
        }
    }
    list.sort_by_key(|v| s(v, "name").to_lowercase());
    Ok(json!(list))
}
pub(super) fn manage(v: &V, files: &Files) -> Result<V> {
    match s(v, "action") {
        "upFolder" => {
            let Some(dir) = rfd::FileDialog::new().pick_folder() else {
                return Ok(json!([]));
            };
            engine::local(&dir)?;
            let mut paths = vec![];
            for f in fs::read_dir(dir).map_err(err)?.flatten() {
                let p = f.path();
                if f.file_type().is_ok_and(|t| t.is_file())
                    && p.extension().is_some_and(|ext| {
                        matches!(
                            ext.to_string_lossy().to_ascii_lowercase().as_str(),
                            "png" | "jpg" | "jpeg" | "webp" | "avif" | "bmp"
                        )
                    })
                {
                    paths.push(p)
                }
            }
            paths.sort();
            if paths.is_empty() {
                return Err("Aucune image compatible dans ce dossier.".into());
            }
            Ok(register(files, paths))
        }
        "upParent" => {
            let p = path(files, &v["source"])?;
            engine::local(&p)?;
            if p.starts_with(super::super::base()) {
                return Err("Choisis un dossier pour cette image temporaire.".into());
            }
            Ok(json!(p.parent()))
        }
        "upModels" => entries(),
        "upImport" => {
            if let Some(p) = rfd::FileDialog::new()
                .add_filter("NCNN ×4", &["param"])
                .pick_file()
            {
                install(&p)?
            }
            entries()
        }
        "upRemove" => {
            let _guard = GPU.try_lock().map_err(|_| "Upscale en cours.")?;
            let id = s(v, "model");
            if !valid_id(id) {
                return Err("Modèle protégé.".into());
            }
            let dir = folder(id)?;
            if !dir.symlink_metadata().is_ok_and(|m| m.is_dir()) {
                return Err("Modèle absent.".into());
            }
            for f in [
                format!("{id}.bin"),
                format!("{id}.param"),
                "name.txt".to_owned(),
            ] {
                fs::remove_file(dir.join(f)).map_err(err)?
            }
            fs::remove_dir(&dir).map_err(err)?;
            fs::remove_dir(dir.parent().unwrap()).map_err(err)?;
            entries()
        }
        _ => Err("Action inconnue.".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn reject_other_paths() {
        for id in [
            "",
            "..",
            "custom-../foo",
            "custom-0123456789123456789.exe",
            "custom-012345678912345678/",
        ] {
            assert!(folder(id).is_err());
        }
    }
    #[test]
    #[ignore = "requires installed Upscayl, FFmpeg and a temporary local app data root"]
    fn local_upscayl_import_alpha() {
        assert!(base_dir()
            .unwrap()
            .parent()
            .unwrap()
            .parent()
            .unwrap()
            .ends_with("grabbit-model-test"));
        let original = folder(MODELS[1])
            .unwrap()
            .join(format!("{}.param", MODELS[1]));
        install(&original).unwrap();
        let installed = entries().unwrap();
        let id = s(&installed[0], "id");
        assert!(valid_id(id));
        let dir = base_dir().unwrap();
        let source = dir.join("transparent.png");
        let cancel = AtomicBool::new(false);
        let mut ff = exe("ffmpeg");
        ff.args([
            "-nostdin",
            "-n",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            "color=c=red@0.4:size=100x80,format=rgba",
            "-frames:v",
            "1",
            "-update",
            "1",
        ])
        .arg(&source);
        engine::run(ff, &cancel, |_| {}).unwrap();
        let files = Files::default();
        let src = register(&files, vec![source])[0]["id"].clone();
        for (j, ext) in ["png", "webp"].iter().enumerate() {
            let v = json!({"id":940+j,"action":"render","source":src,"ext":ext,"upscale":{"scale":2,"alpha":true,"sharp":10,"noise":20,"model":id}});
            let entry = super::super::super::run(v, &files, &cancel, |_| {}).unwrap();
            let p = super::super::super::path(&files, &entry["id"]).unwrap();
            let mut check = exe("ffmpeg");
            let raw = dir.join(format!("alpha{j}.raw"));
            check
                .args(["-nostdin", "-v", "error", "-i"])
                .arg(p)
                .args(["-vf", "alphaextract", "-frames:v", "1", "-f", "rawvideo"])
                .arg(&raw);
            engine::run(check, &cancel, |_| {}).unwrap();
            let values = fs::read(raw).unwrap();
            assert_eq!(values.len(), 200 * 160);
            assert!(values.iter().all(|x| (100..=104).contains(x)));
            println!("{ext} transparency OK")
        }
        let remaining = manage(&json!({"action":"upRemove","model":id}), &files).unwrap();
        assert_eq!(remaining, json!([]));
        assert!(original.is_file());
        super::super::super::cleanup();
    }
}
