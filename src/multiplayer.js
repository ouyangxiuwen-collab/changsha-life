// 《长沙人生 · Changsha Life》前端实时多人联机 WebSocket 客户端（自动重连 + 自适应任意域名）
export class MultiplayerClient {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.ws = null;
    this.yourId = null;
    this.connected = false;
    this.pendingProfile = null;
    this.retryMs = 1500;
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${location.host}/ws`;
    try {
      const ws = new WebSocket(url);
      this.ws = ws;
      ws.onopen = () => {
        this.connected = true;
        this.retryMs = 1500;
        this.send({ type: 'christmas_list' });
        if (this.pendingProfile) this.send({ type: 'join', ...this.pendingProfile });
        this.handlers.onStatus?.(true);
      };
      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.type === 'welcome') this.yourId = msg.yourId;
        this.handlers.onMessage?.(msg);
      };
      ws.onclose = () => {
        this.connected = false;
        this.handlers.onStatus?.(false);
        setTimeout(() => this.connect(), this.retryMs);
        this.retryMs = Math.min(10000, this.retryMs * 1.5);
      };
      ws.onerror = () => {};
    } catch {}
  }

  send(obj) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try { this.ws.send(JSON.stringify(obj)); return true; } catch { return false; }
  }

  joinOrSync(profile) {
    this.pendingProfile = profile;
    if (this.connected) {
      this.send({ type: this.yourId ? 'profile' : 'join', ...profile });
    } else {
      this.connect();
    }
  }

  sendMove(x, z) { this.send({ type: 'move', x, z }); }
  sendRadio(text, money) { return this.send({ type: 'radio', text, money }); }
  sendBillboard(id, text, money, free) { return this.send({ type: 'billboard', id, text, money, free: !!free }); }
  sendSeaPlot(plotId, text, money) { return this.send({ type: 'seaplot', plotId, text, money }); }
  sendInteract(targetId, kind, money) { return this.send({ type: 'interact', targetId, kind, money }); }
  sendEmote(emote) { return this.send({ type: 'emote', emote }); }
}
