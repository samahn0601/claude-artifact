#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { compile } = require('./deck.js');
const { html } = require('./web.js');

// Figure inputs are local PNG siblings, never URLs, relative traversals or active SVG.
function images(deck, dir) {
  const images = Object.create(null);
  for (const slide of Array.isArray(deck?.slides) ? deck.slides : []) {
    if (slide?.type !== 'figure') continue;
    const name = slide.image;
    if (typeof name !== 'string' || !/^[-\p{L}\p{N} _().]+\.png$/iu.test(name))
      throw Error('image에는 같은 폴더의 PNG 파일명만 넣으세요.');
    if (images[name]) continue;
    const file = path.join(dir, name);
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.size > 12582912) throw Error('12 MiB 이하의 일반 PNG 파일을 사용하세요.');
    const buf = fs.readFileSync(file);
    if (
      buf.length < 33 ||
      buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      buf.toString('ascii', 12, 16) !== 'IHDR'
    )
      throw Error('PNG 형식을 확인하세요.');
    const w = buf.readUInt32BE(16),
      h = buf.readUInt32BE(20);
    if (w * h > 50000000) throw Error('그림의 해상도를 줄이세요.');
    images[name] = { w, h, data: 'data:image/png;base64,' + buf.toString('base64') };
  }
  return images;
}
async function pdf(model) {
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    throw Error('PDF에는 playwright와 Chromium이 필요합니다. HTML에서 인쇄할 수도 있습니다.');
  }
  const browser = await chromium.launch({
    headless: true,
    ...(!fs.existsSync(chromium.executablePath()) ? { channel: 'chrome' } : {}),
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, offline: true });
    await page.setContent(html(model));
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() =>
      Promise.all([document.fonts.ready, ...Array.from(document.images, (i) => i.decode())]),
    );
    return await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true });
  } finally {
    await browser.close();
  }
}

async function main([src, out]) {
  if (!src || src === '--help' || !out) {
    console.log('node scripts/render.cjs input.json output.html|output.pptx|output.pdf|--check');
    if (src !== '--help') process.exitCode = 1;
    return;
  }
  const data = JSON.parse(fs.readFileSync(src, 'utf8').replace(/^\uFEFF/, ''));
  const model = compile(data, images(data, path.dirname(src)));
  const format = path.extname(out).toLowerCase();
  if (out !== '--check') {
    let bytes;
    if (format === '.html') bytes = html(model);
    else if (format === '.pptx') bytes = await require('./powerpoint.cjs')(model);
    else if (format === '.pdf') bytes = await pdf(model);
    else throw Error('출력 형식은 .html, .pptx, .pdf 중 하나입니다.');
    fs.writeFileSync(out, bytes);
  }
  console.log(model.title + ' · ' + model.slides.length + '장 · ' + out);
}
if (require.main === module)
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
