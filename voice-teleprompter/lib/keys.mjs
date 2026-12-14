import { readFile } from "node:fs/promises";
import path from "node:path";

// API keys for the server route (app/voice/token). A key set in the environment wins; otherwise it comes from
// .env.local (or .env) in this folder, read on every call so edits apply without a restart. Keys stay on the
// server: nothing here is ever sent to the browser.

function parse(text) {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match) values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

export async function env(name) {
  if (process.env[name]?.trim()) return process.env[name].trim();
  for (const file of [".env.local", ".env"]) {
    try {
      const value = parse(await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), file), "utf8"))[name]?.trim();
      if (value) return value;
    } catch {}
  }
  return "";
}
