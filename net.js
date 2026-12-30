'use strict';
/* Links two to five devices for the ring. Two ways, one shape: { code, host, id, send(data, to), close() } and the calls
   on.join(id), on.leave(id), on.msg(from, data), on.host(), on.lost().
   direct: on our own site the browsers talk to each other (WebRTC). A public note board only introduces them.
   rooms: on Playgama their Bridge carries the messages, because other servers are blocked there. */
(() => {
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PRE = 'fullfilmy-ring-', MOST = 4;
const word = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => LETTERS[b % 32]).join('');
/*DIRECT*/
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };

// Public note boards (MQTT), open to anyone for small tests. The first letter of a room code says which board the room is on.
const BOARDS = { H: 'wss://broker.hivemq.com:8884/mqtt', E: 'wss://broker.emqx.io:8084/mqtt' };

// The few MQTT 3.1.1 messages we need: hello, listen to one topic, write a note, still here.
function board(url, topic, got, gone) {
  const enc = new TextEncoder(), dec = new TextDecoder(), str = (t) => { const b = enc.encode(t); return [b.length >> 8, b.length & 255, ...b]; };
  const pack = (head, body) => { const len = []; let n = body.length; do { len.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); return new Uint8Array([head, ...len, ...body]); };
  const ws = new WebSocket(url, 'mqtt'); let buf = new Uint8Array(0), beat = 0, over = false; ws.binaryType = 'arraybuffer';
  const put = (head, body) => { if (ws.readyState === 1) ws.send(pack(head, body)); }, end = (tell) => { if (over) return; over = true; clearInterval(beat); ws.close(); if (tell) gone(); };
  ws.onopen = () => put(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('ffr' + word(16))]); ws.onclose = ws.onerror = () => end(true);
  ws.onmessage = (e) => {
    const add = new Uint8Array(e.data), all = new Uint8Array(buf.length + add.length); all.set(buf); all.set(add, buf.length); buf = all; if (buf.length > 60000) { end(true); return; }
    for (;;) {
      let len = 0, k = 1, sh = 0, b; do { if (k >= buf.length || k > 4) return; b = buf[k++]; len += (b & 127) << sh; sh += 7; } while (b & 128); if (buf.length < k + len) return;
      const type = buf[0] >> 4, m = buf.slice(k, k + len); buf = buf.slice(k + len);
      if (type === 2) { if (m[1]) { end(true); return; } put(0x82, [0, 1, ...str(topic), 0]); beat = setInterval(() => put(0xc0, []), 25000); } else if (type === 9) got(null);
      else if (type === 3) { let d = null; try { d = JSON.parse(dec.decode(m.slice(2 + (m[0] << 8 | m[1])))); } catch (x) { /* not ours */ } if (d && typeof d.sdp === 'string') got(d); }
    }
  };
  return { write: (to, d) => put(0x30, [...str(to), ...enc.encode(JSON.stringify(d))]), close: () => end(false) };
}

