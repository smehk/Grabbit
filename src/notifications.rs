use super::{engine, err, s, Command, PathBuf, Result, V};
use windows::{
    core::{w, HSTRING, IInspectable},
    Data::Xml::Dom::XmlDocument,
    Foundation::TypedEventHandler,
    UI::Notifications::{NotificationSetting, ToastNotification, ToastNotificationManager},
    Win32::System::{
        Registry::{RegCloseKey, RegCreateKeyW, RegSetValueExW, HKEY, HKEY_CURRENT_USER, REG_SZ},
        WinRT::{RoInitialize, RoUninitialize, RO_INIT_MULTITHREADED},
    },
};

fn register() -> windows::core::Result<()> {
    static REGISTERED: std::sync::OnceLock<()> = std::sync::OnceLock::new();
    if REGISTERED.get().is_some() { return Ok(()); }
    let mut key = HKEY::default();
    let name: Vec<u8> = "Grabbit\0".encode_utf16().flat_map(u16::to_le_bytes).collect();
    unsafe {
        RegCreateKeyW(HKEY_CURRENT_USER, w!(r"Software\Classes\AppUserModelId\Grabbit.smehk"), &mut key).ok()?;
        let result = RegSetValueExW(key, w!("DisplayName"), None, REG_SZ, Some(&name));
        let _ = RegCloseKey(key);
        result.ok()?;
    }
    let _ = REGISTERED.set(());
    Ok(())
}

fn document(title: &str, body: &str) -> windows::core::Result<XmlDocument> {
    let xml = XmlDocument::new()?;
    xml.LoadXml(&HSTRING::from(r#"<toast><visual><binding template="ToastGeneric"><text/><text/></binding></visual></toast>"#))?;
    let nodes = xml.GetElementsByTagName(&HSTRING::from("text"))?;
    for (index, text) in [title, body].iter().enumerate() {
        let clean: String = text.chars().filter(|c| !c.is_control()).take(200).collect();
        let value = xml.CreateTextNode(&HSTRING::from(clean))?;
        nodes.Item(index as u32)?.AppendChild(&value)?;
    }
    Ok(xml)
}

fn show(v: &V) -> Result<V> {
    register().map_err(err)?;
    let notifier = ToastNotificationManager::CreateToastNotifierWithId(&HSTRING::from("Grabbit.smehk")).map_err(err)?;
    let status = match notifier.Setting().map_err(err)? {
        NotificationSetting::Enabled => "",
        NotificationSetting::DisabledForUser => "Les notifications sont désactivées dans Windows.",
        NotificationSetting::DisabledForApplication => "Windows bloque les notifications de Grabbit.",
        NotificationSetting::DisabledByGroupPolicy => "Les notifications sont désactivées par une stratégie Windows.",
        _ => "Les notifications ne sont pas disponibles sur ce PC.",
    };
    if s(v,"action") == "status" || !status.is_empty() {
        return Ok(V::String(status.into()));
    }
    let xml = document(s(v,"title"), s(v,"message")).map_err(err)?;
    let toast = ToastNotification::CreateToastNotification(&xml).map_err(err)?;
    let path = PathBuf::from(s(v,"path"));
    if engine::local(&path).is_ok() && path.is_file() {
        let handler = TypedEventHandler::<ToastNotification, IInspectable>::new(move |_,_| {
            if path.is_file() {
                let exe = PathBuf::from(std::env::var_os("SystemRoot").unwrap_or_default()).join("explorer.exe");
                let _ = Command::new(exe).arg("/select,").arg(&path).spawn();
            }
            Ok(())
        });
        toast.Activated(&handler).map_err(err)?;
    }
    notifier.Show(&toast).map_err(err)?;
    Ok(V::Null)
}

// Each IPC request already runs on its own worker thread.
pub(super) fn notify(v: &V) -> Result<V> {
    if s(v,"action") == "settings" {
        use windows::Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL};
        let res = unsafe { ShellExecuteW(None, w!("open"), w!("ms-settings:notifications"), None, None, SW_SHOWNORMAL) };
        return if res.0 as usize > 32 { Ok(V::Null) } else { Err("Réglages Windows indisponibles".into()) };
    }
    unsafe { RoInitialize(RO_INIT_MULTITHREADED).map_err(err)?; }
    let res = show(v);
    unsafe { RoUninitialize(); }
    res
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    #[ignore = "sends one local Windows toast if enabled by the user"]
    fn windows_toast() {
        let status = std::thread::spawn(||notify(&serde_json::json!({"title":"Grabbit","message":"Test des notifications Windows"}))).join().unwrap().unwrap();
        println!("Windows notification response: {status}");
        assert!(status.is_null() || status.is_string());
    }
    #[test]
    fn notification_text_is_literal() {
        std::thread::spawn(|| {
            unsafe { RoInitialize(RO_INIT_MULTITHREADED).unwrap() };
            let xml = document("Grabbit","<clip> & audio").unwrap().GetXml().unwrap().to_string();
            assert!(xml.contains("&lt;clip") && xml.contains("&amp; audio"));
            unsafe { RoUninitialize() };
        }).join().unwrap();
    }
}
