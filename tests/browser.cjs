/* Integration test in an isolated browser profile. No service or web font is required. */
'use strict';
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os');
const path = require('node:path'),
  { pathToFileURL } = require('node:url'),
  { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const Zip = require('jszip');
const root = path.resolve(__dirname, '..');
const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'slide-and-ink-'));
const file = (s) => path.join(dest, s);
const json = (s) => JSON.parse(fs.readFileSync(file(s), 'utf8'));
const save = (s, v) => fs.writeFileSync(file(s), JSON.stringify(v));
const run = (name, src, out) =>
  execFileSync(process.execPath, [file(name + '/scripts/render.cjs'), file(src), file(out)], {
    encoding: 'utf8',
  });
async function expand(name) {
  const archive = await Zip.loadAsync(fs.readFileSync(path.join(root, 'downloads', name + '-v2.zip')), {
    checkCRC32: true,
  });
  assert.ok(archive.file(name + '/SKILL.md'));
  for (const item of Object.values(archive.files)) {
    assert.ok(item.name.startsWith(name + '/') && !item.name.includes('..'));
    const target = file(item.name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const data = await item.async('nodebuffer');
    assert.deepEqual(data, fs.readFileSync(path.join(root, 'skills', item.name)));
    fs.writeFileSync(target, data);
  }
}
async function main() {
  const S = 'terracotta-slides',
    I = 'stickman-svg';
  await expand(I);
  await expand(S);
  const d = json(S + '/assets/example.json'),
    drawing = json(I + '/assets/example.json');
  const examples = require('../examples/illustrations.json');
  d.slides.splice(-1, 0, ...require('../examples/layouts.json'));
  save('deck.json', d);
  save('stairs.json', { ...drawing, size: 'slide' });
  run(I, 'stairs.json', 'stairs.png');
  assert.equal(fs.readFileSync(file('stairs.png')).readUInt32BE(16), 1920);
  run(I, 'stairs.json', 'stairs.svg');
  for (const ext of ['html', 'pptx', 'pdf']) run(S, 'deck.json', 'lecture.' + ext);
  const ppt = await Zip.loadAsync(fs.readFileSync(file('lecture.pptx')));
  assert.equal(ppt.file(/ppt\/slides\/slide\d+\.xml$/).length, 15);
  assert.equal(ppt.file(/ppt\/charts\/chart\d+\.xml$/).length, 2);
  assert.equal(ppt.file(/ppt\/embeddings\/.*\.xlsx$/).length, 2);
  assert.match(await ppt.file('ppt/slides/slide13.xml').async('string'), /<a:tbl>/);
  assert.match(await ppt.file('ppt/slides/slide14.xml').async('string'), /담당자와 기한/);
  assert.match(await ppt.file('ppt/notesSlides/notesSlide1.xml').async('string'), /떠올려 보세요/);
  const browser = await chromium.launch({
    headless: true,
    ...(!fs.existsSync(chromium.executablePath()) ? { channel: 'chrome' } : {}),
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 970 }, offline: true });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push('network ' + r.url());
    });
    await page.goto(pathToFileURL(file('lecture.html')).href);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('n');
    assert.match(await page.locator('#memo').innerText(), /두 문장을/);
    await page.keyboard.press('End');
    assert.equal(await page.locator('#status').innerText(), '15 / 15');
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('.slide:visible').count(), 15);
    assert.ok(await page.locator('#memo').isHidden());
    const spills = await page.evaluate(async () => {
      await document.fonts.ready;
      const bad = [];
      for (const box of document.querySelectorAll('p,h2,th,td')) {
        if (box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1)
          bad.push(box.innerText);
      }
      for (const picture of document.images) if (!picture.naturalWidth) bad.push(picture.alt);
      return bad;
    });
    assert.deepEqual(spills, []);
    console.log('PASS ZIP → SVG + PNG → 15 slides in HTML, PDF and editable PPTX');
    await page.emulateMedia({ media: 'screen' });
    const ink = require(file(I + '/scripts/ink.js'));
    const inkCases = examples.flatMap((e) => Object.keys(ink.sizes).map((size) => ({ ...e, size })));
    await page.goto('about:blank');
    await page.setContent(
      '<meta charset="utf-8">' + inkCases.map((e) => '<div>' + ink.render(e).svg + '</div>').join(''),
    );
    const out = await page.evaluate(async () => {
      await document.fonts.ready;
      const bad = [];
      for (const svg of document.querySelectorAll('svg')) {
        const b = svg.viewBox.baseVal;
        const boxes = [...svg.querySelectorAll('text')].map((t) => t.getBBox());
        for (const [i, r] of boxes.entries()) {
          if (r.x < 0 || r.y < 0 || r.x + r.width > b.width || r.y + r.height > b.height)
            bad.push([svg.ariaLabel, i, 'overflow']);
          for (const other of boxes.slice(i + 1))
            if (
              r.x < other.x + other.width &&
              other.x < r.x + r.width &&
              r.y < other.y + other.height &&
              other.y < r.y + r.height
            )
              bad.push([svg.ariaLabel, i, 'collision']);
        }
      }
      return bad;
    });
    assert.deepEqual(out, []);
    console.log('PASS ' + inkCases.length + ' SVG renders with bounds and text overlap checks');
    await page.goto(pathToFileURL(path.join(root, 'downloads/studio-v2.html')).href);
    await page.frameLocator('#frame').locator('h2').first().waitFor();
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 810 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.click('#ink');
    await page.locator('#fields input').nth(1).fill('아이디어');
    await page.selectOption('#mode', 'square');
    assert.ok((await page.locator('#drawing svg').getAttribute('viewBox')) === '0 0 1600 1600');
    const download = async (id, name) => {
      const [event] = await Promise.all([page.waitForEvent('download'), page.click(id)]);
      await event.saveAs(file(name));
    };
    await download('#save', 'edit.svg');
    assert.match(fs.readFileSync(file('edit.svg'), 'utf8'), /아이디어/);
    await download('#png', 'edit.png');
    assert.equal(fs.readFileSync(file('edit.png')).readUInt32BE(16), 1080);
    await page.click('#attach');
    await page.locator('#frame:not([hidden])').waitFor();
    await download('#save', 'edit.html');
    await page.goto(pathToFileURL(file('edit.html')).href);
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowLeft');
    assert.match(await page.locator('.slide:visible img').getAttribute('alt'), /아이디어/);
    assert.ok(await page.locator('.slide:visible img').evaluate((img) => img.naturalWidth === 1920));
    assert.deepEqual(errors, []);
    console.log('PASS offline studio, responsive layout, SVG/PNG/HTML export and reopen');
  } finally {
    await browser.close();
  }
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => fs.rmSync(dest, { recursive: true, force: true }));