function direct(code, on, kind = 'H') {
  const host = !code; if (host) code = kind + word(5); else kind = code[0];
  const me = word(14), links = new Map(), hall = PRE + 'v1/' + code, mine = host ? hall : hall + '-' + me; let ws = null, shut = false, again = 0;
  // Two short notes bring two browsers together: the guest's offer and the host's answer. Neither is stored by the server.
  const tell = (topic, data) => ws.write(topic, data);
  const net = { code, host, id: host ? 'host' : me, send, close };
  function send(data, to) { const t = JSON.stringify(data); for (const [id, l] of links) if ((!to || to === id) && l.ch && l.ch.readyState === 'open') { if (l.ch.bufferedAmount > 200000 && data.t === 's') continue; l.ch.send(t); } }
  function close() { shut = true; clearTimeout(again); for (const l of links.values()) l.pc.close(); links.clear(); if (ws) ws.close(); }
  function cutOff(id) { const l = links.get(id); if (!l) return; links.delete(id); clearTimeout(l.slow); l.pc.close(); if (shut) return; if (host) { if (l.up) on.leave(id); } else if (l.up) { shut = true; if (ws) ws.close(); on.lost(); } else l.no(new Error('link')); }
  function link(id, no) {
    const pc = new RTCPeerConnection(ICE), l = { pc, ch: null, up: false, no }; links.set(id, l);
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') cutOff(id); };
    l.slow = setTimeout(() => { if (!l.up) cutOff(id); }, 20000); return l;
  }
  const wire = (l, id, ch, ok) => {
    l.ch = ch; ch.onopen = () => { l.up = true; clearTimeout(l.slow); if (ok) ok(); else on.join(id); }; ch.onclose = () => cutOff(id);
    ch.onmessage = (e) => { if (typeof e.data !== 'string' || e.data.length > 20000) return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (d && typeof d === 'object') on.msg(host ? id : 'host', d); };
  };
  // The browser's address notes are collected first, so one message is enough. Notes stay short.
  const describe = async (pc, d) => {
    await pc.setLocalDescription(d); await new Promise((r) => { const t = setTimeout(r, 2500); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }; });
    let lines = pc.localDescription.sdp.split('\r\n').filter((x) => !(x.startsWith('a=candidate') && / tcp /i.test(x))); while (lines.join('\r\n').length > 3300) { const i = lines.findIndex((x) => x.startsWith('a=candidate')); if (i < 0) break; lines.splice(i, 1); } return lines.join('\r\n');
  };
  const listen = (got, bad) => { ws = board(BOARDS[kind] || BOARDS.H, mine, got, bad); };
  return new Promise((ok, no) => {
    let done = false; const fail = (why) => { if (done) return; done = true; close(); no(new Error(why)); }, slow = setTimeout(() => fail('server'), 8000), fine = () => { done = true; clearTimeout(slow); ok(net); };
    const got = async (d) => {
      try {
        if (!d) { if (host) { fine(); return; } if (links.size) return; clearTimeout(slow); const l = link('host', (x) => fail(x.message)); wire(l, 'host', l.pc.createDataChannel('ring'), () => { fine(); ws.close(); }); tell(hall, { id: me, sdp: await describe(l.pc, await l.pc.createOffer()) }); setTimeout(() => { if (!l.pc.remoteDescription) fail('none'); }, 9000); }
        else if (!host) { const l = links.get('host'); if (d.full) fail('full'); else if (l && !l.pc.remoteDescription) await l.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); }
        else if (/^[A-Z0-9]{14}$/.test(d.id) && !links.has(d.id)) { if (links.size >= MOST) { tell(hall + '-' + d.id, { sdp: '', full: 1 }); return; } const l = link(d.id, () => {}); l.pc.ondatachannel = (x) => wire(l, d.id, x.channel); await l.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); tell(hall + '-' + d.id, { sdp: await describe(l.pc, await l.pc.createAnswer()) }); }
      } catch (x) { if (host) { if (d) cutOff(d.id); } else fail('link'); }
    };
    // If the note server hangs up on the host, he comes back so that friends can still join. Friends already inside notice nothing.
    const bad = () => { if (!done) fail('server'); else if (host) again = setTimeout(() => listen(got, bad), 3000); }; listen(got, bad);
  });
}

/*END-DIRECT*/
function rooms(code, on, B) {
  const M = B.multiplayer, E = B.EVENT_NAME; let shut = false; const off = [], bind = (e, fn) => { const f = (...a) => { if (!shut) fn(...a); }; M.on(e, f); off.push([e, f]); };
  const net = { code: '', get host() { return M.isHost; }, get id() { return M.playerId; }, send: (d, to) => { M.send('m', d, to ? { to: to === 'host' ? M.hostId : to } : undefined); }, close() { if (shut) return; shut = true; for (const [e, f] of off) if (M.off) M.off(e, f); M.leaveRoom(); } };
  bind(E.MULTIPLAYER_PLAYER_JOINED, (p) => on.join(p.id)); bind(E.MULTIPLAYER_PLAYER_LEFT, (p) => on.leave(p.id));
  bind(E.MULTIPLAYER_MESSAGE_RECEIVED, (m) => { if (m.data && typeof m.data === 'object') on.msg(!M.isHost && m.from === M.hostId ? 'host' : m.from, m.data); });
  bind(E.MULTIPLAYER_HOST_CHANGED, () => { if (M.isHost) on.host(); }); bind(E.MULTIPLAYER_ROOM_LEFT, () => { shut = true; on.lost(); });
  const why = { MULTIPLAYER_ROOM_NOT_FOUND: 'none', MULTIPLAYER_ROOM_FULL: 'full', MULTIPLAYER_ROOM_CLOSED: 'full' };
  return (code ? M.joinRoom(code).then(() => code) : M.createRoom({ maxPlayers: MOST + 1 })).then((id) => { net.code = id; return net; }, (e) => { shut = true; throw new Error(why[e && e.code] || 'server'); });
}
const pg = () => { const B = globalThis.bridge; return B && B.multiplayer ? B : null; };
globalThis.Net = {
  // Inside Playgama only their rooms may be used. Without them the ring is played with bots.
  get can() { return globalThis.Host ? !!(pg() && pg().multiplayer.isSupported) : typeof RTCPeerConnection === 'function'; },
  open: (code, on) => (globalThis.Host ? rooms(code, on, pg()) : code ? direct(code, on) : direct('', on).catch(() => direct('', on, 'E'))),
  clean: (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), word,
};
})();
