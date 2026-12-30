---
name: family-round
description: Run the next research round for one family in this archive - pick targets, research, check against images, merge into the site, log, report. Use when asked to continue the family research, run another round, or add a new record, photo or family detail.
---
# One research round
Work in `families/<family>/`; paths below are inside it. `tools/` is at the top; run commands from the top. If there is more than one family and the user didn't say which, ask. Rules: the top `AGENTS.md`, the family's `AGENTS.md`, `docs/METHOD.md`.

0. **Branch.** Pull, then `git switch -c round-NN-<family>`.
1. **Notes from relatives.** Look in `research/inbox/`, and run `python3 tools/site-input.py`. They are testimony: name who said it, and grade it.
2. **Pick targets.** `python3 tools/weakest-link.py --family <family>`: links with the most ancestors behind them come first. Read `BACKLOG.md`, `site/data/slots.json`, `site/data/leads.json` and the last `research/round-NN/verification.md`. Drop what `DEAD-ENDS.md` already closed. Include one search for a photo or a life story. No photo search for anyone who died before about 1840, and for deaths in 1840-1860 only with a concrete lead (`docs/METHOD.md`). Also do the **blind second checks** waiting from earlier rounds: a separate agent reads the original without your reading or reasoning. If it agrees, raise the grade.
3. **Find the right book** for each target: who kept the records for that place in that year, and which archive has them now (`docs/METHOD.md`).
4. **Research** into `research/round-NN/<branch>/findings.json` (`research/FINDINGS-FORMAT.md`). Save each original at once. Search in the record's own language, and by place and year with no name. Transcribe the whole record, translate separately, and record everyone in it. Log what was checked, and what you could not reach, with its exact location.
   For each search: `python3 tools/search-log.py find NAME --family <family>` first, begin where a find is most likely, run the document through `python3 tools/name-variants.py --check FILE --family <family>`, and log the search, also an empty one (`docs/METHOD.md`).
5. **Check key readings against the image.** Index relationships can be wrong. Before "not found": a control search, then other spellings (`python3 tools/name-variants.py SURNAME FIRSTNAME --family <family>`). Open yourself every find of a smaller model.
6. **Edit the data:** update `site/data/*.json`. `link` grades a person's tie to their own parents. Every event needs a source and a grade. Someone moved? Add it to `moves.json` too (`MULTI-FAMILY.md`). New findings from records go in one grade lower, marked for a second check, with a task in `BACKLOG.md`. Don't wait for the check.
7. **Log.** Raise `round` in `meta.json`, add the entry at the top of `updates.json`, add a change-log row to `story.md`, update `BACKLOG.md` and `DEAD-ENDS.md`.
8. **Build and test:** `bash tools/test-all.sh`. Then `python3 tools/check-evidence.py --family <family>`: settle each line, or explain it in the link's `why`. Look at the changed pages.
9. **Write** `research/round-NN/verification.md`: what was read, what changed, what is still open, what comes next.
10. **Report** in plain language: new, proven or only a lead, blocked, what could not be reached and where it is, next, and questions only a relative can answer. Commit on the branch.
11. **Merge** the way the family's `AGENTS.md` says under "How rounds are merged". Nothing written there means `automatic`.
   - **`automatic`:** tests pass? Merge without asking, and say in the report what changed and how to undo it. Asked for several rounds? Go on to the next one.
   - **`ask first`:** show the people and facts added or changed, grades, conflicts, and the page to look at. Merge after the user's OK. Changes asked for? Make them on the branch and ask again.
   - **`reviewer: NAME`:** push the branch to the private remote, and merge after that person's OK.

   To merge: `git switch main`, `git merge --no-ff round-NN-<family>`, `bash tools/test-all.sh`, then push if `origin` is the user's private repository. To undo a merged round: `git revert -m 1 <merge commit>`.

Never publish without asking.
