#!/usr/bin/env python3
"""Search the 1950 US census by name, on the National Archives' own open site.

    python3 tools/census-1950.py OH "Sampleton"                 whole state
    python3 tools/census-1950.py OH "Sampleton" --county Franklin one county
    python3 tools/census-1950.py --image IMAGE OUT.jpg           save a page, to read it

The name index was read by a computer and is often wrong: letters are swapped or misread.
So: search the surname alone, try other spellings (tools/name-variants.py), and read every fact from the page itself.
"Not in the index" does not mean "not in the census". The page also gives age, birthplace, marital status and work.
Learned from github.com/ItIsCuthNotCup/genealogy-agent-skills (Jacob Cuthbertson, Apache-2.0); this code is our own.
The site allows automated searches, one a second.
"""
import argparse, difflib, json, re, time, urllib.parse, urllib.request
BASE = 'https://1950census.archives.gov/'


def get(path):
    time.sleep(1.1)
    req = urllib.request.Request(BASE + path, headers={'User-Agent': 'Mozilla/5.0 (compatible; family-history-research)'})
    return urllib.request.urlopen(req, timeout=40).read()


def like(word, name):
    return any(difflib.SequenceMatcher(None, word, w).ratio() >= .75 for w in re.findall(r'[a-z]+', name.lower()))


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('state', nargs='?'); a.add_argument('surname', nargs='?')
    a.add_argument('--county'); a.add_argument('--pages', type=int, default=4); a.add_argument('--image', nargs=2)
    o = a.parse_args()
    if o.image:
        open(o.image[1], 'wb').write(get('iiif/2/' + urllib.parse.quote(o.image[0], safe='') + '/full/3200,/0/default.jpg'))
        return print('saved', o.image[1])
    if not o.surname:
        a.error('give a state and a surname')
    seen = set()
    for page in range(1, o.pages + 1):
        q = {'state': o.state, 'name': o.surname, 'limit': 25, 'page': page, **({'county': o.county} if o.county else {})}
        d = json.loads(get('api/search?' + urllib.parse.urlencode(q)))
        if page == 1:
            print(d.get('total'), 'pages may match; only close spellings are shown')
        for r in d['results']:
            names = [n.get('name') or '' for k in ('names', 'transcribe') for n in r.get(k) or []]
            hits = [' / '.join(names[i:i + 4]) for i, n in enumerate(names) if like(o.surname.lower(), n)]
            if hits and r['image'] not in seen:
                seen.add(r['image']); print(f"\n{r['county']}, district {r['ed']}\n  {r['image']}"); [print('  ', h) for h in hits]
        if not d['results']:
            break


if __name__ == '__main__':
    main()
