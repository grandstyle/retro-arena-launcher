const GAME_ORDER = ['hldm', 'q2', 'q3', 'ut', 'cs16'];

const HOME_ITEM_COLORS = {
  hldm: { accent: '#f5a623', bg: 'rgba(245, 166, 35, 0.16)' },
  q2: { accent: '#22c55e', bg: 'rgba(34, 197, 94, 0.18)' },
  q3: { accent: '#e02424', bg: 'rgba(224, 36, 36, 0.18)' },
  ut: { accent: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)' },
  cs16: { accent: '#c4b550', bg: 'rgba(196, 181, 80, 0.18)' }
};

let catalog = null;
let settings = null;
let liveData = { games: { hldm: [], q2: [], q3: [], ut: [], cs16: [] }, totalPeers: 0 };
let hoveredGameId = 'hldm';
let activeGameId = null;
let selectedRoomId = null;
let filteredRooms = [];
let autoRefreshTimer = null;
let toastTimer = null;
let lastStatusError = null;
let activeHostData = null;

// DOM refs
const elViewHome = document.getElementById('view-home');
const elViewBrowser = document.getElementById('view-browser');
const elHomeGameList = document.getElementById('home-game-list');
const elHomeStatusText = document.getElementById('home-status-text');
const elHomeStatusDot = document.querySelector('#home-status-pill .status-dot');
const elInputPlayerName = document.getElementById('input-player-name');
const elCheckFullscreen = document.getElementById('check-fullscreen');

const elFilterType = document.getElementById('filter-type');
const elFilterSort = document.getElementById('filter-sort');
const elFilterSearch = document.getElementById('filter-search');
const elFilterHideEmpty = document.getElementById('filter-hide-empty');
const elFilterHideFull = document.getElementById('filter-hide-full');
const elFilterHideOffline = document.getElementById('filter-hide-offline');
const elServerTbody = document.getElementById('server-tbody');
const elServerEmpty = document.getElementById('server-empty-state');
const elBtnJoin = document.getElementById('btn-join');

function t() {
  return window.I18N[settings?.lang === 'en' ? 'en' : 'de'];
}

function showToast(msg, duration = 3200) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

function applyTheme(themeId) {
  document.body.dataset.theme = themeId;
  window.retroApi.setTheme(themeId);
}

function updateSfxButton() {
  const btn = document.getElementById('btn-sfx-toggle');
  const lblSfx = document.getElementById('lbl-sfx');
  const on = settings?.sounds !== false;
  window.retroSounds.setEnabled(on);
  if (lblSfx) lblSfx.textContent = on ? t().sfxOn : t().sfxOff;
  btn.classList.toggle('active', on);

  const mBtn = document.getElementById('btn-music-toggle');
  const lblMusic = document.getElementById('lbl-music');
  const mOn = settings?.music !== false;
  window.retroMusic.setEnabled(mOn);
  if (lblMusic) lblMusic.textContent = mOn ? t().musicOn : t().musicOff;
  mBtn.classList.toggle('active', mOn);
}

