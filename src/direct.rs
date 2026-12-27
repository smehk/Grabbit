use super::*;
pub fn extension(u: &url::Url) -> Option<String> {
    let suffix = u.path().rsplit_once('.').map(|x| x.1).unwrap_or_default();
    let ext = if u.host_str() == Some("pbs.twimg.com") {
        u.query_pairs()
            .find(|(k, _)| k == "format")
            .map(|(_, v)| v.into_owned())
            .unwrap_or_else(|| suffix.into())
    } else {
        suffix.into()
    };
    let x = ext.to_ascii_lowercase();
    matches!(
        x.as_str(),
        "jpg" | "jpeg" | "png" | "webp" | "gif" | "avif" | "bmp"
    )
    .then_some(x)
}
fn image_type(b: &[u8]) -> Option<&'static str> {
    if b.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some("png")
    } else if b.starts_with(b"\xff\xd8\xff") {
        Some("jpg")
    } else if b.starts_with(b"GIF87a") || b.starts_with(b"GIF89a") {
        Some("gif")
    } else if b.starts_with(b"RIFF") && b.get(8..12) == Some(b"WEBP") {
        Some("webp")
    } else if b.get(4..12) == Some(b"ftypavif") {
        Some("avif")
    } else if b.starts_with(b"BM") {
        Some("bmp")
    } else {
        None
    }
}
pub fn fetch(u: &url::Url, folder: &Path, v: &V, cancel: &AtomicBool) -> Result<V> {
    let tmp = folder.join(format!(
        ".grabbit-img-{}-{}.part",
        std::process::id(),
        v["id"]
    ));
    let file = fs::File::create_new(&tmp).map_err(err)?;
    drop(file);
    let r = (|| {
        let mut current = u.clone();
        for _ in 0..6 {
            let mut c = Command::new(
                PathBuf::from(std::env::var_os("SystemRoot").unwrap()).join("System32/curl.exe"),
            );
            c.creation_flags(0x08000000)
                .stdin(Stdio::null())
                .args([
                    "-q",
                    "--proto",
                    "=https,http",
                    "--globoff",
                    "--silent",
                    "--show-error",
                    "--fail",
                    "--connect-timeout",
                    "15",
                    "--max-time",
                    "180",
                    "--max-filesize",
                    "536870912",
                    "--write-out",
                    "%{redirect_url}",
                    "--output",
                ])
                .arg(&tmp)
                .arg("--")
                .arg(current.as_str());
            let mut next = String::new();
            engine::run(c, cancel, |line| next = line)?;
            if next.is_empty() {
                break;
            }
            current = engine::source_url(&next)?;
        }
        let mut b = [0; 32];
        let n = fs::File::open(&tmp)
            .map_err(err)?
            .read(&mut b)
            .map_err(err)?;
        let ext = image_type(&b[..n]).ok_or("Le lien ne renvoie pas une image compatible.")?;
        let mut stem = s(v, "name");
        if stem.is_empty() {
            stem = u
                .path()
                .rsplit('/')
                .next()
                .unwrap_or("")
                .split('.')
                .next()
                .unwrap_or("")
        }
        let name: String = stem
            .chars()
            .filter(|c| c.is_alphanumeric() || " -_".contains(*c))
            .take(100)
            .collect();
        let name = if name.trim().is_empty() {
            "Image"
        } else {
            name.trim()
        };
        let mut dest = folder.join(format!("{name}.{ext}"));
        for i in 1..10000 {
            if !dest.exists() {
                break;
            }
            dest = folder.join(format!("{name} ({i}).{ext}"))
        }
        fs::hard_link(&tmp, &dest).map_err(err)?;
        Ok(json!(dest))
    })();
    let _ = fs::remove_file(tmp);
    r
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn images() {
        assert_eq!(
            extension(
                &url::Url::parse("https://pbs.twimg.com/media/example?format=png&name=large")
                    .unwrap()
            )
            .as_deref(),
            Some("png")
        );
        assert_eq!(image_type(b"GIF89a"), Some("gif"));
        assert_eq!(image_type(b"<html>"), None);
    }
}
