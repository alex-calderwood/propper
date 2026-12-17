# running-story

Tell a surreal story that you earn by running or lifting, with every word written in advance.

The Long Tuesday is a web page for a phone. You open a link, pick run or workout, and earn eight odd things by moving. Then you find out what they do when they meet each other. All 28 pairs are fully written at three levels (success, slip, fail), so every combination works, and no two take the story the same way. Nothing is invented at play time: no AI, no network calls, no sign-in. Your game stays in the phone's local storage.

## Add writing

Copy a file in `10-write-the-story/` and change its words. Run `npm run check` to see what is still missing. Full steps are in [10-write-the-story/HOW-TO-WRITE.md](10-write-the-story/HOW-TO-WRITE.md).

## How it works

### 10 Write the story

All the words live here as plain Markdown files, one per thing you find, per pair of things, per move and per ending, so writers can add to them without touching code.

### 20 Check the story

Reading those files into one story and listing every missing passage keeps a half-written pair from ever reaching a player; the same check is shown on the home page as "84 of 84".

### 30 Tell the story

The engine is the rules of a session (opening, rounds, finding, combining, recap, ending), kept free of any screen so the same story works for running and for lifting and can be tested on its own.

### 35 Find your way

When you run, the choices are made by walking: the phone's location says where you are, three real places nearby are offered as arrows with live distances, and the thing waiting at the place you reach first is the thing you find.

### 40 Show the game

The page opens on a landing picture with only the game's name, then turns the engine's state into plain screens a phone can read, shows an icon for each thing with a "What I have" view, speaks the pre-written lines aloud, asks for location only when you tap "Use my location", and keeps only your game in progress. The name is one line in `40-show-the-game/05-name-the-game.js`.

### 60 Map the city

OpenStreetMap data for New York City, cut into about 1,200 small static tiles (about 6 MB, 2 MB compressed), so there is no live map service, no key and no rate limit. Outside New York the game says so and offers practice mode. Map data © OpenStreetMap contributors, ODbL.

### 50 Put it online

A small build copies the page, its scripts and the story into `dist/`, which is plain files that any static host can serve. A live copy is at https://running-story.pages.dev.

## Commands

- `npm test` runs every test (Node 20 or later, no dependencies).
- `npm run check` lists missing writing and exits 1 if there is any.
- `npm run build` makes `dist/`; it refuses to build a story with gaps.
- `npm run tiles` remakes the map tiles from OpenStreetMap files (see `60-map-the-city/README.md`).
- `npm run serve` shows `dist/` at http://localhost:8787.

## Licence

GPL-3.0-only. See `LICENSE` and `ATTRIBUTION.md`, which name the two projects whose ideas this builds on and the commits read.
