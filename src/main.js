const { app, BrowserWindow, ipcMain, session, nativeTheme, shell } = require('electron');
const path = require('path');

// Prevent Chromium from throttling background host timers/rAF to 1 FPS (fixes 850ms+ host latency)
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
const fs = require('fs');
const crypto = require('crypto');
const {
  GAME_CATALOG,
  detectGameIdFromRoom,
  getLevelshotUrl,
  getGameModeLabel,
  buildGameUrl
} = require('./gameCatalog');

const CLOUD_API = 'https://cloud.dos.zone';
const NET_API = 'https://net.dos.zone';
const ROOM_VERSION = 108;

const THEME_TITLEBAR = {
  home: { color: '#101010', symbolColor: '#f5a623' },
  hldm: { color: '#17130d', symbolColor: '#f5a623' },
  q2:   { color: '#0c160e', symbolColor: '#4ade80' },
  q3:   { color: '#140808', symbolColor: '#ff4d4d' },
  ut:   { color: '#0b1628', symbolColor: '#38bdf8' },
  cs16: { color: '#2b3427', symbolColor: '#c4b550' }
};

let mainWindow = null;
let gameWindow = null;
let hostWindow = null;
let presenceTimer = null;
let hostPresenceTimer = null;
let activeRoomAlias = null;
let activeHostInfo = null;
let hostLogs = [];

function appendHostLog(msg) {
  const now = new Date();
  const ts = now.toTimeString().slice(0, 8);
  const line = `[${ts}] ${msg}`;
  hostLogs.push(line);
  if (hostLogs.length > 250) hostLogs.shift();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('host:log', line);
  }
}

function getAppIconPath() {
  const icoPath = path.join(__dirname, '..', 'build', 'icon.ico');
  if (fs.existsSync(icoPath)) return icoPath;
  const pngPath = path.join(__dirname, 'renderer', 'assets', 'app-icon.png');
  if (fs.existsSync(pngPath)) return pngPath;
  return undefined;
}

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function generateRandomId(len = 12) {
  return crypto.randomBytes(len).toString('base64url').slice(0, len);
}

function generatePeerId() {
  return crypto.randomBytes(4).readUInt32BE(0) || 123456789;
}

function createDefaultSettings() {
  return {
    playerName: `Player_${Math.floor(100 + Math.random() * 900)}`,
    uid: generateRandomId(12),
    peerId: generatePeerId(),
    secret: generateRandomId(20),
    lang: 'de',
    sounds: true,
    music: true,
    crosshair: {
      enabled: false,
      color: '#39ff14',
      style: 'cross-dot',
      size: 24
    },
    fullscreen: false,
    ordered: false,
    skins: {
      hldm: 'gordon',
      q2: '',
      q3: 'sarge',
      ut: 'othello',
      cs16: ''
    },
    autoexec: {
      hldm: '',
      cs16: ''
    },
    filters: {
      hldm: { hideEmpty: false, hideFull: false, hideOffline: true, serverType: 'all', sortBy: 'players', search: '' },
      q2: { hideEmpty: false, hideFull: false, hideOffline: true, serverType: 'all', sortBy: 'players', search: '' },
      q3: { hideEmpty: false, hideFull: false, hideOffline: true, serverType: 'all', sortBy: 'players', search: '' },
      ut: { hideEmpty: false, hideFull: false, hideOffline: true, serverType: 'all', sortBy: 'players', search: '' },
      cs16: { hideEmpty: false, hideFull: false, hideOffline: true, serverType: 'all', sortBy: 'players', search: '' }
    }
  };
}

function loadSettings() {
  const filePath = getSettingsPath();
  const defaults = createDefaultSettings();
  try {
    if (fs.existsSync(filePath)) {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return {
        ...defaults,
        ...raw,
        crosshair: { ...defaults.crosshair, ...(raw.crosshair || {}) },
        skins: { ...defaults.skins, ...(raw.skins || {}) },
        autoexec: { ...defaults.autoexec, ...(raw.autoexec || {}) },
        filters: {
          hldm: { ...defaults.filters.hldm, ...(raw.filters?.hldm || {}) },
          q2: { ...defaults.filters.q2, ...(raw.filters?.q2 || {}) },
          q3: { ...defaults.filters.q3, ...(raw.filters?.q3 || {}) },
          ut: { ...defaults.filters.ut, ...(raw.filters?.ut || {}) },
          cs16: { ...defaults.filters.cs16, ...(raw.filters?.cs16 || {}) }
        }
      };
    }
  } catch (err) {
    console.error('Failed to read settings:', err);
  }
  saveSettings(defaults);
  return defaults;
}

function saveSettings(settings) {
  try {
    const filePath = getSettingsPath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(settings, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write settings:', err);
  }
}

let currentSettings = null;

async function fetchIceServers(preferredDomain) {
  const fallback = [{ urls: 'stun:stun.l.google.com:19302' }];
  try {
    const catRes = await fetch(`${CLOUD_API}/rtc/servers?catalog=1`, {
      headers: { Origin: 'https://dos.zone', Referer: 'https://dos.zone/mp/' },
      signal: AbortSignal.timeout(4500)
    });
    if (!catRes.ok) return { domain: 'dos.zone', iceServers: fallback };
    const cat = await catRes.json();
    const servers = Array.isArray(cat.servers) ? cat.servers : [];
    const pickBestServer = () => {
      const euOrder = ['de', 'nl', 'fr', 'at', 'ch', 'pl', 'cz', 'fi', 'ee', 'mk'];
      for (const flag of euOrder) {
        const hit = servers.find(s => String(s.flag || '').toLowerCase() === flag);
        if (hit) return hit;
      }
      return servers.find(s => !String(s.domain || '').includes('nsk.')) || servers[0];
    };
    const target = (preferredDomain && servers.find(s => s.domain === preferredDomain)) || pickBestServer();
    if (!target) return { domain: 'dos.zone', iceServers: fallback };

    const stunList = Array.isArray(target.iceservers) && target.iceservers.length ? target.iceservers : fallback;
    let turnList = [];
    try {
      const credRes = await fetch(`${CLOUD_API}/rtc/credentials`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://dos.zone',
          Referer: 'https://dos.zone/mp/'
        },
        body: JSON.stringify({ domain: target.domain, token: cat.token }),
        signal: AbortSignal.timeout(4500)
      });
      if (credRes.ok) {
        const cred = await credRes.json();
        if (Array.isArray(cred.iceservers)) turnList = cred.iceservers;
      }
    } catch {}

    return {
      domain: target.domain,
      iceServers: [...stunList, ...turnList]
    };
  } catch {
    return { domain: 'dos.zone', iceServers: fallback };
  }
}

function stopPresence() {
  if (presenceTimer) {
    clearInterval(presenceTimer);
    presenceTimer = null;
  }
  activeRoomAlias = null;
}

async function sendPresenceUpdate(roomAlias) {
  if (!roomAlias || !currentSettings) return;
  const payload = {
    id: `guest:${currentSettings.uid}`,
    status: 'guest',
    uid: currentSettings.uid,
    peerId: currentSettings.peerId,
    name: currentSettings.playerName,
    room: roomAlias,
    sentMessages: [],
    turnPing: 0,
    preparingGame: false,
    lockedGame: false,
    foreground: true,
    fps: 60,
    secret: currentSettings.secret
  };
  try {
    await fetch(`${CLOUD_API}/room/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://dos.zone',
        Referer: 'https://dos.zone/mp/'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000)
    });
  } catch (err) {
    console.warn('Presence update warning:', err.message);
  }
}

function startPresence(roomAlias) {
  stopPresence();
  activeRoomAlias = roomAlias;
  sendPresenceUpdate(roomAlias);
  presenceTimer = setInterval(() => {
    if (activeRoomAlias) {
      sendPresenceUpdate(activeRoomAlias);
    }
  }, 3000);
}

function stopHostPresence() {
  if (hostPresenceTimer) {
    clearInterval(hostPresenceTimer);
    hostPresenceTimer = null;
  }
}

async function sendHostPresenceUpdate(roomInfo) {
  if (!roomInfo) return;
  const payload = {
    id: `guest:${roomInfo.uid}`,
    status: 'guest',
    uid: roomInfo.uid,
    peerId: roomInfo.peerId,
    name: 'Spectator',
    room: roomInfo.roomAlias,
    sentMessages: [],
    turnPing: 0,
    preparingGame: false,
    lockedGame: false,
    foreground: true,
    fps: 60,
    secret: roomInfo.secret
  };
  try {
    await fetch(`${CLOUD_API}/room/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://dos.zone',
        Referer: 'https://dos.zone/mp/'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000)
    });
  } catch {}
}

const activeHosts = new Map();
let hostBootingId = null;
const hostBootQueue = [];

function finishHostBoot(hostId) {
  if (hostBootingId !== hostId) return;
  hostBootingId = null;
  while (hostBootQueue.length > 0) {
    const next = hostBootQueue.shift();
    if (activeHosts.has(next.hostId)) {
      next.start();
      break;
    }
  }
}

function getHostStatusList() {
  return Array.from(activeHosts.values()).map(h => ({
    id: h.id,
    gameId: h.info.gameId,
    name: h.info.name,
    map: h.info.map,
    roomAlias: h.id
  }));
}

function appendHostLog(hostId, text) {
  const entry = activeHosts.get(hostId);
  if (!entry) return;
  const ts = new Date().toLocaleTimeString('de-DE', { hour12: false });
  const line = `[${ts}] ${text}`;
  entry.logs.push(line);
  if (entry.logs.length > 400) entry.logs.shift();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('host:log', { hostId, line });
  }
}

function notifyHostChanged() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('host:changed', getHostStatusList());
  }
}

