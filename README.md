# Hearthguard

An offline isometric tower-defense and base-building game for iPhone and iPad, in a style inspired by classic mobile strategy games. All art, models and music are original and generated in code: there are no image or audio files.

## Play

Open `index.html` in a browser (serve the folder with any static server, e.g. `python3 -m http.server`). The game fills the window. Add `?frame=1` to the URL to preview it inside an iPhone frame on a desktop.

## Mac app

A native macOS app lives in `macos/`: open `macos/Hearthguard.xcodeproj` in Xcode and press Run. See `macos/README.md`.

## Story

John Thomas rebuilds his village around the Hearth, an ancient flame his grandfather kept, and defends it from the Ember Clans night after night.

## Features

- Custom WebGL renderer (`g3.js`) with shadows, night lighting, weather and particle effects
- Castle and buildings up to level 10, walls, traps, special buildings and decorations with bonuses
- Defense waves with storm, fog, snow and blood-moon nights, wagers, bosses and the Last Light endless mode
- Hero (Knight, Ranger, Mage) with levels, gear, two abilities and skins
- 30-level campaign, revenge raids, daily quests, achievements, Star Chest and weekly events
- Animated prologue with narration, guided tutorial and story dialogue with character voices
- Synthesised jazz-funk soundtrack and sound effects (`audio.js`); standalone soundtrack page in `soundtrack/`
- Defense replays with breakthrough analysis, save codes and automatic backups

## Files

| File | Purpose |
|---|---|
| `index.html` | Game UI and logic |
| `g3.js` | WebGL renderer |
| `m3d/*.js` | 3D models and effects |
| `audio.js` | Music and sound effects |
| `story.js`, `prologue.js`, `voices.js` | Story, prologue cinematic, character voices |
| `replay.js`, `extras_save.js`, `extras_cos.js` | Replays, save backup and haptics, skins and weekly events |
