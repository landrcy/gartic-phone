/* ==========================================================================
   js/app.js — Gartic Phone Complete UI Controller
   Wires Home (avatar customizer + 5-step How To Play), Lobby (15 presets +
   custom settings + invite + bots/hotseat), Full 10-Tool Drawing Studio,
   and Synchronized Album Watch Party / Flipbook / GIF & PNG Export.
   ========================================================================== */

import {
  PRESETS, getPreset, CUSTOM_OPTIONS, MAX_PLAYER_OPTIONS,
  PALETTE_COLORS, BRUSH_SIZES, AVATARS, REACTION_EMOJIS,
  renderAvatarSVG, randomPrompt,
} from './config.js';
import { SFX } from './sound.js';
import { DrawingStudio } from './canvas.js';
import { GarticGame } from './game.js';
import { sanitizeRoomCode } from './net.js';
import { exportAlbumGIF, exportAlbumPNG, downloadBlob } from './gif.js';

const $ = (id) => document.getElementById(id);

const PRESET_ICONS = {
  phone: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  mask: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><line x1="3" y1="3" x2="21" y2="21"/></svg>`,
  film: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>`,
  ice: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/><line x1="19.07" y1="4.93" x2="4.93" y2="19.07"/></svg>`,
  puzzle: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.5 2.5 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18h20l-2-11-5 5-3-7-3 7-5-5-2 11z"/></svg>`,
  book: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  eraser: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/></svg>`,
  hands: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  users: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4"/><path d="M5.5 21a6.5 6.5 0 0 1 13 0"/><circle cx="4.5" cy="10" r="2.5"/><circle cx="19.5" cy="10" r="2.5"/></svg>`,
  mountain: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`,
};

const STUDIO_TOOLS = [
  { id: 'brush', title: 'Pencil (B)', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>` },
  { id: 'eraser', title: 'Eraser (E)', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/></svg>` },
  { id: 'line', title: 'Line (L)', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="4" y1="20" x2="20" y2="4"/></svg>` },
  { id: 'rect', title: 'Rectangle (R)', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="5" width="16" height="14" rx="2"/></svg>` },
  { id: 'rectFill', title: 'Filled Rect', svg: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="5" width="16" height="14" rx="2"/></svg>` },
  { id: 'circle', title: 'Circle / Ellipse (O)', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"/></svg>` },
  { id: 'circleFill', title: 'Filled Circle', svg: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="8"/></svg>` },
  { id: 'bucket', title: 'Paint Bucket (G)', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5"/><path d="M20 14s2 2.2 2 3.5a2 2 0 0 1-4 0c0-1.3 2-3.5 2-3.5Z"/></svg>` },
  { id: 'eyedropper', title: 'Color Picker (I)', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>` },
  { id: 'pan', title: 'Pan Canvas (Space+Drag)', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>` },
];

const HOWTO_STEPS = [
  {
    title: 'WRITE A QUIRKY SENTENCE',
    desc: 'Each player invents a hilarious sentence or prompt to start their secret telephone book.',
    svg: `<svg viewBox="0 0 160 110" width="170" height="116"><rect x="18" y="20" width="124" height="62" rx="14" fill="#fff"/><rect x="32" y="38" width="68" height="8" rx="4" fill="#4f46e5"/><rect x="32" y="54" width="94" height="8" rx="4" fill="#cbd5e1"/><circle cx="128" cy="82" r="16" fill="#facc15"/><text x="128" y="88" text-anchor="middle" font-size="18">🎲</text></svg>`,
  },
  {
    title: 'DRAW WHAT YOU READ',
    desc: 'Your prompt gets passed to a friend — draw it before the countdown ring runs out!',
    svg: `<svg viewBox="0 0 160 110" width="170" height="116"><rect x="20" y="14" width="120" height="80" rx="12" fill="#fff"/><circle cx="64" cy="56" r="18" fill="#4ade80" stroke="#1e1b4b" stroke-width="3"/><circle cx="58" cy="52" r="2.5" fill="#1e1b4b"/><circle cx="70" cy="52" r="2.5" fill="#1e1b4b"/><path d="M98 68l22-22 8 8-22 22-11 3z" fill="#f97316" stroke="#1e1b4b" stroke-width="2.5"/></svg>`,
  },
  {
    title: 'GUESS THE MASTERPIECE',
    desc: 'The next player only sees the drawing and has to describe what on earth is happening.',
    svg: `<svg viewBox="0 0 160 110" width="170" height="116"><rect x="22" y="14" width="116" height="58" rx="12" fill="#fff"/><path d="M52 54q14-24 28 0t28 0" fill="none" stroke="#ec4899" stroke-width="4" stroke-linecap="round"/><rect x="30" y="78" width="100" height="22" rx="11" fill="#facc15"/><text x="80" y="93" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="11" fill="#1e1b4b">"ALIEN PIZZA?!"</text></svg>`,
  },
  {
    title: 'WATCH THE ALBUM UNRAVEL',
    desc: 'Reveal every book together live with synchronized watch party controls and floating reactions!',
    svg: `<svg viewBox="0 0 160 110" width="170" height="116"><rect x="22" y="12" width="116" height="30" rx="10" fill="#fff"/><rect x="34" y="23" width="76" height="7" rx="3.5" fill="#6366f1"/><rect x="30" y="48" width="108" height="48" rx="10" fill="#e0f2fe" stroke="#fff" stroke-width="3"/><text x="44" y="79" font-size="22">😂 🔥 💀</text></svg>`,
  },
  {
    title: '15 MODES + REAL GIF EXPORT',
    desc: 'Play Normal, Knock-Off, Animation, Secret, Co-Op, Solo, or Custom — then download as a real .GIF!',
    svg: `<svg viewBox="0 0 160 110" width="170" height="116"><rect x="18" y="18" width="46" height="74" rx="10" fill="#ec4899"/><rect x="57" y="12" width="46" height="86" rx="10" fill="#facc15"/><rect x="96" y="18" width="46" height="74" rx="10" fill="#22c55e"/><text x="80" y="61" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="18" fill="#1e1b4b">.GIF</text></svg>`,
  },
];

