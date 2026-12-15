use super::Proxy;
use std::thread;

#[link(name = "kernel32")]
extern "system" {
    fn CreateEventW(attr: isize, manual: i32, initial: i32, name: *const u16) -> isize;
    fn GetLastError() -> u32;
    fn SetEvent(handle: isize) -> i32;
    fn CloseHandle(handle: isize) -> i32;
    fn WaitForSingleObject(handle: isize, timeout: u32) -> u32;
}

// Un événement auto-réinitialisé par session. Windows ferme le dernier handle à la sortie.
pub fn acquire() -> Option<isize> {
    let name = if cfg!(feature = "smoke") {
        r"Local\Grabbit.Test.94d7c084"
    } else {
        r"Local\Grabbit.Main.94d7c084"
    };
    let wide: Vec<u16> = name.encode_utf16().chain([0]).collect();
    unsafe {
        let event = CreateEventW(0, 0, 0, wide.as_ptr());
        if event == 0 {
            return None;
        }
        if GetLastError() == 183 {
            SetEvent(event);
            CloseHandle(event);
            return None;
        }
        Some(event)
    }
}

pub fn listen(event: isize, proxy: Proxy) {
    thread::spawn(move || unsafe {
        while WaitForSingleObject(event, u32::MAX) == 0 {
            if proxy.send_event("restore".into()).is_err() {
                break;
            }
        }
        CloseHandle(event);
    });
}
