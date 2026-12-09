/* <pq-sticker> — "post-quantum panic attack*" die-cut sticker, as a drop-in web component.
   A portrait space-art card: the panic explodes in the middle around a screaming face,
   over an algorithm broken on a computer that doesn't exist yet.
   Usage:  <script src="pq-sticker.js" defer></script>
           <pq-sticker style="width:320px"></pq-sticker>
   Attributes:
     tagline="ready-ready. this week."   caption under the title
     motion="off"                        freeze all animation (also honours prefers-reduced-motion)
     tilt="off"                          no 3D tilt following the pointer
   Methods:
     el.toSVG()  -> standalone static SVG string (for print; outline the text in your print tool)
     el.boom()   -> set the panic off again (el.attack() does the same) */
(() => {
  if (customElements.get('pq-sticker')) return;

  const FONT = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap';
  const FF = "Fredoka, 'Baloo 2', 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif";
  const NS = 'http://www.w3.org/2000/svg';
  const CX = 200, CY = 205; // heart of the explosion
  const f = n => +n.toFixed(1);

  // seeded, so every sticker is the same printed object
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];

  // smooth blob through jittered points; listed indices become sharp spikes (nebula flames)
  const blob = (cx, cy, r, n, jit, spikes = [], spikeK = 1.7, rot = 0) => {
    const pts = Array.from({ length: n }, (_, i) => {
      const a = rot + i / n * Math.PI * 2;
      const k = spikes.includes(i) ? spikeK : 1 - jit + rnd() * jit * 2;
      return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k, spikes.includes(i)];
    });
    const mid = (p, q) => [f((p[0] + q[0]) / 2), f((p[1] + q[1]) / 2)];
    let d = `M${mid(pts[n - 1], pts[0])}`;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % n];
      d += p[2] ? ` L${f(p[0])},${f(p[1])} L${mid(p, q)}` : ` Q${f(p[0])},${f(p[1])} ${mid(p, q)}`;
    });
    return d + 'Z';
  };
  // jagged explosion ring
  const burst = (r, n, jit, rot) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = rot + i / (n * 2) * Math.PI * 2;
      const k = i % 2 ? 1 - jit * (.6 + rnd() * .4) : 1 + rnd() * jit * .5;
      d += `${i ? 'L' : 'M'}${f(CX + Math.cos(a) * r * k)},${f(CY + Math.sin(a) * r * k)}`;
    }
    return d + 'Z';
  };

  const SPARK = 'M0,-10 C1.2,-2.4 2.4,-1.2 10,0 C2.4,1.2 1.2,2.4 0,10 C-1.2,2.4 -2.4,1.2 -10,0 C-2.4,-1.2 -1.2,-2.4 0,-10Z';
  const TWINK = 'M0,-14 L1.4,-1.4 L14,0 L1.4,1.4 L0,14 L-1.4,1.4 L-14,0 L-1.4,-1.4Z';
  const M = { g: 'url(#gold)', s: 'url(#silver)', h: 'url(#holoS)' };

  // stars inside the dark hole of space
  const stars = Array.from({ length: 70 }, () => {
    const a = rnd() * Math.PI * 2, r = 30 + Math.sqrt(rnd()) * 160;
    const c = rnd() < .25 ? '#ffd54a' : rnd() < .2 ? '#8fe9ff' : '#fff';
    return `<circle cx="${f(CX + Math.cos(a) * r * 1.05)}" cy="${f(CY + Math.sin(a) * r)}" r="${(0.5 + rnd() * 1.3).toFixed(2)}" fill="${c}" opacity="${(0.4 + rnd() * 0.6).toFixed(2)}"/>`;
  }).join('');

  const sparkles = [
    [150, 52, .7, 'g', 0], [372, 116, .6, 'h', .3], [128, 160, .5, '#fff', 1.1], [276, 150, .55, 'g', 1.8],
    [40, 262, .6, 'g', 1.3], [290, 262, .5, 's', .9], [156, 322, .45, 'h', 2.0], [244, 44, .5, '#fff', .7],
    [338, 340, .45, 'h', 1.5], [100, 120, .4, 's', 2.4]
  ].map(([x, y, k, c, d]) =>
    `<g transform="translate(${x} ${y}) scale(${k})"><path class="tw" style="animation-delay:-${d}s" d="${SPARK}" fill="${M[c] || c}"/></g>`).join('');

  // big foil sparkles breaking out of the die-cut corners
  const BIG = [[372, 30, 2.3, 'gold'], [28, 470, 2, 'holoS']];
  const bigShadow = BIG.map(([x, y, k]) => `<g transform="translate(${x + 5} ${y + 8}) scale(${k})"><use href="#spk" fill="#000" opacity=".3"/></g>`).join('');
  const bigCut = BIG.map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><use href="#spk" fill="#fff" stroke="#fff" stroke-width="${(16 / k).toFixed(2)}" stroke-linejoin="round"/></g>`).join('');
  const bigFace = BIG.map(([x, y, k, m], i) => `<g transform="translate(${x} ${y}) scale(${k})"><use href="#spk" fill="url(#${m})" stroke="#24105e" stroke-width="${(1.5 / k).toFixed(2)}"/><g transform="translate(-2.5 -2.5) scale(.35)"><path class="tw" style="animation-delay:-${i * 1.2}s" d="${SPARK}" fill="#fff"/></g></g>`).join('');

  // explosion rays and embers
  const rays = Array.from({ length: 22 }, (_, i) => {
    const a = i / 22 * Math.PI * 2 + rnd() * .12, len = 95 + rnd() * 70, w = 2 + rnd() * 3.5;
    const x = Math.cos(a), y = Math.sin(a), px = -y * w, py = x * w;
    return `<path d="M${f(CX + px)},${f(CY + py)} L${f(CX + x * len)},${f(CY + y * len)} L${f(CX - px)},${f(CY - py)}Z" fill="url(#ray)" opacity="${(.55 + rnd() * .45).toFixed(2)}"/>`;
  }).join('');
  const embers = Array.from({ length: 16 }, () => {
    const a = rnd() * Math.PI * 2, r = 90 + rnd() * 45;
    return `<circle cx="${f(CX + Math.cos(a) * r)}" cy="${f(CY + Math.sin(a) * r * .95)}" r="${(1 + rnd() * 2.2).toFixed(1)}" fill="${pick(['#ffd23f', '#ff7a1a', '#fff3b0', '#ff3b5c'])}"/>`;
  }).join('');

  const svg = `
