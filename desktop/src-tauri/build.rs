use std::{env, fs, path::PathBuf};

fn main() {
    let manifest = PathBuf::from(env::var("CARGO_MANIFEST_DIR").expect("Cargo manifest directory"));
    let desktop = manifest.parent().expect("desktop directory");
    let output = desktop.join("shell-dist");
    fs::create_dir_all(output.join("src")).expect("create shell asset directory");
    // Bundle only the first-run shell, never node_modules or Rust build output.
    for relative in [
        "index.html",
        "orovi-icon.svg",
        "src/main.js",
        "src/styles.css",
    ] {
        let source = desktop.join(relative);
        println!("cargo:rerun-if-changed={}", source.display());
        fs::copy(&source, output.join(relative)).expect("copy desktop shell asset");
    }
    tauri_build::build()
}
