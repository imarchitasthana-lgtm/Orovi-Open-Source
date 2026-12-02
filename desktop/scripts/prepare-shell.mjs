import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const desktop = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(desktop, "shell-dist");
mkdirSync(join(output, "src"), { recursive: true });
for (const file of ["index.html", "orovi-icon.svg", "src/main.js", "src/styles.css"]) {
  copyFileSync(join(desktop, file), join(output, file));
}
