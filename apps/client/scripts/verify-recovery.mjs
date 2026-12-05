import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { io } from 'socket.io-client';
import { WS_EVENTS } from '@bombarena/shared';

const endpoint = process.argv[2] || 'http://localhost:4000';
const makeClient = () => io(endpoint, {
  transports: ['websocket'],
  autoConnect: false,
  reconnection: false,
});

function waitFor(socket, name, predicate = () => true, timeout = 10000) {
  return new Promise((resolve, reject) => {
    function onEvent(value) {
      if (!predicate(value)) return;
      clearTimeout(timer);
      socket.off(name, onEvent);
      resolve(value);
    }
    const timer = setTimeout(() => {
      socket.off(name, onEvent);
      reject(new Error('No expected event: ' + name));
    }, timeout);
    socket.on(name, onEvent);
  });
}

async function connect(socket) {
  const connected = waitFor(socket, 'connect');
  socket.connect();
  await connected;
}

async function loseTransport(socket) {
  const disconnected = waitFor(socket, 'disconnect', (reason) => reason === 'forced close');
  socket.io.engine.close();
  await disconnected;
  assert.equal(socket.connected, false);

}

const host = makeClient();
const guest = makeClient();
try {
  await Promise.all([connect(host), connect(guest)]);
  const created = waitFor(host, WS_EVENTS.ROOM.JOIN);
  host.emit(WS_EVENTS.ROOM.CREATE, { roomName: 'Recovery test', playerName: 'Host' });
  const { room: { id: roomId } } = await created;
  const joined = waitFor(guest, WS_EVENTS.ROOM.JOIN);
  guest.emit(WS_EVENTS.ROOM.JOIN, { roomId, playerName: 'Guest' });
  assert((await joined).success);
  const ready = waitFor(host, WS_EVENTS.ROOM.STATE_UPDATE, (room) => room.participants.every((p) => p.isReady));
  guest.emit(WS_EVENTS.ROOM.SET_READY, { roomId });
  await ready;

  const first = waitFor(guest, WS_EVENTS.GAME.STATE_SNAPSHOT, (state) => state.tick === 0);
  host.emit(WS_EVENTS.GAME.START, { roomId });
  await first;
  const originalId = guest.id;
  const moving = waitFor(host, WS_EVENTS.GAME.STATE_SNAPSHOT, (state) => state.players[originalId]?.direction === 'LEFT');
  guest.emit(WS_EVENTS.GAME.PLAYER_INPUT, { roomId, input: { direction: 'LEFT', placeBomb: false } });
  await moving;
  const stationary = waitFor(host, WS_EVENTS.GAME.STATE_SNAPSHOT, (state) => state.players[originalId]?.direction === 'NONE');
  await loseTransport(guest);
  const held = await stationary;
  assert(!held.isGameOver && Object.keys(held.players).length === 2);
  console.log('PASS: transport loss stops movement and holds the player in the ongoing match');

  await pause(700);
  const resynced = waitFor(guest, WS_EVENTS.GAME.STATE_SNAPSHOT, (state) => state.tick > held.tick);
  await connect(guest);
  assert(guest.recovered, 'Session should have recovered');
  assert.equal(guest.id, originalId);
  assert((await resynced).players[originalId]?.isAlive);
  console.log('PASS: short reconnect preserves the player id and receives current match state');

  const result = waitFor(host, WS_EVENTS.GAME.STATE_SNAPSHOT, (state) => state.isGameOver, 18000);
  await loseTransport(guest);
  assert.equal((await result).winnerId, host.id);
  console.log('PASS: session expiration removes the disconnected player and resolves PvP');

  await connect(guest);
  assert(!guest.recovered);
  assert.notEqual(guest.id, originalId);
  console.log('PASS: expired reconnect starts a fresh session');
} finally {
  host.disconnect();
  guest.disconnect();
}
