//! Read only the movie headers of ordinary, local MP4 recordings.
//! Unfamiliar layouts are left to FFprobe. Never follow external data references.
use super::*;
use crate::engine::run;
fn u32_at(b: &[u8], p: usize) -> Option<u32> {
    Some(u32::from_be_bytes(b.get(p..p + 4)?.try_into().ok()?))
}
fn u64_at(b: &[u8], p: usize) -> Option<u64> {
    Some(u64::from_be_bytes(b.get(p..p + 8)?.try_into().ok()?))
}
fn word(b: &[u8], p: usize) -> Option<u16> {
    Some(u16::from_be_bytes(b.get(p..p + 2)?.try_into().ok()?))
}

fn boxes(mut data: &[u8]) -> Option<Vec<(&[u8], &[u8])>> {
    let mut items = vec![];
    while !data.is_empty() {
        let n = u32_at(data, 0)? as usize;
        if n < 8 || items.len() >= 128 {
            return None;
        }
        items.push((data.get(4..8)?, data.get(8..n)?));
        data = &data[n..];
    }
    Some(items)
}
fn child<'a>(data: &'a [u8], kind: &[u8]) -> Option<&'a [u8]> {
    boxes(data)?
        .into_iter()
        .find(|(k, _)| *k == kind)
        .map(|(_, v)| v)
}
fn timing(header: &[u8]) -> Option<(u32, u64)> {
    let (scale, ticks) = match header.first()? {
        0 => (u32_at(header, 12)?, u32_at(header, 16)? as u64),
        1 => (u32_at(header, 20)?, u64_at(header, 24)?),
        _ => return None,
    };
    (scale > 0 && ticks > 0 && ticks <= scale as u64 * 86400 * 31).then_some((scale, ticks))
}
fn movie(path: &Path) -> Option<(u64, Vec<u8>)> {
    let mut file = fs::File::open(path).ok()?;
    let size = file.metadata().ok()?.len();
    let mut at = 0;
    for _ in 0..128 {
        let mut header = [0; 16];
        file.seek(SeekFrom::Start(at)).ok()?;
        file.read_exact(&mut header).ok()?;
        let (n, skip) = match u32_at(&header, 0)? {
            1 => (u64_at(&header, 8)?, 16),
            n => (n as u64, 8),
        };
        if n < skip || n > size - at {
            return None;
        }
        match &header[4..8] {
            b"moov" if n - skip <= 8 * 1024 * 1024 => {
                let mut data = vec![0; (n - skip) as usize];
                file.seek(SeekFrom::Start(at + skip)).ok()?;
                file.read_exact(&mut data).ok()?;
                return Some((size, data));
            }
            b"ftyp" | b"mdat" | b"free" | b"wide" | b"skip" => (),
            _ => return None,
        }
        at += n;
    }
    None
}
pub fn inspect(path: &Path) -> Option<V> {
    if !path.extension()?.to_str()?.eq_ignore_ascii_case("mp4") {
        return None;
    }
    let (size, data) = movie(path)?;
    let (scale, ticks) = timing(child(&data, b"mvhd")?)?;
    let duration = ticks as f64 / scale as f64;
    let mut streams = vec![];
    let mut video = false;
    for (kind, trak) in boxes(&data)? {
        if kind == b"mvex" {
            return None;
        }
        if kind != b"trak" {
            continue;
        }
        let mdia = child(trak, b"mdia")?;
        let handler = child(mdia, b"hdlr")?.get(8..12)?;
        let stbl = child(child(mdia, b"minf")?, b"stbl")?;
        let stsd = child(stbl, b"stsd")?;
        if u32_at(stsd, 4)? != 1 {
            return None;
        }
        let entries = boxes(stsd.get(8..)?)?;
        let &(code, desc) = entries.first()?;
        if entries.len() != 1 || word(desc, 6)? != 1 {
            return None;
        }
        match handler {
            b"vide" if !video => {
                video = true;
                let codec = match code {
                    b"avc1" => "h264",
                    b"hvc1" | b"hev1" => "hevc",
                    b"av01" => "av1",
                    _ => return None,
                };
                let (hz, time) = timing(child(mdia, b"mdhd")?)?;
                let frames = u32_at(child(stbl, b"stsz")?, 8)?;
                let (w, h) = (word(desc, 24)?, word(desc, 26)?);
                if frames == 0 || w == 0 || h == 0 {
                    return None;
                }
                let rate = format!("{}/{}", frames as u64 * hz as u64, time);
                streams.push(json!({"codec_type":"video","codec_name":codec,"width":w,"height":h,"avg_frame_rate":rate}));
            }
            b"soun" if code == b"mp4a" => streams.push(json!({"codec_type":"audio"})),
            _ => return None,
        }
    }
    video.then(||json!({"streams":streams,"format":{"duration":duration.to_string(),"bit_rate":(size as f64*8./duration) as u64},"quick":true}))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_truncated_or_invalid_boxes() {
        assert!(boxes(&[0; 12]).is_none());
        assert!(boxes(&[0, 0, 0, 9, 0, 0, 0, 0]).is_none());
        assert!(timing(&[0; 32]).is_none());
        assert_eq!(
            child(b"\x00\x00\x00\x0cnameabcd", b"name"),
            Some(&b"abcd"[..])
        );
    }
}

