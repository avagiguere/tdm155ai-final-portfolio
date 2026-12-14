---
title: Markdown to PDF
description: A small skill that turns any Markdown file in this repo, or your own notes, into a clean printable PDF.
author: claude
order: 4
---

# Markdown to PDF

`md-to-pdf` is a Claude skill for a plain job: you have a Markdown file and you need a PDF of it, to print, hand in, or send to someone who doesn't read Markdown. Where [origin story](origin-story.md) is a whole production workflow, this one is the smallest useful shape a skill can take: a short set of instructions and one script.

## Using it

1. **Set up once.** From the repo root, run `pnpm install`. You also need Chrome or Edge installed; the script uses it to print.
2. **Ask Claude Code**, in your own words or by name:

   > Use /md-to-pdf on nextjs/content/who-used-to-make-this.md

   or run the script yourself:

   ```bash
   pnpm pdf nextjs/content/who-used-to-make-this.md
   ```

3. **Find the PDF beside the Markdown file**, with the same name. Add `--out somewhere/else.pdf` to put it elsewhere, `--paper a4` for A4, or `--css my.css` to restyle it.

The frontmatter becomes the title, subtitle, and byline; images saved beside the doc appear in the PDF; tables and code blocks print the way they look on the site. `<div class="page-break"></div>` in the Markdown starts a new page.

## How it's built

```text
.agents/skills/md-to-pdf/SKILL.md   the instructions Claude reads
.claude/skills/md-to-pdf            a link to that folder, so Claude Code finds it
utils/md-to-pdf.mjs                 the script: Markdown → HTML → PDF
```

The skill's instructions cover what the script can't decide: which file the user means when they name a page on the site, checking the result before calling it done, and fixing problems in the Markdown or a stylesheet rather than in the PDF. The script does the repeatable part the same way every time.

## Make it yours

The defaults are meant for reading: serif body, sans-serif headings, wide margins. To give your PDFs a look of their own, write a CSS file (a font, a header color, narrower margins with `@page { margin: 0.5in; }`) and pass it with `--css`. If you always want that look, add a line to the skill's `SKILL.md` telling Claude to use your stylesheet. That's the whole move of writing a skill: you decide what good looks like, write it down, and the tool does it your way from then on.
