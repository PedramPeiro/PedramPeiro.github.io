# pedrampeiro.github.io

Personal website of Pedram Peiroasfia, in English and French.

- Text: `src/content.en.json` and `src/content.fr.json` (same keys in both)
- Game model: `src/model.js`. Game screen: `src/game.js`
- Layout: `src/template.mjs` and `src/style.css`

```
npm run build   # writes docs/
npm test        # checks the game model
npm run serve   # http://localhost:4173
```

`docs/` is the built site. Edit `src/`, not `docs/`.
Add `?seed=3` to the address to replay the same week.
