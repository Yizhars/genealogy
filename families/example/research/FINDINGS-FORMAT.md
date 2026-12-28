# Findings: one JSON file per branch per round
> **FICTIONAL EXAMPLE.** Every person, place, date and document in this folder is invented.

`research/round-NN/<branch>/findings.json`. Only things actually opened go in `sources`.
```
{
 "branch": "...", "round": 1,
 "sources":  [{"id","title","titleOrig","type","date","archive","ref","url","quote","translation","uncertain":[],"summary","informant","readFrom":"image|index|transcription|webpage","originals":[{"file","label"}],"how"}],
 "facts":    [{"person","field","value","sources":[],"grade":"Proven|Probable|Possible|Unresolved|Disproven","why"}],
 "links":    [{"from","relation","to","sources":[],"grade","why"}],
 "leads":    [{"claim","caution","settle","sources":[]}],
 "checked":  [{"where","years","pages","spellings","result"}],
 "blocked":  [{"site","what_happened","what_a_person_should_do"}]
}
```
No original could be kept? Use `noOriginal` with the reason.
