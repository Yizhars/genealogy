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
7. **Stuck? Look sideways:** brothers and sisters, godparents, witnesses, neighbours, other marriages, the next town, a wider range of years. Follow an address or an occupation from one record to the next.
8. **Unproven candidates go in `leads.json`,** with a caution and the record that would settle it. They are not part of the tree.
9. **Look for faces and stories,** not only names and dates: photos, letters, school and work records, newspapers.
   - **No photos from before the camera.** Photography began in 1839. Don't search for a photo of someone who died before about 1840.
   - Died about 1840-1860? A photo is very unlikely. Search only with a concrete lead, such as a caption or a relative who has seen it.
   - A painted or drawn portrait is a separate thing: use it only with a clear source for who it shows, and don't call it a photo.
   - This is about pictures of the person. Photos of a headstone, a house or a document are fine for any period.
10. **History needs a source too.** A war, an epidemic or an expulsion goes into someone's story only with a source that it reached their town while they were there. Never invent what they felt.

## Where to search first
`weakest-link.py` says **who** to work on. This says **where** to look for them, most likely first. Skip a step only when it is done or can't apply:
1. **What we already have.** Papers, scans and saved pages nobody has read to the end, and what a relative could tell us.
2. **A record we know only from an index.** Open its image. It often names more people than the index does.
3. **Through the parents.** Search by the parents' or the couple's names with the child's name left empty, and look for the records of brothers and sisters.
4. **The right book:** the book of that place and year, page by page or searched on its own.
5. **A whole site or country by name.** Last, and only with something to narrow it: a rare name, a place, or a year.

## Log every search
Every search gets a row in the family's `SEARCH-LOG.csv`, also when nothing was found, so nobody repeats it.
- Before: `python3 tools/search-log.py find NAME`. It also looks in `DEAD-ENDS.md` and `BACKLOG.md`. Search again only with something new: another spelling, other years, or pages nobody read.
- After: `python3 tools/search-log.py add --who "NAME" --where "SITE" --years 1880-1885 --how book --result none --control "NAME: found"`. Say what was read and, in `--left`, what wasn't.
- `none` means we looked and it wasn't there. A site that refused is `blocked`; an index that doesn't include that place or year is `not-covered`.
- `open` lists half-read books and empty searches without a control. `stats` shows which steps find things in this family.
- No ID numbers, home addresses or other private details in the log.
- A closed thread also gets a row in `DEAD-ENDS.md`, which the site shows.

## Find the right book
Before searching, answer these for the exact place **and** year, and write the answer in the task's `note.md`:
1. Which country, province and district was it in then? Borders and names moved.
2. Which parish, church, community or registry office kept its records then? A small place often belonged to the next town, and the parish could change.
3. When did civil registration start there? Before that, look for religious registers. After it, look for both.
4. Which archive holds that book today, and under which place name?

**No index?** Find the book in the catalogue by place, not by surname. Then browse page by page around the expected dates. Many books have a name list at the end of each year. Write down which pages you read.

## Search like a local
- Use the language and script of the record: the local spelling, the old alphabet, the local form of the first name.
- Search by place and year **with no name at all**, and read the list.
- Look for the words a clerk would write: "son of", "widow", the occupation, the village.

## Read the whole record
1. **Transcribe** word for word in the original language, in `quote`. Mark what you can't read `[?]`, and list doubtful words in `uncertain`.
2. **Translate** separately, in `translation`. Don't correct or explain there.
3. **Record everyone named**, not only your relative: godparents, witnesses, who reported the death, the clergyman, and each one's age, occupation, address and tie to the family. List those who are in the tree in `people`.
4. Add an event of type `residence` or `occupation` for each address or trade, with the original words in `asWritten`.

## Check every document against the whole family
Not only the person you were looking for: witnesses, neighbours and godparents are often relatives.
- `python3 tools/name-variants.py --check FILE --for "NAME"` does it for a text: a saved page, a transcription or an extracted book. It goes over all surnames in the tree and their spellings, and shows first the lines where a first name of ours is close by.
- A handwritten page: transcribe it first, or read it with the list of surnames in front of you. Add spellings you meet to the family's `names.json`.
- A match is only a reason to look. Someone found by chance is written down.

