import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('External image export', () => {
  it('exports every logo, folder and initial portfolio pointer to its original public path', async () => {
    const modulePath = '../../scripts/asset-export.mjs';
    const { assetDestination } = await import(/* @vite-ignore */ modulePath);
    const directory = resolve('src/assets');
    const files = readdirSync(directory).filter(file => file.endsWith('.asset.json'));
    expect(files).toContain('tria-logo-transparente.png.asset.json');
    expect(files).toContain('tria-folder-tela.png.asset.json');
    expect(files).toContain('tria-folder-tablet.webp.asset.json');
    expect(files.filter(file => file.startsWith('tria-planilha-'))).toHaveLength(4);
    expect(files.filter(file => file.startsWith('tria-social-'))).toHaveLength(5);
    for (const file of files) {
      const pointer = JSON.parse(readFileSync(resolve(directory, file), 'utf8'));
      expect(assetDestination(pointer.url)).toBe(resolve('public', pointer.url.slice(1)));
    }
  });

  it('refuses paths outside immutable public images', async () => {
    const modulePath = '../../scripts/asset-export.mjs';
    const { assetDestination } = await import(/* @vite-ignore */ modulePath);
    expect(() => assetDestination('/../../.env')).toThrow();
    expect(() => assetDestination('https://example.com/private')).toThrow();
  });
});