function applyLanguage() {
  const L = t();
  document.documentElement.lang = settings.lang === 'en' ? 'en' : 'de';
  document.getElementById('btn-lang-de').classList.toggle('active', settings.lang !== 'en');
  document.getElementById('btn-lang-en').classList.toggle('active', settings.lang === 'en');
  updateSfxButton();

  document.getElementById('txt-brand-kicker').textContent = L.brandKicker;
  document.getElementById('txt-choose-game').textContent = L.chooseGame;
  document.getElementById('txt-servers-online').textContent = L.serversOnline;
  document.getElementById('txt-players-active').textContent = L.playersActive;
  document.getElementById('txt-saved-skin').textContent = L.savedSkin;
  document.getElementById('btn-home-open-game').textContent = L.openBrowser;
  document.getElementById('txt-player-name-label').textContent = L.playerNameLabel;
  document.getElementById('txt-fullscreen-start').textContent = L.fullscreenStart;
  document.getElementById('btn-home-refresh').textContent = L.refresh;

  document.getElementById('txt-filter-type').textContent = L.serverTypeLabel;
  document.getElementById('opt-type-all').textContent = L.typeAll;
  document.getElementById('opt-type-ded').textContent = L.typeDedicated;
  document.getElementById('opt-type-p2p').textContent = L.typeP2p;
  document.getElementById('txt-filter-sort').textContent = L.sortLabel;
  document.getElementById('opt-sort-players').textContent = L.sortPlayers;
  document.getElementById('opt-sort-name').textContent = L.sortName;
  document.getElementById('opt-sort-map').textContent = L.sortMap;
  document.getElementById('txt-filter-search').textContent = L.searchLabel;
  elFilterSearch.placeholder = L.searchPlaceholder;
  document.getElementById('txt-hide-empty').textContent = L.hideEmpty;
  document.getElementById('txt-hide-full').textContent = L.hideFull;
  document.getElementById('txt-hide-offline').textContent = L.hideOffline;
  document.getElementById('txt-players-on-server').textContent = L.playersOnServer;

  document.getElementById('th-name').textContent = L.colName;
  document.getElementById('th-map').textContent = L.colMap;
  document.getElementById('th-mode').textContent = L.colMode;
  document.getElementById('th-type').textContent = L.colType;
  document.getElementById('th-bots').textContent = L.colBots;
  document.getElementById('th-players').textContent = L.colPlayers;
  elServerEmpty.textContent = L.emptyState;

  document.getElementById('btn-back').textContent = L.btnBack;
  document.getElementById('btn-options').textContent = L.btnOptions;
  document.getElementById('btn-refresh').textContent = L.refresh;
  document.getElementById('btn-create').textContent = L.btnCreate;
  elBtnJoin.textContent = L.btnJoin;

  // Modals
  document.getElementById('txt-opt-player-name').textContent = L.optPlayerName;
  document.getElementById('txt-opt-fullscreen').textContent = L.optFullscreen;
  document.getElementById('txt-opt-ordered').textContent = L.optOrdered;
  document.getElementById('txt-opt-sounds').textContent = L.optSounds;
  document.getElementById('txt-opt-music').textContent = L.optMusic;
  document.getElementById('txt-ch-enable').textContent = L.crosshairEnable;
  document.getElementById('txt-ch-color').textContent = L.crosshairColor;
  document.getElementById('txt-ch-style').textContent = L.crosshairStyle;
  document.getElementById('txt-ch-size').textContent = L.crosshairSize;
  document.getElementById('opt-ch-crossdot').textContent = L.chCrossDot;
  document.getElementById('opt-ch-cross').textContent = L.chCross;
  document.getElementById('opt-ch-tight').textContent = L.chTight;
  document.getElementById('opt-ch-tcross').textContent = L.chTCross;
  document.getElementById('opt-ch-circle').textContent = L.chCircle;
  document.getElementById('opt-ch-dot').textContent = L.chDot;
  document.getElementById('txt-cache-hint').textContent = L.cacheHint;
  document.getElementById('btn-clear-cache').textContent = L.clearCacheBtn;
  document.getElementById('txt-autoexec-label').textContent = L.autoexecLabel;
  document.getElementById('btn-preset-q').textContent = L.presetQ;
  document.getElementById('btn-preset-lj').textContent = L.presetLj;
  document.getElementById('btn-preset-mwheel').textContent = L.presetMwheel;
  document.getElementById('txt-create-bg-only').textContent = L.createBgOnly;
  document.getElementById('btn-host-log').textContent = L.hostLogBtn;
  document.getElementById('modal-host-log-title').textContent = L.hostLogTitle;
  document.getElementById('btn-host-change-map').textContent = L.hostMapBtn;
  document.getElementById('host-cmd-input').placeholder = L.hostCmdPlaceholder;
  document.getElementById('btn-host-send-cmd').textContent = L.hostSendBtn;
  document.getElementById('btn-close-host-log').textContent = L.closeBtn;
  document.getElementById('btn-host-join').textContent = L.hostJoinBtn;
  document.getElementById('btn-host-stop').textContent = L.hostStopBtn;
  document.getElementById('txt-skin-section').textContent = L.skinSectionTitle;
  document.getElementById('skin-not-supported').textContent = L.csSkinNote;
  document.getElementById('btn-save-options').textContent = L.saveClose;

  document.getElementById('txt-create-name').textContent = L.createServerName;
  document.getElementById('create-name').placeholder = L.createServerPlaceholder;
  document.getElementById('txt-create-welcome').textContent = L.createWelcome;
  document.getElementById('create-welcome').placeholder = L.createWelcomePlaceholder;
  document.getElementById('txt-create-map').textContent = L.createMap;
  document.getElementById('txt-create-gametype').textContent = L.createGamemode;
  document.getElementById('txt-create-max').textContent = L.createMaxPlayers;
  document.getElementById('txt-create-bots').textContent = L.createBots;
  document.getElementById('txt-create-skill').textContent = L.createBotSkill;
  document.getElementById('txt-create-frag').textContent = L.createFragLimit;
  document.getElementById('txt-create-time').textContent = L.createTimeLimit;
  document.getElementById('txt-create-flag').textContent = L.createFlagLimit;
  document.getElementById('txt-create-gravity').textContent = L.createGravity;
  document.getElementById('txt-create-startmoney').textContent = L.createStartMoney;
  document.getElementById('btn-credits').textContent = L.creditsBtn;
  document.getElementById('modal-credits-title').textContent = L.creditsTitle;
  document.getElementById('txt-credits-desc').textContent = L.creditsDesc;
  document.getElementById('btn-credits-kofi').textContent = L.creditsKofiBtn;
  document.getElementById('btn-credits-github').textContent = L.creditsGithubBtn;
  document.getElementById('txt-credits-engines-title').textContent = L.creditsEnginesTitle;
  document.getElementById('txt-credits-engines-desc').textContent = L.creditsEnginesDesc;
  document.getElementById('btn-credits-doszone').textContent = L.creditsDoszoneBtn;
  document.getElementById('btn-credits-doszone-support').textContent = L.creditsDoszoneSupportBtn;
  document.getElementById('btn-close-credits').textContent = L.closeBtn;
  document.getElementById('txt-create-note').textContent = L.createInfoNote;
  document.getElementById('btn-cancel-create').textContent = L.cancel;
  document.getElementById('btn-confirm-create').textContent = L.startServer;

  updateStatusPillText();
  if (catalog) {
    renderHomeMenu();
    updateHomePreview(hoveredGameId);
    if (activeGameId) {
      document.getElementById('browser-player-badge').textContent = L.playerBadge(settings.playerName);
      renderServerTable();
    }
  }
}

function updateStatusPillText() {
  const L = t();
  if (lastStatusError) {
    elHomeStatusText.textContent = L.statusError(lastStatusError);
    elHomeStatusDot.className = 'status-dot error';
    return;
  }
  const totalServers = GAME_ORDER.reduce((sum, id) => sum + (liveData.games[id] || []).filter(r => r.rtcOnline !== false).length, 0);
  const totalPlayers = GAME_ORDER.reduce(
    (sum, id) => sum + (liveData.games[id] || []).filter(r => r.rtcOnline !== false).reduce((s, r) => s + r.players, 0),
    0
  );
  if (liveData.timestamp) {
    elHomeStatusText.textContent = L.statusOnline(totalServers, totalPlayers);
    elHomeStatusDot.className = 'status-dot online';
  } else {
    elHomeStatusText.textContent = L.connecting;
  }
}

