use std::{env, fs, path::PathBuf, process::Command};

fn main() {
    for path in ["app", "assets"] {
        println!("cargo:rerun-if-changed={path}");
    }
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap());
    let res = out.join("grabbit.o");
    let status = Command::new("windres")
        .args(["-i", "assets/windows.rc", "-O", "coff", "-o"])
        .arg(&res)
        .status().expect("MinGW windres absent du PATH");
    assert!(status.success(), "Ressources Windows non compilées");
    println!("cargo:rustc-link-arg={}", res.display());

    let mut table = String::from("match name {\n");
    let mut files = fs::read_dir("app").unwrap().map(|x| x.unwrap().path()).collect::<Vec<_>>();
    files.push("assets/grabbit.png".into());
    files.sort();
    for file in files {
        match file.extension().and_then(|e| e.to_str()) {
            Some("html" | "css" | "js" | "png" | "jpg" | "svg") => (),
            _ => continue,
        }
        let name = file.file_name().unwrap().to_str().unwrap();
        table.push_str(&format!("{name:?} => include_bytes!({:?}).as_slice(),\n", file.canonicalize().unwrap()));
    }
    table.push_str("_ => return None,\n}");
    fs::write(out.join("embedded.rs"), table).unwrap();
}