function stopBackgroundHost(hostId) {
  const targets = hostId ? [activeHosts.get(hostId)].filter(Boolean) : Array.from(activeHosts.values());
  for (const entry of targets) {
    if (entry.presenceTimer) {
      clearInterval(entry.presenceTimer);
      entry.presenceTimer = null;
    }
    activeHosts.delete(entry.id);
    if (entry.win && !entry.win.isDestroyed()) {
      entry.win.destroy();
    }
    entry.win = null;
    finishHostBoot(entry.id);
  }
  notifyHostChanged();
}

function isXashPlayerJoinMsg(msg, ignoreName) {
  if (!msg || typeof msg !== 'string') return false;
  const trimmed = msg.trim();
  if (!trimmed) return false;
  if (/\[BOT\]|\bBOT\b|fakeclient|\bSpectator\b/i.test(trimmed)) return false;
  if (ignoreName && trimmed.toLowerCase().includes(String(ignoreName).toLowerCase())) return false;
  if (/\b(disconnected|not connected|webrtc|ice|turn|stun|peer|signaling|socket|humblenet|relay|server)\b/i.test(trimmed)) return false;
  if (/\b(entered the game|has joined the game|joined the game|is joining the (Terrorist|Counter-Terrorist) force)\b/i.test(trimmed)) {
    return true;
  }
  if (/^(?:\[[^\]]+\]\s*)?[^:\r\n]{1,40}\s+connected\.?$/i.test(trimmed)) {
    return true;
  }
  return false;
}

