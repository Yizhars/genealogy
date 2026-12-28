#!/usr/bin/env python3
"""Start a new family: folders, rules, backlog, and a first person, ready to build.

    python3 tools/new-family.py ID "Family title" --person "Name in the site's language" --latin "Name in Latin letters"
    python3 tools/new-family.py ID ... --replace-examples     also remove the fictional example families and their views

ID is a short folder name in lower-case Latin letters. The person is the one the wheel is drawn around, entered as living.
"""
import argparse, datetime, json, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXAMPLES = ['example', 'example-two']


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('id'); a.add_argument('title')
    a.add_argument('--person', required=True); a.add_argument('--latin', required=True)
    a.add_argument('--replace-examples', action='store_true')
    o = a.parse_args()
    if not re.fullmatch(r'[a-z][a-z0-9]*(-[a-z0-9]+)*', o.id) or o.id in EXAMPLES:
        sys.exit('ID: lower-case letters, digits and single hyphens, and not the name of an example.')
    home, view, today = ROOT / 'families' / o.id, ROOT / 'views' / f'{o.id}.json', datetime.date.today().isoformat()
    if home.exists() or view.exists():
        sys.exit(f'{o.id} already exists. Nothing was changed.')
    person = '-'.join(re.findall(r'[a-z0-9]+', o.latin.lower())) or 'me'
    shutil.copytree(ROOT / 'templates' / 'family', home)
    for f in home.rglob('*.md'):
        f.write_text(f.read_text('utf-8').replace('{{TITLE}}', o.title), encoding='utf-8')
    d = home / 'site' / 'data'
    save(d / 'meta.json', {'id': o.id, 'title': o.title, 'siteTitle': o.title, 'updated': today, 'round': 1, 'gens': 4, 'color': '#d6b07f',
                           'branches': {'main': {'he': o.title, 'color': '#d6b07f'}},
                           'rules': {'originals': True, 'livingNameOnly': True, 'noIdNumbers': True, 'maybeLiving': []},
                           'union': {'parent': person, 'partners': [[person, 180]], 'flip': []}})
    save(d / 'people.json', [{'id': person, 'he': o.person, 'lat': o.latin, 'living': True, 'parents': [None, None], 'spouses': [], 'branch': 'main', 'relation': ''}])
    for n in ('events', 'sources', 'places', 'leads', 'slots'):
        save(d / f'{n}.json', [])
    save(d / 'summary.json', {'title': o.title, 'sub': '', 'sections': []})
    save(d / 'updates.json', [{'round': 1, 'date': today, 'title': 'התחלת הארכיון', 'summary': 'הארכיון נפתח.', 'changes': [], 'notFound': [], 'newPeople': [person], 'newSources': []}])
    save(home / 'names.json', {})
    save(view, {'about': f'The {o.id} family in full.', 'main': o.id, 'show': {o.id: 'full'}})
    if o.replace_examples:
        for e in EXAMPLES:
            shutil.rmtree(ROOT / 'families' / e, ignore_errors=True)
            shutil.rmtree(ROOT / 'sites' / e, ignore_errors=True)
        shutil.rmtree(ROOT / 'sites' / 'example-branch', ignore_errors=True)
        for v in (ROOT / 'views').glob('example*.json'):
            v.unlink()
        save(ROOT / 'families' / 'links.json', [])
        save(ROOT / 'families' / 'news.json', [])
    print(f'Created families/{o.id}/ and views/{o.id}.json' + (', and removed the examples' if o.replace_examples else '') + '.\nNext: bash tools/test-all.sh')


if __name__ == '__main__':
    main()
