import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { io } from 'socket.io-client';
import { WS_EVENTS } from '@bombarena/shared';

const endpoint = process.argv[2] ?? 'http://localhost:4000';
const timeoutMs = 10000;
const { ROOM, GAME } = WS_EVENTS;

function waitFor(socket, event, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, receive);
      reject(new Error('Timed out waiting for ' + event));
    }, timeoutMs);
    function receive(value) {
      if (!predicate(value)) return;
      clearTimeout(timer);
      socket.off(event, receive);
      resolve(value);
    }
    socket.on(event, receive);
  });
}

async function connect(socket) {
  const connected = waitFor(socket, 'connect');
  socket.connect();
  await connected;
}

const health = await fetch(new URL('/health', endpoint), { signal: AbortSignal.timeout(timeoutMs) });
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), { status: 'ok' });
const page = await fetch(new URL('/', endpoint), { signal: AbortSignal.timeout(timeoutMs) });
assert.equal(page.status, 200);
assert.match(page.headers.get('content-type') ?? '', /text\/html/);
const assetPath = (await page.text()).match(/<script[^>]+src="([^"]+)"/)?.[1];
assert(assetPath, 'Game HTML must contain a client script');
const asset = await fetch(new URL(assetPath, endpoint), { signal: AbortSignal.timeout(timeoutMs) });
assert.equal(asset.status, 200);
assert.match(asset.headers.get('content-type') ?? '', /javascript/);
await asset.body?.cancel();
console.log('PASS [01] HTTP 200 for /health, game HTML and compiled JavaScript');

const options = { autoConnect: false, reconnection: false, transports: ['websocket'] };
const host = io(endpoint, options);
const guest = io(endpoint, options);
try {
  await Promise.all([connect(host), connect(guest)]);
  const roomName = 'Week7 ' + randomUUID().slice(0, 8);
  const creation = waitFor(host, ROOM.JOIN);
  host.emit(ROOM.CREATE, { roomName, playerName: 'Host' });
  const { success, room } = await creation;
  assert.equal(success, true);
  const roomId = room.id;
  const listed = waitFor(guest, ROOM.LIST_RESPONSE, (rooms) => rooms.some((item) => item.id === roomId));
  guest.emit(ROOM.LIST_REQUEST);
  assert((await listed).some((entry) => entry.id === roomId && entry.name === roomName));
  const joining = waitFor(guest, ROOM.JOIN);
  guest.emit(ROOM.JOIN, { roomId, playerName: 'Guest' });
  assert.equal((await joining).success, true);
  const ready = waitFor(host, ROOM.STATE_UPDATE, (state) =>
    state?.id === roomId && state.participants.length === 2 && state.participants.every((p) => p.isReady));
  guest.emit(ROOM.SET_READY, { roomId });
  await ready;
  console.log('PASS [02] Socket.IO create, discover, join and ready with two clients');

  const initial = [host, guest].map((socket) => waitFor(socket, GAME.STATE_SNAPSHOT, (state) => state.tick === 0));
  host.emit(GAME.START, { roomId });
  const [hostInitial, guestInitial] = await Promise.all(initial);
  assert.deepEqual(guestInitial.map, hostInitial.map);
  assert.deepEqual(guestInitial.players, hostInitial.players);
  assert(hostInitial.players[host.id] && hostInitial.players[guest.id]);
  const snapshots = [host, guest].map((socket) => waitFor(socket, GAME.STATE_SNAPSHOT, (state) =>
    state.bombs.some((bomb) => bomb.ownerId === host.id)));
  host.emit(GAME.PLAYER_INPUT, { roomId, input: { direction: 'NONE', placeBomb: true } });
  const [hostBomb, guestBomb] = await Promise.all(snapshots);
  assert.deepEqual(guestBomb.bombs, hostBomb.bombs);
  console.log('PASS [03] Both clients received the same initial map, players and planted bomb');

  const final = waitFor(host, GAME.STATE_SNAPSHOT, (state) => state.isGameOver);
  guest.emit(ROOM.LEAVE, { roomId });
  assert.equal((await final).winnerId, host.id);
  const reopened = waitFor(host, ROOM.STATE_UPDATE, (state) => state?.id === roomId && state.status === 'WAITING');
  host.emit(GAME.RETURN_TO_ROOM, { roomId });
  assert.equal((await reopened).participants.length, 1);
  const removed = waitFor(guest, ROOM.LIST_RESPONSE, (rooms) => rooms.every((item) => item.id !== roomId));
  host.emit(ROOM.LEAVE, { roomId });
  await removed;
  console.log('PASS [04] Leave resolves PvP, remaining player reopens room, empty room disappears');
} finally {
  host.disconnect();
  guest.disconnect();
}
