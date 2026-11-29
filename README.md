# Ember Clash — Two-Player Fighting Game

A complete two-player fighting game for the make.fun best-two-player-fighting-game bounty. Two fighters share one keyboard on one screen in the Ember Arena.

## Fighters

- **KIRA — Ember Blade** (Player 1, crimson): fast slashes, long reach, light hits. Her blade gives her the longest punch in the game.
- **BRAM — Stone Fist** (Player 2, teal): slow, heavy, hits like a landslide. His Avalanche Slam does the most damage of any move.

## Controls

| | Player 1 (Kira) | Player 2 (Bram) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch | F | K |
| Kick | G | L |
| Heavy | H | ; |
| Dash | V | ' |

Mouse: click **FIGHT!** on the title screen, **REMATCH** on the winner screen. `D` on the title screen watches an AI demo match. `R` rematches after a match ends.

## Rules

- Best of 3 rounds, first to 2 round wins. 60-second round timer; on time-up the healthier fighter takes the round.
- Every move has distinct reach, startup and recovery: jabs are fast and short, kicks reach further, heavies are slow but devastating. Blocking stops damage (heavies chip a little). Dashing closes distance fast.
- Hit-stop freezes the action on every landed blow, hit sparks and floating damage numbers mark each hit, and a combo counter tracks consecutive hits.
- WebAudio synth sound effects only — no audio files, no network requests. The game runs fully offline from its own files.

## Structure

- `game/index.html` — the page
- `game/src/config.js` — constants and fighter stats
- `game/src/input.js` — keyboard state for both players
- `game/src/fighter.js` — fighter state machine and hit resolution
- `game/src/game.js` — match rules: rounds, timer, AI, shot staging
- `game/src/effects.js` — particles, sparks, damage numbers, screen shake
- `game/src/audio.js` — synth sound effects
- `game/src/render.js` — stage, fighters, HUD, title and winner screens
- `game/src/main.js` — boot and fixed-step game loop
- `main.ts` — copy-only entrypoint: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Play locally

```
node serve.ts   # then open http://localhost:8080
```

## Screenshots

Staged with `?shot=title|fight|ko` — real renders of the game's own code:

1. `1-cover.jpg` — title screen with both fighters and controls
2. `2-fight.jpg` — mid-fight: Kira's blade slash landing on Bram, combo counter live
3. `3-ko.jpg` — K.O.! Bram down, Kira victorious, winner screen
