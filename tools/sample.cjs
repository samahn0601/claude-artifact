/* Build an end-to-end example from the two independent skills. */
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(root, '.artifacts'));
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lecture-demo-'));
try {
  const drawing = { ...require('../skills/stickman-svg/assets/example.json'), size: 'slide' };
  const deck = structuredClone(require('../skills/terracotta-slides/assets/example.json'));
  const figure = require('../examples/layouts.json').find((s) => s.type === 'figure');
  deck.slides.splice(3, 0, { ...figure, notes: '어느 계단에서 기록이 멈추는지 참석자에게 물어보세요.' });
  fs.writeFileSync(path.join(tmp, 'scene.json'), JSON.stringify(drawing));
  fs.writeFileSync(path.join(tmp, 'meeting.json'), JSON.stringify(deck));
  const run = (skill, s, t) =>
    execFileSync(
      process.execPath,
      [path.join(root, 'skills', skill, 'scripts/render.cjs'), path.join(tmp, s), t],
      { stdio: 'inherit' },
    );
  run('stickman-svg', 'scene.json', path.join(tmp, 'stairs.png'));
  for (const ext of ['html', 'pptx', 'pdf'])
    run('terracotta-slides', 'meeting.json', path.join(out, 'meeting.' + ext));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
