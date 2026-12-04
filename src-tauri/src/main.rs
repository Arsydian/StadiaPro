//! StadiaPro Desktop Binary Entry Point.
//! Prevents an extra console window on Windows release builds.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    stadiapro_lib::run()
}
