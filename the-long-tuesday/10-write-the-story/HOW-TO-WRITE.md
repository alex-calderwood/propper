# How to write

You do not need a programmer. Copy a file, change its words, run `npm run check` (or open the home page and look at the coverage list). Everything a player reads or hears is in this folder.

In two lines: add a thing to find as a file in `20-find-things/` with its icon beside it, then add one file for each pair it makes with the things already there (`30-combine-things/`) and one move in `40-choose-moves/`. The check names every file you still owe, icon included.

## The files

Every file is Markdown with an optional block at the top between `---` lines (`key: value`) and sections that start with `## name`. Write plain sentences. A blank line starts a new paragraph. A section that is a list of `- ` lines is a list. Leave out em dashes and anything the voice would stumble on, because the phone reads every word aloud.

### A thing to find: `20-find-things/NN-name.md`

```
---
id: umbrella            (short, lower case, used by the other files)
name: The Umbrella That Rains Indoors
lives_at: [transit, books, civic]   (kinds of real place it waits at)
---
## lead       Why you walk toward it. One or two sentences.
## lines      Three or more lines, as "- " items, spoken during the stretch.
## success    What you find when you held the pace, or the group did well.
## slip       What you find when it went so-so. It still works, with a wrinkle.
## fail       What you find when it went badly. It still works, comically.
## recap      One short line for "what you know so far".
```

`lives_at` is how the game decides which place in the real city a thing waits at: when you walk, each of the three ways you see is a real nearby place, and the thing whose `lives_at` matches that kind of place is the one you find there. Use these kinds: green (parks and gardens), water, transit (subway stations), faith (churches, mosques, synagogues), books (libraries), civic (town halls, courthouses, post offices, fire stations), food (cafes), square (plazas and squares), art (museums, theaters, artworks), corner (any street corner). Give two or three. The check refuses a thing with none, or a kind that is not on this list.

### Its icon: `20-find-things/NN-name.svg`

Same file name as the thing, ending `.svg`. Copy an existing icon and change the drawing. Keep to the house style so they read as a set: viewBox `0 0 64 64`, strokes 4 wide with round ends, drawn in `currentColor` (the page sets the color, and draws it dashed for things not found yet), a soft fill by giving the shape `class="soft"` (the page's look decides what that fill is: today none, so there are exactly two tones), and bold shapes that read at thumb size. Draw it yourself. The check refuses a missing icon, and an icon with scripts, event handlers, pictures, styles or links to anywhere else. The icon always appears next to the thing's name, never alone, because the game is also played by voice. "What I have" in the game shows all the icons: found (with the level), not found yet (dashed), and the pairs combined.

### A pair: `30-combine-things/one+two.md`

```
---
clues: [umbrella, door]      (the two ids, in the order the things are numbered)
lean: strange                (tender, strange or silly)
---
## success
## slip
## fail
## recap       One short line for "what you know so far".
```

Every pair must exist and every level must be written. A pair never dead-ends: even at fail it works, only worse and funnier. Each pair should take the story in a slightly different direction from the others, so give it one new small fact.

### A move: `40-choose-moves/NN-name.md`

```
---
id: overhead-press
name: Overhead press
finds: umbrella       (the thing this move earns; one move per thing)
seconds: 40
do: 6 slow presses with a pause at the top.
---
## reason   Why the story needs this move. Always give one.
## swap     The knee-friendly version.
## lines    Three or more narration lines, as "- " items, funny, spoken during the set.
```

Prefer harder moves for fewer reps over big rep counts.

### An ending: `50-end-the-story/NN-name.md`

```
---
id: tuesday-goes-gently
name: Tuesday goes gently
min_pairs: 3           (optional: how many pairs must have been combined)
min_avg: 1.5           (optional: average level, see below)
lean: tender           (optional: the most common lean)
pairs: [door+key]      (optional: pairs that must have been combined)
---
## ending
```

## The three rules, in words

**What a level is.** In run mode you hold a pace for a stretch. Held for more than 85% of it is success, half or more is slip, less than half is fail. In workout mode every player taps success, slip or fail, and the group's level is the most common tap. If two levels tie, the lower one wins.

**What level a pair plays at.** The lower of the two levels its things were found at. Success with slip plays as slip.

**Which ending is told.** Endings are tried in file order, so put the most specific first. The first ending whose conditions all hold is told. A pair scores 2 for success, 1 for slip and 0 for fail, and `min_avg` is the average over the pairs combined. `lean` is the most common lean among the pairs combined; if two leans tie, the first of tender, strange, silly wins. The last ending must have no conditions at all. It is the fallback, and it is what you get for ending early.

## Adding a ninth thing

Add its file (with `lives_at`) and its icon in `20-find-things/` and its move in `40-choose-moves/`. The check now reports eight new pairs, three levels each, 24 passages. Write the eight pair files (`umbrella+newthing.md`, `door+newthing.md` and so on, named after the two ids) and the page will show 108 of 108.
