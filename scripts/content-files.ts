import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/** Reads every content/**\/*.json into { "content/…": parsedJson } (Node side of import.meta.glob). */
export function readContentFiles(root = path.resolve(import.meta.dirname, '..')): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.json')) {
        const rel = path.relative(root, full).split(path.sep).join('/');
        try {
          out[rel] = JSON.parse(readFileSync(full, 'utf8'));
        } catch (e) {
          throw new Error(`${rel}: invalid JSON — ${(e as Error).message}`, { cause: e });
        }
      }
    }
  };
  walk(path.join(root, 'content'));
  return out;
}
