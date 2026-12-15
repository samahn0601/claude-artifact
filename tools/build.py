"""Build reproducible single-skill archives and a standalone, offline studio."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import hashlib
import json

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'downloads'
SKILLS = ['terracotta-slides', 'stickman-svg']


def read(name):
    return (ROOT / name).read_text('utf-8')


def archive(skill):
    directory = ROOT / 'skills' / skill
    target = OUT / f'{skill}-v2.zip'
    with ZipFile(target, 'w') as bundle:
        for f in sorted(directory.rglob('*')):
            relative = f.relative_to(directory)
            if not f.is_file() or f.is_symlink() or any(p.startswith('.') or p == 'node_modules' for p in relative.parts):
                continue
            if relative.parts[0] not in ('SKILL.md','assets','references','scripts','agents'):
                continue
            if f.suffix not in ('.md','.json','.yaml','.js','.cjs'):
                continue
            info = ZipInfo(f'{skill}/{relative.as_posix()}', (2026,12,15,0,0,0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, f.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
    return target


def studio():
    html = read('studio/template.html')
    libs = '\n'.join(read('skills/' + s) for s in (
        'terracotta-slides/scripts/deck.js', 'terracotta-slides/scripts/web.js',
        'stickman-svg/scripts/ink.js'))
    data = dict(deck=json.loads(read('skills/terracotta-slides/assets/example.json')),
                ink=json.loads(read('examples/illustrations.json')))
    js = read('studio/app.js')
    if '</script' in (libs + js).lower():
        raise ValueError('Escape closing script tags before embedding')
    html = (html.replace('/* STUDIO_CSS */',read('studio/style.css'))
                .replace('/* LIBRARIES */', libs)
                .replace('/* STUDIO_JS */',js)
                .replace('/* SAMPLES */',json.dumps(data, ensure_ascii=False).replace('<',r'\u003c')))
    path = OUT / 'studio-v2.html'
    path.write_bytes(html.encode('utf-8'))
    return path


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    files = [archive(s) for s in SKILLS] + [studio()]
    checksums = [f'{hashlib.sha256(f.read_bytes()).hexdigest()}  {f.name}\n' for f in files]
    (OUT / 'SHA256SUMS-v2.txt').write_bytes(''.join(checksums).encode('ascii'))
    print(''.join(checksums), end='')
