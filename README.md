# Memory Match: Grand Tour

The new version of Memory Match, live at https://memory.medalkatz.com. It is a separate copy: the original game, its code and its scores are not touched. The original's code is still in this repository's history, at the tag `original-v2.0`.

## Where things are

- `src/js/engine.js`: the rules, scoring, Journey stops and Daily Deal. No drawing in here.
- `src/js/main.js`, `board.js`: the screens and the cards on the table.
- `src/js/audio.js`, `fx.js`: sound, vibration and confetti, all made in code.
- `src/js/net.js`: leaderboards. Scores that can't be sent wait on the device.
- `src/style.css`, `src/index.html`: look and layout.
- `src/js/cards.js`: the 24 cards. Change an emoji, its color, name or caption here.
- `art/backs.mjs`: the six card backs, drawn as SVG.
- `docs/`: the finished site. GitHub Pages serves this folder, so what is pushed here is live.

The first version used drawn travel posters instead of emojis. They are kept at the tag `poster-cards`.

## Change something

```
npm install
npm test          # rules, scoring and score saving
npm run balance   # simulated players on every mode
node build.mjs    # rebuild the site into docs/ (add --art after changing the drawings)
```

`node build.mjs --lab` also builds a test page at `/lab/`. It never posts scores. Run the plain build again before pushing.

## Leaderboards

Same database and table as the original, with separate boards: `memory-tour-daily`, `memory-tour-alltime` and `memory-tour-daily-deal`. The original's scores were copied in once, on December 26, 2026, and carry an "Original" tag. Classic keeps the original scoring, so old and new scores compare fairly: 125,000 a pair, 25,000 off a miss, 10,000 off each second after the first ten.
