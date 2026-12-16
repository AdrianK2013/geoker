# Geoker

- Live site: https://geoker.vercel.app
- GitHub repo: https://github.com/AdrianK2013/geoker
- Artifact: https://claude.ai/artifact/L6rbZPJ2Zrv9zus2hiM8gd
- Chat log: `CHAT_CONTEXT.md`

A geography roguelike card game. Every card is a real country; hands are built from shared land borders.

Static site: `index.html`, `game.js`, `data.js`, `map.js`, `flags.png`. No build step is needed to deploy.

`build/` holds the scripts that generate `data.js` and `map.js` from open data.

## Credits
- Country data: [world-countries](https://github.com/mledoze/countries) by Mohammed Le Doze (ODbL)
- Map: Natural Earth via world-atlas (public domain)
- Flags: flag-icons (MIT)
