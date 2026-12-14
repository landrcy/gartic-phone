/* ==========================================================================
   js/net.js — Zero-Backend Real-Time Multiplayer Room Transport
   Combines Trystero 0.27 (Nostr + MQTT + Torrent parallel WebRTC relays) with
   BroadcastChannel for instant same-browser multi-tab play & automatic 12KB
   chunked transfer so rich PNG drawings transmit reliably without a server.
   ========================================================================== */

const APP_ID = 'landrcy.github.io/gartic-phone';
const CHUNK_SIZE = 12000;

const RTC_CONFIG = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

const STRATEGIES = [
  {
    id: 'nostr',
    urls: [
      'https://esm.sh/@trystero-p2p/nostr@0.27.0',
      'https://cdn.jsdelivr.net/npm/@trystero-p2p/nostr@0.27.0/+esm',
    ],
  },
  {
    id: 'mqtt',
    urls: [
      'https://esm.sh/@trystero-p2p/mqtt@0.27.0',
      'https://cdn.jsdelivr.net/npm/@trystero-p2p/mqtt@0.27.0/+esm',
    ],
  },
  {
    id: 'torrent',
    urls: [
      'https://esm.sh/@trystero-p2p/torrent@0.27.0',
      'https://cdn.jsdelivr.net/npm/@trystero-p2p/torrent@0.27.0/+esm',
    ],
  },
];

const modCache = new Map();
function loadStrategy(strat) {
  if (modCache.has(strat.id)) return modCache.get(strat.id);
  const p = (async () => {
    for (const url of strat.urls) {
      try {
        const mod = await import(/* @vite-ignore */ url);
        if (mod && typeof mod.joinRoom === 'function') return mod;
      } catch (_) {}
    }
    return null;
  })();
  modCache.set(strat.id, p);
  return p;
}

