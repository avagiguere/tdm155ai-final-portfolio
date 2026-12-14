---
name: md-to-pdf
description: Turn one or more Markdown files into clean, printable PDFs (headings, lists, tables, code, images, frontmatter title and author). Use when the user asks to make a PDF from a .md file, export or print a doc, or hand in a Markdown page as a PDF.
---

# Markdown to PDF

Convert Markdown the user already has into a PDF that reads like a printed document. The repository's `utils/md-to-pdf.mjs` does the work: it renders the Markdown to HTML with `marked` and prints it with headless Chrome or Edge, which are already on most machines. Nothing is uploaded; no keys are needed.

## Steps

1. **Find the file.** Use the path the user gives. If they name a page on the site (`/concepts/music/...`), the file is the same path under `nextjs/content/` with `.md` (a folder's page is its `README.md`). If it's ambiguous, list candidates and ask once.
2. **Check the setup.** The script needs the root `node_modules` (`marked`). If `node_modules/marked` is missing, run `pnpm install` at the repo root.
3. **Convert.** From the repo root:

   ```bash
   pnpm pdf path/to/file.md
   ```

   The PDF lands beside the Markdown file with the same name. Options:
   - `--out path/to/name.pdf` to put it elsewhere (one input only).
   - `--paper a4` for A4 instead of US letter.
   - `--css extra.css` to add styles (fonts, margins, colors) on top of the defaults.
   - `--browser PATH` (or `CHROME_PATH`) if Chrome or Edge isn't found automatically.
   - Several inputs in one command make one PDF each.
4. **Check it.** Read the PDF back (or open it) and look at the first page: the title, that images showed up, that tables fit the page. Fix the cause in the Markdown or a `--css` file rather than editing the PDF.
5. **Report** the PDF's path. Don't commit generated PDFs unless the user asks.

## What the script does with the Markdown

- YAML frontmatter is not printed as text. If the document has no `# ` heading, `title` becomes the heading and `description` a subtitle; `author` prints as a byline.
- GitHub-flavored Markdown works: tables, task lists, strikethrough, fenced code.
- Relative image paths resolve from the Markdown file's folder, so an image saved beside the doc shows in the PDF. Remote images need a network connection.
- Raw HTML passes through, so `<div class="page-break"></div>` forces a new page.
- Links stay clickable; relative links between `.md` files won't go anywhere useful in a PDF.

## When it isn't enough

For a designed piece (a poster, a zine, a layout with columns), write a `--css` file rather than changing the defaults in the script. The defaults are meant for reading: a serif body, sans-serif headings, generous margins.
