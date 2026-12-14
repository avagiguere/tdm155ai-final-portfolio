import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, symlink, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { syncGallery } from '../sync-gallery.mjs';

test('gallery exports only generation images, applies captions, and survives a deployment without output', async t => {
  const root = await mkdtemp(join(tmpdir(), 'output-gallery-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const run = join(root, 'output/batches/example/model/run-01');
  const data = join(root, 'nextjs/data');
  await mkdir(run, { recursive: true });
  await mkdir(data, { recursive: true });
  await writeFile(join(run, 'request.json'), JSON.stringify({ kind: 'image', provider: 'fal', model: 'test/model', created: '2026-09-30T12:00:00Z', body: { prompt: 'PRIVATE PROMPT' }, references: ['/private/reference.png'] }));
  await writeFile(join(run, 'image-01.png'), 'image fixture');
  await writeFile(join(run, 'response.json'), 'PRIVATE RESPONSE');
  await writeFile(join(run, 'screenshot.png'), 'not a generation');
  await writeFile(join(root, '.env'), 'SECRET');
  await symlink(join(root, '.env'), join(run, 'image-02.png'));
  await symlink(run, join(root, 'output/linked-run'));
  await writeFile(join(data, 'gallery-overrides.json'), JSON.stringify({ 'batches/example/model/run-01/image-01.png': { title: 'A good joke', alt: 'An accessible description', description: 'Caption' } }));

  assert.deepEqual(await syncGallery(root), { imported: 1, total: 1 });
  const manifestFile = join(data, 'gallery.json');
  const exported = await readFile(manifestFile, 'utf8');
  const [image] = JSON.parse(exported);
  assert.equal(image.title, 'A good joke');
  assert.equal(image.alt, 'An accessible description');
  assert.equal(image.model, 'test/model');
  assert.doesNotMatch(exported, /PRIVATE|SECRET|reference|prompt|body/);
  assert.deepEqual(await readdir(join(root, 'nextjs/public/generated')), [image.src.split('/').at(-1)]);
  assert.equal(await readFile(join(root, 'nextjs/public', image.src), 'utf8'), 'image fixture');

  assert.deepEqual(await syncGallery(root), { imported: 1, total: 1 });
  assert.equal(await readFile(manifestFile, 'utf8'), exported);
  await rename(join(root, 'output'), join(root, 'local-only-output'));
  assert.deepEqual(await syncGallery(root), { imported: 0, total: 1 });
  assert.equal(await readFile(manifestFile, 'utf8'), exported);
});

test('gallery starts empty when no images have been generated', async t => {
  const root = await mkdtemp(join(tmpdir(), 'output-gallery-empty-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  assert.deepEqual(await syncGallery(root), { imported: 0, total: 0 });
  assert.deepEqual(JSON.parse(await readFile(join(root, 'nextjs/data/gallery.json'), 'utf8')), []);
});
