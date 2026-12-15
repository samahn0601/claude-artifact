'use strict';
const $ = (id) => document.getElementById(id);
const deck = structuredClone(samples.deck),
  drawings = structuredClone(samples.ink);
const images = Object.create(null);
const indices = [0, 0];
let isInk = false,
  valid = false,
  result;
const list = () => (isInk ? drawings : deck.slides);
const index = () => indices[Number(isInk)];
const current = () => list()[index()];
const options = (el, choices, value) => {
  el.replaceChildren(...choices.map(([k, v]) => new Option(v, k)));
  el.value = value;
};
const names = {
  section: '구역',
  title: '제목',
  body: '본문',
  takeaway: '한 줄 결론',
  notes: '발표자 메모',
  caption: '캡션',
  center: '중심어',
  unit: '단위',
  source: '출처',
  alt: '그림 설명',
};
function feedback(s, bad = false) {
  $('feedback').textContent = s;
  $('feedback').classList.toggle('error', bad);
}
function update() {
  try {
    if (isInk) {
      result = Stickman.render(current());
      $('drawing').innerHTML = result.svg;
      feedback(result.width + ' × ' + result.height + '  ·  ' + result.description);
    } else {
      deck.title = deck.slides[0].title.replace(/\n/g, ' ');
      const model = Lecture.compile(deck, images);
      result = LectureWeb.html(model);
      const preview = LectureWeb.html({ ...model, slides: [model.slides[index()]] });
      $('frame').srcdoc = preview.replace(
        '</head>',
        '<style>nav{display:none}body{background:white}</style></head>',
      );
      feedback(
        '총 ' +
          deck.slides.length +
          '장  ·  저장한 HTML에서 방향키로 이동하고 N 키로 발표자 메모를 볼 수 있습니다.',
      );
    }
    valid = true;
  } catch (e) {
    valid = false;
    feedback('마지막으로 유효한 미리보기를 표시합니다. ' + e.message, true);
  }
  for (const id of ['save', 'attach', 'png', 'json']) $(id).disabled = !valid;
}
function field(label, obj, key, long = false, numeric = false) {
  const row = document.createElement('label');
  row.textContent = label;
  const input = document.createElement(long ? 'textarea' : 'input');
  if (long) input.rows = 2;
  input.value = obj[key] ?? '';
  if (numeric) input.inputMode = 'decimal';
  input.addEventListener('input', () => {
    obj[key] = numeric ? (input.value.trim() === '' ? null : Number(input.value)) : input.value;
    if (!input.value && ['notes', 'source', 'takeaway', 'section'].includes(key)) delete obj[key];
    update();
  });
  row.append(input);
  $('fields').append(row);
}
function select(i) {
  indices[Number(isInk)] = (i + list().length) % list().length;
  const q = current();
  $('reset').textContent = q.type === 'figure' ? '삽화 장 삭제' : '예시 복원';
  $('slides').setAttribute('aria-pressed', String(!isInk));
  $('ink').setAttribute('aria-pressed', String(isInk));
  $('frame').hidden = isInk;
  $('drawing').hidden = !isInk;
  $('png').hidden = $('attach').hidden = !isInk;
  $('save').textContent = isInk ? 'SVG 저장' : '발표 HTML 저장';
  $('json').hidden = !isInk && !!images['illustration.png'];
  $('editTitle').textContent = isInk ? '삽화 문구' : '슬라이드 문구';
  options(
    $('picker'),
    list().map((s, j) => [
      j,
      String(j + 1).padStart(2, '0') +
        '   ' +
        (isInk ? Stickman.layouts[s.layout][2] : Lecture.types[s.type]),
    ]),
    index(),
  );
  options(
    $('mode'),
    isInk
      ? [
          ['blog', '블로그'],
          ['wide', '와이드'],
          ['square', '정사각형'],
        ]
      : [
          ['clay', '테라코타'],
          ['sea', '청록'],
          ['mono', '흑백'],
        ],
    isInk ? q.size || 'blog' : deck.theme,
  );
  $('fields').replaceChildren();
  for (const k of ['section', 'title', 'body', 'center'])
    if (k in q) field(names[k], q, k, k === 'body' || (k === 'title' && !isInk));
  q.axes?.forEach((s, j) => field(['왼쪽 열', '오른쪽 열', '위 행', '아래 행'][j], q.axes, j));
  q.labels?.forEach((s, j) => {
    field('이름표 ' + (j + 1), q.labels, j);
    if (q.values) field('값 ' + (j + 1), q.values, j, false, true);
  });
  q.items?.forEach((pair, j) => {
    field('항목 ' + (j + 1), pair, 0);
    field('설명 ' + (j + 1), pair, 1, true);
  });
  for (const k of ['unit', 'caption', 'takeaway', 'alt', 'source', 'notes'])
    if (k in q) field(names[k], q, k, k !== 'unit');
  $('fields').scrollTop = 0;
  update();
}
function toggle(ink) {
  isInk = ink;
  select(index());
}
$('ink').onclick = () => toggle(true);
$('slides').onclick = () => toggle(false);
$('picker').onchange = (e) => select(+e.target.value);
$('back').onclick = () => select(index() - 1);
$('forward').onclick = () => select(index() + 1);
$('mode').onchange = (e) => {
  if (isInk) current().size = e.target.value;
  else deck.theme = e.target.value;
  update();
};
$('reset').onclick = () => {
  if (isInk) drawings[index()] = structuredClone(samples.ink[index()]);
  else if (current().type === 'figure') {
    deck.slides.splice(index(), 1);
    delete images['illustration.png'];
  } else {
    deck.slides[index()] = structuredClone(samples.deck.slides.find((s) => s.type === current().type));
  }
  select(index());
};
function save(name, body, type) {
  const link = document.createElement('a');
  const u = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], { type }));
  link.href = u;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(u), 15000);
}
$('save').onclick = () => {
  if (!valid) return;
  if (isInk) save(current().layout + '.svg', result.svg, 'image/svg+xml');
  else save('lecture.html', result, 'text/html');
};
$('json').onclick = () =>
  save(
    isInk ? 'illustration.json' : 'lecture.json',
    JSON.stringify(isInk ? current() : deck, null, 2),
    'application/json',
  );
