#!/usr/bin/env python3
"""Does every "Proven" really have an original behind it? A list to review, not a pass/fail test.

    python3 tools/check-evidence.py

Add --family NAME, or run it inside a family's folder. With only one family, neither is needed.
Reads its site/data/*.json, changes nothing, needs no internet. Lists:
  1. Proven child-to-parent links with no source, other than an index, that lists the child and a parent together
  2. Proven events that rest on an index or a page we never opened
  3. people no source names
  4. direct ancestors with a missing parent, nearest generation first
  5. sources that share one web address: two records, or one record entered twice?
  6. saved scans with no note on whether they may be published ("publish": yes, no or ask)

A line here is a question. A Proven link can still be right when several records prove it together: then its "why" should say so.
Ideas 2 to 5 come from the checks in github.com/Tracery-Genealogy/genealogy-toolkit. The code is our own.
"""
import json
from collections import defaultdict

from _family import pick

DATA = pick() / 'site' / 'data'
people, events, sources, meta = (json.loads((DATA / f'{n}.json').read_text(encoding='utf-8'))
                                 for n in ('people', 'events', 'sources', 'meta'))
P = {p['id']: p for p in people}
S = {s['id']: s for s in sources}


def index_only(s):
    """No image of the record was read. Any wording with "index" counts, so a partly read index is listed too."""
    return 'מפתח' in (s.get('type') or '') + (s.get('readFrom') or '') or bool(s.get('notOpened'))


def name(i):
    return f"{P[i].get('lat') or P[i]['he']} [{i}]"


def show(title, rows):
    print(f'\n{title}: {len(rows)}')
    for r in rows:
        print('  ' + r)


rows = []
for p in people:
    if (p.get('link') or {}).get('grade') != 'Proven' or p['link'].get('basis') == 'firsthand':
        continue
    for q in filter(None, p.get('parents') or []):
        both = [s for s in sources if {p['id'], q} <= set(s.get('people') or [])]
        if not any(not index_only(s) for s in both):
            rows.append(f"{name(p['id'])} -> {name(q)}: " + ('index only: ' + ', '.join(s['id'] for s in both) if both else 'no source lists both'))
show('1. Proven links without an original that names child and parent together', rows)

show('2. Proven events resting on an index only',
     [f"{e['id']} {e.get('date') or ''} {', '.join(e['people'])}: {', '.join(e['sources'])}" for e in events
      if e['grade'] == 'Proven' and all(index_only(S[i]) for i in e['sources'])])

show('Known from first-hand testimony, no record read yet',
     [f"{name(p['id'])}: {p['link']['why']}" for p in people if (p.get('link') or {}).get('basis') == 'firsthand'])

named = {i for s in sources for i in s.get('people') or []} | {i for e in events for i in e['people']}
show('3. People no source or event names', [name(p['id']) for p in people if p['id'] not in named])

gen, todo = {}, [(i, 0) for i, _ in meta['union']['partners']]
while todo:
    i, g = todo.pop(0)
    if i in gen:
        continue
    gen[i] = g
    todo += [(q, g + 1) for q in P[i].get('parents') or [] if q]
ends = sorted((g, i) for i, g in gen.items() if len([q for q in P[i].get('parents') or [] if q]) < 2)
show('4. Direct ancestors with a missing parent', [f'{g} up  {name(i)}' for g, i in ends])

urls = defaultdict(list)
for s in sources:
    if s.get('url'):
        urls[s['url']].append(s['id'])
show('5. Sources sharing one web address', [f"{', '.join(v)}  {u}" for u, v in urls.items() if len(v) > 1])

show('6. Scans without a publishing note', [s['id'] for s in sources if (s.get('image') or s.get('originals')) and not s.get('publish')])
