#!/usr/bin/env node
// Markdown to PDF: renders each file to HTML with `marked`, then prints it with headless Chrome or Edge.
import {parseArgs} from 'node:util';
import {resolve, dirname, basename, extname, join} from 'node:path';
import {existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {marked} from 'marked';

const usage = `Usage: node utils/md-to-pdf.mjs INPUT.md [MORE.md ...] [--out OUTPUT.pdf] [--paper letter|a4] [--css extra.css] [--browser PATH]

Each PDF lands beside its Markdown file unless --out is given (one input only).
YAML frontmatter is read for the title, description, and author, and is not printed as text.`;

const browserCandidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
];

export function findBrowser(explicit) {
  const found = [explicit, ...browserCandidates].find(path => path && existsSync(path));
  if (!found) throw new Error('No Chrome, Edge, or Chromium found. Install one, or pass --browser PATH (or set CHROME_PATH).');
  return found;
}

export function splitFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return {data: {}, body: text};
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (pair) data[pair[1]] = pair[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return {data, body: text.slice(match[0].length)};
}

const escapeHtml = value => String(value).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

const baseCss = `
@page { margin: 0.9in 0.85in; }
* { box-sizing: border-box; }
html { font-size: 11pt; }
body { margin: 0; color: #1a1a1a; font-family: Georgia, "Iowan Old Style", "Times New Roman", serif; line-height: 1.5; }
h1, h2, h3, h4, h5, h6 { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; line-height: 1.2; margin: 1.6em 0 0.5em; break-after: avoid; }
h1 { font-size: 2em; margin-top: 0; }
h2 { font-size: 1.45em; border-bottom: 1px solid #ddd; padding-bottom: 0.2em; }
h3 { font-size: 1.2em; }
p, ul, ol, blockquote, pre, table, figure { margin: 0 0 0.9em; }
.description { font-size: 1.15em; color: #555; margin-top: -0.2em; }
.byline { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; font-size: 0.85em; color: #777; margin-bottom: 2em; }
a { color: #1d4ed8; text-decoration: none; }
img { max-width: 100%; height: auto; break-inside: avoid; }
blockquote { margin-left: 0; padding-left: 1em; border-left: 3px solid #ccc; color: #444; }
code { font-family: Consolas, "SF Mono", Menlo, monospace; font-size: 0.9em; background: #f3f3f3; padding: 0.1em 0.3em; border-radius: 3px; }
pre { background: #f6f6f6; padding: 0.8em 1em; border-radius: 4px; overflow-wrap: anywhere; white-space: pre-wrap; break-inside: avoid; }
pre code { background: none; padding: 0; }
table { border-collapse: collapse; width: 100%; font-size: 0.92em; break-inside: avoid; }
th, td { border: 1px solid #ccc; padding: 0.35em 0.6em; text-align: left; vertical-align: top; }
th { background: #f3f3f3; }
hr { border: 0; border-top: 1px solid #ccc; margin: 2em 0; }
.page-break { break-after: page; }
`;

export function renderHtml(markdown, {sourceDir, extraCss = ''} = {}) {
  const {data, body} = splitFrontmatter(markdown);
  const hasH1 = /^#\s+\S/m.test(body);
  const byline = data.author ? `<p class="byline">By ${escapeHtml(data.author)}</p>` : '';
  const header = hasH1 ? '' : [
    data.title ? `<h1>${escapeHtml(data.title)}</h1>` : '',
    data.description ? `<p class="description">${escapeHtml(data.description)}</p>` : '',
    byline,
  ].join('');
  let content = marked.parse(body, {gfm: true});
  // With its own title, the byline goes under that first heading instead.
  if (hasH1) content = content.replace('</h1>', `</h1>${byline}`);
  const base = sourceDir ? `<base href="${pathToFileURL(sourceDir).href}/">` : '';
  return `<!doctype html>
<html><head><meta charset="utf-8">${base}
<title>${escapeHtml(data.title || 'Document')}</title>
<style>${baseCss}${extraCss}</style>
</head><body>${header}${content}</body></html>`;
}

export function convert(input, {out, paper = 'letter', css, browser} = {}) {
  const source = resolve(input);
  const target = resolve(out || join(dirname(source), basename(source, extname(source)) + '.pdf'));
  const extraCss = (paper === 'a4' ? '@page { size: A4; }' : '@page { size: letter; }') + (css ? readFileSync(resolve(css), 'utf8') : '');
  const html = renderHtml(readFileSync(source, 'utf8'), {sourceDir: dirname(source), extraCss});
  const work = mkdtempSync(join(tmpdir(), 'md-to-pdf-'));
  try {
    const page = join(work, 'page.html');
    writeFileSync(page, html);
    mkdirSync(dirname(target), {recursive: true});
    execFileSync(findBrowser(browser), [
      '--headless', '--disable-gpu', '--no-first-run', '--allow-file-access-from-files',
      `--user-data-dir=${join(work, 'profile')}`, '--no-pdf-header-footer', '--print-to-pdf-no-header',
      `--print-to-pdf=${target}`, pathToFileURL(page).href,
    ], {stdio: 'pipe', timeout: 120000});
  } finally {
    rmSync(work, {recursive: true, force: true});
  }
  if (!existsSync(target)) throw new Error(`The browser ran but no PDF appeared at ${target}.`);
  return target;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const {values, positionals} = parseArgs({allowPositionals: true, options: {
      help: {type: 'boolean'}, out: {type: 'string'}, paper: {type: 'string'}, css: {type: 'string'}, browser: {type: 'string'},
    }});
    if (values.help) console.log(usage);
    else {
      if (!positionals.length) throw new Error(usage);
      if (values.out && positionals.length > 1) throw new Error('--out works with one input; without it each PDF lands beside its Markdown file.');
      if (values.paper && !['letter', 'a4'].includes(values.paper)) throw new Error('--paper is letter or a4.');
      for (const input of positionals) console.log(convert(input, values));
    }
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
