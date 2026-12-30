'use strict';
/* Voice between the players in a room. Each pair of browsers is joined directly; the notes that join them travel through the room.
   The microphone is off until the player turns it on, and nothing is recorded. Not part of the Playgama build. */
(() => {
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }, TRIES = 3;
const links = new Map(), muted = new Set(), tries = new Map(); let me = '', post = null, track = null, people = [], asking = 0, changed = () => {};
function drop(id) { const l = links.get(id); if (!l) return; links.delete(id); l.pc.onconnectionstatechange = l.pc.onicecandidate = l.pc.ontrack = null; l.pc.close(); l.out.srcObject = null; }
function link(id, first) {
  drop(id); const pc = new RTCPeerConnection(ICE), out = new Audio(), l = { pc, out, send: null, jobs: Promise.resolve() }; links.set(id, l); out.autoplay = true; out.muted = muted.has(id);
  pc.onicecandidate = (e) => { if (e.candidate) post(id, { ice: e.candidate.toJSON() }); };
  pc.ontrack = (e) => { l.in = e.receiver; out.srcObject = new MediaStream([e.track]); out.play().catch(() => { /* the next tap starts it */ }); };
  pc.onconnectionstatechange = () => { const s = pc.connectionState; if (s === 'connected') { tries.delete(id); changed(); } else if (s === 'failed') { drop(id); tries.set(id, (tries.get(id) || 0) + 1); if (first) sync(); changed(); } };
  if (first) { l.send = pc.addTransceiver(track || 'audio', { direction: 'sendrecv' }).sender; work(l, async () => { await pc.setLocalDescription(); post(id, { sdp: pc.localDescription.sdp, type: 'offer' }); }); }
  return l;
}
// The steps of one link run one after the other, in the order the notes arrived.
const work = (l, fn) => { l.jobs = l.jobs.then(() => { if (l.pc.signalingState !== 'closed') return fn(); }).catch(() => { /* this pair stays silent */ }); };
// A pair is joined once either of them opens the microphone. The smaller name calls, so they never call each other at once.
function sync() {
  for (const id of [...links.keys()]) if (!people.some((p) => p.id === id)) { drop(id); tries.delete(id); }
  for (const p of people) if (!links.has(p.id) && me < p.id && (track || p.mic) && (tries.get(p.id) || 0) < TRIES) link(p.id, true);
}
function hear(id, d) {
  if (!d || typeof d !== 'object' || !people.some((p) => p.id === id)) return;
  if (d.type === 'offer' && typeof d.sdp === 'string' && id < me) { const l = link(id, false); work(l, async () => { await l.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); const t = l.pc.getTransceivers()[0]; t.direction = 'sendrecv'; l.send = t.sender; if (track) await t.sender.replaceTrack(track); await l.pc.setLocalDescription(); post(id, { sdp: l.pc.localDescription.sdp, type: 'answer' }); }); return; }
  const l = links.get(id); if (!l) return;
  if (d.type === 'answer' && typeof d.sdp === 'string') work(l, () => l.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp })); else if (d.ice && typeof d.ice === 'object') work(l, () => l.pc.addIceCandidate(d.ice));
}
const give = () => { for (const l of links.values()) if (l.send) work(l, () => l.send.replaceTrack(track)); };
function close() { asking++; if (track) { track.onended = null; track.stop(); track = null; give(); } }
// Resolves to true when the microphone is open, false when it is closed, and fails when the player or the browser says no.
async function toggle() {
  if (track) { close(); return false; } const n = ++asking, s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }), t = s.getAudioTracks()[0];
  if (n !== asking) { t.stop(); return !!track; } track = t; t.onended = () => { close(); changed(); }; give(); return true;
}
addEventListener('pointerdown', () => { for (const l of links.values()) if (l.out.srcObject && l.out.paused) l.out.play().catch(() => { /* still not allowed */ }); }, true);
globalThis.Talk = {
  get can() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && globalThis.RTCPeerConnection); }, get mic() { return !!track; }, toggle, hear,
  set changed(f) { changed = f; },
  sync(self, list, send) { me = self; people = list.filter((p) => p.id !== self); post = send; sync(); },
  stop() { close(); people = []; for (const id of [...links.keys()]) drop(id); tries.clear(); muted.clear(); },
  // 0 to 1: how loud this player is right now.
  level(id) { const l = links.get(id); if (!l || !l.in || muted.has(id)) return 0; const s = l.in.getSynchronizationSources()[0]; return s && performance.timeOrigin + performance.now() - s.timestamp < 400 ? s.audioLevel || 0 : 0; },
  muted: (id) => muted.has(id), mute(id) { if (!muted.delete(id)) muted.add(id); const l = links.get(id); if (l) l.out.muted = muted.has(id); },
  lost: (id) => (tries.get(id) || 0) >= TRIES, get peek() { return [...links].map(([id, l]) => ({ id, state: l.pc.connectionState, paused: l.out.paused, pc: l.pc })); },
};
})();
