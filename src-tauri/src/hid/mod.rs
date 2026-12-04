//! Stadia Controller HID Device Manager.
//!
//! Discovers Google Stadia controllers over both USB-C and Bluetooth Low Energy,
//! handles hot-plug reconnects cleanly, reads input reports on a dedicated low-latency
//! polling thread, and writes rumble output reports back to the hardware.

pub mod parser;
pub mod rumble;

use hidapi::{BusType, HidApi, HidDevice};
use parser::{parse_stadia_report, ConnectionMode, RawControllerState, STADIA_PID, STADIA_VID};
use rumble::build_rumble_report;

/// Holds an active handle to a connected Stadia controller and its transport type.
pub struct StadiaDevice {
    device: HidDevice,
    mode: ConnectionMode,
}

impl StadiaDevice {
    /// Attempts to discover and open the first connected Google Stadia controller
    /// (USB-C or Bluetooth BLE).
    ///
    /// # Arguments
    /// * `api` - Initialized `HidApi` context.
    ///
    /// # Returns
    /// `Ok(Some(StadiaDevice))` if found and opened, `Ok(None)` if no Stadia controller
    /// is currently attached, or `Err(String)` on fatal HID enumeration error.
    pub fn open_first(api: &mut HidApi) -> Result<Option<Self>, String> {
        api.refresh_devices()
            .map_err(|e| format!("HID refresh failed: {e}"))?;

        for info in api.device_list() {
            if info.vendor_id() == STADIA_VID && info.product_id() == STADIA_PID {
                // Determine whether the device is connected via USB or Bluetooth.
                let mode = match info.bus_type() {
                    BusType::Bluetooth => ConnectionMode::Bluetooth,
                    _ => ConnectionMode::Usb,
                };

                // Open by OS-specific path so we bind the exact HID interface even if
                // multiple interfaces exist (e.g., audio + gamepad over USB-C).
                if let Ok(device) = api.open_path(info.path()) {
                    let _ = device.set_blocking_mode(false);
                    return Ok(Some(Self { device, mode }));
                }
            }
        }

        Ok(None)
    }

    /// Returns the detected physical transport (`Usb` or `Bluetooth`).
    pub fn mode(&self) -> ConnectionMode {
        self.mode
    }

    /// Reads the next available input report from the controller with a short timeout.
    ///
    /// # Returns
    /// * `Ok(Some(state))` - A fresh input report was decoded.
    /// * `Ok(None)` - No new packet arrived before timeout (controller still connected).
    /// * `Err(msg)` - The device disconnected or returned an I/O error.
    pub fn read_state(&self, timeout_ms: i32) -> Result<Option<RawControllerState>, String> {
        let mut buf = [0u8; 64];
        match self.device.read_timeout(&mut buf, timeout_ms) {
            Ok(0) => Ok(None),
            Ok(len) => Ok(parse_stadia_report(&buf[..len], self.mode)),
            Err(e) => Err(format!("HID read error: {e}")),
        }
    }

    /// Sends a rumble command to the controller's left (low-freq) and right (high-freq) motors.
    pub fn send_rumble(&self, left: f32, right: f32, scale: f32) -> Result<(), String> {
        let packet = build_rumble_report(left, right, scale);
        self.device
            .write(&packet)
            .map(|_| ())
            .map_err(|e| format!("HID rumble write failed: {e}"))
    }
}
