'use strict';
const scale = 120; // 1,600 units across a 13 1/3-inch widescreen slide
const pos = (o) => ({ x: o.x / scale, y: o.y / scale, w: o.w / scale, h: o.h / scale });
const scheme = {
  ink: 'tx1',
  paper: 'bg1',
  muted: 'tx2',
  soft: 'bg2',
  accent: 'accent1',
  pale: 'accent2',
  bright: 'accent3',
  rule: 'accent4',
};
function textStyle(o) {
  return {
    ...pos(o),
    fontSize: o.size * 0.58,
    bold: o.weight >= 700,
    align: o.align,
    valign: 'middle',
    margin: 0,
    paraSpaceAfter: 0,
    paraSpaceBefore: 0,
    breakLine: false,
    wrap: false,
    color: scheme[o.color],
    lang: 'ko-KR',
  };
}
async function colorTheme(ppt, c, zip) {
  const archive = await zip.loadAsync(await ppt.write({ outputType: 'nodebuffer' }));
  const part = 'ppt/theme/theme1.xml';
  const tags = {
    dk1: c.ink,
    lt1: c.paper,
    dk2: c.muted,
    lt2: c.soft,
    accent1: c.accent,
    accent2: c.pale,
    accent3: c.bright,
    accent4: c.rule,
    accent5: c.ink,
    accent6: c.muted,
    hlink: c.accent,
    folHlink: c.muted,
  };
  const palette = Object.entries(tags)
    .map(([key, hex]) => '<a:' + key + '><a:srgbClr val="' + hex + '"/></a:' + key + '>')
    .join('');
  const xml = await archive.file(part).async('string');
  const styled = xml
    .replace(
      /<a:clrScheme [\s\S]*?<\/a:clrScheme>/,
      '<a:clrScheme name="Lecture">' + palette + '</a:clrScheme>',
    )
    .replace(
      /<a:font script="Hang" typeface="[^"]*"\s*\/>/g,
      '<a:font script="Hang" typeface="Malgun Gothic"/>',
    );
  if (!styled.includes(palette))
    throw Error('PowerPoint 테마를 적용할 수 없습니다. pptxgenjs 4.x를 확인하세요.');
  archive.file(part, styled);
  // Keep only OOXML parts. Empty directory entries confuse some co-editors.
  for (const [name, part] of Object.entries(archive.files)) if (part.dir) delete archive.files[name];
  return archive.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