function launchBackgroundHostWindow({ url, roomObject, gameId, name, map, rtcServer, ordered, hostPeerId, welcomeMsg }) {
  const hostId = roomObject.room;
  const hostUid = generateRandomId(12);
  const hostSecret = generateRandomId(20);
  const entry = {
    id: hostId,
    win: null,
    logs: [],
    presenceTimer: null,
    startedAt: Date.now(),
    missedChecks: 0,
    restarting: false,
    startHostProcess: null,
    info: {
      gameId,
      name,
      map,
      roomAlias: hostId,
      roomObject,
      peerId: hostPeerId,
      uid: hostUid,
      secret: hostSecret,
      rtcServer
    }
  };
  activeHosts.set(hostId, entry);

  appendHostLog(hostId, `Starte Hintergrund-Server "${name}" [${gameId.toUpperCase()} / ${map}]...`);
  appendHostLog(hostId, `Room-Alias: ${hostId} (PeerID: ${hostPeerId})`);

  const startHostProcess = () => {
    if (!activeHosts.has(hostId)) return;
    entry.restarting = false;
    entry.startedAt = Date.now();
    entry.missedChecks = 0;
    hostBootingId = hostId;
    setTimeout(() => finishHostBoot(hostId), 25000);
    fetchIceServers(rtcServer).then((rtcInfo) => {
    if (!activeHosts.has(hostId)) return;
    appendHostLog(hostId, `ICE/TURN Server bereit (${rtcInfo.iceServers.length} Endpunkte, Domain: ${rtcInfo.domain})`);
    const netConfigObj = {
      debug: false,
      ordered: !!ordered,
      iceServers: rtcInfo.iceServers
    };

    const win = new BrowserWindow({
      width: 64,
      height: 64,
      show: false,
      backgroundColor: '#000000',
      webPreferences: {
        partition: 'persist:doszone-games',
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: false
      }
    });
    entry.win = win;
    win.webContents.setAudioMuted(true);
    try { win.webContents.setBackgroundThrottling(false); } catch {}

    let hostCmdsApplied = false;
    let waitingForHldmRestart = false;
    let waitingForHldmMapChange = false;
    let mapReloadFallbackTimer = null;
    let lastPostLoadCheckAt = 0;
    let countingStatusBots = false;
    let statusActiveCount = 0;
    let statusNonHostLines = 0;
    let lastSpecRescueAt = 0;
    entry.expectMapReload = () => {
      if (isXash && hostCmdsApplied) waitingForHldmMapChange = true;
    };

    const runPostLoadSetup = (reason) => {
      const nowTs = Date.now();
      if (nowTs - lastPostLoadCheckAt < 4000) return;
      lastPostLoadCheckAt = nowTs;
      waitingForHldmRestart = false;
      waitingForHldmMapChange = false;
      if (mapReloadFallbackTimer) {
        clearTimeout(mapReloadFallbackTimer);
        mapReloadFallbackTimer = null;
      }
      setTimeout(() => {
        if (!win || win.isDestroyed()) return;
        const targetBots = Number(entry.info?.roomObject?.createSettings?.botCount ?? botsN) || 0;
        appendHostLog(hostId, `🤖 ${reason} — aktiviere Spectator & prüfe Bots (Ziel: ${targetBots})...`);
        win.webContents.executeJavaScript(`
          (() => {
            try {
              if (window.instance && typeof window.instance.executeString === 'function') {
                window.instance.executeString('name "Spectator"');
                window.instance.executeString('allow_spectators 1');
                window.instance.executeString('sv_gravity ${gravity}');
                if (${fragLim} > 0) window.instance.executeString('mp_fraglimit ${fragLim}');
                if (${gameId === 'cs16'}) window.instance.executeString('mp_startmoney ${startMoney}');
                window.instance.executeString('fps_max 60');
                window.instance.executeString('r_norefresh 1');
                window.instance.executeString('gl_picmip 3');
                window.instance.executeString('gl_max_size 64');
                if (${gameId === 'cs16'}) {
                  window.instance.executeString('chooseteam');
                  setTimeout(() => { try { window.instance?.executeString('menuselect 6'); } catch {} }, 400);
                } else {
                  window.instance.executeString('spectate');
                }
              }
            } catch {}
          })();
        `).catch(() => {});

        if (gameId === 'hldm' && targetBots > 0) {
          setTimeout(() => {
            if (!win || win.isDestroyed()) return;
            countingStatusBots = true;
            statusActiveCount = 0;
            statusNonHostLines = 0;
            win.webContents.executeJavaScript(`
              (() => { try { window.instance?.executeString('status'); } catch {} })();
            `).catch(() => {});
            setTimeout(() => {
              countingStatusBots = false;
              if (!win || win.isDestroyed()) return;
              const existing = Math.max(Math.max(0, statusActiveCount - 1), statusNonHostLines);
              const needed = Math.max(0, targetBots - existing);
              if (needed === 0) {
                appendHostLog(hostId, `🤖 ${existing} Bot(s) bereits aktiv — keine weiteren Bots nötig.`);
              } else {
                appendHostLog(hostId, `🤖 ${existing}/${targetBots} Bots aktiv — ergänze ${needed} Bot(s)...`);
                win.webContents.executeJavaScript(`
                  (() => {
                    const n = ${needed};
                    for (let i = 0; i < n; i++) {
                      setTimeout(() => {
                        try { window.instance?.executeString('addbot'); } catch {}
                      }, 300 + i * 350);
                    }
                  })();
                `).catch(() => {});
              }
            }, 1000);
          }, 5000);
        }
      }, 1500);
    };
    const isXash = gameId === 'hldm' || gameId === 'cs16';
    const rawMaxP = Number(roomObject.createSettings?.maxPlayers || 16);
    const botsN = Number(roomObject.createSettings?.botCount || 0);
    const maxP = botsN > 0 ? Math.max(rawMaxP, botsN + 2) : rawMaxP;
    const gravity = Number(roomObject.createSettings?.gravity || 800);
    const fragLim = Number(roomObject.createSettings?.fragLimit || 0);
    const startMoney = Number(roomObject.createSettings?.startMoney || 800);
    const cleanWelcome = String(welcomeMsg || '').replace(/[\r\n";]/g, ' ').trim();
    let lastWelcomeAt = 0;
    let pendingInboundPeer = false;
    let welcomeFallbackTimer = null;

    const triggerWelcome = (delayMs = 2000) => {
      if (!isXash || !cleanWelcome) return;
      const nowTs = Date.now();
      if (nowTs - lastWelcomeAt < 6000) return;
      lastWelcomeAt = nowTs;
      pendingInboundPeer = false;
      if (welcomeFallbackTimer) {
        clearTimeout(welcomeFallbackTimer);
        welcomeFallbackTimer = null;
      }
      setTimeout(() => {
        if (!win || win.isDestroyed()) return;
        appendHostLog(hostId, `💬 Willkommensnachricht gesendet: ${cleanWelcome}`);
        win.webContents.executeJavaScript(`
          (() => { try { window.instance?.executeString(${JSON.stringify(`say ${cleanWelcome}`)}); } catch {} })();
        `).catch(() => {});
      }, delayMs);
    };

    win.webContents.on('console-message', (_e, _lvl, msg) => {
      if (!msg || msg.startsWith('Writing file ')) return;
      if (msg.includes('Electron Security Warning')) return;
      appendHostLog(hostId, msg);
      if (countingStatusBots) {
        for (const rawLine of msg.split(/\r?\n/)) {
          const line = rawLine.trim();
          const mPlayers = line.match(/players\s*:\s*(\d+)\s+active/i);
          if (mPlayers) {
            statusActiveCount = Math.max(statusActiveCount, Number(mPlayers[1]) || 0);
          }
          if (/\bBot\b.*0\.0\.0\.0/.test(line)) {
            statusNonHostLines += 1;
          } else {
            const mRow = line.match(/(?:^|\]\s*)#\s*\d+\s+"([^"]+)"/);
            if (mRow && mRow[1].toLowerCase() !== 'spectator') {
              statusNonHostLines += 1;
            }
          }
        }
      }
      if (isXash && hostCmdsApplied && !waitingForHldmRestart) {
        const mSpawn = msg.match(/Spawn Server:\s*([a-zA-Z0-9_\-]+)/i);
        if (mSpawn) {
          waitingForHldmMapChange = true;
          const nextMap = mSpawn[1];
          if (nextMap && nextMap.toLowerCase() !== String(entry.info.map || '').toLowerCase()) {
            syncHostRoomMap(entry, nextMap).catch(() => {});
          }
          if (mapReloadFallbackTimer) clearTimeout(mapReloadFallbackTimer);
          mapReloadFallbackTimer = setTimeout(() => {
            if (waitingForHldmMapChange) runPostLoadSetup('Map-Wechsel abgeschlossen');
          }, 6000);
        } else if (/\bkilled\s+Spectator\b/i.test(msg)) {
          const nowTs = Date.now();
          if (nowTs - lastSpecRescueAt > 10000) {
            lastSpecRescueAt = nowTs;
            appendHostLog(hostId, '🛡 Spectator war als Spieler aktiv — wechsle sofort zurück in Spectator...');
            setTimeout(() => {
              if (!win || win.isDestroyed()) return;
              win.webContents.executeJavaScript(`
                (() => {
                  try {
                    if (window.instance && typeof window.instance.executeString === 'function') {
                      window.instance.executeString('allow_spectators 1');
                      if (${gameId === 'cs16'}) {
                        window.instance.executeString('chooseteam');
                        setTimeout(() => { try { window.instance?.executeString('menuselect 6'); } catch {} }, 400);
                      } else {
                        window.instance.executeString('spectate');
                      }
                    }
                  } catch {}
                })();
              `).catch(() => {});
            }, 800);
          }
        }
      }
      if (waitingForHldmMapChange && msg.includes('Custom resource propagation complete')) {
        runPostLoadSetup('Map-Wechsel abgeschlossen');
        return;
      }
      if (waitingForHldmRestart && msg.includes('Custom resource propagation complete')) {
        runPostLoadSetup('Restart abgeschlossen');
        return;
      }
      if (isXash && cleanWelcome) {
        if (msg.includes('Tracking inbound connection to peer') || msg.includes('accepted channel:')) {
          pendingInboundPeer = true;
          if (welcomeFallbackTimer) clearTimeout(welcomeFallbackTimer);
          welcomeFallbackTimer = setTimeout(() => {
            if (pendingInboundPeer) triggerWelcome(500);
          }, 6000);
        } else if (pendingInboundPeer && msg.includes('Custom resource propagation complete')) {
          triggerWelcome(2000);
        } else if (isXashPlayerJoinMsg(msg, 'Spectator')) {
          triggerWelcome(2500);
        }
      }
      if (isXash && !hostCmdsApplied && (msg.includes('Custom resource propagation complete') || msg.includes('player server started'))) {
        hostCmdsApplied = true;
        setTimeout(() => finishHostBoot(hostId), 2000);
        setTimeout(() => {
          if (!win || win.isDestroyed()) return;
          if (gameId !== 'cs16') {
            waitingForHldmRestart = true;
          }
          win.webContents.executeJavaScript(`
            (() => {
              try {
                if (window.instance && typeof window.instance.executeString === 'function') {
                  window.instance.executeString('name "Spectator"');
                  window.instance.executeString('allow_spectators 1');
                  window.instance.executeString('maxplayers ${maxP}');
                  window.instance.executeString('sv_gravity ${gravity}');
                  if (${fragLim} > 0) window.instance.executeString('mp_fraglimit ${fragLim}');
                  if (${gameId === 'cs16'}) window.instance.executeString('mp_startmoney ${startMoney}');
                  window.instance.executeString('fps_max 60');
                  window.instance.executeString('r_norefresh 1');
                  window.instance.executeString('gl_picmip 3');
                  window.instance.executeString('gl_max_size 64');
                  if (${gameId === 'cs16'}) {
                    window.instance.executeString('chooseteam');
                    setTimeout(() => {
                      try { window.instance?.executeString('menuselect 6'); } catch {}
                    }, 400);
                  } else {
                    window.instance.executeString('restart');
                  }
                }
              } catch {}
            })();
          `).catch(() => {});
        }, 1500);
      }
    });

    win.webContents.on('will-prevent-unload', (event) => {
      event.preventDefault();
    });

    win.webContents.on('will-navigate', (event, navUrl) => {
      if (
        navUrl === 'https://dos.zone/ut99' ||
        navUrl === 'https://dos.zone/ut99/' ||
        navUrl === 'https://dos.zone/mp' ||
        navUrl === 'https://dos.zone/mp/'
      ) {
        event.preventDefault();
      }
    });

    const injectHostBridge = () => {
      if (!win || win.isDestroyed()) return;
      const cfgJson = JSON.stringify(netConfigObj);
      const playerJson = JSON.stringify({ name: 'Spectator', token: '' });
      const isXash = gameId === 'hldm' || gameId === 'cs16';
      const rawMaxP = Number(roomObject.createSettings?.maxPlayers || 16);
      const botsN = Number(roomObject.createSettings?.botCount || 0);
      const maxP = botsN > 0 ? Math.max(rawMaxP, botsN + 2) : rawMaxP;
      const gravity = Number(roomObject.createSettings?.gravity || 800);
      const fragLim = Number(roomObject.createSettings?.fragLimit || 0);
      const startMoney = Number(roomObject.createSettings?.startMoney || 800);
      win.webContents.executeJavaScript(`
        (() => {
          const cfg = ${cfgJson};
          const player = ${playerJson};
          window.netConfig = cfg;
          window.postMessage({ event: 'mp.room.netConfig', netConfig: cfg }, '*');
          window.postMessage({ event: 'mp.room.player', ...player }, '*');

          // Fix dos-tv-streamer.js RTCPeerConnection wrapper calling ondatachannel without this
          if (!window.__retroRtcFix && window.RTCPeerConnection) {
            window.__retroRtcFix = true;
            const OrigPC = window.RTCPeerConnection;
            window.RTCPeerConnection = new Proxy(OrigPC, {
              construct(target, args, newTarget) {
                const pc = Reflect.construct(target, args, newTarget);
                return new Proxy(pc, {
                  set(obj, prop, val) {
                    obj[prop] = (prop === 'ondatachannel' && typeof val === 'function') ? val.bind(obj) : val;
                    return true;
                  },
                  get(obj, prop) {
                    const v = obj[prop];
                    return typeof v === 'function' ? v.bind(obj) : v;
                  }
                });
              }
            });
          }

          // Always drive hostWindow main loop via unthrottled 14ms timer (Chromium rAF drops to 1 FPS when show:false)
          if (!window.__retroHostRafPatched) {
            window.__retroHostRafPatched = true;
            window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 14);
          }

          if (!window.__retroHostBridge) {
            window.__retroHostBridge = true;
            window.addEventListener('message', (ev) => {
              if (!ev.data || typeof ev.data !== 'object') return;
              if (ev.data.event === 'mp.room.createHumbleNet' || ev.data.event === 'mp.room.ready') {
                window.netConfig = cfg;
                window.postMessage({ event: 'mp.room.netConfig', netConfig: cfg }, '*');
                window.postMessage({ event: 'mp.room.player', ...player }, '*');
              }
            });
          }
        })();
      `).catch(() => {});
    };

    win.webContents.on('dom-ready', injectHostBridge);
    win.webContents.on('did-finish-load', injectHostBridge);

    win.on('closed', () => {
      if (entry.restarting) return;
      if (entry.presenceTimer) {
        clearInterval(entry.presenceTimer);
        entry.presenceTimer = null;
      }
      activeHosts.delete(hostId);
      finishHostBoot(hostId);
      notifyHostChanged();
    });

    win.loadURL(url, { httpReferrer: 'https://dos.zone/mp/' });
  });
  };
  entry.startHostProcess = startHostProcess;

  if (hostBootingId && activeHosts.has(hostBootingId)) {
    appendHostLog(hostId, '⏳ Wartet auf Abschluss des vorherigen Server-Starts (verhindert fs-sync Konflikt)...');
    hostBootQueue.push({ hostId, start: startHostProcess });
  } else {
    startHostProcess();
  }

  sendHostPresenceUpdate(entry.info);
  entry.presenceTimer = setInterval(() => {
    if (activeHosts.has(hostId)) sendHostPresenceUpdate(entry.info);
  }, 3000);
  notifyHostChanged();
}

function createMainWindow() {
  nativeTheme.themeSource = 'dark';

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#080808',
    icon: getAppIconPath(),
    title: 'Retro Arena Launcher // DOS.Zone',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: THEME_TITLEBAR.home.color,
      symbolColor: THEME_TITLEBAR.home.symbolColor,
      height: 33
    },
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.on('closed', () => {
    stopPresence();
    stopBackgroundHost();
    if (gameWindow && !gameWindow.isDestroyed()) {
      gameWindow.close();
    }
    mainWindow = null;
  });
}

async function launchGameWindow({ url, title, roomAlias, fullscreen, rtcServer, ordered, lang, gameId, isOwner, room, welcomeMsg }) {
  if (gameWindow && !gameWindow.isDestroyed()) {
    gameWindow.close();
  }

  const rtcInfo = await fetchIceServers(rtcServer);
  const netConfigObj = {
    debug: false,
    ordered: !!ordered,
    iceServers: rtcInfo.iceServers
  };

  const gameSession = session.fromPartition('persist:doszone-games');
  gameSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = ['pointerLock', 'fullscreen', 'media', 'audioCapture', 'clipboard-read', 'clipboard-sanitized-write'];
    callback(allowed.includes(permission));
  });
  gameSession.setPermissionCheckHandler((_webContents, permission) => {
    const allowed = ['pointerLock', 'fullscreen', 'media', 'audioCapture'];
    return allowed.includes(permission);
  });

  gameWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    fullscreen: !!fullscreen,
    backgroundColor: '#000000',
    icon: getAppIconPath(),
    title: `${title} — Retro Arena Launcher`,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'gamePreload.js'),
      partition: 'persist:doszone-games',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  // Auto-send welcome message for foreground-hosted Half-Life DM / CS 1.6 servers
  const cleanWelcome = String(welcomeMsg || '').replace(/[\r\n";]/g, ' ').trim();
  const isXashHost = isOwner && (gameId === 'hldm' || gameId === 'cs16');
  if (isXashHost && cleanWelcome) {
    let lastWelcomeAt = 0;
    let pendingInboundPeer = false;
    let welcomeFallbackTimer = null;
    const hostWin = gameWindow;
    const triggerWelcome = (delayMs = 2000) => {
      const nowTs = Date.now();
      if (nowTs - lastWelcomeAt < 6000) return;
      lastWelcomeAt = nowTs;
      pendingInboundPeer = false;
      if (welcomeFallbackTimer) {
        clearTimeout(welcomeFallbackTimer);
        welcomeFallbackTimer = null;
      }
      setTimeout(() => {
        if (!hostWin || hostWin.isDestroyed()) return;
        hostWin.webContents.executeJavaScript(`
          (() => { try { window.instance?.executeString(${JSON.stringify(`say ${cleanWelcome}`)}); } catch {} })();
        `).catch(() => {});
      }, delayMs);
    };
    hostWin.webContents.on('console-message', (_e, _lvl, msg) => {
      if (!msg) return;
      if (msg.includes('Tracking inbound connection to peer') || msg.includes('accepted channel:')) {
        pendingInboundPeer = true;
        if (welcomeFallbackTimer) clearTimeout(welcomeFallbackTimer);
        welcomeFallbackTimer = setTimeout(() => {
          if (pendingInboundPeer) triggerWelcome(500);
        }, 6000);
      } else if (pendingInboundPeer && msg.includes('Custom resource propagation complete')) {
        triggerWelcome(2000);
      } else if (isXashPlayerJoinMsg(msg, currentSettings.playerName)) {
        triggerWelcome(2500);
      }
    });
  }

  // Allow closing game window without being blocked by DOS.Zone beforeunload handlers
  gameWindow.webContents.on('will-prevent-unload', (event) => {
    event.preventDefault();
  });

  // Prevent UT99 / DOS.Zone top-level redirect scripts from hijacking our game window
  gameWindow.webContents.on('will-navigate', (event, navUrl) => {
    if (
      navUrl === 'https://dos.zone/ut99' ||
      navUrl === 'https://dos.zone/ut99/' ||
      navUrl === 'https://dos.zone/mp' ||
      navUrl === 'https://dos.zone/mp/'
    ) {
      event.preventDefault();
    }
  });

  const injectGameBridge = () => {
    if (!gameWindow || gameWindow.isDestroyed()) return;
    const cfgJson = JSON.stringify(netConfigObj);
    const playerJson = JSON.stringify({ name: currentSettings.playerName || 'Player', token: '' });
    const chJson = JSON.stringify(currentSettings.crosshair || { enabled: false, color: '#39ff14', style: 'cross-dot', size: 24 });
    const rawAutoexec = String(currentSettings.autoexec?.[gameId] || '');
    const autoexecLinesJson = JSON.stringify(
      rawAutoexec.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('//'))
    );
    const isEn = lang === 'en';
    const uiStrings = JSON.stringify({
      hint: isEn
        ? 'F9 / Shift+Tab = Mouse & Menu  •  F11 = Fullscreen/Window  •  Ctrl+Q = Exit Match'
        : 'F9 / Shift+Tab = Maus & Menü  •  F11 = Vollbild/Fenster  •  Strg+Q = Match beenden',
      resume: isEn ? '▶ RESUME GAME' : '▶ WEITERSPIELEN',
      dosSettings: isEn ? '⚙ DOS.ZONE SETTINGS' : '⚙ DOS.ZONE EINSTELLUNGEN',
      chOn: isEn ? '🎯 CROSSHAIR: ON' : '🎯 CROSSHAIR: AN',
      chOff: isEn ? '🎯 CROSSHAIR: OFF' : '🎯 CROSSHAIR: AUS',
      fullscreen: isEn ? '⛶ FULLSCREEN / WINDOW (F11)' : '⛶ VOLLBILD / FENSTER (F11)',
      exit: isEn ? '✕ EXIT MATCH' : '✕ MATCH BEENDEN',
      tip: isEn
        ? 'Mouse unlocked (F9 / Shift+Tab). Click RESUME GAME to return to the match.'
        : 'Mauszeiger freigegeben (F9 / Shift+Tab). Klicke WEITERSPIELEN um zurück ins Spiel zu gehen.'
    });

    gameWindow.webContents.executeJavaScript(`
      (() => {
        const cfg = ${cfgJson};
        const player = ${playerJson};
        const ch = ${chJson};
        const autoexecLines = ${autoexecLinesJson};
        const S = ${uiStrings};
        window.netConfig = cfg;
        window.postMessage({ event: 'mp.room.netConfig', netConfig: cfg }, '*');
        window.postMessage({ event: 'mp.room.player', ...player }, '*');

        if (!window.__retroRtcFix && window.RTCPeerConnection) {
          window.__retroRtcFix = true;
          const OrigPC = window.RTCPeerConnection;
          window.RTCPeerConnection = new Proxy(OrigPC, {
            construct(target, args, newTarget) {
              const pc = Reflect.construct(target, args, newTarget);
              return new Proxy(pc, {
                set(obj, prop, val) {
                  obj[prop] = (prop === 'ondatachannel' && typeof val === 'function') ? val.bind(obj) : val;
                  return true;
                },
                get(obj, prop) {
                  const v = obj[prop];
                  return typeof v === 'function' ? v.bind(obj) : v;
                }
              });
            }
          });
        }

        if (!window.__retroArenaBridge) {
          window.__retroArenaBridge = true;
          window.addEventListener('message', (ev) => {
            if (!ev.data || typeof ev.data !== 'object') return;
            if (ev.data.event === 'mp.room.createHumbleNet' || ev.data.event === 'mp.room.ready') {
              window.netConfig = cfg;
              window.postMessage({ event: 'mp.room.netConfig', netConfig: cfg }, '*');
              window.postMessage({ event: 'mp.room.player', ...player }, '*');
            }
          });
        }

        function applyEngineCrosshair(customEnabled) {
          try {
            // ONLY call executeString when the game is actively running (canvas rendered & pointer locked),
            // never during early WASM startup before Host_Init allocates cmd.c memory pool!
            const inst = window.instance;
            if (inst && typeof inst.executeString === 'function' && window.__retroGameActive) {
              inst.executeString(customEnabled ? 'crosshair 0' : 'crosshair 1');
              inst.executeString(customEnabled ? 'sv_aim 0' : 'sv_aim 1');
              return true;
            }
          } catch {}
          return false;
        }

        async function syncAutoexec(customEnabled) {
          applyEngineCrosshair(customEnabled);
          try {
            if (!('caches' in window)) return;
            const params = new URLSearchParams(window.location.search);
            const gname = params.get('gamename');
            if (!gname) return;
            const cache = await caches.open('xash-config');
            const key = gname === 'cstrike' ? 'cstrike-autoexec' : 'xash-autoexec';
            const resp = await cache.match(key);
            let text = resp ? await resp.text() : '';
            text = text
              .replace(/^crosshair\\s+.*$/gim, '')
              .replace(/^sv_aim\\s+.*$/gim, '')
              .replace(/^cl_allowdownload\\s+.*$/gim, '')
              .replace(/^cl_download_ingame\\s+.*$/gim, '')
              .replace(/\\n{3,}/g, '\\n\\n')
              .trim();
            const val = customEnabled ? '0' : '1';
            const lines = [
              'cl_allowdownload "1"',
              'cl_download_ingame "1"',
              'crosshair "' + val + '"',
              customEnabled ? 'sv_aim "0"' : 'sv_aim "1"'
            ].join('\\n');
            text = (text ? text + '\\n' : '') + lines + '\\n';
            await cache.put(key, new Response(text, { headers: { 'Content-Type': 'text/plain' } }));
            const ta = document.querySelector('#autoexec');
            if (ta) ta.value = text;
          } catch {}
        }
        syncAutoexec(!!ch.enabled);

        if (!window.__retroPlPatched) {
          window.__retroPlPatched = true;
          window.__retroOverlayOpen = false;
          const origReq = Element.prototype.requestPointerLock;
          if (origReq) {
            Element.prototype.requestPointerLock = function(...args) {
              if (window.__retroOverlayOpen) return;
              return origReq.apply(this, args);
            };
          }
        }

        if (!document.body) return;

        function updateCrosshairVisibility() {
          const el = document.getElementById('retro-custom-crosshair');
          const inActiveMatch = !!document.pointerLockElement && !window.__retroOverlayOpen;
          if (inActiveMatch && !window.__retroGameActive) {
            window.__retroGameActive = true;
            applyEngineCrosshair(!!window.__retroCrosshairEnabled);
          }
          if (!el) return;
          el.style.display = (window.__retroCrosshairEnabled && inActiveMatch) ? 'block' : 'none';
        }

        function renderCrosshair(enabled) {
          let el = document.getElementById('retro-custom-crosshair');
          if (!enabled) {
            if (el) el.remove();
            return;
          }
          const sz = Math.max(12, Math.min(44, Number(ch.size) || 24));
          if (!el) {
            el = document.createElement('div');
            el.id = 'retro-custom-crosshair';
            Object.assign(el.style, {
              position: 'fixed', top: '50%', left: '50%',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none', zIndex: '2147483640',
              display: 'none'
            });
            document.body.appendChild(el);
          }
          el.style.width = sz + 'px';
          el.style.height = sz + 'px';
          const c = ch.color || '#39ff14';
          const st = ch.style || 'cross-dot';
          let svgBody = '';
          if (st === 'cross' || st === 'cross-dot') {
            svgBody += '<line x1="16" y1="3" x2="16" y2="12" stroke="#000" stroke-width="4"/><line x1="16" y1="20" x2="16" y2="29" stroke="#000" stroke-width="4"/><line x1="3" y1="16" x2="12" y2="16" stroke="#000" stroke-width="4"/><line x1="20" y1="16" x2="29" y2="16" stroke="#000" stroke-width="4"/>' +
              '<line x1="16" y1="4" x2="16" y2="11" stroke="' + c + '" stroke-width="2"/><line x1="16" y1="21" x2="16" y2="28" stroke="' + c + '" stroke-width="2"/><line x1="4" y1="16" x2="11" y2="16" stroke="' + c + '" stroke-width="2"/><line x1="21" y1="16" x2="28" y2="16" stroke="' + c + '" stroke-width="2"/>';
          } else if (st === 'tight') {
            svgBody += '<line x1="16" y1="7" x2="16" y2="13" stroke="#000" stroke-width="3.6"/><line x1="16" y1="19" x2="16" y2="25" stroke="#000" stroke-width="3.6"/><line x1="7" y1="16" x2="13" y2="16" stroke="#000" stroke-width="3.6"/><line x1="19" y1="16" x2="25" y2="16" stroke="#000" stroke-width="3.6"/>' +
              '<line x1="16" y1="8" x2="16" y2="12.5" stroke="' + c + '" stroke-width="1.8"/><line x1="16" y1="19.5" x2="16" y2="24" stroke="' + c + '" stroke-width="1.8"/><line x1="8" y1="16" x2="12.5" y2="16" stroke="' + c + '" stroke-width="1.8"/><line x1="19.5" y1="16" x2="24" y2="16" stroke="' + c + '" stroke-width="1.8"/>';
          } else if (st === 't-cross') {
            svgBody += '<line x1="16" y1="20" x2="16" y2="29" stroke="#000" stroke-width="4"/><line x1="3" y1="16" x2="12" y2="16" stroke="#000" stroke-width="4"/><line x1="20" y1="16" x2="29" y2="16" stroke="#000" stroke-width="4"/>' +
              '<line x1="16" y1="21" x2="16" y2="28" stroke="' + c + '" stroke-width="2"/><line x1="4" y1="16" x2="11" y2="16" stroke="' + c + '" stroke-width="2"/><line x1="21" y1="16" x2="28" y2="16" stroke="' + c + '" stroke-width="2"/>';
          } else if (st === 'circle-dot') {
            svgBody += '<circle cx="16" cy="16" r="10" fill="none" stroke="#000" stroke-width="3.5"/><circle cx="16" cy="16" r="10" fill="none" stroke="' + c + '" stroke-width="1.8"/>';
          }
          if (st === 'dot' || st === 'cross-dot' || st === 'circle-dot' || st === 't-cross') {
            svgBody += '<circle cx="16" cy="16" r="2.6" fill="#000"/><circle cx="16" cy="16" r="1.6" fill="' + c + '"/>';
          }
          el.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 32 32">' + svgBody + '</svg>';
          updateCrosshairVisibility();
        }
        window.__retroCrosshairEnabled = !!ch.enabled;
        renderCrosshair(window.__retroCrosshairEnabled);
        if (!window.__retroPlListener) {
          window.__retroPlListener = true;
          document.addEventListener('pointerlockchange', () => {
            updateCrosshairVisibility();
            if (document.pointerLockElement && !window.__retroAutoexecDone && autoexecLines.length > 0) {
              if (window.instance && typeof window.instance.executeString === 'function') {
                window.__retroAutoexecDone = true;
                for (const line of autoexecLines) {
                  try { window.instance.executeString(line + '\\n'); } catch {}
                }
              }
            }
          });
        }

        if (!document.getElementById('retro-arena-overlay')) {
          const backdrop = document.createElement('div');
          backdrop.id = 'retro-arena-backdrop';
          Object.assign(backdrop.style, {
            position: 'fixed', inset: '0',
            background: 'rgba(0, 0, 0, 0.42)',
            display: 'none', zIndex: '2147483645', cursor: 'default'
          });

          const bar = document.createElement('div');
          bar.id = 'retro-arena-overlay';
          Object.assign(bar.style, {
            position: 'fixed', top: '0', left: '0', right: '0',
            background: 'rgba(10, 10, 10, 0.96)',
            borderBottom: '2px solid #f5a623',
            padding: '12px 16px',
            display: 'none', flexDirection: 'column', alignItems: 'center', gap: '8px',
            zIndex: '2147483647', fontFamily: 'Consolas, Segoe UI, monospace',
            boxShadow: '0 8px 32px rgba(0,0,0,0.9)', cursor: 'default'
          });

          const row = document.createElement('div');
          Object.assign(row.style, { display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' });

          const mkBtn = (label, bg, fg, onClick) => {
            const b = document.createElement('button');
            b.textContent = label;
            Object.assign(b.style, {
              background: bg, color: fg, border: '1px solid #f5a623',
              padding: '0 15px', height: '34px',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'Consolas, monospace', fontSize: '12px', lineHeight: '1',
              fontWeight: '700', letterSpacing: '1px', cursor: 'pointer'
            });
            b.onclick = (e) => { e.stopPropagation(); onClick(b); };
            return b;
          };

          const setOverlayOpen = (open) => {
            window.__retroOverlayOpen = !!open;
            if (open) {
              try { document.exitPointerLock?.(); } catch {}
              try { document.activeElement?.blur?.(); } catch {}
              backdrop.style.display = 'block';
              bar.style.display = 'flex';
              document.body.style.cursor = 'default';
            } else {
              backdrop.style.display = 'none';
              bar.style.display = 'none';
              const canvas = document.querySelector('canvas');
              if (canvas) canvas.focus();
            }
            updateCrosshairVisibility();
          };

          row.appendChild(mkBtn(S.resume, '#f5a623', '#090909', () => setOverlayOpen(false)));
          row.appendChild(mkBtn(S.dosSettings, '#1e1e1e', '#ffd166', () => {
            const gear = document.querySelector('#controlsToggle, .controls-toggle, [title*="Settings"], [title*="Controls"]');
            if (gear) gear.click();
            backdrop.style.display = 'none';
            bar.style.display = 'none';
            setTimeout(() => { window.__retroOverlayOpen = false; }, 1200);
          }));
          row.appendChild(mkBtn(window.__retroCrosshairEnabled ? S.chOn : S.chOff, '#1e1e1e', ch.color || '#39ff14', (btn) => {
            window.__retroCrosshairEnabled = !window.__retroCrosshairEnabled;
            renderCrosshair(window.__retroCrosshairEnabled);
            syncAutoexec(window.__retroCrosshairEnabled);
            window.__retroOverlay?.setCrosshairEnabled(window.__retroCrosshairEnabled);
            btn.textContent = window.__retroCrosshairEnabled ? S.chOn : S.chOff;
          }));
          row.appendChild(mkBtn(S.fullscreen, '#1e1e1e', '#e6e6e6', () => window.__retroOverlay?.toggleFullscreen()));
          row.appendChild(mkBtn(S.exit, '#7f1d1d', '#ffffff', () => window.__retroOverlay?.exitGame()));

          const sub = document.createElement('div');
          sub.textContent = S.tip;
          Object.assign(sub.style, { fontSize: '11px', color: '#a3a3a3' });

          bar.appendChild(row);
          bar.appendChild(sub);
          document.body.appendChild(backdrop);
          document.body.appendChild(bar);

          window.__toggleRetroOverlay = () => setOverlayOpen(!window.__retroOverlayOpen);
        }

        if (!document.getElementById('retro-arena-hint')) {
          const el = document.createElement('div');
          el.id = 'retro-arena-hint';
          el.textContent = S.hint;
          Object.assign(el.style, {
            position: 'fixed', top: '10px', left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(10, 10, 10, 0.92)', color: '#f5a623',
            border: '1px solid rgba(245, 166, 35, 0.7)', padding: '7px 16px',
            fontFamily: 'Consolas, monospace', fontSize: '12px', letterSpacing: '0.5px',
            zIndex: '2147483646', pointerEvents: 'none', transition: 'opacity 0.6s ease'
          });
          document.body.appendChild(el);
          setTimeout(() => { el.style.opacity = '0'; }, 6000);
          setTimeout(() => { el.remove(); }, 6800);
        }
      })();
    `).catch(() => {});
  };

  gameWindow.webContents.on('dom-ready', injectGameBridge);
  gameWindow.webContents.on('did-finish-load', injectGameBridge);

  gameWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      event.preventDefault();
      const nextFs = !gameWindow.isFullScreen();
      gameWindow.setFullScreen(nextFs);
      if (!nextFs) {
        gameWindow.webContents.executeJavaScript('document.exitPointerLock?.()').catch(() => {});
      }
    } else if (input.key === 'F9' || (input.key === 'Tab' && input.shift)) {
      event.preventDefault();
      gameWindow.webContents.executeJavaScript('window.__toggleRetroOverlay?.()').catch(() => {});
    } else if (input.control && input.key.toLowerCase() === 'q') {
      event.preventDefault();
      gameWindow.close();
    }
  });

  // For UT99 and Quake II, use official DOS.Zone ?join=<room> deep-link so native iframe/q2pro bootstrap works 100%,
  // hide DOS.Zone hub behind a retro loading splash, auto-click the "Join" modal button, and expand the game iframe fullscreen!
  const useDosZoneDeepLink = (gameId === 'ut' || gameId === 'q2') && !isOwner;
  let finalUrl = url;
  if (useDosZoneDeepLink) {
    finalUrl = `https://dos.zone/mp/?lobby=${encodeURIComponent(gameId)}&join=${encodeURIComponent(room.room)}`;
    const loadingTitle = JSON.stringify(
      lang === 'en'
        ? `CONNECTING TO ${GAME_CATALOG[gameId].shortName}...`
        : `VERBINDE MIT ${GAME_CATALOG[gameId].shortName}...`
    );
    const serverSub = JSON.stringify(room.name || room.room);
    gameWindow.webContents.on('dom-ready', () => {
      const pName = JSON.stringify(currentSettings.playerName || 'Player');
      const utSkin = currentSettings.skins?.ut
        ? JSON.stringify(`https://cdn.dos.zone/ut/skinshots/${currentSettings.skins.ut}.jpg`)
        : '""';
      gameWindow.webContents.executeJavaScript(`
        (() => {
          try {
            localStorage.setItem('mp.unsafeName', ${pName});
            if (${utSkin}) localStorage.setItem('mp.ut.skin', ${utSkin});
          } catch {}
          if (!document.getElementById('retro-deeplink-css')) {
            const st = document.createElement('style');
            st.id = 'retro-deeplink-css';
            st.textContent = '.game-window-content iframe, iframe[src*="quake2.html"], iframe[src*="ut/v20/iframe.html"] { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; z-index: 9500 !important; border: none !important; }';
            document.head.appendChild(st);
          }
          if (!document.getElementById('retro-dl-splash') && document.body) {
            const sp = document.createElement('div');
            sp.id = 'retro-dl-splash';
            Object.assign(sp.style, {
              position: 'fixed', inset: '0', background: '#070707', color: '#f5a623',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: '10px', zIndex: '9400', fontFamily: 'Consolas, Segoe UI, monospace',
              letterSpacing: '2px'
            });
            sp.innerHTML = '<div style="font-size:20px;font-weight:700">' + ${loadingTitle} + '</div>' +
              '<div style="font-size:13px;color:#999">' + ${serverSub} + '</div>';
            document.body.appendChild(sp);
          }
          if (!window.__retroAutoJoinLoop) {
            window.__retroAutoJoinLoop = true;
            let ticks = 0;
            let joinedClicked = false;
            const iv = setInterval(() => {
              ticks++;
              const gameIframe = document.querySelector('.game-window-content iframe, iframe[src*="quake2.html"], iframe[src*="ut/v20/iframe.html"]');
              if (gameIframe && gameIframe.src && gameIframe.src !== 'about:blank' && !gameIframe.src.includes('reset.html')) {
                const sp = document.getElementById('retro-dl-splash');
                if (sp) sp.remove();
                clearInterval(iv);
                return;
              }
              // Only click Join inside the actual room-join-popup-modal (never hidden dialogs!)
              if (!joinedClicked) {
                const modal = document.querySelector('.room-join-popup-modal');
                if (modal) {
                  const joinBtn = [...modal.querySelectorAll('button, .btn')].find(
                    b => /^(join|enter|play|beitreten|start)$/i.test(b.textContent.trim())
                  );
                  if (joinBtn) {
                    joinedClicked = true;
                    joinBtn.click();
                    return;
                  }
                }
              }
              if (ticks > 75) {
                const sp = document.getElementById('retro-dl-splash');
                if (sp) sp.remove();
                clearInterval(iv);
              }
            }, 300);
          }
        })();
      `).catch(() => {});
    });
    gameWindow.loadURL(finalUrl);
  } else {
    gameWindow.loadURL(url, {
      httpReferrer: 'https://dos.zone/mp/'
    });
    if (roomAlias) {
      startPresence(roomAlias);
    }
  }

  gameWindow.on('closed', () => {
    stopPresence();
    gameWindow = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('game:closed');
      mainWindow.focus();
    }
  });

  return { ok: true, url: finalUrl };
}

