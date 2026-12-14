/* ==========================================================================
   js/game.js — Host-Authoritative Gartic Phone Engine (All 15 Modes + Custom)
   Computes exact turn schedules, Latin-square book routing, shrinking/custom
   timers, Bot players, Pass & Play hotseat, Watch Party sync & Scoreboard.
   ========================================================================== */

import {
  PRESETS, getPreset, AVATARS, BOT_NAMES,
  randomPrompt, generateBotDrawing, generateBotText,
} from './config.js';
import { RoomNetwork, generateRoomCode } from './net.js';
import { SFX } from './sound.js';

export class GarticGame {
  constructor(onUpdate) {
    this.net = new RoomNetwork();
    this.onUpdate = onUpdate || (() => {});
    this.onReaction = null; // (emoji, senderName)
    this.onToast = null; // (msg)
    this.onCollectDraft = null; // () => { content, foreground }

    // Local player profile
    this.me = this._loadProfile();

    // Shared room state (authoritative on Host, mirrored on Guests)
    this.state = {
      screen: 'home', // home | lobby | game | reveal
      roomCode: '',
      hostId: '',
      maxPlayers: 14,
      passAndPlay: false,
      presetId: 'normal',
      settings: { ...PRESETS[0].settings },
      players: [], // [{ id, name, avatar, isHost, isBot, ready }]
      transport: 'Offline',

      // Active match fields
      turn: 0,
      totalTurns: 4,
      turnSchedule: [], // ['write', 'draw', ...]
      turnDurationSec: 60,
      turnEndsAt: 0, // epoch ms (0 = infinite / host decision)
      readyIds: [],

      // Local player's task for current turn
      myTask: null, // { turn, type, bookId, prompt, prevImage, backgroundImage, onionImage, secret, keepDrawing, title, subtitle }
      myDone: false,

      // Pass & Play hotseat state
      hotseatQueue: [], // human player IDs remaining this turn
      hotseatActiveId: null,
      hotseatCurtain: false,

      // Reveal / Watch Party state
      albums: [], // [{ id, ownerId, ownerName, ownerAvatar, entries: [{ turn, type, authorId, authorName, authorAvatar, content }] }]
      revealAlbumIdx: 0,
      revealStep: 1, // how many entries revealed in current album
      revealFps: 4,
      revealPlaying: true,
      votes: {}, // `${albumIdx}:${entryIdx}` -> [voterId, ...]
      showPodium: false,
    };

    // Host-only secret authoritative match storage
    this._hostAlbums = [];
    this._hostSubmissions = new Map(); // playerId -> { content, foreground }
    this._turnTimer = null;
    this._botTimers = [];
    this._autoRevealTimer = null;
    this._helloTimer = null;
    this._lastTickSec = -1;

    this._bindNetwork();
  }

