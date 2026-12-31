import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { islandServer } from '../server.js';
import { attachRooms } from '../lib/live.js';
import { localProfiles, memoryVisits } from '../lib/local.js';
import { redisVisits } from '../lib/cloud.js';
import { charms, favoriteName, fireflyCount, letter, newGame, newYear, noteMs, play, wishFrom } from '../public/game.js';
import { advanceArcade, pairCount, rink, track } from '../public/minigames.js';

const profile = { names: ['Sky', 'Luna'], letter, midnight: newYear(), photos: [] };

async function start(t, visits) {
  const directory = mkdtempSync(join(tmpdir(), 'island-test-'));
  const worker = () => attachRooms(createServer(), { visits, profiles: localProfiles(directory) });
  const servers = visits ? [worker(), worker()] : [islandServer(directory)];
  await Promise.all(servers.map(server => once(server.listen(0, '127.0.0.1'), 'listening')));
  const clients = [];
  t.after(async () => {
    for (const socket of clients) socket.terminate();
    await Promise.all(servers.map(server => new Promise(resolve => server.close(resolve))));
    rmSync(directory, { recursive: true });
  });
  return async (workerIndex = 0) => {
    const server = servers[workerIndex];
    const socket = new WebSocket(`ws://127.0.0.1:${server.address().port}/live`);
    clients.push(socket);
    await once(socket, 'open');
    const receive = async () => JSON.parse((await once(socket, 'message'))[0]);
    return {
      receive,
      send: action => socket.send(JSON.stringify(action)),
      request(action) {
        const result = receive();
        this.send(action);
        return result;
      },
      close: () => socket.close(),
      drop: () => socket.terminate()
    };
  };
}

test('a private invitation admits one guest, syncs the scene and keeps editing with the owner', { timeout: 6000 }, async t => {
  const connect = await start(t);
  const host = await connect();
  const { id, key } = await host.request({ t: 'create', profile });
  assert.ok(key && key !== id);
  const guest = await connect();
  const presence = host.receive();
  const reply = await guest.request({ t: 'join', id });
  assert.equal(reply.who, 1);
  assert.equal(reply.key, undefined);
  assert.deepEqual((await presence).online, [true, true]);
  const extra = await connect();
  assert.equal((await extra.request({ t: 'join', id })).t, 'error');
  assert.equal((await guest.request({ t: 'edit', profile })).t, 'error');
  const step = host.receive();
  guest.send({ t: 'move', x: 5, z: 8, a: 0 });
  assert.deepEqual((await step).people.map(p => p.z), [8, 8]);
  const shared = guest.receive();
  const scene = await host.request({ t: 'go', id: 'pier' });
  assert.deepEqual(await shared, scene);
  const opened = host.receive();
  await guest.request({ t: 'open' });
  assert.ok((await opened).game.scene.opened);
  const offline = guest.receive();
  host.close();
  assert.deepEqual((await offline).online, [false, true]);
  const rejoined = await extra.request({ t: 'join', id, key });
  assert.equal(rejoined.who, 0);
  assert.ok(rejoined.game.scene.opened);
});

test('a dropped player can resume on another worker without opening a third seat or losing a quiz', { timeout: 10000 }, async t => {
  const visits = process.env.TEST_REDIS_URL ? redisVisits(process.env.TEST_REDIS_URL) : memoryVisits();
  const connect = await start(t, visits);
  const creator = await connect();
  const { id, key, resume } = await creator.request({ t: 'create', profile });
  const guest = await connect(1);
  const presence = creator.receive();
  const invitation = await guest.request({ t: 'join', id });
  assert.notEqual(resume, invitation.resume);
  assert.ok(!JSON.stringify(invitation).includes(resume));
  await presence;
  const quiz = guest.receive();
  await creator.request({ t: 'go', id: 'quiz' });
  await quiz;
  const vote = creator.receive();
  await guest.request({ t: 'vote', value: 1 });
  const progress = (await vote).game;
  creator.drop();
  const replacement = await connect(1);
  assert.equal((await replacement.request({ t: 'join', id, key, resume: invitation.resume })).t, 'error');
  const rejoined = guest.receive();
  const restored = await replacement.request({ t: 'join', id, key, resume });
  assert.equal(restored.who, 0);
  assert.deepEqual(restored.game, progress);
  assert.deepEqual((await rejoined).online, [true, true]);
  const result = guest.receive();
  await replacement.request({ t: 'vote', value: 0 });
  assert.deepEqual((await result).game.scene.votes, [0, 1]);
});

