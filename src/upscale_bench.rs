use super::*;
use std::time::Instant;

// Optional offline benchmark. Never write to the sample library or a user's pictures.
#[test]
#[ignore = "needs local GPU tools, GRABBIT_SAMPLE_DIR and a fresh GRABBIT_BENCH_DIR"]
fn photo_bench() {
    let samples = PathBuf::from(std::env::var_os("GRABBIT_SAMPLE_DIR").unwrap());
    let root = PathBuf::from(std::env::var_os("GRABBIT_BENCH_DIR").unwrap());
    fs::create_dir(&root).unwrap();
    let cancel = AtomicBool::new(false);
    let quick = std::env::var_os("GRABBIT_BENCH_QUICK").is_some();
    let subset = std::env::var("GRABBIT_CASES").unwrap_or_default();
    for name in ["alpine", "portrait", "beach", "architecture", "dog", "road"] {
        if let Ok(only) = std::env::var("GRABBIT_PHOTOS") {
            if !only.split(',').any(|item| item == name) {
                continue;
            }
        }
        let src = samples.join(format!("example-{name}.jpg"));
        let orig = fs::read(&src).unwrap();
        let cases = [
            ("full", "auto", 4, false),
            ("lite", MODELS[1], 4, false),
            ("auto", "auto", 4, false),
            ("double", "auto", 2, true),
            (
                "manual",
                if name == "portrait" {
                    MODELS[0]
                } else {
                    MODELS[3]
                },
                4,
                false,
            ),
            ("fast", MODELS[1], 4, false),
        ];
        let sample = root.join(format!("{name}.jpg"));
        if !quick {
            let mut ff = exe("ffmpeg");
            ff.args(["-nostdin", "-v", "error", "-n", "-i"])
                .arg(&src)
                .args([
                    "-vf",
                    "scale=iw/4:ih/4:flags=lanczos",
                    "-frames:v",
                    "1",
                    "-q:v",
                    "2",
                    "-pix_fmt",
                    "yuvj444p",
                    "-update",
                    "1",
                ])
                .arg(&sample);
            engine::run(ff, &cancel, |_| {}).unwrap();
        }
        for (case, model, scale, twice) in cases {
            let full = matches!(case, "full" | "lite");
            if quick && !full || !subset.is_empty() && !subset.split(',').any(|item| item == case) {
                continue;
            }
            let dir = root.join(format!("{name}-{case}"));
            fs::create_dir(&dir).unwrap();
            let out = dir.join("preview.png");
            let request =
                json!({"ext":"png","upscale":{"model":model,"scale":scale,"double":twice}});
            let chosen = Mutex::new(String::new());
            let timer = Instant::now();
            let ready = Mutex::new(0);
            let last = Mutex::new(0);
            render(
                &request,
                if full { &src } else { &sample },
                &out,
                &cancel,
                &|msg| {
                    if let Some(key) = msg["upModel"].as_str() {
                        *chosen.lock().unwrap() = key.to_owned();
                        *ready.lock().unwrap() = timer.elapsed().as_millis();
                    }
                    if msg["progress"].as_f64().unwrap_or(1.) < 1. {
                        *last.lock().unwrap() = timer.elapsed().as_millis();
                    }
                },
            )
            .unwrap();
            let elapsed = timer.elapsed().as_millis();
            let (w, h) = size(&out).unwrap();
            assert_eq!(w, h);
            assert_eq!(
                w,
                (if name == "portrait" { 400 } else { 320 }) * if full { 4 } else { 1 }
            );
            println!(
                "BENCH {name} {case} {} {w} {elapsed} {} {} {}",
                chosen.into_inner().unwrap(),
                ready.into_inner().unwrap(),
                elapsed - last.into_inner().unwrap(),
                out.metadata().unwrap().len()
            );
        }
        assert_eq!(orig, fs::read(&src).unwrap());
    }
}

#[test]
#[ignore = "requires local Windows face detection"]
fn repeat_face_jobs() {
    // A batch alternates input sizes and submits jobs from different request threads.
    for index in 0..48 {
        let side = [80, 100, 320, 400][index % 4];
        let pixels = vec![120; side * side];
        let faces = thread::spawn(move || detect(side, side, pixels))
            .join()
            .unwrap()
            .unwrap();
        assert!(faces.is_empty());
    }
}
