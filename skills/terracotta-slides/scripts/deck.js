/* One validated scene for the browser, print and editable PowerPoint. */
(function (root, factory) {
  if (typeof module === 'object') module.exports = factory();
  else root.Lecture = factory();
})(globalThis, function () {
  'use strict';
  const themes = {
    clay: {
      ink: '25211E',
      paper: 'FFFCF7',
      muted: '615951',
      soft: 'F2EAE1',
      accent: 'A84028',
      pale: 'F9E0D3',
      bright: 'FFAB86',
      rule: 'CEBFB0',
    },
    sea: {
      ink: '112E38',
      paper: 'FAFDFC',
      muted: '425965',
      soft: 'E4F0EF',
      accent: '006861',
      pale: 'C9EBE4',
      bright: '75EDD7',
      rule: 'ACC7C5',
    },
    mono: {
      ink: '151515',
      paper: 'FFFFFF',
      muted: '515151',
      soft: 'F2F2F2',
      accent: '383838',
      pale: 'E2E2E2',
      bright: 'F3F3F3',
      rule: 'B4B4B4',
    },
  };
  const types = {
    cover: '표지',
    section: '장 구분',
    compare: '대조',
    steps: '단계',
    timeline: '시간축',
    matrix: '2×2',
    list: '핵심 목록',
    practice: '실습',
    quote: '한 문장',
    metric: '핵심 수치',
    bar: '막대그래프',
    line: '추이',
    table: '표',
    figure: '그림과 해설',
    closing: '마무리',
  };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const pad = (n) => String(n).padStart(2, '0');
  const num = (n) => new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 6 }).format(n);
  const width = (str) =>
    Array.from(str).reduce(
      (a, c) =>
        a +
        (c === ' '
          ? 0.32
          : /[il.,:!|'’]/.test(c)
            ? 0.36
            : /[a-z0-9]/.test(c)
              ? 0.63
              : /[A-Z]/.test(c)
                ? 0.8
                : 1),
      0,
    );
  function check(condition, reason) {
    if (!condition) throw Error(reason);
  }
  function fields(d, keys) {
    check(d && typeof d === 'object' && !Array.isArray(d), '각 입력은 JSON 객체여야 합니다.');
    for (const k of Object.keys(d)) check(keys.includes(k), '알 수 없는 항목 ' + k);
  }
  function word(s, field) {
    check(
      typeof s === 'string' &&
        s.trim() &&
        !/[\x00-\x09\x0b-\x1f\ufffe\uffff]/.test(s) &&
        s.length <= 4000,
      field + '에 문구를 넣으세요.',
    );
    return s.trim();
  }
  function wrap(s, room) {
    const result = [];
    for (const paragraph of s.split('\n')) {
      // Balance ragged edges without chopping Korean words or a number and its unit.
      const words = paragraph.trim().split(/ +/);
      if (words.some((w) => width(w) > room)) return null;
      const cost = Array(words.length + 1).fill(Infinity),
        next = [];
      cost[words.length] = 0;
      for (let i = words.length - 1; i >= 0; i--) {
        let used = 0;
        for (let j = i; j < words.length; j++) {
          used += width(words[j]) + (j > i ? 0.32 : 0);
          if (used > room) break;
          const score = (room - used) ** 2 + cost[j + 1];
          if (score <= cost[i]) {
            cost[i] = score;
            next[i] = j + 1;
          }
        }
      }
      for (let i = 0; i < words.length; i = next[i]) result.push(words.slice(i, next[i]).join(' '));
    }
    return result;
  }
  function fit(s, w, h, big, small) {
    for (let fs = big; fs >= small; fs--) {
      if (width(s) > (w * h) / (fs * fs)) continue;
      const lines = wrap(s, w / (fs * 1.055));
      if (lines && lines.length * fs * 1.29 <= h) return { text: lines.join('\n'), size: fs };
    }
    throw Error('글이 칸을 넘습니다. 문장을 줄이거나 장을 나누세요. “' + s.slice(0, 38) + '”');
  }
  function compile(deck, images = {}) {
    fields(deck, ['title', 'audience', 'author', 'theme', 'slides']);
    const theme = deck.theme ?? 'clay';
    check(typeof theme === 'string' && own(themes, theme), 'theme은 clay, sea, mono 중 하나입니다.');
    const title = word(deck.title, 'title'),
      audience = word(deck.audience, 'audience');
    const author = deck.author === undefined ? '' : word(deck.author, 'author');
    check(Array.isArray(deck.slides) && deck.slides.length >= 1, 'slides 배열에 발표 내용을 넣으세요.');
    let part = 0,
      section = '';
    const slides = deck.slides.map((s, index) => {
      try {
        const { type } = s;
        check(
          typeof type === 'string' && own(types, type),
          'type을 확인하세요. ' + Object.keys(types).join(', '),
        );
        const extra = {
          cover: ['body'],
          section: ['body'],
          quote: ['body'],
          closing: ['body'],
          metric: ['value', 'body'],
          matrix: ['items', 'axes'],
          compare: ['items'],
          steps: ['items'],
          timeline: ['items'],
          list: ['items'],
          practice: ['body', 'items'],
          figure: ['image', 'alt', 'body'],
          table: ['rows'],
          line: ['labels', 'values', 'unit'],
          bar: ['labels', 'values', 'unit'],
        };
        fields(s, [
          'type',
          'section',
          'title',
          'notes',
          'source',
          'example',
          'takeaway',
          ...extra[type],
        ]);
        if (s.section !== undefined) section = word(s.section, 'section');
        if (type === 'section') part++;
        const heading = word(s.title, 'title');
        const notes = s.notes === undefined ? '' : word(s.notes, 'notes');
        const source = s.source === undefined ? '' : word(s.source, 'source');
        if (s.example !== undefined)
          check(typeof s.example === 'boolean', 'example은 true 또는 false입니다.');
        if (source)
          check(
            !/^(미확인|미상|미정|없음|예시|출처 없음|TBD|TODO|unknown|N\/A|[-?]+)$/i.test(source),
            'source에 확인 가능한 자료명을 넣으세요.',
          );
        const claims = [heading, s.body, s.takeaway, s.items, s.rows, s.alt].flat(3).join(' ');
        if (
          ['bar', 'line', 'metric'].includes(type) ||
          (type === 'table' &&
            Array.isArray(s.rows) &&
            s.rows.slice(1).some((r) => Array.isArray(r) && r.some((v) => /^[+-]?[0-9,.]+$/.test(v)))) ||
          /\d\s*(?:%|％|배|만\s*원|억|건|명|달러|포인트)/.test(claims)
        )
          check(
            source || s.example === true,
            '수치의 source를 명시하세요. 실제로 가상 자료인 경우에만 example을 true로 표시하세요.',
          );
        const evidence = [s.example ? '가상 예시' : '', source ? '출처  ' + source : '']
          .filter(Boolean)
          .join('   ·   ');
        const dark = type === 'closing',
          bg = dark ? 'ink' : type === 'section' ? 'soft' : 'paper';
        const fg = dark ? 'paper' : 'ink',
          sub = dark ? 'soft' : 'muted',
          accent = dark ? 'bright' : 'accent';
        const nodes = [];
        const box = (x, y, w, h, color, kind = 'rect') => nodes.push({ kind, x, y, w, h, color });
        const dot = (x, y, d, color) => box(x, y, d, d, color, 'circle');
        function txt(role, value, x, y, w, h, big, small, weight = 500, color = fg, align = 'left') {
          const str = word(value, role),
            fitText = fit(str, w, h, big, small);
          nodes.push({ kind: 'text', role, copy: str, ...fitText, x, y, w, h, weight, color, align });
        }
        const items = (lo, hi) => {
          check(
            Array.isArray(s.items) && s.items.length >= lo && s.items.length <= hi,
            'items에는 ' + (lo === hi ? lo : lo + '~' + hi) + '쌍이 필요합니다.',
          );
          return s.items.map((pair) => {
            check(
              Array.isArray(pair) && pair.length === 2,
              'items의 각 항목은 [이름, 설명] 형식입니다.',
            );
            return pair.map((a) => word(a, 'items'));
          });
        };
        const label = section || (type === 'cover' ? audience : title);
        const hero = ['cover', 'closing', 'quote', 'section'].includes(type);
        txt('section', label, 94, 54, 1380, 50, 27, 23, 700, accent);
        if (!hero) txt('title', heading, 90, 119, 1420, 100, 62, 40, 800);
        if (!hero && s.takeaway) {
          box(94, 724, 1412, 2, 'rule');
          txt('takeaway', s.takeaway, 94, 738, 1412, 66, 33, 25, 700);
        }
        if (hero)
          check(
            s.takeaway === undefined,
            '표지, 장 구분, 한 문장, 마무리에는 takeaway 대신 body를 쓰세요.',
          );
        if (type === 'cover') {
          // A bound notebook: the pages deliberately overlap.
          box(1036, 0, 564, 900, 'ink');
          for (let i = 0; i < 3; i++) {
            const x = 1114 + 45 * i,
              y = 165 + 56 * i;
            box(x, y, 307, 387, ['accent', 'bright', 'paper'][i]);
          }
          for (let i = 0; i < 4; i++) dot(1228, 315 + i * 91, 18, 'ink');
          box(1284, 359, 171, 15, 'ink');
          box(1284, 401, 129, 15, 'ink');
          box(1284, 537, 80, 80, 'accent', 'circle');
          txt('title', heading, 88, 213, 899, 332, 102, 60, 800);
          txt('body', s.body, 94, 556, 875, 135, 39, 28, 500, 'muted');
          if (author) txt('author', author, 94, 728, 870, 57, 29, 23, 700);
        } else if (type === 'section') {
          txt('part', pad(part), 77, 191, 512, 428, 309, 170, 800, 'accent');
          txt('title', heading, 617, 211, 890, 266, 73, 48, 800);
          txt('body', s.body, 620, 492, 870, 181, 38, 28, 500, 'muted');
        } else if (type === 'closing' || type === 'quote') {
          if (type === 'quote') txt('mark', '“', 88, 133, 170, 171, 132, 105, 800, 'accent');
          else {
            for (let i = 0; i < 3; i++) dot(96 + i * 51, 196, 30, i === 2 ? 'bright' : 'muted');
          }
          txt('title', heading, 88, 279, 1412, 302, 91, 54, 800);
          txt('body', s.body, 94, 600, 1380, 144, 38, 28, 500, accent);
        } else if (type === 'compare') {
          items(2, 2).forEach(([a, b], i) => {
            const x = 94 + i * 724;
            box(x, 274, 688, 389, i ? 'pale' : 'soft');
            txt('label', a, x + 44, 313, 602, 75, 36, 27, 700, i ? 'accent' : 'muted');
            txt('detail', b, x + 44, 405, 600, 215, 48, 30, 700);
          });
        } else if (type === 'steps' || type === 'timeline') {
          const rows = items(3, 5),
            w = 1412 / rows.length;
          box(114, 350, 1412 - w, 4, 'rule');
          rows.forEach(([a, b], i) => {
            const x = 94 + i * w,
              last = i === rows.length - 1;
            txt(
              'index',
              type === 'timeline' ? a : pad(i + 1),
              x,
              246,
              w - 26,
              76,
              43,
              24,
              700,
              last ? 'accent' : 'muted',
            );
            dot(x, 332, 40, last ? 'accent' : 'ink');
            if (type === 'steps')
              txt('label', a, x, 403, w - 25, 98, 44, 28, 800, last ? 'accent' : 'ink');
            txt(
              'detail',
              b,
              x,
              type === 'steps' ? 515 : 411,
              w - 34,
              type === 'steps' ? 158 : 221,
              type === 'steps' ? 32 : 39,
              26,
              500,
              'muted',
            );
          });
        } else if (type === 'list' || type === 'practice') {
          const exercise = type === 'practice',
            rows = items(2, exercise ? 3 : 5);
          const h = 420 / rows.length;
          if (exercise) {
            box(94, 253, 654, 425, 'ink');
            txt('body', s.body, 141, 288, 560, 352, 48, 32, 700, 'paper');
          }
          rows.forEach(([a, b], i) => {
            const y = 257 + i * h;
            if (i) box(exercise ? 806 : 94, y - 1, exercise ? 700 : 1412, 2, 'rule');
            if (!exercise) txt('index', pad(i + 1), 94, y, 105, h, 36, 26, 700, 'accent');
            txt(
              'label',
              a,
              exercise ? 806 : 222,
              y,
              exercise ? 167 : 401,
              h - 6,
              exercise ? 32 : 37,
              26,
              700,
              exercise ? 'accent' : 'ink',
            );
            txt('detail', b, exercise ? 997 : 660, y, exercise ? 507 : 843, h - 6, 32, 25, 500, 'muted');
          });
        } else if (type === 'matrix') {
          check(
            Array.isArray(s.axes) && s.axes.length === 4,
            'axes에 왼쪽 열, 오른쪽 열, 위 행, 아래 행 이름을 넣으세요.',
          );
          s.axes.forEach((a, i) =>
            i < 2
              ? txt('axis', a, 337 + 592 * i, 230, 575, 58, 31, 23, 700, 'muted', 'center')
              : txt('axis', a, 93, 304 + (i - 2) * 196, 217, 176, 31, 23, 700, 'muted'),
          );
          items(4, 4).forEach(([a, b], i) => {
            const x = 337 + (i % 2) * 592,
              y = 305 + Math.floor(i / 2) * 196;
            box(x, y, 575, 178, i === 3 ? 'pale' : 'soft');
            txt('label', a, x + 28, y + 15, 518, 61, 34, 26, 700);
            txt('detail', b, x + 28, y + 82, 518, 78, 29, 24, 500, 'muted');
          });
        } else if (type === 'metric') {
          txt('value', s.value, 86, 273, 675, 340, 178, 83, 800, 'accent');
          txt('body', s.body, 808, 286, 683, 329, 44, 29, 600);
        } else if (type === 'bar' || type === 'line') {
          const labels = s.labels,
            values = s.values,
            unit = word(s.unit, 'unit');
          check(
            Array.isArray(labels) &&
              labels.length >= 2 &&
              labels.length <= (type === 'bar' ? 6 : 8) &&
              Array.isArray(values) &&
              values.length === labels.length,
            'labels와 values의 길이를 같게 맞추세요. 막대는 2~6개, 선은 2~8개입니다.',
          );
          check(width(unit) <= 5 && !/[\n"&<>]/.test(unit), '단위는 짧게 쓰세요.');
          labels.forEach((x) =>
            check(
              width(word(x, 'labels')) <= (type === 'bar' ? 9 : 6) && !x.includes('\n'),
              '축 이름을 줄여 주세요.',
            ),
          );
          check(
            new Set(labels).size === labels.length,
            '축 이름이 중복됩니다. 시점이나 범주를 구분하세요.',
          );
          for (const v of values)
            check(
              Number.isFinite(v) && Math.abs(v) <= 999999999 && Number(v.toFixed(6)) === v,
              '수치는 단위를 조정해 소수점 여섯 자리까지 입력하세요.',
            );
          check(
            type === 'line' || values.every((v) => v >= 0),
            '음수 막대는 표 또는 순서가 있는 선그래프를 사용하세요.',
          );
          check(
            values.every(
              (v) => width(num(v) + unit) <= (type === 'bar' ? 9 : 1400 / labels.length / 30),
            ),
            '값과 단위가 너무 깁니다. 단위를 바꾸거나 표를 사용하세요.',
          );
          nodes.push({
            kind: 'chart',
            chart: type,
            labels,
            values,
            unit,
            x: 94,
            y: 252,
            w: 1412,
            h: 428,
          });
        } else if (type === 'table') {
          const rows = s.rows;
          check(
            Array.isArray(rows) &&
              rows.length >= 2 &&
              rows.length <= 6 &&
              Array.isArray(rows[0]) &&
              rows[0].length >= 2 &&
              rows[0].length <= 5,
            '표는 머리글 포함 2~6행, 2~5열입니다.',
          );
          const columns = rows[0].length;
          for (const row of rows) {
            check(Array.isArray(row) && row.length === columns, '각 행의 열 수를 맞추세요.');
            row.forEach((c) =>
              check(
                !word(c, 'rows').includes('\n') && width(c) < (1412 / columns - 50) / 30,
                '표의 문구를 줄이거나 열을 나누세요. ' + c,
              ),
            );
          }
          nodes.push({ kind: 'table', rows, x: 94, y: 264, w: 1412, h: 403 });
        } else if (type === 'figure') {
          const name = word(s.image, 'image'),
            alt = word(s.alt, 'alt');
          check(own(images, name), '같은 폴더에서 그림을 찾을 수 없습니다. ' + name);
          const img = images[name];
          check(
            /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(img.data) && img.w > 0 && img.h > 0,
            'PNG 이미지를 확인하세요.',
          );
          const ratio = Math.min(850 / img.w, 477 / img.h);
          nodes.push({
            kind: 'image',
            data: img.data,
            alt,
            x: 94 + (850 - img.w * ratio) / 2,
            y: 226 + (477 - img.h * ratio) / 2,
            w: img.w * ratio,
            h: img.h * ratio,
          });
          txt('body', s.body, 1002, 258, 495, 402, 42, 28, 600);
        }
        if (evidence)
          txt('evidence', evidence, 94, 816, type === 'cover' ? 883 : 1220, 48, 24, 21, 500, sub);
        if (type !== 'cover')
          txt(
            'page',
            pad(index + 1) + ' / ' + pad(deck.slides.length),
            1332,
            816,
            174,
            48,
            24,
            21,
            500,
            sub,
            'right',
          );
        for (const o of nodes)
          check(
            [o.x, o.y, o.w, o.h].every(Number.isFinite) &&
              o.x >= 0 &&
              o.y >= 0 &&
              o.x + o.w <= 1600.01 &&
              o.y + o.h <= 900.01,
            '캔버스를 벗어난 요소가 있습니다. ' + o.kind,
          );
        return { type, heading, section: label, notes, bg, nodes };
      } catch (e) {
        throw Error(index + 1 + '장 · ' + e.message);
      }
    });
    return { title, author, audience, theme, colors: themes[theme], slides };
  }
  return { types, themes, compile, num };
});
