# Plan

A bilingual (Argentine Spanish and English) site that takes someone from never having held a guitar to playing a whole song. It pairs with the tutor game, [guitar-rock-gods](https://github.com/arielik/guitar-rock-gods).

Both apps read the same `shared/` folder: the score format, the 21 lessons, the exercises and the word list. This repository owns it. Read [shared/README.md](shared/README.md) before touching a score.

## Milestones

- [x] **Online and bilingual.** Lesson map in both languages, shared data with its checks, automatic deploy.
- [x] **Player.** Every exercise plays with tab, neck, both hands, loop and speed, on a computer and on a phone.
- [x] **Stages 1 to 3.** Anatomy, tuner and the first eleven lessons, with demonstrations and checks.
- [x] **Stages 4 to 6.** The other ten lessons and the theory toys.
- [x] **Import and export.** Scores open from and save to `.json`, plus text tab and MIDI.
- [ ] **YouTube, checked for real.** The tab follows a video. Built and tested against a simulated player only; it still needs a try with a real video.
- [ ] **Tuner, checked for real.** It reads a simulated string to a tenth of a hertz; it still needs a real guitar and a Mac microphone.

## Rules

- Every text exists in both languages. `npm test` fails if one is missing, or if the Spanish slips out of voseo.
- No external images. Drawings are SVG or canvas.
- Music is original or in the public domain. No tabs of copyrighted songs.
- `npm run check` passes before anything reaches `main`.