async function canvas(figure) {
  const img = new Image(),
    url = URL.createObjectURL(new Blob([figure.svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = figure.width;
    c.height = figure.height;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}
$('png').onclick = async () => {
  try {
    const name = current().layout;
    (await canvas(result)).toBlob((blob) =>
      blob ? save(name + '.png', blob) : feedback('PNG 저장에 실패했습니다.', true),
    );
  } catch (e) {
    feedback(e.message, true);
  }
};
$('attach').onclick = async () => {
  try {
    const q = structuredClone(current());
    const fig = Stickman.render({ ...q, size: 'slide' });
    const c = await canvas(fig);
    const picture = { data: c.toDataURL(), w: c.width, h: c.height };
    const item = {
      type: 'figure',
      section: '삽화',
      title: q.title,
      image: 'illustration.png',
      alt: fig.description,
      body: q.caption,
    };
    const existing = deck.slides.findIndex((s) => s.type === 'figure');
    const j = existing < 0 ? deck.slides.length - 1 : existing;
    const next = [...deck.slides];
    next.splice(j, existing < 0 ? 0 : 1, item);
    Lecture.compile({ ...deck, slides: next }, { 'illustration.png': picture });
    deck.slides = next;
    images['illustration.png'] = picture;
    indices[0] = j;
    toggle(false);
    feedback(
      '마무리 앞에 삽화 한 장을 넣었습니다. 다시 넣으면 이 그림이 바뀝니다. 발표 HTML에 그림도 함께 저장됩니다.',
    );
  } catch (e) {
    feedback(e.message, true);
  }
};
toggle(false);
