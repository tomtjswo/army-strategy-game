// 아이폰(viewer)과 LDCloud 도우미(device) 사이를 이어 주기만 한다. 아무것도 저장하지 않는다.
// 방 이름은 연결 코드의 해시라서, 코드를 모르면 들어올 수 없다.
import { DurableObject } from 'cloudflare:workers';

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname !== '/ws') return new Response('없는 주소', { status: 404 });
    const room = u.searchParams.get('room') || '';
    const role = u.searchParams.get('role');
    if (req.headers.get('Upgrade') !== 'websocket' || !/^[0-9a-f]{32}$/.test(room) || !['device', 'viewer'].includes(role))
      return new Response('잘못된 요청', { status: 400 });
    // 다른 사이트의 페이지가 몰래 붙지 못하게 한다. 도우미 앱은 Origin을 보내지 않는다.
    const origin = req.headers.get('Origin');
    if (origin && new URL(origin).host !== u.host) return new Response('허용 안 됨', { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
  },
};

const MAX = 900_000;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(req) {
    const role = new URL(req.url).searchParams.get('role');
    if (role === 'device') for (const w of this.ctx.getWebSockets('device')) w.close(4000, '다른 도우미가 연결됨');
    else if (this.ctx.getWebSockets('viewer').length >= 4) return new Response('보는 화면이 너무 많음', { status: 429 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [role]);
    this.tell();
    return new Response(null, { status: 101, webSocket: client });
  }

  open(tag, but) { return this.ctx.getWebSockets(tag).filter((w) => w !== but && w.readyState === 1); }

  tell(gone) {
    const viewers = this.open('viewer', gone).length;
    const device = this.open('device', gone).length > 0;
    for (const w of [...this.open('viewer', gone), ...this.open('device', gone)]) this.send(w, JSON.stringify({ t: 'peer', device, viewers }));
  }

  send(w, m) { try { w.send(m); } catch { /* 이미 끊긴 연결 */ } }

  webSocketMessage(w, m) {
    if ((m.byteLength ?? m.length) > MAX) return;
    const to = this.ctx.getTags(w).includes('device') ? 'viewer' : 'device';
    for (const o of this.open(to, w)) this.send(o, m);
  }

  webSocketClose(w) { this.tell(w); }
  webSocketError(w) { this.tell(w); }
}