// IPC Handlers
ipcMain.handle('game:toggleFullscreen', () => {
  if (gameWindow && !gameWindow.isDestroyed()) {
    const nextFs = !gameWindow.isFullScreen();
    gameWindow.setFullScreen(nextFs);
  }
});

ipcMain.handle('game:exit', () => {
  if (gameWindow && !gameWindow.isDestroyed()) {
    gameWindow.close();
  }
});

ipcMain.handle('game:setCrosshairEnabled', (_event, enabled) => {
  if (currentSettings) {
    currentSettings.crosshair = { ...(currentSettings.crosshair || {}), enabled: !!enabled };
    saveSettings(currentSettings);
  }
  if (gameWindow && !gameWindow.isDestroyed() && gameWindow._syncIframeAutoexec) {
    gameWindow._syncIframeAutoexec(!!enabled);
  }
});

ipcMain.handle('shell:openExternal', (_event, targetUrl) => {
  if (typeof targetUrl === 'string' && /^https?:\/\//i.test(targetUrl)) {
    return shell.openExternal(targetUrl);
  }
});

function compareSemver(a, b) {
  const pa = String(a || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

ipcMain.handle('update:check', async () => {
  const currentVersion = app.getVersion();
  const repo = 'grandstyle/retro-arena-launcher';
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { 'User-Agent': `Retro-Arena-Launcher/${currentVersion}`, Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) return { hasUpdate: false, currentVersion };
    const data = await res.json();
    const latestTag = data.tag_name || '';
    const hasUpdate = !!latestTag && compareSemver(latestTag, currentVersion) > 0;
    return {
      hasUpdate,
      currentVersion,
      latestVersion: latestTag.replace(/^v/i, ''),
      releaseUrl: data.html_url || `https://github.com/${repo}/releases/latest`
    };
  } catch {
    return { hasUpdate: false, currentVersion };
  }
});

ipcMain.handle('game:clearCache', async () => {
  const gameSession = session.fromPartition('persist:doszone-games');
  await gameSession.clearStorageData();
  await gameSession.clearCache();
  return { ok: true };
});

ipcMain.handle('ui:setTheme', (_event, themeId) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    const tb = THEME_TITLEBAR[themeId] || THEME_TITLEBAR.home;
    try {
      mainWindow.setTitleBarOverlay({
        color: tb.color,
        symbolColor: tb.symbolColor,
        height: 33
      });
    } catch {}
  }
});

