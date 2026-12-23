import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CANDIDATE_PATHS = [
  process.env.BLENDER_PATH,
  'blender',
  'D:\\Game\\Blender\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 4.3\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 4.1\\blender.exe',
  'C:\\Program Files\\Blender Foundation\\Blender 4.0\\blender.exe',
].filter(Boolean);

function resolveBlender() {
  for (const candidate of CANDIDATE_PATHS) {
    if (candidate === 'blender') {
      const probe = spawnSync('blender', ['--version'], { stdio: 'ignore' });
      if (probe.status === 0) return 'blender';
    } else if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

const blenderExe = resolveBlender();
if (!blenderExe) {
  console.error('Could not find Blender executable.');
  console.error('Set BLENDER_PATH or install Blender (default checked: D:\\Game\\Blender\\blender.exe).');
  process.exit(1);
}

const scriptPath = path.resolve('scripts', 'blender', 'build_mascot.py');
const extraArgs = process.argv.slice(2);
const args = ['--background', '--python', scriptPath];
if (extraArgs.length > 0) {
  args.push('--', ...extraArgs);
}

console.log(`Using Blender: ${blenderExe}`);
const result = spawnSync(blenderExe, args, { stdio: 'inherit' });
process.exit(result.status ?? 1);
