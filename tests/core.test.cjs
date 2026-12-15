'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const ink = require('../skills/stickman-svg/scripts/ink');
const lecture = require('../skills/terracotta-slides/scripts/deck');
const web = require('../skills/terracotta-slides/scripts/web');
const examples = require('../examples/illustrations.json');
const slides = require('../skills/terracotta-slides/assets/example.json');
const layouts = require('../examples/layouts.json');
const png = { data: 'data:image/png;base64,iVBORw0KGgo=', w: 1600, h: 900 };
const mixed = { ...slides, slides: [...slides.slides, ...layouts] };
const graph = slides.slides.find((s) => s.type === 'bar');
const single = (s) => lecture.compile({ ...slides, slides: [s] });

test('each illustration works independently at all sizes and legal item counts', () => {
  assert.deepEqual(new Set(examples.map((q) => q.layout)), new Set(Object.keys(ink.layouts)));
  for (const e of examples) {
    const [lo, hi] = ink.layouts[e.layout];
    for (let n = lo; n <= hi; n++)
      for (const size of Object.keys(ink.sizes)) {
        const spec = {
          layout: e.layout,
          labels: Array.from({ length: n }, (_, i) => '표시' + i),
          title: '점검',
          caption: '한글 예시',
          size,
          axes: e.axes,
          center: e.center,
        };
        const result = ink.render(spec);
        assert.deepEqual([result.width, result.height], ink.sizes[size]);
        assert.equal(result.svg, ink.render(spec).svg);
        assert.ok(!/NaN|undefined|<script|<foreignObject|@import|url\(|\sid=/.test(result.svg));
        for (const label of spec.labels) assert.ok(result.svg.includes('>' + label + '</text>'));
        assert.equal(result.svg.includes('>한글 예시</text>'), size !== 'slide');
      }
  }
});
test('long descriptions carry the relationship and never invent a return step', () => {
  const cycle = ink.render(examples.find((q) => q.layout === 'cycle'));
  assert.match(cycle.description, /낭독 → 초안/);
  const matrix = ink.render(examples.find((q) => q.layout === 'matrix'));
  assert.match(matrix.description, /공유용 \/ 완료 = 배포본/);
  const relay = {
    layout: 'relay',
    labels: ['책 받기', '검토', '서가'],
    actors: ['receive', 'review', 'shelve'],
    title: '반납 안내',
    description: '서가에 꽂는다.',
    caption: '반납 절차',
  };
  assert.doesNotMatch(ink.render(relay).description, /\.\./);
  assert.doesNotMatch(ink.render(examples[0]).description, /기한 → 메모/);
});
test('reject extra, missing or invalid illustration data', () => {
  for (const change of [
    { layout: 'toString' },
    { layout: 'venn' },
    { labels: ['하나'] },
    { focus: 0 },
    { size: 'A4' },
    { actors: [] },
    { icons: ['x'] },
    { layout: 'matrix' },
    { note: '\x00' },
    { labels: ['지나치게긴이름표', '가', '나', '라'] },
    { unknown: 5 },
  ])
    assert.throws(() => ink.render({ ...examples[0], ...change }));
});
test('embedded text stays text in SVG, HTML, titles and notes', () => {
  const unsafe = '</title><script>1</script>';
  const svg = ink.render({ ...examples[0], title: unsafe, caption: '<방법> & "검토"' }).svg;
  assert.ok(!svg.includes(unsafe));
  assert.match(svg, /&lt;방법&gt; &amp;/);
  const deck = single({ ...slides.slides[0], notes: '</template>' + unsafe, body: 'A & B' });
  assert.equal((web.html(deck).match(/<script>/g) || []).length, 1);
  assert.ok(web.html(deck).includes('A &amp; B'));
});
test('15 layouts and 3 themes share the same validated content', () => {
  assert.deepEqual(new Set(mixed.slides.map((q) => q.type)), new Set(Object.keys(lecture.types)));
  for (const theme of Object.keys(lecture.themes)) {
    const d = lecture.compile({ ...mixed, theme }, { 'stairs.png': png });
    assert.equal(d.slides.length, 15);
    assert.equal(
      d.slides[1].nodes.find((n) => n.role === 'detail').text,
      '신청서 문구를\n고치기로 했다.',
    );
    assert.equal(d.slides.at(-1).nodes.find((n) => n.kind === 'image').alt, layouts.at(-1).alt);
    assert.equal((web.html(d).match(/<section /g) || []).length, 15);
    for (const s of d.slides)
      for (const node of s.nodes) {
        assert.ok(node.x >= 0 && node.y >= 0 && node.x + node.w <= 1600.01 && node.y + node.h <= 900.01);
        if (node.kind === 'text') assert.ok(node.size >= 21);
      }
  }
});
test('numeric claims, bad values and impossible layout do not pass silently', () => {
  for (const override of [
    { source: undefined, example: false },
    { values: [1, null, 3] },
    { values: [1, -1, 3] },
    { values: [0, 0, 1e-9] },
    { values: [1, 2] },
    { labels: ['월', '월', '수'] },
    { title: '원고'.repeat(65) },
    { type: 'not-a-type' },
  ])
    assert.throws(() => single({ ...graph, ...override }), /1장/);
  assert.throws(
    () => single({ type: 'quote', title: '실적은 35% 늘었다', body: '성과 보고' }),
    /source/,
  );
  assert.throws(
    () => single({ type: 'table', title: '실적', rows: [['첫째', '둘째'], ['하나']] }),
    /열 수/,
  );
  assert.throws(
    () =>
      single({
        type: 'table',
        title: '건수',
        rows: [
          ['월', '화'],
          ['8', '0'],
        ],
      }),
    /source/,
  );
  assert.throws(() => single({ ...graph, example: false, source: '미확인' }), /source/);
});
test('zero is preserved, signed trends keep order, synthetic examples stay visible', () => {
  const d = single({ ...graph, labels: ['월', '화', '수'], values: [8, 0, 5], unit: '권' });
  assert.match(web.html(d), /월 8권, 화 0권, 수 5권/);
  assert.match(web.html(d), /가상 예시/);
  assert.doesNotMatch(web.html(single({ ...graph, values: [0, 0, 0] })), /NaN|Infinity/);
  const trend = single({ ...graph, type: 'line', values: [-2.5, 0, 1.5] });
  assert.deepEqual(trend.slides[0].nodes.find((n) => n.kind === 'chart').values, [-2.5, 0, 1.5]);
});
test('contrast of primary, secondary and accent text stays at least 4.5 to 1', () => {
  function luminance(hex) {
    return hex
      .match(/../g)
      .map((s) => parseInt(s, 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
      .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
  }
  for (const c of Object.values(lecture.themes)) {
    for (const [fg, bg] of [
      ['ink', 'paper'],
      ['ink', 'soft'],
      ['muted', 'paper'],
      ['muted', 'soft'],
      ['accent', 'paper'],
      ['accent', 'pale'],
      ['accent', 'soft'],
      ['bright', 'ink'],
      ['soft', 'ink'],
    ]) {
      const a = luminance(c[fg]),
        b = luminance(c[bg]);
      assert.ok((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5, c[fg] + ' / ' + c[bg]);
    }
  }
});
test('image input must be a sibling PNG, with no external reads or silent overwrite on error', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lecture-test-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const src = path.join(tmp, 'draft.json'),
    out = path.join(tmp, 'deck.html');
  fs.writeFileSync(out, 'before');
  for (const image of ['../sample.png', 'https://example.org/path.png', '../test.svg']) {
    fs.writeFileSync(src, JSON.stringify({ ...slides, slides: [{ ...layouts.at(-1), image }] }));
    assert.throws(
      () =>
        execFileSync(
          process.execPath,
          [path.resolve(__dirname, '../skills/terracotta-slides/scripts/render.cjs'), src, out],
          { stdio: 'pipe' },
        ),
      /PNG/,
    );
    assert.equal(fs.readFileSync(out, 'utf8'), 'before');
  }
});
