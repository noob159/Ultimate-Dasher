/* Boss voice: the boss talks (speech synthesis + captions) and your hero answers back.
   Every conversation is assembled from random pools, so no two fights sound the same. */
(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var $ = LD.$, G = LD.game;
  var synth = window.speechSynthesis || null;

  /* ---------- helpers ---------- */
  // Always Math.random: the Daily Run seeds LD.rand, which would make the chat identical every time.
  function rnd(n) { return Math.floor(Math.random() * n); }
  var recent = {};
  function pick(pool, key) {
    if (!pool || !pool.length) return '';
    var seen = recent[key] || (recent[key] = []), s, tries = 0;
    do { s = pool[rnd(pool.length)]; tries++; } while (seen.indexOf(s) >= 0 && tries < 12);
    seen.push(s); if (seen.length > Math.min(6, pool.length - 1)) seen.shift();
    return s;
  }
  function fill(s, v) {
    return s.replace(/\{(\w+)\}/g, function (_, k) { return v[k] != null ? v[k] : ''; });
  }

  /* ---------- the script bank ---------- */
  // Boss openers carry a mood; the hero's answer is picked to match it.
  var BOSS = {
    GRIM: {
      voice: { g: 'm', skip: 0, pitch: 0.8, rate: 0.92, hz: 85 },
      open: [
        ['threat', 'So. {hero}. You came all this way just to lose.'],
        ['threat', 'I have crushed {n} runners today. You are next, {hero}.'],
        ['threat', 'Every step you took led you here. To me.'],
        ['mock', 'Tiny little {hero}. I almost stepped on you.'],
        ['mock', 'Is that your best speed? I have seen snails with more spirit.'],
        ['boast', 'Mountains bow to me. Why would you be any different?'],
        ['boast', 'I have stood here for a thousand years. I am not leaving.'],
        ['bargain', 'Turn back now, {hero}, and I might let you keep your coins.'],
        ['bargain', 'Give me your power-ups and I will let you live. Maybe.'],
        ['question', 'Do you even know what waits at the end of this lane?'],
        ['question', 'Tell me, {hero}. Are you brave, or just lost?'],
        ['question', 'You are {dist} meters from home. Do you think you can run back?']
      ],
      close: [
        'Enough talk. Come and fall.',
        'Then let the ground shake!',
        'I will enjoy this.',
        'Show me what you have, little one.',
        'Hmph. We shall see.',
        'Prepare yourself!'
      ],
      taunt: [
        'Is that all?', 'You cannot hide from me.', 'Kneel!', 'My patience is thin.',
        'The ground itself hates you.', 'Run faster, little hero.', 'I felt nothing.'
      ],
      half: ['Impressive... but now I am angry!', 'You scratched me. That was a mistake.', 'Enough games!'],
      die: ['Impossible... I was mountain...', 'Fall... fall... I fall...', 'You... beat... me?']
    },
    CINDER: {
      voice: { g: 'f', skip: 0, pitch: 1.02, rate: 1.05, hz: 215 },
      open: [
        ['mock', 'Ooh, a little {hero}! Come closer, I do not bite. Much.'],
        ['mock', 'Cute outfit, {hero}. It will look great on fire.'],
        ['mock', 'Hee hee! You really thought you could dodge me?'],
        ['threat', 'I am going to toast you like a marshmallow!'],
        ['threat', 'Lovely day for a barbecue. You are the main course.'],
        ['threat', 'Do you smell smoke? That is your future.'],
        ['boast', 'I am the hottest thing in this whole world. Literally.'],
        ['boast', 'Nobody has passed me. Not one of them. They are all ash.'],
        ['bargain', 'Dance for me, {hero}, and I might go easy on you.'],
        ['bargain', 'One little hug? Just one. I promise it only hurts a lot.'],
        ['question', 'Quick question, {hero}. How do you feel about flames?'],
        ['question', '{dist} meters, hmm? Was it worth it?']
      ],
      close: [
        'Let us play, then!',
        'Hee hee hee! Here I come!',
        'Try not to burn too fast!',
        'Catch me if you can. Actually, do not.',
        'Ready or not, fireworks!',
        'Smile, {hero}! It is bright!'
      ],
      taunt: [
        'Burn, baby, burn!', 'Too slow, too slow!', 'Hee hee hee!', 'Feeling warm?',
        'Dodge this! Oh wait, you cannot!', 'Sweet dreams are over!', 'I am just getting started!'
      ],
      half: ['Ouch! Okay, now I am really mad!', 'Hey! That was my favorite hair!', 'Fine. Full power!'],
      die: ['Nooo, my flames... fizzzle...', 'I was too hot to lose...', 'Ahh... I am going out...']
    },
    WRAITH: {
      voice: { g: 'm', skip: 1, pitch: 0.9, rate: 0.86, hz: 110 },
      open: [
        ['threat', 'The cold... has been waiting for you, {hero}.'],
        ['threat', 'Your warmth fades... I can feel it already.'],
        ['threat', 'I know your name, {hero}. I have heard it in the dark.'],
        ['mock', 'So small. So brief. Like a candle in the wind.'],
        ['mock', 'You run, but the void runs faster.'],
        ['boast', 'Stars die. Worlds freeze. I remain.'],
        ['boast', 'I have swallowed {n} runners. They never made a sound.'],
        ['bargain', 'Stop running, {hero}. Rest. It is so quiet here.'],
        ['bargain', 'Close your eyes. It will be over soon.'],
        ['question', 'Do you hear it, {hero}? The silence between the stars?'],
        ['question', 'Why do you run? Nothing ever escapes me.'],
        ['question', '{dist} meters... and for what?']
      ],
      close: [
        'Then... come into the dark.',
        'Silence will take you.',
        'Soon... very soon.',
        'Let us see how long you last.',
        'The cold begins.',
        'Shhhh... it is time.'
      ],
      taunt: [
        'Freeze...', 'The cold claims all.', 'Nowhere to run.', 'Fade away...',
        'I am patient...', 'Your light grows dim.', 'Sleep.'
      ],
      half: ['You wound me... but the void does not bleed.', 'Cold... so cold... and so angry.', 'Do not mistake pain for weakness.'],
      die: ['The silence... takes me too...', 'Warmth... how strange...', 'So that is... what light feels like...']
    }
  };

  // Hero replies, matched to the boss's mood.
  var HERO = {
    threat: [
      'Not today, {boss}!', 'You talk big for someone about to lose.', 'I have outrun scarier things than you.',
      'Bring it, {boss}. I am not afraid.', 'Then I will just have to win, huh?', 'Threats do not slow me down!'
    ],
    mock: [
      'Hey! I am bigger on the inside!', 'Careful {boss}, your insults are showing.', 'Wow, did you write that yourself?',
      'Say that again after I dodge you!', 'Laugh now, {boss}. I am fast.', 'Ha! Good one. Still beating you.'
    ],
    boast: [
      'Everybody falls eventually, {boss}.', 'Big talk. I will carry that for you.',
      'Records are made to be broken!', 'Then I will be the first!', 'Sounds lonely up there.', 'Impressive. Still going to win.'
    ],
    bargain: [
      'No deal, {boss}. I like my coins.', 'Nice try. The answer is no!', 'I do not trade with bosses.',
      'How about you let me pass instead?', 'Keep your offer. I am winning.', 'Hmm... let me think. No!'
    ],
    question: [
      'Both! Mostly brave. A little lost.', 'I am not lost. I am dashing!', 'Home is right after you, {boss}.',
      'I will tell you after I win.', 'Good question. Watch this!', 'Only one way to find out!'
    ]
  };
  // A little personality per hero, mixed in about half the time.
  var HERO_QUIPS = {
    volt: ['Beep boop. Boss detected. Calculating victory.', 'My circuits say you lose, {boss}.', 'Loading courage... done!'],
    astro: ['I have fought aliens bigger than you!', 'Houston, we have a {boss}.', 'Hopping over you in three, two, one!'],
    shade: ['You will not even see me coming.', 'Silent steps, sharp claws.', 'Ninja rule one: never lose.'],
    ember: ['Ha! I am a fox. I do fire for fun.', 'Nice flames, {boss}. Mine are better.', 'You are not the only one with a hot tail!'],
    nova: ['Sorry {boss}, this stage is mine!', 'Twin tails, double the trouble!', 'This next song is called your defeat!'],
    titan: ['My shield has seen worse than you!', 'For honor, and for coins!', 'Stand back, villain. This knight is ready.'],
    rex: ['Rawr! That is dino for I am not scared.', 'I eat bosses for breakfast!', 'Rawr means good luck. To me!'],
    frost: ['I am a penguin. Cold does not bother me.', 'Waddle waddle... boom!', 'You call that cold? I call that Tuesday.']
  };
  var HERO_TAUNT = [
    'Is that all you have?', 'Too slow, {boss}!', 'Missed me!', 'Nice try!', 'Is that your best shot?',
    'Is it getting hot in here, {boss}?', 'You call that an attack?', 'Keep it coming!'
  ];
  var HERO_WIN = [
    'And that is how it is done!', 'Told you. Not today.', 'Easy. Next!', 'Whew. That was close.', 'Good game, {boss}.',
    'I did say I would win.'
  ];

  /* ---------- voice profiles ---------- */
  // Pitch and rate stay close to 1.0: extreme values are what make speech engines sound robotic.
  // hz is the pitch of the built-in fallback voice used when the phone has no speech engine at all.
  var HERO_VOICE = {
    volt: { g: 'm', pitch: 1.0, rate: 1.05, hz: 170 }, astro: { g: 'f', pitch: 1.2, rate: 1.05, hz: 260 },
    shade: { g: 'm', pitch: 1.05, rate: 1.0, hz: 150 }, ember: { g: 'f', pitch: 1.12, rate: 1.05, hz: 240 },
    nova: { g: 'f', pitch: 1.25, rate: 1.08, hz: 280 }, titan: { g: 'm', pitch: 0.92, rate: 0.98, hz: 130 },
    rex: { g: 'm', pitch: 1.12, rate: 1.1, hz: 190 }, frost: { g: 'f', pitch: 1.18, rate: 1.05, hz: 250 }
  };
  // How each feeling is performed. dp/dr shift pitch and rate, jit is random wobble, pause is extra silence
  // between phrases, fall drops the pitch at the end of a sentence, alt makes it sing-song.
  var EMO = {
    menace:  { dp: -0.04, dr: -0.08, jit: 0.03, pause: 140, fall: 0.12, vol: 1 },
    mock:    { dp: 0.06, dr: 0.04, jit: 0.07, pause: -40, fall: 0, alt: 0.09, vol: 1 },
    angry:   { dp: 0.03, dr: 0.10, jit: 0.05, pause: -20, fall: 0.04, excl: 0.08, vol: 1 },
    whisper: { dp: -0.02, dr: -0.10, jit: 0.03, pause: 200, fall: 0.08, vol: 0.85 },
    proud:   { dp: 0, dr: -0.05, jit: 0.04, pause: 90, fall: 0.06, vol: 1 },
    pain:    { dp: -0.05, dr: -0.22, jit: 0.04, pause: 260, fall: 0.14, decline: 0.07, vol: 0.9 },
    bold:    { dp: 0.04, dr: 0.06, jit: 0.05, pause: 0, fall: 0.03, vol: 1 },
    sassy:   { dp: 0.07, dr: 0.07, jit: 0.07, pause: -30, fall: 0, alt: 0.06, vol: 1 },
    relief:  { dp: 0.03, dr: -0.02, jit: 0.04, pause: 60, fall: 0.05, vol: 1 }
  };
  // The boss's default mood, and how a mood from the script is bent to suit each boss.
  var BOSS_MOOD = {
    GRIM: { base: 'menace', map: {} },
    CINDER: { base: 'mock', map: { menace: 'mock', proud: 'mock', whisper: 'mock' } },
    WRAITH: { base: 'whisper', map: { menace: 'whisper', mock: 'whisper', proud: 'whisper' } }
  };
  function bossEmo(name, e) { var m = (BOSS_MOOD[name] || BOSS_MOOD.GRIM); return m.map[e] || e || m.base; }
  var OPEN_MOOD = { threat: 'menace', mock: 'mock', boast: 'proud', bargain: 'whisper', question: 'menace' };

  /* ---------- speech engines ---------- */
  // 1) the phone's native text-to-speech (Android APK, via the Capacitor plugin)
  // 2) the browser's speechSynthesis (works over HTTPS)
  // 3) a built-in voice synth, so the boss is never silent even if the phone has no speech engine
  var voices = [], nativeVoices = [], natFails = 0, natFailT = 0, webFails = 0, webEverStarted = false;
  var natLang = 'en-US', natLangAsked = false, lastEngine = 'none', lastErr = '';
  var nativePlugin;
  function nativeTTS() {
    if (nativePlugin !== undefined) return nativePlugin;
    var C = window.Capacitor;
    if (!C) return null;                                   // plain web page: nothing to find, ask again later
    nativePlugin = null;
    try {
      if (C.isNativePlatform ? C.isNativePlatform() : (C.getPlatform && C.getPlatform() !== 'web')) {
        nativePlugin = (C.Plugins && C.Plugins.TextToSpeech) || (C.registerPlugin && C.registerPlugin('TextToSpeech')) || null;
      }
    } catch (e) { nativePlugin = null; }
    return nativePlugin;
  }
  function loadVoices() {
    if (synth) { try { voices = synth.getVoices() || []; } catch (e) { voices = []; } }
    var n = nativeTTS();
    if (n && n.getSupportedVoices && !nativeVoices.length) {
      try { n.getSupportedVoices().then(function (r) { nativeVoices = (r && r.voices) || []; }).catch(function () {}); } catch (e) {}
    }
  }
  // Ask the phone which languages its engine really has, so a missing en-US never silences the boss.
  function findLang() {
    var n = nativeTTS();
    if (!n || natLangAsked || !n.getSupportedLanguages) return;
    natLangAsked = true;
    try {
      n.getSupportedLanguages().then(function (r) {
        var L = (r && r.languages) || [];
        var us = L.filter(function (x) { return /^en[-_]US$/i.test(x); })[0];
        var en = L.filter(function (x) { return /^en/i.test(x); })[0];
        natLang = us || en || natLang;
      }).catch(function (e) { natLangAsked = false; lastErr = String((e && e.message) || e); });
    } catch (e) { natLangAsked = false; }
  }
  loadVoices(); findLang();
  if (synth) { try { synth.addEventListener('voiceschanged', loadVoices); } catch (e) { synth.onvoiceschanged = loadVoices; } }
  setTimeout(function () { loadVoices(); findLang(); }, 1500); // the native plugin can register a moment after the page loads

  var RE_MALE = /(guy|davis|ryan|christopher|eric|brian|andrew|roger|steffan|daniel|alex|aaron|fred|male|david|mark|george|james|rishi|oliver|arthur|thomas|gordon|tom)/i;
  var RE_FEM = /(aria|jenny|michelle|sonia|samantha|karen|zira|susan|hazel|victoria|moira|female|emma|libby|tessa|serena|allison|ava|nicky|catherine|fiona|kate|joanna|salli|zoe|heather)/i;
  var RE_GOOD = /(natural|neural|online|premium|enhanced|siri|wavenet|studio|network)/i;
  var RE_BAD = /(compact|espeak|novelty|bad news|bubbles|zarvox|whisper|trinoids|cellos|boing|organ|bells|albert|junior|ralph|kathy|good news|deranged|hysterical|pipe|superstar|wobble)/i;
  function vkey(v) { return v.voiceURI || v.name; }
  function score(v, g) {
    var s = 0, n = v.name || '', lang = v.lang || '';
    if (/^en[-_]us/i.test(lang)) s += 3; else if (/^en[-_](gb|au|ca|ie|za|in)/i.test(lang)) s += 2; else if (/^en/i.test(lang)) s += 1; else return -99;
    if (RE_GOOD.test(n)) s += 6;
    if (/google|microsoft/i.test(n)) s += 2;
    if (RE_BAD.test(n)) s -= 10;
    var m = RE_MALE.test(n) && !/female/i.test(n), f = RE_FEM.test(n);
    if (g === 'm') s += m ? 5 : (f ? -5 : 0); else s += f ? 5 : (m ? -5 : 0);
    return s;
  }
  // Best-sounding voice of the wanted gender that has not been given to the other speaker.
  function pickVoice(list, g, used, skip) {
    var r = list.map(function (v, i) { return { v: v, i: i, s: score(v, g) }; }).filter(function (x) { return x.s > -50; })
      .sort(function (a, b) { return b.s - a.s; });
    var free = r.filter(function (x) { return used.indexOf(vkey(x.v)) < 0; });
    if (free.length) r = free;
    var x = r[Math.min(skip || 0, r.length - 1)];
    if (x) used.push(vkey(x.v));
    return x || null;
  }
  function chooseVoices(profs) {
    loadVoices();
    var usedW = [], usedN = [];
    return profs.map(function (p) {
      var w = pickVoice(voices, p.g, usedW, p.skip), n = pickVoice(nativeVoices, p.g, usedN, p.skip);
      return { web: w ? w.v : null, nat: n ? n.i : undefined };
    });
  }

  // Fallback voice: vowel-formant "babble" with a speech-like melody. Needs no speech engine at all.
  var FORMANTS = { a: [800, 1200], e: [550, 1800], i: [320, 2300], o: [500, 900], u: [350, 700], y: [400, 2000] };
  var liveOsc = [];
  function babble(text, hz, rate, vol) {
    var ac = LD.audioCtx && LD.audioCtx();
    if (!ac || !LD.soundOn) return 0;
    var words = text.toLowerCase().split(/\s+/), total = 0, q = /\?\s*$/.test(text), ex = /!\s*$/.test(text);
    var sylls = [];
    words.forEach(function (w) {
      var s = w.match(/[bcdfghjklmnpqrstvwxz]*[aeiouy]+/g) || [];
      s.forEach(function (x, i) { sylls.push({ v: x.replace(/[^aeiouy]/g, '').slice(-1) || 'a', end: i === s.length - 1 }); });
    });
    var t = ac.currentTime + 0.03, t0 = t, n = sylls.length, pace = 1 / Math.max(0.6, rate);
    sylls.forEach(function (s, i) {
      var prog = n > 1 ? i / (n - 1) : 0, dur = (0.075 + Math.random() * 0.03) * pace;
      var f0 = hz * (1 + 0.1 * Math.sin(i * 1.1) + (Math.random() - 0.5) * 0.07) * (q ? 1 + 0.4 * prog * prog : 1 - 0.2 * prog) * (ex && i % 3 === 0 ? 1.1 : 1);
      var fm = FORMANTS[s.v] || FORMANTS.a;
      try {
        var o = ac.createOscillator(), b1 = ac.createBiquadFilter(), b2 = ac.createBiquadFilter(), g = ac.createGain(), g2 = ac.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 0.96, t + dur);
        b1.type = b2.type = 'bandpass'; b1.frequency.value = fm[0]; b1.Q.value = 5; b2.frequency.value = fm[1]; b2.Q.value = 7; g2.gain.value = 0.55;
        var pk = 0.2 * (vol || 1) * (ex ? 1.15 : 1);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(b1); o.connect(b2); b1.connect(g); b2.connect(g2); g2.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + dur + 0.02);
        liveOsc.push(o); o.onended = function () { var k = liveOsc.indexOf(o); if (k >= 0) liveOsc.splice(k, 1); };
      } catch (e) {}
      t += dur + 0.018 + (s.end ? 0.05 * pace : 0);
    });
    total = (t - t0) * 1000;
    return total;
  }

  // Offline speech engine (eSpeak). Used when the phone gives the page no text-to-speech at all,
  // which is the case in "HTML to APK" style wrappers. Loaded on demand because the file is large.
  var isWV = /; wv\)/.test(navigator.userAgent || '');
  var esState = 0, esWaiters = [];                 // 0 not loaded, 1 loading, 2 ready, -1 failed
  function loadEspeak(cb) {
    if (esState === 2) { cb(true); return; }
    if (esState === -1) { cb(false); return; }
    if (cb) esWaiters.push(cb);
    if (esState === 1) return;
    esState = 1;
    function done(ok) { esState = ok ? 2 : -1; var w = esWaiters.splice(0); w.forEach(function (f) { f(ok); }); }
    try {
      var sc = document.createElement('script');
      sc.src = 'espeak-bundle.js';
      sc.onload = function () {
        try {
          window.meSpeak.loadConfig(window.__espeakData.config);
          window.meSpeak.loadVoice(window.__espeakData.voice);
          done(true);
        } catch (e) { lastErr = 'offline voice: ' + e; done(false); }
      };
      sc.onerror = function () { lastErr = 'offline voice file missing (espeak-bundle.js)'; done(false); };
      document.head.appendChild(sc);
    } catch (e) { lastErr = String(e); done(false); }
  }
  // Speak with eSpeak: render to audio, then play it through the game's own audio context.
  // cb(ok, ms) where ms is how long the sound lasts.
  function viaEspeak(c, prof, cb) {
    loadEspeak(function (ok) {
      var ac = LD.audioCtx && LD.audioCtx();
      if (!ok || !ac || !LD.soundOn) { cb(false); return; }
      try {
        var pitch = Math.max(5, Math.min(95, Math.round(c.pitch * 48 + (prof.g === 'f' ? 20 : -10))));
        var bytes = window.meSpeak.speak(c.t, { rawdata: 'array', pitch: pitch, speed: Math.round(165 * c.rate), amplitude: 100, wordgap: 1 });
        if (!bytes || !bytes.length) { lastErr = 'offline voice made no audio'; cb(false); return; }
        var buf = new Uint8Array(bytes).buffer;
        var play = function (ab) {
          var src = ac.createBufferSource(), g = ac.createGain();
          src.buffer = ab; g.gain.value = 1.4 * (c.vol || 1);
          src.connect(g); g.connect(ac.destination);
          src.onended = function () { var k = liveSrc.indexOf(src); if (k >= 0) liveSrc.splice(k, 1); };
          liveSrc.push(src); src.start(0);
          cb(true, ab.duration * 1000);
        };
        var p = ac.decodeAudioData(buf, play, function () { lastErr = 'offline voice decode failed'; cb(false); });
        if (p && p.catch) p.catch(function () {});
      } catch (e) { lastErr = 'offline voice: ' + e; cb(false); }
    });
  }
  var liveSrc = [];
  // Warm it up in the background where nothing else can talk (plain Android WebView).
  if (!nativeTTS() && (!synth || isWV)) setTimeout(function () { loadEspeak(function () {}); }, 2500);

  // Turn a line into short phrases, each with its own pitch / speed / pause, so it is performed rather than read.
  function plan(text, emoKey, prof) {
    var E = EMO[emoKey] || EMO.bold, out = [];
    var sentences = text.replace(/\.\.\./g, '…').match(/[^.!?…]+[.!?…]*/g) || [text];
    sentences.forEach(function (sent) {
      var s = sent.trim(); if (!s) return;
      var end = s.slice(-1), q = end === '?', ex = end === '!', el = end === '…';
      var parts = s.match(/[^,;:]+[,;:]?/g) || [s];
      parts.forEach(function (part, pi) {
        var t = part.replace(/[…]/g, '...').trim(); if (!t) return;
        var last = pi === parts.length - 1;
        var pitch = prof.pitch + E.dp + (Math.random() * 2 - 1) * E.jit - 0.025 * pi;
        if (E.alt) pitch += (out.length % 2 ? E.alt : -E.alt);
        if (E.decline) pitch -= E.decline * out.length;
        var rate = prof.rate * (1 + E.dr) + (Math.random() * 2 - 1) * 0.04;
        var pause = last ? (q ? 330 : ex ? 260 : el ? 520 : 300) + E.pause : 120 + E.pause;
        if (last) {
          if (ex) { pitch += (E.excl || 0.06) + 0.04; rate *= 1.05; }
          else if (el) { rate *= 0.85; pitch -= 0.03; }
          else if (!q) pitch -= E.fall * 0.6;
        }
        if (/^(hee[ ,]*)+[!.]*$/i.test(t)) {            // a laugh: short, bright, quick
          var n = (t.match(/hee/gi) || []).length;
          for (var k = 0; k < n; k++) out.push({ t: 'Hee', pitch: prof.pitch + 0.3 + Math.random() * 0.1, rate: 1.45, pause: 60, vol: 1 });
          out[out.length - 1].pause = pause; return;
        }
        if (q && last) {                                 // let a question lift at the end
          var w = t.split(/\s+/);
          if (w.length >= 3) {
            var tail = w.splice(-2).join(' ');
            out.push({ t: w.join(' '), pitch: pitch, rate: rate, pause: 0, vol: E.vol });
            out.push({ t: tail, pitch: pitch + 0.2, rate: rate * 0.92, pause: pause, vol: E.vol });
            return;
          }
          pitch += 0.15;
        }
        out.push({ t: t, pitch: pitch, rate: rate, pause: pause, vol: E.vol });
      });
    });
    out.forEach(function (c) { c.pitch = Math.max(0.5, Math.min(1.7, c.pitch)); c.rate = Math.max(0.6, Math.min(1.5, c.rate)); c.pause = Math.max(0, c.pause); });
    return out;
  }

  /* ---------- on-screen conversation ---------- */
  var box = $('talk'), seq = 0, busy = false, lastEnd = -1e9, hideT = 0, safety = 0, starter = 0;

  function bubble(who, name, text, col) {
    if (!box) return;
    clearTimeout(hideT);
    box.classList.add('on');
    var b = document.createElement('div');
    b.className = 'say ' + who;
    b.style.setProperty('--sc', col);
    var n = document.createElement('small'); n.textContent = name;
    var p = document.createElement('p'); p.textContent = text;
    b.appendChild(n); b.appendChild(p);
    box.appendChild(b);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    for (var i = 0; i < box.children.length; i++) box.children[i].classList.toggle('old', i < box.children.length - 1);
  }
  function clearBox(delay) {
    clearTimeout(hideT);
    hideT = setTimeout(function () {
      if (!box) return;
      box.classList.remove('on');
      setTimeout(function () { if (!box.classList.contains('on')) box.innerHTML = ''; }, 400);
    }, delay || 0);
  }

  function audible() { return !!(LD.soundOn && LD.settings.voice !== false); }

  // Speak one phrase with whichever engine works; always calls cb exactly once.
  function speakChunk(c, prof, sel, cb) {
    var done = false, tm = 0, est = 450 + c.t.length * 90 / c.rate;
    function fin() { if (done) return; done = true; clearTimeout(tm); cb(); }
    function babbleNow() { lastEngine = 'fallback'; var ms = babble(c.t, prof.hz, c.rate, c.vol); clearTimeout(tm); tm = setTimeout(fin, (ms || est * 0.8) + 40); }
    function viaBabble() {
      if (done) return;
      viaEspeak(c, prof, function (ok, ms) {
        if (done) return;
        if (ok) { lastEngine = 'espeak'; clearTimeout(tm); tm = setTimeout(fin, ms + 120); }
        else babbleNow();
      });
    }
    tm = setTimeout(fin, est * 2 + 1500);                   // nothing may ever stall the conversation
    if (!audible()) { clearTimeout(tm); tm = setTimeout(fin, est * 0.75); return; }

    var nat = nativeTTS();
    if (nat && natFails >= 3 && Date.now() - natFailT > 20000) natFails = 2;   // give the phone voice another chance
    if (nat && natFails < 3) {
      var tries = 0;
      (function go() {
        if (done) return;
        var t0 = Date.now();
        var o = { text: c.t, lang: natLang, rate: c.rate, pitch: c.pitch, volume: Math.min(1, c.vol), queueStrategy: 0 };
        if (sel && sel.nat != null && nativeVoices.length) o.voice = sel.nat;
        try {
          nat.speak(o).then(function () {
            if (c.t.length > 8 && Date.now() - t0 < 150) { natFails++; natFailT = Date.now(); lastErr = 'engine returned instantly'; viaBabble(); }
            else { natFails = 0; lastEngine = 'phone'; fin(); }
          }).catch(function (e) {
            lastErr = String((e && (e.message || e.code)) || e);
            if (tries++ < 1) { setTimeout(go, 600); return; }      // the engine may still be starting up
            natFails++; natFailT = Date.now(); viaBabble();
          });
        } catch (e) { lastErr = String(e); natFails++; natFailT = Date.now(); viaBabble(); }
      })();
      return;
    }
    if (synth && !isWV && webFails < 3) {
      try {
        var u = new SpeechSynthesisUtterance(c.t), started = false;
        if (sel && sel.web) { u.voice = sel.web; u.lang = sel.web.lang; } else u.lang = 'en-US';
        u.pitch = c.pitch; u.rate = c.rate; u.volume = Math.min(1, c.vol);
        u.onstart = function () { started = true; webEverStarted = true; webFails = 0; lastEngine = 'browser'; };
        u.onend = fin;
        u.onerror = function (ev) { lastErr = 'browser: ' + ((ev && ev.error) || 'error'); try { synth.cancel(); } catch (e) {} viaBabble(); };
        synth.speak(u);
        // Some WebViews expose speechSynthesis but never start it. The first start can be slow, so wait longer then.
        setTimeout(function () {
          if (done || started) return;
          webFails++; lastErr = 'browser voice did not start';
          try { synth.cancel(); } catch (e) {}
          viaBabble();
        }, webEverStarted ? 2200 : 4500);
        return;
      } catch (e) { webFails++; lastErr = String(e); }
    }
    viaBabble();
  }

  // Perform a whole line: phrase by phrase, with the pauses a person would take.
  function speakLine(text, emo, prof, sel, done) {
    var chunks = plan(text, emo, prof), i = 0, my = seq;
    (function next() {
      if (my !== seq) return;
      if (i >= chunks.length) { done(); return; }
      var c = chunks[i++];
      speakChunk(c, prof, sel, function () { if (my === seq) setTimeout(next, c.pause); });
    })();
  }

  // lines: [{ who:'boss'|'hero', text }]
  function play(lines, ctx, after) {
    var my = ++seq, i = 0;
    busy = true;
    function next() {
      if (my !== seq) return;
      if (i >= lines.length) { busy = false; lastEnd = performance.now(); clearBox(1100); if (after) after(); return; }
      var L = lines[i++], boss = L.who === 'boss';
      bubble(boss ? 'boss' : 'hero', boss ? ctx.boss : ctx.hero, L.text, boss ? ctx.bossCol : ctx.heroCol);
      speakLine(L.text, L.emo, boss ? ctx.bossProf : ctx.heroProf, boss ? ctx.sel[0] : ctx.sel[1], function () { if (my === seq) setTimeout(next, 240); });
    }
    next();
  }

  function hex(c) { return '#' + ('000000' + (c || 0).toString(16)).slice(-6); }
  function context(bossName, auraCol) {
    var sk = LD.SKINS[LD.skinIndex] || { id: 'volt', name: 'Hero', c1: 0x25f4ee };
    var run = LD.getRun(), bp = (BOSS[bossName] || BOSS.GRIM).voice, hp = HERO_VOICE[sk.id] || HERO_VOICE.volt;
    return {
      boss: bossName, bossProf: bp, bossCol: hex(auraCol), sel: chooseVoices([bp, hp]),
      hero: sk.name, heroId: sk.id, heroProf: hp, heroCol: hex(sk.c1),
      vars: { hero: sk.name, boss: bossName, dist: Math.max(100, Math.round(run.dist / 10) * 10), n: 3 + rnd(40) }
    };
  }
  function cancelAll() {
    seq++; busy = false; clearTimeout(starter); clearTimeout(safety);
    if (synth) { try { synth.cancel(); } catch (e) {} }
    var nt = nativeTTS(); if (nt && nt.stop) { try { nt.stop().catch(function () {}); } catch (e) {} }
    liveOsc.slice().forEach(function (o) { try { o.stop(0); } catch (e) {} });
    liveSrc.slice().forEach(function (o) { try { o.stop(0); } catch (e) {} }); liveSrc = [];
    clearBox(0);
  }

  /* ---------- public API ---------- */
  var V = LD.voice = {
    busy: function () { return busy; },
    // Short opening exchange: boss line, hero reply, boss closer.
    intro: function (info) {
      var name = info.name, B = BOSS[name] || BOSS.GRIM, c = context(name, info.aura), v = c.vars;
      cancelAll();
      var o = B.open[rnd(B.open.length)];
      // avoid repeating the same opener back to back
      for (var t = 0; t < 8 && recent.open === o[1]; t++) o = B.open[rnd(B.open.length)];
      recent.open = o[1];
      var reply = (Math.random() < 0.5 && HERO_QUIPS[c.heroId]) ? pick(HERO_QUIPS[c.heroId], 'q' + c.heroId) : pick(HERO[o[0]], 'h' + o[0]);
      var lines = [{ who: 'boss', emo: bossEmo(name, OPEN_MOOD[o[0]]), text: fill(o[1], v) }, { who: 'hero', emo: (o[0] === 'mock' || reply === undefined) ? 'sassy' : 'bold', text: fill(reply, v) }];
      if (Math.random() < 0.85) lines.push({ who: 'boss', emo: bossEmo(name, 'angry'), text: fill(pick(B.close, 'c' + name), v) });
      starter = setTimeout(function () { play(lines, c); }, 900);
      busy = true; // reserve so spawn-time taunts do not talk over the intro
    },
    // Mid-fight shout, sometimes answered. Skipped while talking or too soon after.
    taunt: function (name, auraCol) {
      if (busy || performance.now() - lastEnd < 12000) return;
      var B = BOSS[name] || BOSS.GRIM, c = context(name, auraCol);
      var lines = [{ who: 'boss', emo: bossEmo(name), text: fill(pick(B.taunt, 't' + name), c.vars) }];
      if (Math.random() < 0.6) lines.push({ who: 'hero', emo: 'sassy', text: fill(pick(HERO_TAUNT, 'ht'), c.vars) });
      play(lines, c);
    },
    // Boss drops to half health.
    half: function (name, auraCol) {
      var B = BOSS[name] || BOSS.GRIM, c = context(name, auraCol);
      cancelAll();
      play([{ who: 'boss', emo: 'angry', text: fill(pick(B.half, 'x' + name), c.vars) }], c);
    },
    // Last words, hero answers.
    defeat: function (name, auraCol) {
      var B = BOSS[name] || BOSS.GRIM, c = context(name, auraCol);
      cancelAll();
      play([{ who: 'boss', emo: 'pain', text: fill(pick(B.die, 'd' + name), c.vars) }, { who: 'hero', emo: 'relief', text: fill(pick(HERO_WIN, 'w'), c.vars) }], c);
    },
    stop: cancelAll,
    // Settings > Test voice: speaks one line and reports which engine really made the sound.
    test: function (report) {
      cancelAll(); LD.ensureAudio();
      var hp = HERO_VOICE.volt, c = { t: 'Voice check. Can you hear me?', pitch: 1, rate: 1, vol: 1 }, sel = chooseVoices([hp])[0];
      lastErr = ''; natFails = 0; webFails = 0; lastEngine = 'none';
      var was = LD.settings.voice, wasSnd = LD.soundOn;
      LD.settings.voice = true; LD.soundOn = true;
      speakChunk(c, hp, sel, function () {
        LD.settings.voice = was; LD.soundOn = wasSnd;
        var names = { phone: 'Phone voice: working', browser: 'Browser voice: working', espeak: 'Offline voice: working (the phone gave the app no voice, so it uses its own)', fallback: 'Robot beep voice only (offline voice failed)', none: 'No sound produced' };
        report((names[lastEngine] || lastEngine) + (lastErr && lastEngine !== 'phone' && lastEngine !== 'browser' ? ' [' + lastErr + ']' : ''));
      });
    },
    // Called every frame: silence the chat whenever the run is not actively playing.
    tick: function () {
      if (G.state !== 'playing' && G.state !== 'countdown' && (busy || (box && box.classList.contains('on')))) cancelAll();
    }
  };
})();
