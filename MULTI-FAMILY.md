# How the project is built
Each family has its own folder. The viewer and tools are shared. A **view** decides what one site shows; what it leaves out is never written to that site.

| Path | What |
|---|---|
| `families/<family>/` | `AGENTS.md`, `BACKLOG.md`, `DEAD-ENDS.md`, `story.md`, `names.json` (spellings), `SEARCH-LOG.csv` (every search), `research/`, `site/data`, `site/images`, `site/originals` |
| `families/links.json` | People who appear in two families |
| `families/news.json` | News about the site itself, shown in every "What's new" |
| `views/<view>.json` | Who sees what |
| `sites/<view>/` | Built sites. Never edit by hand, not in git |
| `viewer/`, `tools/`, `share/` | Site code, tools, scripts for an online site. No family data |
| `templates/family/` | What `tools/new-family.py` copies |

## Commands
Run from the top folder. Needs Node 18+ and Python 3.9+, no packages.
```
bash tools/test-all.sh                                check, build every view, run every test
node tools/build.mjs [VIEW]                           check and build only
node tools/build.mjs VIEW --export FOLDER             a folder that works on its own
python3 tools/new-family.py ID "Title" --person ... --latin ...
python3 tools/weakest-link.py --family NAME           which uncertain link matters most
python3 tools/check-evidence.py --family NAME         Proven facts without an original, people without a source
python3 tools/name-variants.py SURNAME --family NAME  spellings to search
python3 tools/site-input.py                           notes relatives sent from an online site
python3 tools/privacy-audit.py --deny LIST            look for private details in the repository
python3 tools/privacy-audit.py --deny LIST --path FOLDER   the same in an exported site, before sharing it
bash tools/update-template.sh                         get a newer viewer and tools
```