async function init() {
  [catalog, settings] = await Promise.all([
    window.retroApi.getCatalog(),
    window.retroApi.getSettings()
  ]);

  elInputPlayerName.value = settings.playerName || 'Player';
  elCheckFullscreen.checked = !!settings.fullscreen;

  bindEvents();
  applyTheme('home');
  applyLanguage();

  await refreshRooms();
  autoRefreshTimer = setInterval(() => {
    refreshRooms(true);
  }, 20000);

  window.retroApi.onGameClosed(() => {
    window.retroMusic.setPausedForGame(false);
    window.retroSounds.playBack();
    showToast(t().toastMatchEnded);
    refreshRooms(true);
  });

  window.retroApi.getHostStatus().then(renderHostBanner);
  window.retroApi.onHostChanged(renderHostBanner);

  // Silent GitHub Releases update check after startup
  setTimeout(async () => {
    try {
      const upd = await window.retroApi.checkForUpdate();
      if (upd?.hasUpdate && upd.releaseUrl) {
        const banner = document.getElementById('update-banner');
        document.getElementById('update-banner-text').textContent = t().updateAvailable(upd.latestVersion);
        const dlBtn = document.getElementById('btn-update-download');
        dlBtn.textContent = t().updateDownloadBtn;
        dlBtn.onclick = () => {
          window.retroSounds.playClick();
          window.retroApi.openExternal(upd.releaseUrl);
        };
        document.getElementById('btn-update-dismiss').onclick = () => {
          window.retroSounds.playClick();
          banner.classList.add('hidden');
        };
        banner.classList.remove('hidden');
      }
    } catch {}
  }, 2000);
  let hostLogPaused = false;
  const updatePauseLogBtn = () => {
    const btn = document.getElementById('btn-pause-host-log');
    if (!btn) return;
    const isEn = (settings?.lang || 'de') === 'en';
    btn.textContent = hostLogPaused ? (isEn ? '▶ RESUME' : '▶ WEITER') : '⏸ PAUSE';
    btn.classList.toggle('primary', hostLogPaused);
  };
  document.getElementById('btn-pause-host-log')?.addEventListener('click', async () => {
    window.retroSounds.playClick();
    hostLogPaused = !hostLogPaused;
    updatePauseLogBtn();
    if (!hostLogPaused) {
      const host = getSelectedHost();
      const out = document.getElementById('host-log-output');
      if (host && out) {
        const logs = await window.retroApi.getHostLogs(host.id);
        out.textContent = logs.join('\n') || '—';
        out.scrollTop = out.scrollHeight;
      }
    }
  });
  window.retroApi.onHostLog((payload) => {
    if (hostLogPaused) return;
    const out = document.getElementById('host-log-output');
    if (!out) return;
    const hostId = typeof payload === 'object' ? payload.hostId : null;
    const line = typeof payload === 'object' ? payload.line : payload;
    if (hostId && selectedHostId && hostId !== selectedHostId) return;
    const wasAtBottom = (out.scrollHeight - out.scrollTop - out.clientHeight) < 40;
    out.textContent += (out.textContent ? '\n' : '') + line;
    if (wasAtBottom) {
      out.scrollTop = out.scrollHeight;
    }
  });
}

