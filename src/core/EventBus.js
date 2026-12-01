// Basit olay yolu: sistemler arası gevşek bağlılık için.
export class EventBus {
  constructor() { this.map = new Map(); }
  on(evt, fn) {
    if (!this.map.has(evt)) this.map.set(evt, new Set());
    this.map.get(evt).add(fn);
    return () => this.map.get(evt)?.delete(fn);
  }
  emit(evt, payload) {
    this.map.get(evt)?.forEach((fn) => fn(payload));
  }
}

export const bus = new EventBus();