ipcMain.handle('settings:get', () => currentSettings);

ipcMain.handle('settings:save', (_event, patch) => {
  currentSettings = {
    ...currentSettings,
    ...patch,
    crosshair: { ...currentSettings.crosshair, ...(patch.crosshair || {}) },
    skins: { ...currentSettings.skins, ...(patch.skins || {}) },
    autoexec: { ...(currentSettings.autoexec || {}), ...(patch.autoexec || {}) },
    filters: patch.filters ? { ...currentSettings.filters, ...patch.filters } : currentSettings.filters
  };
  saveSettings(currentSettings);
  return currentSettings;
});

ipcMain.handle('catalog:get', () => GAME_CATALOG);

ipcMain.handle('api:fetchRooms', async () => {
  const peerId = currentSettings?.peerId || 0;
  const [roomsRes, lookupRes, rtcRes] = await Promise.all([
    fetch(`${CLOUD_API}/room/get?peerid=${peerId}`, {
      headers: { Origin: 'https://dos.zone', Referer: 'https://dos.zone/mp/' },
      signal: AbortSignal.timeout(8000)
    }),
    fetch(`${NET_API}/lookup`, {
      headers: { Origin: 'https://dos.zone', Referer: 'https://dos.zone/mp/' },
      signal: AbortSignal.timeout(8000)
    }).catch(() => null),
    fetch(`${CLOUD_API}/rtc/servers?catalog=1`, {
      headers: { Origin: 'https://dos.zone', Referer: 'https://dos.zone/mp/' },
      signal: AbortSignal.timeout(6000)
    }).catch(() => null)
  ]);

  if (!roomsRes.ok) {
    throw new Error(`DOS.Zone API HTTP ${roomsRes.status}`);
  }

  const data = await roomsRes.json();
  const lookupData = lookupRes && lookupRes.ok ? await lookupRes.json().catch(() => ({ aliases: [] })) : { aliases: [] };
  const activeAliases = new Set(lookupData.aliases || []);

  const rtcCatalog = rtcRes && rtcRes.ok ? await rtcRes.json().catch(() => ({ servers: [] })) : { servers: [] };
  const regionByDomain = new Map();
  for (const s of (rtcCatalog.servers || [])) {
    if (!s.domain) continue;
    let code = s.flag ? String(s.flag).toUpperCase() : '';
    if (!code && String(s.domain).startsWith('spb.')) code = 'RU';
    if (!code && String(s.domain).startsWith('nsk.')) code = 'RU';
    if (code) regionByDomain.set(s.domain, code);
  }

  const peersByRoom = new Map();
  for (const peer of (data.connected_peers || [])) {
    if (!peer.room) continue;
    if (!peersByRoom.has(peer.room)) peersByRoom.set(peer.room, []);
    peersByRoom.get(peer.room).push({
      name: peer.name || 'Player',
      peerId: peer.peerId,
      fps: Math.round(peer.fps || 0)
    });
  }

  const grouped = { hldm: [], q2: [], q3: [], ut: [], cs16: [] };

  for (const rawRoom of (data.rooms || [])) {
    const gameId = detectGameIdFromRoom(rawRoom.room);
    if (!gameId) continue;

    const cs = rawRoom.createSettings || {};
    const isDedicated = Number(rawRoom.owner) === 0;
    const roomPeers = peersByRoom.get(rawRoom.room) || [];
    const portalCount = cs.q2Portal?.observation?.reportedClients?.count || 0;
    const playersCount = Math.max(Number(rawRoom.players || 0), Number(cs.onlineUsers || 0), roomPeers.length, portalCount);
    const maxPlayers = Number(cs.q2Portal?.observation?.reportedClients?.limit || cs.maxPlayers || 16);
    const mapName = cs.q2Portal?.observation?.map || cs.currentMap || (cs.level && cs.level.map) || cs.map || 'unknown';
    const serverName = (cs.q2Portal?.observation?.hostname || cs.name || rawRoom.title || rawRoom.room).trim();

    let lookupKey = null;
    if (!isDedicated && rawRoom.owner) {
      if (gameId === 'cs16') lookupKey = `cs16.${rawRoom.owner}`;
      else if (gameId === 'hldm') lookupKey = `hldmnext.${rawRoom.owner}`;
      else if (gameId === 'q2') lookupKey = `q2.${rawRoom.owner}`;
      else if (gameId === 'q3') lookupKey = `ioq3.${rawRoom.owner}`;
      else if (gameId === 'ut') lookupKey = `ut99.${rawRoom.owner}`;
    }

    grouped[gameId].push({
      gameId,
      room: rawRoom.room,
      owner: Number(rawRoom.owner || 0),
      isDedicated,
      rtcServer: rawRoom.rtcServer || '',
      region: regionByDomain.get(rawRoom.rtcServer || '') || '',
      name: serverName,
      map: mapName,
      nextMap: cs.nextMap && cs.nextMap !== 'not set' ? cs.nextMap : '',
      timeLeft: cs.timeLeft && cs.timeLeft !== '00:00' ? cs.timeLeft : '',
      mode: getGameModeLabel(gameId, rawRoom),
      players: playersCount,
      maxPlayers,
      bots: Number(cs.botCount || 0),
      levelshot: getLevelshotUrl(gameId, rawRoom),
      peerNames: roomPeers.map(p => p.name),
      rtcOnline: isDedicated ? true : (lookupKey ? activeAliases.has(lookupKey) : true),
      raw: rawRoom
    });
  }

  return {
    timestamp: Date.now(),
    totalPeers: (data.connected_peers || []).length,
    games: grouped
  };
});