<svg xmlns="${NS}" viewBox="0 0 400 500" role="img" aria-labelledby="t">
  <title id="t">Sticker: post-quantum panic attack*, *broken by an algorithm for a computer that doesn't exist yet</title>
  <defs>
    <linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2fd0"/><stop offset="1" stop-color="#3a1a9e"/></linearGradient>
    <radialGradient id="hole" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#1d0d55"/><stop offset="1" stop-color="#0c0530"/></radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset=".25" stop-color="#ffd23f"/><stop offset=".5" stop-color="#d48f00"/><stop offset=".7" stop-color="#ffe57a"/><stop offset="1" stop-color="#b87300"/></linearGradient>
    <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#d7dce8"/><stop offset=".5" stop-color="#8e97ad"/><stop offset=".7" stop-color="#f1f3f8"/><stop offset="1" stop-color="#7c859b"/></linearGradient>
    <linearGradient id="holoS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc4ef"/><stop offset=".35" stop-color="#c7b0ff"/><stop offset=".65" stop-color="#9fe2ff"/><stop offset="1" stop-color="#b8ffe4"/></linearGradient>
    <linearGradient id="holo" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="200" y2="60" spreadMethod="reflect">
      <stop offset="0" stop-color="#ffc4ef"/><stop offset=".25" stop-color="#d2b6ff"/><stop offset=".5" stop-color="#9fe2ff"/><stop offset=".75" stop-color="#c2ffe8"/><stop offset="1" stop-color="#ffffff"/>
      <animateTransform attributeName="gradientTransform" type="translate" values="0 0;160 0;0 0" dur="9s" repeatCount="indefinite"/>
    </linearGradient>
    <linearGradient id="ray" gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e3f7ff"/><stop offset="1" stop-color="#c7b0ff" stop-opacity=".2"/></linearGradient>
    <radialGradient id="core" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fffbe6"/><stop offset="1" stop-color="#fff3b0"/></radialGradient>
    <linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9e4ff"/><stop offset=".42" stop-color="#e6f2c8"/><stop offset=".6" stop-color="#ffe066"/><stop offset="1" stop-color="#ffc21a"/></linearGradient>
    <linearGradient id="trail" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3b5c" stop-opacity="0"/><stop offset=".5" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ffd23f"/></linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="pan"><rect x="16" y="16" width="368" height="468" rx="24"/></clipPath>
    <path id="spk" d="${SPARK}"/>
    <path id="twk" d="${TWINK}"/>
  </defs>

  <!-- die-cut: flat offset shadow, white border, violet card -->
  <g class="drop"><rect x="9" y="12" width="392" height="492" rx="34" fill="#000" opacity=".3"/>${bigShadow}</g>
  <rect x="4" y="4" width="392" height="492" rx="34" fill="#fff"/>${bigCut}
  <rect x="16" y="16" width="368" height="468" rx="24" fill="url(#panel)"/>

  <g clip-path="url(#pan)">
    <!-- nebulae with flame spikes, and the dark hole of space they frame -->
    <path d="${blob(70, 120, 70, 9, .18, [2, 6], 1.8, .3)}" fill="#7a3fe6"/>
    <path d="${blob(340, 300, 72, 9, .18, [0, 4, 7], 1.75, .1)}" fill="#7a3fe6"/>
    <path d="${blob(330, 90, 55, 8, .2, [1, 5], 1.7)}" fill="#4d6af0"/>
    <path d="${blob(60, 300, 60, 8, .2, [3, 6], 1.7, .5)}" fill="#4d6af0"/>
    <path d="${blob(CX, CY, 150, 14, .12, [1, 5, 9, 12], 1.25)}" fill="url(#hole)"/>
    <path d="${blob(110, 70, 34, 7, .25, [2], 1.8)}" fill="#9b5cff" opacity=".85"/>
    <path d="${blob(305, 345, 30, 7, .25, [5], 1.8)}" fill="#9b5cff" opacity=".85"/>
    ${stars}

    <!-- frame line with corner twinkles, like a book cover -->
    <path d="M44,36 H182 M196,36 H204 M218,36 H356 M36,44 V306 M364,44 V306" stroke="#e9e2ff" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>
    <g transform="translate(36 36) scale(.75)"><use href="#twk" fill="#fff"/></g>
    <g transform="translate(364 36) scale(.75)"><use href="#twk" fill="#fff"/></g>

    <!-- swirling dashed orbits -->
    <g class="orbits" fill="none" stroke="#e9e2ff" stroke-width="2" stroke-linecap="round" stroke-dasharray="7 7" opacity=".8">
      <path d="M58,168 C90,120 150,96 196,96 S300,110 326,160"/>
      <path d="M78,262 C110,330 200,352 262,330 S340,268 330,236"/>
    </g>
    <g fill="#e9e2ff"><circle cx="58" cy="168" r="3"/><circle cx="326" cy="160" r="3"/><circle cx="78" cy="262" r="3"/></g>

    <!-- the panic, exploding -->
    <g class="boomwrap"><g class="boom">
      <g class="rays">${rays}</g>
      <path d="${burst(108, 15, .3, .1)}" fill="#e5391f"/>
      <path d="${burst(88, 13, .28, .35)}" fill="#ff6a1a"/>
      <path d="${burst(68, 12, .25, .05)}" fill="#ffb21f"/>
      <path d="${burst(50, 10, .22, .4)}" fill="#ffe36b"/>
      <circle cx="${CX}" cy="${CY}" r="36" fill="url(#core)"/>
      ${embers}
    </g></g>

    <!-- at the heart of it: a face screaming in fear -->
    <g class="scream">
      <circle cx="200" cy="208" r="42" fill="#24105e" opacity=".3" transform="translate(3 5)"/>
      <circle cx="200" cy="208" r="42" fill="url(#face)" stroke="#24105e" stroke-width="3"/>
      <path d="M170,190 a32,32 0 0,1 30,-21" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>
      <path d="M176,186 q9,-9 18,-3 M206,183 q9,-6 18,3" fill="none" stroke="#24105e" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="186" cy="201" rx="7.5" ry="10" fill="#fff" stroke="#24105e" stroke-width="2.5"/>
      <ellipse cx="214" cy="201" rx="7.5" ry="10" fill="#fff" stroke="#24105e" stroke-width="2.5"/>
      <circle cx="186" cy="202" r="2.6" fill="#24105e"/><circle cx="214" cy="202" r="2.6" fill="#24105e"/>
      <ellipse cx="200" cy="230" rx="8.5" ry="13" fill="#24105e"/>
      <ellipse cx="200" cy="236" rx="5" ry="5" fill="#ff5f7a"/>
      <path d="M233,180 q5,7 0,10 q-5,-3 0,-10Z" fill="#9fe2ff" stroke="#24105e" stroke-width="1.5"/>
      <g fill="#ffcc1a" stroke="#24105e" stroke-width="2.5" stroke-linejoin="round">
        <path d="M156,212 q-6,14 0,30 q6,10 14,6 q6,-4 4,-14 l-2,-22 q-2,-8 -8,-8 q-6,0 -8,8Z"/>
        <path d="M244,212 q6,14 0,30 q-6,10 -14,6 q-6,-4 -4,-14 l2,-22 q2,-8 8,-8 q6,0 8,8Z"/>
      </g>
      <path d="M161,214 v10 M166,212 v11 M239,214 v10 M234,212 v11" stroke="#d99a00" stroke-width="1.6" stroke-linecap="round"/>
    </g>

    <!-- a quantum computer that doesn't exist yet: gold chandelier, drawn as a ghost -->
    <g transform="translate(-6 62)"><g class="ghost">
      <g opacity=".5">
        <path d="M74,72 V136 M86,74 V140 M98,74 V136 M80,104 l4,3 -4,3 4,3 M92,104 l4,3 -4,3 4,3" stroke="url(#gold)" stroke-width="2.4" fill="none"/>
        <ellipse cx="86" cy="76" rx="28" ry="7" fill="url(#gold)"/>
        <ellipse cx="86" cy="100" rx="21" ry="5.5" fill="url(#gold)"/>
        <ellipse cx="86" cy="122" rx="15" ry="4.5" fill="url(#gold)"/>
        <rect x="81" y="136" width="10" height="12" rx="3" fill="url(#gold)"/>
      </g>
      <g fill="none" stroke="#fff" stroke-width="1.3" stroke-dasharray="3 3">
        <ellipse cx="86" cy="76" rx="28" ry="7"/><ellipse cx="86" cy="100" rx="21" ry="5.5"/><ellipse cx="86" cy="122" rx="15" ry="4.5"/>
      </g>
      <rect x="58" y="154" width="56" height="15" rx="7.5" fill="#fff"/>
      <text x="86" y="165" text-anchor="middle" font-family="${FF}" font-weight="600" font-size="9" fill="#24105e">coming soon</text>
    </g></g>

    <!-- Bitcoin, falling anyway -->
    <g class="coin">
      <path d="M318,106 L372,50 L380,62 L330,118Z" fill="url(#trail)"/>
      <path d="M316,100 L356,62 L360,70 L322,110Z" fill="#fff3b0" opacity=".7"/>
      <circle cx="308" cy="116" r="19" fill="url(#gold)" stroke="#9a5a00" stroke-width="2"/>
      <circle cx="308" cy="116" r="14" fill="none" stroke="#b87300" stroke-width="1.5"/>
      <text x="308" y="123.5" text-anchor="middle" font-family="${FF}" font-weight="700" font-size="20" fill="#9a5a00">B</text>
      <path d="M305,101 v5 M311,101 v5 M305,126 v5 M311,126 v5" stroke="#9a5a00" stroke-width="2" stroke-linecap="round"/>
      <path d="M278,128 l9,9 7,-6 12,14" fill="none" stroke="#ff3b5c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M300,148 l9,0 0,-9Z" fill="#ff3b5c" stroke="#ff3b5c" stroke-width="2" stroke-linejoin="round"/>
    </g>

    <!-- a smart fridge nobody can update -->
    <g transform="rotate(10 338 218)"><g class="fl3">
      <rect x="320" y="190" width="38" height="62" rx="7" fill="#8ff5d6" stroke="#24105e" stroke-width="2"/>
      <path d="M320,212 h38" stroke="#24105e" stroke-width="2"/>
      <path d="M352,196 v10 M352,218 v14" stroke="#24105e" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="325" y="219" width="22" height="16" rx="2" fill="#24105e"/>
      <rect x="328" y="230" width="16" height="2.5" rx="1" fill="#4b3a8a"/>
      <rect x="328" y="230" width="2" height="2.5" rx="1" fill="#ff3b5c"/>
      <path d="M333,222 l6,5 M339,222 l-6,5" stroke="#ff3b5c" stroke-width="1.6" stroke-linecap="round"/>
    </g></g>

    <!-- meanwhile, the chatbot's stonks -->
    <g class="fl1">
      <path d="M276,330 l16,-20 12,10 18,-30 12,8 14,-24" fill="none" stroke="#24105e" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M276,330 l16,-20 12,10 18,-30 12,8 14,-24" fill="none" stroke="#3ee07a" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M340,266 l14,-6 -2,15Z" fill="#3ee07a" stroke="#24105e" stroke-width="1.5" stroke-linejoin="round"/>
      <g class="bot">
        <path d="M298,280 h26 a6,6 0 0,1 6,6 v10 a6,6 0 0,1 -6,6 h-16 l-6,6 v-6 h-4 a6,6 0 0,1 -6,-6 v-10 a6,6 0 0,1 6,-6Z" fill="#8b3dff" stroke="#24105e" stroke-width="1.5"/>
        <path d="M304,289 q3,-3 6,0 M314,289 q3,-3 6,0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M306,295 q6,5 12,0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M311,280 v-6" stroke="url(#silver)" stroke-width="2"/><circle cx="311" cy="273" r="2.6" fill="#3ee07a"/>
      </g>
    </g>

    <!-- space confetti: a ring, a cube, a ringed planet -->
    <g class="fl3"><circle cx="262" cy="66" r="9" fill="none" stroke="#ff7ad9" stroke-width="6"/><path d="M256,60 a9,9 0 0,1 10,-2" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/></g>
    <g class="fl1"><path d="M128,76 l10,-5 10,5 -10,5Z" fill="#9fe2ff"/><path d="M128,76 v11 l10,5 v-11Z" fill="#4d8af0"/><path d="M148,76 v11 l-10,5 v-11Z" fill="#2f5fd0"/></g>
    <g class="fl2"><g transform="translate(92 302)"><circle r="10" fill="#ff4f8b"/><circle cx="-3" cy="-3" r="3" fill="#ff9cc0"/><ellipse rx="19" ry="5" fill="none" stroke="url(#gold)" stroke-width="2.5" transform="rotate(-20)"/></g></g>

    <g class="sparks">${sparkles}</g>
    <g class="burstfx"></g>

    <!-- holographic title, cover style -->
    <g font-family="${FF}" font-weight="700" text-anchor="middle">
      <text x="200" y="375" font-size="40" fill="#1d0b5c">post-quantum</text>
      <text x="200" y="371" font-size="40" fill="url(#holo)">post-quantum</text>
      <text x="198" y="426" font-size="56" textLength="320" lengthAdjust="spacingAndGlyphs" fill="#1d0b5c">panic attack</text>
      <text x="198" y="422" font-size="56" textLength="320" lengthAdjust="spacingAndGlyphs" fill="url(#holo)">panic attack</text>
      <text x="370" y="398" font-size="30" fill="url(#holo)">*</text>
    </g>
    <path class="capline" d="M50,446 H120 M280,446 H350" stroke="#e9e2ff" stroke-width="1.6" stroke-linecap="round"/>
    <g transform="translate(40 446) scale(.55)"><use href="#twk" fill="#fff"/></g>
    <g transform="translate(360 446) scale(.55)"><use href="#twk" fill="#fff"/></g>
    <text class="tag" x="200" y="450.5" text-anchor="middle" font-family="${FF}" font-weight="600" font-size="13" letter-spacing="1" fill="#fff">ready-ready. this week.</text>
    <text x="200" y="470" text-anchor="middle" font-family="${FF}" font-weight="500" font-size="8.5" fill="#d2c6ff">*broken by an algorithm for a computer that doesn't exist yet</text>

    <rect class="sheen" x="-160" y="-60" width="120" height="620" fill="url(#shine)" opacity="0"/>
  </g>
  ${bigFace}
