(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, scene = LD.scene, M = LD.mats;

  LD.obstacles = []; LD.coins = []; LD.picks = [];
  var geoCache = {};
  function gbox(w, h, d, su, sv) {
    var k = [w, h, d, su, sv].join('_');
    return geoCache[k] || (geoCache[k] = LD.tileBox(w, h, d, su || 0.8, sv || 0.8));
  }
  function plain(w, h, d) { var k = 'p' + [w, h, d].join('_'); return geoCache[k] || (geoCache[k] = new T.BoxGeometry(w, h, d)); }
  function cast(o) { o.castShadow = true; o.receiveShadow = true; return o; }
  var spikeGeo = new T.ConeGeometry(0.16, 0.45, 4), discGeo = new T.CylinderGeometry(0.55, 0.55, 0.16, 18);
  var coinGeo = new T.CylinderGeometry(0.34, 0.34, 0.07, 20), rimGeo = new T.TorusGeometry(0.33, 0.04, 6, 20);
  var orbGeo = new T.SphereGeometry(0.46, 18, 12), ringGeo = new T.TorusGeometry(0.66, 0.04, 8, 28), beamGeo = new T.CylinderGeometry(0.28, 0.28, 7, 12, 1, true);
  var hornGeo = new T.ConeGeometry(0.22, 0.65, 8), headGeo = new T.SphereGeometry(0.78, 18, 14), eyeGeo = new T.SphereGeometry(0.12, 10, 8);

  // Unique scary boss characters (never reuses player heroes)
  LD.makeBossRig = function (variant) {
    var G = LD.rg, T0 = LD.toon, F = LD.flat, glow = LD.glow;
    var at = G.at, pv = G.pv, ell = G.ell, sph = G.sph, cone = G.cone, box = G.box, cyl = G.cyl, rot = G.rot;
    var HALF = Math.PI / 2;
    var r, eyeGlow, horns = [];

    if (variant === 'stalker') {
      // WRAITH — void hunter, many glowing eyes, jagged horns
      r = LD.buildRig({
        skin: 0x1a2438, head: 0x121a28, suit: 0x0d1520, limb: 0x152030,
        pants: 0x0a1018, boot: 0x25f4ee, hands: 0x1a3050, bulk: 1.05
      });
      eyeGlow = glow(0x7ef9ff, 2.8);
      // Cluster of eyes
      [[-0.16, 0.42], [0.16, 0.42], [0, 0.5], [-0.22, 0.3], [0.22, 0.3]].forEach(function (p) {
        r.head.add(at(ell(0.05, 0.07, 0.03, eyeGlow), p[0], p[1], -0.38));
        r.head.add(at(sph(0.018, F(0x041018), 6, 4), p[0], p[1], -0.4));
      });
      // Jagged crown horns
      [-0.28, -0.1, 0.1, 0.28].forEach(function (hx, i) {
        var h = at(cone(0.07 - i % 2 * 0.015, 0.38 + (i % 2) * 0.08, glow(0x25f4ee, 1.6), 5), hx, 0.78, 0.02);
        h.rotation.z = hx * 0.9; r.head.add(h); horns.push(h);
      });
      // Shoulder blades / void fins
      [-1, 1].forEach(function (s) {
        r.chest.add(at(rot(box(0.08, 0.35, 0.22, T0(0x0d1520)), 0, 0, s * 0.5), s * 0.38, 0.35, 0.08));
      });
      // Glowing chest core
      r.chest.add(at(sph(0.09, eyeGlow, 10, 8), 0, 0.22, -0.22));
      // Tattered cape flap
      var cape = at(box(0.55, 0.55, 0.06, T0(0x0a1018)), 0, -0.1, 0.2);
      r.back.add(cape);
      r.bossParts = { horns: horns, cape: cape, core: r.chest.children[r.chest.children.length - 1] };
      r.tick = function (t, mode) {
        horns.forEach(function (h, i) { h.rotation.x = Math.sin(t * 6 + i) * 0.12; });
        if (cape) cape.rotation.x = Math.sin(t * 5) * 0.15 - 0.2;
        if (r.bossParts.core) r.bossParts.core.scale.setScalar(0.9 + Math.sin(t * 8) * 0.15);
      };
    } else if (variant === 'weaver') {
      // CINDER — cracked magma beast, ember crown, lava cracks
      r = LD.buildRig({
        skin: 0x3a1c0c, head: 0x2a1408, suit: 0x4a220f, limb: 0x3a1c0c,
        pants: 0x2a1408, boot: 0xff6a00, hands: 0xff9f1c, bulk: 1.15
      });
      eyeGlow = glow(0xff9f1c, 2.6);
      // Angry slit eyes + mouth
      [-0.14, 0.14].forEach(function (ex) {
        r.head.add(at(ell(0.07, 0.03, 0.025, eyeGlow), ex, 0.4, -0.38));
      });
      r.head.add(at(ell(0.1, 0.035, 0.02, F(0x1a0800)), 0, 0.2, -0.4));
      // Ember crown spikes
      [-0.3, -0.15, 0, 0.15, 0.3].forEach(function (cx, i) {
        var sp = at(cone(0.08, 0.32 + Math.abs(cx) * 0.15, glow(0xff6a00, 2.0), 5), cx, 0.78, 0);
        r.head.add(sp); horns.push(sp);
      });
      // Lava cracks on torso
      r.torso.add(at(box(0.06, 0.35, 0.02, eyeGlow), -0.08, 0.05, -0.22));
      r.torso.add(at(box(0.05, 0.28, 0.02, eyeGlow), 0.1, 0.02, -0.22));
      // Shoulder magma plates
      [-1, 1].forEach(function (s) {
        r.chest.add(at(sph(0.14, T0(0x5a2a10), 8, 6), s * 0.36, 0.38, 0));
        r.chest.add(at(sph(0.07, eyeGlow, 8, 6), s * 0.36, 0.42, -0.08));
      });
      // Ember tail
      var tail = pv(0, -0.2, 0.15);
      tail.add(at(ell(0.1, 0.1, 0.28, T0(0x4a220f)), 0, 0, 0.2));
      var tip = at(cone(0.1, 0.28, glow(0xff6a00, 2.2), 5), 0, 0, 0.48);
      tip.rotation.x = HALF; tail.add(tip);
      r.back.add(tail);
      r.bossParts = { horns: horns, tail: tail, tip: tip };
      r.tick = function (t, mode) {
        horns.forEach(function (h, i) { h.scale.y = 1 + Math.sin(t * 7 + i * 0.8) * 0.12; });
        if (tail) { tail.rotation.y = Math.sin(t * 6) * 0.35; tail.rotation.x = -0.3 + Math.sin(t * 5) * 0.1; }
        if (tip) tip.scale.setScalar(0.9 + Math.sin(t * 10) * 0.2);
      };
    } else {
      // GRIM — bone titan, skull face, heavy horns, armored
      r = LD.buildRig({
        skin: 0xd8d0c0, head: 0xe8e0d0, suit: 0x3a1528, limb: 0x2a1020,
        pants: 0x241018, boot: 0x1a0c12, hands: 0xc8c0b0, bulk: 1.25
      });
      eyeGlow = glow(0xff2a4a, 2.8);
      // Skull sockets + glowing eyes
      [-0.15, 0.15].forEach(function (ex) {
        r.head.add(at(ell(0.09, 0.11, 0.04, F(0x1a080c)), ex, 0.4, -0.36));
        r.head.add(at(ell(0.055, 0.07, 0.03, eyeGlow), ex, 0.4, -0.38));
      });
      // Grin teeth bar
      r.head.add(at(box(0.28, 0.06, 0.04, T0(0xf0e8d8)), 0, 0.18, -0.4));
      // Big curved horns
      [-1, 1].forEach(function (s) {
        var h = at(cone(0.1, 0.55, T0(0xc8b8a0), 7), s * 0.32, 0.72, 0.05);
        h.rotation.z = -s * 0.55; h.rotation.x = -0.2;
        r.head.add(h); horns.push(h);
      });
      // Skull ridge
      r.head.add(at(box(0.35, 0.08, 0.12, T0(0xd8d0c0)), 0, 0.7, 0));
      // Spiked shoulder pads
      [-1, 1].forEach(function (s) {
        r.chest.add(at(box(0.2, 0.14, 0.22, T0(0x4a1f3a)), s * 0.38, 0.4, 0));
        r.chest.add(at(cone(0.07, 0.22, T0(0x6a2848), 5), s * 0.42, 0.52, 0));
      });
      // Chest plate with rune glow
      r.torso.add(at(box(0.35, 0.28, 0.08, T0(0x5a2040)), 0, 0.05, -0.2));
      r.torso.add(at(sph(0.08, eyeGlow, 10, 8), 0, 0.08, -0.24));
      r.bossParts = { horns: horns };
      r.tick = function (t, mode) {
        horns.forEach(function (h, i) { h.rotation.x = -0.2 + Math.sin(t * 4 + i) * 0.08; });
      };
    }
    return r;
  };

  LD.addObstacle = function (type, x, w, z) {
    var g = new T.Group(), o = { g: g, w: w, type: type, d: 0.7, y0: 0, y1: 0.8 }, m;
    if (type === 'block') {
      o.d = 1.4; o.y1 = 2.2;
      m = cast(new T.Mesh(gbox(w, 2.2, 1.4, 0.9, 0.9), M.block)); m.position.y = 1.1; g.add(m);
      m = new T.Mesh(plain(w + 0.04, 0.12, 1.44), M.cap); m.position.y = 2.2; g.add(m);
    } else if (type === 'bar') {
      m = cast(new T.Mesh(gbox(w, 0.8, 0.7, 0.9, 0.9), M.bar)); m.position.y = 0.4; g.add(m);
      m = new T.Mesh(plain(w + 0.04, 0.08, 0.74), M.cap); m.position.y = 0.8; g.add(m);
    } else if (type === 'gate') {
      // Overhead fence: jump it or slide under it.
      o.d = 0.65; o.y0 = 0.72; o.y1 = 1.42;
      [-1, 1].forEach(function (s) { var p = cast(new T.Mesh(plain(0.2, 2.4, 0.3), M.block)); p.position.set(s * (w / 2), 1.2, 0); g.add(p); });
      m = new T.Mesh(plain(w, 0.3, 0.3), M.gate); m.position.y = 1.35; g.add(m);
    } else if (type === 'boss') {
      // Unique scary rivals — NOT player heroes. Built on the chibi rig + custom horror parts.
      var v = (arguments[4] || 'titan');
      o.d = 0.9; o.y0 = 0; o.y1 = 2.0; o.boss = true; o.variant = v; o.baseX = x; o.w = 1.05;
      var rig = LD.makeBossRig(v);
      rig.root.rotation.y = Math.PI; // face the player
      rig.root.scale.setScalar(1.5);
      g.add(rig.root);
      o.rig = rig;
      o.head = rig.head;
      LD.shadowize(rig.root);
    } else {
      o.d = 0.8; o.y0 = 0.1; o.y1 = 1.25; o.dyn = true; o.ph = LD.rand() * 6.28; o.w = 1.0;
      var blade = new T.Group(); blade.position.y = 0.68;
      m = cast(new T.Mesh(discGeo, M.spin)); m.rotation.x = Math.PI / 2; blade.add(m);
      for (var i = 0; i < 6; i++) {
        var sp2 = new T.Mesh(spikeGeo, M.spin), a = i * Math.PI / 3;
        sp2.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0); sp2.rotation.z = a - Math.PI / 2; blade.add(sp2);
      }
      o.blade = blade; g.add(blade);
    }
    LD.outline(g, 0.06);
    g.position.set(x, 0, z);
    scene.add(g); LD.obstacles.push(o);
    return o;
  };

  LD.addCoin = function (x, y, z) {
    var g = new T.Group(), d = new T.Mesh(coinGeo, M.coin); d.rotation.x = Math.PI / 2;
    g.add(d, new T.Mesh(rimGeo, M.rim)); g.position.set(x, y, z);
    scene.add(g); LD.coins.push({ m: g });
  };

  LD.addPick = function (type, x, z) {
    var def = LD.PU[type], g = new T.Group(), c = LD.col(def.col);
    var orb = new T.Mesh(orbGeo, new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2, depthWrite: false }));
    var tx = new T.CanvasTexture(LD.puCanvas(type));
    var icon = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); icon.scale.set(0.78, 0.78, 1);
    var ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8 }));
    var beam = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide })); beam.position.y = 3;
    g.add(orb, icon, ring, beam); g.position.set(x, 1.0, z);
    scene.add(g); LD.picks.push({ g: g, type: type, ring: ring });
  };

  function without(arr, v) { return arr.filter(function (i) { return i !== v; }); }
  LD.spawnRow = function (dist, R) {
    R = R || {};
    var z = LD.SPAWN_Z, L = LD.LANES, r = LD.rand(), free = [0, 1, 2], style = 'line', i, l, b;
    var hard = Math.min(0.12, dist / 12000);
    if (R.easy) r *= 0.72;
    if (r < 0.24) { l = LD.r3(); LD.addObstacle('block', L[l], 1.6, z); free = without(free, l); }
    else if (r < 0.38) { l = LD.r3(); for (i = 0; i < 3; i++) if (i !== l) LD.addObstacle('block', L[i], 1.6, z); free = [l]; }
    else if (r < 0.50) { LD.addObstacle('bar', 0, 6, z); free = []; style = 'arc'; }
    else if (r < 0.60) { l = LD.r3(); LD.addObstacle('bar', L[l], 1.8, z); free = without(free, l); }
    else if (r < 0.72) { LD.addObstacle('gate', 0, 6, z); style = 'under'; }
    else if (r < 0.84 + hard) { LD.addObstacle('spin', 0, 1, z); }
    else {
      l = LD.r3(); b = (l + 1 + ((LD.rand() * 2) | 0)) % 3;
      LD.addObstacle('block', L[l], 1.6, z); LD.addObstacle('bar', L[b], 1.8, z);
      free = free.filter(function (k) { return k !== l && k !== b; });
    }
    var lane = free.length ? free[(LD.rand() * free.length) | 0] : LD.r3();
    var cc = R.coin == null ? 0.8 : R.coin;
    if (LD.rand() < cc) {
      if (style === 'arc') { var cx = L[LD.r3()]; for (i = 0; i < 3; i++) LD.addCoin(cx, 1.55, z + (i - 1) * 1.4); }
      else {
        for (i = 0; i < 4; i++) LD.addCoin(L[lane], style === 'under' ? 0.45 : 0.8, z - 5 - i * 2.2);
        if (cc >= 1) { var l2 = LD.r3(); for (i = 0; i < 4; i++) LD.addCoin(L[l2], 0.8, z - 6 - i * 2.2); }
      }
    }
    var pc = R.pick == null ? 0.15 : R.pick;
    if (LD.rand() < pc && free.length) LD.addPick(LD.pick(LD.PU_KEYS), L[LD.pick(free)], z - 14);
  };

  LD.projectiles = [];

  LD.bossFight = false;
  LD.BOSS_ARENA_Z = -22; // stands far down the lane, never closes in

  LD.clearArenaHazards = function () {
    // Wipe obstacles / coins / normal projectiles — keep only the boss arena
    for (var i = LD.obstacles.length - 1; i >= 0; i--) {
      if (!LD.obstacles[i].boss) {
        scene.remove(LD.obstacles[i].g);
        LD.obstacles.splice(i, 1);
      }
    }
    LD.coins.forEach(function (c) { scene.remove(c.m); });
    LD.coins.length = 0;
    LD.picks.forEach(function (p) { scene.remove(p.g); });
    LD.picks.length = 0;
    if (LD.projectiles) {
      LD.projectiles.forEach(function (p) { scene.remove(p.g); });
      LD.projectiles.length = 0;
    }
  };

  LD.endBossFight = function () {
    LD.bossFight = false;
  };

  // Track → boss identity (different menace on every world)
  LD.trackBoss = function () {
    var tid = (LD.track && LD.track.id) || 'dusk';
    var map = {
      dusk:  { v: 'titan',   name: 'GRIM',   hp: 16, aura: 0xff2a4a, taunts: ['Your run ends here...', 'I smell fear.', 'Kneel, little hero.'] },
      neon:  { v: 'weaver',  name: 'CINDER', hp: 10, aura: 0xff4fae, taunts: ['Sweet dreams are over.', 'Burn with the candy.', 'Smile while you can.'] },
      ice:   { v: 'stalker', name: 'WRAITH', hp: 6,  aura: 0x7ec8ff, taunts: ['Freeze... and break.', 'The cold claims all.', 'Your warmth fades.'] },
      magma: { v: 'weaver',  name: 'CINDER', hp: 13, aura: 0xff5a1f, taunts: ['Ash to ash.', 'The lava hungers.', 'Burn.'] },
      canyon:{ v: 'titan',   name: 'GRIM',   hp: 22, aura: 0xffb347, taunts: ['Bones under the sand...', 'Nowhere to hide.', 'The mesa remembers.'] },
      orbit: { v: 'stalker', name: 'WRAITH', hp: 8,  aura: 0xb44dff, taunts: ['Void is patient.', 'Stars do not save you.', 'Drift into silence.'] }
    };
    return map[tid] || map.dusk;
  };

  LD.spawnBoss = function (atDist) {
    // Arena boss: stands far away, changes lanes, throws slow energy/fire blasts.
    var info = LD.trackBoss();
    var v = info.v;
    atDist = atDist || 1000;

    LD.clearArenaHazards();
    LD.bossFight = true;

    var startLane = 1; // center
    var bossObj = LD.addObstacle('boss', LD.LANES[startLane], 1.2, LD.BOSS_ARENA_Z, v);
    bossObj.chasing = true;
    bossObj.phase = 'intro';
    bossObj.phaseT = 0;
    bossObj.mode = 'arena';
    bossObj.pattern = v;
    bossObj.arena = true;
    bossObj.retreating = false;
    bossObj.threw = false;
    bossObj.cycles = 0;
    bossObj.throwCD = 1.65;
    bossObj.laneCD = 2.5;
    bossObj.lane = startLane;
    bossObj.targetLane = startLane;
    bossObj.sweepAmp = 0;
    bossObj.bossName = info.name;
    bossObj.anim = 'idle';
    bossObj.animT = 0;
    bossObj.taunts = info.taunts;
    bossObj.halfSaid = false;

    // Every boss has its own toughness (WRAITH is frail, GRIM is a wall). Later bosses in the same run get +12% each.
    var beaten = (LD.getRun && LD.getRun().bosses) || 0;
    bossObj.maxHp = Math.max(3, Math.round((info.hp || 8) * (1 + Math.min(0.6, beaten * 0.12))));
    bossObj.hp = bossObj.maxHp;
    bossObj.frozen = 0;
    bossObj.dead = false;

    if (bossObj.rig && bossObj.rig.root) {
      bossObj.rig.root.scale.setScalar(0.15);
      bossObj.introScale = 0.15;
    }
    bossObj.g.position.y = 0;

    var auraCol = info.aura;
    var aura = new T.Mesh(
      new T.TorusGeometry(1.4, 0.08, 8, 40),
      new T.MeshBasicMaterial({ color: auraCol, transparent: true, opacity: 0.85, depthWrite: false })
    );
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.08;
    bossObj.g.add(aura);
    bossObj.aura = aura;
    bossObj.auraCol = auraCol;

    var combatPU = ['freeze', 'fireball', 'energy', 'strength', 'blast'];
    LD.addPick(LD.pick(combatPU), LD.LANES[0], -6);
    LD.addPick(LD.pick(combatPU), LD.LANES[1], -10);
    LD.addPick(LD.pick(combatPU), LD.LANES[2], -14);
    LD.addPick(LD.pick(combatPU), LD.LANES[1], -18);

    LD.burst(0, 1.2, LD.BOSS_ARENA_Z, auraCol, 30, 12);
    LD.burst(0, 0.4, LD.BOSS_ARENA_Z, 0x111111, 16, 6);
    if (LD.shockwave) LD.shockwave(0, LD.BOSS_ARENA_Z, auraCol);
    if (LD.onBossWarning) LD.onBossWarning(v, info);
    if (LD.onBossIntro) LD.onBossIntro(v, info);
    // Scary taunt line
    if (LD.onBossTaunt) LD.onBossTaunt(LD.pick(info.taunts), info.name);
  };

  // Fire a glowing projectile toward a target X (usually a lane)
  // kind: 'energy' | 'fire' | 'rock'
  LD.throwBossShot = function (boss, targetX, y, kind) {
    kind = kind || (boss.variant === 'weaver' || boss.variant === 'cinder' ? 'fire' : (boss.variant === 'stalker' || boss.variant === 'wraith' ? 'energy' : 'rock'));
    var g = new T.Group();
    var col = kind === 'fire' ? 0xff5a1f : (kind === 'energy' ? 0xb44dff : 0xff2a4a);
    if (boss.auraCol && kind === 'rock') col = boss.auraCol;
    var mat = LD.glow ? LD.glow(col, 2.4) : (M.bossEye || M.gate);
    var ball = cast(new T.Mesh(new T.SphereGeometry(kind === 'energy' ? 0.3 : 0.26, 14, 12), mat));
    g.add(ball);
    if (kind === 'fire') {
      // Flame shell
      for (var i = 0; i < 5; i++) {
        var f = new T.Mesh(new T.ConeGeometry(0.1, 0.32, 5), mat);
        var a = i * Math.PI * 2 / 5;
        f.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, -0.1);
        f.rotation.x = Math.PI; g.add(f);
      }
    } else if (kind === 'energy') {
      // Orbiting ring
      var ring = new T.Mesh(new T.TorusGeometry(0.38, 0.045, 6, 20), mat);
      ring.rotation.x = Math.PI / 2; g.add(ring);
      g.userData.spinRing = ring;
    } else {
      for (var j = 0; j < 4; j++) {
        var sp = new T.Mesh(spikeGeo, M.rim);
        var a2 = j * Math.PI / 2;
        sp.position.set(Math.cos(a2) * 0.22, Math.sin(a2) * 0.22, 0);
        sp.rotation.z = a2; g.add(sp);
      }
    }
    LD.outline(g, 0.04);
    var z0 = boss.g.position.z + 0.6;
    g.position.set(boss.g.position.x, y || 1.2, z0);
    scene.add(g);
    LD.projectiles.push({
      g: g, w: kind === 'energy' ? 0.65 : 0.55, d: 0.55,
      y0: (y || 1.2) - 0.35, y1: (y || 1.2) + 0.35,
      vx: (targetX - boss.g.position.x) * 0.45,
      // Slow travel so player can dodge
      vz: kind === 'energy' ? 7.0 : (kind === 'fire' ? 7.5 : 7.2),
      life: 4.5, bossShot: true, kind: kind
    });
    LD.burst(boss.g.position.x, y || 1.2, z0, col, 6, 3);
    if (LD.sfx && LD.sfx.whoosh) LD.sfx.whoosh();
    // Laugh / attack pose
    boss.anim = 'laugh';
    boss.animT = 0;
  };

  LD.clearEntities = function () {
    LD.obstacles.forEach(function (o) { scene.remove(o.g); });
    LD.coins.forEach(function (c) { scene.remove(c.m); });
    LD.picks.forEach(function (p) { scene.remove(p.g); });
    if (LD.projectiles) LD.projectiles.forEach(function (p) { scene.remove(p.g); });
    LD.obstacles.length = 0; LD.coins.length = 0; LD.picks.length = 0;
    if (LD.projectiles) LD.projectiles.length = 0;
    LD.particles.forEach(function (p) { p.m.visible = false; p.life = 0; });
    LD.rings.forEach(function (r) { r.m.visible = false; r.t = 0; });
    LD.bossFight = false;
  };

  LD.moveEntities = function (d, dt, time, px, pull) {
    var i, o, c, p;
    for (i = LD.obstacles.length - 1; i >= 0; i--) {
      o = LD.obstacles[i];
      if (o.boss) {
        // Arena boss: locked far down the lane, feet on the ground, no chase.
        var holdZ = LD.BOSS_ARENA_Z || -22;
        o.g.position.z = holdZ;
        o.g.position.y = 0;
        o.phaseT = (o.phaseT || 0) + dt;

        // Intro: grow + aura surge
        if (o.phase === 'intro') {
          o.introScale = Math.min(1.55, (o.introScale || 0.15) + dt * 1.1);
          if (o.rig && o.rig.root) o.rig.root.scale.setScalar(o.introScale);
          if (o.aura) {
            o.aura.scale.setScalar(0.6 + o.introScale);
            o.aura.material.opacity = 0.5 + Math.sin(time * 14) * 0.35;
          }
          // intimidation particles
          if ((o.phaseT * 10 | 0) !== ((o.phaseT - dt) * 10 | 0)) {
            LD.burst(o.g.position.x, 0.3 + Math.random(), holdZ, o.auraCol || 0xff2a4a, 3, 4);
          }
          if (o.phaseT >= 1.6) {
            o.phase = 'arena';
            o.phaseT = 0;
            if (o.rig && o.rig.root) o.rig.root.scale.setScalar(1.5);
            if (LD.onBossChase) LD.onBossChase(o.variant);
          }
        } else {
          // Lane change (still grounded, far away)
          o.laneCD = (o.laneCD || 0) - dt;
          if (o.frozen <= 0 && o.laneCD <= 0) {
            o.laneCD = 2.2 + Math.random() * 1.8;
            var nl = (o.lane + (Math.random() < 0.5 ? 1 : 2)) % 3;
            o.targetLane = nl;
            o.lane = nl;
            o.anim = 'lane';
            o.animT = 0;
            if (LD.onBossTaunt && Math.random() < 0.4) {
              LD.onBossTaunt(LD.pick(o.taunts || ['You cannot hide.']), o.bossName || 'BOSS');
            }
          }
          var laneX = LD.LANES[o.targetLane != null ? o.targetLane : 1];
          o.g.position.x += (laneX - o.g.position.x) * (1 - Math.exp(-3.2 * dt));

          // Anim state timer
          if (o.anim && o.anim !== 'idle') {
            o.animT = (o.animT || 0) + dt;
            if (o.animT > 0.7) { o.anim = 'idle'; o.animT = 0; }
          }

          if (o.frozen > 0) {
            o.frozen -= dt;
            if (o.rig) {
              o.rig.root.rotation.y = Math.PI + Math.sin(time * 18) * 0.06;
              if (o.rig.tick) o.rig.tick(time, 'idle');
            }
            if (o.aura) o.aura.material.opacity = 0.9;
          } else if (o.rig) {
            var r = o.rig;
            var b = Math.sin(time * 2.4);
            r.root.position.y = 0;
            r.legL.hip.rotation.x = 0.08; r.legR.hip.rotation.x = -0.08;
            r.legL.knee.rotation.x = -0.12; r.legR.knee.rotation.x = -0.12;
            r.armL.sh.rotation.x = -0.35 + b * 0.12;
            r.armR.sh.rotation.x = -0.35 - b * 0.12;
            r.armL.el.rotation.x = 0.6; r.armR.el.rotation.x = 0.6;
            r.chest.rotation.set(0.05, b * 0.08, 0);
            r.head.rotation.set(0.05, Math.sin(time * 1.3) * 0.25, 0);
            // Laugh when shooting / lane hop
            if (o.anim === 'laugh') {
              r.head.rotation.x = -0.25 + Math.sin(o.animT * 20) * 0.12;
              r.chest.rotation.x = -0.15 + Math.sin(o.animT * 18) * 0.08;
              r.armL.sh.rotation.x = -2.1;
              r.armR.sh.rotation.x = -2.3;
              r.root.position.y = Math.abs(Math.sin(o.animT * 16)) * 0.04;
            } else if (o.anim === 'lane') {
              r.chest.rotation.z = Math.sin(o.animT * 10) * 0.2;
              r.head.rotation.y = Math.sin(o.animT * 8) * 0.4;
              r.armL.sh.rotation.x = -1.0;
              r.armR.sh.rotation.x = -1.0;
            }
            if (r.tick) r.tick(time, o.anim || 'idle');
          }
          if (o.aura) {
            var pulse = 1 + Math.sin(time * 5) * 0.12;
            o.aura.scale.setScalar(pulse);
            o.aura.material.opacity = 0.55 + Math.sin(time * 7) * 0.25;
            o.aura.rotation.z += dt * 0.8;
          }
          if ((time * 2 | 0) !== ((time - dt) * 2 | 0) && Math.random() < 0.3) {
            LD.burst(o.g.position.x, 0.2, holdZ, o.auraCol || 0xff2a4a, 2, 2.5);
          }
          // Slow energy / fire blasts
          o.throwCD = (o.throwCD || 0) - dt;
          if (o.frozen <= 0 && o.throwCD <= 0 && o.phase === 'arena') {
            o.throwCD = 1.9 + Math.random() * 0.45;
            var kind = (o.pattern === 'weaver' || o.pattern === 'cinder')
              ? (Math.random() < 0.7 ? 'fire' : 'energy')
              : ((o.pattern === 'stalker' || o.pattern === 'wraith')
                ? (Math.random() < 0.7 ? 'energy' : 'fire')
                : (Math.random() < 0.5 ? 'fire' : 'energy'));
            // Aim at player's lane with a little lead
            var aimX = px + (Math.random() - 0.5) * 0.4;
            LD.throwBossShot(o, aimX, 1.15, kind);
            if (LD.onBossAttack) LD.onBossAttack(o.variant, kind);
            if (LD.onBossTaunt && Math.random() < 0.35) {
              LD.onBossTaunt(LD.pick(o.taunts || ['Burn.', 'Break.']), o.bossName || 'BOSS');
            }
          }
        }
      } else {
        o.g.position.z += d;
      }
      if (o.dyn) { o.g.position.x = Math.sin(time * 1.9 + o.ph) * 2.3; o.blade.rotation.z += dt * 9; }
      // Boss is held at arena Z — never auto-despawn by z > 8
      if (!o.boss && o.g.position.z > 8) { scene.remove(o.g); LD.obstacles.splice(i, 1); }
    }

    // Projectiles (boss throws) — slow travel
    if (LD.projectiles) {
      for (i = LD.projectiles.length - 1; i >= 0; i--) {
        p = LD.projectiles[i];
        p.life -= dt;
        p.g.position.x += p.vx * dt;
        p.g.position.z += d + p.vz * dt;
        p.g.rotation.x += dt * 4;
        p.g.rotation.y += dt * 3;
        if (p.g.userData && p.g.userData.spinRing) p.g.userData.spinRing.rotation.z += dt * 8;
        if (p.life <= 0 || p.g.position.z > 10) {
          scene.remove(p.g);
          LD.projectiles.splice(i, 1);
        }
      }
    }

    for (i = LD.coins.length - 1; i >= 0; i--) {
      c = LD.coins[i]; c.m.position.z += d; c.m.rotation.y += dt * 4;
      if (pull && c.m.position.z > -18 && c.m.position.z < 1) {
        c.m.position.x += (px - c.m.position.x) * Math.min(1, dt * 7);
        c.m.position.y += (0.7 - c.m.position.y) * Math.min(1, dt * 5);
      }
      if (c.m.position.z > 8) { scene.remove(c.m); LD.coins.splice(i, 1); }
    }
    for (i = LD.picks.length - 1; i >= 0; i--) {
      p = LD.picks[i]; p.g.position.z += d;
      p.ring.rotation.x += dt * 2; p.ring.rotation.y += dt * 1.3; p.g.position.y = 1.0 + Math.sin(time * 4 + i) * 0.12;
      if (p.g.position.z > 8) { scene.remove(p.g); LD.picks.splice(i, 1); }
    }
  };

  LD.hitObstacle = function (o, px, py, sliding) {
    var ph = sliding ? 0.58 : LD.PLAYER_H;
    return Math.abs(o.g.position.z) < o.d / 2 + 0.35 && Math.abs(px - o.g.position.x) < o.w / 2 + 0.3 && py + ph > o.y0 && py < o.y1;
  };

  /* ---------- particles and shockwave rings ---------- */
  LD.particles = []; LD.rings = [];
  var pGeo = new T.BoxGeometry(0.16, 0.16, 0.16), colCache = {};
  function pc(h) { return colCache[h] || (colCache[h] = LD.col(h)); }
  for (var n = 0; n < 90; n++) {
    var pm = new T.Mesh(pGeo, new T.MeshBasicMaterial({ color: 0xffffff }));
    pm.visible = false; scene.add(pm);
    LD.particles.push({ m: pm, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  var pi = 0;
  LD.burst = function (x, y, z, color, count, spd) {
    for (var i = 0; i < count; i++) {
      var p = LD.particles[pi]; pi = (pi + 1) % LD.particles.length;
      p.m.position.set(x, y, z); p.m.material.color.copy(pc(color)); p.m.visible = true; p.m.scale.setScalar(1);
      p.vx = (Math.random() - 0.5) * spd; p.vy = Math.random() * spd * 0.8; p.vz = (Math.random() - 0.5) * spd;
      p.life = 0.5 + Math.random() * 0.4;
    }
  };
  var ringGeo2 = new T.TorusGeometry(1, 0.07, 8, 48);
  for (var q = 0; q < 3; q++) {
    var rm = new T.Mesh(ringGeo2, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
    rm.rotation.x = Math.PI / 2; rm.visible = false; scene.add(rm);
    LD.rings.push({ m: rm, t: 0 });
  }
  var ri = 0;
  LD.shockwave = function (x, z, color) {
    var r = LD.rings[ri]; ri = (ri + 1) % LD.rings.length;
    r.m.position.set(x, 0.3, z); r.m.material.color.copy(pc(color)); r.m.visible = true; r.t = 0.001;
  };
  LD.tickParticles = function (dt, scroll) {
    var i, p;
    for (i = 0; i < LD.particles.length; i++) {
      p = LD.particles[i]; if (p.life <= 0) continue;
      p.life -= dt; p.vy -= 12 * dt;
      p.m.position.x += p.vx * dt; p.m.position.y = Math.max(0.05, p.m.position.y + p.vy * dt); p.m.position.z += p.vz * dt + scroll;
      p.m.scale.setScalar(Math.max(0.05, p.life * 1.6));
      if (p.life <= 0) p.m.visible = false;
    }
    for (i = 0; i < LD.rings.length; i++) {
      p = LD.rings[i]; if (p.t <= 0) continue;
      p.t += dt * 1.6; var s = 1 + p.t * 46;
      p.m.scale.set(s, s, s); p.m.material.opacity = Math.max(0, 0.85 - p.t);
      if (p.t >= 0.85) { p.t = 0; p.m.visible = false; }
    }
  };
})();