  _loadProfile() {
    let name = '';
    let avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)].id;
    try {
      name = localStorage.getItem('gp-name') || '';
      const savedAv = localStorage.getItem('gp-avatar');
      if (savedAv && AVATARS.some((a) => a.id === savedAv)) avatar = savedAv;
    } catch (_) {}
    return { id: this.net.selfId, name, avatar };
  }

  saveProfile(name, avatar) {
    this.me.name = String(name || '').trim().slice(0, 18) || 'Player';
    if (avatar && AVATARS.some((a) => a.id === avatar)) this.me.avatar = avatar;
    try {
      localStorage.setItem('gp-name', this.me.name);
      localStorage.setItem('gp-avatar', this.me.avatar);
    } catch (_) {}
  }

  isHost() {
    return this.state.hostId === this.me.id;
  }

  _emit() {
    this.onUpdate(this.state);
  }

  _toast(msg) {
    if (this.onToast) this.onToast(msg);
  }

  /* ------------------------------------------------------------------------
     Room Creation, Joining & Lobby Management
     ------------------------------------------------------------------------ */
  async createRoom(presetId = 'normal') {
    this.saveProfile(this.me.name, this.me.avatar);
    const code = generateRoomCode();
    const preset = getPreset(presetId);

    await this.net.join(code, 'host');
    this.state.screen = 'lobby';
    this.state.roomCode = code;
    this.state.hostId = this.me.id;
    this.state.presetId = preset.id;
    this.state.settings = { ...preset.settings };
    this.state.passAndPlay = false;
    this.state.players = [{
      id: this.me.id,
      name: this.me.name,
      avatar: this.me.avatar,
      isHost: true,
      isBot: false,
    }];
    this.state.albums = [];
    this._emit();
    SFX.join();
    return code;
  }

  async joinRoom(roomCode) {
    this.saveProfile(this.me.name, this.me.avatar);
    const code = await this.net.join(roomCode, 'guest');
    this.state.screen = 'lobby';
    this.state.roomCode = code;
    this.state.hostId = '';
    this.state.players = [{
      id: this.me.id,
      name: this.me.name,
      avatar: this.me.avatar,
      isHost: false,
      isBot: false,
    }];
    this._emit();

    const sendHello = () => {
      if (this.state.roomCode !== code || this.state.hostId) return;
      this.net.broadcast('hello', {
        id: this.me.id,
        name: this.me.name,
        avatar: this.me.avatar,
      });
    };
    sendHello();
    clearInterval(this._helloTimer);
    this._helloTimer = setInterval(sendHello, 1100);
    setTimeout(() => {
      if (!this.state.hostId && this.state.roomCode === code) {
        this._toast('Still waiting for Host… Make sure the Host tab is open!');
      }
    }, 5500);
  }

  leaveRoom() {
    this._clearTimers();
    clearInterval(this._helloTimer);
    this.net.leave();
    this.state.screen = 'home';
    this.state.roomCode = '';
    this.state.hostId = '';
    this.state.players = [];
    this.state.myTask = null;
    this._emit();
  }

  setMaxPlayers(n) {
    if (!this.isHost()) return;
    this.state.maxPlayers = Math.max(2, Math.min(30, Number(n) || 14));
    this._broadcastLobby();
  }

  selectPreset(presetId) {
    if (!this.isHost()) return;
    const p = getPreset(presetId);
    this.state.presetId = p.id;
    this.state.settings = { ...p.settings };
    if (p.id === 'crowd' && this.state.maxPlayers < 20) this.state.maxPlayers = 30;
    SFX.click();
    this._broadcastLobby();
  }

  updateCustomSetting(key, val) {
    if (!this.isHost()) return;
    this.state.presetId = 'custom';
    this.state.settings = { ...this.state.settings, [key]: val };
    SFX.click();
    this._broadcastLobby();
  }

  togglePassAndPlay() {
    if (!this.isHost()) return;
    this.state.passAndPlay = !this.state.passAndPlay;
    SFX.click();
    this._broadcastLobby();
  }

  addLocalPlayer(name, isBot = false) {
    if (!this.isHost()) return;
    if (this.state.players.length >= this.state.maxPlayers) {
      this._toast('Room is full!');
      return;
    }
    const usedNames = new Set(this.state.players.map((p) => p.name));
    const usedAvatars = new Set(this.state.players.map((p) => p.avatar));
    const freeAvatars = AVATARS.filter((a) => !usedAvatars.has(a.id));
    const av = (freeAvatars.length ? freeAvatars : AVATARS)[Math.floor(Math.random() * (freeAvatars.length || AVATARS.length))];

    let finalName = String(name || '').trim().slice(0, 16);
    if (!finalName) {
      if (isBot) {
        finalName = BOT_NAMES.find((b) => !usedNames.has(b)) || `Bot ${this.state.players.length + 1}`;
      } else {
        finalName = `Player ${this.state.players.length + 1}`;
      }
    }

    this.state.players.push({
      id: (isBot ? 'bot_' : 'local_') + Math.random().toString(36).slice(2, 8),
      name: finalName,
      avatar: av.id,
      isHost: false,
      isBot: !!isBot,
      isLocalHotseat: !isBot,
    });
    if (!isBot) this.state.passAndPlay = true;
    SFX.join();
    this._broadcastLobby();
  }

  kickPlayer(playerId) {
    if (!this.isHost() || playerId === this.me.id) return;
    this.state.players = this.state.players.filter((p) => p.id !== playerId);
    this.net.sendTo(playerId, 'kicked', {});
    this._broadcastLobby();
  }

  _broadcastLobby() {
    this._emit();
    if (!this.isHost()) return;
    this.net.broadcast('lobby-state', {
      roomCode: this.state.roomCode,
      hostId: this.state.hostId,
      maxPlayers: this.state.maxPlayers,
      passAndPlay: this.state.passAndPlay,
      presetId: this.state.presetId,
      settings: this.state.settings,
      players: this.state.players,
    });
  }

  /* ------------------------------------------------------------------------
     Match Start, Turn Scheduling & Latin-Square Book Routing
     ------------------------------------------------------------------------ */
  computeTurnSchedule(playerCount) {
    const s = this.state.settings;
    let total = playerCount;
    if (this.state.presetId === 'solo') total = 5;
    else if (s.turns === 'few') total = Math.max(2, Math.min(3, playerCount));
    else if (s.turns === 'all+1') total = playerCount + 1;
    else if (s.turns === '5') total = 5;
    else if (s.turns === '8') total = 8;
    else total = Math.max(2, playerCount);

    if (this.state.presetId === 'solo') {
      return Array.from({ length: 5 }, () => 'draw');
    }

    const sched = [];
    for (let i = 0; i < total; i++) {
      if (s.flow === 'only-draw' || s.flow === 'background') sched.push('draw');
      else if (s.flow === 'only-write') sched.push('write');
      else if (s.flow === 'draw-write') sched.push(i % 2 === 0 ? 'draw' : 'write');
      else if (s.flow === 'write-start' || s.flow === 'icebreaker') sched.push(i === 0 ? 'write' : 'draw');
      else if (s.flow === 'sandwich') sched.push(i === 0 || i === total - 1 ? 'write' : 'draw');
      else sched.push(i % 2 === 0 ? 'write' : 'draw'); // write-draw (Normal)
    }
    return sched;
  }

  computeTurnDuration(turnIdx, totalTurns, taskType) {
    const t = this.state.settings.time;
    if (t === 'infinite' || t === 'host') return 0;
    const isDraw = taskType === 'draw';
    if (t === 'fast') return isDraw ? 35 : 22;
    if (t === 'slow') return isDraw ? 120 : 60;
    if (t === 'regressive') {
      // Knock-Off signature shrinking clock!
      const pct = totalTurns > 1 ? turnIdx / (totalTurns - 1) : 0;
      return Math.max(12, Math.round(62 - pct * 48));
    }
    if (t === 'progressive') {
      const pct = totalTurns > 1 ? turnIdx / (totalTurns - 1) : 0;
      return Math.round(28 + pct * 62);
    }
    return isDraw ? 65 : 35; // normal
  }

  startGame() {
    if (!this.isHost()) return;
    const preset = getPreset(this.state.presetId);
    const minP = this.state.presetId === 'solo' ? 1 : 2;
    if (this.state.players.length < minP) {
      this._toast(`Need at least ${minP} players (invite friends, click + Add Bot, or pick Solo)!`);
      return;
    }

    this._clearTimers();
    const players = this.state.players;
    const schedule = this.computeTurnSchedule(players.length);

    this.state.screen = 'game';
    this.state.turn = 0;
    this.state.totalTurns = schedule.length;
    this.state.turnSchedule = schedule;
    this.state.votes = {};
    this.state.showPodium = false;

    // Initialize one book per player
    this._hostAlbums = players.map((p) => ({
      id: `book_${p.id}`,
      ownerId: p.id,
      ownerName: p.name,
      ownerAvatar: p.avatar,
      entries: [],
      bgLayer: null,
      lastForeground: null,
    }));

    SFX.start();
    this._beginHostTurn(0);
  }

  _beginHostTurn(turnIdx) {
    this._clearTimers();
    const players = this.state.players;
    const taskType = this.state.turnSchedule[turnIdx] || 'draw';
    const durSec = this.computeTurnDuration(turnIdx, this.state.totalTurns, taskType);
    const endsAt = durSec > 0 ? Date.now() + durSec * 1000 : 0;

    this.state.turn = turnIdx;
    this.state.turnDurationSec = durSec;
    this.state.turnEndsAt = endsAt;
    this.state.readyIds = [];
    this.state.myDone = false;
    this._hostSubmissions.clear();
    this._lastTickSec = -1;

    // Check if Pass & Play hotseat queue is needed (multiple local human players on Host device)
    const localHumans = players.filter((p) => p.id === this.me.id || p.isLocalHotseat);
    const useHotseat = this.state.passAndPlay && localHumans.length > 1;
    this.state.hotseatQueue = useHotseat ? localHumans.map((p) => p.id) : [];
    this.state.hotseatActiveId = useHotseat ? localHumans[0].id : this.me.id;
    this.state.hotseatCurtain = useHotseat;

    // Build & deliver each player's task
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const task = this._buildTaskFor(i, turnIdx, taskType);

      if (p.isBot) {
        this._scheduleBotTurn(p, task, 700 + i * 320);
      } else if (p.id === this.state.hotseatActiveId) {
        this.state.myTask = task;
      } else if (!p.isLocalHotseat) {
        this.net.sendTo(p.id, 'turn-start', {
          turn: turnIdx,
          totalTurns: this.state.totalTurns,
          turnDurationSec: durSec,
          turnEndsAt: endsAt,
          settings: this.state.settings,
          presetId: this.state.presetId,
          players: this.state.players,
          task,
        });
      }
    }

    this._emit();

    // Start countdown ticker if timed
    if (endsAt > 0) {
      let closing = false;
      this._turnTimer = setInterval(() => {
        const rem = Math.ceil((this.state.turnEndsAt - Date.now()) / 1000);
        if (rem <= 10 && rem > 0 && rem !== this._lastTickSec) {
          this._lastTickSec = rem;
          SFX.tick(rem <= 3);
        }
        if (rem <= 0 && !closing) {
          closing = true;
          this._collectHostDraft();
          this.net.broadcast('turn-closing', { turn: this.state.turn });
          clearInterval(this._turnTimer);
          this._turnTimer = null;
          const hasRemoteHumans = this.state.players.some((p) => p.id !== this.me.id && !p.isBot && !p.isLocalHotseat);
          setTimeout(() => {
            if (this.state.screen === 'game' && this.state.turn === turnIdx) {
              this._finishHostTurn();
            }
          }, hasRemoteHumans ? 650 : 60);
        } else if (!closing) {
          this._emit();
        }
      }, 250);
    }
  }

  _buildTaskFor(playerIdx, turnIdx, taskType) {
    const n = this.state.players.length;
    const s = this.state.settings;
    const isSolo = this.state.presetId === 'solo';
    const bookIdx = isSolo ? 0 : (playerIdx + turnIdx) % n;
    const book = this._hostAlbums[bookIdx];
    const prev = book.entries[book.entries.length - 1] || null;
    const firstWrite = book.entries.find((e) => e.type === 'write') || null;

    let title = taskType === 'write' ? 'WRITE A SENTENCE' : 'TIME TO DRAW!';
    let subtitle = '';
    let prompt = '';
    let prevImage = null;
    let baseImage = null;
    let onionImage = null;
    let backgroundImage = null;
    let referenceImage = null;

    if (taskType === 'write') {
      if (turnIdx === 0) {
        if (s.flow === 'icebreaker') {
          title = 'ASK A FUN QUESTION';
          subtitle = 'Everyone else will answer it with drawings!';
        } else if (s.flow === 'only-write') {
          title = 'START THE STORY';
          subtitle = 'Write the opening sentence of an absurd tale!';
        } else {
          title = 'WRITE A SENTENCE';
          subtitle = 'Come up with something hilarious for someone to draw!';
        }
      } else if (prev && prev.type === 'draw') {
        title = 'DESCRIBE THIS DRAWING';
        subtitle = 'What on earth did they draw?';
        prevImage = prev.content;
      } else if (prev && prev.type === 'write') {
        title = 'CONTINUE THE STORY';
        subtitle = 'Add the next hilarious sentence!';
        prompt = prev.content;
      }
    } else {
      // Draw task
      if (turnIdx === 0) {
        if (s.flow === 'background') {
          title = 'DRAW THE BACKGROUND';
          subtitle = 'This stage stays locked behind every animation frame!';
        } else if (this.state.presetId === 'complement' || this.state.presetId === 'missing') {
          title = 'START WITH A SKETCH';
          subtitle = 'Draw the beginning — others will add directly onto it!';
        } else if (isSolo || s.animation === 'on') {
          title = 'DRAW FRAME 1';
          subtitle = 'Kick off your animated flipbook!';
        } else {
          title = 'DRAW ANYTHING!';
          subtitle = 'Make something wild for the next player!';
        }
      } else if (prev && prev.type === 'write') {
        title = s.flow === 'icebreaker' ? 'DRAW YOUR ANSWER!' : 'DRAW THIS SENTENCE!';
        prompt = prev.content;
      } else if (prev && prev.type === 'draw') {
        if (s.keepDrawing === 'previous') {
          title = this.state.presetId === 'coop' && firstWrite ? 'KEEP BUILDING IT!' : 'ADD TO THIS DRAWING!';
          prompt = firstWrite ? firstWrite.content : '';
          baseImage = prev.content;
        } else if (s.keepDrawing === 'onion') {
          title = `ANIMATE FRAME ${turnIdx + 1}`;
          subtitle = 'Trace or move the ghost frame slightly to animate!';
          onionImage = prev.content;
        } else if (s.keepDrawing === 'background') {
          title = `ANIMATE FRAME ${turnIdx}`;
          subtitle = 'Draw characters over the locked background!';
          backgroundImage = book.bgLayer;
          onionImage = book.lastForeground;
        } else if (s.keepDrawing === 'reference') {
          title = 'COPY THIS DRAWING FAST!';
          subtitle = 'Replicate it as closely as you can before time runs out!';
          referenceImage = prev.content;
        } else {
          title = 'DRAW WHAT YOU SEE!';
          referenceImage = prev.content;
        }
      }
    }

    return {
      turn: turnIdx,
      type: taskType,
      bookId: book.id,
      bookIdx,
      title,
      subtitle,
      prompt,
      prevImage,
      baseImage,
      onionImage,
      backgroundImage,
      referenceImage,
      secret: s.secrecy === 'on',
      keepDrawing: s.keepDrawing,
    };
  }

  _scheduleBotTurn(bot, task, delayMs) {
    const tid = setTimeout(async () => {
      if (this.state.screen !== 'game' || this.state.turn !== task.turn) return;
      let content = '';
      if (task.type === 'write') {
        content = task.turn === 0
          ? randomPrompt(this.state.settings.flow)
          : generateBotText(task.prompt, this.state.settings.flow === 'only-write', task.turn * 17 + bot.name.length);
      } else {
        content = await generateBotDrawing(
          task.prompt || randomPrompt(),
          task.baseImage || task.backgroundImage || null,
          task.turn * 31 + bot.name.length * 7
        );
      }
      this._recordSubmission(bot.id, { content, foreground: content });
    }, delayMs);
    this._botTimers.push(tid);
  }

  /* ------------------------------------------------------------------------
     Player Submissions (Write / Draw Done, Edit, Hotseat Step, Host Skip)
     ------------------------------------------------------------------------ */
  submitTurn(content, foreground = null, markDone = true) {
    if (this.state.screen !== 'game' || !this.state.myTask) return;
    const activePlayerId = this.state.hotseatQueue.length ? this.state.hotseatActiveId : this.me.id;

    if (this.isHost()) {
      this._recordSubmission(activePlayerId, { content, foreground, markDone });

      // Pass & Play hotseat advance to next local human player!
      if (markDone && this.state.hotseatQueue.length) {
        const curIdx = this.state.hotseatQueue.indexOf(activePlayerId);
        if (curIdx >= 0 && curIdx < this.state.hotseatQueue.length - 1) {
          const nextId = this.state.hotseatQueue[curIdx + 1];
          const pIdx = this.state.players.findIndex((p) => p.id === nextId);
          this.state.hotseatActiveId = nextId;
          this.state.hotseatCurtain = true;
          this.state.myDone = false;
          this.state.myTask = this._buildTaskFor(pIdx, this.state.turn, this.state.turnSchedule[this.state.turn]);
          SFX.ready();
          this._emit();
          return;
        }
      }
      this.state.myDone = markDone;
      if (markDone) SFX.ready();
      this._emit();
    } else {
      this.state.myDone = markDone;
      if (markDone) SFX.ready();
      this.net.sendTo(this.state.hostId, 'submit-turn', {
        turn: this.state.turn,
        content,
        foreground,
        markDone,
      });
      this._emit();
    }
  }

  dismissHotseatCurtain() {
    this.state.hotseatCurtain = false;
    SFX.click();
    this._emit();
  }

  unmarkDone() {
    if (this.state.screen !== 'game') return;
    this.state.myDone = false;
    if (this.isHost()) {
      this.state.readyIds = this.state.readyIds.filter((id) => id !== this.me.id);
      this.net.broadcast('ready-sync', { readyIds: this.state.readyIds });
    } else {
      this.net.sendTo(this.state.hostId, 'unready', { turn: this.state.turn });
    }
    this._emit();
  }

  _collectHostDraft() {
    if (!this.onCollectDraft) return;
    const activeId = this.state.hotseatQueue.length ? this.state.hotseatActiveId : this.me.id;
    if (!this._hostSubmissions.has(activeId) || !this.state.myDone) {
      const draft = this.onCollectDraft();
      if (draft) {
        this._hostSubmissions.set(activeId, {
          content: draft.content || '',
          foreground: draft.foreground || draft.content || '',
        });
      }
    }
  }

  hostForceNextTurn() {
    if (!this.isHost() || this.state.screen !== 'game') return;
    this._collectHostDraft();
    this._finishHostTurn();
  }

  _recordSubmission(playerId, { content, foreground, markDone = true }) {
    this._hostSubmissions.set(playerId, { content, foreground: foreground || content });
    if (markDone && !this.state.readyIds.includes(playerId)) {
      this.state.readyIds = [...this.state.readyIds, playerId];
    }
    this.net.broadcast('ready-sync', { readyIds: this.state.readyIds });
    this._emit();

    if (this.state.readyIds.length >= this.state.players.length) {
      setTimeout(() => {
        if (this.state.screen === 'game' && this.state.readyIds.length >= this.state.players.length) {
          this._finishHostTurn();
        }
      }, 280);
    }
  }

  _finishHostTurn() {
    this._clearTimers();
    const players = this.state.players;
    const turnIdx = this.state.turn;
    const taskType = this.state.turnSchedule[turnIdx] || 'draw';
    const isSolo = this.state.presetId === 'solo';

    // Commit everyone's entry into their assigned book
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const bookIdx = isSolo ? 0 : (i + turnIdx) % players.length;
      const book = this._hostAlbums[bookIdx];
      const sub = this._hostSubmissions.get(p.id);
      let content = sub ? sub.content : '';

      if (taskType === 'write' && !String(content || '').trim()) {
        content = randomPrompt(this.state.settings.flow);
      }

      if (taskType === 'draw' && this.state.settings.flow === 'background') {
        if (turnIdx === 0) {
          book.bgLayer = content;
        } else {
          book.lastForeground = sub ? sub.foreground : content;
        }
      }

      book.entries.push({
        turn: turnIdx,
        type: taskType,
        authorId: p.id,
        authorName: p.name,
        authorAvatar: p.avatar,
        content,
      });
    }

    if (turnIdx + 1 < this.state.totalTurns) {
      this._beginHostTurn(turnIdx + 1);
    } else {
      this._enterReveal();
    }
  }

  /* ------------------------------------------------------------------------
     Album Reveal / Watch Party, Reactions & Scoreboard Voting
     ------------------------------------------------------------------------ */
  _enterReveal() {
    this._clearTimers();
    const albums = this.state.presetId === 'solo' ? [this._hostAlbums[0]] : this._hostAlbums;
    this.state.screen = 'reveal';
    this.state.albums = albums;
    this.state.revealAlbumIdx = 0;
    this.state.revealStep = 1;
    this.state.revealPlaying = true;
    this.state.showPodium = false;
    SFX.fanfare();
    this._emit();

    this.net.broadcast('reveal-start', {
      albums,
      revealAlbumIdx: 0,
      revealStep: 1,
      revealFps: this.state.revealFps,
      settings: this.state.settings,
      presetId: this.state.presetId,
    });
  }

  selectRevealAlbum(idx) {
    if (idx < 0 || idx >= this.state.albums.length) return;
    if (!this.isHost() && this.state.hostId) return; // Host drives watch party
    this.state.revealAlbumIdx = idx;
    this.state.revealStep = 1;
    this.state.showPodium = false;
    SFX.reveal();
    this._syncReveal();
  }

  revealNextEntry() {
    if (!this.isHost() && this.state.hostId) return;
    const alb = this.state.albums[this.state.revealAlbumIdx];
    if (!alb) return;
    if (this.state.revealStep < alb.entries.length) {
      this.state.revealStep++;
      SFX.reveal();
    } else if (this.state.revealAlbumIdx + 1 < this.state.albums.length) {
      this.state.revealAlbumIdx++;
      this.state.revealStep = 1;
      SFX.reveal();
    } else if (this.state.settings.scoreboard === 'on') {
      this.state.showPodium = true;
      SFX.fanfare();
    }
    this._syncReveal();
  }

  revealAllCurrent() {
    if (!this.isHost() && this.state.hostId) return;
    const alb = this.state.albums[this.state.revealAlbumIdx];
    if (!alb) return;
    this.state.revealStep = alb.entries.length;
    SFX.pop();
    this._syncReveal();
  }

  setRevealFps(fps) {
    this.state.revealFps = Math.max(1, Math.min(12, Number(fps) || 4));
    this._syncReveal();
  }

  toggleRevealPlay() {
    this.state.revealPlaying = !this.state.revealPlaying;
    this._syncReveal();
  }

  togglePodium() {
    this.state.showPodium = !this.state.showPodium;
    if (this.state.showPodium) SFX.fanfare();
    this._syncReveal();
  }

  toggleVote(albumIdx, entryIdx) {
    const key = `${albumIdx}:${entryIdx}`;
    if (this.isHost()) {
      this._applyVote(key, this.me.id);
    } else {
      this.net.sendTo(this.state.hostId, 'vote', { key });
    }
  }

  _applyVote(key, voterId) {
    const list = new Set(this.state.votes[key] || []);
    if (list.has(voterId)) list.delete(voterId);
    else list.add(voterId);
    this.state.votes = { ...this.state.votes, [key]: Array.from(list) };
    SFX.pop();
    this._syncReveal();
  }

  sendReaction(emoji) {
    SFX.react();
    if (this.onReaction) this.onReaction(emoji, this.me.name);
    this.net.broadcast('reaction', { emoji, name: this.me.name });
  }

  playAgain() {
    if (!this.isHost()) return;
    this._clearTimers();
    this.state.screen = 'lobby';
    this.state.albums = [];
    this.state.myTask = null;
    this.state.myDone = false;
    this.state.showPodium = false;
    SFX.click();
    this._broadcastLobby();
  }

  _syncReveal() {
    this._emit();
    if (!this.isHost()) return;
    this.net.broadcast('reveal-sync', {
      revealAlbumIdx: this.state.revealAlbumIdx,
      revealStep: this.state.revealStep,
      revealFps: this.state.revealFps,
      revealPlaying: this.state.revealPlaying,
      votes: this.state.votes,
      showPodium: this.state.showPodium,
    });
  }

  _clearTimers() {
    if (this._turnTimer) { clearInterval(this._turnTimer); this._turnTimer = null; }
    if (this._autoRevealTimer) { clearInterval(this._autoRevealTimer); this._autoRevealTimer = null; }
    for (const t of this._botTimers) clearTimeout(t);
    this._botTimers = [];
  }

  /* ------------------------------------------------------------------------
     Network Message Handlers
     ------------------------------------------------------------------------ */
  _bindNetwork() {
    this.net.onTransportChange = (label) => {
      this.state.transport = label;
      this._emit();
    };

    this.net.onPeerDisconnect = (peerId) => {
      if (this.isHost()) {
        const before = this.state.players.length;
        this.state.players = this.state.players.filter((p) => p.id !== peerId);
        if (this.state.players.length !== before) {
          this._toast('A player left the room');
          this._broadcastLobby();
        }
      } else if (peerId === this.state.hostId) {
        this._toast('Host disconnected from the room.');
      }
    };

    this.net.onMessage = (fromId, type, payload) => {
      if (type === '__rtc_peer_join') {
        if (this.isHost() && this.state.screen === 'lobby') {
          this._broadcastLobby();
        } else if (!this.isHost() && !this.state.hostId && this.state.roomCode) {
          this.net.broadcast('hello', { id: this.me.id, name: this.me.name, avatar: this.me.avatar });
        }
        return;
      }

      if (type === 'reaction') {
        SFX.react();
        if (this.onReaction) this.onReaction(payload.emoji, payload.name);
        return;
      }

      // Host receives guest messages
      if (this.isHost()) {
        if (type === 'hello') {
          if (this.state.screen !== 'lobby') {
            this.net.sendTo(fromId, 'join-error', { msg: 'Match already in progress!' });
            return;
          }
          if (this.state.players.length >= this.state.maxPlayers && !this.state.players.some((p) => p.id === fromId)) {
            this.net.sendTo(fromId, 'join-error', { msg: 'Room is full!' });
            return;
          }
          const exists = this.state.players.find((p) => p.id === fromId);
          if (exists) {
            exists.name = payload.name;
            exists.avatar = payload.avatar;
          } else {
            this.state.players.push({
              id: fromId,
              name: String(payload.name || 'Player').slice(0, 18),
              avatar: payload.avatar || AVATARS[0].id,
              isHost: false,
              isBot: false,
            });
            SFX.join();
          }
          this._broadcastLobby();
        } else if (type === 'submit-turn' && this.state.screen === 'game' && payload.turn === this.state.turn) {
          this._recordSubmission(fromId, payload);
        } else if (type === 'unready' && this.state.screen === 'game' && payload.turn === this.state.turn) {
          this.state.readyIds = this.state.readyIds.filter((id) => id !== fromId);
          this.net.broadcast('ready-sync', { readyIds: this.state.readyIds });
          this._emit();
        } else if (type === 'vote' && this.state.screen === 'reveal') {
          this._applyVote(payload.key, fromId);
        }
        return;
      }

      // Guest receives host messages
      if (type === 'lobby-state') {
        clearInterval(this._helloTimer);
        this.state.screen = 'lobby';
        this.state.hostId = payload.hostId;
        this.state.maxPlayers = payload.maxPlayers;
        this.state.passAndPlay = payload.passAndPlay;
        this.state.presetId = payload.presetId;
        this.state.settings = payload.settings;
        this.state.players = payload.players;
        this._emit();
      } else if (type === 'join-error') {
        this._toast(payload.msg || 'Could not join room');
        this.leaveRoom();
      } else if (type === 'kicked') {
        this._toast('You were removed from the lobby.');
        this.leaveRoom();
      } else if (type === 'turn-start') {
        this._clearTimers();
        this.state.screen = 'game';
        this.state.turn = payload.turn;
        this.state.totalTurns = payload.totalTurns;
        this.state.turnDurationSec = payload.turnDurationSec;
        this.state.turnEndsAt = payload.turnEndsAt;
        this.state.settings = payload.settings;
        this.state.presetId = payload.presetId;
        this.state.players = payload.players;
        this.state.myTask = payload.task;
        this.state.myDone = false;
        this.state.readyIds = [];
        this._lastTickSec = -1;
        if (payload.turn === 0) SFX.start();
        else SFX.pop();
        this._emit();

        if (this.state.turnEndsAt > 0) {
          this._turnTimer = setInterval(() => {
            const rem = Math.ceil((this.state.turnEndsAt - Date.now()) / 1000);
            if (rem <= 10 && rem > 0 && rem !== this._lastTickSec) {
              this._lastTickSec = rem;
              SFX.tick(rem <= 3);
            }
            if (rem <= 0) {
              // Auto-send current draft before host closes turn!
              window.dispatchEvent(new CustomEvent('gp:autosubmit'));
              clearInterval(this._turnTimer);
              this._turnTimer = null;
            }
            this._emit();
          }, 250);
        }
      } else if (type === 'turn-closing' && this.state.screen === 'game' && payload.turn === this.state.turn) {
        if (!this.state.myDone && this.onCollectDraft) {
          const draft = this.onCollectDraft();
          if (draft) this.submitTurn(draft.content || '', draft.foreground || null, true);
        }
      } else if (type === 'ready-sync') {
        this.state.readyIds = payload.readyIds || [];
        this._emit();
      } else if (type === 'reveal-start') {
        this._clearTimers();
        this.state.screen = 'reveal';
        this.state.albums = payload.albums || [];
        this.state.revealAlbumIdx = payload.revealAlbumIdx || 0;
        this.state.revealStep = payload.revealStep || 1;
        this.state.revealFps = payload.revealFps || 4;
        this.state.settings = payload.settings;
        this.state.presetId = payload.presetId;
        this.state.showPodium = false;
        SFX.fanfare();
        this._emit();
      } else if (type === 'reveal-sync') {
        this.state.revealAlbumIdx = payload.revealAlbumIdx;
        this.state.revealStep = payload.revealStep;
        this.state.revealFps = payload.revealFps;
        this.state.revealPlaying = payload.revealPlaying;
        this.state.votes = payload.votes || {};
        this.state.showPodium = !!payload.showPodium;
        SFX.reveal();
        this._emit();
      }
    };
  }
}
