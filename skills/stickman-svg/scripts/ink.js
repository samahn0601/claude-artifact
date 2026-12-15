/* DOM-free renderer. Every drawing command is local. Only text nodes accept copy. */
(function (root, factory) {
  if (typeof module === 'object') module.exports = factory();
  else root.Stickman = factory();
})(globalThis, function () {
  'use strict';

  // [minimum labels, maximum labels, Korean name]
  const layouts = {
    flow: [3, 5, '작업 순서'],
    hub: [3, 5, '중심과 가지'],
    compare: [2, 2, '두 선택'],
    matrix: [4, 4, '두 기준'],
    relay: [2, 4, '역할 인계'],
    stairs: [3, 4, '계단'],
    cycle: [3, 5, '순환'],
    funnel: [3, 4, '선별'],
    venn: [3, 3, '교집합'],
    timeline: [3, 5, '시간축'],
    balance: [2, 2, '균형'],
    change: [2, 2, '전과 후'],
    checklist: [3, 5, '점검표'],
    scene: [2, 3, '비유 장면'],
  };
  const sizes = { blog: [1600, 900], wide: [1920, 1080], square: [1080, 1080], slide: [1920, 1080] };
  const shapes = {
    note: 'M-34-45H11L34-22V45H-34Z M11-45V-22H34 M-18-4H17 M-18 13H17 M-18 30H3',
    check: 'M-7-37H-41V41H41V8 M-20-3L-1 18 48-39',
    clock: 'M0-44A44 44 0 1 0 .1-44 M0-24V0L20 10',
    person: 'M0-47A19 19 0 1 1-.1-47 M-37 39Q-35 1 0 1T37 39Z',
    talk: 'M-46-34H46V21H1L-22 41V21H-46Z M-26-15H23 M-26 2H7',
    search: 'M-8-45A34 34 0 1 1-8.1-45 M16 13L49 46',
    book: 'M0-26Q-21-43-48-36V29Q-22 23 0 40Q22 23 48 29V-36Q21-43 0-26V40',
    folder: 'M-48-34H-12L-1-21H48V37H-48Z M-46-9H46',
    idea: 'M-14 19C-14-1-34 1-34-18A34 34 0 0 1 34-18C34 1 14-1 14 19Z M-13 33H13 M-6 46H6',
    pen: 'M-45 44L-39 21 25-43Q30-49 36-43L44-35Q49-30 43-24L-20 39Z M14-31L32-13 M-39 21L-20 39',
    flag: 'M-28 45V-43Q-12-52 5-40T45-41V4Q28 17 7 5T-28 5 M-46 45H-9',
    box: 'M-43-24L0-45 43-24V23L0 46-43 23Z M-43-24L0-3 43-24 M0-3V46 M-24-34L22-12V6',
  };
  const iconNames = Object.keys(shapes);
  const poses = [
    'stand',
    'point',
    'think',
    'walk',
    'read',
    'review',
    'write',
    'sit',
    'cheer',
    'receive',
    'shelve',
    'ai',
  ];
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const esc = (s) =>
    s.replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c],
    );
  const extent = (s) =>
    Array.from(s).reduce(
      (sum, c) => sum + (c === ' ' ? 0.34 : /[a-z0-9]/.test(c) ? 0.63 : /[A-Z]/.test(c) ? 0.8 : 1),
      0,
    );
  function copy(v, max, name) {
    if (
      typeof v !== 'string' ||
      !v.trim() ||
      /[\x00-\x1f\ufffe\uffff]/.test(v) ||
      extent(v.trim()) > max
    )
      throw Error(name + '에 한 줄로 한글 ' + max + '자 이내의 문구를 넣으세요.');
    return v.trim();
  }
  function validate(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input))
      throw Error('그림 한 장을 JSON 객체로 입력하세요.');
    const { layout, size = 'blog', labels, icons, actors, axes, focus } = input;
    if (!own(layouts, layout) || typeof layout !== 'string')
      throw Error('layout을 고르세요. ' + Object.keys(layouts).join(', '));
    if (!own(sizes, size) || typeof size !== 'string')
      throw Error('size는 blog, wide, slide, square 중 하나입니다.');
    const [lo, hi] = layouts[layout];
    if (!Array.isArray(labels) || labels.length < lo || labels.length > hi)
      throw Error(
        layout +
          '의 labels 개수를 ' +
          (lo === hi ? lo : lo + '~' + hi) +
          '개로 맞추세요. 내용이 많으면 장면을 나누세요.',
      );
    const keys = [
      'title',
      'layout',
      'labels',
      'size',
      'caption',
      'description',
      'icons',
      'actors',
      'focus',
      'axes',
      'center',
      'note',
    ];
    for (const k of Object.keys(input)) if (!keys.includes(k)) throw Error('알 수 없는 항목 ' + k);
    const useIcons = [
      'flow',
      'hub',
      'compare',
      'stairs',
      'cycle',
      'timeline',
      'scene',
      'matrix',
      'balance',
    ].includes(layout);
    if (
      icons !== undefined &&
      (!useIcons ||
        !Array.isArray(icons) ||
        icons.length !== labels.length ||
        icons.some((k) => !iconNames.includes(k)))
    )
      throw Error('아이콘을 쓰는 구도에는 이름표마다 하나씩 고르세요. ' + iconNames.join(', '));
    if (
      actors !== undefined &&
      (!['relay', 'change', 'compare'].includes(layout) ||
        !Array.isArray(actors) ||
        actors.length !== labels.length ||
        actors.some((p) => !poses.includes(p)))
    )
      throw Error('actors는 relay, change, compare에서 이름표 수에 맞춥니다. ' + poses.join(', '));
    if (
      (layout === 'matrix') !== (axes !== undefined) ||
      (axes !== undefined && (!Array.isArray(axes) || axes.length !== 4))
    )
      throw Error('matrix에만 axes 네 개를 넣으세요. 왼쪽 열, 오른쪽 열, 위 행, 아래 행 순서입니다.');
    if ((layout === 'hub') !== (input.center !== undefined))
      throw Error('hub에만 중심 문구 center를 넣으세요.');
    if (
      focus !== undefined &&
      (!Number.isInteger(focus) ||
        focus < 1 ||
        focus > labels.length ||
        ![
          'stairs',
          'flow',
          'relay',
          'cycle',
          'timeline',
          'matrix',
          'compare',
          'hub',
          'checklist',
          'change',
          'scene',
        ].includes(layout))
    )
      throw Error('focus는 강조할 이름표의 순번입니다. 이 구도와 항목 수를 확인하세요.');
    return {
      layout,
      size,
      icons,
      actors,
      focus,
      title: copy(input.title, 50, 'title'),
      labels: labels.map((s, i) =>
        copy(s, layout === 'checklist' ? 15 : layout === 'venn' ? 5 : 7, 'labels[' + i + ']'),
      ),
      caption: copy(input.caption, 69, 'caption'),
      note: input.note === undefined ? '' : copy(input.note, 18, 'note'),
      description: input.description === undefined ? '' : copy(input.description, 300, 'description'),
      axes: axes?.map((s) => copy(s, 6, 'axes')),
      center: layout === 'hub' ? copy(input.center, 7, 'center') : '',
    };
  }
  function autoIcon(s, i) {
    const dictionary = [
      [/질문|대화|의견|회의|요청|발표/, 'talk'],
      [/검토|조사|검색|발견|분석|탐색/, 'search'],
      [/결정|완료|확정|마감|점검|할 일|선택|승인/, 'check'],
      [/시기|시간|기한|날짜|분기|주차/, 'clock'],
      [/담당|사람|친구|팀원|고객/, 'person'],
      [/수정|편집|저술|쓰기|작성/, 'pen'],
      [/아이디어|발상|생각|가설/, 'idea'],
      [/보관|수집|정리|모으/, 'folder'],
      [/독서|읽기|책|학습/, 'book'],
      [/기록|메모|초안|문서|원고/, 'note'],
      [/목표|출발|시작|도착/, 'flag'],
    ];
    return dictionary.find(([re]) => re.test(s))?.[1] || ['note', 'search', 'pen', 'folder', 'check'][i];
  }

  function render(input) {
    const v = validate(input);
    const { layout, labels, axes, focus } = v,
      n = labels.length;
    const [width, height] = sizes[v.size],
      H = v.size === 'square' ? 1600 : 900;
    const mid = H / 2 - 26,
      dy = H === 1600 ? 1.34 : 1,
      y = (t) => mid + t * dy;
    const ink = '#141414',
      paper = '#ffffff',
      tint = '#ececea';
    const parts = [];
    const add = (s) => parts.push(s);
    const pen = (w, fill = 'none', color = ink) =>
      'style="fill:' +
      fill +
      ';stroke:' +
      (w ? color : 'none') +
      ';stroke-width:' +
      w +
      ';stroke-linecap:round;stroke-linejoin:round"';
    const path = (d, w = 4.8, fill = 'none', color) =>
      add('<path d="' + d + '" ' + pen(w, fill, color) + '/>');
    const rect = (x, z, w, h, fill = paper, r = 14, l = 4.4) =>
      add(
        '<rect x="' +
          x +
          '" y="' +
          z +
          '" width="' +
          w +
          '" height="' +
          h +
          '" rx="' +
          r +
          '" ' +
          pen(l, fill) +
          '/>',
      );
    const circle = (x, z, r, fill = paper, w = 4.6) =>
      add('<circle cx="' + x + '" cy="' + z + '" r="' + r + '" ' + pen(w, fill) + '/>');
    const group = (x, z, k, fn) => {
      add('<g transform="translate(' + x + ' ' + z + ') scale(' + k + ')">');
      fn();
      add('</g>');
    };
    const line = (x, z, u, t, w = 4.6) => path('M' + x + ' ' + z + 'L' + u + ' ' + t, w);
    function text(x, z, s, sz = 44, room = 500, plain = false, align = 'middle') {
      const fs = Math.min(plain ? sz : Math.round(sz * 1.12), Math.floor(room / (extent(s) * 1.05)));
      if (fs < 26) throw Error('문구가 너무 깁니다. 짧게 다듬어 주세요. ' + s);
      const family =
        (plain ? '' : 'Gaegu, "Nanum Pen Script", ') +
        '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';
      add(
        '<text x="' +
          x +
          '" y="' +
          (z + fs * 0.35) +
          '" text-anchor="' +
          align +
          '" style="font-family:' +
          esc(family) +
          ';font-size:' +
          fs +
          'px;font-weight:' +
          (plain ? 500 : 700) +
          ';fill:' +
          ink +
          ';stroke:none">' +
          esc(s) +
          '</text>',
      );
    }
    function arrow(x, z, u, t, w = 6) {
      const a = Math.atan2(t - z, u - x);
      line(x, z, u, t, w);
      for (const da of [-0.68, 0.68])
        line(u, t, u - 22 * Math.cos(a + da), t - 22 * Math.sin(a + da), w);
    }
    function icon(x, z, i, k = 1) {
      const id = v.icons?.[i] || autoIcon(labels[i], i);
      group(x, z, k, () => path(shapes[id], 5.3));
    }
    function eyes(x, z) {
      for (const dx of [-8, 8]) circle(x + dx, z, 3.3, ink, 0);
    }
    // Coordinate origin is the point between the feet. Props follow the hands.
    function actor(x, z, pose = 'stand', k = 1) {
      group(x, z, k, () => {
        if (pose === 'ai') {
          path('M-21-45L-28 0M21-45L28 0M-40-96L-70-63M40-96L68-114');
          circle(0, -85, 51, tint);
          eyes(1, -87);
          path('M61-135l4-12M79-124l13-6', 3.8);
          return;
        }
        const lean =
          { walk: 12, think: 6, read: 7, receive: 7, shelve: 7, review: 12, write: 11, sit: 8 }[pose] ||
          0;
        circle(lean, -165, 25);
        eyes(lean + (lean ? 8 : 1), -166);
        path('M' + lean + ' -140L0 -68');
        if (pose === 'sit') path('M0-68H50L64 0M-36-109V-61H18M-21-61V0');
        else path(pose === 'walk' ? 'M-56-12L-19-29 0-68 34-41 51 0' : 'M-36 0L0-68 36 0');
        const arms = {
          stand: 'M-45-71L0-120 45-71',
          point: 'M-40-72L0-120 78-128',
          think: 'M-4-84L-29-96 4-119 30-94 20-140',
          walk: 'M-47-86L9-120 38-92 63-110',
          read: 'M-29-76L6-122 46-85',
          review: 'M-35-69L9-118 48-91 69-117',
          cheer: 'M-60-172L0-120 60-172',
          write: 'M-38-76L8-119 36-81 65-81',
          sit: 'M7-120L44-91H85',
          receive: 'M4-120L33-85H74M4-120L28-115 55-127',
          shelve: 'M4-120L47-144 73-143M4-120L31-103 66-110',
        };
        path(arms[pose]);
        if (pose === 'receive') {
          rect(40, -121, 76, 33, paper, 4, 4);
          path('M110-113H57Q49-105 57-96H110', 3);
        } else if (pose === 'shelve') {
          rect(91, -198, 101, 197, paper, 2, 4);
          path(
            'M91-102H192M110-104V-175H134V-104M135-104V-182H152V-104M155-104V-170H178V-104M111-2V-77H141V-2M145-2L156-72 176-69 165-2',
            3.5,
          );
          path('M63-108L74-173 96-169 85-104Z', 4, tint);
          line(72, -147, 91, -144, 3);
        } else if (pose === 'read') {
          path('M20-111L60-102 48-49 8-58Z', 4, paper);
          path('M27-97l21 5M24-86l20 5', 3);
        } else if (pose === 'review') {
          line(62, -108, 81, -136, 6);
          circle(92, -154, 23);
          path('M82-154q1-9 10-10', 2.8);
        } else if (pose === 'think') {
          path('M35-202q4-19 20-11q15 8 1 20q-6 5-6 12', 4);
          circle(50, -170, 2.8, ink, 0);
        } else if (pose === 'write' || pose === 'sit') {
          const b = pose === 'sit' ? -87 : -78;
          path('M35 ' + b + 'h96l17-57H92L75 ' + b, 4, paper);
          path('M-63 ' + (b + 4) + 'H162M-50 ' + (b + 4) + 'V0M142 ' + (b + 4) + 'V0', 4.7);
        } else if (pose === 'cheer') path('M-34-200l-11-13M0-207V-223M34-200l11-13', 3.5);
      });
    }
    const shade = (i, last = true) => (i + 1 === (focus || (last ? n : 0)) ? tint : paper);
    const spread = (i, a, b) => a + ((b - a) * i) / (n - 1);
    rect(0, 0, 1600, H, paper, 0, 0);
    if (v.note)
      text(
        layout === 'scene' ? 420 : 800,
        H === 1600 ? 136 : 48,
        v.note,
        38,
        layout === 'scene' ? 664 : 1250,
      );
    switch (layout) {
      case 'stairs': {
        const w = 1400 / n,
          bottom = y(275);
        for (let i = 0; i < n; i++) {
          const x = 100 + i * w,
            top = y(115 - (i * 274) / (n - 1));
          rect(x, top, w, bottom - top, shade(i), 0);
          text(x + w / 2, top + 65, labels[i], 46, w - 36);
          icon(x + w * 0.65, top - 78, i, 1.18);
          if (!i) actor(x + w * 0.26, top - 2, 'walk', 1.04);
          if (i === n - 1) {
            line(x + w * 0.31, top - 3, x + w * 0.31, top - 123);
            path('M' + (x + w * 0.31) + ' ' + (top - 122) + 'q25-15 57 3v37q-28-16-57-2Z', 4, ink);
          }
        }
        break;
      }
      case 'flow':
      case 'relay':
      case 'change': {
        const flow = layout === 'flow',
          r = n === 2 ? 390 : n === 3 ? 267 : 194,
          gap = (1600 - 2 * r) / (n - 1);
        const scale = v.actors?.includes('shelve')
          ? 1
          : v.actors?.some((p) => ['write', 'sit', 'receive'].includes(p))
            ? 1.08
            : n === 2
              ? 1.48
              : n === 3
                ? 1.29
                : 1.08;
        for (let i = 0; i < n; i++) {
          const x = r + i * gap,
            b = y(43),
            t = flow ? 96 : 132;
          if (i < n - 1) arrow(x + t + 18, mid - 50, x + gap - t - 18, mid - 50);
          if (flow) {
            rect(x - 91, mid - 140, 182, 182, shade(i), 25);
            icon(x, mid - 49, i, 1.16);
            if (!i) actor(x - 39, mid - 142, 'point', 0.77);
          } else {
            const pose =
              v.actors?.[i] ||
              (layout === 'change'
                ? ['think', 'cheer'][i]
                : /^(?:AI|인공지능)/i.test(labels[i])
                  ? 'ai'
                  : ['read', 'review', 'point', 'stand'][i]);
            const k =
              pose === 'shelve' ? 1 : ['write', 'sit'].includes(pose) ? Math.min(1.09, scale) : scale;
            actor(
              x -
                (pose === 'shelve'
                  ? 72
                  : ['write', 'sit'].includes(pose)
                    ? 50
                    : ['review', 'receive'].includes(pose)
                      ? 24
                      : 0) *
                  k,
              b,
              pose,
              k,
            );
            line(x - 117, b + 4, x + 117, b + 4, 3.4);
          }
          if (!flow && shade(i) === tint) rect(x - gap * 0.44, y(140) - 42, gap * 0.88, 84, tint, 42, 0);
          text(x, y(140), labels[i], 52, Math.min(gap * 0.82, 472));
        }
        break;
      }
      case 'hub':
      case 'cycle': {
        const orbit = layout === 'cycle',
          radiusY = 237 * dy;
        const points = labels.map((_, i) => {
          const a = (2 * Math.PI * i) / n - Math.PI / 2;
          return [800 + 548 * Math.cos(a), mid + radiusY * Math.sin(a)];
        });
        points.forEach(([x, z], i) => {
          if (!orbit) return line(800, mid, x, z, 3.4);
          const [u, t] = points[(i + 1) % n],
            dx = u - x,
            dz = t - z;
          const f = Math.min(182 / Math.abs(dx), 119 / Math.abs(dz));
          arrow(x + dx * f, z + dz * f, u - dx * f, t - dz * f, 5.5);
        });
        if (orbit) actor(768, mid + 85, 'review', 0.98);
        else {
          rect(610, mid - 57, 380, 114, tint, 57);
          text(800, mid, v.center, 49, 333);
        }
        points.forEach(([x, z], i) => {
          rect(x - 149, z - 90, 298, 180, shade(i, orbit), 29);
          icon(x, z - 30, i, 0.76);
          text(x, z + 49, labels[i], 40, 259);
        });
        break;
      }
      case 'compare': {
        line(800, y(-252), 800, y(252), 3);
        for (let i = 0; i < 2; i++) {
          const x = i ? 1150 : 450;
          const wide = v.actors?.some((p) => ['shelve', 'sit', 'write'].includes(p));
          actor(
            x - (wide ? 167 : 111),
            y(45),
            v.actors?.[i] || ['think', 'point'][i],
            wide ? 1.03 : 1.23,
          );
          rect(x + 50, y(45) - 167, 172, 167, shade(i), 21);
          icon(x + 136, y(45) - 83, i, 1.12);
          text(x, y(158), labels[i], 53, 540);
        }
        break;
      }
      case 'matrix': {
        const w = 495,
          h = 222 * dy,
          a = 466,
          b = mid - h + 52;
        for (let i = 0; i < 4; i++) {
          const x = a + (i % 2) * w,
            z = b + Math.floor(i / 2) * h;
          rect(x, z, w, h, shade(i, false), 0, 4);
          if (i < 2) text(x + w / 2, b - 74, axes[i], 39, w - 32);
          if (i % 2 === 0) text(278, z + h / 2, axes[2 + i / 2], 39, 280);
          icon(x + w / 2, z + h / 2 - 34, i, 0.86);
          text(x + w / 2, z + h / 2 + 58, labels[i], 46, w - 32);
        }
        break;
      }
      case 'venn': {
        const r = 326,
          d = 176;
        for (const x of [800 - d, 800 + d]) circle(x, mid, r, 'none');
        path(
          'M800 ' +
            (mid - Math.sqrt(r * r - d * d)) +
            'a326 326 0 0 1 0 ' +
            2 * Math.sqrt(r * r - d * d) +
            'a326 326 0 0 1 0 ' +
            -2 * Math.sqrt(r * r - d * d) +
            'Z',
          4.6,
          tint,
        );
        text(472, mid, labels[0], 46, 260);
        text(800, mid, labels[1], 46, 230);
        text(1128, mid, labels[2], 46, 260);
        actor(153, mid + 201, 'point', 1.17);
        break;
      }
      case 'funnel': {
        const h = (472 * dy) / (n - 1);
        for (let i = 0; i < n - 1; i++) {
          const z = y(-266) + i * h,
            w = 562 - (294 * i) / (n - 1),
            e = w - 294 / (n - 1);
          path(
            'M' +
              (800 - w) +
              ' ' +
              z +
              'h' +
              2 * w +
              'L' +
              (800 + e) +
              ' ' +
              (z + h - 16) +
              'h' +
              -2 * e +
              'Z',
            4.4,
          );
          text(800, z + h / 2 - 9, labels[i], 47, 536);
        }
        rect(542, y(252) - 48, 516, 99, tint, 46);
        text(800, y(252), labels[n - 1], 45, 464);
        actor(161, y(44), 'point', 1.2);
        break;
      }
      case 'timeline': {
        arrow(92, mid, 1500, mid, 5);
        labels.forEach((s, i) => {
          const x = spread(i, 219, 1381),
            side = i % 2 ? 1 : -1;
          line(x, mid, x, y(side * 94), 3.5);
          circle(x, mid, 16, shade(i) === tint ? ink : paper);
          icon(x, y(side * 155), i);
          text(x, y(side * 255), s, 43, 319);
        });
        break;
      }
      case 'balance': {
        const z = y(-107);
        path('M698 ' + y(251) + 'L800 ' + z + 'L902 ' + y(251) + 'Z', 5, tint);
        line(353, z, 1247, z, 8);
        circle(800, z, 18, paper, 5);
        for (let i = 0; i < 2; i++) {
          const x = i ? 1247 : 353,
            b = z + 234;
          path('M' + (x - 190) + ' ' + b + 'L' + x + ' ' + z + 'L' + (x + 190) + ' ' + b + 'Z', 4);
          path('M' + (x - 190) + ' ' + b + 'q190 136 380 0Z', 5, paper);
          icon(x, b - 80, i, 1.04);
          text(x, b + 139, labels[i], 47, 456);
        }
        break;
      }
      case 'checklist': {
        actor(319, y(145), 'review', 1.66);
        const h = Math.min(163, 579 / n) * dy;
        labels.forEach((s, i) => {
          const z = mid + (i - (n - 1) / 2) * h;
          rect(594, z - 32, 64, 64, shade(i, false), 10);
          if (i + 1 === focus) path('M606 ' + z + 'l20 19 43-58', 7);
          text(718, z, s, 45, 733, false, 'start');
        });
        break;
      }
      case 'scene': {
        const base = y(142);
        line(118, base, 1482, base, 4.6);
        actor(717, base - 2, 'sit', 1.72);
        const coords = [
          [325, base - 107],
          [1305, base - 108],
          [1029, base - 361],
        ];
        labels.forEach((s, i) => {
          const [x, z] = coords[i];
          icon(x, z, i, 1.85);
          if (i === 2) {
            line(x - 144, z + 97, x + 104, z + 97);
            line(x - 123, z + 97, x - 123, z + 126);
          }
          if (i + 1 === focus) path('M' + (x + 103) + ' ' + (z - 75) + 'l28-19m-18 49 34-4', 5);
          text(x, z - (i === 2 ? 120 : 142), s, 42, i === 1 ? 280 : 400);
        });
        break;
      }
    }
    const cap = v.caption;
    if (v.size !== 'slide') {
      if (extent(cap) > 43) {
        const words = cap.split(' '),
          halfway = extent(cap) / 2;
        let left = '';
        while (words.length > 1 && extent(left) < halfway) left += (left ? ' ' : '') + words.shift();
        if (!left || extent(left) > 44 || extent(words.join(' ')) > 44)
          throw Error('caption을 줄이거나 중간에 띄어쓰기를 넣어 주세요.');
        text(800, H - 88, left, 32, 1460, true);
        text(800, H - 43, words.join(' '), 32, 1460, true);
      } else text(800, H - 68, cap, 33, 1460, true);
    }
    let relation = labels.join(' → ');
    if (layout === 'cycle') relation += ' → ' + labels[0];
    if (layout === 'hub') relation = v.center + '의 가지는 ' + labels.join(', ');
    if (layout === 'venn') relation = labels[0] + ' · ' + labels[2] + '의 공통점은 ' + labels[1];
    if (layout === 'matrix')
      relation = labels
        .map((s, i) => axes[i % 2] + ' / ' + axes[2 + Math.floor(i / 2)] + ' = ' + s)
        .join(', ');
    if (['scene', 'balance', 'compare', 'checklist'].includes(layout)) relation = labels.join(' · ');
    const description = [v.description, relation, focus && '강조 항목 ' + labels[focus - 1], v.note, cap]
      .filter(Boolean)
      .map((t, i, a) => (i === a.length - 1 || /[.!?。]$/.test(t) ? t : t + '.'))
      .join(' ');
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="0 0 1600 ' +
      H +
      '" style="max-width:100%;height:auto" role="img" lang="ko" aria-label="' +
      esc(v.title) +
      '"><title>' +
      esc(v.title) +
      '</title><desc>' +
      esc(description) +
      '</desc>\n' +
      parts.join('\n') +
      '\n</svg>';
    return { svg, description, width, height, title: v.title };
  }
  return { layouts, sizes, iconNames, poses, render, validate };
});
