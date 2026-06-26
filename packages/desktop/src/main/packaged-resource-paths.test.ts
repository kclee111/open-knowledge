import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { resolvePackagedCliMjsPath } from './packaged-resource-paths.ts';

describe('packaged resource paths', () => {
  test('resolves the CLI path to the extraResources location', () => {
    expect(resolvePackagedCliMjsPath('C:\\Open Knowledge\\resources')).toBe(
      join('C:\\Open Knowledge\\resources', 'cli', 'dist', 'cli.mjs'),
    );
  });

  test('does not point at the app.asar.unpacked dependency-tree location', () => {
    expect(resolvePackagedCliMjsPath('/Applications/Open Knowledge.app/Contents/Resources')).not.toContain(
      'app.asar.unpacked',
    );
  });
});

