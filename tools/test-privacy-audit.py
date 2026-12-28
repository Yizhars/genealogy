#!/usr/bin/env python3
"""Tests tools/privacy-audit.py --path on an invented exported site.   python3 tools/test-privacy-audit.py"""
import shutil, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
bad = 0


def check(what, ok):
    global bad
    if not ok:
        bad += 1
        print('WRONG privacy audit: ' + what)


with tempfile.TemporaryDirectory() as t:
    t = Path(t); site = t / 'out'; shutil.copytree(HERE.parent / 'viewer', site); deny = t / 'deny.txt'
    deny.write_text('# invented\nZorblat\nזורבלט\n', encoding='utf-8')
    run = lambda *a: subprocess.run([sys.executable, '-X', 'utf8', str(HERE / 'privacy-audit.py'), '--deny', str(deny), *a], capture_output=True, encoding='utf-8')
    data = site / 'data.js'
    data.write_text('window.DATA={"he":"nobody"};', encoding='utf-8')
    r = run('--path', str(site)); check('a clean site should pass: ' + r.stdout + r.stderr, r.returncode == 0)
    for text in ('Zorblat', 'one\\nZorblat', "Zorblat's", 'x \\u003cZorblat', 'ZORBLAT', 'בזורבלט'):
        data.write_text('window.DATA={"story":"' + text + '"};', encoding='utf-8')
        r = run('--path', str(site)); check('missed ' + text, r.returncode == 1 and 'data.js:1:' in r.stdout)
    data.write_text('window.DATA={"note":"write to someone@example.org"};', encoding='utf-8')
    check('missed an email', run('--path', str(site)).returncode == 1)
    data.write_text('', encoding='utf-8'); (site / 'files').mkdir(); (site / 'files' / 'zorblat-1900.txt').write_text('x', encoding='utf-8')
    check('missed a file name', run('--path', str(site)).returncode == 1)
    check('a missing folder should fail', run('--path', str(t / 'none')).returncode not in (0, None))
print(f'{bad} wrong' if bad else 'ok: privacy audit of a folder')
sys.exit(1 if bad else 0)
