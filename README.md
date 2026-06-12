# SoundCloud Mini Player

Open-source Electron mini-player with a WebSocket bridge to a browser extension, desktop audio visualizer, and rotating GIF artwork from a local folder.

**GitHub:** [mikerox147-cyber/Soundcloud-control-player](https://github.com/mikerox147-cyber/Soundcloud-control-player)
**You can find the exe in release**

## License

MIT — see [LICENSE](LICENSE).

## Requirements

- Node.js 18+
- Windows (primary target; other platforms are untested here)
- **SoundCloud** or **Spotify web**: Chromium browser with the bundled extension loaded  
- **Spotify desktop (Spicetify)**: optional [Spicetify extension](spicetify/README.md) — no browser needed

## Run from source

```bash
npm install
npm start
```

The WebSocket bridge starts automatically inside the app (port `8765` by default).

## Build a Windows `.exe` (portable, no installer)

```bash
npm install
npm run dist
```

Output: `release/SoundCloud Mini Player x.x.x.exe` (portable executable). Double-click to run; no command prompt is required.

If `npm install` fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, fix your corporate TLS/proxy setup or try Node’s system CA store:  
`set NODE_OPTIONS=--use-system-ca` (PowerShell: `$env:NODE_OPTIONS='--use-system-ca'`) then run `npm install` again.

## Configuration

- **`gifs/config.json`**
  - `files`: optional list of GIF filenames; if empty, all `.gif` files in `gifs/` are used.
  - `gifRotateMs`: milliseconds before switching to the next GIF (default `10000`).
  - `fallbackLoopMs`: fallback timing for GIF metadata parsing.
  - `durationMsByFile`: optional per-file durations in milliseconds.

- **`spotify/config.json`** (Spicetify / desktop save target)
  - `savePlaylistUri`: playlist URI, Spotify playlist URL, or playlist ID. Leave blank to save to **Liked Songs**.
  - `savePlaylistName`: optional display name (used by the Spicetify app UI).
  - In portable mode, edit the file next to the `.exe`. From source, it lives in the project `spotify/` folder.
  - You can also pick a playlist in Spotify under sidebar **Mini Player** → **Save destination**.

- **`SOUNDCLOUD_MINI_PLAYER_WS_PORT`**: override bridge port if `8765` is taken.

### Global hotkeys (desktop app)

Work system-wide while the mini player is running:

| Shortcut | Action |
|----------|--------|
| Ctrl + Numpad 8 | Play / pause |
| Ctrl + Numpad 9 | Next track |
| Ctrl + Numpad 7 | Previous track |
| Ctrl + Numpad 4 | Save / like |

Uses the numeric **keypad** (`num8`, not the top-row `8`).

## Browser extension

Load the `extension` folder as an unpacked extension in Chrome/Edge (Developer mode → Load unpacked), or run `.\scripts\build-extension.ps1` and install the zip/XPI from `dist/`. Works on SoundCloud and [open.spotify.com](https://open.spotify.com).

## Spicetify (Spotify desktop app)

If you use **Spicetify**, install the **custom app** (sidebar entry “Mini Player”; bridge runs on startup):

```powershell
.\scripts\install-spicetify-extension.ps1
spicetify apply
```

Details: [spicetify/README.md](spicetify/README.md).

Use **either** the Spicetify desktop bridge **or** Spotify in the browser, not both.

## Contributing

Issues and pull requests are welcome. By contributing, you agree your work is under the MIT license.
