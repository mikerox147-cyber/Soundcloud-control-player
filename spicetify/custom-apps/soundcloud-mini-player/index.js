const react = Spicetify.React;
const { useState, useEffect } = Spicetify.React;

const STATE_KEY = 'soundcloud-mini-player:bridge';

function readBridgeState() {
  try {
    if (globalThis.__soundcloudMiniPlayerBridge) {
      return globalThis.__soundcloudMiniPlayerBridge;
    }
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return globalThis.__soundcloudMiniPlayerBridge || null;
  }
}

function StatusPage() {
  const [state, setState] = useState(() => readBridgeState() || { connected: false, track: null });

  useEffect(() => {
    const tick = () => setState(readBridgeState() || { connected: false, track: null });
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, []);

  const connected = !!state.connected;
  const track = state.track;
  const wsUrl = state.wsUrl || 'ws://127.0.0.1:8765';

  return react.createElement(
    'section',
    { className: 'contentSpacing scmp-app' },
    react.createElement(
      'div',
      { className: 'scmp-header' },
      react.createElement('h1', null, 'SoundCloud Mini Player'),
      react.createElement('p', { className: 'scmp-sub' }, 'Spotify desktop bridge for the floating mini player.'),
    ),
    react.createElement(
      'div',
      { className: `scmp-card ${connected ? 'scmp-card--ok' : 'scmp-card--warn'}` },
      react.createElement('h2', null, 'Bridge'),
      react.createElement('p', null, connected ? 'Connected to desktop player' : 'Not connected'),
      react.createElement('p', { className: 'scmp-mono' }, wsUrl),
      !connected &&
        react.createElement(
          'p',
          { className: 'scmp-hint' },
          'Start the desktop mini player first (npm start or the portable .exe), then restart Spotify if needed.',
        ),
    ),
    track &&
      react.createElement(
        'div',
        { className: 'scmp-card' },
        react.createElement('h2', null, 'Now playing'),
        track.albumArt &&
          react.createElement('img', {
            className: 'scmp-cover',
            src: track.albumArt,
            alt: '',
          }),
        react.createElement('p', { className: 'scmp-title' }, track.song || '—'),
        react.createElement('p', { className: 'scmp-artist' }, track.artist || '—'),
        react.createElement(
          'p',
          { className: 'scmp-meta' },
          track.isPlaying ? 'Playing' : 'Paused',
        ),
      ),
    react.createElement(
      'div',
      { className: 'scmp-card scmp-card--flat' },
      react.createElement('h2', null, 'Tips'),
      react.createElement(
        'ul',
        { className: 'scmp-list' },
        react.createElement('li', null, 'The bridge runs when Spotify starts (via this custom app).'),
        react.createElement('li', null, 'Use either this desktop bridge or the browser extension on Spotify — not both.'),
        react.createElement('li', null, 'Controls in the mini player: play, skip, save (heart).'),
      ),
    ),
  );
}

function render() {
  return react.createElement(StatusPage);
}
