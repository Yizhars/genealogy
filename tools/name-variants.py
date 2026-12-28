#!/usr/bin/env python3
"""Name forms: list the spellings to search, and scan saved lists for forms we overlooked.

  python3 tools/name-variants.py Musterwicz [Stefan]    spellings to try, by hand or in a script
  python3 tools/name-variants.py --scan                 every saved list, all surnames in the family's names.json
  python3 tools/name-variants.py --scan Musterwicz      one surname
  python3 tools/name-variants.py --test                 forms already met in records must be recognised
Add --family NAME if there is more than one family.

A match is only a reason to look. It never proves that two people are the same.
"""
import sys, re, html, json, unicodedata, pathlib, collections
sys.dont_write_bytecode = True
from _family import pick
ROOT = pick()  # --scan reads this family's saved lists
# Forms met in records, for this family: families/<family>/names.json. Not all are sound-alikes: clerks also wrote quite different names.
SEEN = json.loads((ROOT / 'names.json').read_text('utf8')) if (ROOT / 'names.json').exists() else {}
# One person could use several of these in different languages. Extend tools/first-names.json with what you meet.
FIRST = json.loads((pathlib.Path(__file__).resolve().parent / 'first-names.json').read_text('utf8'))
SWAP = [('sch', 'sz'), ('sch', 'sh'), ('sch', 's'), ('sch', 'ś'), ('sz', 'sch'), ('ei', 'aj'), ('ei', 'ej'), ('ei', 'ai'), ('ei', 'ey'), ('ei', 'i'), ('ei', 'ein'),
        ('w', 'v'), ('cz', 'tch'), ('cz', 'tz'), ('cz', 'c'), ('ff', 'f'), ('a', 'e'), ('ch', 'h'), ('ch', 'kh'), ('th', 't'), ('tz', 'c'), ('nz', 'nc'), ('ł', 'l'), ('ks', 'x'),
        ('jo', 'ja'), ('j', 'y'), ('ski', 'ska'), ('ski', 'sky'), ('er', 'r'), ('h', 'g'), ('b', 'p'), ('d', 't')]

def sound(w):
    """Reduce a name to its rough sound, across Polish, German and English spelling."""
    w = w.lower().replace('ł', 'l').replace('ö', 'e').replace('ü', 'i')
    w = ''.join(c for c in unicodedata.normalize('NFD', w) if not unicodedata.combining(c))
    for a, b in (('tsch', 'C'), ('tch', 'C'), ('sch', 'S'), ('sz', 'S'), ('sh', 'S'), ('cz', 'C'), ('tz', 'C'), ('ts', 'C'), ('kh', 'h'), ('ch', 'h'), ('ph', 'f'), ('th', 't'),
                 ('eyn', 'A'), ('ein', 'A'), ('ain', 'A'), ('ajn', 'A'), ('ejn', 'A'), ('ayn', 'A'), ('ei', 'A'), ('ai', 'A'), ('aj', 'A'), ('ay', 'A'), ('ej', 'A'), ('ey', 'A'),
                 ('nz', 'nC'), ('nc', 'nC'), ('x', 'ks'), ('w', 'v'), ('y', 'i'), ('j', 'i'), ('ae', 'e'), ('c', 'C')):
        w = w.replace(a, b)
    w = re.sub(r's(?=[aeiou]f|avsk)', 'S', w)
    return re.sub(r'(.)\1+', r'\1', re.sub(r'(sk)[aie]$', r'\1', w))

def dist(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        q = [i]
        for j, y in enumerate(b, 1): q.append(min(p[j] + 1, q[-1] + 1, p[j - 1] + (x != y)))
        p = q
    return p[-1]

def family(name):
    for k, v in SEEN.items():
        if name.lower() in [x.lower() for x in [k] + v]: return [k] + v
    return [name]

def same(word, name):
    """True when word sounds like the name or one of its forms: one sound apart, none for short names."""
    s = sound(word)
    for f in family(name):
        t = sound(f)
        if s == t or (len(t) >= 7 and abs(len(s) - len(t)) < 2 and s[0] == t[0] and dist(s, t) == 1): return True
    return False

def spellings(name):
    met = family(name); out = list(met); low = name.lower()
    one = {low.replace(a, b, 1) for a, b in SWAP if a in low}
    two = {w.replace(a, b, 1) for w in one for a, b in SWAP if a in w}
    good = sorted((w for w in one | two if w != low and same(w, name)), key=lambda w: (w not in one, w))
    out += [w.capitalize() for w in good if w.capitalize() not in out]
    return met, out[len(met):]

def scan(names):
    files = [p for d in ('research', 'site/originals') for p in (ROOT / d).rglob('*') if p.suffix in ('.txt', '.html') and p.stat().st_size < 8e6]
    hits = {n: collections.defaultdict(set) for n in names}; memo = {}
    for p in files:
        t = p.read_text(errors='ignore')
        if p.suffix == '.html': t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
        for w in set(re.findall(r'[^\W\d_]{5,}', t)):
            k = w.lower()
            if k not in memo: memo[k] = [n for n in names if same(k, n)]
            for n in memo[k]: hits[n][k].add(str(p.relative_to(ROOT)))
    print(f'{len(files)} saved lists and pages read')
    for n in names:
        new = {k: v for k, v in hits[n].items() if k not in [x.lower() for x in family(n)]}
        print(f'\n{n}: {len(new)} other forms')
        for k, v in sorted(new.items(), key=lambda x: -len(x[1])): print(f'  {k:18} {len(v):3} files, e.g. {sorted(v)[0]}')

def test():
    met = [(a, k) for k, v in SEEN.items() for a in v]
    yes = met + [('Bejspielman', 'Beispielmann'), ('Schablon', 'Szablon'), ('Musterwitz', 'Musterwicz'), ('Vymysel', 'Wymysel')]
    no = [('Muster', 'Beispiel'), ('Szablon', 'Szabla'), ('Dugma', 'Dugan')]
    bad = [x for x in yes if not same(*x)] + [('should differ', *x) for x in no if same(*x)]
    # Without the list of met forms, how many does sound alone catch?
    keep = dict(SEEN); SEEN.clear(); alone = [(a, k) for a, k in yes if not same(a, k)]; SEEN.update(keep)
    print('ok' if not bad else f'FAILED {bad}'); print(f'sound alone recognises {len(yes) - len(alone)} of {len(yes)}; needs the list for:', ', '.join(f'{a}/{k}' for a, k in alone)); return bool(bad)

a = sys.argv[1:]
if not a: print(__doc__)
elif a[0] == '--test': sys.exit(test())
elif a[0] == '--scan': scan(a[1:] or list(SEEN))
else:
    met, more = spellings(a[0]); print('Met in records:', ', '.join(met)); print('Also try:', ', '.join(more) or '-')
    for f in a[1:]:
        print(f'{f}:', '; '.join(g for g in FIRST if f.lower() in g.lower().split()) or 'no list yet')