test('personal wishes keep favorite names separate from optional chat nicknames', { timeout: 6000 }, async t => {
  const connect = await start(t);
  const host = await connect();
  const nicknames = [[' Comet '], ['Moonbeam', 'Sleepyhead']];
  const { id } = await host.request({ t: 'create', profile: { ...profile, nicknames } });
  const guest = await connect();
  const online = host.receive();
  const { profile: saved } = await guest.request({ t: 'join', id });
  await online;
  assert.deepEqual(saved.names, profile.names);
  assert.equal(favoriteName(saved, 0), 'Comet');
  assert.equal(favoriteName(saved, 1), 'Moonbeam');
  assert.deepEqual(saved.nicknames[1], ['Moonbeam', 'Sleepyhead']);
  const changed = guest.receive();
  await host.request({ t: 'edit', profile: { ...profile, nicknames: [[], ['Star']] } });
  const updated = (await changed).profile;
  assert.equal(favoriteName(updated, 0), profile.names[0]);
  assert.equal(favoriteName(updated, 1), 'Star');
  assert.equal(favoriteName(profile, 1), profile.names[1]);
});

test('wish imports only accept a name and a short nickname list for each player', () => {
  const draft = wishFrom({ ...profile, photos: ['not a photo'], midnight: 0 });
  assert.deepEqual(draft, { names: profile.names, letter, nicknames: [[], []] });
  for (const nicknames of [null, ['Sky', 'Luna'], [[], [null]], [[], [' ']], [['a,b'], []],
    [['x'.repeat(23)], []], [[], ['a', 'b', 'c', 'd', 'e']]]) {
    assert.equal(wishFrom({ ...profile, nicknames }), undefined);
  }
});

test('the drawing, quiz and photo state work in both preview and shared play', () => {
  const game = newGame();
  const act = (action, who = 0, together = true) => play(game, who, action, Date.now(), together, 0);
  act({ t: 'go', id: 'sky' });
  assert.equal(act({ t: 'draw', lines: [[0, 0, 2, 2]] }), undefined);
  const lines = [[0, 0, 0.4, 0.7]];
  act({ t: 'draw', lines }, 1);
  assert.deepEqual(game.scene.lines, lines);
  act({ t: 'go', id: 'quiz' });
  act({ t: 'vote', value: 1 });
  assert.equal(act({ t: 'next' }), undefined);
  act({ t: 'vote', value: 1 }, 1);
  act({ t: 'next' });
  assert.equal(game.scene.matches, 1);
  act({ t: 'vote', value: 0 }, 1, false);
  assert.ok(act({ t: 'next' }));
  const previous = game.scene.deck;
  act({ t: 'go', id: 'quiz' });
  assert.equal(new Set([...previous, ...game.scene.deck]).size, 10);
  act({ t: 'go', id: 'photos' });
  act({ t: 'page', by: -1 });
  assert.equal(game.scene.index, 2);
});

test('the key resumes after midnight, rejects duplicate catches and plays back a missed note', () => {
  const game = newGame();
  let now = 1000;
  const act = action => play(game, 0, action, now, false, 0);
  const key = (kind, value, step) => act({ t: 'chime', kind, value, step });
  act({ t: 'go', id: 'chime' });
  const quest = game.chime;
  key('answer', (quest.answer + 1) % charms.length);
  assert.equal(quest.stage, 'riddle');
  key('answer', quest.answer);
  key('catch', 0);
  assert.equal(key('catch', 0), undefined);
  assert.equal(key('catch', fireflyCount), undefined);
  now += 320;
  act({ t: 'go', id: 'midnight' });
  now += 20000;
  assert.equal(key('catch', 1), undefined);
  act({ t: 'go', id: 'chime' });
  now += 1800;
  for (let i = 1; i < fireflyCount; i++) key('catch', i);
  assert.equal(quest.stage, 'echo');
  assert.equal(quest.catchTime, 2120);
  assert.equal(key('note', quest.notes[0], 0), undefined);
  now = quest.listenAt + noteMs * quest.notes.length;
  key('note', quest.notes[0], 0);
  assert.equal(key('note', quest.notes[0], 0), undefined);
  key('note', quest.notes[0], 1);
  assert.equal(quest.step, 0);
  assert.ok(quest.listenAt > now);
  now = quest.listenAt + noteMs * quest.notes.length;
  quest.notes.forEach((n, i) => key('note', n, i));
  assert.equal(key('seal', '    '), undefined);
  key('seal', 'One snowy weekend');
  key('island');
  assert.equal(quest.wishes[0], 'One snowy weekend');
  assert.ok(quest.wishes[1]);
  assert.equal(quest.stage, 'swing');
});

test('the first wish stays sealed across room updates and rejoining until the other player answers', { timeout: 6000 }, async t => {
  let now = profile.midnight - 90000;
  t.mock.method(Date, 'now', () => now);
  const connect = await start(t);
  const host = await connect();
  const { id } = await host.request({ t: 'create', profile });
  const key = (kind, value, step) => host.request({ t: 'chime', kind, value, step });
  const startGame = await host.request({ t: 'go', id: 'chime' });
  await key('answer', startGame.game.chime.answer);
  let chime;
  for (let i = 0; i < fireflyCount; i++) chime = (await key('catch', i)).game.chime;
  now += 5000;
  for (const [step, n] of chime.notes.entries()) await key('note', n, step);
  const first = 'See the northern lights';
  const sealed = await key('seal', first);
  assert.equal(sealed.game.chime.sealedBy, 0);
  assert.ok(!JSON.stringify(sealed).includes(first));
  assert.equal((await key('seal', 'Another wish')).t, 'error');
  const guest = await connect();
  const presence = host.receive();
  const welcome = await guest.request({ t: 'join', id });
  assert.ok(!JSON.stringify(welcome).includes(first));
  assert.ok(!JSON.stringify(await presence).includes(first));
  assert.equal((await key('island')).t, 'error');
  const reveal = host.receive();
  const received = await guest.request({ t: 'chime', kind: 'seal', value: 'Visit the sea' });
  assert.deepEqual(received, await reveal);
  assert.deepEqual(received.game.chime.wishes, [first, 'Visit the sea']);
});

