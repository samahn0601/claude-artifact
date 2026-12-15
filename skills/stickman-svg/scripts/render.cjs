#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ink = require('./ink.js');

async function png({ width, height, svg }) {
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    throw Error('PNG에는 playwright와 Chromium이 필요합니다. SVG는 의존성이 없습니다.');
  }
  const browser = await chromium.launch({
    headless: true,
    ...(!fs.existsSync(chromium.executablePath()) ? { channel: 'chrome' } : {}),
  });
  try {
    const page = await browser.newPage({ viewport: { width, height }, offline: true });
    await page.setContent(
      '<!doctype html><html lang="ko"><meta charset="utf-8"><style>body{margin:0}svg{display:block}</style><body>' +
        svg +
        '</body></html>',
    );
    await page.evaluate(() => document.fonts.ready);
    return await page.screenshot({ type: 'png' });
  } finally {
    await browser.close();
  }
}

async function main([src, out]) {
  if (!src || src === '--help' || !out) {
    console.log('node scripts/render.cjs input.json output.svg|output.png|--check');
    if (src !== '--help') process.exitCode = 1;
    return;
  }
  const result = ink.render(JSON.parse(fs.readFileSync(src, 'utf8').replace(/^\uFEFF/, '')));
  console.log(result.width + '×' + result.height + ' · ' + result.title + '\n' + result.description);
  if (out === '--check') return;
  const ext = path.extname(out).toLowerCase();
  if (!['.png', '.svg'].includes(ext)) throw Error('출력 파일명은 .svg 또는 .png로 끝나야 합니다.');
  const data = ext === '.svg' ? result.svg + '\n' : await png(result);
  fs.writeFileSync(out, data);
}
if (require.main === module)
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
