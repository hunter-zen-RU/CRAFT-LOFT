import { EmoteId, MultiverseMessage, SimulatedTraveler } from '../types/game';

export interface PeerPlayer {
  id: string;
  name: string;
  dimensionId: string;
  x: number;
  y: number;
  z: number;
  facingAngle: number;
  action: 'idle' | 'moving' | 'mining';
  emote?: EmoteId | null;
  color: string;
  lastUpdate: number;
}

export const INITIAL_MESSAGES: MultiverseMessage[] = [
  {
    id: 'msg_1',
    dimensionId: 'loft_prime',
    authorName: 'Architect Vane',
    authorRole: 'Architect',
    x: 4,
    y: 2,
    z: -4,
    text: 'Harmonized the first essence vacuum extractor here. Idle rates surge under the twin moons!',
    upvotes: 42,
    timestamp: Date.now() - 1000 * 60 * 60 * 5,
  },
  {
    id: 'msg_2',
    dimensionId: 'loft_prime',
    authorName: 'Nomad Kaelen',
    authorRole: 'Traveler',
    x: 28,
    y: 6,
    z: 22,
    text: 'Crystals in the eastern crater resonate with high pitch when mined. Forge a prism pickaxe!',
    upvotes: 89,
    timestamp: Date.now() - 1000 * 60 * 60 * 18,
  },
  {
    id: 'msg_3',
    dimensionId: 'loft_ruins_zero_g',
    authorName: 'Astraea',
    authorRole: 'God',
    x: 0,
    y: 22,
    z: 35,
    text: 'The sky islands in this loft hold forgotten architecture. Jump pads let you soar effortlessly.',
    upvotes: 120,
    timestamp: Date.now() - 1000 * 60 * 60 * 2,
  },
];

export const INITIAL_TRAVELERS: SimulatedTraveler[] = [
  {
    id: 'trav_1',
    name: 'Astral Nomad Zephyr',
    title: 'Dimension Walker',
    originLoft: 'Loft #042',
    x: 8,
    y: 2,
    z: 12,
    targetX: 18,
    targetZ: 14,
    color: '#06b6d4',
    action: 'wandering',
    actionTimer: 4,
  },
  {
    id: 'trav_2',
    name: 'Architect Solon',
    title: 'Cosmic Mason',
    originLoft: 'Loft #777',
    x: -12,
    y: 3,
    z: -8,
    targetX: -16,
    targetZ: -10,
    color: '#10b981',
    action: 'mining',
    actionTimer: 6,
  },
  {
    id: 'trav_3',
    name: 'Seraphina',
    title: 'Celestial Sage',
    originLoft: 'Loft #108',
    x: 22,
    y: 4,
    z: 28,
    targetX: 25,
    targetZ: 32,
    color: '#a855f7',
    action: 'meditating',
    actionTimer: 10,
  },
];

export class MultiverseSync {
  private channel: BroadcastChannel | null = null;
  private myId: string;
  private myName: string;
  private peerPlayers: Map<string, PeerPlayer> = new Map();
  private onPeerUpdateCallback: ((peers: PeerPlayer[]) => void) | null = null;
  private onBlockPlacedCallback: ((data: { typeId: string; x: number; y: number; z: number }) => void) | null = null;
  private onPeerEmoteCallback: ((data: { peerId: string; peerName: string; dimensionId: string; emote: EmoteId }) => void) | null = null;
  private isOnline: boolean = true;