test('midnight preempts an activity and a late guest sees the same countdown', { timeout: 4000 }, async t => {
  let clock = profile.midnight - 12000;
  t.mock.method(Date, 'now', () => clock);
  const connect = await start(t);
  const host = await connect();
  const { id } = await host.request({ t: 'create', profile });
  await host.request({ t: 'go', id: 'boat' });
  const countdown = host.receive();
  clock = profile.midnight - 9750;
  const { game } = await countdown;
  assert.equal(game.scene.id, 'midnight');
  assert.equal(game.scene.at, profile.midnight - 10000);
  clock += 6000;
  const guest = await connect();
  const reply = await guest.request({ t: 'join', id });
  assert.equal(reply.t, 'welcome');
  assert.deepEqual(reply.game.scene, game.scene);
});

function gameNight(kind, together = false) {
  const game = newGame();
  let time = 1000;
  const act = (kind, value, who = 0, paired = together) =>
    play(game, who, { t: 'arcade', kind, value, round: game.scene.start }, time, paired);
  play(game, 0, { t: 'go', id: 'arcade' }, time, together);
  act('pick', kind);
  act('ready');
  return {
    game, act,
    advance(ms, online = [true, together]) {
      time += ms;
      return advanceArcade(game, time, online);
    }
  };
}

test('both racers ready up, steer independently, and collect different boosts on the same course', () => {
  const { game, act, advance } = gameNight('sprint', true);
  const scene = game.scene;
  assert.equal(advance(3500), undefined);
  assert.equal(scene.start, undefined);
  act('ready', undefined, 1);
  const [a, b] = scene.frame.boats;
  assert.equal(act('steer', 2), undefined);
  act('steer', 1);
  assert.equal(advance(2999), undefined);
  assert.equal(a.x, 0);
  assert.equal(advance(240).t, 'frame');
  assert.equal(a.x, 1);
  assert.equal(b.x, 2);
  scene.course[0] = [1, 2];
  a.z = b.z = track.first - 0.2;
  advance(200);
  assert.equal(a.stars, 1);
  assert.equal(b.effect, -1);
  assert.ok(a.z > b.z);
  for (let i = 0; i < 200 && !scene.done; i++) advance(200);
  assert.ok(scene.done);
  assert.equal(advance(100), undefined);
  const old = scene.start;
  act('pick', 'sprint');
  act('ready');
  advance(20, [true, false]);
  assert.ok(game.scene.start > old);
  assert.equal(play(game, 0, { t: 'arcade', kind: 'steer', round: old, value: 1 }, 90000, false), undefined);
});

test('rally reflects a hit, scores a miss exactly once, and stops at match point', () => {
  const { game, act, advance } = gameNight('rally');
  const f = game.scene.frame;
  advance(3000);
  Object.assign(f.ball, { x: 0.6, y: 0.86, vx: 0, vy: 0.86 });
  advance(90);
  assert.equal(f.hits, 1);
  assert.ok(f.ball.vy < 0 && f.ball.vx > 0);
  assert.equal(act('steer', -1), undefined);
  act('steer', 0);
  for (let i = 1; i <= rink.points; i++) {
    Object.assign(f.ball, { x: 0.91, y: 0.86, vx: 0.01, vy: 1 });
    advance(200);
    assert.equal(f.score[1], i);
    advance(1400);
  }
  assert.equal(game.scene.winner, 1);
  assert.equal(game.bests.rally, 1);
  assert.equal(advance(4000), undefined);
});

test('pairs requires one flip per partner, hides misses, and lets a remaining player finish', () => {
  const { game, act, advance } = gameNight('pairs', true);
  act('ready', undefined, 1);
  const { deck } = game.scene;
  act('flip', 0);
  const mismatch = deck.findIndex(n => n !== deck[0]);
  assert.equal(act('flip', mismatch), undefined);
  act('flip', mismatch, 1);
  assert.equal(act('flip', 1), undefined);
  advance(1200);
  assert.deepEqual(game.scene.faceUp, []);
  for (let n = 0; n < pairCount; n++) {
    act('flip', deck.indexOf(n));
    assert.equal(act('flip', deck.indexOf(n), 1), undefined);
    act('flip', deck.lastIndexOf(n), 0, false);
    advance(1000, [true, false]);
    assert.equal(act('flip', deck.indexOf(n)), undefined);
  }
  assert.equal(game.bests.pairs, pairCount + 1);
  assert.ok(game.scene.done);
});
