(function () {
  var LD = window.LD;
  if (LD.failed) return;

  // Multiplayer via PeerJS (public broker). Modes: race | score | coop
  LD.multi = {
    active: false,
    role: null,       // 'host' | 'guest'
    mode: 'race',     // 'race' | 'score' | 'coop'
    room: null,
    peer: null,
    conn: null,
    peers: {},
    players: {},
    status: 'idle',
    lastError: null
  };
  var M = LD.multi;

  function setStatus(s, err) {
    M.status = s;
    if (err) M.lastError = err;
    if (LD.onMultiStatus) LD.onMultiStatus(s, err);
  }

  function ensurePeer(cb, preferredId) {
    if (M.peer && !M.peer.destroyed) { cb(M.peer); return; }
    if (typeof Peer === 'undefined') {
      setStatus('error', 'Multiplayer library not loaded (check internet)');
      cb(null);
      return;
    }
    var id = preferredId || ('LD' + (LD.progress && LD.progress.friendCode ? LD.progress.friendCode : Math.random().toString(36).slice(2, 8).toUpperCase()));
    var peer = new Peer(id, { debug: 0 });
    M.peer = peer;
    peer.on('open', function () { cb(peer); });
    peer.on('error', function (e) {
      // Retry with random id if taken
      if (e && e.type === 'unavailable-id') {
        try { peer.destroy(); } catch (err) {}
        M.peer = null;
        ensurePeer(cb, 'LD' + Math.random().toString(36).slice(2, 10).toUpperCase());
        return;
      }
      setStatus('error', (e && e.type) || 'peer error');
    });
    peer.on('connection', function (conn) { wireConn(conn, true); });
  }

  function wireConn(conn, asHost) {
    M.conn = conn;
    conn.on('open', function () {
      M.active = true;
      M.role = asHost ? 'host' : 'guest';
      setStatus('connected');
      // Introduce ourselves
      send({ t: 'hello', name: LD.progress.name, code: LD.progress.friendCode, mode: M.mode });
      if (asHost) send({ t: 'room', room: M.room, mode: M.mode });
    });
    conn.on('data', function (msg) { onMsg(msg, conn); });
    conn.on('close', function () {
      M.active = false;
      setStatus('disconnected');
    });
  }

  function send(msg) {
    try {
      if (M.conn && M.conn.open) M.conn.send(msg);
    } catch (e) {}
  }

  function onMsg(msg) {
    if (!msg || !msg.t) return;
    if (msg.t === 'hello') {
      M.players[msg.code || 'guest'] = { name: msg.name || 'Guest', score: 0, dist: 0 };
      if (LD.onMultiPlayers) LD.onMultiPlayers(M.players);
    } else if (msg.t === 'room') {
      M.room = msg.room;
      M.mode = msg.mode || M.mode;
    } else if (msg.t === 'sync') {
      M.players[msg.code || 'p'] = {
        name: msg.name, score: msg.score || 0, dist: msg.dist || 0,
        bosses: msg.bosses || 0, hp: msg.hp, state: msg.state
      };
      if (LD.onMultiPlayers) LD.onMultiPlayers(M.players);
      if (M.mode === 'coop' && msg.bossHp != null && LD.onMultiBossHp) LD.onMultiBossHp(msg.bossHp);
    } else if (msg.t === 'start') {
      if (LD.onMultiStart) LD.onMultiStart(msg);
    } else if (msg.t === 'chat') {
      if (LD.ui && LD.ui.toast) LD.ui.toast((msg.name || '?') + ': ' + msg.text, true);
    } else if (msg.t === 'score') {
      // Async score challenge result
      M.players[msg.code || 'p'] = { name: msg.name, score: msg.score, dist: msg.dist };
      if (LD.onMultiPlayers) LD.onMultiPlayers(M.players);
    }
  }

  function makeRoomCode() {
    var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    for (var i = 0; i < 4; i++) out += s[(Math.random() * s.length) | 0];
    return out;
  }

  LD.multiCreate = function (mode) {
    M.mode = mode || 'race';
    M.room = makeRoomCode();
    M.players = {};
    setStatus('creating');
    // Host peer id = LDR + room code so friends can join with the short code
    var hostId = 'LDR' + M.room;
    // Destroy previous peer if any so we can bind the room id
    try { if (M.peer) M.peer.destroy(); } catch (e) {}
    M.peer = null;
    ensurePeer(function (peer) {
      if (!peer) return;
      M.role = 'host';
      M.players[LD.progress.friendCode] = { name: LD.progress.name, score: 0, dist: 0, me: true };
      setStatus('waiting');
      if (LD.onMultiPlayers) LD.onMultiPlayers(M.players);
    }, hostId);
    return M.room;
  };

  LD.multiJoin = function (roomCode) {
    roomCode = (roomCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (roomCode.length < 4) { setStatus('error', 'Enter a 4+ letter room code'); return; }
    M.room = roomCode;
    setStatus('joining');
    ensurePeer(function (peer) {
      if (!peer) return;
      var hostId = roomCode.indexOf('LDR') === 0 ? roomCode : 'LDR' + roomCode;
      var conn = peer.connect(hostId, { reliable: true });
      wireConn(conn, false);
      M.role = 'guest';
    });
  };

  // Host starts the shared run
  LD.multiStart = function () {
    if (M.role !== 'host') return;
    send({ t: 'start', mode: M.mode, seed: (Math.random() * 1e9) | 0, track: LD.trackIndex, room: M.room });
    if (LD.onMultiStart) LD.onMultiStart({ mode: M.mode, seed: Date.now() });
  };

  LD.multiSync = function (payload) {
    if (!M.active) return;
    send({
      t: 'sync',
      code: LD.progress.friendCode,
      name: LD.progress.name,
      score: payload.score || 0,
      dist: payload.dist || 0,
      bosses: payload.bosses || 0,
      hp: payload.hp,
      bossHp: payload.bossHp,
      state: payload.state
    });
  };

  LD.multiSendScore = function (run) {
    send({ t: 'score', code: LD.progress.friendCode, name: LD.progress.name, score: run.score, dist: run.dist, coins: run.coins });
  };

  LD.multiLeave = function () {
    try { if (M.conn) M.conn.close(); } catch (e) {}
    try { if (M.peer) M.peer.destroy(); } catch (e) {}
    M.peer = null; M.conn = null; M.active = false; M.role = null;
    setStatus('idle');
  };

  // Local-only score challenge board (share code with friends offline)
  LD.scoreChallenge = {
    create: function () {
      var code = makeRoomCode();
      var board = { code: code, mode: 'score', entries: [], created: Date.now() };
      LD.store.set('challenge-' + code, board);
      LD.store.set('challenge-active', code);
      return board;
    },
    join: function (code) {
      code = (code || '').toUpperCase();
      var board = LD.store.get('challenge-' + code, null);
      if (!board) {
        board = { code: code, mode: 'score', entries: [], created: Date.now() };
        LD.store.set('challenge-' + code, board);
      }
      LD.store.set('challenge-active', code);
      return board;
    },
    submit: function (run) {
      var code = LD.store.get('challenge-active', null);
      if (!code) return null;
      var board = LD.store.get('challenge-' + code, { code: code, entries: [] });
      board.entries = board.entries || [];
      board.entries.push({
        name: LD.progress.name,
        code: LD.progress.friendCode,
        score: run.score,
        dist: Math.floor(run.dist),
        coins: run.coins,
        at: Date.now()
      });
      board.entries.sort(function (a, b) { return b.score - a.score; });
      board.entries = board.entries.slice(0, 20);
      LD.store.set('challenge-' + code, board);
      return board;
    },
    board: function (code) {
      code = code || LD.store.get('challenge-active', null);
      return code ? LD.store.get('challenge-' + code, null) : null;
    }
  };
})();
