#!/usr/bin/env python3
"""The search log: what was looked for, where, when and what came back, also when nothing did.

  python3 tools/search-log.py find NAME [WORD...]    before a search: was it done already? Also looks in DEAD-ENDS.md and BACKLOG.md
  python3 tools/search-log.py add --who "NAME" --where "SITE OR ARCHIVE" --result none [more]     after a search
  python3 tools/search-log.py open                   books half read, blocked searches, and "none" without a control search
  python3 tools/search-log.py stats                  which ways of searching find things in this family
  python3 tools/search-log.py --test
Add --family NAME if there is more than one family.

The table is families/<family>/SEARCH-LOG.csv. It opens in a spreadsheet. One row for each search; rows are only added.
  --result   found | lead | none | not-covered | blocked      only "none" means we looked and it wasn't there
  --how      paper | relative | image | parents | book | broad | other     the steps of "Where to search first"
  --place --years --forms (spellings tried) --read (what was read) --left (what is still unread)
  --control (a name known to be there, and whether it came back) --link --note --round --date
No ID numbers, home addresses or other private details.
"""
import argparse, collections, csv, datetime, re, sys, tempfile
from pathlib import Path
sys.dont_write_bytecode = True

COLUMNS = ['date', 'round', 'who', 'forms', 'where', 'place', 'years', 'how', 'result', 'read', 'left', 'control', 'link', 'note']
RESULTS = ['found', 'lead', 'none', 'not-covered', 'blocked']
HOW = ['paper', 'relative', 'image', 'parents', 'book', 'broad', 'other']


def rows(log):
    if not log.exists():
        return []
    with open(log, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def add(log, row):
    new = not log.exists() or not log.stat().st_size
    row = {c: ' '.join(str(row.get(c) or '').split()) for c in COLUMNS}
    row = {c: "'" + v if v[:1] in '=+@' and v else v for c, v in row.items()}   # a spreadsheet would run it as a formula
    with open(log, 'a', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, COLUMNS, lineterminator='\n')
        if new:
            w.writeheader()
        w.writerow(row)
    return row


def line(r):
    parts = [r['date'], r['result'].upper(), r['who'], r['where'], r['place'], r['years']]
    extra = [f'{c}: {r[c]}' for c in ('forms', 'read', 'left', 'control', 'note', 'link') if r[c]]
    return ' | '.join(p for p in parts if p) + ''.join('\n    ' + e for e in extra)


def find(home, words):
    has = lambda text: all(w.lower() in text.lower() for w in words)
    done = [r for r in rows(home / 'SEARCH-LOG.csv') if has(' '.join(v or '' for v in r.values() if isinstance(v, str)))]
    notes = [(n, i, t.strip()) for n in ('DEAD-ENDS.md', 'BACKLOG.md') if (home / n).exists()
             for i, t in enumerate((home / n).read_text('utf-8').splitlines(), 1) if has(t)]
    return done, notes


def still_open(all_rows):
    """The last row for the same person, source, place and years decides."""
    last = {}
    for r in all_rows:
        last[tuple(r[c].lower() for c in ('who', 'where', 'place', 'years'))] = r
    v = list(last.values())
    return {'Half read': [r for r in v if r['left']], 'Blocked': [r for r in v if r['result'] == 'blocked' and not r['left']],
            '"None" without a control search': [r for r in v if r['result'] == 'none' and not r['control'] and not r['left']]}


def test():
    log = Path(tempfile.mkdtemp()) / 'SEARCH-LOG.csv'
    base = {'date': '2026-01-02', 'who': 'Tamir Dugmai', 'where': 'Example Archive', 'years': '1930-1935'}
    add(log, {**base, 'result': 'none', 'forms': 'Dugmai, "Dugmay"\nDogmai', 'left': 'pages 40-60'})
    add(log, {**base, 'who': 'זלדה דוגמאי', 'result': 'none', 'how': 'broad'})
    add(log, {**base, 'who': '=1+1', 'result': 'blocked'})
    r = rows(log)
    assert len(r) == 3 and r[0]['forms'] == 'Dugmai, "Dugmay" Dogmai' and r[2]['who'] == "'=1+1", r
    o = still_open(r)
    assert [len(x) for x in o.values()] == [1, 1, 1], o
    add(log, {**base, 'result': 'none', 'control': 'Amos: found'})   # the rest was read later
    assert not still_open(rows(log))['Half read']
    assert len(find(log.parent, ['dugmai', 'archive'])[0]) == 2 and len(find(log.parent, ['זלדה'])[0]) == 1
    print('search log: ok')


def main():
    if sys.argv[1:] == ['--test']:
        return test()
    if len(sys.argv) < 2 or sys.argv[1] in ('-h', '--help'):
        return print(__doc__)
    from _family import pick
    home = pick()
    log, what, rest = home / 'SEARCH-LOG.csv', sys.argv[1], sys.argv[2:]
    if what == 'find' and rest:
        done, notes = find(home, rest)
        print(f'Search log: {len(done)}')
        for r in done:
            print('  ' + line(r))
        print(f'\nNotes: {len(notes)}')
        for n, i, t in notes:
            print(f'  {n}:{i}: {t[:240]}')
        if not done and not notes:
            print('\nNo earlier search under this spelling. Try the other forms too.')
    elif what == 'add':
        a = argparse.ArgumentParser(prog='search-log.py add')
        a.add_argument('--who', required=True); a.add_argument('--where', required=True)
        a.add_argument('--result', required=True, choices=RESULTS); a.add_argument('--how', choices=HOW, default='other')
        a.add_argument('--date', default=datetime.date.today().isoformat())
        for c in COLUMNS:
            if c not in ('who', 'where', 'result', 'how', 'date'):
                a.add_argument('--' + c, default='')
        o = vars(a.parse_args(rest))
        if not re.fullmatch(r'\d{4}-\d\d-\d\d', o['date']):
            sys.exit('--date: YYYY-MM-DD')
        print('Added:\n  ' + line(add(log, o)))
        if o['result'] == 'none' and not o['control']:
            print('No control search written. Look for a name you know is there; if it is missing too, the result is not-covered.')
    elif what == 'open':
        for title, v in still_open(rows(log)).items():
            print(f'{title}: {len(v)}')
            for r in v:
                print('  ' + line(r))
    elif what == 'stats':
        t = collections.defaultdict(collections.Counter)
        for r in rows(log):
            t[r['how'] or 'other'][r['result']] += 1
        print(f'{"":10}' + ''.join(f'{x:>13}' for x in RESULTS + ['all']))
        for h in HOW:
            if t[h]:
                print(f'{h:10}' + ''.join(f'{t[h][x]:13}' for x in RESULTS) + f'{sum(t[h].values()):13}')
        print('\nA few searches prove little: use this to choose the next step, not as a rule.')
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