</svg>`;

  const css = `
:host{display:inline-block;width:320px;aspect-ratio:4/5;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent;--rx:0deg;--ry:0deg;--mx:.5}
/* drawn at 2x and scaled down, so the bitmap the browser composites during the 3D tilt has pixels to spare */
.card{position:absolute;left:-50%;top:-50%;width:200%;height:200%;transform:scale(.5);transition:transform .3s ease-out}
:host(.tilt) .card{transform:perspective(1000px) rotateX(var(--rx)) rotateY(var(--ry)) scale(.5);transition:transform .1s linear}
svg{display:block;width:100%;height:100%;overflow:visible}
.drop{transition:transform .25s ease-out}
:host(:hover) .drop{transform:translate(4px,6px)}
.tw,.scream,.bot,.fl1,.fl2,.fl3,.coin{transform-box:fill-box;transform-origin:center}
.tw{animation:tw 2.4s ease-in-out infinite}
@keyframes tw{0%,100%{transform:scale(.35) rotate(0);opacity:.45}50%{transform:scale(1) rotate(45deg);opacity:1}}
.rays,.boom,.boomwrap{transform-box:view-box;transform-origin:${CX}px ${CY}px}
.rays{animation:spin 60s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.boom{animation:pulse 3s ease-in-out infinite}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}
.scream{animation:tremble 2.4s linear infinite}
@keyframes tremble{0%,40%,100%{transform:rotate(0) scale(1)}44%{transform:rotate(-4deg) scale(1.04)}48%{transform:rotate(4deg) scale(1.04)}52%{transform:rotate(-3deg) scale(1.03)}56%{transform:rotate(3deg) scale(1.02)}60%{transform:rotate(0) scale(1)}}
.ghost{animation:ghost 3.2s steps(1) infinite}
@keyframes ghost{0%,100%{opacity:1}46%{opacity:.55}50%{opacity:.9}54%{opacity:.4}58%{opacity:1}}
.coin{animation:fall 2.2s ease-in-out infinite}
@keyframes fall{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(-4px,5px) rotate(-6deg)}}
.fl1{animation:fl 4s ease-in-out infinite}
.fl2{animation:fl 5s ease-in-out -1.5s infinite}
.fl3{animation:fl 6s ease-in-out -3s infinite}
@keyframes fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.bot{animation:ride 1.4s ease-in-out infinite}
@keyframes ride{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-3px) rotate(-5deg)}}
.orbits{animation:dash 1.6s linear infinite}
@keyframes dash{to{stroke-dashoffset:-14}}
.sheen{transition:opacity .3s;transform-origin:200px 250px;transform:rotate(20deg) translateX(calc(var(--mx) * 600px))}
:host(:hover) .sheen{opacity:1}
:host([motion=off]) *{animation:none!important}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

  const ensureFont = () => {
    if (document.querySelector(`link[href="${FONT}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = FONT;
    document.head.appendChild(l);
  };

  class PQSticker extends HTMLElement {
    static get observedAttributes() { return ['tagline', 'motion']; }
    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${css}</style><div class="card" part="card">${svg}</div>`;
      this._svg = root.querySelector('svg');
      this._enter = () => { if (this.getAttribute('tilt') !== 'off' && !this._still()) this.classList.add('tilt'); };
      this._move = e => {
        if (this.getAttribute('tilt') === 'off' || this._still()) return;
        this.classList.add('tilt');
        const r = this.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        this.style.setProperty('--ry', `${(x - .5) * 20}deg`);
        this.style.setProperty('--rx', `${(.5 - y) * 20}deg`);
        this.style.setProperty('--mx', x.toFixed(3));
      };
      this._leave = () => { this.classList.remove('tilt'); this.style.setProperty('--rx', '0deg'); this.style.setProperty('--ry', '0deg'); };
      this._click = () => this.boom();
      this._key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.boom(); } };
    }
    _still() {
      return this.getAttribute('motion') === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    connectedCallback() {
      ensureFont();
      if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
      this.addEventListener('pointerenter', this._enter);
      this.addEventListener('pointermove', this._move);
      this.addEventListener('pointerleave', this._leave);
      this.addEventListener('click', this._click);
      this.addEventListener('keydown', this._key);
      this.attributeChangedCallback();
      // refit the caption once the font has arrived
      document.fonts?.ready.then(() => this._fit());
    }
    disconnectedCallback() {
      this.removeEventListener('pointerenter', this._enter);
      this.removeEventListener('pointermove', this._move);
      this.removeEventListener('pointerleave', this._leave);
      this.removeEventListener('click', this._click);
      this.removeEventListener('keydown', this._key);
    }
    attributeChangedCallback() {
      if (!this._svg) return;
      this._svg.querySelector('.tag').textContent = this.getAttribute('tagline') ?? 'ready-ready. this week.';
      this._fit();
      this._still() ? this._svg.pauseAnimations() : this._svg.unpauseAnimations();
    }
    _fit() {
      // keep the caption between the two rules; squeeze it if it is long
      const t = this._svg.querySelector('.tag');
      t.removeAttribute('textLength');
      let w = 0;
      try { w = t.getComputedTextLength(); } catch (e) { return; }
      if (!w) return;
      if (w > 200) { t.setAttribute('textLength', 200); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); w = 200; }
      const gap = Math.max(w / 2 + 12, 40);
      this._svg.querySelector('.capline').setAttribute('d', `M50,446 H${f(200 - gap)} M${f(200 + gap)},446 H350`);
    }
    boom() {
      if (this._still()) return;
      this._svg.querySelector('.boomwrap').animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(.96)' }, { transform: 'scale(1)' }],
        { duration: 700, easing: 'ease-out' });
      const g = this._svg.querySelector('.burstfx');
      const cols = ['#ffd23f', '#9fe2ff', '#ff7ad9', '#fff', '#c2ffe8'];
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, d = 80 + (i % 3) * 30;
        const u = document.createElementNS(NS, 'use');
        u.setAttribute('href', '#spk'); u.setAttribute('fill', cols[i % 5]);
        u.style.transformBox = 'view-box';
        g.appendChild(u);
        u.animate([
          { transform: `translate(${CX}px,${CY}px) scale(.2) rotate(0deg)`, opacity: 1 },
          { transform: `translate(${CX + Math.cos(a) * d}px,${CY + Math.sin(a) * d}px) scale(.9) rotate(90deg)`, opacity: 0 }
        ], { duration: 900 + (i % 3) * 150, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => u.remove();
      }
    }
    attack() { this.boom(); }
    toSVG() {
      const c = this._svg.cloneNode(true);
      c.querySelector('.burstfx').replaceChildren();
      c.querySelectorAll('animate, animateTransform').forEach(n => n.remove());
      c.querySelectorAll('[style]').forEach(n => n.removeAttribute('style'));
      c.setAttribute('width', '2000'); c.setAttribute('height', '2500');
      return '<?xml version="1.0" encoding="UTF-8"?>\n' + c.outerHTML;
    }
  }
  customElements.define('pq-sticker', PQSticker);
})();
