# StadiaPro (`v0.1.0`)

**Cross-platform Google Stadia controller tuning, button remapping, hardware diagnostics, and macro studio** for **Windows, macOS, and Linux**.

Built with **Tauri v2 (Rust)** + **React 19 / TypeScript / Tailwind CSS v4**.

---

## Features

- **Real-Time X-Ray Controller Visualizer:** Displays live button presses, analog stick vectors, deadzone rings, L2/R2 trigger pressure, and internal grip rumble motor glow directly over the Stadia controller schematic.
- **USB-C & Bluetooth Support:** Automatically discovers and hot-plugs Google Stadia controllers (`VID 0x18D1 / PID 0x9400`) over both wired USB-C and Bluetooth Low Energy.
- **Unlock Unused Stadia Buttons + Shift-Layer Combos:**
  - **Google Assistant** acts as both a standalone trigger and a **Shift Modifier** (`Assistant + D-Pad Up`, `Assistant + A`, etc.) to fire complex macros while suppressing the underlying base button.
  - **Capture** takes an OS screenshot by default and can be remapped to a second macro trigger or any action at any time.
  - **Stadia Home** can act as Xbox Guide or be remapped to any custom macro.
- **Visual Macro Timeline & Live Recorder:**
  - Defaults to **Virtual Gamepad** output with a per-macro toggle to **Keyboard/Mouse**.
  - Record sequences live from your Stadia controller or edit steps manually with configurable **humanized timing jitter (±ms)**.
  - Includes a bundled **Helldivers 2 — Stratagems** starter pack (*Orbital Precision Strike*, *Eagle 500kg Bomb*, *Orbital Laser*, *Reinforce*, *Resupply*).
- **Complete Analog Tuning:** Inner/outer stick deadzones, Linear / Exponential / S-Curve / Custom response curves, one-click center drift calibration, L2/R2 trigger deadzones & hair-trigger actuation, and master rumble scaling.
- **Live Hardware Diagnostics:** Real-time HID polling rate (Hz), 36-sector stick circularity error % with live trail overlay on the schematic, and independent left/right grip rumble motor tests.
- **Profiles & Background Tray Mode:** Selectable named profiles (no auto-switching), shareable `.stadiapro.json` import/export, minimize-to-system-tray background operation, and opt-in launch-on-startup (**off by default**).

---

## Running Locally

### Prerequisites

- **Node.js 22+** and **npm**
- **Rust (stable)** via [rustup](https://rustup.rs/)
- **OS Native Build Tools** *(cannot be installed by `npm` or `Cargo`)*:
  - **Windows:** [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with the **Desktop development with C++** workload (provides `link.exe` + Windows SDK), plus [Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) (preinstalled on Windows 10/11). Quick PowerShell install:
    ```powershell
    winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
    ```
  - **macOS:** Xcode Command Line Tools (`xcode-select --install`).
  - **Linux (Ubuntu/Debian):**
    ```bash
    sudo apt-get update && sudo apt-get install -y \
      libwebkit2gtk-4.1-dev libxdo-dev libssl-dev \
      libayatana-appindicator3-dev librsvg2-dev libhidapi-dev \
      libudev-dev libxtst-dev libxkbcommon-dev
    ```
- **Runtime Virtual Drivers / Permissions:** see [docs/driver-setup.md](docs/driver-setup.md) (`ViGEmBus` / `HidHide` on Windows, `uinput` udev rules on Linux, Accessibility & Input Monitoring on macOS).

### Development Mode

```bash
npm install
npm run tauri dev
```

### Running Tests

```bash
# Frontend unit tests (Vitest)
npm test

# Rust backend unit tests (HID parser, DSP curves, shift-layer mapper, macros, profiles)
cd src-tauri && cargo test
```

### Production Build

```bash
npm run tauri build
```

---

## Versioning

StadiaPro follows [Semantic Versioning](https://semver.org/). Current version: **`0.1.0`** (tracked in `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json`).
