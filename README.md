# A Private Fitting: Deschamps et Cie

*Montmartre, 1893. Run a dressmaker's shop by day. By night, climb the side stair.*

A story game for adults, set in Paris from 1893 to 1895. It's the prequel to M.J. Fallon's novel *A Private Fitting*, and it tells how the shop began.

**[Play it in your browser](https://amandaluree.github.io/deschamps-et-cie/)** · [About the game](https://amandaluree.github.io/deschamps-et-cie/about.html) · 18+

<p align="center">
  <img src="store/screenshots/01-anouk.png" width="200" alt="Anouk Deschamps">
  <img src="store/screenshots/02-prologue.png" width="200" alt="The prologue">
  <img src="store/screenshots/03-the-house.png" width="200" alt="The house">
</p>
<p align="center">
  <img src="store/screenshots/04-the-counter.png" width="200" alt="Taking orders at the counter">
  <img src="store/screenshots/08-a-rival.png" width="200" alt="A rival lowers her prices">
  <img src="store/screenshots/09-saturday-night.png" width="200" alt="Saturday night: the week's accounts">
</p>

## The game

Anouk Deschamps has spent her life at someone else's sewing machine. Now she has the keys to a shuttered shop at the foot of the Butte, a few hundred francs, Rosa, and a book bound in violet.

- **By day, the shop.** Take orders from a doctor's wife, a laundress, a theatre costumer and a baker's daughter about to marry. Decide who sits at which dress: Rosa, the girls you hire, or Anouk herself. Every order has a deadline, and the workroom shows at a glance whether you can take one more.
- **Keep the shop alive.** Hire girls, pay the rent, watch the money in the tin, and answer rivals like Madame Lefort. You decide what kind of shop Deschamps et Cie will be.
- **By night, the rooms upstairs.** Seven women climb the side stair for what they can't ask for anywhere else. Each has her own story, her own needs and her own ending. Anouk, their Mistress, has to learn to read what each of them truly wants.
- **Five acts** run from the spring of 1893 to the winter of 1895, with an epilogue in 1899.
- **Two ways to play the evenings:** *Sweet & Sensual* closes the door, and *Sexy & Spicy* shows the full scenes. You can switch at any time.
- **Original period piano music,** synthesized live in the browser.
- **No ads, no accounts and no tracking,** and it plays offline.

**For adults.** It's a story about sex work and power between women: restraint, discipline and care, always consensual and always chosen. It's suggestive, never explicit.

## How it's built

It's a plain HTML, CSS and JavaScript web game, with no framework and no bundler. GitHub Pages serves the browser version from this repo. The same files are wrapped as an iPhone app with Capacitor 9 and built in the cloud by Codemagic.

| File | What's in it |
|---|---|
| `data.js` | Every word and every number: orders, the girls, the women upstairs, events and endings. The comment at the top explains `need` / `give`. |
| `game.js` | The engine: state, rules and screens, with no story text. |
| `style.css` | The look: paperback cream, plum and violet ink. |
| `music.js`, `sfx.js` | Three original piano pieces and the sound effects, synthesized with Web Audio, so there are no audio files. |
| `native.js` | The phone bridge. |
| `art/` | Portraits, rooms (dirty and clean), scenes and icons. |
| `about.html`, `support.html`, `privacy.html` | The game's web pages. |
| `store/` | The App Store listing and screenshots. |
| `codemagic.yaml` | The cloud build for iOS. |

### Run it locally

```
npm install
node scripts/serve.mjs
```

Then open the address it prints, at phone size.

## The books

*A Private Fitting* and M.J. Fallon's other books are at [mjfallonbooks.com](https://mjfallonbooks.com).

© 2026 M.J. Fallon. All rights reserved. The code is public so you can read it. It isn't licensed for reuse, and the art and writing belong to the author.
