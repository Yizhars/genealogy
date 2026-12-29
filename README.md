# Family archive template

Build a private archive of your own family with an AI agent: a family tree, documents, a timeline, a map and a written story, where **every fact has a source and a confidence grade**.

> **Everything in here is fictional.** The Dugmai and Bedioni families, their places and their documents are invented examples.

## Start
```
git clone https://github.com/Yizhars/genealogy.git my-family
cd my-family
```
Open the folder in Claude Code, or a similar agent, and say:

> Read START-HERE.md and help me set this up for my family.

**Clone it, don't fork it.** A fork of a public repository is public, and your family's data should not be. The agent will help you keep your copy private.

To look around first, run `bash tools/test-all.sh` and open `sites/example/index.html`. You need Git, Node 18+ and Python 3.9+. On Windows, use WSL or Git Bash.

## What you get
- **A website that works offline:** tree, documents, timeline, map, story and "what's new". The menus are in Hebrew; an agent can translate them.
- **The family's moves on the map:** press play and watch who moved where, year by year, with a source for every move. The idea and most of its drawing code are by Daniel Blum.
- **On each person's page:** a source icon and a ? beside uncertain facts, where they lived and worked, and a "Clues" tab with what is still unknown and what was already checked.
- **A research method:** graded evidence, room for family stories and hearsay, and a list of dead ends so nobody searches twice.
- **Rules for AI agents:** never invent, keep originals, log every edit, ask before sharing.
- **Privacy by default:** living people appear by name only, and each site shows only what you allow.

**Your data stays in your own folder.** Git keeps every version; push to a private repository for a backup. Newer versions of the site and tools: `bash tools/update-template.sh`.

More: [how it is built](MULTI-FAMILY.md) · [research method](docs/METHOD.md) · [rules for agents](AGENTS.md)

<div dir="rtl">

## בעברית

תבנית לבניית ארכיון משפחתי פרטי בעזרת סוכן AI: אילן יוחסין, מסמכים, ציר זמן, מפה וסיפור משפחתי. לכל פרט יש מקור ודרגת ביטחון, וגם זיכרונות וסיפורים מהמשפחה מתקבלים, עם ציון של מי שסיפר.

בדף של כל אדם יש סמל שמוביל למקור של כל פרט, סימן שאלה ליד פרט לא ודאי, איפה חי ובמה עבד, ולשונית "רמזים": מה עוד לא ידוע, איפה לחפש ומה כבר נבדק.

במפה יש גם "נדידה": לוחצים על "הפעלה" ורואים מי עבר לאן, שנה אחרי שנה. הרעיון ורוב קוד הציור הם של דניאל בלום.

**איך מתחילים:** משכפלים את המאגר (clone), פותחים את התיקייה ב־Claude Code או בסוכן דומה, וכותבים לו: "קרא את START-HERE.md ועזור לי להקים את זה למשפחה שלי".

**מה צריך:** Git, ‏Node 18 ומעלה ו־Python 3.9 ומעלה. ב־Windows משתמשים ב־WSL או ב־Git Bash.

**רוצים קודם להסתכל?** מריצים את הבדיקות, ואז פותחים בדפדפן את `sites/example/index.html`:

<div dir="ltr">

```
bash tools/test-all.sh
```

</div>

בסוף צריך להופיע `ALL TESTS PASSED`.

**חשוב:** לא לעשות fork. עותק כזה של מאגר ציבורי הוא ציבורי, והמידע על המשפחה שלכם צריך להישאר פרטי.

כל האנשים, המקומות והמסמכים בדוגמאות הם בדיוניים.

</div>

## Licence
[MIT](LICENSE). Fonts, map and one bundled tool have their own terms: [THIRD-PARTY.md](THIRD-PARTY.md).
