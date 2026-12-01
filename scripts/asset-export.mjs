import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

// Export only immutable public images; never send credentials.
export function assetDestination(url, root = process.cwd()) {
  if (!/^\/__l5e\/assets-v1\/[a-f0-9-]{36}\/[\w.-]+$/.test(url)) {
    throw new Error('Invalid public asset path');
  }
  return resolve(root, 'public', url.slice(1));
}

export async function exportAssets(root = process.cwd()) {
  const directory = resolve(root, 'src/assets');
  const files = (await readdir(directory)).filter(name => name.endsWith('.asset.json'));
  for (const file of files) {
    const pointer = JSON.parse(await readFile(resolve(directory, file), 'utf8'));
    const destination = assetDestination(pointer.url, root);
    const response = await fetch(new URL(pointer.url, 'https://id-preview--607becf1-1829-43dd-b2d9-bde2a2e18a46.lovable.app'), {
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
      throw new Error(`Could not export image ${file} (${response.status})`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length) throw new Error(`Empty image: ${file}`);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, bytes);
    console.log(`Exported ${pointer.original_filename}`);
  }
  return files.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.env['VERCEL'] === '1' || process.env['EXPORT_LOVABLE_ASSETS'] === '1') {
    console.log(`Exported ${await exportAssets()} public images for external hosting.`);
  }
}