function bindEvents() {
  // Titlebar language & SFX toggles
  document.getElementById('btn-lang-de').addEventListener('click', async () => {
    if (settings.lang === 'de') return;
    window.retroSounds.playClick();
    settings = await window.retroApi.saveSettings({ lang: 'de' });
    applyLanguage();
  });
  document.getElementById('btn-lang-en').addEventListener('click', async () => {
    if (settings.lang === 'en') return;
    window.retroSounds.playClick();
    settings = await window.retroApi.saveSettings({ lang: 'en' });
    applyLanguage();
  });
  // Unlock background music on first interaction if browser held autoplay
  window.addEventListener('pointerdown', () => window.retroMusic.unlock(), { once: true });

  document.getElementById('btn-music-toggle').addEventListener('click', async () => {
    const next = !(settings.music !== false);
    settings = await window.retroApi.saveSettings({ music: next });
    updateSfxButton();
    window.retroSounds.playClick();
  });

  document.getElementById('btn-sfx-toggle').addEventListener('click', async () => {
    const next = !(settings.sounds !== false);
    settings = await window.retroApi.saveSettings({ sounds: next });
    updateSfxButton();
    if (next) window.retroSounds.playClick();
  });

  document.getElementById('btn-credits').addEventListener('click', () => {
    window.retroSounds.playOpen();
    document.getElementById('modal-credits').classList.remove('hidden');
  });
  document.querySelectorAll('[data-external]').forEach(btn => {
    btn.addEventListener('click', () => {
      window.retroSounds.playClick();
      window.retroApi.openExternal(btn.dataset.external);
    });
  });

  const appendAutoexec = (snippet) => {
    window.retroSounds.playClick();
    const ta = document.getElementById('opt-autoexec');
    const cur = ta.value.trim();
    if (cur.includes(snippet)) return;
    ta.value = cur ? `${cur}\n${snippet}` : snippet;
  };
  document.getElementById('btn-preset-q').addEventListener('click', () => appendAutoexec('bind "q" "invnext"'));
  document.getElementById('btn-preset-lj').addEventListener('click', () => appendAutoexec('alias +lj "+duck; wait; +jump"\nalias -lj "-jump; -duck"\nbind "SHIFT" "+lj"'));
  document.getElementById('btn-preset-mwheel').addEventListener('click', () => appendAutoexec('bind "MWHEELDOWN" "+jump"'));
  ['opt-ch-color', 'opt-ch-style', 'opt-ch-size'].forEach(id => {
    document.getElementById(id).addEventListener('input', updateCrosshairPreview);
  });
  document.getElementById('btn-clear-cache').addEventListener('click', async () => {
    window.retroSounds.playClick();
    await window.retroApi.clearGameCache();
    showToast(t().toastCacheCleared, 4500);
  });
  document.getElementById('host-banner-select').addEventListener('change', (e) => {
    selectedHostId = e.target.value || null;
  });
  document.getElementById('btn-host-log').addEventListener('click', async () => {
    const host = getSelectedHost();
    if (!host) return;
    window.retroSounds.playOpen();
    const logs = await window.retroApi.getHostLogs(host.id);
    const out = document.getElementById('host-log-output');
    out.textContent = logs.join('\n') || '—';
    const sel = document.getElementById('host-map-select');
    const controls = document.getElementById('host-console-controls');
    const gid = host.gameId;
    const supportsConsole = gid === 'hldm' || gid === 'cs16';
    controls.classList.toggle('hidden', !supportsConsole);
    if (supportsConsole && catalog[gid]) {
      sel.innerHTML = '';
      for (const m of catalog[gid].maps) {
        const opt = document.createElement('option');
        opt.value = m.map;
        opt.textContent = m.map;
        if (m.map === host.map) opt.selected = true;
        sel.appendChild(opt);
      }
    }
    document.getElementById('modal-host-log').classList.remove('hidden');
    out.scrollTop = out.scrollHeight;
  });
  document.getElementById('btn-host-change-map').addEventListener('click', async () => {
    const host = getSelectedHost();
    if (!host) return;
    window.retroSounds.playClick();
    const map = document.getElementById('host-map-select').value;
    if (map) {
      await window.retroApi.changeHostMap(host.id, map);
      setTimeout(() => refreshRooms(true), 1200);
    }
  });
  const sendHostCmd = async () => {
    const host = getSelectedHost();
    if (!host) return;
    const inp = document.getElementById('host-cmd-input');
    const cmd = inp.value.trim();
    if (!cmd) return;
    window.retroSounds.playClick();
    inp.value = '';
    await window.retroApi.sendHostCommand(host.id, cmd);
    if (/^(changelevel|map|addbot|kick)\b/i.test(cmd)) {
      setTimeout(() => refreshRooms(true), 1200);
    }
  };
  document.getElementById('btn-host-send-cmd').addEventListener('click', sendHostCmd);
  document.getElementById('host-cmd-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendHostCmd();
  });
  document.getElementById('btn-host-join').addEventListener('click', async () => {
    const host = getSelectedHost();
    if (!host) return;
    window.retroSounds.playJoin();
    window.retroMusic.setPausedForGame(true);
    try {
      await window.retroApi.joinBackgroundHost(host.id);
    } catch (err) {
      window.retroMusic.setPausedForGame(false);
      window.retroSounds.playError();
      showToast(t().toastLaunchFailed(err.message), 5000);
    }
  });
  document.getElementById('btn-host-stop').addEventListener('click', async () => {
    const host = getSelectedHost();
    if (!host) return;
    window.retroSounds.playBack();
    await window.retroApi.stopBackgroundHost(host.id);
    showToast(t().toastBgHostStopped);
    setTimeout(() => refreshRooms(true), 1500);
  });

  // Global retro hover sound on buttons
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest('button:not(:disabled), .skin-card')) {
      window.retroSounds.playHover();
    }
  });

  elInputPlayerName.addEventListener('change', async () => {
    const val = elInputPlayerName.value.trim() || 'Player';
    elInputPlayerName.value = val;
    settings = await window.retroApi.saveSettings({ playerName: val });
    window.retroSounds.playClick();
    showToast(t().toastNameSaved(val));
  });

  elCheckFullscreen.addEventListener('change', async () => {
    window.retroSounds.playClick();
    settings = await window.retroApi.saveSettings({ fullscreen: elCheckFullscreen.checked });
  });

  document.getElementById('btn-home-refresh').addEventListener('click', () => {
    window.retroSounds.playClick();
    refreshRooms(false);
  });
  document.getElementById('btn-home-open-game').addEventListener('click', () => openGameBrowser(hoveredGameId));

  // Browser navigation
  document.getElementById('btn-back').addEventListener('click', goHome);
  document.getElementById('btn-refresh').addEventListener('click', () => {
    window.retroSounds.playClick();
    refreshRooms(false);
  });
  document.getElementById('btn-options').addEventListener('click', openOptionsModal);
  document.getElementById('btn-create').addEventListener('click', openCreateModal);
  elBtnJoin.addEventListener('click', joinSelectedRoom);

  const onFilterChange = async () => {
    if (!activeGameId) return;
    window.retroSounds.playClick();
    const gameFilter = {
      serverType: elFilterType.value,
      sortBy: elFilterSort.value,
      search: elFilterSearch.value,
      hideEmpty: elFilterHideEmpty.checked,
      hideFull: elFilterHideFull.checked,
      hideOffline: elFilterHideOffline.checked
    };
    const nextFilters = { ...settings.filters, [activeGameId]: gameFilter };
    settings = await window.retroApi.saveSettings({ filters: nextFilters });
    renderServerTable();
  };

  elFilterType.addEventListener('change', onFilterChange);
  elFilterSort.addEventListener('change', onFilterChange);
  elFilterSearch.addEventListener('input', () => {
    if (!activeGameId) return;
    const gameFilter = {
      serverType: elFilterType.value,
      sortBy: elFilterSort.value,
      search: elFilterSearch.value,
      hideEmpty: elFilterHideEmpty.checked,
      hideFull: elFilterHideFull.checked,
      hideOffline: elFilterHideOffline.checked
    };
    window.retroApi.saveSettings({ filters: { ...settings.filters, [activeGameId]: gameFilter } })
      .then(s => { settings = s; renderServerTable(); });
  });
  elFilterHideEmpty.addEventListener('change', onFilterChange);
  elFilterHideFull.addEventListener('change', onFilterChange);
  elFilterHideOffline.addEventListener('change', onFilterChange);

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      window.retroSounds.playBack();
      document.getElementById(btn.dataset.close).classList.add('hidden');
    });
  });

  document.getElementById('btn-save-options').addEventListener('click', saveOptionsModal);
  document.getElementById('btn-confirm-create').addEventListener('click', confirmCreateServer);
  document.getElementById('create-map').addEventListener('change', () => {
    window.retroSounds.playClick();
    updateCreateMapPreview();
  });

  window.addEventListener('keydown', (e) => {
    if (!activeGameId) return;
    const anyModalOpen = !document.getElementById('modal-options').classList.contains('hidden') ||
                         !document.getElementById('modal-create').classList.contains('hidden');
    if (anyModalOpen) {
      if (e.key === 'Escape') {
        window.retroSounds.playBack();
        document.getElementById('modal-options').classList.add('hidden');
        document.getElementById('modal-create').classList.add('hidden');
      }
      return;
    }
    if (document.activeElement && ['INPUT', 'SELECT'].includes(document.activeElement.tagName)) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!filteredRooms.length) return;
      const idx = filteredRooms.findIndex(r => r.room === selectedRoomId);
      const nextIdx = e.key === 'ArrowDown'
        ? Math.min(filteredRooms.length - 1, idx + 1)
        : Math.max(0, idx <= 0 ? 0 : idx - 1);
      window.retroSounds.playHover();
      selectRoom(filteredRooms[nextIdx].room);
    } else if (e.key === 'Enter' && selectedRoomId) {
      joinSelectedRoom();
    } else if (e.key === 'F5') {
      e.preventDefault();
      window.retroSounds.playClick();
      refreshRooms(false);
    }
  });
}

