(function () {
  var LD = window.LD;
  if (LD.failed) return;

  function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  LD.hex = hex;

  LD.PU_KEYS = ['shield', 'magnet', 'boost', 'slow', 'jet', 'blast', 'double', 'pogo', 'freeze', 'strength', 'fireball', 'energy'];
  LD.PU = {
    shield: { name: 'Shield', col: 0x38e0f0, dur: 12, desc: 'Absorbs the next crash.' },
    magnet: { name: 'Magnet', col: 0xff4fd8, dur: 9, desc: 'Pulls nearby coins to you.' },
    boost: { name: 'Boost', col: 0xffa01f, dur: 4, desc: 'Surge ahead and smash everything.' },
    slow: { name: 'Slow-mo', col: 0xa78bff, dur: 6, desc: 'The whole world slows down.' },
    jet: { name: 'Jetpack', col: 0x5dffb0, dur: 5, desc: 'Fly over hazards and vacuum coins.' },
    blast: { name: 'Shockwave', col: 0xff5f5f, dur: 0, desc: 'Wipes hazards ahead. Damages bosses.' },
    double: { name: 'x2 Score', col: 0xffd23f, dur: 10, desc: 'Double points for distance and coins.' },
    pogo: { name: 'Mega jump', col: 0x7aa7ff, dur: 9, desc: 'Spring-loaded leaps that clear anything.' },
    freeze: { name: 'Freeze', col: 0x7ec8ff, dur: 0, desc: 'Freezes the boss in place for a few seconds.' },
    strength: { name: 'Strength', col: 0xff6b4a, dur: 8, desc: 'Smash through obstacles and hurt bosses on contact.' },
    fireball: { name: 'Fireball', col: 0xff5a1f, dur: 0, desc: 'Hurl a fireball that damages the boss.' },
    energy: { name: 'Energy Ball', col: 0xb44dff, dur: 0, desc: 'Launch an energy orb that seeks the boss.' }
  };
  LD.PU_KEYS.forEach(function (k) { LD.PU[k].hex = hex(LD.PU[k].col); });

  // White glyphs on a transparent 96px canvas. Used for 3D gem sprites and UI buttons.
  var cache = {};
  function draw(key) {
    var c = document.createElement('canvas'); c.width = c.height = 96;
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    if (key === 'shield') {
      g.moveTo(48, 10); g.lineTo(80, 22); g.lineTo(78, 52); g.quadraticCurveTo(76, 74, 48, 88);
      g.quadraticCurveTo(20, 74, 18, 52); g.lineTo(16, 22); g.closePath(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; g.stroke();
    } else if (key === 'magnet') {
      g.lineWidth = 15; g.moveTo(26, 78); g.lineTo(26, 46); g.arc(48, 46, 22, Math.PI, 0); g.lineTo(70, 78); g.stroke();
    } else if (key === 'boost') {
      g.moveTo(56, 8); g.lineTo(24, 54); g.lineTo(44, 54); g.lineTo(38, 88); g.lineTo(72, 40); g.lineTo(52, 40); g.closePath(); g.fill();
    } else if (key === 'slow') {
      g.moveTo(28, 12); g.lineTo(68, 12); g.lineTo(52, 48); g.lineTo(68, 84); g.lineTo(28, 84); g.lineTo(44, 48); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(36, 78); g.lineTo(60, 78); g.lineTo(48, 62); g.closePath(); g.fill();
    } else if (key === 'jet') {
      g.moveTo(48, 54); g.quadraticCurveTo(30, 30, 6, 32); g.quadraticCurveTo(16, 58, 42, 68); g.closePath();
      g.moveTo(48, 54); g.quadraticCurveTo(66, 30, 90, 32); g.quadraticCurveTo(80, 58, 54, 68); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(48, 20); g.lineTo(48, 82); g.stroke();
    } else if (key === 'blast') {
      for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, r = i % 2 ? 22 : 42; g.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); }
      g.closePath(); g.fill();
    } else if (key === 'double') {
      g.font = '900 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('x2', 48, 52);
    } else if (key === 'freeze') {
      // Snowflake
      for (var fi = 0; fi < 6; fi++) {
        var fa = fi * Math.PI / 3;
        g.moveTo(48, 48); g.lineTo(48 + Math.cos(fa) * 34, 48 + Math.sin(fa) * 34);
        g.moveTo(48 + Math.cos(fa) * 20, 48 + Math.sin(fa) * 20);
        g.lineTo(48 + Math.cos(fa) * 20 + Math.cos(fa + 0.9) * 10, 48 + Math.sin(fa) * 20 + Math.sin(fa + 0.9) * 10);
      }
      g.stroke();
    } else if (key === 'strength') {
      // Fist / flex
      g.moveTo(28, 70); g.lineTo(28, 40); g.lineTo(40, 28); g.lineTo(56, 28); g.lineTo(68, 40); g.lineTo(68, 70);
      g.lineTo(56, 78); g.lineTo(40, 78); g.closePath(); g.fill();
      g.beginPath(); g.arc(48, 22, 12, 0, Math.PI * 2); g.fill();
    } else if (key === 'fireball') {
      g.moveTo(48, 12); g.quadraticCurveTo(72, 40, 48, 88); g.quadraticCurveTo(24, 40, 48, 12); g.fill();
      g.beginPath(); g.moveTo(48, 28); g.quadraticCurveTo(60, 48, 48, 72); g.quadraticCurveTo(36, 48, 48, 28); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1;
    } else if (key === 'energy') {
      g.arc(48, 48, 28, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(48, 48, 14, 0, Math.PI * 2); g.fill();
      for (var ei = 0; ei < 8; ei++) {
        var ea = ei * Math.PI / 4;
        g.beginPath(); g.moveTo(48 + Math.cos(ea) * 18, 48 + Math.sin(ea) * 18);
        g.lineTo(48 + Math.cos(ea) * 38, 48 + Math.sin(ea) * 38); g.stroke();
      }
    } else {
      g.moveTo(30, 84); g.lineTo(66, 74); g.lineTo(30, 64); g.lineTo(66, 54); g.lineTo(30, 44); g.stroke();
      g.beginPath(); g.moveTo(48, 36); g.lineTo(48, 8); g.moveTo(34, 20); g.lineTo(48, 8); g.lineTo(62, 20); g.stroke();
    }
    return c;
  }
  LD.puCanvas = function (k) { return cache[k] || (cache[k] = draw(k)); };
  LD.puURL = function (k) { var c = LD.puCanvas(k); return c._url || (c._url = c.toDataURL('image/png')); };

  var S = function (d) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  LD.SVG = {
    hero: S('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'),
    track: S('<path d="M9 3 4 21M15 3l5 18M12 5v3M12 11v3M12 17v3"/>'),
    mode: S('<path d="M5 21V4M5 4h13l-2.5 4.5L18 13H5"/>'),
    power: S('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    gear: S('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
    pause: S('<path d="M8 5v14M16 5v14"/>'),
    close: S('<path d="M6 6l12 12M18 6 6 18"/>'),
    left: S('<path d="M15 5 8 12l7 7"/>'),
    right: S('<path d="M9 5l7 7-7 7"/>'),
    play: S('<path d="M7 4l13 8-13 8z"/>')
  };
})();
