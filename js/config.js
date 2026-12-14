/* ==========================================================================
   js/config.js — Gartic Phone Complete Modes, Palette, Avatars & Prompts
   Single source of truth for all 15 official presets, 7 custom engine knobs,
   18 official palette colors, 24 handcrafted SVG avatars, and bot engine.
   ========================================================================== */

export const CANVAS_W = 758;
export const CANVAS_H = 424;

export const MAX_PLAYER_OPTIONS = [4, 5, 6, 8, 10, 12, 14, 16, 20, 30];

// Official 18 Gartic Phone drawing palette colors (arranged in 3x6 grid)
export const PALETTE_COLORS = [
  '#000000', '#666666', '#0050CD',
  '#FFFFFF', '#AAAAAA', '#26C9FF',
  '#017420', '#990000', '#964112',
  '#11B03C', '#FF0013', '#FF7829',
  '#B0701C', '#99004E', '#CB5A57',
  '#FFC126', '#FF008F', '#FEAFA8',
];

export const BRUSH_SIZES = [
  { id: 'xs', px: 3, label: 'Very Small' },
  { id: 'sm', px: 7, label: 'Small' },
  { id: 'md', px: 14, label: 'Medium' },
  { id: 'lg', px: 24, label: 'Large' },
  { id: 'xl', px: 42, label: 'Very Large' },
];

export const REACTION_EMOJIS = ['😂', '🔥', '💀', '👏', '❤️', '🤯'];

// Custom settings schema — every official preset is an exact configuration of these 7 knobs
export const CUSTOM_OPTIONS = {
  time: [
    { id: 'fast', label: 'Fast (35s / 20s)' },
    { id: 'normal', label: 'Normal (65s / 35s)' },
    { id: 'slow', label: 'Slow (120s / 60s)' },
    { id: 'regressive', label: 'Regressive (Gets Faster!)' },
    { id: 'progressive', label: 'Progressive (Gets Slower)' },
    { id: 'infinite', label: 'Infinite (No Clock)' },
    { id: 'host', label: "Host's Decision" },
  ],
  flow: [
    { id: 'write-draw', label: 'Write → Draw (Classic)' },
    { id: 'draw-write', label: 'Draw → Write' },
    { id: 'only-draw', label: 'Only Drawings' },
    { id: 'only-write', label: 'Only Sentences (Story)' },
    { id: 'sandwich', label: 'Write → Drawings → Write' },
    { id: 'write-start', label: 'Write Once → Drawings' },
    { id: 'icebreaker', label: 'Question → Drawings' },
    { id: 'background', label: 'Background → Animation' },
  ],
  turns: [
    { id: 'all', label: 'All Players' },
    { id: 'few', label: 'Few (3 Turns)' },
    { id: 'all+1', label: 'All + 1' },
    { id: '5', label: '5 Turns' },
    { id: '8', label: '8 Turns' },
  ],
  keepDrawing: [
    { id: 'none', label: 'Fresh Canvas' },
    { id: 'previous', label: 'Continue Previous Drawing' },
    { id: 'onion', label: 'Onion Skin (Ghost Frame)' },
    { id: 'reference', label: 'Copy Reference (Knock-Off)' },
    { id: 'background', label: 'Fixed Background + Onion' },
  ],
  secrecy: [
    { id: 'off', label: 'Off (Visible)' },
    { id: 'on', label: 'On (Hidden Creations)' },
  ],
  animation: [
    { id: 'off', label: 'Album Timeline' },
    { id: 'on', label: 'Animated Flipbook' },
  ],
  scoreboard: [
    { id: 'off', label: 'Off (Casual)' },
    { id: 'on', label: 'On (Voting & Podium)' },
  ],
};

