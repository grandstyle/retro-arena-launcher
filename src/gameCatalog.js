// Shared game catalog and exact DOS.Zone URL / payload builders

const GAME_CATALOG = {
  hldm: {
    id: 'hldm',
    name: 'Half-Life Deathmatch',
    shortName: 'HALF-LIFE DM',
    tagline: 'Black Mesa Research Facility // Classic Arena',
    year: '1998',
    theme: 'hldm',
    icon: 'assets/hldm.png',
    defaultSkin: 'gordon',
    skins: [
      { id: 'gordon', name: 'Gordon', image: 'https://cdn.dos.zone/hldm/skinshots/gordon.png' },
      { id: 'barney', name: 'Barney', image: 'https://cdn.dos.zone/hldm/skinshots/barney.png' },
      { id: 'gina', name: 'Gina', image: 'https://cdn.dos.zone/hldm/skinshots/gina.png' },
      { id: 'gman', name: 'G-Man', image: 'https://cdn.dos.zone/hldm/skinshots/gman.png' },
      { id: 'helmet', name: 'Helmet', image: 'https://cdn.dos.zone/hldm/skinshots/helmet.png' },
      { id: 'hgrunt', name: 'H-Grunt', image: 'https://cdn.dos.zone/hldm/skinshots/hgrunt.png' },
      { id: 'recon', name: 'Recon', image: 'https://cdn.dos.zone/hldm/skinshots/recon.png' },
      { id: 'robo', name: 'Robo', image: 'https://cdn.dos.zone/hldm/skinshots/robo.png' },
      { id: 'scientist', name: 'Scientist', image: 'https://cdn.dos.zone/hldm/skinshots/scientist.png' },
      { id: 'zombie', name: 'Zombie', image: 'https://cdn.dos.zone/hldm/skinshots/zombie.png' }
    ],
    maps: [
      { map: 'crossfire', image: 'https://cdn.dos.zone/hldm/levelshots/crossfire.jpg' },
      { map: 'boot_camp', image: 'https://cdn.dos.zone/hldm/levelshots/boot_camp.jpg' },
      { map: 'bounce', image: 'https://cdn.dos.zone/hldm/levelshots/bounce.jpg' },
      { map: 'datacore', image: 'https://cdn.dos.zone/hldm/levelshots/datacore.jpg' },
      { map: 'frenzy', image: 'https://cdn.dos.zone/hldm/levelshots/frenzy.jpg' },
      { map: 'gasworks', image: 'https://cdn.dos.zone/hldm/levelshots/gasworks.jpg' },
      { map: 'killbox', image: 'https://cdn.dos.zone/hldm/levelshots/killbox.jpg' },
      { map: 'lambda_bunker', image: 'https://cdn.dos.zone/hldm/levelshots/lambda_bunker.jpg' },
      { map: 'pool_party', image: 'https://cdn.dos.zone/hldm/levelshots/pool_party.jpg' },
      { map: 'rapidcore', image: 'https://cdn.dos.zone/hldm/levelshots/rapidcore.jpg' },
      { map: 'snark_pit', image: 'https://cdn.dos.zone/hldm/levelshots/snark_pit.jpg' },
      { map: 'stalkyard', image: 'https://cdn.dos.zone/hldm/levelshots/stalkyard.jpg' },
      { map: 'subtransit', image: 'https://cdn.dos.zone/hldm/levelshots/subtransit.jpg' },
      { map: 'undertow', image: 'https://cdn.dos.zone/hldm/levelshots/undertow.jpg' },
      { map: 'xbounce2', image: 'https://cdn.dos.zone/hldm/levelshots/xbounce2.jpg' }
    ],
    gametypes: [
      { id: 0, name: 'Deathmatch (FFA)' },
      { id: 1, name: 'Team Deathmatch' }
    ]
  },

  q2: {
    id: 'q2',
    name: 'Quake II',
    shortName: 'QUAKE II',
    tagline: 'Stroggos Orbit // Classic Q2PRO Arena',
    year: '1997',
    theme: 'q2',
    icon: 'assets/q2.png',
    defaultSkin: '',
    skins: [],
    maps: [
      { map: 'q2dm1', image: 'https://cdn.dos.zone/q2/levelshots/q2dm1.jpg' },
      { map: 'q2dm2', image: 'https://cdn.dos.zone/q2/levelshots/q2dm2.jpg' },
      { map: 'q2dm3', image: 'https://cdn.dos.zone/q2/levelshots/q2dm3.jpg' },
      { map: 'q2dm4', image: 'https://cdn.dos.zone/q2/levelshots/q2dm4.jpg' },
      { map: 'q2dm5', image: 'https://cdn.dos.zone/q2/levelshots/q2dm5.jpg' },
      { map: 'q2dm6', image: 'https://cdn.dos.zone/q2/levelshots/q2dm6.jpg' },
      { map: 'q2dm7', image: 'https://cdn.dos.zone/q2/levelshots/q2dm7.jpg' },
      { map: 'q2dm8', image: 'https://cdn.dos.zone/q2/levelshots/q2dm8.jpg' },
      { map: 'aerowalk', image: 'https://cdn.dos.zone/q2/levelshots/v18/aerowalk.jpg' },
      { map: 'bloodrun', image: 'https://cdn.dos.zone/q2/levelshots/v18/bloodrun.jpg' }
    ],
    gametypes: [
      { id: 0, name: 'Free For All (FFA)' },
      { id: 1, name: '1v1 Duel' },
      { id: 3, name: 'Team Deathmatch (TDM)' },
      { id: 4, name: 'Capture The Flag (CTF)' }
    ]
  },

  q3: {
    id: 'q3',
    name: 'Quake III Arena',
    shortName: 'QUAKE III ARENA',
    tagline: 'Arena Eternal // Fast-Paced Fragfest',
    year: '1999',
    theme: 'q3',
    icon: 'assets/q3.png',
    defaultSkin: 'sarge',
    skins: [
      { id: 'sarge', name: 'Sarge', image: 'https://cdn.dos.zone/q3/skinshots/sarge.jpg' },
      { id: 'anarki', name: 'Anarki', image: 'https://cdn.dos.zone/q3/skinshots/anarki.jpg' },
      { id: 'biker', name: 'Biker', image: 'https://cdn.dos.zone/q3/skinshots/biker.jpg' },
      { id: 'bitterman', name: 'Bitterman', image: 'https://cdn.dos.zone/q3/skinshots/bitterman.jpg' },
      { id: 'bones', name: 'Bones', image: 'https://cdn.dos.zone/q3/skinshots/bones.jpg' },
      { id: 'crash', name: 'Crash', image: 'https://cdn.dos.zone/q3/skinshots/crash.jpg' },
      { id: 'doom', name: 'Doom', image: 'https://cdn.dos.zone/q3/skinshots/doom.jpg' },
      { id: 'grunt', name: 'Grunt', image: 'https://cdn.dos.zone/q3/skinshots/grunt.jpg' },
      { id: 'hunter', name: 'Hunter', image: 'https://cdn.dos.zone/q3/skinshots/hunter.jpg' },
      { id: 'keel', name: 'Keel', image: 'https://cdn.dos.zone/q3/skinshots/keel.jpg' },
      { id: 'klesk', name: 'Klesk', image: 'https://cdn.dos.zone/q3/skinshots/klesk.jpg' },
      { id: 'lucy', name: 'Lucy', image: 'https://cdn.dos.zone/q3/skinshots/lucy.jpg' },
      { id: 'major', name: 'Major', image: 'https://cdn.dos.zone/q3/skinshots/major.jpg' },
      { id: 'mynx', name: 'Mynx', image: 'https://cdn.dos.zone/q3/skinshots/mynx.jpg' },
      { id: 'orbb', name: 'Orbb', image: 'https://cdn.dos.zone/q3/skinshots/orbb.jpg' },
      { id: 'ranger', name: 'Ranger', image: 'https://cdn.dos.zone/q3/skinshots/ranger.jpg' },
      { id: 'razor', name: 'Razor', image: 'https://cdn.dos.zone/q3/skinshots/razor.jpg' },
      { id: 'slash', name: 'Slash', image: 'https://cdn.dos.zone/q3/skinshots/slash.jpg' },
      { id: 'sorlag', name: 'Sorlag', image: 'https://cdn.dos.zone/q3/skinshots/sorlag.jpg' },
      { id: 'tankjr', name: 'TankJr', image: 'https://cdn.dos.zone/q3/skinshots/tankjr.jpg' },
      { id: 'uriel', name: 'Uriel', image: 'https://cdn.dos.zone/q3/skinshots/uriel.jpg' },
      { id: 'visor', name: 'Visor', image: 'https://cdn.dos.zone/q3/skinshots/visor.jpg' },
      { id: 'xaero', name: 'Xaero', image: 'https://cdn.dos.zone/q3/skinshots/xaero.jpg' }
    ],
    maps: [
      { map: 'q3dm17', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/Q3DM17.jpg' },
      { map: 'q3dm6', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/Q3DM6.jpg' },
      { map: 'q3dm7', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/Q3DM7.jpg' },
      { map: 'q3dm1', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/Q3DM1.jpg' },
      { map: 'q3tourney2', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/Q3TOURNEY2.jpg' },
      { map: 'crossfire', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/crossfire.jpg' },
      { map: 'facingworlds', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/facingworlds.jpg' },
      { map: 'q2dm1', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/q2dm1.jpg' },
      { map: 'simple-ctf1', image: 'https://br.cdn.dos.zone/q3/v1/levelshots/simple-ctf1.jpg' },
      { map: '13vast', image: 'https://br.cdn.dos.zone/q3/data_v3/levelshots/13vast.jpg' }
    ],
    gametypes: [
      { id: 0, name: 'Free For All (FFA)' },
      { id: 1, name: 'Tournament (1v1 Duel)' },
      { id: 3, name: 'Team Deathmatch (TDM)' },
      { id: 4, name: 'Capture The Flag (CTF)' }
    ]
  },

  ut: {
    id: 'ut',
    name: "Unreal Tournament '99",
    shortName: "UNREAL TOURNAMENT '99",
    tagline: 'Liandri Grand Tournament // GOTY Edition',
    year: '1999',
    theme: 'ut',
    icon: 'assets/ut99.png',
    defaultSkin: 'othello',
    skins: [
      { id: 'othello', name: 'Othello', image: 'https://cdn.dos.zone/ut/skinshots/othello.jpg' },
      { id: 'athena', name: 'Athena', image: 'https://cdn.dos.zone/ut/skinshots/athena.jpg' },
      { id: 'arkon', name: 'Arkon', image: 'https://cdn.dos.zone/ut/skinshots/arkon.jpg' },
      { id: 'fury', name: 'Fury', image: 'https://cdn.dos.zone/ut/skinshots/fury.jpg' },
      { id: 'drake', name: 'Drake', image: 'https://cdn.dos.zone/ut/skinshots/drake.jpg' },
      { id: 'brock', name: 'Brock', image: 'https://cdn.dos.zone/ut/skinshots/brock.jpg' },
      { id: 'azure', name: 'Azure', image: 'https://cdn.dos.zone/ut/skinshots/azure.jpg' },
      { id: 'vector', name: 'Vector', image: 'https://cdn.dos.zone/ut/skinshots/vector.jpg' },
      { id: 'isis', name: 'Isis', image: 'https://cdn.dos.zone/ut/skinshots/isis.jpg' },
      { id: 'rylisa', name: 'Rylisa', image: 'https://cdn.dos.zone/ut/skinshots/rylisa.jpg' }
    ],
    maps: [
      { map: 'DM-Deck16][', image: 'https://cdn.dos.zone/ut/levelshots/DM-Deck16%5D%5B.webp' },
      { map: 'CTF-Face', image: 'https://cdn.dos.zone/ut/levelshots/CTF-Face.webp' },
      { map: 'CTF-Face-SE', image: 'https://cdn.dos.zone/ut/levelshots/CTF-Face-SE.webp' },
      { map: 'DM-Morpheus', image: 'https://cdn.dos.zone/ut/levelshots/DM-Morpheus.webp' },
      { map: 'DM-Curse][', image: 'https://cdn.dos.zone/ut/levelshots/DM-Curse%5D%5B.webp' },
      { map: 'DM-HyperBlast', image: 'https://cdn.dos.zone/ut/levelshots/DM-HyperBlast.webp' },
      { map: 'DM-Phobos', image: 'https://cdn.dos.zone/ut/levelshots/DM-Phobos.webp' },
      { map: 'DM-Liandri', image: 'https://cdn.dos.zone/ut/levelshots/DM-Liandri.webp' },
      { map: 'DM-Turbine', image: 'https://cdn.dos.zone/ut/levelshots/DM-Turbine.webp' },
      { map: 'CTF-LavaGiant', image: 'https://cdn.dos.zone/ut/levelshots/CTF-LavaGiant.webp' },
      { map: 'CTF-Command', image: 'https://cdn.dos.zone/ut/levelshots/CTF-Command.webp' },
      { map: 'CTF-Coret', image: 'https://cdn.dos.zone/ut/levelshots/CTF-Coret.webp' }
    ],
    gametypes: [
      { id: 0, name: 'Deathmatch / Map Default' },
      { id: 1, name: '1v1 Duel' }
    ]
  },

  cs16: {
    id: 'cs16',
    name: 'Counter-Strike 1.6',
    shortName: 'COUNTER-STRIKE 1.6',
    tagline: 'Tactical Team Shooter // Classic 1.6',
    year: '2000',
    theme: 'cs16',
    icon: 'assets/cs16.png',
    defaultSkin: '',
    skins: [],
    maps: [
      { map: 'de_dust2', image: 'https://cdn.dos.zone/cstrike/levelshots/de_dust2.jpg' },
      { map: 'de_dust2_2x2', image: 'https://cdn.dos.zone/cstrike/levelshots/de_dust2_2x2.jpg' },
      { map: 'de_dust', image: 'https://cdn.dos.zone/cstrike/levelshots/de_dust.jpg' },
      { map: 'de_inferno', image: 'https://cdn.dos.zone/cstrike/levelshots/de_inferno.jpg' },
      { map: 'de_nuke', image: 'https://cdn.dos.zone/cstrike/levelshots/de_nuke.jpg' },
      { map: 'de_aztec', image: 'https://cdn.dos.zone/cstrike/levelshots/de_aztec.jpg' },
      { map: 'de_train', image: 'https://cdn.dos.zone/cstrike/levelshots/de_train.jpg' },
      { map: 'de_cbble', image: 'https://cdn.dos.zone/cstrike/levelshots/de_cbble.jpg' },
      { map: 'de_chateau', image: 'https://cdn.dos.zone/cstrike/levelshots/de_chateau.jpg' },
      { map: 'de_piranesi', image: 'https://cdn.dos.zone/cstrike/levelshots/de_piranesi.jpg' },
      { map: 'cs_italy', image: 'https://cdn.dos.zone/cstrike/levelshots/cs_italy.jpg' },
      { map: 'cs_office', image: 'https://cdn.dos.zone/cstrike/levelshots/cs_office.jpg' },
      { map: 'cs_assault', image: 'https://cdn.dos.zone/cstrike/levelshots/cs_assault.jpg' },
      { map: 'cs_militia', image: 'https://cdn.dos.zone/cstrike/levelshots/cs_militia.jpg' },
      { map: 'cs_estate', image: 'https://cdn.dos.zone/cstrike/levelshots/cs_estate.jpg' },
      { map: 'cs_747', image: 'https://cdn.dos.zone/cstrike/levelshots/cs_747.jpg' },
      { map: 'fy_pool_day', image: 'https://cdn.dos.zone/cstrike/levelshots/fy_pool_day.jpg' },
      { map: 'fy_snow', image: 'https://cdn.dos.zone/cstrike/levelshots/fy_snow.jpg' },
      { map: 'awp_india', image: 'https://cdn.dos.zone/cstrike/levelshots/awp_india.jpg' },
      { map: 'aim_map', image: 'https://cdn.dos.zone/cstrike/levelshots/aim_map.jpg' },
      { map: 'aim_headshot', image: 'https://cdn.dos.zone/cstrike/levelshots/aim_headshot.jpg' },
      { map: 'aim_towertop', image: 'https://cdn.dos.zone/cstrike/levelshots/aim_towertop.jpg' }
    ],
    gametypes: [
      { id: 0, name: 'Classic Bomb / Hostage' }
    ]
  }
};

function detectGameIdFromRoom(roomName) {
  if (!roomName || typeof roomName !== 'string') return null;
  if (roomName.startsWith('room.hldm.') || roomName.startsWith('room.hldmded.')) return 'hldm';
  if (roomName.startsWith('room.cs16.') || roomName.startsWith('room.cs16ded.')) return 'cs16';
  if (roomName.startsWith('room.q2.') || roomName.startsWith('room.q2ded.') || roomName.startsWith('room.q2portal.')) return 'q2';
  if (roomName.startsWith('room.q3.') || roomName.startsWith('room.q3ded.')) return 'q3';
  if (roomName.startsWith('room.ut.')) return 'ut';
  return null;
}

function getLevelshotUrl(gameId, room) {
  const cs = room.createSettings || {};
  if (cs.level && cs.level.image) return cs.level.image;
  if (cs.levelshot && cs.levelshot.startsWith('http')) return cs.levelshot;
  if (cs.image && cs.image.startsWith('http')) return cs.image;

  const map = cs.currentMap || cs.map || '';
  if (!map) return GAME_CATALOG[gameId].icon;

  if (gameId === 'hldm') {
    return `https://cdn.dos.zone/hldm/levelshots/${encodeURIComponent(map)}.jpg`;
  }
  if (gameId === 'cs16') {
    return `https://cdn.dos.zone/cstrike/levelshots/${encodeURIComponent(map)}.jpg`;
  }
  if (gameId === 'ut') {
    const cleanMap = map.replace(/\.unr$/i, '');
    return `https://cdn.dos.zone/ut/levelshots/${encodeURIComponent(cleanMap)}.webp`;
  }
  if (gameId === 'q2') {
    const found = GAME_CATALOG.q2.maps.find(m => m.map.toLowerCase() === map.toLowerCase());
    if (found) return found.image;
    return `https://cdn.dos.zone/q2/levelshots/${encodeURIComponent(map)}.jpg`;
  }
  if (gameId === 'q3') {
    const found = GAME_CATALOG.q3.maps.find(m => m.map.toLowerCase() === map.toLowerCase());
    if (found) return found.image;
    return `https://br.cdn.dos.zone/q3/v1/levelshots/${encodeURIComponent(map)}.jpg`;
  }
  return GAME_CATALOG[gameId].icon;
}

function getGameModeLabel(gameId, room) {
  const cs = room.createSettings || {};
  if (gameId === 'q2') {
    if (cs.q2 && cs.q2.mode) return String(cs.q2.mode).toUpperCase();
    if (cs.q2Portal?.target?.mode) return String(cs.q2Portal.target.mode).toUpperCase();
    const gt = Number(cs.gametype ?? 0);
    if (gt === 1) return 'DUEL';
    if (gt === 3) return 'TDM';
    if (gt === 4) return 'CTF';
    return 'FFA';
  }
  if (gameId === 'q3') {
    if (cs.mod === 'cpma') return 'CPMA';
    if (cs.mod === 'osp') return 'OSP';
    const gt = Number(cs.gametype ?? 0);
    if (gt === 1) return 'DUEL';
    if (gt === 3) return 'TDM';
    if (gt === 4) return 'CTF';
    return 'FFA';
  }
  if (gameId === 'hldm') {
    return Number(cs.teamplay) === 1 ? 'TDM' : 'DM';
  }
  if (gameId === 'cs16') {
    return 'CLASSIC';
  }
  if (gameId === 'ut') {
    const map = (cs.map || '').toUpperCase();
    if (map.startsWith('CTF-')) return 'CTF';
    if (map.startsWith('DOM-')) return 'DOM';
    if (map.startsWith('AS-')) return 'ASSAULT';
    return 'DM';
  }
  return 'MP';
}

function appendSeed(rawUrl, myPeerId) {
  const u = new URL(rawUrl);
  if (myPeerId) u.searchParams.set('seed', String(myPeerId));
  return u.toString();
}

function buildGameUrl(gameId, room, opts) {
  const username = (opts.username || 'Player').trim() || 'Player';
  const skin = opts.skin || '';
  const ordered = !!opts.ordered;
  const myPeerId = opts.myPeerId;
  const cs = room.createSettings || {};
  const isOwner = Boolean(room.owner && myPeerId && Number(room.owner) === Number(myPeerId));
  const isDedicated = Number(room.owner) === 0;

  if (gameId === 'cs16') {
    if (isDedicated || (cs.addr && cs.port)) {
      return appendSeed(
        `https://dos.zone/hldm/h-v37/index.html?gamename=cstrike&username=${encodeURIComponent(username)}&server=${encodeURIComponent(`${cs.addr}:${cs.port}`)}`,
        myPeerId
      );
    }
    const lookup = `cs16.${room.owner}`;
    const mapName = (cs.level && cs.level.map) || cs.map || 'de_dust2';
    const gametype = cs.gametype ?? 1;
    const timelimit = cs.timeLimit ?? 0;
    const maxPlayers = Math.max(Math.min(cs.maxPlayers ?? 16, gametype === 1 ? 2 : 16), 2);
    const bots = isOwner ? Math.max(0, Math.min(cs.botCount ?? 0, 16)) : 0;
    const botSkill = cs.botSkill ?? 2;
    const teamplay = cs.teamplay ?? 0;
    const ver = cs.xashVersion || 37;
    return appendSeed(
      `https://dos.zone/hldm/h-v${ver}/index.html?gamename=cstrike${isOwner ? `&alias=${encodeURIComponent(lookup)}` : `&connectTo=${encodeURIComponent(lookup)}`}&map=${encodeURIComponent(mapName)}&gametype=${gametype}&timelimit=${timelimit}&username=${encodeURIComponent(username)}&ordered=${ordered}&maxplayers=${bots > 0 ? 32 : maxPlayers}&teamplay=${teamplay}&bots=${bots}&botSkill=${botSkill}&skin=${encodeURIComponent(skin)}`,
      myPeerId
    );
  }

  if (gameId === 'hldm') {
    if (cs.addr && cs.port) {
      return appendSeed(
        `https://dos.zone/hldm/h-v37/index.html?gamename=valve&username=${encodeURIComponent(username)}&server=${encodeURIComponent(`${cs.addr}:${cs.port}`)}&skin=${encodeURIComponent(skin)}`,
        myPeerId
      );
    }
    if (isDedicated && cs.hostname && cs.port) {
      const wildcard = cs.map === '*';
      return appendSeed(
        `https://dos.zone/hldm/client-1.1.2.2-36/index.html?name=${encodeURIComponent(username)}${wildcard ? '' : `&hostname=${encodeURIComponent(cs.hostname)}`}&port=${cs.port}`,
        myPeerId
      );
    }
    const lookup = `hldmnext.${room.owner}`;
    const mapName = (cs.level && cs.level.map) || cs.map || 'crossfire';
    const gametype = cs.gametype ?? 1;
    const timelimit = cs.timeLimit ?? 0;
    const maxPlayers = Math.max(Math.min(cs.maxPlayers ?? 16, 16), 2);
    const bots = isOwner ? Math.max(0, Math.min(cs.botCount ?? 0, 16)) : 0;
    const botSkill = cs.botSkill ?? 2;
    const teamplay = cs.teamplay ?? 0;
    const ver = cs.xashVersion || 37;
    return appendSeed(
      `https://dos.zone/hldm/h-v${ver}/index.html?gamename=valve${isOwner ? `&alias=${encodeURIComponent(lookup)}` : `&connectTo=${encodeURIComponent(lookup)}`}&map=${encodeURIComponent(mapName)}&gametype=${gametype}&timelimit=${timelimit}&username=${encodeURIComponent(username)}&ordered=${ordered}&maxplayers=${bots > 0 ? 32 : maxPlayers}&teamplay=${teamplay}&bots=${bots}&botSkill=${botSkill}&skin=${encodeURIComponent(skin)}`,
      myPeerId
    );
  }

  if (gameId === 'q2') {
    const Q2_BASE = 'https://dos.zone/q2/client-v25/q2pro/0f5a9cdd17d376713634cee3225181d81d10aedb';
    if (isDedicated && cs.q2 && cs.q2.target) {
      const target = cs.q2.target;
      const mode = cs.q2.mode || 'ffa';
      const url = new URL(`${Q2_BASE}/${target}/quake2.html`);
      url.searchParams.set('multiplayer', '');
      url.searchParams.set('target', target);
      url.searchParams.set('mode', mode);
      url.searchParams.set('role', 'client');
      url.searchParams.set('server', room.room);
      url.searchParams.set('username', username);
      url.searchParams.set('ordered', String(ordered));
      url.searchParams.set('q2proNetworkRuntime', '1');
      return appendSeed(url.toString(), myPeerId);
    }
    if (isDedicated && cs.q2Portal) {
      const portal = cs.q2Portal;
      const isTdmX = portal.clientProfile === 'q2pro-portal-opentdm-x';
      const base = isTdmX
        ? 'https://dos.zone/q2/client-v25/q2pro/569d99a209f7ac3018e8949b8f0d8cd37bc272c6/q2pro-portal-opentdm-x'
        : `${Q2_BASE}/portal`;
      const url = new URL(`${base}/quake2.html`);
      url.searchParams.set('multiplayer', '');
      url.searchParams.set('target', portal.target?.mod || 'openffa');
      url.searchParams.set('mode', portal.target?.mode || 'ffa');
      url.searchParams.set('role', 'client');
      url.searchParams.set('server', room.room);
      url.searchParams.set('serverKind', 'portal');
      url.searchParams.set('username', username);
      url.searchParams.set('ordered', 'false');
      url.searchParams.set('q2proNetworkRuntime', '1');
      return appendSeed(url.toString(), myPeerId);
    }
    const serverAddr = isDedicated ? room.room : `q2.${room.owner}`;
    const mapName = cs.map || 'q2dm1';
    const gametype = Number(cs.gametype ?? 0);
    const fragLimit = Number(cs.fragLimit ?? 25);
    const timeLimit = Number(cs.timeLimit ?? 0);
    const maxPlayers = Math.max(Math.min(Number(cs.maxPlayers ?? 12), 20), 2);
    const bots = Math.min(Number(cs.botCount ?? 0), 16);
    const url = new URL(`${Q2_BASE}/zigock/quake2.html`);
    url.searchParams.set('multiplayer', '');
    url.searchParams.set('role', isOwner ? 'server' : 'client');
    url.searchParams.set('map', mapName);
    url.searchParams.set('server', serverAddr);
    if (gametype === 4) url.searchParams.set('ctf', '1');
    url.searchParams.set('gametype', String(gametype));
    url.searchParams.set('fraglimit', String(fragLimit));
    url.searchParams.set('timelimit', String(timeLimit));
    url.searchParams.set('username', username);
    url.searchParams.set('ordered', String(ordered));
    url.searchParams.set('maxplayers', String(maxPlayers));
    url.searchParams.set('bots', String(bots));
    return appendSeed(url.toString(), myPeerId);
  }

  if (gameId === 'q3') {
    const q3Version = Math.max(42, Number(cs.q3Version) || 42);
    const serverAddr = isDedicated ? room.room : `ioq3.${room.owner}`;
    const mapName = cs.currentMap || cs.map || 'Q3DM17';
    const gametype = cs.gametype ?? 0;

    if (cs.mod === 'osp') {
      const base = (Number(cs.q3Version) || 42) < 31
        ? `https://cdn.dos.zone/q3/v${cs.q3Version}/`
        : `https://dos.zone/ioq3/v${q3Version}/`;
      const url = new URL('osp/game.html', base);
      url.searchParams.set('multiplayer', '');
      url.searchParams.set('role', isOwner ? 'server' : 'client');
      url.searchParams.set('server', serverAddr);
      url.searchParams.set('username', username);
      url.searchParams.set('skin', skin);
      url.searchParams.set('ordered', String(ordered));
      if (isOwner) {
        url.searchParams.set('map', mapName);
        url.searchParams.set('gametype', String(gametype));
      }
      return appendSeed(url.toString(), myPeerId);
    }

    if (cs.mod === 'cpma') {
      const url = new URL('game.html', `https://dos.zone/cpma/v${q3Version}/`);
      url.searchParams.set('multiplayer', '');
      url.searchParams.set('role', isOwner ? 'server' : 'client');
      url.searchParams.set('server', serverAddr);
      url.searchParams.set('username', username);
      url.searchParams.set('skin', skin);
      url.searchParams.set('ordered', String(ordered));
      if (isOwner) {
        url.searchParams.set('map', mapName);
        url.searchParams.set('gametype', String(gametype));
      }
      return appendSeed(url.toString(), myPeerId);
    }

    const fragLimit = cs.fragLimit ?? 20;
    const timeLimit = cs.timeLimit ?? 0;
    const maxPlayers = Math.max(Math.min(cs.maxPlayers ?? 12, gametype === 1 ? 2 : 26), 2);
    const bots = Math.min(cs.botCount ?? 0, 18);
    const ver = (Number(cs.q3Version) === 37 && !cs.mod) ? 43 : q3Version;
    return appendSeed(
      `https://dos.zone/ioq3/v${ver}/game.html?multiplayer&role=${isOwner ? 'server' : 'client'}${isOwner ? `&botskill=${cs.botSkill ?? 2}` : ''}&map=${encodeURIComponent(mapName)}&server=${encodeURIComponent(serverAddr)}&gametype=${gametype}&fraglimit=${fragLimit}&timelimit=${timeLimit}&username=${encodeURIComponent(username)}&ordered=${ordered}&maxplayers=${maxPlayers}&bots=${bots}&skin=${encodeURIComponent(skin)}`,
      myPeerId
    );
  }

  if (gameId === 'ut') {
    const lookup = `ut99.${room.owner}`;
    const mapName = cs.map || 'DM-Deck16][';
    const fragLimit = cs.fragLimit ?? 20;
    const timeLimit = cs.timeLimit ?? 0;
    const maxPlayers = Math.max(Math.min(cs.maxPlayers ?? 16, cs.gametype === 1 ? 2 : 20), 2);
    const bots = Math.min(cs.botCount ?? 0, 18);
    const botSkill = Math.max(0, Math.min(cs.skill ?? 1, 4));
    const flagLimit = cs.flagLimit ?? 5;
    return appendSeed(
      `https://cdn.dos.zone/ut/v20/iframe.html?server=${isOwner ? '1' : '0'}&room=${encodeURIComponent(lookup)}&map=${encodeURIComponent(mapName)}&fraglimit=${fragLimit}&timelimit=${timeLimit}&username=${encodeURIComponent(username)}&maxplayers=${maxPlayers}&bots=${bots}&botskill=${botSkill}&flaglimit=${flagLimit}&ordered=${ordered}&skin=${encodeURIComponent(skin)}`,
      myPeerId
    );
  }

  throw new Error(`Unsupported gameId: ${gameId}`);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GAME_CATALOG,
    detectGameIdFromRoom,
    getLevelshotUrl,
    getGameModeLabel,
    buildGameUrl
  };
}