  constructor() {
    this.myId = `player_${Math.random().toString(36).substring(2, 9)}`;
    const savedName = localStorage.getItem('craftloft_player_name');
    this.myName = savedName || `Traveler-${Math.floor(100 + Math.random() * 900)}`;

    const savedOnline = localStorage.getItem('craftloft_online');
    this.isOnline = savedOnline !== 'false';

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel('craftloft_multiverse');
        this.channel.onmessage = (event) => {
          if (!this.isOnline) return;
          const { type, data } = event.data || {};
          if (type === 'HEARTBEAT' && data.id !== this.myId) {
            this.peerPlayers.set(data.id, {
              ...data,
              lastUpdate: Date.now(),
            });
            this.notifyPeers();
          } else if (type === 'BLOCK_PLACED' && data.senderId !== this.myId) {
            if (this.onBlockPlacedCallback) {
              this.onBlockPlacedCallback(data);
            }
          } else if (type === 'EMOTE' && data.peerId !== this.myId) {
            if (this.onPeerEmoteCallback) {
              this.onPeerEmoteCallback(data);
            }
          }
        };
      } catch {
        // BroadcastChannel fallback
      }
    }

    // Prune stale peers every 4 seconds
    setInterval(() => {
      const now = Date.now();
      let changed = false;
      for (const [id, peer] of this.peerPlayers.entries()) {
        if (now - peer.lastUpdate > 4000) {
          this.peerPlayers.delete(id);
          changed = true;
        }
      }
      if (changed) {
        this.notifyPeers();
      }
    }, 2000);
  }

  public setOnline(online: boolean) {
    this.isOnline = online;
    localStorage.setItem('craftloft_online', String(online));
    if (!online) {
      this.peerPlayers.clear();
      this.notifyPeers();
    }
  }

  public getIsOnline(): boolean {
    return this.isOnline;
  }

  public getPlayerName(): string {
    return this.myName;
  }

  public setPlayerName(name: string) {
    this.myName = name;
    localStorage.setItem('craftloft_player_name', name);
  }

  public broadcastPosition(
    dimensionId: string,
    x: number,
    y: number,
    z: number,
    facingAngle: number,
    action: 'idle' | 'moving' | 'mining',
    color: string = '#3b82f6'
  ) {
    if (!this.isOnline || !this.channel) return;
    try {
      this.channel.postMessage({
        type: 'HEARTBEAT',
        data: {
          id: this.myId,
          name: this.myName,
          dimensionId,
          x,
          y,
          z,
          facingAngle,
          action,
          color,
        },
      });
    } catch {
      // Ignore broadcast channel errors
    }
  }

  public broadcastBlockPlaced(typeId: string, x: number, y: number, z: number) {
    if (!this.isOnline || !this.channel) return;
    try {
      this.channel.postMessage({
        type: 'BLOCK_PLACED',
        data: {
          senderId: this.myId,
          typeId,
          x,
          y,
          z,
        },
      });
    } catch {
      // Ignore
    }
  }

  public broadcastEmote(dimensionId: string, emote: EmoteId) {
    if (!this.isOnline || !this.channel) return;
    try {
      this.channel.postMessage({
        type: 'EMOTE',
        data: {
          peerId: this.myId,
          peerName: this.myName,
          dimensionId,
          emote,
        },
      });
    } catch {
      // Ignore
    }
  }

  public onPeersUpdated(cb: (peers: PeerPlayer[]) => void) {
    this.onPeerUpdateCallback = cb;
  }

  public onRemoteBlockPlaced(cb: (data: { typeId: string; x: number; y: number; z: number }) => void) {
    this.onBlockPlacedCallback = cb;
  }

  public onPeerEmote(
    cb: (data: { peerId: string; peerName: string; dimensionId: string; emote: EmoteId }) => void
  ) {
    this.onPeerEmoteCallback = cb;
  }

  private notifyPeers() {
    if (this.onPeerUpdateCallback) {
      this.onPeerUpdateCallback(Array.from(this.peerPlayers.values()));
    }
  }

  public getSimulatedTravelers(): SimulatedTraveler[] {
    return INITIAL_TRAVELERS;
  }

  public getMessages(dimensionId: string): MultiverseMessage[] {
    const saved = localStorage.getItem(`craftloft_messages_${dimensionId}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // Fallback
      }
    }
    return INITIAL_MESSAGES.filter((m) => m.dimensionId === dimensionId);
  }

  public saveMessage(dimensionId: string, message: MultiverseMessage) {
    const list = this.getMessages(dimensionId);
    list.unshift(message);
    localStorage.setItem(`craftloft_messages_${dimensionId}`, JSON.stringify(list));
  }
}

export const multiverseSync = new MultiverseSync();