async function refreshRooms(silent = false) {
  if (!silent) {
    elHomeStatusText.textContent = t().loadingRooms;
    elHomeStatusDot.className = 'status-dot';
  }
  try {
    liveData = await window.retroApi.fetchRooms();
    lastStatusError = null;
    updateStatusPillText();

    renderHomeMenu();
    updateHomePreview(hoveredGameId);
    if (activeGameId) {
      renderServerTable();
    }
  } catch (err) {
    lastStatusError = err.message;
    updateStatusPillText();
    if (!silent) {
      window.retroSounds.playError();
      showToast(t().toastFetchError(err.message));
    }
  }
}

function renderHomeMenu() {
  const L = t();
  elHomeGameList.innerHTML = '';
  for (const gameId of GAME_ORDER) {
    const g = catalog[gameId];
    const rooms = (liveData.games[gameId] || []).filter(r => r.rtcOnline !== false);
    const players = rooms.reduce((sum, r) => sum + r.players, 0);
    const colors = HOME_ITEM_COLORS[gameId];

    const item = document.createElement('div');
    item.className = `game-menu-item${hoveredGameId === gameId ? ' selected' : ''}`;
    item.style.setProperty('--item-accent', colors.accent);
    item.style.setProperty('--item-bg', colors.bg);
    item.innerHTML = `
      <div class="game-menu-left">
        <img class="game-menu-icon" src="${g.icon}" alt="" />
        <div>
          <div class="game-menu-name">${g.name}</div>
          <div class="game-menu-desc">${g.tagline}</div>
        </div>
      </div>
      <div class="game-menu-right">
        <div class="game-menu-players">${players} ${L.playersWord}</div>
        <div class="game-menu-servers">${rooms.length} ${L.serversWord}</div>
      </div>
    `;
    item.addEventListener('mouseenter', () => {
      if (hoveredGameId !== gameId) window.retroSounds.playHover();
      hoveredGameId = gameId;
      document.querySelectorAll('.game-menu-item').forEach(el => el.classList.remove('selected'));
      item.classList.add('selected');
      updateHomePreview(gameId);
    });
    item.addEventListener('click', () => openGameBrowser(gameId));
    elHomeGameList.appendChild(item);
  }
}

function updateHomePreview(gameId) {
  const g = catalog[gameId];
  if (!g) return;
  const L = t();
  const rooms = (liveData.games[gameId] || []).filter(r => r.rtcOnline !== false);
  const players = rooms.reduce((sum, r) => sum + r.players, 0);
  const skinId = settings.skins?.[gameId];

  document.getElementById('preview-icon').src = g.icon;
  document.getElementById('preview-year').textContent = `${g.year} // ${L.classicMp}`;
  document.getElementById('preview-title').textContent = g.name;
  document.getElementById('preview-tagline').textContent = g.tagline;
  document.getElementById('preview-servers').textContent = String(rooms.length);
  document.getElementById('preview-players').textContent = String(players);
  document.getElementById('preview-skin').textContent = g.skins.length ? (skinId || g.defaultSkin) : L.inGame;

  const mapsWrap = document.getElementById('preview-maps');
  mapsWrap.innerHTML = '';
  for (const m of g.maps.slice(0, 4)) {
    const thumb = document.createElement('div');
    thumb.className = 'preview-map-thumb';
    thumb.innerHTML = `<img src="${m.image}" alt="${m.map}" /><span>${m.map}</span>`;
    mapsWrap.appendChild(thumb);
  }
}

function openGameBrowser(gameId) {
  window.retroSounds.playOpen();
  activeGameId = gameId;
  selectedRoomId = null;
  const g = catalog[gameId];
  const L = t();

  applyTheme(g.theme);
  document.getElementById('titlebar-text').textContent = `RETRO ARENA // ${g.shortName}`;
  elViewHome.classList.remove('active');
  elViewBrowser.classList.add('active');

  document.getElementById('browser-game-icon').src = g.icon;
  document.getElementById('browser-game-title').textContent = `${g.shortName} — ${L.serversUpper}`;
  document.getElementById('browser-game-subtitle').textContent = `${g.tagline} • DOS.Zone`;
  document.getElementById('browser-player-badge').textContent = L.playerBadge(settings.playerName);

  const f = settings.filters?.[gameId] || {};
  elFilterType.value = f.serverType || 'all';
  elFilterSort.value = f.sortBy || 'players';
  elFilterSearch.value = f.search || '';
  elFilterHideEmpty.checked = !!f.hideEmpty;
  elFilterHideFull.checked = !!f.hideFull;
  elFilterHideOffline.checked = f.hideOffline !== false;

  renderServerTable();
}

function goHome() {
  window.retroSounds.playBack();
  activeGameId = null;
  selectedRoomId = null;
  applyTheme('home');
  document.getElementById('titlebar-text').textContent = 'RETRO ARENA LAUNCHER // DOS.ZONE';
  elViewBrowser.classList.remove('active');
  elViewHome.classList.add('active');
  elInputPlayerName.value = settings.playerName;
  elCheckFullscreen.checked = !!settings.fullscreen;
  updateHomePreview(hoveredGameId);
}

