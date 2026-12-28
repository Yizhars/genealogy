"""Which family a tool works on: --family NAME, or the family folder you are in, or the only family there is."""
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
FAMILIES = ROOT / 'families'


def pick():
    args, name = sys.argv, None
    have = sorted(p.parents[2].name for p in FAMILIES.glob('*/site/data/meta.json'))
    if '--family' in args:
        i = args.index('--family')
        name = args[i + 1] if i + 1 < len(args) else ''
        del args[i:i + 2]
    elif FAMILIES in Path.cwd().parents:
        name = Path.cwd().relative_to(FAMILIES).parts[0]
    elif len(have) == 1:
        name = have[0]
    if name not in have:
        sys.exit((f'No family "{name}".' if name else 'Which family? Add --family NAME.') + ' There are: ' + ', '.join(have))
    print(f'Family: {name}\n')
    return FAMILIES / name
