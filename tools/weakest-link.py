#!/usr/bin/env python3
"""Where does the proof stop? Ranks our weak child-to-parent links by how many ancestors depend on them.

    python3 tools/weakest-link.py                 everyone the family's wheel is drawn around
    python3 tools/weakest-link.py --root tamir    one person, by id
    python3 tools/weakest-link.py --gedcom FILE   also save the whole tree as GEDCOM (it holds living people: keep it private)

Add --family NAME, or run it inside a family's folder. With only one family, neither is needed.
Reads its site/data/*.json, changes nothing there, needs no internet.
The checks come from tools/autoresearch-genealogy (MIT licence, see its README).
Grades: Proven = strong. Probable = moderate. Possible and Unresolved = speculative. No grade = unsourced.
"""
import argparse, json, re, sys, tempfile
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'autoresearch-genealogy' / 'scripts'))
from treekit import check, model  # noqa: E402

sys.path.insert(0, str(HERE))
from _family import pick  # noqa: E402

DATA = pick() / 'site' / 'data'
QUAY = {'Proven': 3, 'Probable': 2, 'Possible': 1, 'Unresolved': 0}
MONTHS = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()
TAG = {'birth': 'BIRT', 'death': 'DEAT'}


def load(name):
    return json.loads((DATA / f'{name}.json').read_text(encoding='utf-8'))


def ged_date(event):
    parts = event['date'].split('-')
    text = ' '.join(([str(int(parts[2]))] if len(parts) > 2 else []) + ([MONTHS[int(parts[1]) - 1]] if len(parts) > 1 else []) + parts[:1])
    return ('ABT ' if 'בערך' in (event.get('dateLabel') or '') else '') + text


def ged_name(p):
    lat = re.sub(r'^(dr\.?\s+)?', '', re.sub(r'\([^)]*\)', '', p.get('lat') or p['he']).strip(), flags=re.I)
    first, _, born = lat.partition(' née ')
    words = first.split()
    surname = born.strip() or (words[-1] if len(words) > 1 else '')
    given = ' '.join(words[:-1]) if len(words) > 1 else first
    return f'{" ".join(given.split())} /{surname}/'


def gedcom(people, events):
    families, roles = {}, {}
    for p in people:
        pair = tuple((p.get('parents') or []) + [None, None])[:2]
        if any(pair) and (p.get('link') or {}).get('grade') != 'Disproven':
            families.setdefault(pair, []).append(p['id'])
            for role, who in zip('MF', pair):
                if who:
                    roles[who] = role
    number = {pair: f'F{i}' for i, pair in enumerate(families, 1)}
    out = ['0 HEAD', '1 SOUR FAMILY_ARCHIVE', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8']
    for p in people:
        i = p['id']
        out += [f'0 @{i}@ INDI', f'1 NAME {ged_name(p)}']
        if i in roles:
            out.append(f'1 SEX {roles[i]}')
        dead = False
        for e in events:
            if e.get('type') in TAG and e.get('date') and e['people'][:1] == [i] and e['grade'] in ('Proven', 'Probable'):
                out += [f'1 {TAG[e["type"]]}', f'2 DATE {ged_date(e)}']
                dead |= e['type'] == 'death'
        if not dead and p.get('living') is False:
            out.append('1 DEAT Y')
        for pair, children in families.items():
            if i in pair:
                out.append(f'1 FAMS @{number[pair]}@')
            if i in children:
                out.append(f'1 FAMC @{number[pair]}@')
                grade = (p.get('link') or {}).get('grade')
                if grade:
                    out += ['2 SOUR Family archive', f'3 QUAY {QUAY[grade]}']
    for pair, children in families.items():
        out.append(f'0 @{number[pair]}@ FAM')
        out += [f'1 {tag} @{who}@' for tag, who in zip(('HUSB', 'WIFE'), pair) if who]
        out += [f'1 CHIL @{c}@' for c in children]
    return '\n'.join(out + ['0 TRLR', ''])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--root', action='append', help='person id; may be repeated')
    ap.add_argument('--gedcom', type=Path, help='save the tree as a new GEDCOM file')
    args = ap.parse_args()
    people, events = load('people'), load('events')
    by_id = {p['id']: p for p in people}
    roots = args.root or [x[0] for x in load('meta')['union']['partners']]
    for r in roots:
        if r not in by_id:
            sys.exit(f'No person with the id "{r}".')
    text = gedcom(people, events)
    if args.gedcom:
        if args.gedcom.exists():
            sys.exit(f'{args.gedcom} already exists. Choose another name.')
        args.gedcom.write_text(text, encoding='utf-8')
    with tempfile.TemporaryDirectory() as d:
        path = Path(d) / 'tree.ged'
        path.write_text(text, encoding='utf-8')
        trees = [model.load(path, r) for r in roots]
    label = lambda i: f"{by_id[i].get('lat') or by_id[i]['he']} [{i}]"
    word = {'strong_signal': 'Proven', 'moderate_signal': 'Probable', 'speculative': 'Possible', 'unsourced': 'no grade'}
    steps = {}
    for root, tree in zip(roots, trees):
        r = check.analyze(tree)
        if r.ancestors:
            print(f'{label(root)}: {r.ancestors} ancestors, {r.proved} joined by proven links all the way')
        for s in r.weak_steps:
            group = steps.setdefault(s.child, {'parents': {}, 'behind': set()})
            group['parents'][s.parent] = s.tier
            group['behind'].update(s.behind)
    print('\nWhere the proof stops, biggest first')
    for child, g in sorted(steps.items(), key=lambda x: -len(x[1]['behind'])):
        print(f"{len(g['behind']):>3} ancestors  {label(child)} -> {' and '.join(label(x) for x in g['parents'])}  ({word[next(iter(g['parents'].values()))]})")
    seen = [f"{p.level}: {', '.join(label(i) for i in p.people)}. {p.message} {p.fix}" for p in check.problems(trees[0]) if p.code != 'disproven']
    print('\nDates that cannot be right\n' + ('\n'.join(seen) or 'None found.'))
    pairs = check.mixups(trees[0])
    print('\nSame or nearly the same name: check they are two people\n' + ('\n'.join(f'{label(a)} / {label(b)}' for a, b in pairs) or 'None found.'))


if __name__ == '__main__':
    main()
