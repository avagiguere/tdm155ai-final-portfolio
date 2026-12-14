import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
for (const n of process.argv.slice(2)) {
  const html = path.resolve("gfx", `${n}.html`), png = path.resolve("gfx", `${n}.png`);
  rmSync(png, { force: true });
  execFileSync(edge, [`--user-data-dir=${path.resolve("gfx", "prof_" + n)}`, "--no-first-run", "--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000", "--window-size=1920,1080", "--virtual-time-budget=8000", `--screenshot=${png}`, pathToFileURL(html).href], { stdio: "ignore" });
  const until = Date.now() + 60000; while (!existsSync(png) && Date.now() < until) execFileSync("node", ["-e", "setTimeout(()=>{},400)"]);
  console.log(n, existsSync(png));
}