export function sanitizeRoomCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function makePeerId() {
  return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

export class RoomNetwork {
  constructor() {
    this.selfId = makePeerId();
    this.roomCode = '';
    this.role = 'offline'; // offline | host | guest
    this.bc = null;
    this.transports = [];
    this.rtcPeerMap = new Map(); // logicalId -> { stratIdx, rtcId }
    this.chunkBuffers = new Map(); // chunkMsgId -> { total, parts[], received }
    this.seenMsgs = new Set();
    this.connectedRelays = 0;
    this.nonce = 0;

    this.onMessage = null; // (fromId, type, payload)
    this.onPeerDisconnect = null; // (peerId)
    this.onTransportChange = null; // (statusLabel, online)

    window.addEventListener('beforeunload', () => {
      if (this.roomCode) {
        this.broadcast('bye', { id: this.selfId });
      }
    });
  }

  getInviteUrl(presetId = '') {
    const u = new URL(window.location.href);
    u.search = '';
    u.hash = '';
    if (this.roomCode) u.searchParams.set('room', this.roomCode);
    if (presetId && presetId !== 'normal') u.searchParams.set('mode', presetId);
    return u.toString();
  }

  leave() {
    this.nonce++;
    if (this.roomCode) {
      try { this.broadcast('bye', { id: this.selfId }); } catch (_) {}
    }
    if (this.bc) {
      try { this.bc.close(); } catch (_) {}
      this.bc = null;
    }
    for (const t of this.transports) {
      try { t.room.leave(); } catch (_) {}
    }
    this.transports = [];
    this.rtcPeerMap.clear();
    this.chunkBuffers.clear();
    this.seenMsgs.clear();
    this.roomCode = '';
    this.role = 'offline';
    this.connectedRelays = 0;
    this._emitTransport();
  }

  async join(roomCode, role = 'host') {
    this.leave();
    const myNonce = this.nonce;
    this.roomCode = sanitizeRoomCode(roomCode) || generateRoomCode();
    this.role = role;
    this._emitTransport('Connecting…');

    // 1. Local BroadcastChannel for instant multi-tab play & local testing
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.bc = new BroadcastChannel(`gp-room-${this.roomCode}`);
        this.bc.onmessage = (ev) => {
          const env = ev.data;
          if (!env || env.from === this.selfId) return;
          if (env.to && env.to !== this.selfId) return;
          this._handleRawEnvelope(env);
        };
      } catch (_) {}
    }

    // 2. Parallel decentralized WebRTC relays (Nostr + MQTT + Torrent)
    STRATEGIES.forEach(async (strat) => {
      const mod = await loadStrategy(strat);
      if (!mod || myNonce !== this.nonce) return;
      try {
        const room = mod.joinRoom(
          { appId: APP_ID, rtcConfig: RTC_CONFIG },
          `gp-${this.roomCode}`
        );
        const [sendRaw, onRaw] = room.makeAction('gpmsg');
        const entry = { id: strat.id, room, sendRaw, peers: new Set() };
        this.transports.push(entry);
        this.connectedRelays++;
        this._emitTransport();

        room.onPeerJoin((rtcId) => {
          entry.peers.add(rtcId);
          // Re-announce so new WebRTC peers discover us immediately
          if (this.onMessage) this.onMessage(this.selfId, '__rtc_peer_join', { rtcId });
        });

        room.onPeerLeave((rtcId) => {
          entry.peers.delete(rtcId);
          for (const [logicalId, info] of this.rtcPeerMap.entries()) {
            if (info.rtcId === rtcId && info.transport === entry) {
              this.rtcPeerMap.delete(logicalId);
              if (this.onPeerDisconnect) this.onPeerDisconnect(logicalId);
            }
          }
        });

        onRaw((env, rtcId) => {
          if (!env || env.from === this.selfId) return;
          if (env.from) this.rtcPeerMap.set(env.from, { transport: entry, rtcId });
          if (env.to && env.to !== this.selfId) return;
          this._handleRawEnvelope(env);
        });
      } catch (_) {}
    });

    this._emitTransport();
    return this.roomCode;
  }

  _emitTransport(override) {
    if (!this.onTransportChange) return;
    if (override) {
      this.onTransportChange(override, false);
      return;
    }
    if (!this.roomCode) {
      this.onTransportChange('Offline', false);
    } else if (this.connectedRelays > 0) {
      this.onTransportChange('Online P2P', true);
    } else {
      this.onTransportChange('Local / Syncing', true);
    }
  }

  _handleRawEnvelope(env) {
    if (env.mid) {
      if (this.seenMsgs.has(env.mid)) return;
      this.seenMsgs.add(env.mid);
      if (this.seenMsgs.size > 450) {
        const first = this.seenMsgs.values().next().value;
        this.seenMsgs.delete(first);
      }
    }

    if (env.type === '__chunk') {
      const { cid, idx, total, data, origType } = env.payload;
      let buf = this.chunkBuffers.get(cid);
      if (!buf) {
        buf = { total, parts: new Array(total), received: 0, origType, from: env.from };
        this.chunkBuffers.set(cid, buf);
      }
      if (buf.parts[idx] === undefined) {
        buf.parts[idx] = data;
        buf.received++;
      }
      if (buf.received === buf.total) {
        this.chunkBuffers.delete(cid);
        try {
          const parsed = JSON.parse(buf.parts.join(''));
          if (this.onMessage) this.onMessage(buf.from, buf.origType, parsed);
        } catch (_) {}
      }
      return;
    }

    if (env.type === 'bye' && this.onPeerDisconnect) {
      this.onPeerDisconnect(env.from);
      return;
    }

    if (this.onMessage) {
      this.onMessage(env.from, env.type, env.payload);
    }
  }

  _dispatchEnvelope(env, targetPeerId = null) {
    if (this.bc) {
      try { this.bc.postMessage(env); } catch (_) {}
    }
    if (targetPeerId && this.rtcPeerMap.has(targetPeerId)) {
      const info = this.rtcPeerMap.get(targetPeerId);
      try { info.transport.sendRaw(env, info.rtcId); } catch (_) {}
      return;
    }
    for (const t of this.transports) {
      if (t.peers.size > 0) {
        try { t.sendRaw(env); } catch (_) {}
      }
    }
  }

  sendTo(peerId, type, payload = {}) {
    if (!this.roomCode) return;
    this._sendPayload(type, payload, peerId);
  }

  broadcast(type, payload = {}) {
    if (!this.roomCode) return;
    this._sendPayload(type, payload, null);
  }

  _sendPayload(type, payload, to = null) {
    const serialized = JSON.stringify(payload ?? {});
    if (serialized.length <= CHUNK_SIZE) {
      const mid = `${this.selfId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      this._dispatchEnvelope({ mid, from: this.selfId, to, type, payload }, to);
      return;
    }

    // Automatically slice large payloads (PNG drawings, full albums) into 12KB chunks
    const cid = `${this.selfId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const total = Math.ceil(serialized.length / CHUNK_SIZE);
    for (let idx = 0; idx < total; idx++) {
      const data = serialized.slice(idx * CHUNK_SIZE, (idx + 1) * CHUNK_SIZE);
      const mid = `${cid}_${idx}`;
      this._dispatchEnvelope(
        { mid, from: this.selfId, to, type: '__chunk', payload: { cid, idx, total, data, origType: type } },
        to
      );
    }
  }
}