module.exports = async function powerpoint(model) {
  let Pptx, Zip;
  try {
    Pptx = require('pptxgenjs');
    Zip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] }));
  } catch {
    throw Error('PowerPoint 출력에는 pptxgenjs 4.x와 함께 설치되는 jszip이 필요합니다.');
  }
  const ppt = new Pptx(),
    c = model.colors;
  ppt.layout = 'LAYOUT_WIDE';
  ppt.author = model.author || 'Terracotta Slides';
  ppt.subject = model.audience;
  ppt.title = model.title;
  ppt.company = '';
  ppt.theme = { headFontFace: 'Malgun Gothic', bodyFontFace: 'Malgun Gothic', lang: 'ko-KR' };
  const layouts = new Map(),
    seen = new Set();
  let section, previous;
  for (const s of model.slides) {
    const heading = s.nodes.find((o) => o.role === 'title');
    const key = [s.bg, heading.x, heading.y, heading.size, heading.w, heading.h].join('-');
    if (!layouts.has(key)) {
      const name = 'Frame-' + (layouts.size + 1);
      ppt.defineSlideMaster({
        title: name,
        background: { color: c[s.bg] },
        objects: [
          {
            placeholder: {
              options: { name: 'heading', type: 'title', ...textStyle(heading) },
              text: '',
            },
          },
        ],
      });
      layouts.set(key, name);
    }
    if (previous !== s.section) {
      previous = section = s.section;
      let i = 2;
      while (seen.has(section)) section = s.section + ' (' + i++ + ')';
      seen.add(section);
      ppt.addSection({ title: section });
    }
    const slide = ppt.addSlide({ masterName: layouts.get(key), sectionTitle: section });
    slide.background = { color: c[s.bg] };
    for (const [j, o] of s.nodes.entries()) {
      const objectName = (o.role || o.kind) + ' ' + (j + 1);
      if (o.kind === 'text') {
        if (o.role === 'title')
          slide.addText(o.text, { placeholder: 'heading', objectName, lang: 'ko-KR' });
        else slide.addText(o.text, { ...textStyle(o), objectName, isTextBox: true });
      } else if (o.kind === 'image') {
        slide.addImage({ ...pos(o), data: o.data, altText: o.alt, objectName });
      } else if (o.kind === 'table') {
        const rows = o.rows.map((row, i) =>
          row.map((text) => ({
            text,
            options: {
              bold: !i,
              fill: { color: scheme[i ? (i % 2 ? 'soft' : 'paper') : 'ink'] },
              color: scheme[i ? 'ink' : 'paper'],
            },
          })),
        );
        slide.addTable(rows, {
          ...pos(o),
          objectName,
          autoPage: false,
          rowH: o.h / scale / rows.length,
          fontSize: 16,
          margin: [0, 0.14, 0, 0.14],
          valign: 'middle',
          border: { type: 'none' },
          lang: 'ko-KR',
        });
      } else if (o.kind === 'chart') {
        const bar = o.chart === 'bar',
          values = o.values,
          unit = o.unit;
        const range = Math.max(0, ...values) - Math.min(0, ...values);
        const unitFormat =
          '#,##0' +
          (values.some((x) => !Number.isInteger(x)) ? '.######' : '') +
          '"' +
          unit.replace(/"/g, '""') +
          '"';
        slide.addChart(
          bar ? ppt.ChartType.bar : ppt.ChartType.line,
          [{ name: unit, labels: [...o.labels], values: [...values] }],
          {
            ...pos(o),
            objectName,
            barDir: 'bar',
            barGrouping: 'clustered',
            showLegend: false,
            showTitle: false,
            showValue: true,
            dataLabelPosition: bar ? 'outEnd' : 't',
            dataLabelFormatCode: unitFormat,
            dataLabelColor: c.ink,
            dataLabelFormatFontFace: '+mn-lt',
            dataLabelFormatFontSize: 16,
            catAxisLabelFontFace: '+mn-lt',
            catAxisLabelFontSize: 16,
            catAxisLabelColor: c.ink,
            catAxisOrientation: bar ? 'maxMin' : 'minMax',
            catAxisLabelPos: 'low',
            catAxisLineShow: false,
            valAxisLineShow: false,
            valAxisLabelPos: 'none',
            catAxisMajorTickMark: 'none',
            valAxisMajorTickMark: 'none',
            valGridLine: { style: 'none' },
            valAxisMinVal: Math.min(0, ...values),
            valAxisMaxVal: Math.max(0, ...values) + (range || 1) * 0.29,
            chartColors: bar
              ? values.map((_, i) => (i === values.length - 1 ? c.accent : c.muted))
              : [c.accent],
            lineSize: 4,
            lineDataSymbol: 'circle',
            lineDataSymbolSize: 10,
            showMarker: true,
            lineSmooth: false,
            showCatName: false,
            showSerName: false,
          },
        );
      } else {
        // Backdrops, notebook pages, rules and the dots on the timeline share a plane by design.
        slide.addShape(o.kind === 'circle' ? ppt.ShapeType.ellipse : ppt.ShapeType.rect, {
          ...pos(o),
          line: { transparency: 100 },
          fill: { color: scheme[o.color] },
          objectName,
        });
      }
    }
    if (s.notes) slide.addNotes(s.notes);
  }
  return colorTheme(ppt, c, Zip);
};
