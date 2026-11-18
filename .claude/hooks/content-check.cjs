// PostToolUse hook (Write|Edit): after editing content/**/*.json, run `npm run content:check`.
// On failure, exit 2 so the validation errors are shown to Claude and fixed right away.
const { spawnSync } = require('node:child_process');

let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  let payload = {};
  try {
    payload = JSON.parse(input || '{}');
  } catch {
    return;
  }
  const file = payload.tool_input?.file_path ?? payload.tool_response?.filePath ?? '';
  const i = file.lastIndexOf('/content/');
  if (i < 0 || !file.endsWith('.json')) return;

  const root = file.slice(0, i);
  const r = spawnSync('npx', ['tsx', 'scripts/seed.ts', '--check'], { cwd: root, encoding: 'utf8' });
  if (r.status === 0) return;

  const all = `${r.stdout ?? ''}${r.stderr ?? ''}`.split('\n').filter((l) => /✗|content\//.test(l));
  const lines = all.slice(0, 25).join('\n') + (all.length > 25 ? `\n… and ${all.length - 25} more` : '');
  process.stderr.write(`content:check failed after editing ${file}\n${lines || r.error?.message || 'unknown error'}\n`);
  process.exit(2);
});
