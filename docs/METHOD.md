# Research method

## Grades
| Grade | Use it when | On the site |
|---|---|---|
| `Proven` | A record read from its image states it, or several independent sources agree. For a parent: the record names child and parent together | מוכח |
| `Proven` + `"basis": "firsthand"` | A person states with certainty who their own close relatives are, or when a parent died. Say who in `why` | ידוע מעדות ישירה |
| `Probable` | Good evidence with a gap: an index only, or a record that fits in name, age and place | סביר |
| `Possible` | Hearsay, a retold story, or a match on few details | אפשרי |
| `Unresolved` | Sources disagree and nothing settles it yet. Keep both versions | לא הוכרע |
| `Disproven` | A better source rules it out. Keep it, and add a row to `DEAD-ENDS.md` | הופרך |

**Family memory is evidence.** Write it down even when it is uncertain: who said it, who heard it from whom, who wrote it down, when. Hearsay starts at `Possible`, and rises when a record supports it.

## How to work
1. **Start from the living and go back one generation at a time.** Talk to the oldest relatives first.
2. **The weakest link comes first.** Everyone above an uncertain parent link is uncertain too. `python3 tools/weakest-link.py` ranks them.
3. **A record that proves a parent existed doesn't prove the link.** It has to name child and parent together.
4. **Index, then image.** An index tells you where to look. Read names, dates and relationships from the image.
5. **Count witnesses, not copies.** A tree, a book and a site repeating one person's account are one source.
6. **Ask what a date marks:** birth or baptism, death or burial, event or registration. Check which calendar the register used.
7. **Stuck? Widen out:** brothers and sisters, witnesses, neighbours, the next town, a wider range of years.
8. **Unproven candidates go in `leads.json`,** with a caution and the record that would settle it. They are not part of the tree.
9. **Look for faces and stories,** not only names and dates: photos, letters, school and work records, newspapers.

## Before you write "not found"
1. Search for someone you know is there, in the same place and years. Nothing? Then the index doesn't cover it.
2. Try other spellings: `python3 tools/name-variants.py SURNAME FIRSTNAME`. Add forms you meet to the family's `names.json`.
3. Try first names in the other languages of the place, women under maiden and married names, and the first name with a year and place but no surname.
4. Write what you searched in `DEAD-ENDS.md`: where, which years, which spellings.

## Closing a link
Write a short proof brief in `research/round-NN/verification.md`: the claim, each source and what it says, what speaks against it, and why the grade is right.

## Where to look
- **At home first:** papers, letters, backs of photos, prayer books, IDs, headstones.
- **Worldwide:** FamilySearch, Find a Grave, BillionGraves, Internet Archive, national and city archives, digitized newspapers.
- **Jewish families:** JewishGen, JRI-Poland, Gesher Galicia, Yad Vashem, Arolsen Archives, yizkor books, the National Library of Israel.
- **By country:** a [directory of over 1,000 sources](https://gist.github.com/danmunz/85b7725536aed8730d5b7f25018d78c2) collected by Dan Munz. Credit it if you use it.
- **1950 US census:** `python3 tools/census-1950.py STATE SURNAME`.

Read each site's terms first, and note in `research/accounts.md` whether automation is allowed.

Good further guides: [autoresearch-genealogy](https://github.com/mattprusak/autoresearch-genealogy) and [genealogy-toolkit](https://github.com/Tracery-Genealogy/genealogy-toolkit). Where they differ from `AGENTS.md`, `AGENTS.md` wins.
