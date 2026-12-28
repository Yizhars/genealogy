#!/usr/bin/env python3
"""Look for private details before anything is published. Reads files, file names, and the whole git history with its authors.

    python3 tools/privacy-audit.py --deny FILE [FILE...]     words that must not appear, one per line; # starts a comment
    python3 tools/privacy-audit.py --deny FILE --allow FILE  exact words to skip

Keep the lists OUTSIDE the repository: a list of private names is itself private. Whole words are matched, in any letter case, also
in Hebrew with a one- or two-letter prefix. It also looks for emails, phone numbers, IP addresses, home folders, tokens and keys.
A clean result means these words were not found. It can't read text inside photos: look at every image yourself.
"""
import argparse, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PATTERNS = {
    'email': r'[\w.+-]+@[\w-]+\.[\w.-]+', 'home folder': r'/(?:home|Users)/[\w.-]+', 'IP address': r'(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])',
    'tailnet or tunnel': r'[\w-]+\.ts\.net|[a-z]+-[a-z-]+\.trycloudflare\.com', 'phone': r'(?<![\w.])(?:\+\d{1,3}[ -]?\d[\d -]{7,12}\d|0\d{1,2}-?\d{7})(?![\w.])',
    'token or key': r'gh[pousr]_\w{20,}|github_pat_\w+|sk-[\w-]{20,}|AKIA\w{16}|xox[abp]-\S+|\d{8,10}:[\w-]{35}|BEGIN [A-Z ]*PRIVATE KEY',
    'chat id': r'\d{9,}@(?:c|g|s)\.\w+', '9-digit number': r'(?<![\w.#-])\d{9}(?![\w.-])'}
WORD = re.compile(r"[^\W\d_]+(?:['’׳״\"][^\W\d_]+)*")


def git(*a):
    return subprocess.run(['git', '-C', str(ROOT), *a], capture_output=True, check=True).stdout.decode('utf-8', 'replace')


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--deny', nargs='+', required=True); a.add_argument('--allow', nargs='*', default=[])
    o = a.parse_args()
    words = lambda fs: {l.split('#')[0].strip().casefold() for f in fs for l in Path(f).read_text('utf-8').splitlines()} - {''}
    deny, allow = words(o.deny), words(o.allow)
    names = [n for n in git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0') if n and (ROOT / n).is_file()]
    texts, binary = {'file names': '\n'.join(names)}, []
    for n in names:
        try:
            texts[n] = (ROOT / n).read_text('utf-8')
        except UnicodeDecodeError:
            binary.append(n)
    has = subprocess.run(['git', '-C', str(ROOT), 'rev-parse', '-q', '--verify', 'HEAD'], capture_output=True).returncode == 0
    if has:
        texts['git history'] = git('log', '--all', '-p', '--no-color', '--format=%H%n%an %ae%n%cn %ce%n%B')
    hits = 0
    for n, t in texts.items():
        for i, line in enumerate(t.splitlines(), 1):
            found = []
            for w in WORD.findall(line):
                w = w.casefold(); forms = {w} | ({w[1:], w[2:]} if 'א' <= w[0] <= 'ת' and len(w) > 4 else set())
                if w not in allow and forms & deny:
                    found.append(w)
            found += [f'{k}: {m[0]}' for k, p in PATTERNS.items() for m in re.finditer(p, line) if m[0].casefold() not in allow]
            for f in found:
                hits += 1
                print(f'{n}:{i}: {f}')
    print(f'\n{len(deny)} words and {len(PATTERNS)} patterns, {len(names)} files, history {"included" if has else "empty"}: {hits} hits')
    print(f'{len(binary)} binary files not read: ' + ', '.join(binary))
    sys.exit(1 if hits else 0)


if __name__ == '__main__':
    main()