let studio = null;
let currentTaskKey = '';
let howtoIdx = 0;
let pendingInviteCode = '';
let flipTimer = null;
let flipFrameIdx = 0;

function esc(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showToast(msg) {
  const stack = $('toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast-msg';
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => { el.remove(); }, 2800);
}

function spawnReaction(emoji, name) {
  const stage = $('reaction-stage');
  if (!stage) return;
  const el = document.createElement('div');
  el.className = 'float-react';
  el.style.left = `${14 + Math.random() * 72}%`;
  el.innerHTML = `<span>${emoji}</span><small>${esc(name || '')}</small>`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

const game = new GarticGame((state) => renderApp(state));
game.onToast = showToast;
game.onReaction = spawnReaction;
game.onCollectDraft = () => {
  if (!game.state.myTask) return null;
  if (game.state.myTask.type === 'write') {
    return { content: $('input-write').value.trim(), foreground: null };
  }
  if (studio) {
    return {
      content: studio.exportDataURL(),
      foreground: studio.exportForegroundDataURL(),
    };
  }
  return null;
};

/* ==========================================================================
   INITIAL STATIC UI SETUP (Home, Studio Rails, Presets, Custom Selects)
   ========================================================================== */
function initStaticUI() {
  // Sound button state
  const updateSoundBtn = () => {
    const b = $('btn-sound');
    b.classList.toggle('is-muted', SFX.muted);
    $('sound-label').textContent = SFX.muted ? 'MUTED' : 'SFX';
  };
  updateSoundBtn();
  $('btn-sound').addEventListener('click', () => { SFX.toggleMute(); updateSoundBtn(); });

  // Nickname & avatar init
  $('input-nickname').value = game.me.name || '';
  renderHomeAvatar();
  buildAvatarDrawer();

  $('btn-av-prev').addEventListener('click', () => cycleAvatar(-1));
  $('btn-av-next').addEventListener('click', () => cycleAvatar(1));
  $('btn-av-open').addEventListener('click', () => {
    SFX.click();
    $('avatar-drawer').hidden = !$('avatar-drawer').hidden;
  });

  // Check URL ?room=CODE invite
  const params = new URLSearchParams(window.location.search);
  const urlRoom = sanitizeRoomCode(params.get('room'));
  const urlMode = params.get('mode') || 'normal';
  if (urlRoom) {
    pendingInviteCode = urlRoom;
    $('home-invite-banner').hidden = false;
    $('home-invite-code').textContent = urlRoom;
    $('home-start-label').textContent = `JOIN ROOM ${urlRoom}`;
  }

  $('btn-cancel-invite').addEventListener('click', () => {
    pendingInviteCode = '';
    $('home-invite-banner').hidden = true;
    $('home-start-label').textContent = 'START';
    history.replaceState(null, '', window.location.pathname);
  });

  $('btn-home-start').addEventListener('click', () => {
    const nick = $('input-nickname').value.trim() || 'Player';
    game.saveProfile(nick, game.me.avatar);
    if (pendingInviteCode) {
      game.joinRoom(pendingInviteCode);
    } else {
      game.createRoom(urlMode);
    }
  });

  $('btn-join-code').addEventListener('click', () => {
    const code = sanitizeRoomCode($('input-room-code').value);
    if (!code) { showToast('Enter a room code first!'); return; }
    const nick = $('input-nickname').value.trim() || 'Player';
    game.saveProfile(nick, game.me.avatar);
    game.joinRoom(code);
  });

  $('input-room-code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('btn-join-code').click();
  });

  $('btn-quick-solo').addEventListener('click', async () => {
    const nick = $('input-nickname').value.trim() || 'Artist';
    game.saveProfile(nick, game.me.avatar);
    await game.createRoom('solo');
    game.startGame();
  });

  // How To Play carousel
  renderHowTo();
  $('btn-howto-prev').addEventListener('click', () => { howtoIdx = (howtoIdx - 1 + HOWTO_STEPS.length) % HOWTO_STEPS.length; SFX.click(); renderHowTo(); });
  $('btn-howto-next').addEventListener('click', () => { howtoIdx = (howtoIdx + 1) % HOWTO_STEPS.length; SFX.click(); renderHowTo(); });

  // Lobby static controls
  $('select-max-players').innerHTML = MAX_PLAYER_OPTIONS.map((n) => `<option value="${n}">${n} max</option>`).join('');
  $('select-max-players').addEventListener('change', (e) => game.setMaxPlayers(e.target.value));
  $('btn-lobby-back').addEventListener('click', () => { SFX.click(); game.leaveRoom(); });
  $('btn-add-bot').addEventListener('click', () => game.addLocalPlayer('', true));
  $('btn-add-hotseat').addEventListener('click', () => game.addLocalPlayer('', false));

  $('tab-presets').addEventListener('click', () => switchModeTab('presets'));
  $('tab-custom').addEventListener('click', () => switchModeTab('custom'));

  // Build 15 official preset tiles
  $('preset-grid').innerHTML = PRESETS.map((p) => `
    <button type="button" class="preset-tile" data-preset="${p.id}">
      <span class="preset-icon" style="background:${p.color}">${PRESET_ICONS[p.icon] || ''}</span>
      <span class="preset-name">${esc(p.name)}</span>
    </button>
  `).join('');
  $('preset-grid').querySelectorAll('.preset-tile').forEach((btn) => {
    btn.addEventListener('click', () => game.selectPreset(btn.dataset.preset));
  });

  // Build 7 Custom Settings dropdowns
  const customLabels = {
    time: 'Time',
    flow: 'Task Flow',
    turns: 'Turns',
    keepDrawing: 'Keep Drawing',
    secrecy: 'Secrecy',
    animation: 'Album Playback',
    scoreboard: 'Scoreboard',
  };
  $('custom-grid').innerHTML = Object.entries(CUSTOM_OPTIONS).map(([key, opts]) => `
    <div class="custom-row">
      <label for="cust-${key}">${customLabels[key]}</label>
      <select class="gp-select" id="cust-${key}" data-custom-key="${key}">
        ${opts.map((o) => `<option value="${o.id}">${esc(o.label)}</option>`).join('')}
      </select>
    </div>
  `).join('');
  $('custom-grid').querySelectorAll('select').forEach((sel) => {
    sel.addEventListener('change', () => game.updateCustomSetting(sel.dataset.customKey, sel.value));
  });

  $('btn-invite').addEventListener('click', async () => {
    const url = game.net.getInviteUrl(game.state.presetId);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Invite link copied! Room ${game.state.roomCode}`);
    } catch (_) {
      showToast(`Share Room Code: ${game.state.roomCode}`);
    }
    SFX.pop();
  });

  $('btn-lobby-start').addEventListener('click', () => game.startGame());

  // Game controls
  $('btn-curtain-ready').addEventListener('click', () => game.dismissHotseatCurtain());
  $('btn-random-prompt').addEventListener('click', () => {
    $('input-write').value = randomPrompt(game.state.settings.flow);
    $('input-write').focus();
    SFX.pop();
  });
  $('btn-write-done').addEventListener('click', () => {
    const txt = $('input-write').value.trim() || randomPrompt(game.state.settings.flow);
    $('input-write').value = txt;
    game.submitTurn(txt, null, true);
  });
  $('input-write').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('btn-write-done').click();
  });

  $('btn-draw-done').addEventListener('click', () => {
    if (!studio) return;
    game.submitTurn(studio.exportDataURL(), studio.exportForegroundDataURL(), true);
  });

  $('btn-edit-again').addEventListener('click', () => {
    SFX.click();
    game.unmarkDone();
  });

  $('btn-host-skip').addEventListener('click', () => {
    SFX.click();
    game.hostForceNextTurn();
  });

  // Init Drawing Studio + Rails
  initStudioControls();

  // Reveal Controls
  $('btn-reveal-home').addEventListener('click', () => { stopFlipbook(); game.leaveRoom(); });
  $('btn-play-again').addEventListener('click', () => { stopFlipbook(); game.playAgain(); });
  $('btn-show-podium').addEventListener('click', () => game.togglePodium());
  $('btn-reveal-next').addEventListener('click', () => game.revealNextEntry());
  $('btn-reveal-all').addEventListener('click', () => game.revealAllCurrent());

  $('btn-flip-play').addEventListener('click', () => game.toggleRevealPlay());
  $('range-flip-fps').addEventListener('input', (e) => game.setRevealFps(e.target.value));

  $('reaction-bar').innerHTML = REACTION_EMOJIS.map((em) =>
    `<button type="button" class="react-btn" data-emoji="${em}" aria-label="React ${em}">${em}</button>`
  ).join('');
  $('reaction-bar').querySelectorAll('.react-btn').forEach((btn) => {
    btn.addEventListener('click', () => game.sendReaction(btn.dataset.emoji));
  });

  $('btn-dl-gif').addEventListener('click', async () => {
    const alb = game.state.albums[game.state.revealAlbumIdx];
    if (!alb) return;
    const btn = $('btn-dl-gif');
    btn.disabled = true;
    btn.textContent = 'ENCODING…';
    try {
      const isAnim = game.state.settings.animation === 'on';
      const blob = await exportAlbumGIF(alb, { isAnimation: isAnim, fps: game.state.revealFps });
      downloadBlob(blob, `gartic-phone-${alb.ownerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.gif`);
      showToast('Downloaded animated GIF!');
    } finally {
      btn.disabled = false;
      btn.textContent = 'DOWNLOAD GIF';
    }
  });

  $('btn-dl-png').addEventListener('click', async () => {
    const alb = game.state.albums[game.state.revealAlbumIdx];
    if (!alb) return;
    const btn = $('btn-dl-png');
    btn.disabled = true;
    btn.textContent = 'SAVING…';
    try {
      const blob = await exportAlbumPNG(alb);
      downloadBlob(blob, `gartic-phone-${alb.ownerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`);
      showToast('Downloaded PNG comic strip!');
    } finally {
      btn.disabled = false;
      btn.textContent = 'DOWNLOAD PNG';
    }
  });

  // Global keyboard shortcuts inside drawing studio
  window.addEventListener('keydown', (e) => {
    if (game.state.screen !== 'game' || !game.state.myTask || game.state.myTask.type !== 'draw' || game.state.myDone) return;
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) studio.redo();
      else studio.undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      studio.redo();
      return;
    }
    const key = e.key.toLowerCase();
    const map = { b: 'brush', e: 'eraser', l: 'line', r: 'rect', o: 'circle', g: 'bucket', i: 'eyedropper' };
    if (map[key]) { selectStudioTool(map[key]); return; }
    if (key === '=' || key === '+') studio.setZoom(studio.zoom + 0.25);
    else if (key === '-') studio.setZoom(studio.zoom - 0.25);
    else if (key === '0') studio.setZoom(1);
  });

  // Guest auto-submit hook
  window.addEventListener('gp:autosubmit', () => {
    if (game.state.screen === 'game' && !game.state.myDone && game.onCollectDraft) {
      const d = game.onCollectDraft();
      if (d) game.submitTurn(d.content || '', d.foreground || null, true);
    }
  });
}

function initStudioControls() {
  studio = new DrawingStudio($('canvas-mount'), {
    onChange: ({ canUndo, canRedo }) => {
      $('btn-undo').disabled = !canUndo;
      $('btn-redo').disabled = !canRedo;
    },
    onColorPick: (hex) => {
      selectStudioColor(hex);
      syncToolButtons();
      SFX.pop();
    },
    onZoomChange: (z) => {
      $('btn-zoom-reset').textContent = `${Math.round(z * 100)}%`;
    },
  });

  // 18 Official Colors
  $('palette-grid').innerHTML = PALETTE_COLORS.map((c, idx) =>
    `<button type="button" class="color-swatch${idx === 0 ? ' is-active' : ''}" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`
  ).join('');
  $('palette-grid').querySelectorAll('.color-swatch').forEach((btn) => {
    btn.addEventListener('click', () => { selectStudioColor(btn.dataset.color); SFX.click(); });
  });
  $('input-custom-color').addEventListener('input', (e) => selectStudioColor(e.target.value));

  // 5 Brush Sizes
  $('brush-sizes').innerHTML = BRUSH_SIZES.map((s, idx) => {
    const dot = Math.max(4, Math.min(18, Math.round(s.px * 0.45 + 3)));
    return `<button type="button" class="size-btn${idx === 2 ? ' is-active' : ''}" data-size="${s.px}" title="${s.label}"><i style="width:${dot}px;height:${dot}px"></i></button>`;
  }).join('');
  $('brush-sizes').querySelectorAll('.size-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      studio.setSize(Number(btn.dataset.size));
      $('brush-sizes').querySelectorAll('.size-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      SFX.click();
    });
  });

  // Opacity slider
  $('range-opacity').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('opacity-val').textContent = `${v}%`;
    studio.setOpacity(v / 100);
  });

  // 10 Tools
  $('tool-grid').innerHTML = STUDIO_TOOLS.map((t, idx) =>
    `<button type="button" class="tool-btn${idx === 0 ? ' is-active' : ''}" data-tool="${t.id}" title="${t.title}">${t.svg}</button>`
  ).join('');
  $('tool-grid').querySelectorAll('.tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => { selectStudioTool(btn.dataset.tool); SFX.click(); });
  });

  $('btn-undo').addEventListener('click', () => { if (studio.undo()) SFX.click(); });
  $('btn-redo').addEventListener('click', () => { if (studio.redo()) SFX.click(); });
  $('btn-clear').addEventListener('click', () => { studio.clear(); SFX.pop(); });

  $('btn-onion-toggle').addEventListener('click', () => {
    const on = studio.toggleOnion();
    $('btn-onion-toggle').classList.toggle('is-on', on);
    $('btn-onion-toggle').textContent = on ? 'ONION ON' : 'ONION OFF';
  });
  $('range-onion').addEventListener('input', (e) => studio.setOnionOpacity(Number(e.target.value) / 100));

  $('btn-ref-peek').addEventListener('click', () => {
    const pop = $('ref-popover');
    pop.hidden = !pop.hidden;
    $('btn-ref-peek').textContent = pop.hidden ? 'SHOW REFERENCE' : 'HIDE REFERENCE';
    $('btn-ref-peek').classList.toggle('is-on', !pop.hidden);
  });

  $('btn-zoom-in').addEventListener('click', () => studio.setZoom(studio.zoom + 0.25));
  $('btn-zoom-out').addEventListener('click', () => studio.setZoom(studio.zoom - 0.25));
  $('btn-zoom-reset').addEventListener('click', () => studio.setZoom(1));
}

function selectStudioColor(hex) {
  studio.setColor(hex);
  if (studio.tool === 'eraser') selectStudioTool('brush');
  $('custom-color-swatch').style.background = hex;
  $('input-custom-color').value = hex.length === 7 ? hex : '#000000';
  $('palette-grid').querySelectorAll('.color-swatch').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.color.toLowerCase() === hex.toLowerCase());
  });
}

function selectStudioTool(toolId) {
  studio.setTool(toolId);
  syncToolButtons();
}

function syncToolButtons() {
  $('tool-grid').querySelectorAll('.tool-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.tool === studio.tool);
  });
}

function renderHomeAvatar() {
  const av = AVATARS.find((a) => a.id === game.me.avatar) || AVATARS[0];
  $('home-avatar-preview').innerHTML = renderAvatarSVG(av.id, 112);
  $('home-avatar-name').textContent = av.name;
  document.querySelectorAll('.av-choice').forEach((b) => {
    b.classList.toggle('is-selected', b.dataset.avatar === av.id);
  });
}

function buildAvatarDrawer() {
  $('avatar-drawer').innerHTML = AVATARS.map((a) => `
    <button type="button" class="av-choice${a.id === game.me.avatar ? ' is-selected' : ''}" data-avatar="${a.id}" title="${esc(a.name)}">
      ${renderAvatarSVG(a.id, 42)}
    </button>
  `).join('');
  $('avatar-drawer').querySelectorAll('.av-choice').forEach((btn) => {
    btn.addEventListener('click', () => {
      game.saveProfile($('input-nickname').value || game.me.name, btn.dataset.avatar);
      renderHomeAvatar();
      $('avatar-drawer').hidden = true;
      SFX.pop();
    });
  });
}

function cycleAvatar(dir) {
  const idx = AVATARS.findIndex((a) => a.id === game.me.avatar);
  const next = AVATARS[(idx + dir + AVATARS.length) % AVATARS.length];
  game.saveProfile($('input-nickname').value || game.me.name, next.id);
  renderHomeAvatar();
  SFX.click();
}

function renderHowTo() {
  const step = HOWTO_STEPS[howtoIdx];
  $('howto-stage').innerHTML = `
    <div class="howto-illus">${step.svg}</div>
    <span class="howto-step-num">STEP ${howtoIdx + 1} OF ${HOWTO_STEPS.length}</span>
    <h3 class="howto-title">${step.title}</h3>
    <p class="howto-desc">${step.desc}</p>
  `;
  $('howto-dots').innerHTML = HOWTO_STEPS.map((_, i) =>
    `<button type="button" class="howto-dot${i === howtoIdx ? ' is-active' : ''}" data-step="${i}" aria-label="Step ${i + 1}"></button>`
  ).join('');
  $('howto-dots').querySelectorAll('.howto-dot').forEach((d) => {
    d.addEventListener('click', () => { howtoIdx = Number(d.dataset.step); renderHowTo(); });
  });
}

function switchModeTab(tab) {
  const isPresets = tab === 'presets';
  $('tab-presets').classList.toggle('is-active', isPresets);
  $('tab-custom').classList.toggle('is-active', !isPresets);
  $('tab-presets').setAttribute('aria-selected', String(isPresets));
  $('tab-custom').setAttribute('aria-selected', String(!isPresets));
  $('pane-presets').hidden = !isPresets;
  $('pane-custom').hidden = isPresets;
  SFX.click();
}

/* ==========================================================================
   MAIN REACTIVE RENDERER (Called on every Game State Change)
   ========================================================================== */
function renderApp(s) {
  $('screen-home').hidden = s.screen !== 'home';
  $('screen-lobby').hidden = s.screen !== 'lobby';
  $('screen-game').hidden = s.screen !== 'game';
  $('screen-reveal').hidden = s.screen !== 'reveal';

  if (s.screen !== 'reveal') stopFlipbook();
  if (s.screen === 'lobby') renderLobby(s);
  else if (s.screen === 'game') renderGame(s);
  else if (s.screen === 'reveal') renderReveal(s);
}

function renderLobby(s) {
  const isHost = game.isHost();
  $('lobby-room-badge').textContent = `ROOM ${s.roomCode}`;
  $('lobby-net-badge').textContent = s.transport;
  $('lobby-player-count').textContent = `${s.players.length} / ${s.maxPlayers}`;
  $('select-max-players').value = String(s.maxPlayers);
  $('select-max-players').disabled = !isHost;
  $('lobby-host-tools').hidden = !isHost;

  $('lobby-player-list').innerHTML = s.players.map((p) => `
    <li class="player-row${p.id === game.me.id ? ' is-me' : ''}">
      ${renderAvatarSVG(p.avatar, 38)}
      <div class="player-info">
        <div class="player-name">${esc(p.name)}</div>
        <div class="player-tags">
          ${p.isHost ? '<span class="role-chip is-host">HOST</span>' : ''}
          ${p.isBot ? '<span class="role-chip is-bot">BOT</span>' : ''}
          ${p.isLocalHotseat ? '<span class="role-chip is-local">LOCAL</span>' : ''}
        </div>
      </div>
      ${isHost && !p.isHost ? `<button type="button" class="kick-btn" data-kick="${p.id}" title="Remove player">&times;</button>` : ''}
    </li>
  `).join('');

  $('lobby-player-list').querySelectorAll('[data-kick]').forEach((b) => {
    b.addEventListener('click', () => game.kickPlayer(b.dataset.kick));
  });

  // Presets highlight & lock for guests
  $('preset-grid').querySelectorAll('.preset-tile').forEach((tile) => {
    tile.classList.toggle('is-active', tile.dataset.preset === s.presetId);
    tile.disabled = !isHost;
  });

  const activePreset = PRESETS.find((p) => p.id === s.presetId);
  $('preset-detail-bar').innerHTML = activePreset
    ? `<div><strong>${esc(activePreset.name)}:</strong> ${esc(activePreset.desc)}</div>`
    : `<div><strong>Custom Mode:</strong> Tailored settings (${s.settings.flow}, ${s.settings.time} timer).</div>`;

  // Sync custom selects
  $('custom-grid').querySelectorAll('select').forEach((sel) => {
    const k = sel.dataset.customKey;
    if (s.settings[k]) sel.value = s.settings[k];
    sel.disabled = !isHost;
  });

  const startBtn = $('btn-lobby-start');
  startBtn.hidden = !isHost;
  const minP = s.presetId === 'solo' ? 1 : 2;
  startBtn.disabled = s.players.length < minP;
  startBtn.title = s.players.length < minP ? 'Invite a friend, click + Add Bot, or pick Solo mode' : 'Start match!';
}

function renderGame(s) {
  const preset = PRESETS.find((p) => p.id === s.presetId);
  $('hud-turn').textContent = `TURN ${s.turn + 1} / ${s.totalTurns}`;
  $('hud-mode').textContent = (preset ? preset.name : 'CUSTOM').toUpperCase();
  $('hud-ready').textContent = `${s.readyIds.length} / ${s.players.length} DONE`;

  // Active hotseat badge
  const activeP = s.players.find((p) => p.id === (s.hotseatQueue.length ? s.hotseatActiveId : game.me.id));
  const activeBadge = $('hud-active-player');
  if (s.hotseatQueue.length && activeP) {
    activeBadge.hidden = false;
    activeBadge.innerHTML = `${renderAvatarSVG(activeP.avatar, 28)}<span>${esc(activeP.name)}</span>`;
  } else {
    activeBadge.hidden = true;
  }

  // Host skip / next button (multi-player Infinite, Host's Decision, or waiting advance)
  const showSkip = game.isHost() && s.players.length > 1 && (s.settings.time === 'host' || s.settings.time === 'infinite' || s.myDone);
  $('btn-host-skip').hidden = !showSkip;

  // Countdown ring
  const timerWrap = $('hud-timer');
  const arc = $('timer-arc');
  const valEl = $('timer-val');
  if (s.turnEndsAt > 0 && s.turnDurationSec > 0) {
    const rem = Math.max(0, Math.ceil((s.turnEndsAt - Date.now()) / 1000));
    valEl.textContent = String(rem);
    const frac = Math.max(0, Math.min(1, rem / s.turnDurationSec));
    arc.style.strokeDashoffset = (113.1 * (1 - frac)).toFixed(1);
    timerWrap.classList.toggle('is-urgent', rem <= 10 && rem > 0);
  } else {
    valEl.textContent = s.settings.time === 'host' ? '👑' : '∞';
    arc.style.strokeDashoffset = '0';
    timerWrap.classList.remove('is-urgent');
  }

  // Hotseat privacy curtain
  if (s.hotseatCurtain && activeP) {
    $('hotseat-curtain').hidden = false;
    $('stage-write').hidden = true;
    $('stage-draw').hidden = true;
    $('stage-waiting').hidden = true;
    $('curtain-avatar').innerHTML = renderAvatarSVG(activeP.avatar, 112);
    $('curtain-name').textContent = activeP.name;
    return;
  }
  $('hotseat-curtain').hidden = true;

  // Waiting state
  if (s.myDone) {
    $('stage-write').hidden = true;
    $('stage-draw').hidden = true;
    $('stage-waiting').hidden = false;
    $('waiting-progress').textContent = `${s.readyIds.length} / ${s.players.length} PLAYERS READY`;
    return;
  }
  $('stage-waiting').hidden = true;

  const task = s.myTask;
  if (!task) return;

  const taskKey = `${s.turn}:${s.hotseatActiveId || game.me.id}:${task.bookId}`;
  const isNewTask = taskKey !== currentTaskKey;
  if (isNewTask) currentTaskKey = taskKey;

  if (task.type === 'write') {
    $('stage-write').hidden = false;
    $('stage-draw').hidden = true;
    $('write-title').textContent = task.title;
    $('write-sub').textContent = task.subtitle || '';

    const prevArt = $('write-prev-art');
    if (task.prevImage) {
      prevArt.hidden = false;
      $('write-prev-img').src = task.prevImage;
    } else {
      prevArt.hidden = true;
    }

    const prevStory = $('write-prev-story');
    if (task.prompt) {
      prevStory.hidden = false;
      $('write-prev-text').textContent = task.prompt;
    } else {
      prevStory.hidden = true;
    }

    const inp = $('input-write');
    inp.type = task.secret ? 'password' : 'text';
    if (isNewTask) {
      inp.value = '';
      setTimeout(() => inp.focus(), 40);
    }
  } else {
    $('stage-write').hidden = true;
    $('stage-draw').hidden = false;
    $('draw-title').textContent = task.title;
    $('draw-prompt').textContent = task.prompt || task.subtitle || '';

    // Onion skin & Knock-Off reference controls
    const hasOnion = !!task.onionImage;
    $('onion-controls').hidden = !hasOnion;

    const hasRef = !!task.referenceImage;
    $('btn-ref-peek').hidden = !hasRef;
    if (hasRef) {
      $('ref-img').src = task.referenceImage;
    }

    if (isNewTask) {
      $('ref-popover').hidden = !hasRef;
      $('btn-ref-peek').textContent = hasRef ? 'HIDE REFERENCE' : 'SHOW REFERENCE';
      $('btn-ref-peek').classList.toggle('is-on', hasRef);
      $('btn-onion-toggle').classList.add('is-on');
      $('btn-onion-toggle').textContent = 'ONION ON';
      studio.resetBlank({
        secret: task.secret,
        baseImage: task.baseImage,
        onionImage: task.onionImage,
        backgroundImage: task.backgroundImage,
      });
    }

    // Live ready strip
    $('ready-avatars').innerHTML = s.players.map((p) => {
      const done = s.readyIds.includes(p.id);
      return `<span class="ready-chip${done ? ' is-done' : ''}">${renderAvatarSVG(p.avatar, 24)}<span>${esc(p.name)}</span></span>`;
    }).join('');
  }
}

/* ==========================================================================
   SCREEN 4: ALBUM WATCH PARTY, FLIPBOOK PLAYER & PODIUM
   ========================================================================== */
function stopFlipbook() {
  if (flipTimer) { clearInterval(flipTimer); flipTimer = null; }
}

function renderReveal(s) {
  const isHost = game.isHost();
  const isAnim = s.settings.animation === 'on';
  const preset = PRESETS.find((p) => p.id === s.presetId);

  $('reveal-mode-badge').textContent = (preset ? preset.name : 'CUSTOM').toUpperCase();
  $('btn-play-again').hidden = !isHost;
  $('btn-show-podium').hidden = s.settings.scoreboard !== 'on';
  $('reveal-host-nav').hidden = !isHost || isAnim || s.showPodium;

  // Books list
  $('reveal-book-list').innerHTML = s.albums.map((alb, idx) => `
    <li>
      <button type="button" class="book-btn${idx === s.revealAlbumIdx && !s.showPodium ? ' is-active' : ''}" data-book="${idx}">
        ${renderAvatarSVG(alb.ownerAvatar, 34)}
        <span>${esc(alb.ownerName)}'s Book</span>
      </button>
    </li>
  `).join('');
  $('reveal-book-list').querySelectorAll('[data-book]').forEach((btn) => {
    btn.addEventListener('click', () => game.selectRevealAlbum(Number(btn.dataset.book)));
  });

  const alb = s.albums[s.revealAlbumIdx];
  if (!alb) return;

  $('reveal-owner').innerHTML = `${renderAvatarSVG(alb.ownerAvatar, 40)}<span>${esc(alb.ownerName)}'s ${isAnim ? 'Animation' : 'Book'}</span>`;

  // Scoreboard Podium View
  if (s.showPodium) {
    stopFlipbook();
    $('album-feed').hidden = true;
    $('flipbook-stage').hidden = true;
    $('podium-stage').hidden = false;
    renderPodium(s);
    return;
  }
  $('podium-stage').hidden = true;

  // Flipbook Animation Player
  if (isAnim) {
    $('album-feed').hidden = true;
    $('flipbook-stage').hidden = false;
    renderFlipbook(s, alb);
    return;
  }

  // Standard Telephone Book Feed
  stopFlipbook();
  $('flipbook-stage').hidden = true;
  $('album-feed').hidden = false;

  const shown = alb.entries.slice(0, s.revealStep);
  const feed = $('album-feed');
  const allowVote = s.settings.scoreboard === 'on';

  feed.innerHTML = shown.map((e, idx) => {
    const key = `${s.revealAlbumIdx}:${idx}`;
    const voters = s.votes[key] || [];
    const voted = voters.includes(game.me.id);
    const voteHtml = allowVote
      ? `<button type="button" class="vote-btn${voted ? ' is-voted' : ''}" data-vote="${idx}">★ ${voters.length}</button>`
      : '';
    if (e.type === 'draw') {
      return `
        <article class="entry-row is-draw">
          ${renderAvatarSVG(e.authorAvatar, 44)}
          <div class="entry-bubble is-draw">
            <div class="entry-meta"><span>${esc(e.authorName)} drew</span>${voteHtml}</div>
            ${e.content ? `<img class="entry-img" src="${e.content}" alt="Drawing by ${esc(e.authorName)}" />` : '<p class="entry-text">(blank canvas)</p>'}
          </div>
        </article>
      `;
    }
    return `
      <article class="entry-row is-write">
        ${renderAvatarSVG(e.authorAvatar, 44)}
        <div class="entry-bubble">
          <div class="entry-meta"><span>${esc(e.authorName)} wrote</span>${voteHtml}</div>
          <p class="entry-text">${esc(e.content || '(blank)')}</p>
        </div>
      </article>
    `;
  }).join('');

  feed.querySelectorAll('[data-vote]').forEach((b) => {
    b.addEventListener('click', () => game.toggleVote(s.revealAlbumIdx, Number(b.dataset.vote)));
  });
  feed.scrollTop = feed.scrollHeight;

  const isLastEntry = s.revealStep >= alb.entries.length;
  const isLastBook = s.revealAlbumIdx >= s.albums.length - 1;
  $('btn-reveal-next').textContent = isLastEntry
    ? (isLastBook ? (allowVote ? 'SHOW PODIUM 🏆' : 'FINISHED!') : 'NEXT BOOK →')
    : 'NEXT →';
  $('btn-reveal-next').disabled = isLastEntry && isLastBook && !allowVote;
}

function renderFlipbook(s, alb) {
  const frames = alb.entries.filter((e) => e.type === 'draw' && e.content);
  if (!frames.length) return;
  if (flipFrameIdx >= frames.length) flipFrameIdx = 0;

  $('flip-fps-val').textContent = `${s.revealFps} FPS`;
  $('range-flip-fps').value = String(s.revealFps);
  $('btn-flip-play').textContent = s.revealPlaying ? 'PAUSE' : 'PLAY';

  const paintFrame = () => {
    const f = frames[flipFrameIdx % frames.length];
    $('flipbook-img').src = f.content;
    $('flipbook-author-tag').textContent = `Frame ${(flipFrameIdx % frames.length) + 1} / ${frames.length} · ${f.authorName}`;
    $('flipbook-strip').querySelectorAll('.strip-thumb').forEach((th, i) => {
      th.classList.toggle('is-active', i === flipFrameIdx % frames.length);
    });
  };

  $('flipbook-strip').innerHTML = frames.map((f, i) => `
    <button type="button" class="strip-thumb${i === flipFrameIdx ? ' is-active' : ''}" data-frame="${i}" title="Frame ${i + 1} by ${esc(f.authorName)}">
      <img src="${f.content}" alt="Frame ${i + 1}" />
    </button>
  `).join('');

  $('flipbook-strip').querySelectorAll('[data-frame]').forEach((b) => {
    b.addEventListener('click', () => {
      flipFrameIdx = Number(b.dataset.frame);
      paintFrame();
    });
  });

  paintFrame();
  stopFlipbook();
  if (s.revealPlaying && frames.length > 1) {
    flipTimer = setInterval(() => {
      flipFrameIdx = (flipFrameIdx + 1) % frames.length;
      paintFrame();
    }, Math.round(1000 / Math.max(1, s.revealFps)));
  }
}

function renderPodium(s) {
  const scores = new Map();
  for (const p of s.players) scores.set(p.id, { player: p, stars: 0 });
  s.albums.forEach((alb, ai) => {
    alb.entries.forEach((e, ei) => {
      const voters = s.votes[`${ai}:${ei}`] || [];
      if (scores.has(e.authorId)) scores.get(e.authorId).stars += voters.length;
    });
  });

  const ranked = Array.from(scores.values()).sort((a, b) => b.stars - a.stars);
  $('podium-stage').innerHTML = `
    <h2 class="podium-title">🏆 FINAL SCOREBOARD</h2>
    <div class="podium-list">
      ${ranked.map((r, i) => `
        <div class="podium-row${i === 0 ? ' is-first' : ''}">
          <span class="podium-rank">#${i + 1}</span>
          ${renderAvatarSVG(r.player.avatar, 40)}
          <span>${esc(r.player.name)}</span>
          <span class="podium-score">★ ${r.stars}</span>
        </div>
      `).join('')}
    </div>
  `;
}

initStaticUI();
renderApp(game.state);