## Data files (`site/data/`)
| File | Main fields |
|---|---|
| `meta.json` | `id` (the folder name), `title`, `round`, `branches` (name and colour), `union` (who the wheel is drawn around), `rules`. Optional `gens`: open the wheel with fewer rings. Without it the wheel shows every generation in the data |
| `people.json` | `id`, `he` (name shown), `lat` (Latin name), `living`, `parents` [father, mother], `spouses`, `branch`, `sex`, `years`, `story`, `notes`, `aka`, `link` {`grade`, `why`, `basis`} for the tie to the parents |
| `events.json` | `id`, `date` (YYYY, YYYY-MM or YYYY-MM-DD), `dateLabel`, `title`, `people`, `place`, `sources`, `grade`, `type` (`birth`, `marriage`, `death`, `burial`, `residence`, `occupation`, `other`), `text`, `story`, `asWritten` (the record's own words). The person born or deceased comes first in `people` |
| `sources.json` | `id`, `title`, `type`, `date`, `archive`, `ref`, `url` (or `noUrl`), `summary`, `informant` (who told it, shown beside the source), `quote`, `translation`, `people`, `image`, `originals` or `noOriginal`, `how` |
| `places.json` | `id`, `he`, `orig`, `lat`, `lon` |
| `moves.json` | Optional. Who moved where and when, for the map: see below |
| `leads.json` | Unproven candidates: `claim`, `grade`, `caution`, `settle`, `people`, `sources` |
| `slots.json` | Missing parents: `child`, `parent` (0 father, 1 mother), `slot`, `next` |
| `summary.json` | The written story. `[^source-id]` makes a footnote |
| `updates.json` | What's new: one version per round, newest first |

**The "Clues" tab** on a person's page is built by itself: missing parents and dates, `slots.json`, `leads.json`, index-only sources, uncertain links, and the rows of `DEAD-ENDS.md` that name the person, dated by their round. It is not shown for living people. The rows appear only on sites that show the whole family in full.

**The family's moves on the map.** "מקומות" (places) opens on "נדידה" (moves) when the family has a `moves.json`: press "הפעלה" to play the moves year by year. The map of events is the button beside it, and the only map for a family without the file.
- The wheel decides whose moves are shown: the whole family, or, with someone else in the middle, their extended family (the ancestors of that couple, everyone descended from them, and partners).
- One entry for each move: `people`, `from`, `to`, `date`, `dateLabel`, `grade`, `text`, `sources`. Optional: `via` (stops on the way), `kind` (`deport` or `flight`).
- No `from`: known to live there from that date. A birth event with a place is a start by itself. `"to": null`: left, and it isn't known where to.
- Only the latest possible date is known? Use that year, and say "no later than" in `dateLabel`. The grade is never higher than that of the evidence behind the move.
- `until` (a year): the last time anything is known about someone whose death year isn't. They are not counted as living there after it. Nobody is counted as living in a place they were deported to.
- The build stops if a move doesn't start where the last one ended. A view shows a move only if everyone in it is shown in full. Where the family's rules say living people are name only, they can't be in this file.

Ids use letters, digits, `_` and single `-`. The source type `עדות משפחתית` means family testimony and needs no web address. The word `מפתח` (index) in `type` or `readFrom`, or `"notOpened": true`, marks an index.

`rules`: `originals` (every source needs a saved original or a reason), `livingNameOnly`, `noIdNumbers`, `maybeLiving` (ids of people who may be living: other families' sites show no years for them).

## Views
```json
{"main": "example", "show": {"example": "full", "example-two": "names"}}
```
- `full`: everything. `names`: name, years and family ties, no years for the living. `hide`: not there.
- One branch only: `{"example": {"dugmai": "full", "*": "names"}}`.
- A document, event or lead appears only if everyone in it is shown in full. The story and "What's new" need the whole family in full.
- `wheel`: another person in the middle, for example `"example:tamir"`. `input`: relatives can send notes from the online site. `filter`: a family's own export script.
- Free text about one person can still mention another. Read it before sharing a new view.

**A view protects the site, not the repository.** Whoever can open the repository can read every family in it. To show one family only, send an exported site.

## Before you share a site
`sites/` and exports are not in Git, so check the exported folder itself:
```
node tools/build.mjs VIEW --export ../family-site
python3 tools/privacy-audit.py --deny ../privacy-denylist.txt --path ../family-site
```
The deny list here is what these readers should not see: details of living people, addresses, names from another family. See `START-HERE.md`. Open the pictures and PDFs yourself; the audit can't read them. Then send that same folder. After any change, export and check again.

An informant's name appears wherever the source does. List the informant in the source's `people` too, so a view that hides them also hides the source.

## Getting a newer version of the template
```
bash tools/update-template.sh
bash tools/test-all.sh
```
It updates only `viewer/`, `tools/`, `docs/` and `share/`, keeps your own changes there, and never touches `families/` or `views/`. Don't use `git merge` or `git pull` from the template: that brings conflicts over the removed examples. It needs a clean working folder and the `template` remote from `START-HERE.md`, and it commits nothing. Other changed template files, such as `AGENTS.md`, are only listed, so you can decide.

An older copy without this script? Get it once: `git fetch template main`, then `git checkout FETCH_HEAD -- tools/update-template.sh`, and commit.

## Putting a site online
Optional, and only after the family agrees. An export opens from disk with no server, so sending a folder is simpler and safer.

The scripts run the site on your own Linux computer (WSL with systemd also works) and give it a fixed, free address through [Tailscale Funnel](https://tailscale.com/kb/1223/funnel). Visitors install nothing.

Once per computer:
1. Install Tailscale and sign in.
2. Choose the names before anyone gets a link, because changing them later changes the link: `sudo tailscale set --hostname=NAME --operator=$USER`. The full name is recorded in a public list of certificates, so leave out surnames.
3. The first time Funnel is used, Tailscale asks you to allow it, and HTTPS certificates, on its admin page: run `tailscale funnel 8080` once, open the page it shows, approve, and stop it with Ctrl+C.
4. `loginctl enable-linger`, so the site also runs when you are not signed in.

For each site: write `share/<view>/private.json` with `user`, a long `password`, a `port` of its own on this computer, and `public`, the port in the link. Funnel allows only 443, 8443 and 10000, so up to three sites. Run the check above, then `bash share/start.sh VIEW`, which prints the link. Update with `share/update.sh`, after the same check, and stop with `share/stop.sh`; the link stays the same.

Funnel has no password: anyone who has the link reaches the site's own sign-in page. The site is up only while the computer is on. A new address can take a while to work everywhere, so test it from another network too. These files stay out of git.
