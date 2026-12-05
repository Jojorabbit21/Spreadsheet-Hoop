<p align="center">
  <img src="extension/icons/icon128.png" width="96" alt="Spreadsheet Hoop icon">
</p>

<h1 align="center">Spreadsheet Hoop</h1>

<p align="center">
  NBA scores, box scores and play-by-play in a Chrome popup that looks like a spreadsheet.
  <br>
  <a href="https://jojorabbit21.github.io/Spreadsheet-Hoop/">Website</a> · <a href="README.ko.md">한국어</a>
</p>

<p align="center">
  <img src="docs/screenshots/en-games.png" width="270" alt="Games sheet">
  <img src="docs/screenshots/en-game.png" width="270" alt="Game sheet with box score">
  <img src="docs/screenshots/en-team.png" width="270" alt="Team sheet">
</p>

## Features

- **Games** — every game of the day with records, scores and status. Live games show the quarter and clock in red. Browse other days with ◀ ▶.
- **Before tip-off** — the game sheet becomes a preview: win probability, season series, a side-by-side team comparison, team leaders, the injury report (injury and expected return date), both rosters with season averages, and each team's last five games.
- **Game sheet** — quarter-by-quarter scores, a box score split into starters and bench (MIN, PTS, REB, AST, FG, 3PT, FT, STL, BLK, TO, PF, TS%, +/-), team shooting percentages, and the full play-by-play below it.
  - Play-by-play can be filtered to scoring plays or a single quarter, and sorted either way.
  - During a live game, the five players on the floor are marked with ●, and every stat that changed since the last refresh is highlighted: green for good changes, red for bad ones, yellow for neutral ones such as minutes.
- **Team sheet** — record, home/road split, division standing, streak, points for and against, next game, last five results and a sortable roster with injury status.
- **Player sheet** — profile, season / playoff / career averages (with TS%) and the last five games.
- **Standings** — both conferences with W-L, PCT, GB, last 10, streak and home/road records.
- **Favorite team** — pinned to the top of Games, with its score margin on the toolbar badge and optional alerts for tip-off, clutch time (last 2 minutes, within 5 points) and the final.
- **Sheets like a workbook** — every game, team and player you open becomes a sheet tab at the bottom (up to 10).
- **Korean and English** — switch in Settings. The first run follows the browser language.

Everything runs in the browser: no server, no account and no data collection.

## Install

**[Add to Chrome from the Chrome Web Store](https://chromewebstore.google.com/detail/jcidipbpgdolodpblhajmiblfailmcdh)**. Edge, Whale and other Chromium browsers install it from the same page (in Edge, click **Allow extensions from other stores** the first time).

The extension also runs in Firefox 140+, but there is no Firefox listing yet. To install from source instead:

1. Clone or download this repository.
2. Chrome, Edge or Whale: open `chrome://extensions` (`edge://extensions`, `whale://extensions`), turn on **Developer mode**, click **Load unpacked** and choose the `extension` folder.
3. Firefox: open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and choose `extension/manifest.json` (it stays until Firefox restarts).
4. Pin Spreadsheet Hoop to the toolbar.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Alt`+`Shift`+`N` | Open the popup from anywhere |
| `←` `→` | Previous / next day |
| `T` | Today |
| `R` | Refresh |
| `Alt`+`G` / `S` / `T` | Games / Standings / Settings |
| `⌫` | Back to Games |

## Development

There is no build step. The extension is plain JavaScript modules in `extension/`.

```
extension/
├── manifest.json     # Manifest V3
├── popup.html/.css/.js
├── api.js            # ESPN requests and parsing
├── background.js     # toolbar badge and notifications
├── i18n.js           # Korean / English UI strings
├── _locales/         # store name and description per language
└── preview.html      # dev only: the popup in a normal tab
```

To work on the popup without reloading the extension, serve the folder and open the preview page, which stands in for the `chrome.*` APIs:

```bash
python3 -m http.server 8765 --directory extension
```

Then open <http://localhost:8765/preview.html>.

To build the zip for the Chrome Web Store (written to `release/`):

```bash
./scripts/build-zip.sh
```

Notes for the store listing (permissions, privacy) are in [docs/STORE.md](docs/STORE.md) (Korean).

## Data and disclaimer

Data comes from ESPN's public, undocumented API ([espn.com/nba](https://www.espn.com/nba/)). It can change or stop working without notice.

Spreadsheet Hoop is an unofficial project. It is not affiliated with, endorsed by or sponsored by ESPN, the NBA or any of its teams. Game data, player information and team names belong to their respective owners.

## License

[MIT](LICENSE) © 2026 Jor
