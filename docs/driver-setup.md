# Driver & Permissions Setup Guide

StadiaPro reads your Google Stadia controller over both **USB-C** and **Bluetooth Low Energy (BLE)** and uses a hybrid virtual output engine for maximum compatibility across Windows, Linux, and macOS.

---

## Windows

1. **Virtual Xbox 360 Controller (Recommended for Gamepad Tuning, Remapping & Gamepad Macros):**
   - Install the free, open-source **[ViGEmBus Driver](https://github.com/nefarius/ViGEmBus/releases)**.
   - Once installed, restart StadiaPro. The Settings modal will show `Virtual Xbox 360 Controller active`.
2. **Optional — Prevent Double-Input (`HidHide`):**
   - Some games read both XInput and raw DirectInput/HID simultaneously. If you notice duplicate inputs in a game, install **[HidHide](https://github.com/nefarius/HidHide/releases)** and hide the raw Stadia HID device from games while keeping StadiaPro in HidHide's allow-list.

---

## Linux

1. **Allow non-root access to Stadia HID & `/dev/uinput`:**
   Create `/etc/udev/rules.d/99-stadiapro.rules`:

   ```udev
   # Google Stadia Controller (USB-C & Bluetooth HID)
   SUBSYSTEM=="hidraw", ATTRS{idVendor}=="18d1", ATTRS{idProduct}=="9400", MODE="0660", TAG+="uaccess"
   KERNEL=="hidraw*", KERNELS=="*18D1:9400*", MODE="0660", TAG+="uaccess"

   # Virtual Xbox 360 gamepad via uinput
   KERNEL=="uinput", MODE="0660", GROUP="input", OPTIONS+="static_node=uinput"
   ```

2. Reload udev rules and add your user to the `input` group:

   ```bash
   sudo usermod -aG input $USER
   sudo udevadm control --reload-rules && sudo udevadm trigger
   ```

   Log out and back in once so group membership applies.

---

## macOS

1. **Keyboard/Mouse Macros & Screenshot Capture:**
   - Open **System Settings → Privacy & Security → Accessibility** and enable **StadiaPro**.
   - Open **System Settings → Privacy & Security → Input Monitoring** and enable **StadiaPro** (allows reading the Stadia HID controller in the background).
2. **Virtual Gamepad Note:**
   - Because macOS restricts unsigned virtual gamepad kernel/DriverKit extensions, StadiaPro automatically uses **Keyboard/Mouse** output for macros on macOS while providing full real-time visualization, stick/trigger tuning preview, diagnostics, and Capture screenshots.
