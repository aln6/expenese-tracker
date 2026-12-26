import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_GLB = path.resolve('public', 'models', 'thankan-chettan.glb');
const targetPath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_GLB;
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB Vercel budget

const EXPECTED_ANIMATIONS = [
  'enter_right',
  'idle_chaya',
  'react_judging',
  'react_shocked',
  'react_saved',
  'sip_chaya',
  'walk',
];

const EXPECTED_MORPHS = [
  'mood_payday',
  'mood_judging',
  'mood_shocked',
  'mood_saved',
  'blink',
];

if (!fs.existsSync(targetPath)) {
  console.error(`GLB not found at: ${targetPath}`);
  console.error('Run "npm run mascot:build" with Blender 4.x installed to generate it.');
  process.exit(1);
}

const buf = fs.readFileSync(targetPath);
const magic = buf.toString('ascii', 0, 4);
if (magic !== 'glTF') {
  console.error(`Invalid GLB header magic "${magic}" (expected "glTF").`);
  process.exit(1);
}

const jsonChunkLength = buf.readUInt32LE(12);
const jsonChunkType = buf.toString('ascii', 16, 20);
if (jsonChunkType !== 'JSON') {
  console.error(`Unexpected first chunk type "${jsonChunkType}" (expected "JSON").`);
  process.exit(1);
}

const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonChunkLength));
const sizeKB = (buf.length / 1024).toFixed(1);
const sizeMB = (buf.length / (1024 * 1024)).toFixed(2);

const meshes = gltf.meshes || [];
const animations = (gltf.animations || []).map((a) => a.name).filter(Boolean);
const morphTargets = new Set();
for (const mesh of meshes) {
  const names = mesh.extras?.targetNames || [];
  for (const name of names) morphTargets.add(name);
}

console.log(`GLB File: ${targetPath}`);
console.log(`Size: ${sizeKB} KB (${sizeMB} MB) ${buf.length <= MAX_BYTES ? '[OK <= 2 MB]' : '[WARNING > 2 MB]'}`);
console.log(`Meshes (${meshes.length}): ${meshes.map((m) => m.name || '(unnamed)').join(', ')}`);
console.log(`Animations (${animations.length}): ${animations.join(', ') || 'none'}`);
console.log(`Morph Targets (${morphTargets.size}): ${Array.from(morphTargets).join(', ') || 'none'}`);

const missingAnims = EXPECTED_ANIMATIONS.filter((a) => !animations.includes(a));
const missingMorphs = EXPECTED_MORPHS.filter((m) => !morphTargets.has(m));
if (missingAnims.length > 0) {
  console.warn(`Missing expected animations: ${missingAnims.join(', ')}`);
}
if (missingMorphs.length > 0) {
  console.warn(`Missing expected morph targets: ${missingMorphs.join(', ')}`);
}