function renderServerTable() {
  if (!activeGameId) return;
  const L = t();
  const allRooms = liveData.games[activeGameId] || [];
  const f = settings.filters?.[activeGameId] || {};
  const q = (f.search || '').trim().toLowerCase();

  filteredRooms = allRooms.filter(r => {
    if (f.hideOffline !== false && r.rtcOnline === false) return false;
    if (f.hideEmpty && r.players <= 0) return false;
    if (f.hideFull && r.players >= r.maxPlayers) return false;
    if (f.serverType === 'dedicated' && !r.isDedicated) return false;
    if (f.serverType === 'p2p' && r.isDedicated) return false;
    if (q && !r.name.toLowerCase().includes(q) && !r.map.toLowerCase().includes(q)) return false;
    return true;
  });

  const sortBy = f.sortBy || 'players';
  filteredRooms.sort((a, b) => {
    if (a.rtcOnline !== b.rtcOnline) return a.rtcOnline === false ? 1 : -1;
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'map') return a.map.localeCompare(b.map);
    if (b.players !== a.players) return b.players - a.players;
    if (a.isDedicated !== b.isDedicated) return a.isDedicated ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const activePlayersTotal = filteredRooms.reduce((s, r) => s + r.players, 0);
  document.getElementById('browser-count-badge').textContent = L.countBadge(filteredRooms.length, activePlayersTotal);

  elServerTbody.innerHTML = '';
  if (!filteredRooms.length) {
    elServerEmpty.classList.remove('hidden');
    selectedRoomId = null;
    updateSelectedRoomPanel(null);
    return;
  }
  elServerEmpty.classList.add('hidden');

  if (!selectedRoomId || !filteredRooms.some(r => r.room === selectedRoomId)) {
    selectedRoomId = filteredRooms[0].room;
  }

  for (const r of filteredRooms) {
    const tr = document.createElement('tr');
    if (r.room === selectedRoomId) tr.classList.add('selected');
    if (r.rtcOnline === false) tr.classList.add('offline-room');
    const isFull = r.players >= r.maxPlayers;
    const playerClass = isFull ? 'players-full' : (r.players > 0 ? 'players-active' : '');
    const typeHtml = r.isDedicated
      ? '<span class="tag ded">DEDICATED</span>'
      : (r.rtcOnline === false ? `<span class="tag offline">${L.p2pOfflineTag}</span>` : '<span class="tag">P2P</span>');
    tr.innerHTML = `
      <td class="col-name" title="${escapeHtml(r.name)}">${escapeHtml(r.name)}</td>
      <td class="col-map">${escapeHtml(r.map)}</td>
      <td class="col-mode"><span class="tag">${escapeHtml(r.mode)}</span></td>
      <td class="col-type">${typeHtml}</td>
      <td class="col-region">${r.region ? `<span class="tag">${escapeHtml(r.region)}</span>` : '—'}</td>
      <td class="col-bots">${r.bots > 0 ? `<span class="tag">${r.bots}</span>` : '—'}</td>
      <td class="col-players ${playerClass}">${r.players} / ${r.maxPlayers}</td>
    `;
    tr.addEventListener('click', () => {
      window.retroSounds.playClick();
      selectRoom(r.room);
    });
    tr.addEventListener('dblclick', () => {
      selectRoom(r.room);
      joinSelectedRoom();
    });
    elServerTbody.appendChild(tr);
  }

  const current = filteredRooms.find(r => r.room === selectedRoomId) || null;
  updateSelectedRoomPanel(current);
}

function selectRoom(roomId) {
  selectedRoomId = roomId;
  const rows = elServerTbody.querySelectorAll('tr');
  filteredRooms.forEach((r, idx) => {
    if (rows[idx]) rows[idx].classList.toggle('selected', r.room === roomId);
  });
  const room = filteredRooms.find(r => r.room === roomId) || null;
  updateSelectedRoomPanel(room);
}

function updateSelectedRoomPanel(room) {
  const g = catalog[activeGameId];
  const L = t();
  const img = document.getElementById('selected-map-img');
  const mapLabel = document.getElementById('selected-map-name');
  const detailName = document.getElementById('detail-server-name');
  const detailMeta = document.getElementById('detail-server-meta');
  const detailPlayers = document.getElementById('detail-players-list');

  if (!room) {
    img.src = g.icon;
    mapLabel.textContent = L.noServerSelectedUpper;
    detailName.textContent = L.noServerSelected;
    detailMeta.textContent = L.noServerMeta;
    detailPlayers.textContent = '—';
    elBtnJoin.disabled = true;
    return;
  }

  img.onerror = () => { img.src = g.icon; };
  img.src = room.levelshot || g.icon;
  mapLabel.textContent = room.map;
  detailName.textContent = room.name;

  const metaParts = [
    room.isDedicated ? L.dedicatedServer : L.p2pRoom,
    `${L.modePrefix}: ${room.mode}`,
    `${L.playersPrefix}: ${room.players}/${room.maxPlayers}`
  ];
  if (room.bots > 0) metaParts.push(`${L.botsPrefix}: ${room.bots}`);
  if (room.nextMap) metaParts.push(`${L.nextMapPrefix}: ${room.nextMap}`);
  if (room.timeLeft) metaParts.push(`${L.timeLeftPrefix}: ${room.timeLeft}`);
  detailMeta.textContent = metaParts.join('  •  ');

  detailPlayers.textContent = room.rtcOnline === false
    ? L.p2pOfflineHint
    : (room.peerNames.length
      ? room.peerNames.join(', ')
      : (room.players > 0 ? L.activePlayersInMatch(room.players) : L.currentlyEmpty));

  elBtnJoin.disabled = room.players >= room.maxPlayers;
}

async function joinSelectedRoom() {
  if (!activeGameId || !selectedRoomId) return;
  const L = t();
  const room = filteredRooms.find(r => r.room === selectedRoomId);
  if (!room) return;
  if (room.players >= room.maxPlayers) {
    window.retroSounds.playError();
    showToast(L.toastServerFull);
    return;
  }

  window.retroSounds.playJoin();
  window.retroMusic.setPausedForGame(true);
  showToast(L.toastLaunching(catalog[activeGameId].shortName, room.name));
  try {
    await window.retroApi.joinGame({ gameId: activeGameId, room });
  } catch (err) {
    window.retroMusic.setPausedForGame(false);
    window.retroSounds.playError();
    showToast(L.toastLaunchFailed(err.message), 5000);
  }
}

/* ================= OPTIONS & SKIN MODAL ================= */
let draftSkin = '';

function openOptionsModal() {
  if (!activeGameId) return;
  window.retroSounds.playOpen();
  const g = catalog[activeGameId];
  const L = t();
  document.getElementById('modal-options-title').textContent = L.optTitle(g.shortName);
  document.getElementById('opt-player-name').value = settings.playerName || 'Player';
  document.getElementById('opt-fullscreen').checked = !!settings.fullscreen;
  document.getElementById('opt-ordered').checked = !!settings.ordered;
  document.getElementById('opt-sounds').checked = settings.sounds !== false;
  document.getElementById('opt-music').checked = settings.music !== false;
  document.getElementById('opt-ch-enabled').checked = !!settings.crosshair?.enabled;
  document.getElementById('opt-ch-color').value = settings.crosshair?.color || '#39ff14';
  document.getElementById('opt-ch-style').value = settings.crosshair?.style || 'cross-dot';
  document.getElementById('opt-ch-size').value = settings.crosshair?.size || 24;
  updateCrosshairPreview();

  const isXash = activeGameId === 'hldm' || activeGameId === 'cs16';
  document.getElementById('autoexec-section').classList.toggle('hidden', !isXash);
  document.getElementById('btn-preset-lj').classList.toggle('hidden', activeGameId !== 'hldm');
  document.getElementById('opt-autoexec').value = settings.autoexec?.[activeGameId] || '';

  draftSkin = settings.skins?.[activeGameId] || g.defaultSkin || '';

  const skinSection = document.getElementById('skin-section');
  const skinNote = document.getElementById('skin-not-supported');
  const skinGrid = document.getElementById('skin-grid');

  if (g.skins.length > 0) {
    skinSection.classList.remove('hidden');
    skinNote.classList.add('hidden');
    skinGrid.innerHTML = '';
    for (const s of g.skins) {
      const card = document.createElement('div');
      card.className = `skin-card${draftSkin === s.id ? ' selected' : ''}`;
      card.innerHTML = `<img src="${s.image}" alt="${s.name}" /><span>${s.name}</span>`;
      card.addEventListener('click', () => {
        window.retroSounds.playClick();
        draftSkin = s.id;
        skinGrid.querySelectorAll('.skin-card').forEach(el => el.classList.remove('selected'));
        card.classList.add('selected');
      });
      skinGrid.appendChild(card);
    }
  } else {
    skinSection.classList.add('hidden');
    skinNote.classList.remove('hidden');
  }

  document.getElementById('modal-options').classList.remove('hidden');
}

async function saveOptionsModal() {
  const playerName = document.getElementById('opt-player-name').value.trim() || 'Player';
  const fullscreen = document.getElementById('opt-fullscreen').checked;
  const ordered = document.getElementById('opt-ordered').checked;
  const sounds = document.getElementById('opt-sounds').checked;
  const music = document.getElementById('opt-music').checked;
  const crosshair = {
    enabled: document.getElementById('opt-ch-enabled').checked,
    color: document.getElementById('opt-ch-color').value,
    style: document.getElementById('opt-ch-style').value,
    size: Number(document.getElementById('opt-ch-size').value || 24)
  };

  settings = await window.retroApi.saveSettings({
    playerName,
    fullscreen,
    ordered,
    sounds,
    music,
    crosshair,
    skins: { [activeGameId]: draftSkin },
    ...(activeGameId === 'hldm' || activeGameId === 'cs16'
      ? { autoexec: { [activeGameId]: document.getElementById('opt-autoexec').value } }
      : {})
  });

  updateSfxButton();
  window.retroSounds.playClick();
  document.getElementById('browser-player-badge').textContent = t().playerBadge(settings.playerName);
  document.getElementById('modal-options').classList.add('hidden');
  showToast(t().toastOptionsSaved);
}

/* ================= CREATE SERVER MODAL ================= */
function openCreateModal() {
  if (!activeGameId) return;
  window.retroSounds.playOpen();
  const g = catalog[activeGameId];
  document.getElementById('modal-create-title').textContent = t().createTitle(g.shortName);
  document.getElementById('create-name').value = '';

  const mapSelect = document.getElementById('create-map');
  mapSelect.innerHTML = '';
  for (const m of g.maps) {
    const opt = document.createElement('option');
    opt.value = m.map;
    opt.textContent = m.map;
    mapSelect.appendChild(opt);
  }

  const gtSelect = document.getElementById('create-gametype');
  gtSelect.innerHTML = '';
  for (const gt of g.gametypes) {
    const opt = document.createElement('option');
    opt.value = String(gt.id);
    opt.textContent = gt.name;
    gtSelect.appendChild(opt);
  }
  document.getElementById('wrap-create-gametype').classList.toggle('hidden', g.gametypes.length <= 1);
  document.getElementById('wrap-create-fraglimit').classList.toggle('hidden', activeGameId === 'cs16');
  document.getElementById('wrap-create-flaglimit').classList.toggle('hidden', activeGameId !== 'ut');
  document.getElementById('wrap-create-gravity').classList.toggle('hidden', activeGameId !== 'hldm' && activeGameId !== 'cs16');
  document.getElementById('wrap-create-welcome').classList.toggle('hidden', activeGameId !== 'hldm' && activeGameId !== 'cs16');
  document.getElementById('create-welcome').value = '';
  document.getElementById('wrap-create-startmoney').classList.toggle('hidden', activeGameId !== 'cs16');

  document.getElementById('create-max-players').value = activeGameId === 'q3' ? 12 : 16;
  document.getElementById('create-bots').value = activeGameId === 'cs16' ? 5 : 4;
  document.getElementById('create-bot-skill').value = 2;
  document.getElementById('create-fraglimit').value = activeGameId === 'hldm' ? 0 : 25;
  document.getElementById('create-timelimit').value = 0;
  document.getElementById('create-flaglimit').value = 5;
  document.getElementById('create-gravity').value = 800;
  document.getElementById('create-startmoney').value = 800;

  updateCreateMapPreview();
  document.getElementById('modal-create').classList.remove('hidden');
}

function updateCreateMapPreview() {
  if (!activeGameId) return;
  const g = catalog[activeGameId];
  const selectedMap = document.getElementById('create-map').value;
  const entry = g.maps.find(m => m.map === selectedMap) || g.maps[0];
  document.getElementById('create-map-img').src = entry.image;
  document.getElementById('create-map-label').textContent = entry.map;
}

async function confirmCreateServer() {
  if (!activeGameId) return;
  const L = t();
  const btn = document.getElementById('btn-confirm-create');
  btn.disabled = true;
  btn.textContent = L.starting;

  try {
    const gametypeVal = Number(document.getElementById('create-gametype').value || 0);
    const backgroundOnly = document.getElementById('create-background-only').checked;
    const res = await window.retroApi.createGame({
      gameId: activeGameId,
      name: document.getElementById('create-name').value.trim(),
      map: document.getElementById('create-map').value,
      gametype: gametypeVal,
      teamplay: activeGameId === 'hldm' ? gametypeVal : 0,
      maxPlayers: Number(document.getElementById('create-max-players').value || 16),
      botCount: Number(document.getElementById('create-bots').value || 0),
      botSkill: Number(document.getElementById('create-bot-skill').value || 2),
      fragLimit: Number(document.getElementById('create-fraglimit').value || 0),
      timeLimit: Number(document.getElementById('create-timelimit').value || 0),
      flagLimit: Number(document.getElementById('create-flaglimit').value || 5),
      gravity: Number(document.getElementById('create-gravity').value || 800),
      startMoney: Number(document.getElementById('create-startmoney').value || 800),
      welcomeMsg: document.getElementById('create-welcome').value.trim(),
      backgroundOnly
    });

    if (backgroundOnly) {
      if (res?.hosts) {
        selectedHostId = res.roomAlias || null;
        renderHostBanner(res.hosts);
      }
      window.retroSounds.playOpen();
      document.getElementById('modal-create').classList.add('hidden');
      showToast(L.toastBgHostStarted, 4500);
    } else {
      window.retroSounds.playJoin();
      window.retroMusic.setPausedForGame(true);
      document.getElementById('modal-create').classList.add('hidden');
      showToast(L.toastServerCreated);
    }
    setTimeout(() => refreshRooms(true), 2500);
  } catch (err) {
    window.retroSounds.playError();
    showToast(L.toastError(err.message), 5000);
  } finally {
    btn.disabled = false;
    btn.textContent = L.startServer;
  }
}

function updateCrosshairPreview() {
  const el = document.getElementById('opt-ch-preview');
  if (!el) return;
  const c = document.getElementById('opt-ch-color').value || '#39ff14';
  const st = document.getElementById('opt-ch-style').value || 'cross-dot';
  const sz = Math.min(36, Math.max(14, Number(document.getElementById('opt-ch-size').value || 24)));
  let svgBody = '';
  if (st === 'cross' || st === 'cross-dot') {
    svgBody += `<line x1="16" y1="4" x2="16" y2="11" stroke="${c}" stroke-width="2"/><line x1="16" y1="21" x2="16" y2="28" stroke="${c}" stroke-width="2"/><line x1="4" y1="16" x2="11" y2="16" stroke="${c}" stroke-width="2"/><line x1="21" y1="16" x2="28" y2="16" stroke="${c}" stroke-width="2"/>`;
  } else if (st === 'tight') {
    svgBody += `<line x1="16" y1="8" x2="16" y2="12.5" stroke="${c}" stroke-width="1.8"/><line x1="16" y1="19.5" x2="16" y2="24" stroke="${c}" stroke-width="1.8"/><line x1="8" y1="16" x2="12.5" y2="16" stroke="${c}" stroke-width="1.8"/><line x1="19.5" y1="16" x2="24" y2="16" stroke="${c}" stroke-width="1.8"/>`;
  } else if (st === 't-cross') {
    svgBody += `<line x1="16" y1="21" x2="16" y2="28" stroke="${c}" stroke-width="2"/><line x1="4" y1="16" x2="11" y2="16" stroke="${c}" stroke-width="2"/><line x1="21" y1="16" x2="28" y2="16" stroke="${c}" stroke-width="2"/>`;
  } else if (st === 'circle-dot') {
    svgBody += `<circle cx="16" cy="16" r="10" fill="none" stroke="${c}" stroke-width="1.8"/>`;
  }
  if (st === 'dot' || st === 'cross-dot' || st === 'circle-dot' || st === 't-cross') {
    svgBody += `<circle cx="16" cy="16" r="1.8" fill="${c}"/>`;
  }
  el.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" viewBox="0 0 32 32">${svgBody}</svg>`;
}

let activeHostsList = [];
let selectedHostId = null;

function getSelectedHost() {
  return activeHostsList.find(h => h.id === selectedHostId) || activeHostsList[0] || null;
}

function renderHostBanner(list) {
  activeHostsList = Array.isArray(list) ? list : (list ? [list] : []);
  const el = document.getElementById('host-banner');
  const sel = document.getElementById('host-banner-select');
  if (!el || !sel) return;
  if (!activeHostsList.length) {
    selectedHostId = null;
    el.classList.add('hidden');
    return;
  }
  if (!selectedHostId || !activeHostsList.some(h => h.id === selectedHostId)) {
    selectedHostId = activeHostsList[0].id;
  }
  document.getElementById('host-banner-text').textContent = `${t().hostBannerPrefix} (${activeHostsList.length})`;
  sel.innerHTML = '';
  for (const h of activeHostsList) {
    const opt = document.createElement('option');
    opt.value = h.id;
    const gName = catalog?.[h.gameId]?.shortName || h.gameId.toUpperCase();
    opt.textContent = `${gName} — ${h.name} [${h.map}]`;
    if (h.id === selectedHostId) opt.selected = true;
    sel.appendChild(opt);
  }
  el.classList.remove('hidden');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init();
