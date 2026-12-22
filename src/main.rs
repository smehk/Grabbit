#![windows_subsystem = "windows"]
use serde_json::{json, Value as V};
use std::{
    borrow::Cow,
    collections::HashMap,
    fs,
    io::{BufRead, BufReader, Read, Seek, SeekFrom},
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::{Command, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
    thread,
    time::Duration,
};
use tao::{
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy},
    window::WindowBuilder,
};
use wry::{
    http::{Request, Response},
    WebViewBuilder, WebViewBuilderExtWindows,
};
#[cfg(feature = "smoke")]
fn trace(t: &str) {
    use std::io::Write;
    let _ = writeln!(
        fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(
                PathBuf::from(std::env::var_os("GRABBIT_TRACE_DIR").or_else(||std::env::var_os("LOCALAPPDATA")).unwrap())
                    .join("GrabbitBuild/trace.txt")
            )
            .unwrap(),
        "{}",
        t
    );
}
mod engine;
mod session;
mod instance;
mod updates;
mod modules;
use tao::platform::windows::{WindowExtWindows, WindowBuilderExtWindows, IconExtWindows};
use tao::window::Icon;
#[link(name = "comctl32")]
extern "system" {
    fn SetWindowSubclass(
        h: isize,
        cb: unsafe extern "system" fn(isize, u32, usize, isize, usize, usize) -> isize,
        id: usize,
        data: usize,
    ) -> i32;
    fn DefSubclassProc(h: isize, msg: u32, w: usize, l: isize) -> isize;
}
// Tao reserves invisible resize margins even on fixed borderless windows.
unsafe extern "system" fn client_frame(
    h: isize,
    msg: u32,
    w: usize,
    l: isize,
    _: usize,
    _: usize,
) -> isize {
    if msg == 0x0083 {
        return 0;
    }
    DefSubclassProc(h, msg, w, l)
}
#[link(name = "user32")]
extern "system" {
    fn GetWindowLongW(h: isize, index: i32) -> i32;
    fn SetWindowLongW(h: isize, index: i32, value: i32) -> i32;
    fn SetWindowPos(h: isize, after: isize, x: i32, y: i32, w: i32, height: i32, flags: u32)
        -> i32;
}
type Proxy = EventLoopProxy<String>;
type Files = Arc<Mutex<Vec<PathBuf>>>;
type Jobs = Arc<Mutex<HashMap<u64, Arc<AtomicBool>>>>;
type Result<T> = std::result::Result<T, String>;
fn err(e: impl ToString) -> String {
    e.to_string()
}
fn s<'a>(v: &'a V, key: &str) -> &'a str {
    v[key].as_str().unwrap_or("")
}
fn root() -> PathBuf {
    std::env::current_exe()
        .unwrap()
        .parent()
        .unwrap()
        .to_owned()
}
fn tools() -> PathBuf {
    root().join("tools")
}
fn exe(name: &str) -> Command {
    let mut c = Command::new(tools().join(format!("{name}.exe")));
    c.creation_flags(0x08000000).stdin(Stdio::null());
    c
}
fn register(files: &Files, paths: Vec<PathBuf>) -> V {
    let mut f = files.lock().unwrap();
    V::Array(paths.into_iter().filter(|p|engine::local(p).is_ok() && p.is_file()).map(|p|{
 let id=f.len();let info=json!({"id":id,"name":p.file_name().unwrap().to_string_lossy(),"size":p.metadata().map(|x|x.len()).unwrap_or(0),"url":format!("/media/{id}")});
 f.push(p);info}).collect())
}
fn serve(r: Request<Vec<u8>>, files: &Files) -> Option<Response<Cow<'static, [u8]>>> {
    let path = r.uri().path();
    #[cfg(feature = "smoke")]
    trace(path);
    let (p, media) = if let Some(n) = path.strip_prefix("/media/") {
        (
            files.lock().ok()?.get(n.parse::<usize>().ok()?)?.clone(),
            true,
        )
    } else {
        let name = if path == "/" {
            "robot.html"
        } else {
            path.strip_prefix('/')?
        };
        if !name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'.' || b == b'-')
        {
            return None;
        }
        (root().join("app").join(name), false)
    };
    let ext = p.extension()?.to_str()?.to_ascii_lowercase();
    let mime = match ext.as_str() {
        "html" if !media => "text/html; charset=utf-8",
        "js" if !media => "text/javascript; charset=utf-8",
        "css" if !media => "text/css",
        "mp4" | "m4v" | "mov" => "video/mp4",
        "webm" | "mkv" => "video/webm",
        "mp3" => "audio/mpeg",
        "wav" => "audio/wav",
        "m4a" => "audio/mp4",
        "flac" => "audio/flac",
        "ogg" | "opus" => "audio/ogg",
        "gif" => "image/gif",
        "svg" if !media => "image/svg+xml",
        "png" | "apng" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "avif" => "image/avif",
        "bmp" => "image/bmp",
        _ => return None,
    };
    let mut resp=Response::builder().header("Content-Type",mime).header("Cache-Control","no-store").header("X-Content-Type-Options","nosniff").header("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    if !media {
        let name = p.file_name()?.to_str()?;
        let bytes: &'static [u8] = include!(concat!(env!("OUT_DIR"), "/embedded.rs"));
        return resp.header("Content-Length",bytes.len()).body(Cow::Borrowed(if r.method()=="HEAD" { &bytes[..0] } else { bytes })).ok();
    }
    let mut file = fs::File::open(p).ok()?;
    let len = file.metadata().ok()?.len();
    let mut amount = len;
    if media {
        resp = resp.header("Accept-Ranges", "bytes");
        if let Some(range) = r.headers().get("range") {
            let (x, y) = range
                .to_str()
                .ok()?
                .strip_prefix("bytes=")?
                .split_once('-')?;
            let start = x.parse::<u64>().ok()?;
            let end = y
                .parse::<u64>()
                .unwrap_or(len)
                .min(len.checked_sub(1)?)
                .min(start.saturating_add(4194303));
            if start > end {
                return None;
            }
            file.seek(SeekFrom::Start(start)).ok()?;
            amount = end - start + 1;
            resp = resp
                .status(206)
                .header("Content-Range", format!("bytes {start}-{end}/{len}"));
        } else if len > 134217728 && r.method() != "HEAD" {
            return None;
        }
    }
    let mut bytes = Vec::new();
    if r.method() != "HEAD" {
        file.take(amount).read_to_end(&mut bytes).ok()?;
    }
    resp.header("Content-Length", amount)
        .body(Cow::Owned(bytes))
        .ok()
}
fn dispatch(v: V, files: Files, jobs: Jobs, proxy: Proxy) {
    #[cfg(feature = "smoke")]
    trace(&v.to_string());
    if matches!(s(&v, "cmd"), "minimize" | "close" | "drag") {
        let _ = proxy.send_event(s(&v, "cmd").to_string());
        return;
    }
    let id = v["id"].as_u64().unwrap_or_default();
    if v["cmd"] == "cancel" {
        if let Some(flag) = jobs.lock().unwrap().get(&id) {
            flag.store(true, Ordering::SeqCst)
        }
        return;
    }
    let cancel = Arc::new(AtomicBool::new(false));
    {
        let mut pending = jobs.lock().unwrap();
        if pending.contains_key(&id) || pending.len() >= 64 {
            let data = json!({"id":id,"error":"Trop de demandes simultanées."});
            let _ = proxy.send_event(format!("window.receive({data})"));
            return;
        }
        pending.insert(id, cancel.clone());
    }
    thread::spawn(move || {
        let send = |data: V| {
            let _ = proxy.send_event(format!("window.receive({data})"));
        };
        let res: Result<V> = match s(&v, "cmd") {
            #[cfg(feature = "smoke")]
            "test_dir" => Ok(json!(root())),
            #[cfg(feature = "smoke")]
            "fixture" => Ok(register(
                &files,
                vec![root().join("fixture.mp4"), root().join("voice-test.wav")],
            )),
            #[cfg(feature = "smoke")]
            "report" => std::process::exit(0),
            "module" => modules::run(&v,&cancel,|event|send(json!({"id":id,"event":event}))),
            "configuration" => Ok(updates::configuration()),
            "update" => updates::run(s(&v,"action")),
            "open" => Ok(register(
                &files,
                rfd::FileDialog::new().pick_files().unwrap_or_default(),
            )),
            "folder" => Ok(json!(rfd::FileDialog::new().pick_folder())),
            "save" => Ok(json!(rfd::FileDialog::new()
                .set_file_name(s(&v, "name"))
                .save_file())),
            "reveal" => {
                let p = PathBuf::from(s(&v, "path"));
                if engine::local(&p).is_ok() && p.is_file() {
                    let _ = Command::new(PathBuf::from(std::env::var_os("SystemRoot").unwrap()).join("explorer.exe")).arg("/select,").arg(p).spawn();
                }
                Ok(V::Null)
            }
            "session" => session::run(v.clone(),&files,&cancel,|msg|send(json!({"id":id,"event":msg}))),
            "run" => { let _media=modules::MEDIA.read().unwrap(); engine::execute(&v, &files, &cancel, |msg| {
                send(json!({"id":id,"event":msg}))
            }).inspect(|out|{
                if v["url"].is_string() {
                    if let Some(p)=out.as_str(){
                        let media=register(&files,vec![PathBuf::from(p)]);
                        if !media[0].is_null(){send(json!({"id":id,"event":{"media":media[0]}}));}
                    }
                }
            }) },
            _ => Err("Action inconnue".into()),
        };
        jobs.lock().unwrap().remove(&id);
        send(match res {
            Ok(value) => json!({"id":id,"value":value}),
            Err(error) => json!({"id":id,"error":error}),
        });
    });
}
fn main() {
    #[cfg(feature = "smoke")]
    trace("startup");
    let Some(event) = instance::acquire() else { return };
    let event_loop = EventLoopBuilder::<String>::with_user_event().build();
    instance::listen(event, event_loop.create_proxy());
    let mut size = tao::dpi::LogicalSize::new(1220_f64, 820_f64);
    if let Some(m) = event_loop.primary_monitor() {
        let area = m.size().to_logical::<f64>(m.scale_factor());
        size.width = size.width.min(area.width - 32.);
        size.height = size.height.min(area.height - 90.);
    }
    // Explorer uses the first resource. Both window sizes show the hands.
    let icon = |n| Icon::from_resource(2, Some(tao::dpi::PhysicalSize::new(n,n))).expect("Icône Grabbit");
    let win = WindowBuilder::new()
        .with_window_icon(Some(icon(32)))
        .with_taskbar_icon(Some(icon(64)))
        .with_title("Grabbit")
        .with_inner_size(size)
        .with_background_color((0, 0, 0, 255))
        .with_decorations(false)
        .with_resizable(false)
        .with_maximizable(false)
        .with_min_inner_size(size)
        .with_max_inner_size(size)
        .build(&event_loop)
        .unwrap();
    // Retirer le cadre non client de Windows, y compris la bordure invisible de redimensionnement.
    unsafe {
        let h = win.hwnd();
        SetWindowSubclass(h, client_frame, 1, 0);
        SetWindowLongW(h, -16, (GetWindowLongW(h, -16) & !0x00c50000) | i32::MIN);
        SetWindowLongW(h, -20, GetWindowLongW(h, -20) & !0x00000300);
        let pixels = size.to_physical::<i32>(win.scale_factor());
        SetWindowPos(h, 0, 0, 0, pixels.width, pixels.height, 0x36);
    }
    let files: Files = Default::default();
    let jobs: Jobs = Default::default();
    let (f, g, h, j, proxy, dropper) = (
        files.clone(),
        files.clone(),
        files.clone(),
        jobs.clone(),
        event_loop.create_proxy(),
        event_loop.create_proxy(),
    );
    let mut context = wry::WebContext::new(Some(
        PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap())
            .join("Grabbit")
            .join("Interface"),
    ));
    let builder = WebViewBuilder::new_with_web_context(&mut context);
    #[cfg(feature = "smoke")]
    let builder = builder
        .with_initialization_script(if option_env!("GRABBIT_STUDIO_TEST").is_some() {
            include_str!("studio-test.js")
        } else { include_str!("smoke.js") })
        .with_on_page_load_handler(|_, u| trace(&u));
    let web=builder
 .with_additional_browser_args("--disable-background-networking --disable-component-update --disable-sync --no-first-run --disable-breakpad")
 .with_custom_protocol("grabbit".into(),move|_,r|serve(r,&f).unwrap_or_else(||Response::builder().status(404).body(Cow::Owned(Vec::new())).unwrap()))
 .with_navigation_handler(|u|{
    #[cfg(feature = "smoke")]
    trace(&format!("navigation {u}"));
    matches!(u.as_str(),"http://grabbit.localhost/"|"grabbit://localhost/")
 })
 .with_new_window_req_handler(|_,_|wry::NewWindowResponse::Deny)
 .with_drag_drop_handler(move|ev|{if let wry::DragDropEvent::Drop{paths,..}=ev{
 let info=register(&h,paths);let _=dropper.send_event(format!("window.nativeDrop({info})"));return true}false})
 .with_ipc_handler(move|r|{
     if r.body().len() <= 1024*1024 {
         if let Ok(v)=serde_json::from_str(r.body()){dispatch(v,g.clone(),j.clone(),proxy.clone())}
     }
 })
 .with_url("grabbit://localhost/").build(&win).unwrap();
    event_loop.run(move |ev, _, cf| {
        *cf = ControlFlow::Wait;
        match ev {
            Event::UserEvent(ref js) if js == "restore" => {
                win.set_minimized(false);
                win.set_focus();
            }
            Event::UserEvent(ref js) if js == "drag" => {
                let _ = win.drag_window();
            }
            Event::UserEvent(ref js) if js == "minimize" => win.set_minimized(true),
            Event::UserEvent(ref js) if js != "close" => {
                let _ = web.evaluate_script(js);
            }
            Event::UserEvent(_)
            | Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                if jobs.lock().unwrap().is_empty() {
                    updates::on_exit();
                }
                for flag in jobs.lock().unwrap().values() {
                    flag.store(true, Ordering::SeqCst)
                }
                for _ in 0..40 { if jobs.lock().unwrap().is_empty(){break} thread::sleep(Duration::from_millis(50)); }
                session::cleanup();
                *cf = ControlFlow::Exit
            }
            _ => {}
        }
    });
}
