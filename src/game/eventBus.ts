import type { BallDisplaySymbol, GameMode, PhaserDeliveryPayload } from '../types/game';

export interface StadiumSyncPayload {
  mode: GameMode;
  totalRuns: number;
  wickets: number;
  ballNumber: number;
  ballHistory: BallDisplaySymbol[];
}

type EventMap = {
  'play-delivery': PhaserDeliveryPayload;
  'delivery-complete': { ballNumber: number };
  'return-closeup': StadiumSyncPayload;
  'sync-stadium': StadiumSyncPayload;
  'reset-stadium': StadiumSyncPayload;
  'set-reduced-motion': { reducedMotion: boolean };
};

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners: { [K in keyof EventMap]?: Set<Listener<EventMap[K]>> } = {};

  on<K extends keyof EventMap>(event: K, fn: Listener<EventMap[K]>): () => void {
    let set = this.listeners[event] as Set<Listener<EventMap[K]>> | undefined;
    if (!set) {
      set = new Set();
      (this.listeners as Record<K, Set<Listener<EventMap[K]>>>)[event] = set;
    }
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const set = this.listeners[event] as Set<Listener<EventMap[K]>> | undefined;
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }
}

export const gameEvents = new TypedEventBus();
