#!/usr/bin/env node
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { basename, dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));

async function json(file, fallback) {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return fallback; throw error; }
}

function titleFor(directory) {
  return basename(directory).replace(/[-_]/g, ' ').replace(/\bai\b/gi, 'AI').replace(/^\w/, c => c.toUpperCase());
}

// Only generation images and selected display metadata are exported. Never copy
// request/response records, reference paths, prompts, credentials, or symlinks.
export async function syncGallery(root = repoRoot) {
  const outputRoot = join(root, 'output');
  const manifestFile = join(root, 'nextjs/data/gallery.json');
  const assets = join(root, 'nextjs/public/generated');
  const overrides = await json(join(root, 'nextjs/data/gallery-overrides.json'), {});
  const previous = await json(manifestFile, []);
  const items = new Map(previous.map(item => [item.id, item]));
  await mkdir(assets, { recursive: true });
  await mkdir(dirname(manifestFile), { recursive: true });
  let imported = 0;

  async function visit(directory) {
    let entries;
    try { entries = await readdir(directory, { withFileTypes: true }); }
    catch (error) { if (error.code === 'ENOENT') return; throw error; }
    if (entries.some(entry => entry.name === 'request.json' && entry.isFile())) {
      const request = await json(join(directory, 'request.json'), {});
      if (request.kind === 'image') {
        for (const entry of entries) {
          if (!entry.isFile() || !/^image-\d+\.(png|jpe?g|webp)$/i.test(entry.name)) continue;
          const source = join(directory, entry.name);
          const key = relative(outputRoot, source).split('\\').join('/');
          const id = createHash('sha256').update(key).digest('hex').slice(0, 20);
          const filename = `${id}${extname(entry.name).toLowerCase()}`;
          const custom = overrides[key] || {};
          const title = custom.title || titleFor(directory);
          await copyFile(source, join(assets, filename));
          items.set(id, {
            id, src: `/generated/${filename}`, title,
            alt: custom.alt || title,
            description: custom.description || '',
            provider: typeof request.provider === 'string' ? request.provider : '',
            model: typeof request.model === 'string' ? request.model : '',
            created: Number.isFinite(Date.parse(request.created)) ? new Date(request.created).toISOString() : null,
          });
          imported++;
        }
      }
    }
    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) await visit(join(directory, entry.name));
    }
  }

  await visit(outputRoot);
  // Keep previously exported work when output/ is absent, including on Vercel.
  const gallery = [...items.values()].sort((a, b) => (b.created || '').localeCompare(a.created || '') || a.id.localeCompare(b.id));
  await writeFile(manifestFile, JSON.stringify(gallery, null, 2) + '\n');
  return { imported, total: gallery.length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  syncGallery().then(({ imported, total }) => console.log(`Gallery: synced ${imported} images; ${total} total.`)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