// All 15 Official Gartic Phone Game Modes
export const PRESETS = [
  {
    id: 'normal',
    name: 'Normal',
    icon: 'phone',
    color: '#6366f1',
    desc: 'Write a weird phrase, draw what you receive, describe what you see — then watch the hilarious chain unravel!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'write-draw', turns: 'all', keepDrawing: 'none', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'knockoff',
    name: 'Knock-Off',
    icon: 'copy',
    color: '#f97316',
    desc: 'Replicate the previous drawing as fast as you can while the clock shrinks every single turn!',
    minPlayers: 2,
    settings: { time: 'regressive', flow: 'only-draw', turns: 'all', keepDrawing: 'reference', secrecy: 'off', animation: 'on', scoreboard: 'off' },
  },
  {
    id: 'secret',
    name: 'Secret',
    icon: 'mask',
    color: '#8b5cf6',
    desc: 'Your sentences are masked and your canvas hides strokes as you go — pure blind chaos!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'write-draw', turns: 'all', keepDrawing: 'none', secrecy: 'on', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'animation',
    name: 'Animation',
    icon: 'film',
    color: '#ec4899',
    desc: 'Draw frame by frame with a translucent onion-skin ghost of the last frame to build a looping cartoon!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'only-draw', turns: 'all', keepDrawing: 'onion', secrecy: 'off', animation: 'on', scoreboard: 'off' },
  },
  {
    id: 'icebreaker',
    name: 'Icebreaker',
    icon: 'ice',
    color: '#06b6d4',
    desc: 'Ask a fun question on turn one, then everyone answers each other’s questions using only drawings!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'icebreaker', turns: 'all', keepDrawing: 'none', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'complement',
    name: 'Complement',
    icon: 'puzzle',
    color: '#10b981',
    desc: 'Start with a few simple lines — each player draws right on top of the canvas to complete the scene!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'only-draw', turns: 'all', keepDrawing: 'previous', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'masterpiece',
    name: 'Masterpiece',
    icon: 'crown',
    color: '#eab308',
    desc: 'Zero timer pressure! Take all the time you need to craft a genuine museum-worthy masterpiece.',
    minPlayers: 2,
    settings: { time: 'infinite', flow: 'write-draw', turns: 'all', keepDrawing: 'none', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'story',
    name: 'Story',
    icon: 'book',
    color: '#3b82f6',
    desc: 'No drawings at all — start with one opening sentence and weave a wild collaborative story turn by turn.',
    minPlayers: 2,
    settings: { time: 'fast', flow: 'only-write', turns: 'all', keepDrawing: 'none', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'missing',
    name: 'Missing Piece',
    icon: 'eraser',
    color: '#ef4444',
    desc: 'Start with an incomplete sketch — every player adds or transforms the missing part of the drawing.',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'only-draw', turns: 'all', keepDrawing: 'previous', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'coop',
    name: 'Co-Op',
    icon: 'hands',
    color: '#14b8a6',
    desc: 'Write a prompt on turn one, then every player collaborates directly on the same shared drawing!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'write-start', turns: 'all', keepDrawing: 'previous', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'score',
    name: 'Score',
    icon: 'trophy',
    color: '#f59e0b',
    desc: 'Classic telephone with live voting during the album reveal — earn stars and claim the #1 trophy podium!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'write-draw', turns: 'all', keepDrawing: 'none', secrecy: 'off', animation: 'off', scoreboard: 'on' },
  },
  {
    id: 'sandwich',
    name: 'Sandwich',
    icon: 'layers',
    color: '#f43f5e',
    desc: 'Write at the beginning, chain multiple drawings back-to-back in the middle, and guess it at the very end!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'sandwich', turns: 'all', keepDrawing: 'none', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'crowd',
    name: 'Crowd',
    icon: 'users',
    color: '#84cc16',
    desc: 'Built for big party lobbies (up to 30 players!) with snappy fast rounds so everyone stays in the action.',
    minPlayers: 2,
    settings: { time: 'fast', flow: 'write-draw', turns: '5', keepDrawing: 'none', secrecy: 'off', animation: 'off', scoreboard: 'off' },
  },
  {
    id: 'background',
    name: 'Background',
    icon: 'mountain',
    color: '#0ea5e9',
    desc: 'Turn 1 paints a locked stage background; every remaining turn animates characters right over it!',
    minPlayers: 2,
    settings: { time: 'normal', flow: 'background', turns: 'all', keepDrawing: 'background', secrecy: 'off', animation: 'on', scoreboard: 'off' },
  },
  {
    id: 'solo',
    name: 'Solo',
    icon: 'sparkles',
    color: '#a855f7',
    desc: 'Play right away by yourself! Animate a 5-frame looping flipbook with onion skin and export as a real GIF.',
    minPlayers: 1,
    settings: { time: 'infinite', flow: 'only-draw', turns: '5', keepDrawing: 'onion', secrecy: 'off', animation: 'on', scoreboard: 'off' },
  },
];

export function getPreset(id) {
  return PRESETS.find((p) => p.id === id) || PRESETS[0];
}

// 24 Crisp Handcrafted SVG Mascot Avatars (Vibrant Gartic Character Badges)
export const AVATARS = [
  { id: 'cat', name: 'Mochi Cat', bg: '#fde047', accent: '#f97316', ears: 'cat', face: '#ffffff', blush: '#fda4af', eyes: 'happy', mouth: 'cat' },
  { id: 'frog', name: 'Pip Frog', bg: '#a3e635', accent: '#16a34a', ears: 'frog', face: '#4ade80', blush: '#f9a8d4', eyes: 'wide', mouth: 'smile' },
  { id: 'bot', name: 'Beep Bot', bg: '#38bdf8', accent: '#0284c7', ears: 'antenna', face: '#e2e8f0', blush: '#7dd3fc', eyes: 'visor', mouth: 'grid' },
  { id: 'ghost', name: 'Boo Ghost', bg: '#c084fc', accent: '#7e22ce', ears: 'none', face: '#ffffff', blush: '#f0abfc', eyes: 'oval', mouth: 'o' },
  { id: 'shiba', name: 'Biscuit', bg: '#fdba74', accent: '#c2410c', ears: 'cat', face: '#f59e0b', blush: '#fca5a5', eyes: 'happy', mouth: 'dog' },
  { id: 'alien', name: 'Zorp', bg: '#4ade80', accent: '#15803d', ears: 'dual-ant', face: '#86efac', blush: '#bef264', eyes: 'alien', mouth: 'smile' },
  { id: 'bear', name: 'Cocoa Bear', bg: '#fca5a5', accent: '#9a3412', ears: 'round', face: '#a16207', blush: '#fda4af', eyes: 'dot', mouth: 'dog' },
  { id: 'duck', name: 'Quackers', bg: '#7dd3fc', accent: '#f59e0b', ears: 'tuft', face: '#fde047', blush: '#fdba74', eyes: 'dot', mouth: 'beak' },
  { id: 'bunny', name: 'Clover', bg: '#f9a8d4', accent: '#db2777', ears: 'bunny', face: '#fff1f2', blush: '#f472b6', eyes: 'happy', mouth: 'cat' },
  { id: 'fox', name: 'Ember Fox', bg: '#fed7aa', accent: '#ea580c', ears: 'cat', face: '#fb923c', blush: '#fecaca', eyes: 'wink', mouth: 'cat' },
  { id: 'panda', name: 'Bamboo', bg: '#86efac', accent: '#18181b', ears: 'panda', face: '#ffffff', blush: '#fda4af', eyes: 'panda', mouth: 'smile' },
  { id: 'dino', name: 'Chomp', bg: '#fcd34d', accent: '#059669', ears: 'spikes', face: '#34d399', blush: '#fca5a5', eyes: 'wide', mouth: 'fang' },
  { id: 'octo', name: 'Inky', bg: '#93c5fd', accent: '#9333ea', ears: 'none', face: '#c084fc', blush: '#f9a8d4', eyes: 'oval', mouth: 'o' },
  { id: 'wizard', name: 'Merlin', bg: '#818cf8', accent: '#4338ca', ears: 'hat', face: '#fde68a', blush: '#fca5a5', eyes: 'dot', mouth: 'beard' },
  { id: 'penguin', name: 'Waddles', bg: '#bae6fd', accent: '#1e293b', ears: 'none', face: '#334155', blush: '#fda4af', eyes: 'dot', mouth: 'beak' },
  { id: 'bee', name: 'Buzzy', bg: '#fef08a', accent: '#a16207', ears: 'dual-ant', face: '#facc15', blush: '#fb923c', eyes: 'happy', mouth: 'smile' },
  { id: 'axolotl', name: 'Lotl', bg: '#fbcfe8', accent: '#ec4899', ears: 'axolotl', face: '#fce7f3', blush: '#f472b6', eyes: 'dot', mouth: 'smile' },
  { id: 'toast', name: 'Toasty', bg: '#fde68a', accent: '#92400e', ears: 'toast', face: '#fef3c7', blush: '#fca5a5', eyes: 'wink', mouth: 'smile' },
  { id: 'cactus', name: 'Prickles', bg: '#fed7aa', accent: '#15803d', ears: 'flower', face: '#22c55e', blush: '#fda4af', eyes: 'dot', mouth: 'smile' },
  { id: 'shroom', name: 'Toady', bg: '#fca5a5', accent: '#dc2626', ears: 'shroom', face: '#fef3c7', blush: '#fda4af', eyes: 'oval', mouth: 'smile' },
  { id: 'astro', name: 'Nova', bg: '#312e81', accent: '#38bdf8', ears: 'antenna', face: '#f8fafc', blush: '#93c5fd', eyes: 'visor', mouth: 'smile' },
  { id: 'slime', name: 'King Goo', bg: '#a5f3fc', accent: '#0284c7', ears: 'crown', face: '#38bdf8', blush: '#f9a8d4', eyes: 'happy', mouth: 'smile' },
  { id: 'knight', name: 'Sir Sketch', bg: '#cbd5e1', accent: '#dc2626', ears: 'plume', face: '#94a3b8', blush: '#fca5a5', eyes: 'visor', mouth: 'grid' },
  { id: 'avocado', name: 'Guac', bg: '#d9f99d', accent: '#3f6212', ears: 'leaf', face: '#bef264', blush: '#fca5a5', eyes: 'wide', mouth: 'smile' },
];

export function renderAvatarSVG(avatarId, size = 48) {
  const a = AVATARS.find((x) => x.id === avatarId) || AVATARS[0];
  let top = '';
  if (a.ears === 'cat') {
    top = `<polygon points="15,28 21,9 33,22" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.5" stroke-linejoin="round"/><polygon points="49,28 43,9 31,22" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.5" stroke-linejoin="round"/><polygon points="18,24 22,14 28,21" fill="${a.blush}"/><polygon points="46,24 42,14 36,21" fill="${a.blush}"/>`;
  } else if (a.ears === 'frog') {
    top = `<circle cx="21" cy="18" r="8" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.5"/><circle cx="43" cy="18" r="8" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.5"/><circle cx="21" cy="17" r="4.2" fill="#fff"/><circle cx="43" cy="17" r="4.2" fill="#fff"/><circle cx="22" cy="17" r="2.2" fill="#1e1b4b"/><circle cx="44" cy="17" r="2.2" fill="#1e1b4b"/>`;
  } else if (a.ears === 'antenna') {
    top = `<line x1="32" y1="18" x2="32" y2="8" stroke="#1e1b4b" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="7" r="4" fill="#facc15" stroke="#1e1b4b" stroke-width="2.2"/>`;
  } else if (a.ears === 'dual-ant') {
    top = `<line x1="23" y1="20" x2="17" y2="9" stroke="#1e1b4b" stroke-width="2.6" stroke-linecap="round"/><line x1="41" y1="20" x2="47" y2="9" stroke="#1e1b4b" stroke-width="2.6" stroke-linecap="round"/><circle cx="17" cy="9" r="3.6" fill="${a.accent}" stroke="#1e1b4b" stroke-width="2"/><circle cx="47" cy="9" r="3.6" fill="${a.accent}" stroke="#1e1b4b" stroke-width="2"/>`;
  } else if (a.ears === 'round' || a.ears === 'panda') {
    const col = a.ears === 'panda' ? '#18181b' : a.face;
    top = `<circle cx="16" cy="19" r="7.5" fill="${col}" stroke="#1e1b4b" stroke-width="2.5"/><circle cx="48" cy="19" r="7.5" fill="${col}" stroke="#1e1b4b" stroke-width="2.5"/>`;
  } else if (a.ears === 'bunny') {
    top = `<ellipse cx="22" cy="14" rx="5.5" ry="12" transform="rotate(-12 22 14)" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.4"/><ellipse cx="42" cy="14" rx="5.5" ry="12" transform="rotate(12 42 14)" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.4"/><ellipse cx="22" cy="15" rx="2.5" ry="7" transform="rotate(-12 22 15)" fill="${a.blush}"/><ellipse cx="42" cy="15" rx="2.5" ry="7" transform="rotate(12 42 15)" fill="${a.blush}"/>`;
  } else if (a.ears === 'hat') {
    top = `<polygon points="14,24 32,4 50,24" fill="#4f46e5" stroke="#1e1b4b" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="32" cy="24" rx="21" ry="4" fill="#4338ca" stroke="#1e1b4b" stroke-width="2.2"/><circle cx="32" cy="15" r="2.6" fill="#fde047"/>`;
  } else if (a.ears === 'crown') {
    top = `<polygon points="18,22 20,9 27,16 32,7 37,16 44,9 46,22" fill="#facc15" stroke="#1e1b4b" stroke-width="2.3" stroke-linejoin="round"/>`;
  } else if (a.ears === 'shroom') {
    top = `<path d="M10,29 C10,12 54,12 54,29 Z" fill="#ef4444" stroke="#1e1b4b" stroke-width="2.5"/><circle cx="23" cy="20" r="3.6" fill="#fff"/><circle cx="39" cy="18" r="4.2" fill="#fff"/><circle cx="46" cy="24" r="2.4" fill="#fff"/>`;
  } else if (a.ears === 'axolotl') {
    top = `<path d="M13,26 L5,21 M12,33 L4,33 M14,40 L7,44 M51,26 L59,21 M52,33 L60,33 M50,40 L57,44" stroke="#ec4899" stroke-width="4.2" stroke-linecap="round"/>`;
  } else if (a.ears === 'flower') {
    top = `<circle cx="32" cy="14" r="4.5" fill="#f472b6"/><circle cx="27" cy="17" r="4" fill="#f472b6"/><circle cx="37" cy="17" r="4" fill="#f472b6"/><circle cx="32" cy="17" r="3" fill="#fde047"/>`;
  } else if (a.ears === 'spikes') {
    top = `<polygon points="22,19 26,9 30,18" fill="${a.accent}" stroke="#1e1b4b" stroke-width="2"/><polygon points="30,17 34,8 38,18" fill="${a.accent}" stroke="#1e1b4b" stroke-width="2"/><polygon points="38,19 42,10 45,20" fill="${a.accent}" stroke="#1e1b4b" stroke-width="2"/>`;
  } else if (a.ears === 'plume') {
    top = `<path d="M26,18 C24,6 42,6 40,18" fill="#ef4444" stroke="#1e1b4b" stroke-width="2.4"/>`;
  } else if (a.ears === 'tuft') {
    top = `<path d="M29,18 C27,9 34,9 32,17 C35,10 40,12 36,18" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (a.ears === 'leaf') {
    top = `<path d="M32,18 C32,8 44,7 43,15 C41,18 35,19 32,18 Z" fill="#16a34a" stroke="#1e1b4b" stroke-width="2"/>`;
  }

  let head = `<circle cx="32" cy="36" r="19" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.8"/>`;
  if (a.ears === 'toast') {
    head = `<rect x="14" y="17" width="36" height="36" rx="9" fill="${a.face}" stroke="#92400e" stroke-width="4.2"/>`;
  } else if (a.id === 'bot' || a.id === 'knight') {
    head = `<rect x="13" y="18" width="38" height="34" rx="10" fill="${a.face}" stroke="#1e1b4b" stroke-width="2.8"/>`;
  } else if (a.id === 'penguin') {
    head = `<circle cx="32" cy="36" r="19" fill="#334155" stroke="#1e1b4b" stroke-width="2.8"/><ellipse cx="32" cy="40" rx="13" ry="12" fill="#ffffff"/>`;
  }

  let eyes = '';
  if (a.ears === 'frog') {
    eyes = '';
  } else if (a.eyes === 'happy') {
    eyes = `<path d="M21,34 Q24.5,29.5 28,34" fill="none" stroke="#1e1b4b" stroke-width="2.8" stroke-linecap="round"/><path d="M36,34 Q39.5,29.5 43,34" fill="none" stroke="#1e1b4b" stroke-width="2.8" stroke-linecap="round"/>`;
  } else if (a.eyes === 'visor') {
    eyes = `<rect x="18" y="27" width="28" height="11" rx="5.5" fill="#1e1b4b"/><circle cx="26" cy="32.5" r="2.6" fill="#38bdf8"/><circle cx="38" cy="32.5" r="2.6" fill="#38bdf8"/>`;
  } else if (a.eyes === 'panda') {
    eyes = `<ellipse cx="24" cy="34" rx="5.2" ry="4.4" transform="rotate(-14 24 34)" fill="#18181b"/><ellipse cx="40" cy="34" rx="5.2" ry="4.4" transform="rotate(14 40 34)" fill="#18181b"/><circle cx="24.5" cy="33" r="1.7" fill="#fff"/><circle cx="39.5" cy="33" r="1.7" fill="#fff"/>`;
  } else if (a.eyes === 'alien') {
    eyes = `<ellipse cx="24" cy="34" rx="4.6" ry="6.2" transform="rotate(-18 24 34)" fill="#1e1b4b"/><ellipse cx="40" cy="34" rx="4.6" ry="6.2" transform="rotate(18 40 34)" fill="#1e1b4b"/><circle cx="25" cy="31.5" r="1.6" fill="#fff"/><circle cx="41" cy="31.5" r="1.6" fill="#fff"/>`;
  } else if (a.eyes === 'wink') {
    eyes = `<circle cx="24" cy="34" r="3.1" fill="#1e1b4b"/><circle cx="25" cy="33" r="1.1" fill="#fff"/><path d="M36,34 Q39.5,30 43,34" fill="none" stroke="#1e1b4b" stroke-width="2.8" stroke-linecap="round"/>`;
  } else if (a.eyes === 'wide') {
    eyes = `<circle cx="24" cy="33" r="4.6" fill="#fff" stroke="#1e1b4b" stroke-width="2"/><circle cx="40" cy="33" r="4.6" fill="#fff" stroke="#1e1b4b" stroke-width="2"/><circle cx="24.8" cy="33" r="2.2" fill="#1e1b4b"/><circle cx="40.8" cy="33" r="2.2" fill="#1e1b4b"/>`;
  } else if (a.eyes === 'oval') {
    eyes = `<ellipse cx="24" cy="33" rx="2.8" ry="4.2" fill="#1e1b4b"/><ellipse cx="40" cy="33" rx="2.8" ry="4.2" fill="#1e1b4b"/><circle cx="24.6" cy="31.5" r="1" fill="#fff"/><circle cx="40.6" cy="31.5" r="1" fill="#fff"/>`;
  } else {
    eyes = `<circle cx="24" cy="34" r="3" fill="#1e1b4b"/><circle cx="40" cy="34" r="3" fill="#1e1b4b"/><circle cx="24.8" cy="33" r="1" fill="#fff"/><circle cx="40.8" cy="33" r="1" fill="#fff"/>`;
  }

  let mouth = '';
  if (a.mouth === 'cat') {
    mouth = `<path d="M27,41 Q29.5,44 32,41 Q34.5,44 37,41" fill="none" stroke="#1e1b4b" stroke-width="2.3" stroke-linecap="round"/>`;
  } else if (a.mouth === 'dog') {
    mouth = `<ellipse cx="32" cy="39" rx="3.2" ry="2.2" fill="#1e1b4b"/><path d="M27,43 Q32,47 37,43" fill="none" stroke="#1e1b4b" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (a.mouth === 'beak') {
    mouth = `<polygon points="27,38 37,38 32,45" fill="#f97316" stroke="#1e1b4b" stroke-width="2" stroke-linejoin="round"/>`;
  } else if (a.mouth === 'o') {
    mouth = `<ellipse cx="32" cy="43" rx="3.4" ry="4" fill="#1e1b4b"/>`;
  } else if (a.mouth === 'grid') {
    mouth = `<rect x="24" y="42" width="16" height="5" rx="2.5" fill="#1e1b4b"/><line x1="29" y1="42" x2="29" y2="47" stroke="#94a3b8" stroke-width="1.5"/><line x1="35" y1="42" x2="35" y2="47" stroke="#94a3b8" stroke-width="1.5"/>`;
  } else if (a.mouth === 'fang') {
    mouth = `<path d="M25,42 Q32,47 39,42" fill="none" stroke="#1e1b4b" stroke-width="2.4" stroke-linecap="round"/><polygon points="27,43 29,47 31,43" fill="#fff"/>`;
  } else if (a.mouth === 'beard') {
    mouth = `<path d="M21,42 Q32,57 43,42 Q32,46 21,42 Z" fill="#ffffff" stroke="#1e1b4b" stroke-width="2"/>`;
  } else {
    mouth = `<path d="M26,41 Q32,47 38,41" fill="none" stroke="#1e1b4b" stroke-width="2.5" stroke-linecap="round"/>`;
  }

  const blush = a.eyes === 'visor' ? '' : `<ellipse cx="18.5" cy="39" rx="3.5" ry="2" fill="${a.blush}" opacity="0.72"/><ellipse cx="45.5" cy="39" rx="3.5" ry="2" fill="${a.blush}" opacity="0.72"/>`;

  return `<svg class="avatar-svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="${a.bg}" stroke="#ffffff" stroke-width="3.2"/>
    ${top}${head}${blush}${eyes}${mouth}
  </svg>`;
}

// 110+ Classic Hilarious Gartic Phone Prompts
export const RANDOM_PROMPTS = [
  'A cat piloting a giant mech suit',
  'Shrek teaching a yoga class',
  'A duck robbing a bakery for bread',
  'Aliens abducting a confused cow',
  'A penguin surfing on a slice of pizza',
  'A wizard who lost his glasses',
  'A raccoon running for president',
  'A T-Rex trying to make a bed',
  'A shark riding a skateboard',
  'Grandma winning a gaming tournament',
  'A ghost scared of a tiny spider',
  'A dragon roasting marshmallows',
  'An octopus juggling tacos',
  'A knight fighting a giant rubber duck',
  'A frog playing electric guitar in space',
  'A hamster inside a disco ball',
  'A snowman taking a bubble bath',
  'A giraffe trying to hide behind a lamp',
  'A ninja slicing a watermelon',
  'A pirate searching for the TV remote',
  'A robot crying oil tears at a sad movie',
  'A pigeon wearing tiny sunglasses',
  'A dog driving a monster truck',
  'A skeleton lifting tiny weights',
  'A bee delivering a giant pizza',
  'An astronaut walking a space corgi',
  'A flamingo doing ballet on a skateboard',
  'A vampire allergic to bats',
  'A cactus hugging a balloon',
  'A turtle winning a Formula 1 race',
  'A chef wrestling a giant spaghetti monster',
  'A squirrel guarding a mountain of acorns',
  'A bear stuck in a hammock',
  'A crab DJing at a beach party',
  'A mermaid ordering drive-thru burgers',
  'A chicken crossing the Milky Way',
  'A wizard summoning a giant grilled cheese',
  'A knight riding a giant corgi into battle',
  'A sloth speedrunning a marathon',
  'A banana slipping on a human',
  'A goldfish escaping in a submarine',
  'A toaster launching rockets into orbit',
  'A llama wearing a fancy tuxedo',
  'A cat knocking Earth off a table',
  'A frog knight dueling a snail',
  'A snowman opening a lemonade stand',
  'A cloud crying rainbow rain',
  'A raccoon DJing on a trash can',
  'A fox stealing a wizard hat',
  'A koala flying a jetpack',
  'A potato becoming a rockstar',
  'A mushroom hosting a tea party',
  'A whale floating in the clouds',
  'A detective dog investigating a missing shoe',
  'A skeleton playing the xylophone on its ribs',
  'A tiny dinosaur riding a roomba',
  'A wizard accidentally turning himself into a frog',
  'A pancake stack taller than a skyscraper',
  'A sheep driving a tractor',
  'A ninja cat meditating on a donut',
];

export const ICEBREAKER_QUESTIONS = [
  'What does your dream pet look like?',
  'Draw your ultimate superpower in action!',
  'What is inside your fridge at 2 AM?',
  'Draw your worst nightmare as a cute cartoon!',
  'What would you bring to a desert island?',
  'Draw the weirdest pizza topping imaginable!',
  'What does the boss of the final level look like?',
  'Draw how Mondays feel to you!',
  'What is hidden under your bed right now?',
  'Draw your dream vacation spot!',
];

export const STORY_STARTERS = [
  'The frog pulled a tiny briefcase out of the pond and declared...',
  'Nobody expected the toaster to start speaking fluent French, until...',
  'At midnight, every chair in the school quietly marched toward...',
  'The wizard sneezed mid-spell and accidentally turned the king into...',
  'My cat looked me dead in the eye, grabbed the car keys, and...',
  'We opened the mysterious treasure chest and found only...',
];

export const BOT_NAMES = [
  'DoodleBot', 'SketchySam', 'Picasso99', 'Inkblot', 'MochiAI',
  'Brushie', 'ScribbleX', 'CrayonKid', 'PixelPug', 'Chalky',
];

export function randomPrompt(flow = 'write-draw') {
  if (flow === 'icebreaker') {
    return ICEBREAKER_QUESTIONS[Math.floor(Math.random() * ICEBREAKER_QUESTIONS.length)];
  }
  if (flow === 'only-write') {
    return STORY_STARTERS[Math.floor(Math.random() * STORY_STARTERS.length)];
  }
  return RANDOM_PROMPTS[Math.floor(Math.random() * RANDOM_PROMPTS.length)];
}

// Fun Bot Procedural Doodle Generator (draws cute colorful Gartic-style sketches on an offscreen canvas!)
export function generateBotDrawing(promptText = '', baseImageDataUrl = null, seed = 1) {
  return new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = CANVAS_W;
    c.height = CANVAS_H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const drawScene = () => {
      const p = String(promptText || '').toLowerCase();
      let s = (seed * 9301 + 49297) % 233280;
      const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (!baseImageDataUrl) {
        // Sky or space backdrop
        if (/space|alien|ufo|moon|astro|orbit|galaxy|milky/.test(p)) {
          ctx.fillStyle = '#18143b';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
          for (let i = 0; i < 36; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#ffc126' : '#ffffff';
            ctx.beginPath();
            ctx.arc(rnd() * CANVAS_W, rnd() * CANVAS_H, 2 + rnd() * 3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(0, 0, CANVAS_W, 290);
          ctx.fillStyle = /beach|desert|pizza|taco/.test(p) ? '#fde68a' : '#86efac';
          ctx.fillRect(0, 290, CANVAS_W, CANVAS_H - 290);
          // Sun
          ctx.fillStyle = '#ffc126';
          ctx.strokeStyle = '#ff7829';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(650, 74, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      const cx = baseImageDataUrl ? 180 + rnd() * 400 : 379 + (rnd() - 0.5) * 60;
      const cy = baseImageDataUrl ? 150 + rnd() * 140 : 230;

      // Draw recognizable subject based on keywords!
      if (/cat|fox|dog|corgi|shiba|raccoon/.test(p)) {
        const fur = /cat/.test(p) ? '#ff7829' : /raccoon/.test(p) ? '#666666' : '#f59e0b';
        ctx.fillStyle = fur; ctx.strokeStyle = '#000'; ctx.lineWidth = 6;
        // Body
        ctx.beginPath(); ctx.ellipse(cx, cy + 58, 72, 54, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Ears
        ctx.beginPath(); ctx.moveTo(cx - 48, cy - 30); ctx.lineTo(cx - 58, cy - 88); ctx.lineTo(cx - 12, cy - 52); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 48, cy - 30); ctx.lineTo(cx + 58, cy - 88); ctx.lineTo(cx + 12, cy - 52); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Head
        ctx.beginPath(); ctx.arc(cx, cy - 18, 56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Face
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(cx - 18, cy - 24, 6, 0, Math.PI * 2); ctx.arc(cx + 18, cy - 24, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx - 12, cy - 4); ctx.quadraticCurveTo(cx, cy + 8, cx + 12, cy - 4); ctx.stroke();
      } else if (/frog|dino|t-rex|turtle|cactus/.test(p)) {
        ctx.fillStyle = '#11b03c'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.ellipse(cx, cy + 16, 86, 62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx - 38, cy - 44, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 38, cy - 44, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(cx - 38, cy - 44, 13, 0, Math.PI * 2); ctx.arc(cx + 38, cy - 44, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(cx - 36, cy - 44, 6, 0, Math.PI * 2); ctx.arc(cx + 40, cy - 44, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy + 10, 38, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      } else if (/ufo|alien|robot|mech|rocket/.test(p)) {
        ctx.fillStyle = '#26c9ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cx, cy - 35, 52, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#aaaaaa';
        ctx.beginPath(); ctx.ellipse(cx, cy - 25, 118, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,193,38,0.45)';
        ctx.beginPath(); ctx.moveTo(cx - 48, cy + 5); ctx.lineTo(cx + 48, cy + 5); ctx.lineTo(cx + 95, cy + 145); ctx.lineTo(cx - 95, cy + 145); ctx.closePath(); ctx.fill();
      } else if (/pizza|taco|burger|cheese|pancake|donut/.test(p)) {
        ctx.fillStyle = '#ffc126'; ctx.strokeStyle = '#964112'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(cx, cy - 95); ctx.lineTo(cx + 98, cy + 85); ctx.lineTo(cx - 98, cy + 85); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff0013';
        [[-16, 10], [22, 26], [-32, 52], [8, -22], [44, 58]].forEach(([dx, dy]) => {
          ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 13, 0, Math.PI * 2); ctx.fill();
        });
      } else if (/ghost|skeleton|spider/.test(p)) {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cx, cy - 20, 62, Math.PI, 0);
        ctx.lineTo(cx + 62, cy + 86); ctx.lineTo(cx + 30, cy + 62); ctx.lineTo(cx, cy + 86); ctx.lineTo(cx - 30, cy + 62); ctx.lineTo(cx - 62, cy + 86); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(cx - 20, cy - 18, 9, 14, 0, 0, Math.PI * 2); ctx.ellipse(cx + 20, cy - 18, 9, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy + 16, 12, 0, Math.PI * 2); ctx.fill();
      } else {
        // Charming stick-hero with prop & color!
        const col = PALETTE_COLORS[Math.floor(rnd() * 14) + 2];
        ctx.strokeStyle = '#000'; ctx.lineWidth = 7; ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(cx, cy - 66, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Eyes + goofy grin
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(cx - 12, cy - 72, 4.5, 0, Math.PI * 2); ctx.arc(cx + 12, cy - 72, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy - 60, 14, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
        // Stick body + waving arms
        ctx.beginPath();
        ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy + 52);
        ctx.moveTo(cx - 56, cy - 14); ctx.lineTo(cx, cy + 4); ctx.lineTo(cx + 58, cy - 28);
        ctx.moveTo(cx, cy + 52); ctx.lineTo(cx - 36, cy + 115);
        ctx.moveTo(cx, cy + 52); ctx.lineTo(cx + 36, cy + 115);
        ctx.stroke();
      }

      // Funny sparkles / speech star
      ctx.fillStyle = '#ff008f';
      for (let i = 0; i < 4; i++) {
        const sx = 90 + rnd() * (CANVAS_W - 180);
        const sy = 60 + rnd() * (CANVAS_H - 120);
        ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
      }

      resolve(c.toDataURL('image/png'));
    };

    if (baseImageDataUrl) {
      const img = new Image();
      img.onload = () => { ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H); drawScene(); };
      img.onerror = drawScene;
      img.src = baseImageDataUrl;
    } else {
      drawScene();
    }
  });
}

const BOT_GUESS_TEMPLATES = [
  'A very suspicious creature doing its best',
  'Someone definitely forgot how arms work',
  'A chaotic masterpiece from another dimension',
  'Clearly a wizard on vacation',
  'A brave potato facing destiny',
  'An extremely confident frog in trouble',
  'A disco party gone terribly wrong',
  'This is definitely a cat plotting something',
  'Pizza delivery straight to outer space',
  'A dramatic showdown at sunset',
];

const BOT_STORY_ADDITIONS = [
  'Suddenly, a giant rubber duck parachuted from the ceiling.',
  'Nobody knew why it was glowing neon green, yet everyone applauded.',
  'Then the frog put on sunglasses and drove away in a tiny convertible.',
  'To make matters worse, the pizza started giving life advice.',
  'And that is how Tuesday became an international holiday.',
  'From that day on, nobody trusted the toaster ever again.',
];

export function generateBotText(previousText, isStory = false, seed = 1) {
  if (isStory) {
    return BOT_STORY_ADDITIONS[Math.abs(seed) % BOT_STORY_ADDITIONS.length];
  }
  if (previousText && previousText.length > 4 && (seed % 2 === 0)) {
    // Slightly telephone-garble the original concept for comedic realism!
    const words = previousText.split(/\s+/);
    const twists = ['on roller skates', 'eating tacos', 'in outer space', 'wearing a tiny crown', 'at 3 AM'];
    return `${words.slice(0, Math.min(4, words.length)).join(' ')} ${twists[Math.abs(seed) % twists.length]}`;
  }
  return BOT_GUESS_TEMPLATES[Math.abs(seed) % BOT_GUESS_TEMPLATES.length];
}
