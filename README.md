# Retro Arena Launcher

A clean, retro-styled Windows desktop launcher & live server browser for **[DOS.Zone Multiplayer Hub](https://dos.zone/mp/)**.

Play classic late-90s arena shooters directly from a unified desktop client with per-game retro color themes, saved filters & skins, custom crosshairs, Half-Life / CS 1.6 autoexec keybinds, and multi-server background hosting with a 24/7 Watchdog.

---

## Screenshots

| Game Selection & Live Overview | Live Server Browser (Half-Life DM) |
|---|---|
| ![Home Screen](docs/screenshots/home.png) | ![Half-Life DM Server Browser](docs/screenshots/server-browser-hldm.png) |

| Create Server & Background Hosting | Skins, Custom Crosshair & Autoexec |
|---|---|
| ![Create Server Dialog](docs/screenshots/create-server.png) | ![Skins & Options](docs/screenshots/options-crosshair.png) |

---

## Supported Games

- **Half-Life Deathmatch** (1998) — Xash3D FWGS
- **Quake II** (1997) — Q2PRO
- **Quake III Arena** (1999) — ioquake3
- **Unreal Tournament '99** (1999) — UT99-Rewasm
- **Counter-Strike 1.6** (2000) — Xash3D FWGS

---

## Key Features

- **Classic Retro UI & Per-Game Color Themes** — Individual color palettes and matching Windows titlebars for each game.
- **Live DOS.Zone Server Browser** — Real-time server list with map previews, player & bot counts, Dedicated/P2P badges, search/sort/filter persistence, and automatic offline-P2P ghost filtering.
- **Multi-Server Background Hosting + 24/7 Watchdog** — Host one or multiple servers in the background (with Spectator mode, live Server Log, remote map switcher, console commands, sequential boot queue, and automatic Watchdog restart on IP changes/disconnects).
- **Custom Crosshair & In-Game Overlay (`F9` / `Shift+Tab`)** — 6 crosshair styles, free color picker, size slider, automatic `crosshair 0/1` sync, `F11` fullscreen toggle, and `Ctrl+Q` quick exit.
- **Autoexec / Keybinds (Half-Life & CS 1.6)** — Save custom binds locally (including 1-click presets like `Q` next weapon, `Shift` Longjump macro, and mouse-wheel jump).
- **Retro UI Sound Effects & Background Music** — Toggleable synthesized retro SFX and menu soundtrack (auto-pauses during matches).
- **Bilingual (DE / EN)** — Instant language switch in the titlebar.
- **Automatic Update Check** — Silently checks GitHub Releases on startup and notifies you when a new version is available.

---

## Download & Installation

Download the latest release from the [GitHub Releases](https://github.com/grandstyle/retro-arena-launcher/releases/latest) page:

- **`Retro-Arena-Launcher-Setup.exe`** — Windows installer with selectable installation directory & Desktop/Start Menu shortcuts.
- **`Retro-Arena-Launcher.exe`** — Portable single-file Windows executable (no installation required).

---

## Automated Background Hosting (CLI / `.bat`)

You can launch Retro Arena Launcher with `--autohost="path\to\servers.json"` (and optionally `--minimized`) to automatically boot one or more background servers on startup (using the built-in sequential boot queue and 24/7 Watchdog):

```bat
start "" "Retro-Arena-Launcher.exe" --autohost="servers.json"
```

Example `servers.json` (leave as `[]` if you don't want any servers started automatically):

```json
[
  {
    "gameId": "hldm",
    "name": "My Retro Arena Server",
    "map": "crossfire",
    "maxPlayers": 16,
    "botCount": 4,
    "botSkill": 2,
    "fragLimit": 100,
    "timeLimit": 0,
    "gravity": 800,
    "welcomeMsg": "Welcome! Have fun!"
  }
]
```

Supported `gameId` values: `hldm`, `q2`, `q3`, `ut`, `cs16` (optional `"enabled": false` skips an entry).

---

## Build from Source

```bash
npm install
npm start          # Run in development
npm run build      # Build portable & NSIS Windows installer in dist/
```

---

## Credits & Acknowledgements

- **Powered by [DOS.Zone](https://dos.zone/mp/):** All live multiplayer lobbies, WebRTC signaling, STUN/TURN relays, and browser game streaming are provided by the DOS.Zone team. Please consider supporting them at **[dos.zone/support](https://dos.zone/support)**.
- **Open-Source Engines:** Xash3D FWGS, Q2PRO, ioquake3, and UT99-Rewasm.
- **Disclaimer:** This is an unofficial open-source community launcher and is not affiliated with Valve, id Software, or Epic Games.

---

## Support the Creator

If you enjoy **Retro Arena Launcher**, feel free to leave a ⭐ on GitHub or support development on Ko-fi:

- ☕ **[Support on Ko-fi](https://ko-fi.com/jumpgeil)**

---

## License

Released under the [MIT License](LICENSE).