ipcMain.handle('game:join', async (_event, { gameId, room }) => {
  const skin = currentSettings.skins?.[gameId] || '';
  const url = buildGameUrl(gameId, room.raw || room, {
    username: currentSettings.playerName,
    skin,
    ordered: currentSettings.ordered,
    myPeerId: currentSettings.peerId
  });

  const gameMeta = GAME_CATALOG[gameId];
  return launchGameWindow({
    url,
    title: `${gameMeta.shortName} — ${room.name}`,
    roomAlias: room.room,
    fullscreen: currentSettings.fullscreen,
    rtcServer: room.rtcServer || room.raw?.rtcServer,
    ordered: currentSettings.ordered,
    lang: currentSettings.lang,
    gameId,
    isOwner: false,
    room
  });
});

ipcMain.handle('host:status', () => getHostStatusList());

ipcMain.handle('host:stop', (_event, hostId) => {
  stopBackgroundHost(hostId);
  return { ok: true };
});

ipcMain.handle('host:getLogs', (_event, hostId) => {
  const entry = (hostId && activeHosts.get(hostId)) || activeHosts.values().next().value;
  return entry ? entry.logs : [];
});

ipcMain.handle('host:command', async (_event, payload) => {
  const hostId = typeof payload === 'object' ? payload.hostId : null;
  const cmd = String(typeof payload === 'object' ? payload.cmd : payload || '').trim();
  if (!cmd) return { ok: false, error: 'Empty command' };
  const entry = (hostId && activeHosts.get(hostId)) || activeHosts.values().next().value;
  if (!entry || !entry.win || entry.win.isDestroyed()) {
    return { ok: false, error: 'No active background host' };
  }
  const parts = /^say\b/i.test(cmd) ? [cmd] : cmd.split(';').map(s => s.trim()).filter(Boolean);
  appendHostLog(entry.id, `> ${cmd}`);
  const ok = await entry.win.webContents.executeJavaScript(`
    (() => {
      try {
        if (window.instance && typeof window.instance.executeString === 'function') {
          const cmds = ${JSON.stringify(parts)};
          for (const c of cmds) window.instance.executeString(c);
          return true;
        }
        return false;
      } catch {
        return false;
      }
    })();
  `).catch(() => false);

  if (!ok) {
    appendHostLog(entry.id, '⚠ Konsole für dieses Spiel noch nicht bereit oder nicht unterstützt (Half-Life DM / CS 1.6 unterstützt).');
    return { ok: false };
  }
  if (/^(addbot|kick)\b/i.test(cmd)) {
    appendHostLog(entry.id, `✓ Befehl ausgeführt: ${cmd}`);
    if (entry.info?.roomObject?.createSettings) {
      const cs = entry.info.roomObject.createSettings;
      const curBots = Number(cs.botCount || 0);
      cs.botCount = /^addbot\b/i.test(cmd) ? Math.min(16, curBots + 1) : Math.max(0, curBots - 1);
      entry.info.roomObject.updatedAt = Date.now();
      try {
        await fetch(`${CLOUD_API}/room/create?alias=${encodeURIComponent(entry.info.roomAlias)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: 'https://dos.zone', Referer: 'https://dos.zone/mp/' },
          body: JSON.stringify(entry.info.roomObject),
          signal: AbortSignal.timeout(5000)
        });
      } catch {}
      sendHostPresenceUpdate(entry.info);
    }
    setTimeout(() => {
      if (entry.win && !entry.win.isDestroyed()) {
        entry.win.webContents.executeJavaScript(`
          (() => { try { window.instance?.executeString('status'); } catch {} })();
        `).catch(() => {});
      }
    }, 600);
  }
  const mapMatch = cmd.match(/\b(?:changelevel|map)\s+([a-zA-Z0-9_\-]+)/i);
  if (mapMatch) {
    if (entry.info.gameId === 'hldm' && typeof entry.expectMapReload === 'function') {
      entry.expectMapReload();
    }
    await syncHostRoomMap(entry, mapMatch[1]);
  }
  return { ok: true };
});

async function syncHostRoomMap(entry, map) {
  const info = entry.info;
  info.map = map;
  if (info.roomObject?.createSettings) {
    const cs = info.roomObject.createSettings;
    cs.map = map;
    cs.currentMap = map;
    const mapEntry = GAME_CATALOG[info.gameId]?.maps?.find(m => m.map.toLowerCase() === map.toLowerCase());
    if (cs.level) {
      cs.level.map = map;
      if (mapEntry) cs.level.image = mapEntry.image;
    }
    if (mapEntry && cs.image !== undefined) cs.image = mapEntry.image;
    info.roomObject.updatedAt = Date.now();
    try {
      await fetch(`${CLOUD_API}/room/create?alias=${encodeURIComponent(info.roomAlias)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://dos.zone', Referer: 'https://dos.zone/mp/' },
        body: JSON.stringify(info.roomObject),
        signal: AbortSignal.timeout(5000)
      });
    } catch {}
    sendHostPresenceUpdate(info);
  }
  notifyHostChanged();
}

ipcMain.handle('host:changeMap', async (_event, payload) => {
  const hostId = typeof payload === 'object' ? payload.hostId : null;
  const map = String(typeof payload === 'object' ? payload.map : payload || '').trim();
  const entry = (hostId && activeHosts.get(hostId)) || activeHosts.values().next().value;
  if (!map || !entry || !entry.win || entry.win.isDestroyed()) {
    return { ok: false };
  }
  const info = entry.info;
  const isXashMap = info.gameId === 'hldm' || info.gameId === 'cs16';
  const cmds = isXashMap ? [`changelevel ${map}`] : [`map ${map}`];
  if (info.gameId === 'hldm' && typeof entry.expectMapReload === 'function') {
    entry.expectMapReload();
  }
  appendHostLog(entry.id, `> ${cmds.join(' ; ')}`);
  const ok = await entry.win.webContents.executeJavaScript(`
    (() => {
      try {
        if (window.instance && typeof window.instance.executeString === 'function') {
          const cmds = ${JSON.stringify(cmds)};
          for (const c of cmds) window.instance.executeString(c);
          return true;
        }
        return false;
      } catch {
        return false;
      }
    })();
  `).catch(() => false);

  if (ok) {
    await syncHostRoomMap(entry, map);
  } else {
    appendHostLog(entry.id, '⚠ Map-Wechsel wird von diesem Spiel-Port nicht über Remote-Konsole unterstützt.');
  }
  return { ok };
});

ipcMain.handle('host:join', async (_event, hostId) => {
  const entry = (hostId && activeHosts.get(hostId)) || activeHosts.values().next().value;
  if (!entry) throw new Error('Kein aktiver Hintergrund-Server.');
  const { gameId, roomObject, rtcServer, name } = entry.info;
  const skin = currentSettings.skins?.[gameId] || '';
  const url = buildGameUrl(gameId, roomObject, {
    username: currentSettings.playerName,
    skin,
    ordered: currentSettings.ordered,
    myPeerId: currentSettings.peerId
  });
  const gameMeta = GAME_CATALOG[gameId];
  return launchGameWindow({
    url,
    title: `${gameMeta.shortName} — ${name}`,
    roomAlias: roomObject.room,
    fullscreen: currentSettings.fullscreen,
    rtcServer,
    ordered: currentSettings.ordered,
    lang: currentSettings.lang,
    gameId,
    isOwner: false,
    room: roomObject
  });
});

async function createHostedGame(config) {
  const { gameId, name, map, maxPlayers, botCount, botSkill, gametype, fragLimit, timeLimit, flagLimit, teamplay, gravity, startMoney, welcomeMsg, backgroundOnly } = config;
  const gameMeta = GAME_CATALOG[gameId];
  if (!gameMeta) throw new Error('Unknown game');

  const rtcInfo = await fetchIceServers();
  const rand3 = crypto.randomBytes(2).toString('hex').slice(0, 3);
  const peerId = backgroundOnly ? generatePeerId() : currentSettings.peerId;
  const alias = `room.${gameId}.${rand3}.${peerId}`;
  const now = Date.now();
  const mapEntry = gameMeta.maps.find(m => m.map === map) || gameMeta.maps[0];
  const serverTitle = (name || '').trim() || `${mapEntry.map} (${currentSettings.playerName})`;

  let createSettings = {};
  if (gameId === 'hldm') {
    const reqBots = Number(botCount ?? 4);
    createSettings = {
      botCount: reqBots,
      botSkill: Number(botSkill ?? 2),
      gamename: 'valve',
      level: { map: mapEntry.map, image: mapEntry.image },
      map: mapEntry.map,
      maxPlayers: Number(maxPlayers ?? 16),
      name: serverTitle,
      prefix: 'hldm',
      teamplay: Number(teamplay ?? 0),
      fragLimit: Number(fragLimit ?? 0),
      gravity: Number(gravity ?? 800),
      timeLimit: Number(timeLimit ?? 0),
      xashVersion: 37
    };
  } else if (gameId === 'cs16') {
    createSettings = {
      botCount: Number(botCount ?? 5),
      botSkill: Number(botSkill ?? 2),
      gamename: 'cstrike',
      level: { map: mapEntry.map, image: mapEntry.image },
      map: mapEntry.map,
      maxPlayers: Number(maxPlayers ?? 16),
      name: serverTitle,
      prefix: 'cs16',
      teamplay: 0,
      gravity: Number(gravity ?? 800),
      startMoney: Number(startMoney ?? 800),
      timeLimit: Number(timeLimit ?? 0),
      xashVersion: 37
    };
  } else if (gameId === 'q2') {
    const reqBots = Number(botCount ?? 3);
    const maxP = Number(maxPlayers ?? 12);
    createSettings = {
      botCount: (backgroundOnly && reqBots > 0) ? Math.min(maxP, reqBots + 1) : reqBots,
      enterPolicy: 'instant',
      fragLimit: Number(fragLimit ?? 25),
      gametype: Number(gametype ?? 0),
      image: mapEntry.image,
      map: mapEntry.map,
      maxPlayers: maxP,
      name: serverTitle,
      prefix: 'q2',
      q2Version: 25,
      timeLimit: Number(timeLimit ?? 0)
    };
  } else if (gameId === 'q3') {
    const reqBots = Number(botCount ?? 3);
    const maxP = Number(maxPlayers ?? 12);
    createSettings = {
      botCount: (backgroundOnly && reqBots > 0) ? Math.min(maxP, reqBots + 1) : reqBots,
      botSkill: Number(botSkill ?? 2),
      enterPolicy: 'instant',
      fragLimit: Number(fragLimit ?? 25),
      gametype: Number(gametype ?? 0),
      image: mapEntry.image,
      map: mapEntry.map,
      maxPlayers: maxP,
      name: serverTitle,
      prefix: 'q3',
      q3Version: 42,
      timeLimit: Number(timeLimit ?? 0)
    };
  } else if (gameId === 'ut') {
    const reqBots = Number(botCount ?? 4);
    const maxP = Number(maxPlayers ?? 16);
    createSettings = {
      botCount: (backgroundOnly && reqBots > 0) ? Math.min(maxP, reqBots + 1) : reqBots,
      enterPolicy: 'instant',
      flagLimit: Number(flagLimit ?? 5),
      fragLimit: Number(fragLimit ?? 25),
      gametype: Number(gametype ?? 0),
      map: mapEntry.map,
      maxPlayers: maxP,
      name: serverTitle,
      prefix: 'ut',
      skill: Number(botSkill ?? 1),
      timeLimit: Number(timeLimit ?? 0)
    };
  }

  const roomObject = {
    room: alias,
    owner: peerId,
    clients: {},
    players: 1,
    createSettings,
    createdAt: now,
    ownerSeenAt: now,
    ownerSetAt: now,
    updatedAt: now,
    turnPing: 0,
    version: ROOM_VERSION,
    shadowRoom: false,
    shadowRoomEnterPolicy: 'instant',
    roomReady: true,
    serverStatus: { ping: 0, fps: 60, foreground: true, lockedGame: false },
    rtcServer: rtcInfo.domain
  };

  const res = await fetch(`${CLOUD_API}/room/create?alias=${encodeURIComponent(alias)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://dos.zone',
      Referer: 'https://dos.zone/mp/'
    },
    body: JSON.stringify(roomObject),
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }

  const skin = currentSettings.skins?.[gameId] || '';
  const url = buildGameUrl(gameId, roomObject, {
    username: backgroundOnly ? 'Spectator' : currentSettings.playerName,
    skin,
    ordered: currentSettings.ordered,
    myPeerId: peerId
  });

  if (backgroundOnly) {
    launchBackgroundHostWindow({
      url,
      roomObject,
      gameId,
      name: serverTitle,
      map: mapEntry.map,
      rtcServer: rtcInfo.domain,
      ordered: currentSettings.ordered,
      hostPeerId: peerId,
      welcomeMsg
    });
    return {
      ok: true,
      backgroundOnly: true,
      roomAlias: alias,
      hosts: getHostStatusList()
    };
  }

  return launchGameWindow({
    url,
    title: `${gameMeta.shortName} [HOST] — ${serverTitle}`,
    roomAlias: alias,
    fullscreen: currentSettings.fullscreen,
    rtcServer: rtcInfo.domain,
    ordered: currentSettings.ordered,
    lang: currentSettings.lang,
    gameId,
    isOwner: true,
    room: roomObject,
    welcomeMsg
  });
}

ipcMain.handle('game:create', (_event, config) => createHostedGame(config));

function getCliArgValue(name) {
  const prefix = `--${name}=`;
  for (let i = 1; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg.startsWith(prefix)) {
      return arg.slice(prefix.length).replace(/^"(.*)"$/, '$1').trim();
    }
    if (arg === `--${name}` && i + 1 < process.argv.length) {
      return process.argv[i + 1].replace(/^"(.*)"$/, '$1').trim();
    }
  }
  return null;
}

async function runAutoHostConfig(configPath) {
  if (!configPath) return;
  const resolvedPath = path.isAbsolute(configPath) ? configPath : path.resolve(process.cwd(), configPath);
  if (!fs.existsSync(resolvedPath)) {
    console.error(`[AutoHost] Config file not found: ${resolvedPath}`);
    return;
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
  } catch (err) {
    console.error(`[AutoHost] Failed to parse JSON (${resolvedPath}):`, err.message);
    return;
  }
  const list = Array.isArray(parsed)
    ? parsed
    : (Array.isArray(parsed?.servers) ? parsed.servers : (parsed && typeof parsed === 'object' && parsed.gameId ? [parsed] : []));

  for (const srv of list) {
    if (!srv || typeof srv !== 'object' || srv.enabled === false || !srv.gameId) continue;
    try {
      await createHostedGame({ ...srv, backgroundOnly: true });
      await new Promise((r) => setTimeout(r, 1500));
    } catch (err) {
      console.error(`[AutoHost] Failed to start server "${srv.name || srv.map || srv.gameId}":`, err.message);
    }
  }
}

function getHostLookupKey(gameId, peerId) {
  if (gameId === 'cs16') return `cs16.${peerId}`;
  if (gameId === 'hldm') return `hldmnext.${peerId}`;
  if (gameId === 'q2') return `q2.${peerId}`;
  if (gameId === 'q3') return `ioq3.${peerId}`;
  if (gameId === 'ut') return `ut99.${peerId}`;
  return null;
}

setInterval(async () => {
  if (activeHosts.size === 0) return;
  let activeAliases;
  try {
    const res = await fetch(`${NET_API}/lookup`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return;
    const data = await res.json();
    activeAliases = new Set(data.aliases || []);
  } catch {
    return; // Offline right now; wait for internet to come back before restarting
  }

  const now = Date.now();
  for (const entry of activeHosts.values()) {
    if (entry.restarting || hostBootingId === entry.id || now - entry.startedAt < 90000) continue;
    const key = getHostLookupKey(entry.info.gameId, entry.info.peerId);
    if (!key) continue;
    if (activeAliases.has(key)) {
      entry.missedChecks = 0;
      continue;
    }
    entry.missedChecks += 1;
    if (entry.missedChecks < 2) continue;

    appendHostLog(entry.id, '🔄 Watchdog: Server nicht mehr im DOS.Zone-Signaling (z.B. IP-Wechsel) — starte automatisch neu...');
    entry.restarting = true;
    entry.missedChecks = 0;
    if (entry.win && !entry.win.isDestroyed()) {
      try { entry.win.destroy(); } catch {}
    }
    entry.win = null;
    if (entry.info.roomObject) {
      entry.info.roomObject.updatedAt = Date.now();
      fetch(`${CLOUD_API}/room/create?alias=${encodeURIComponent(entry.info.roomAlias)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://dos.zone', Referer: 'https://dos.zone/mp/' },
        body: JSON.stringify(entry.info.roomObject),
        signal: AbortSignal.timeout(8000)
      }).catch(() => {});
    }
    if (hostBootingId && activeHosts.has(hostBootingId)) {
      hostBootQueue.push({ hostId: entry.id, start: entry.startHostProcess });
    } else if (entry.startHostProcess) {
      entry.startHostProcess();
    }
  }
}, 60000);

app.whenReady().then(() => {
  currentSettings = loadSettings();
  createMainWindow();

  const startMinimized = process.argv.includes('--minimized');
  const autoHostPath = getCliArgValue('autohost');
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (startMinimized) {
      mainWindow.minimize();
    }
    if (autoHostPath) {
      mainWindow.webContents.once('did-finish-load', () => {
        setTimeout(() => {
          runAutoHostConfig(autoHostPath).catch(() => {});
        }, 1500);
      });
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  stopPresence();
  stopBackgroundHost();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
