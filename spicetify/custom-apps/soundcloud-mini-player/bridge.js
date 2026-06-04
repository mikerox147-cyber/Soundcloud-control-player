(function SoundCloudMiniPlayerBridgeExtension() {
  if (globalThis.__soundcloudMiniPlayerBridgeStarted) return;
  globalThis.__soundcloudMiniPlayerBridgeStarted = true;

  const WS_URL = 'ws://127.0.0.1:8765';
  const POLL_MS = 1200;
  const MIN_RECONNECT_MS = 800;
  const STATE_KEY = 'soundcloud-mini-player:bridge';

  let ws = null;
  let isConnecting = false;
  let lastConnectionAttempt = 0;
  let connectionRetryCount = 0;
  let lastTrackKey = null;
  let lastStableAlbumArt = null;
  let lastSongArtistKey = null;

  function publishState(patch) {
    const prev = globalThis.__soundcloudMiniPlayerBridge || {};
    const next = {
      wsUrl: WS_URL,
      connected: false,
      track: null,
      ...prev,
      ...patch,
      updatedAt: Date.now(),
    };
    globalThis.__soundcloudMiniPlayerBridge = next;
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  publishState({ connected: false, track: null });

  function waitForSpicetify() {
    if (!globalThis.Spicetify?.Player) {
      setTimeout(waitForSpicetify, 200);
      return;
    }
    main();
  }

  function buildArtUrl(meta) {
    if (!meta) return null;
    const raw =
      meta.image_xlarge_url ||
      meta.image_large_url ||
      meta.image_url ||
      meta.album_art_uri ||
      meta.album_cover_uri;
    if (!raw || typeof raw !== 'string') return null;
    if (raw.indexOf('localfile') !== -1) return null;
    if (/^https?:\/\//i.test(raw)) return raw;
    const id = raw.substring(raw.lastIndexOf(':') + 1);
    if (!id) return null;
    return `https://i.scdn.co/image/${id}`;
  }

  function buildArtist(meta) {
    if (!meta) return 'Unknown Artist';
    let artist = (meta.artist_name || '').trim();
    let i = 1;
    while (meta[`artist_name:${i}`]) {
      const extra = String(meta[`artist_name:${i}`]).trim();
      if (extra) artist = artist ? `${artist}, ${extra}` : extra;
      i += 1;
    }
    if (!artist && meta.album_title) artist = String(meta.album_title).trim();
    return artist || 'Unknown Artist';
  }

  function getTrackInfo() {
    const empty = {
      song: 'Unknown Track',
      artist: 'Unknown Artist',
      albumArt: null,
      isPlaying: false,
      timestamp: Date.now(),
      source: 'spicetify',
    };

    try {
      const data = Spicetify.Player.data;
      if (!data?.item?.metadata) return empty;

      const meta = data.item.metadata;
      const song = (meta.title || meta.track_name || '').trim() || 'Unknown Track';
      const artist = buildArtist(meta);
      let albumArt = buildArtUrl(meta);

      const key = `${song}|${artist}`;
      if (albumArt) {
        lastStableAlbumArt = albumArt;
        lastSongArtistKey = key;
      } else if (lastStableAlbumArt && lastSongArtistKey === key) {
        albumArt = lastStableAlbumArt;
      }

      return {
        song,
        artist,
        albumArt,
        isPlaying: !data.isPaused,
        timestamp: Date.now(),
        source: 'spicetify',
      };
    } catch {
      return empty;
    }
  }

  function sendTrackInfo() {
    const track = getTrackInfo();
    publishState({ track });

    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    try {
      const key = `${track.song}|${track.artist}|${track.isPlaying}|${track.albumArt || ''}`;
      if (key === lastTrackKey) return;
      lastTrackKey = key;
      ws.send(JSON.stringify(track));
    } catch {
      /* ignore */
    }
  }

  function handleCommand(command) {
    if (!command?.action) return;
    const action = String(command.action).toLowerCase();
    try {
      switch (action) {
        case 'play':
          if (!Spicetify.Player.isPlaying()) Spicetify.Player.play();
          break;
        case 'pause':
          if (Spicetify.Player.isPlaying()) Spicetify.Player.pause();
          break;
        case 'toggle':
          Spicetify.Player.togglePlay();
          break;
        case 'next':
          Spicetify.Player.next();
          break;
        case 'previous':
          Spicetify.Player.back();
          break;
        case 'like':
          if (typeof Spicetify.Player.toggleHeart === 'function') {
            Spicetify.Player.toggleHeart();
          }
          break;
        default:
          break;
      }
      setTimeout(sendTrackInfo, 300);
    } catch {
      /* ignore */
    }
  }

  function connectWebSocket() {
    const now = Date.now();
    if (isConnecting || now - lastConnectionAttempt < MIN_RECONNECT_MS) return;
    isConnecting = true;
    lastConnectionAttempt = now;

    try {
      if (ws && ws.readyState !== WebSocket.CLOSED) ws.close();
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        isConnecting = false;
        connectionRetryCount = 0;
        lastTrackKey = null;
        publishState({ connected: true });
        sendTrackInfo();
        setTimeout(sendTrackInfo, 500);
      };

      ws.onmessage = (event) => {
        try {
          handleCommand(JSON.parse(event.data));
        } catch {
          /* ignore */
        }
      };

      ws.onclose = () => {
        isConnecting = false;
        connectionRetryCount += 1;
        publishState({ connected: false });
        setTimeout(
          connectWebSocket,
          Math.min(5000 * Math.pow(2, connectionRetryCount), 30000),
        );
      };

      ws.onerror = () => {
        isConnecting = false;
        connectionRetryCount += 1;
        publishState({ connected: false });
        setTimeout(
          connectWebSocket,
          Math.min(3000 * Math.pow(2, connectionRetryCount), 20000),
        );
      };

      setTimeout(() => {
        if (ws && ws.readyState === WebSocket.CONNECTING) {
          isConnecting = false;
          ws.close();
        }
      }, 5000);
    } catch {
      isConnecting = false;
      publishState({ connected: false });
      setTimeout(connectWebSocket, 5000);
    }
  }

  function main() {
    connectWebSocket();
    setInterval(sendTrackInfo, POLL_MS);

    Spicetify.Player.addEventListener('songchange', () => {
      lastTrackKey = null;
      setTimeout(sendTrackInfo, 120);
    });
    Spicetify.Player.addEventListener('onplaypause', () => {
      lastTrackKey = null;
      setTimeout(sendTrackInfo, 120);
    });

    window.addEventListener('beforeunload', () => {
      try {
        if (ws) ws.close();
      } catch {
        /* ignore */
      }
    });

    console.log('[SoundCloud Mini Player] Custom app bridge active →', WS_URL);
  }

  waitForSpicetify();
})();