## Blind second check, later
A second reading catches mistakes, but it **never holds up a round**. Findings go in as usual, and are checked afterwards.
1. **Enter the finding now, one grade lower** than its evidence would give: `Probable` instead of `Proven`, `Possible` instead of `Probable`. Write "waiting for a second check" in `why`, or in the event's `text`.
2. **Mark it for later:** add a task to `BACKLOG.md`, part D: "Second check: <source id>, <what it says>, grade after the check: ...".
3. **Check it later,** for example in the next round. A **separate agent** reads the image or original without seeing the first reading, the expected name or the reasoning. Ask it "what does this record say?", not "is this him?".
4. **The readings agree?** Raise the grade, remove the note and close the task. They differ? Keep both readings, and leave the grade low until it is settled.

This is for new findings read from records. Grades already in the archive stay as they are, and first-hand testimony is graded as before.

**A smaller, cheaper model browsed the books?** Its finds are only pointers. The main agent opens every one itself before using it.

## Before you write "not found"
1. Search for someone you know is there, in the same place and years. Nothing? Then the index doesn't cover it.
2. Try other spellings: `python3 tools/name-variants.py SURNAME FIRSTNAME`. Add forms you meet to the family's `names.json`.
3. Try women under maiden and married names, and the first name with a year and place but no surname.
4. Log the search in `SEARCH-LOG.csv`, and write it in `DEAD-ENDS.md`, part 3: where, which years, which spellings.
5. **Couldn't open it?** That is "could not reach", part 4: the exact archive, fond or book, the years, and what blocked you.

## Closing a link
Write a short proof brief in `research/round-NN/verification.md`: the claim, each source and what it says, what speaks against it, and why the grade is right.

## Where to look
"Checked by people" says who made the searchable entries. Entries read by a computer have more mistakes, but **every index can be wrong: open the image.** Terms change; this was written in December 2026.

| Site | Cost | Account | Checked by people? |
|---|---|---|---|
| [FamilySearch](https://www.familysearch.org) | free | needed, free | Mixed: volunteers' indexes, computer-read indexes that volunteers review, and full-text search read by a computer. The shared tree is written by users |
| [Ancestry](https://www.ancestry.com), [MyHeritage](https://www.myheritage.com) | paid, some parts free | needed | Mixed. Trees are written by users: use them as hints |
| [Find a Grave](https://www.findagrave.com) | free | only to contribute | Volunteers type them; not checked. Look at the photo |
| [BillionGraves](https://billiongraves.com) | free, paid extras | needed for some features | Volunteers type them from photos |
| [Internet Archive](https://archive.org) | free | only to borrow books | No: text is read by a computer |
| [JewishGen](https://www.jewishgen.org) | free, more search options for donors | needed, free | Yes, volunteers |
| [JRI-Poland](https://www.jri-poland.org) | free search | needed, free | Yes, volunteers |
| [Gesher Galicia](https://www.geshergalicia.org) | free search, paid membership for more | not for the basic search, as far as we know | Yes, volunteers |
| [Yad Vashem names database](https://collections.yadvashem.org/en/names) | free | not needed, as far as we know | Mixed: pages by relatives, lists, records. Read the scan |
| [Arolsen Archives](https://collections.arolsen-archives.org) | free | not needed, as far as we know | Mixed: some documents are scans that search doesn't cover |
| [National Library of Israel newspapers](https://www.nli.org.il/en/newspapers) | free | not needed, as far as we know | Mostly read by a computer |
| National, state and city archives | usually free to search, copies may cost | varies | Varies: often a catalogue only |

- **At home first:** papers, letters, backs of photos, prayer books, IDs, headstones.
- **By country:** a [directory of over 1,000 sources](https://gist.github.com/danmunz/85b7725536aed8730d5b7f25018d78c2) collected by Dan Munz. Credit it if you use it.
- **1950 US census:** `python3 tools/census-1950.py STATE SURNAME`.

Read each site's terms first, and note in `research/accounts.md` whether automation is allowed.

Good further guides: [autoresearch-genealogy](https://github.com/mattprusak/autoresearch-genealogy) and [genealogy-toolkit](https://github.com/Tracery-Genealogy/genealogy-toolkit). Where they differ from `AGENTS.md`, `AGENTS.md` wins.

The order of search, the check against the whole family and the search log were inspired by [genealogia-brasil](https://github.com/jotage0410/genealogia-brasil), in our own words.

Several of these rules follow a research process [shared by Arthur Duarte](https://x.com/arthrduarte/status/2137399837968457980).