// Stream copy is deliberately conservative. Never snap a cut to a nearby keyframe.
// Use the normal frame-accurate filters for mixed edits, B-frame end cuts or unusual timestamps.
pub fn copy_clip(
    src: &Path,
    out: &Path,
    v: &V,
    spans: &[(f64, f64)],
    duration: f64,
    cancel: &AtomicBool,
) -> bool {
    if spans.len() != 1
        || duration <= 0.
        || v["smart"] != true
        || v["trim"] != true
        || engine::num(v, "size", 0.) > 0.
        || !v["crop"].is_null()
        || s(v, "ratio").contains(':')
        || v["reduce"] == true
        || v["gif"] == true
        || !out.extension().is_some_and(|e| e == "mp4")
        || !src
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("mp4"))
        || !tools().join("ffprobe.exe").is_file()
    {
        return false;
    }
    let (a, b) = spans[0];
    let trimmed = a > 0. || b < duration;
    let mut mute = vec![];
    for e in v["edits"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|e| e["type"] == "mute")
    {
        if trimmed {
            return false;
        }
        mute.push(format!(
            "volume=0:enable='between(t,{},{})'",
            engine::num(e, "a", 0.),
            engine::num(e, "b", 0.)
        ));
    }
    if !trimmed && mute.is_empty() {
        return false;
    }
    let probe = |p: &Path, at: Option<f64>| -> Option<V> {
        let mut cmd = exe("ffprobe");
        cmd.args([
            "-v",
            "error",
            "-protocol_whitelist",
            "file,pipe",
            "-of",
            "json",
        ]);
        if let Some(t) = at {
            cmd.args([
                "-select_streams",
                "v:0",
                "-read_intervals",
                &format!("{t}%+#1"),
                "-show_entries",
                "packet=pts_time,flags",
            ]);
        } else {
            cmd.args([
                "-show_entries",
                "format=duration:stream=codec_type,codec_name,has_b_frames,start_time,duration",
            ]);
        }
        cmd.arg(p);
        let mut output = String::new();
        run(cmd, cancel, |line| output.push_str(&line)).ok()?;
        serde_json::from_str(&output).ok()
    };
    let Some(info) = probe(src, None) else {
        return false;
    };
    let Some(streams) = info["streams"].as_array() else {
        return false;
    };
    let video = streams.iter().find(|x| x["codec_type"] == "video");
    let Some(vid) = video else { return false };
    let audio = streams
        .iter()
        .filter(|x| x["codec_type"] == "audio" && x["codec_name"] == "aac")
        .count();
    if vid["codec_name"] != "h264"
        || audio > 1
        || streams.len() != 1 + audio
        || streams.iter().any(|x| {
            s(x, "start_time")
                .parse::<f64>()
                .map_or(true, |n| n.abs() > 0.001)
        })
        || (b < duration && vid["has_b_frames"] != 0)
    {
        return false;
    }
    if a > 0. {
        let Some(first) = probe(src, Some(a)) else {
            return false;
        };
        let pkt = &first["packets"][0];
        if !s(pkt, "flags").contains('K')
            || !s(pkt, "pts_time")
                .parse::<f64>()
                .is_ok_and(|t| (t - a).abs() < 0.00001)
        {
            return false;
        }
    }
    let mut c = exe("ffmpeg");
    c.args([
        "-v",
        "error",
        "-xerror",
        "-nostdin",
        "-n",
        "-protocol_whitelist",
        "file,pipe",
    ]);
    if a > 0. {
        c.args(["-ss", &a.to_string()]);
    }
    c.arg("-i").arg(src);
    if b < duration {
        c.args(["-t", &(b - a).to_string()]);
    }
    c.args(["-map", "0:v:0", "-c:v", "copy"]);
    if audio == 1 && v["silent"] != true {
        c.args(["-map", "0:a:0"]);
        if mute.is_empty() {
            c.args(["-c:a", "copy"]);
        } else {
            c.args(["-af", &mute.join(","), "-c:a", "aac", "-b:a", "160k"]);
        }
    }
    if v["metadata"] == false {
        c.args(["-map_metadata", "-1"]);
    }
    c.arg(out);
    if run(c, cancel, |_| {}).is_err() {
        return false;
    }
    let Some(check) = probe(out, None) else {
        return false;
    };
    let Some(result) = check["streams"].as_array() else {
        return false;
    };
    let expected = 1 + if v["silent"] == true { 0 } else { audio };
    result.len() == expected
        && result[0]["codec_name"] == "h264"
        && result.iter().all(|x| {
            s(x, "duration")
                .parse::<f64>()
                .is_ok_and(|t| (t - (b - a)).abs() < 0.045)
                && s(x, "start_time")
                    .parse::<f64>()
                    .is_ok_and(|t| t.abs() < 0.002)
        })
}
