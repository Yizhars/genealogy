#!/usr/bin/env python3
"""Name forms: list the spellings to search, and scan saved lists for forms we overlooked.

  python3 tools/name-variants.py Musterwicz [Stefan]    spellings to try, by hand or in a script
  python3 tools/name-variants.py --scan                 every saved list, all surnames in the family's names.json
  python3 tools/name-variants.py --scan Musterwicz      one surname
  python3 tools/name-variants.py --check FILE [FILE...] [--for "NAME"]
                                                        everyone in the family who may be named in a document you read:
                                                        all surnames in the tree, not only the person you looked for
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

HEB = re.compile('[\u05d0-\u05ea]')

def tree():
    """Every surname in the family's tree, with the people who carry it and their first names."""
    out, given = collections.defaultdict(list), collections.Counter()
    for p in json.loads((ROOT / 'site/data/people.json').read_text('utf8')):
        sur, first = [], []
        for text in [p.get('lat') or '', p.get('he') or '']:
            text = re.sub(r'(?i)\bn[ée]e\b|\bborn\b|\bformerly\b|לבית', '/', text)
            for i, part in enumerate(re.split(r'[/(),;]', text)):
                w = re.findall(r"[^\W\d_][^\W\d_'’׳-]*", part)
                if i == 0 and len(w) < 2: first += w; continue   # a first name alone
                if w: sur.append(w[-1]); first += w[:-1]
        for a in p.get('aka') or []:
            w = re.findall(r"[^\W\d_][^\W\d_'’׳-]*", a)
            if len(w) > 1: sur.append(w[-1]); first += w[:-1]
            elif w: (sur if any(dist(w[0].lower(), x.lower()) < 3 and len(w[0]) > 3 for x in sur) else first).append(w[0])
        first = {f.lower() for f in first if len(f) > 1}; given.update(first)
        first |= {x.lower() for g in FIRST for x in g.split() if first & set(g.lower().split())}
        for x in {x for x in sur if len(x) > 2}: out[x].append((p['id'], first))
    known = {x.lower() for g in FIRST for x in g.split()} | set(given)
    return {k: v for k, v in out.items() if k.lower() not in known or len(v) > max(1, given[k.lower()])}  # not a first name that ends an entry

def named(word, name):
    """Is this word of a document the surname? Hebrew also with a short prefix, such as 'and' or 'to'."""
    if HEB.search(name) or HEB.search(word):
        return any(word == f or (len(f) > 2 and word.endswith(f) and re.fullmatch('[והבלמשכ]{1,2}', word[:-len(f)])) for f in family(name))
    return word.lower() in [f.lower() for f in family(name)] or (len(word) > 3 and len(name) > 3 and same(word, name))

def document(text, looked=''):
    """[(surname, line number, line, people whose first name is close by)] for the whole family."""
    names, hits, memo = tree(), [], {}
    for k in SEEN: names.setdefault(k, [])
    skip = {w.lower() for w in re.findall(r'[^\W\d_]+', looked)}
    lines = text.splitlines()
    for i, line in enumerate(lines):
        for w in dict.fromkeys(re.findall(r'[^\W\d_]{3,}', line)):
            if w not in memo: memo[w] = [n for n in names if named(w, n)]
            near = [line] if len(line.split()) > 7 else lines[max(0, i - 1):i + 2]   # a row of a table stands alone
            around = {x.lower() for x in re.findall(r'[^\W\d_]{2,}', ' '.join(near))} - {w.lower()}
            for n in memo[w]:
                who = [pid for pid, first in names[n] if first & around and not (skip and n.lower() in skip and first & skip)]
                hits.append((n, i + 1, line.strip(), who))
    return names, hits

def check(files, looked):
    for f in files:
        if f == '-': text = sys.stdin.read()
        else: text = pathlib.Path(f).read_text('utf8', errors='replace')
        if f.lower().endswith(('.html', '.htm')): text = html.unescape(re.sub(r'<[^>]+>', ' ', text))
        if '\0' in text or text.startswith('%PDF'): print(f'{f}: not a text file. Write out or extract its text first.'); continue
        names, hits = document(text, looked)
        print(f'== {f}: {len(re.findall(chr(92) + "w+", text))} words, checked against {len(names)} surnames')
        by = collections.defaultdict(list)
        head = {}   # one heading for the spellings of one surname
        for n in names: head[n] = next((h for h in head.values() if h.lower() in [x.lower() for x in family(n)] or not HEB.search(n + h) and min(len(n), len(h)) > 3 and same(n, h)), n)
        for n, i, line, who in hits:
            old = next((h for h in by[head[n]] if h[0] == i), None)
            if old: old[2].extend(x for x in who if x not in old[2])
            else: by[head[n]].append((i, line, list(who)))
        for n, v in sorted(by.items(), key=lambda x: (not any(h[2] for h in x[1]), -len(x[1]))):
            who = sorted({p for h in v for p in h[2]})
            print(f'\n{n}: {len(v)} lines' + (f'. First name close by, look first: {", ".join(who)}' if who else ''))
            for i, line, w in sorted(v, key=lambda h: (not h[2], h[0]))[:4]: print(f'  line {i}: {line[:160]}')
        if not by: print('None of them. Unread words and other alphabets are not covered: add such forms to names.json.')
        print()

def test():
    met = [(a, k) for k, v in SEEN.items() for a in v]
    yes = met + [('Bejspielman', 'Beispielmann'), ('Schablon', 'Szablon'), ('Musterwitz', 'Musterwicz'), ('Vymysel', 'Wymysel')]
    no = [('Muster', 'Beispiel'), ('Szablon', 'Szabla'), ('Dugma', 'Dugan')]
    bad = [x for x in yes if not same(*x)] + [('should differ', *x) for x in no if same(*x)]
    tree()  # the tree's names can be read
    if not named('ולדוגמאי', 'דוגמאי') or named('דוגמאית', 'דוגמאי'): bad.append(('Hebrew prefix',))
    # Without the list of met forms, how many does sound alone catch?
    keep = dict(SEEN); SEEN.clear(); alone = [(a, k) for a, k in yes if not same(a, k)]; SEEN.update(keep)
    print('ok' if not bad else f'FAILED {bad}'); print(f'sound alone recognises {len(yes) - len(alone)} of {len(yes)}; needs the list for:', ', '.join(f'{a}/{k}' for a, k in alone)); return bool(bad)

a = sys.argv[1:]
if not a: print(__doc__)
elif a[0] == '--test': sys.exit(test())
elif a[0] == '--scan': scan(a[1:] or list(SEEN) or [n for n in tree() if len(n) > 4 and not HEB.search(n)])
elif a[0] == '--check':
    looked = ''
    if '--for' in a: i = a.index('--for'); looked = ' '.join(a[i + 1:i + 2]); del a[i:i + 2]
    if len(a) < 2: sys.exit('Which file? Use - to paste text.')
    check(a[1:], looked)
else:
    met, more = spellings(a[0]); print('Met in records:', ', '.join(met)); print('Also try:', ', '.join(more) or '-')
    for f in a[1:]:
        print(f'{f}:', '; '.join(g for g in FIRST if f.lower() in g.lower().split()) or 'no list yet')
