(function (root, factory) {
  if (typeof module === 'object') module.exports = factory(require('./deck.js'));
  else root.LectureWeb = factory(root.Lecture);
})(globalThis, function (deck) {
  'use strict';
  const { num } = deck;
  const esc = (s) =>
    s.replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const rect = (o) => 'left:' + o.x + 'px;top:' + o.y + 'px;width:' + o.w + 'px;height:' + o.h + 'px;';
  function chart(o, c) {
    const { values: vs, labels, unit } = o,
      n = vs.length;
    const max = Math.max(...vs, 0),
      min = Math.min(...vs, 0);
    const desc = labels.map((s, i) => s + ' ' + num(vs[i]) + unit).join(', ');
    const text = (x, y, t, align = 'middle', fill = c.ink) =>
      '<text x="' +
      x +
      '" y="' +
      y +
      '" font-weight="600" font-size="27" text-anchor="' +
      align +
      '" fill="#' +
      fill +
      '">' +
      esc(t) +
      '</text>';
    const parts = [];
    if (o.chart === 'bar') {
      const h = o.h / n;
      vs.forEach((v, i) => {
        const x = 313,
          y = h * (i + 0.5),
          w = (v / (max || 1)) * 807;
        parts.push(text(0, y + 9, labels[i], 'start'));
        if (v)
          parts.push(
            '<rect x="' +
              x +
              '" y="' +
              (y - h * 0.25) +
              '" width="' +
              w +
              '" height="' +
              h * 0.5 +
              '" fill="#' +
              (i === n - 1 ? c.accent : c.muted) +
              '"/>',
          );
        parts.push(text(x + w + 20, y + 9, num(v) + unit, 'start'));
      });
    } else {
      const Y = (v) => 338 - (269 * (v - min)) / (max - min || 1);
      const points = vs.map((v, i) => [((i + 0.5) * o.w) / n, Y(v)]);
      parts.push('<path d="M5 ' + Y(0) + 'h1399" stroke="#' + c.rule + '" stroke-width="3"/>');
      parts.push(
        '<polyline points="' +
          points.map((p) => p.join(',')).join(' ') +
          '" fill="none" stroke="#' +
          c.accent +
          '" stroke-width="7" stroke-linejoin="round"/>',
      );
      points.forEach(([x, y], i) => {
        parts.push('<circle cx="' + x + '" cy="' + y + '" r="11" fill="#' + c.accent + '"/>');
        parts.push(text(x, y - 25, num(vs[i]) + unit), text(x, 403, labels[i], 'middle', c.muted));
      });
    }
    return (
      '<svg role="img" aria-label="' +
      esc(desc) +
      '" style="' +
      rect(o) +
      '" viewBox="0 0 1412 428"><title>' +
      esc(desc) +
      '</title>' +
      parts.join('') +
      '</svg>'
    );
  }
  function node(o, c) {
    if (o.kind === 'chart') return chart(o, c);
    if (o.kind === 'image')
      return '<img style="' + rect(o) + '" alt="' + esc(o.alt) + '" src="' + o.data + '">';
    if (o.kind === 'table')
      return (
        '<table style="' +
        rect(o) +
        '">' +
        o.rows
          .map(
            (row, i) =>
              '<tr>' +
              row
                .map((s) => (i ? '<td>' + esc(s) + '</td>' : '<th scope="col">' + esc(s) + '</th>'))
                .join('') +
              '</tr>',
          )
          .join('') +
        '</table>'
      );
    if (o.kind !== 'text')
      return (
        '<i aria-hidden="true" style="' +
        rect(o) +
        'background:#' +
        c[o.color] +
        (o.kind === 'circle' ? ';border-radius:50%' : '') +
        '"></i>'
      );
    const tag = o.role === 'title' ? 'h2' : 'p';
    return (
      '<' +
      tag +
      ' data-role="' +
      o.role +
      '" style="' +
      rect(o) +
      'font-size:' +
      o.size +
      'px;font-weight:' +
      o.weight +
      ';text-align:' +
      o.align +
      ';color:#' +
      c[o.color] +
      '"><span>' +
      esc(o.text) +
      '</span></' +
      tag +
      '>'
    );
  }
  function slide(s, c, i) {
    // Keep the conclusion after the evidence in the DOM, regardless of paint order.
    const ordered = s.nodes.slice().sort((a, b) => order(a) - order(b));
    function order(o) {
      return { takeaway: 1, evidence: 2, page: 3 }[o.role] || 0;
    }
    return (
      '<section class="slide" aria-label="' +
      (i + 1) +
      '장" style="background:#' +
      c[s.bg] +
      '">' +
      ordered.map((o) => node(o, c)).join('') +
      '</section>'
    );
  }
  function player() {
    const $ = (id) => document.getElementById(id);
    const slides = Array.from(document.querySelectorAll('.slide'));
    let page = 0;
    const setScale = () => {
      const k = Math.min($('stage').clientWidth / 1600, $('stage').clientHeight / 900);
      $('stage').style.setProperty('--k', k);
    };
    function show(i) {
      page = Math.max(0, Math.min(slides.length - 1, i));
      slides.forEach((s, j) => {
        s.hidden = j !== page;
      });
      $('status').textContent = page + 1 + ' / ' + slides.length;
      $('status').setAttribute(
        'aria-label',
        page + 1 + '장 ' + slides[page].querySelector('h2').innerText,
      );
      $('prev').disabled = !page;
      $('next').disabled = page === slides.length - 1;
      $('memo').textContent = $('note' + page).content.textContent || '이 장은 메모가 없습니다.';
    }
    function notes() {
      $('memo').hidden = !$('memo').hidden;
      $('notes').setAttribute('aria-pressed', String(!$('memo').hidden));
      setScale();
    }
    async function screen() {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        $('full').hidden = true;
      }
    }
    $('prev').onclick = () => show(page - 1);
    $('next').onclick = () => show(page + 1);
    $('notes').onclick = notes;
    $('full').onclick = screen;
    if (!document.fullscreenEnabled) $('full').hidden = true;
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ' && e.target.tagName === 'BUTTON') return;
      switch (e.key.toLowerCase()) {
        case 'arrowright':
        case 'pagedown':
        case ' ':
          show(page + 1);
          break;
        case 'arrowleft':
        case 'pageup':
          show(page - 1);
          break;
        case 'home':
          show(0);
          break;
        case 'end':
          show(slides.length - 1);
          break;
        case 'n':
          notes();
          break;
        case 'f':
          screen();
          break;
        default:
          return;
      }
      e.preventDefault();
    });
    new ResizeObserver(setScale).observe($('stage'));
    show(0);
    setScale();
  }
  function html(model) {
    const c = model.colors;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'">
<title>${esc(model.title)}</title><style>
*{box-sizing:border-box;margin:0}
body{height:100vh;height:100dvh;display:flex;flex-direction:column;background:#191919;color:white;font-family:"Gmarket Sans","Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif}
main{flex:1;position:relative;min-height:0;overflow:hidden}
.slide{width:1600px;height:900px;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(var(--k,0.5));color:#${c.ink};line-height:1.24}
.slide>*{position:absolute}
.slide p,.slide h2{display:flex;flex-direction:column;justify-content:center;white-space:pre;letter-spacing:-.017em}
.slide table{border-collapse:collapse;table-layout:fixed;font-size:28px;white-space:nowrap}
.slide th,.slide td{text-align:left;padding:0 18px}
.slide th{background:#${c.ink};color:#${c.paper}}
.slide tr:nth-child(even){background:#${c.soft}}
.slide tr{border-bottom:2px solid #${c.rule}}
button{font:inherit;color:inherit;background:none;min-height:44px;min-width:44px;padding:4px 12px;border:none;cursor:pointer}
button:focus-visible{outline:2px solid white;outline-offset:-3px}button:disabled{opacity:.4;cursor:default}
button:hover:enabled,button[aria-pressed=true]{background:#383838}
nav{display:flex;align-items:center;justify-content:center;gap:6px;font-size:15px;padding:6px 0}
output{min-width:58px;text-align:center;font-variant-numeric:tabular-nums}
#memo{background:#282828;padding:18px 6vw;overflow:auto;max-height:30vh;line-height:1.6;white-space:pre-wrap}
@media(max-width:459px){nav{gap:0;font-size:13px}button{padding:3px 7px}}
@page{size:1600px 900px;margin:0}
@media print{
html,body,main{display:block;height:auto;overflow:visible;background:white;print-color-adjust:exact;-webkit-print-color-adjust:exact}
nav,#memo{display:none}
.slide,.slide[hidden]{display:block!important;position:relative;inset:auto;transform:none;break-after:page}
.slide:last-child{break-after:auto}
}
</style></head><body>
<main id="stage" aria-label="발표">${model.slides.map((s, i) => slide(s, c, i)).join('')}</main>
<aside id="memo" hidden aria-label="발표자 메모"></aside>
<nav aria-label="발표 제어"><button id="prev" aria-label="이전 장" title="왼쪽 방향키">←</button><output id="status" aria-live="polite"></output><button id="next" aria-label="다음 장" title="오른쪽 방향키">→</button><button id="notes" aria-pressed="false" title="N">메모</button><button id="full" title="F">전체 화면</button></nav>
${model.slides.map((s, i) => '<template id="note' + i + '">' + esc(s.notes) + '</template>').join('')}
<script>(${player.toString()})();<\/script></body></html>`;
  }
  return { html, slide };
});
