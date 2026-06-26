import { join } from 'node:path';

export function resolvePackagedCliMjsPath(resourcesPath: string): string {
  return join(resourcesPath, 'cli', 'dist', 'cli.mjs');
}

