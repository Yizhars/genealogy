# Start here: instructions for an AI agent
Someone pointed you at this repository to build **their** family archive. It holds a method, tools and a private family website, with two **fictional** families as examples (`families/example`, `families/example-two`). Nothing in them is real.

Speak with the user in their language. Do the steps in order, and explain each in a sentence or two.

## 1. Make it private first
**This repository is public. The user's family data must never be pushed to it or to a fork of it: a fork of a public repository is public.**
1. Run `git remote -v`. If a remote points at the public template, run `git remote rename origin template`, then `git remote set-url --push template DISABLED`.
2. Ask whether they want an online backup. If so, they create a new **private** repository, and you add it as `origin`. Check that it is private before the first push. Otherwise everything stays on this computer.

## 2. See that it works
Needs Git, Node 18+ and Python 3.9+. No packages.
```
bash tools/test-all.sh
```
It must end with `ALL TESTS PASSED`. Open `sites/example/index.html` in a browser and show the user the views: tree, all the family, documents, timeline, places (press "הפעלה" to play the family's moves), story, and what's new.

## 3. Ask the setup questions
Ask a few at a time, not all at once.

**About the project**
1. Who is in the middle of the tree, and what is the archive called?
2. Which languages should the site and story use? (The site's menus are in Hebrew. For another language, translate the text in `viewer/`, and the direction in `viewer/index.html`.)
3. Who else will see it, and who approves sharing, letters and payments?
4. Living people: name only (the default), or more? ID numbers? Searching for living people online?
5. Is anything sensitive, or should anything stay out?
6. How should research rounds be merged? It is your choice, and you can change it any time:
   - **Automatic** (the default): the agent runs round after round, merges when the tests pass, and reports. You fix or undo things afterwards if needed.
   - **Ask first:** the agent shows you what changed and waits for your OK before merging.
   - **A reviewer:** someone else checks each round first.

**First family interview.** Start with the oldest relatives.
1. Full names of your parents and grandparents, with maiden names and nicknames. How were the names spelled in other languages?
2. When and where was each born, married, and buried? Roughly is fine.
3. Brothers and sisters of each parent and grandparent? Their spouses and children?
4. Where did the family live, when did they move, and why? Did a surname change?
5. What work did they do? What stories are told about them?
6. Who in the family knows the most? Who should be asked soon?
7. What is at home: certificates, letters, photos, passports, a family tree, recordings?
8. Has anyone already researched this, or built a tree online?
9. What do you most want to find out?

For every answer note **who said it, whether they know it themselves or heard it, who wrote it down, and the date.** "I don't know" and "maybe" are useful answers.

## 4. Create their family
Pick a short folder name in Latin letters. Look at the examples first, because this removes them:
```
python3 tools/new-family.py FAMILY "Family title" --person "Name" --latin "Name in Latin letters" --replace-examples
bash tools/test-all.sh
```
Then:
1. Write the user's decisions in `families/FAMILY/AGENTS.md`, and set `rules` in `site/data/meta.json` to match.
2. Add people, sources and events from the interview. The fields are in `MULTI-FAMILY.md`. Give each branch a name and colour in `meta.json`.
3. Save each conversation as a source of type `עדות משפחתית`, with the speaker in `informant`.
4. Put surname spellings in `names.json`, open questions in `BACKLOG.md`.
5. Add every new person and source to `newPeople` and `newSources` in round 1 of `updates.json`, and a row to the change log in `story.md`.
6. Build, look at the site together, and commit.

To add a second family later, run the same command without `--replace-examples`, and list shared people in `families/links.json`.

## 5. Where things go
| What | Where |
|---|---|
| New scans, photos, notes, not checked yet | `families/FAMILY/research/inbox/<task or topic>/` with a `note.md` |
| A checked original: full file, best quality | `families/FAMILY/site/originals/<source id>/` |
| The picture shown on the site | `families/FAMILY/site/images/` |
| Facts | `families/FAMILY/site/data/*.json` |
| Open work | `BACKLOG.md` |
| Ruled out, searched and not found, or could not be reached | `DEAD-ENDS.md` |
| Every search, also an empty one | `SEARCH-LOG.csv` |
| The family's document and its edit log | `story.md` |

Photograph papers flat, whole, both sides. Keep the original file name in the note.

## 6. Grade the evidence
`Proven`, `Probable`, `Possible`, `Unresolved`, `Disproven`. In short: a record you read is usually Proven, an index Probable, hearsay Possible. Family testimony is welcome, with the speaker named. Full rules: `docs/METHOD.md`. **Never fill a gap with a guess.** The site marks every uncertain fact with a ?, links each fact to its source, and lists what is still open in each person's "Clues" tab.

## 7. Log every edit
- **`story.md`, bottom:** date, who edited, what changed, source and confidence.
- **`site/data/updates.json`, top:** one version per research round. The build fails if a new person or source is missing from it.
- **`research/round-NN/verification.md`:** what was read, what changed, what comes next.

## 8. Keep going
Say "run a research round", or use the `family-round` skill in `.claude/skills/`. Each round works on its own branch, passes `bash tools/test-all.sh`, and is then merged the way the user chose in step 3: automatically, after their OK, or after a reviewer's. The choice is the row "How rounds are merged" in `families/FAMILY/AGENTS.md`. No choice made? Then it is automatic. To change it, the user just says so, for example "ask me before merging".

To get a newer version of the site and tools: `bash tools/update-template.sh`. See "Getting a newer version" in `MULTI-FAMILY.md`.

## 9. Where everything is saved
Everything is ordinary files in this folder, and **Git is the backup**. A commit saves a version on this computer. A push copies all versions to your **private** remote repository, which protects you if the computer is lost.
- Commit after each piece of work, and push to `origin` after each round. No private remote yet? Then there is only one copy: see step 1.
- **Not in Git:** the built `sites/` (rebuild them any time), passwords, notes waiting in `share/`, and the deny list. Keep the passwords in a password manager.
- To check: `git status` should say there is nothing to commit, and that the branch is up to date with `origin`.

## Rules that always hold
Read `AGENTS.md` now. The ones people regret breaking:
- Never publish, share, or contact anyone without asking.
- Living people by name only, unless the family decided otherwise.
- Never invent. Never get round a site's block or CAPTCHA.
- Before sharing anything, run the privacy audit below. **For a site, run it on the exported folder.**

### The privacy audit
It needs a deny list: a plain text file (UTF-8) with **one word per line**. `#` starts a comment, and letter case doesn't matter. List each first name, surname, spelling and private place separately, in every language you use. Only single words match, so write `Dugmai` and `Tamir` on two lines, not `Tamir Dugmai`.

Keep the list **outside the repository**, because it is private itself. An example with the fictional family:
```
cat > ../privacy-denylist.txt <<'END'
# surnames, with other spellings
Dugmai
Dugmay
דוגמאי
# first names
Tamir
תמיר
END
python3 tools/privacy-audit.py --deny ../privacy-denylist.txt
```
It prints `file:line: word` for each hit, then a total. In this template the example finds many hits, because the fictional family is here. Before sharing, fix or explain every hit. If ordinary words keep turning up, put them in a second file and add `--allow FILE`. The audit can't read text inside pictures or PDFs, so look at each one yourself.

**Sending a site to relatives?** The command above checks the repository, not the built site. Export it, and check the folder you will send:
```
node tools/build.mjs VIEW --export ../family-site
python3 tools/privacy-audit.py --deny ../privacy-denylist.txt --path ../family-site
```
A family site naturally holds the family's names. For this check, use a list of what these readers should not see: details of living people, private addresses, names from another branch.

Working with a second agent? See `docs/EXCHANGE-PROTOCOL.md`.
