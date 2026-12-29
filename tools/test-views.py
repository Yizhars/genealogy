#!/usr/bin/env python3
"""Does any site show more than its view allows? Run after changing the builder, a view, or a family's rules.

    node tools/build.mjs && python3 tools/test-views.py
    python3 tools/test-views.py VIEW=FOLDER      also test an exported site

Works separately from the builder: takes the text of every story, note, event, document and lead that a view
should leave out, and looks for it in the finished site. No internet, no packages.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
extra = dict(a.split('=', 1) for a in sys.argv[1:])
bad = 0
fam = {p.parents[2].name: {k: json.loads((p.parent / f'{k}.json').read_text(encoding='utf-8')) for k in ('meta', 'people', 'events', 'sources', 'leads', 'summary', 'updates')}
       | {'moves': json.loads((p.parent / 'moves.json').read_text(encoding='utf-8')) if (p.parent / 'moves.json').exists() else []}
       for p in (ROOT / 'families').glob('*/site/data/meta.json')}


def texts(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for v in o.values():
            yield from texts(v)
    elif isinstance(o, list):
        for v in o:
            yield from texts(v)


for f in sorted((ROOT / 'views').glob('*.json')):
    view, site = json.loads(f.read_text(encoding='utf-8')), Path(extra.get(f.stem, ROOT / 'sites' / f.stem)) / 'data.js'
    if not site.exists():
        print(f'{f.stem}: not built here, not tested')
        continue
    raw = site.read_text(encoding='utf-8')
    data = json.loads(raw[raw.index('{'):raw.rindex('}') + 1])
    shown, checked, found = set(texts(data)), 0, []
    parts = []
    for name, F in fam.items():
        show = view['show'].get(name, 'hide')
        level = {p['id']: show if isinstance(show, str) else show.get(p.get('branch'), show.get('*', 'hide')) for p in F['people']}
        full = lambda ids: all(level[i] == 'full' for i in ids or [])
        allowed, secret = set(), set()
        for p in F['people']:
            (allowed if level[p['id']] == 'full' else secret).update(texts([p.get('story'), p.get('notes'), (p.get('link') or {}).get('why')]))
            if level[p['id']] != 'full':
                prefix = '' if name == view['main'] else name + '--'
                q = next((x for x in data['people'] if x['id'] == prefix + p['id']), None)
                if q and level[p['id']] == 'hide':
                    found.append(f'{name}:{p["id"]} should be hidden')
                if q and (p.get('living') or p['id'] in F['meta'].get('rules', {}).get('maybeLiving', [])) and q.get('years'):
                    found.append(f'{name}:{p["id"]} is living, and years are shown')
        for kind in ('events', 'sources', 'leads'):
            for x in F[kind]:
                keys = [x.get(k) for k in ('title', 'text', 'summary', 'quote', 'translation', 'facts', 'how', 'informant', 'asWritten', 'claim', 'caution', 'settle')]
                (allowed if full(x.get('people')) else secret).update(texts(keys))
        for x in F['moves']:  # who moved where, on the map
            (allowed if full(x['people']) else secret).update(texts([x.get('text')]))
        ends = ROOT / 'families' / name / 'DEAD-ENDS.md'
        cells = [re.sub(r'\*\*|~~|`', '', re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', c)).strip() for l in (ends.read_text(encoding='utf-8').splitlines() if ends.exists() else [])
                 if l.startswith('|') and not re.fullmatch(r'[\s:|-]+', l) for c in l.strip('|').split('|')]
        (allowed if all(v == 'full' for v in level.values()) else secret).update(cells)
        if not all(v == 'full' for v in level.values()):
            secret.update(texts([[b for s in F['summary']['sections'] for b in s['body'] if isinstance(b, str)], [[u['title'], u['summary'], [c['text'] for c in u['changes']]] for u in F['updates']]]))
        parts.append((name, allowed, secret))
    every = {a for _, allowed, _ in parts for a in allowed}
    for name, _, secret in parts:
        secret = {t for t in secret if len(t) > 15 and not any(t in a for a in every)}
        checked += len(secret)
        found += [f'{name}: {t[:90]}' for t in secret if any(t in s for s in shown if len(s) >= len(t))]
    bad += len(found)
    print(f'{f.stem}: {checked} hidden texts looked for, {len(found)} found')
    for x in found[:10]:
        print('   LEAK ' + x)
sys.exit(1 if bad else 0)
