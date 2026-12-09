(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, scene = LD.scene, col = LD.col, css = LD.hex;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, rx, ry) {
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = Math.min(8, LD.renderer.capabilities.getMaxAnisotropy());
    if (srgb) t.encoding = T.sRGBEncoding;
    if (rx) t.repeat.set(rx, ry);
    return t;
  }
  LD.cv = cv; LD.tex = tex;

  var TN = LD.toon;
  var M = LD.mats = {
    block: TN(0xffffff), bar: TN(0xffffff), cap: TN(0xffffff, 0xffffff, 0.7),
    gate: TN(0xff4d6d, 0xff4d6d, 1.3), spin: TN(0xff4d6d, 0xff4d6d, 0.5),
    coin: TN(0xffd23d, 0x9a6200, 0.7), rim: TN(0xfff0b0, 0x6a4a00, 0.3),
    bossBody: TN(0x4a1f3a), bossHead: TN(0x8a2f45, 0xff2a4a, 0.5), bossEye: LD.glow(0xfff36b, 2.4),
    bossStalkerBody: TN(0x153f5e), bossStalkerHead: TN(0x1f7a95, 0x25f4ee, 0.55), bossStalkerEye: LD.glow(0x7ef9ff, 2.6),
    bossWeaverBody: TN(0x4e2812), bossWeaverHead: TN(0xb4551a, 0xff9f1c, 0.55), bossWeaverEye: LD.glow(0xffe66d, 2.6)
  };

  /* ---------- track data ---------- */
  LD.TRACKS = [
    { id: 'dusk', name: 'Sunset Town', tag: 'Cosy little town at golden hour', sky: [0x5a3fd0, 0xff7aa0, 0xffd27a], sun: 0xfff0a0, sunY: 0.09, stars: 0, cloud: 1.0, cCl: 0xffb3c8, glow: 1, fog: [42, 125],
      road: 0x5a4c8c, rough: 0.9, detail: 'tiles', edge: 0xffd23f, dash: 0xffffff, hs: 0xffe6f2, hg: 0x7a5aa8, hi: 0.8, sunL: 0xffd9a8, sunI: 1.5, rimC: 0xff88c8, rimI: 0.5, rail: 0xffe6f2,
      scn: 'town', bld: [0xff8fa3, 0xffc15a, 0x7fd1ff, 0xb59cff, 0xfff0c8], lamps: true, bloom: 0.3, ground: 0x62c96a,
      block: 0xff5a7a, bar: 0xffa53c, gate: 0xff4d8d, spin: 0xff5a7a, accent: 0xffb03c },
    { id: 'neon', name: 'Candy Land', tag: 'Lollipops, cupcakes and sprinkles', sky: [0xff8fd0, 0xffc4e8, 0xfff3d0], sun: 0xfff6c0, sunY: 0.13, stars: 0, cloud: 1.0, cCl: 0xffffff, glow: 1, fog: [40, 120],
      road: 0xff9ec4, rough: 0.9, detail: 'tiles', edge: 0xffffff, dash: 0xfff6c0, hs: 0xffffff, hg: 0xffb3d9, hi: 0.9, sunL: 0xfff0e0, sunI: 1.4, rimC: 0xa0e0ff, rimI: 0.5, rail: 0xffffff,
      scn: 'candy', lamps: false, bloom: 0.25, ground: 0xb8f0d0,
      block: 0x7a5cff, bar: 0x2fd1c0, gate: 0xffd23f, spin: 0x7a5cff, accent: 0xff5fa8 },
    { id: 'ice', name: 'Snowy Peaks', tag: 'Fluffy pines, igloos and snowmen', sky: [0x4aa0ff, 0x9ad4ff, 0xeaf8ff], sun: 0xffffff, sunY: 0.14, stars: 0, cloud: 0.9, cCl: 0xffffff, glow: 0.8, fog: [38, 120],
      road: 0xbfe0ff, rough: 0.5, detail: 'tiles', edge: 0x2a8fff, dash: 0xffffff, hs: 0xeaf6ff, hg: 0x8ab4e0, hi: 0.9, sunL: 0xffffff, sunI: 1.5, rimC: 0x9ac4ff, rimI: 0.5, rail: 0x7ac8ff,
      scn: 'ice', bloom: 0.25, ground: 0xf6fcff, block: 0x2b6cff, bar: 0x8a5cff, gate: 0x2b6cff, spin: 0x8a5cff, accent: 0x3aa8ff },
    { id: 'magma', name: 'Volcano Island', tag: 'Smoking volcanoes and lava pools', sky: [0x4a1260, 0xff5a5a, 0xffb347], sun: 0xffe07a, sunY: 0.08, stars: 0, cloud: 0.9, cCl: 0xffa070, glow: 1.2, fog: [34, 105],
      road: 0x6a4448, rough: 0.9, detail: 'lava', gridCol: 0xff7a2a, edge: 0xff7a2a, dash: 0xffd23f, hs: 0xffc8a0, hg: 0x5a2a3a, hi: 0.7, sunL: 0xffb27a, sunI: 1.5, rimC: 0xff5a3b, rimI: 0.7, rail: 0xffb27a,
      scn: 'magma', bloom: 0.5, ground: 0x4a3238, block: 0xffa01f, bar: 0xffd23f, gate: 0xff5a1f, spin: 0xffa01f, accent: 0xff7a3a },
    { id: 'canyon', name: 'Desert Mesa', tag: 'Striped mesas and flowering cacti', sky: [0x3a9be8, 0x9ad8ff, 0xfff0c0], sun: 0xfff6d0, sunY: 0.2, stars: 0, cloud: 0.8, cCl: 0xffffff, glow: 1, fog: [42, 135],
      road: 0xd0a074, rough: 0.9, detail: 'tiles', edge: 0xffffff, dash: 0xfff0c8, hs: 0xfff6e0, hg: 0xb8784a, hi: 0.85, sunL: 0xfff0d0, sunI: 1.7, rimC: 0x88aaff, rimI: 0.35, rail: 0xfff0c8,
      scn: 'canyon', bloom: 0.2, ground: 0xf4b878, block: 0x2f7fbf, bar: 0xe84a3a, gate: 0x2f7fbf, spin: 0xe84a3a, accent: 0xffa347 },
    { id: 'orbit', name: 'Cosmic Rail', tag: 'Ringed planets, UFOs and stars', sky: [0x0a0630, 0x3a1a8a, 0x8a4ae0], sun: 0xbfe0ff, sunY: 0.15, stars: 1.4, cloud: 0.7, cCl: 0xb07aff, glow: 1, fog: [40, 130],
      road: 0x2a2a5a, rough: 0.6, detail: 'grid', gridCol: 0x7a9bff, edge: 0x5dffb0, dash: 0xbfe0ff, hs: 0xb8c8ff, hg: 0x30286a, hi: 0.75, sunL: 0xdbe8ff, sunI: 1.3, rimC: 0xff7ad0, rimI: 0.8, rail: 0x9ab0ff,
      scn: 'orbit', bloom: 0.7, void: true, ground: 0x0a0a22, block: 0xff7a3a, bar: 0x5dffb0, gate: 0xff7ad0, spin: 0xff7a3a, accent: 0x9ad0ff }
  ];

  /* ---------- sky dome and reflections ---------- */
  var skyU = {
    cTop: { value: new T.Color() }, cMid: { value: new T.Color() }, cHor: { value: new T.Color() }, cSun: { value: new T.Color() }, cCl: { value: new T.Color() },
    sunY: { value: 0.1 }, stars: { value: 0 }, cloud: { value: 0.5 }, glow: { value: 1 }, time: { value: 0 }
  };
  var skyV = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  var skyF = [
    'varying vec3 vDir; uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cHor; uniform vec3 cSun; uniform vec3 cCl;',
    'uniform float sunY; uniform float stars; uniform float cloud; uniform float glow; uniform float time;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }',
    'float fbm(vec2 p){ float v=0.0; float a=0.5; for(int i=0;i<3;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }',
    'void main(){',
    '  vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0); float hb = floor(h * 8.0) / 8.0;',
    '  vec3 c = mix(cHor, cMid, smoothstep(0.0, 0.25, hb)); c = mix(c, cTop, smoothstep(0.2, 0.9, hb));',
    '  vec3 sd = normalize(vec3(0.0, sunY, -1.0)); float s = max(dot(d, sd), 0.0);',
    '  float halo = (step(0.985, s) * 0.2 + step(0.93, s) * 0.12) * glow;',
    '  c += cSun * halo; c = mix(c, cSun * 1.5, step(0.9972, s));',
    '  if (d.y > 0.0) {',
    '    vec2 uv = d.xz / (d.y + 0.2) * 1.8 + vec2(time * 0.014, 0.0);',
    '    float n = fbm(uv); float cl = step(0.56, n) * cloud * smoothstep(0.0, 0.14, h);',
    '    c = mix(c, cCl * (0.8 + 0.25 * step(0.66, n)), cl * 0.92);',
    '    vec2 sp = d.xz / (d.y + 0.35) * 48.0;',
    '    float tw = 0.6 + 0.4 * sin(time * 3.0 + hash(floor(sp)) * 30.0);',
    '    c += vec3(step(0.985, hash(floor(sp))) * stars * tw * smoothstep(0.08, 0.4, h));',
    '  }',
    '  gl_FragColor = vec4(c, 1.0);',
    '  #include <encodings_fragment>',
    '}'
  ].join('\n');
  function skyMat() { return new T.ShaderMaterial({ uniforms: skyU, vertexShader: skyV, fragmentShader: skyF, side: T.BackSide, depthWrite: false, fog: false }); }
  var sky = new T.Mesh(new T.SphereGeometry(240, 32, 16), skyMat());
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);
  var envRT = null;
  function buildEnv() {
    try {
      var pm = new T.PMREMGenerator(LD.renderer), es = new T.Scene();
      es.add(new T.Mesh(new T.SphereGeometry(50, 24, 12), skyMat()));
      var rt = pm.fromScene(es, 0.02);
      if (envRT) envRT.dispose();
      envRT = rt; scene.environment = rt.texture; pm.dispose();
    } catch (e) { scene.environment = null; }
  }
  LD.updateSky = function (time, pos) { skyU.time.value = time % 1000; sky.position.copy(pos); };

  /* ---------- road, ground and roadside ---------- */
  function noiseSpeckle(g, w, h, n, a) {
    for (var i = 0; i < n; i++) {
      g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (Math.random() * a).toFixed(3) + ')';
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  }
  // Flat cartoon road: clean base colour, soft tile bands, lane stripes. No grain.
  function roadTextures(t) {
    var W = 256, H = 512, c = cv(W, H), g = c.getContext('2d'), i, j, x, y;
    g.fillStyle = css(t.road); g.fillRect(0, 0, W, H);
    for (i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)'; g.fillRect(0, i * 64, W, 64); }
    for (i = 1; i < 3; i++) { g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(W * i / 3 - 2, 0, 4, H); }
    g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, 0, W, 4); g.fillRect(0, H / 2, W, 4);
    if (t.detail === 'ice') {
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.lineCap = 'round';
      for (i = 0; i < 6; i++) { x = Math.random() * W; y = Math.random() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(10, 30), y + rnd(8, 22)); g.stroke(); }
    }
    var ec = null;
    if (t.detail === 'grid' || t.detail === 'lava') {
      ec = cv(256, 512); var e = ec.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, 256, 512);
      e.strokeStyle = css(t.gridCol); e.lineCap = 'round'; e.lineJoin = 'round';
      if (t.detail === 'grid') {
        e.lineWidth = 4; for (i = 0; i <= 512; i += 64) { e.beginPath(); e.moveTo(0, i); e.lineTo(256, i); e.stroke(); }
        for (i = 0; i <= 256; i += 64) { e.beginPath(); e.moveTo(i, 0); e.lineTo(i, 512); e.stroke(); }
      } else {
        e.lineWidth = 6;
        for (i = 0; i < 9; i++) { e.beginPath(); x = Math.random() * 256; y = Math.random() * 512; e.moveTo(x, y); for (j = 0; j < 4; j++) { x += rnd(-30, 30); y += rnd(14, 50); e.lineTo(x, y); } e.stroke(); }
      }
    }
    return { map: tex(c, true, 1, 22), rough: null, emis: ec ? tex(ec, true, 1, 22) : null };
  }
  function groundTexture(t) {
    var c = cv(128, 128), g = c.getContext('2d');
    g.fillStyle = css(t.ground); g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.07)'; g.beginPath(); g.ellipse(rnd(0, 128), rnd(0, 128), rnd(10, 26), rnd(6, 14), 0, 0, 6.2832); g.fill(); }
    return tex(c, true, 35, 70);
  }
  function hazardTex(hex) {
    var c = cv(64, 64), g = c.getContext('2d');
    g.fillStyle = css(hex); g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.save(); g.translate(32, 32); g.rotate(-Math.PI / 4);
    for (var k = -6; k < 7; k++) g.fillRect(k * 20 - 5, -70, 10, 140);
    g.restore();
    return tex(c, true);
  }

  var floor = new T.Mesh(new T.PlaneGeometry(6.4, 280), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -120); floor.receiveShadow = true;
  var outer = new T.Mesh(new T.PlaneGeometry(140, 280), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 }));
  outer.rotation.x = -Math.PI / 2; outer.position.set(0, -0.05, -120); outer.receiveShadow = true;
  var edgeMat = LD.glow(0xff8a5c, 1.6), dashMat = LD.glow(0xffffff, 1.2), railMat = LD.toon(0xffffff);
  var e1 = new T.Mesh(new T.BoxGeometry(0.3, 0.2, 280), edgeMat), e2 = e1.clone();
  e1.position.set(-3.25, 0.1, -120); e2.position.set(3.25, 0.1, -120);
  var rails = [-1, 1].map(function (s) {
    var g = new T.Group();
    var top = new T.Mesh(new T.BoxGeometry(0.16, 0.16, 280), railMat); top.position.set(0, 0.66, -120);
    var low = new T.Mesh(new T.BoxGeometry(0.1, 0.36, 280), railMat); low.position.set(0, 0.32, -120);
    g.add(top, low); g.position.x = s * 3.5; return g;
  });
  scene.add(floor, outer, e1, e2, rails[0], rails[1]);

  var scrollers = [];
  function scroller(list, span, limit) { scrollers.push({ list: list, span: span, limit: limit }); return list; }
  var dashGeo = new T.BoxGeometry(0.2, 0.02, 2.2), dashes = [], posts = [], lamps = [];
  [-1, 1].forEach(function (x) { for (var i = 0; i < 19; i++) { var m = new T.Mesh(dashGeo, dashMat); m.position.set(x, 0.02, 4 - i * 6); scene.add(m); dashes.push(m); } });
  scroller(dashes, 19 * 6, 6);
  var postGeo = new T.CylinderGeometry(0.1, 0.1, 0.7, 8);
  [-1, 1].forEach(function (s) { for (var i = 0; i < 28; i++) { var p = new T.Mesh(postGeo, railMat); p.position.set(s * 3.5, 0.35, 4 - i * 5); scene.add(p); posts.push(p); } });
  scroller(posts, 28 * 5, 6);
  var poleMat = LD.toon(0xe8e2f4), bulbMat = LD.glow(0xfff0c8, 3);
  [-1, 1].forEach(function (s) {
    for (var i = 0; i < 6; i++) {
      var g = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 5, 8), poleMat); pole.position.y = 2.5;
      var arm = new T.Mesh(new T.BoxGeometry(1.1, 0.07, 0.07), poleMat); arm.position.set(-s * 0.5, 5, 0);
      var bulb = new T.Mesh(new T.BoxGeometry(0.4, 0.07, 0.2), bulbMat); bulb.position.set(-s * 1.0, 4.95, 0);
      g.add(pole, arm, bulb); g.position.set(s * 4.4, 0, 4 - i * 24); scene.add(g); lamps.push(g);
    }
  });
  scroller(lamps, 6 * 24, 10);
  var sceneryHolder = new T.Group(), scenery = [];
  scene.add(sceneryHolder);

  LD.scrollWorld = function (d) {
    var i, k, s, m;
    for (k = 0; k < scrollers.length; k++) { s = scrollers[k]; for (i = 0; i < s.list.length; i++) { m = s.list[i]; m.position.z += d; if (m.position.z > s.limit) m.position.z -= s.span; } }
    for (i = 0; i < scenery.length; i++) { m = scenery[i]; m.position.z += d; if (m.position.z > 12) m.position.z -= LD.SCN_SPAN + Math.random() * 2; }
    if (floor.material.map) floor.material.map.offset.y += d / 12.8;
    if (outer.material.map) outer.material.map.offset.y += d / 4;
  };

  var cur = { road: null, ground: null, haz1: null, haz2: null };
  // Light strengths come from the track, scaled so the post-processing buffer never clips to white.
  LD.relight = function () {
    var t = LD.track; if (!t) return; var k = LD.lightK || 1;
    LD.hemi.intensity = t.hi * k; LD.sun.intensity = t.sunI * k; LD.rim.intensity = t.rimI * k;
  };
  LD.applyTrack = function (i) {
    var t = LD.TRACKS[i] || LD.TRACKS[0];
    LD.trackIndex = LD.TRACKS.indexOf(t); LD.track = t;
    scene.fog.color.copy(col(t.sky[2])); scene.fog.near = t.fog[0]; scene.fog.far = t.fog[1];
    skyU.cTop.value.copy(col(t.sky[0])); skyU.cMid.value.copy(col(t.sky[1])); skyU.cHor.value.copy(col(t.sky[2]));
    skyU.cSun.value.copy(col(t.sun)); skyU.cCl.value.copy(col(t.cCl));
    skyU.sunY.value = t.sunY; skyU.stars.value = t.stars; skyU.cloud.value = t.cloud; skyU.glow.value = t.glow;
    LD.hemi.color.copy(col(t.hs)); LD.hemi.groundColor.copy(col(t.hg)); LD.sun.color.copy(col(t.sunL)); LD.rim.color.copy(col(t.rimC));
    LD.relight();

    if (cur.road) { cur.road.map.dispose(); if (cur.road.emis) cur.road.emis.dispose(); }
    if (cur.ground) cur.ground.dispose();
    var rt = cur.road = roadTextures(t), fm = floor.material;
    fm.map = rt.map; fm.roughnessMap = null; fm.bumpMap = null; fm.roughness = 1;
    fm.emissiveMap = rt.emis; fm.emissive = rt.emis ? new T.Color(0xffffff) : new T.Color(0x000000); fm.emissiveIntensity = t.detail === 'lava' ? 1.4 : 1.0;
    fm.metalness = 0; fm.needsUpdate = true;
    cur.ground = groundTexture(t); outer.material.map = cur.ground; outer.material.roughness = 1;
    outer.material.needsUpdate = true; outer.visible = !t.void;

    edgeMat.color.copy(col(t.edge)); edgeMat.emissive.copy(col(t.edge)); railMat.color.copy(col(t.rail || t.accent));
    dashMat.color.copy(col(t.dash)); dashMat.emissive.copy(col(t.dash));
    lamps.forEach(function (l) { l.visible = !!t.lamps; });
    if (cur.haz1) cur.haz1.dispose(); if (cur.haz2) cur.haz2.dispose();
    cur.haz1 = hazardTex(t.block); cur.haz2 = hazardTex(t.bar);
    M.block.map = cur.haz1; M.bar.map = cur.haz2; M.block.needsUpdate = M.bar.needsUpdate = true;
    M.gate.color.copy(col(t.gate)); M.gate.emissive.copy(col(t.gate));
    M.spin.color.copy(col(t.spin)); M.spin.emissive.copy(col(t.spin));
    M.cap.emissive.copy(col(t.gate));

    scenery.forEach(function (o) { sceneryHolder.remove(o); });
    scenery = LD.buildScenery ? LD.buildScenery(t, sceneryHolder) : [];
    buildEnv();
    LD.applyBloom();
    if (LD.onTrack) LD.onTrack(t);
  };
})();
