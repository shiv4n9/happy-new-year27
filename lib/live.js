import { randomBytes } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { countdownMs, midnightDue, newGame, play, sealedWishes, soloVote, wishFrom } from '../public/game.js';
import { advanceArcade } from '../public/minigames.js';

export const visitSeconds = 120;
const heartbeatMs = 10000;
const token = () => randomBytes(18).toString('base64url');
const validToken = value => typeof value === 'string' && /^[\w-]{24}$/.test(value);
const invalid = message => ({ t: 'error', message });
const invalidLink = invalid('This island link is no longer valid.');

function profileFrom(input) {
  const wish = wishFrom(input);
  if (!wish || !Number.isFinite(input.midnight) || Math.abs(input.midnight - Date.UTC(2027, 0, 1)) > 14 * 3600000 ||
    !Array.isArray(input.photos) || input.photos.length > 6 ||
    !input.photos.every(p => p && typeof p.caption === 'string' && p.caption.length <= 80 &&
      typeof p.url === 'string' && p.url.length < 500000 && /^data:image\/jpeg;base64,[\w+/]+=*$/.test(p.url))) return;
  return {
    ...wish, midnight: input.midnight,
    photos: input.photos.map(({ caption, url }) => ({ caption, url }))
  };
}

// A transaction may be retried. Only the committed transition can publish an update.
function transition(value, player, operation, action) {
  const now = Date.now();
  const { who, connection, resume, profile } = player;
  const joining = operation === 'join';
  if (!value && !joining) return { reply: { t: 'expired' } };
  const visit = value ? JSON.parse(value) : {
    game: newGame(), players: [null, null], last: 0, photoCount: profile.photos.length
  };
  if (visit.deleted) return { reply: joining ? invalidLink : { t: 'deleted' } };
  const { game, players } = visit;
  if (visit.sealed !== undefined) sealedWishes.set(game.chime, visit.sealed);
  const seat = players[who];
  if (joining) {
    if (seat && seat.until > now && action.resume !== seat.resume) {
      return { reply: invalid('That spot is already taken. Close the other tab or use the other player’s link.') };
    }
    players[who] = { connection, resume };
  } else if (seat?.connection !== connection) {
    return { reply: { t: 'expired' } };
  }
  if (operation === 'leave') players[who] = null;
  else players[who].until = now + heartbeatMs * 3;
  const expired = players[1 - who]?.until <= now;
  if (expired) players[1 - who] = null;
  const online = players.map(Boolean);
  const messages = [];
  const targets = players.map(p => p?.connection);
  if (operation === 'delete') {
    return { value: '{"deleted":true}', event: JSON.stringify({ targets, messages: [{ t: 'deleted' }] }) };
  }
  if (operation === 'leave' || expired) soloVote(game.scene);
  const midnight = midnightDue(profile.midnight, visit.last, now);
  if (midnight) {
    messages.push(play(game, 0, { t: 'go', id: 'midnight' }, profile.midnight - countdownMs));
  }
  visit.last = now;
  let reply;
  if (joining || operation === 'leave' || expired) {
    messages.push({ t: 'presence', online, game });
    if (joining) {
      targets[who] = null;
      reply = { t: 'welcome', id: player.id, key: player.key, resume, who, creating: action.t === 'create', profile, game, online, time: now };
    }
  }
  if (operation === 'edit') {
    visit.photoCount = profile.photos.length;
    if (game.scene.id === 'photos') game.scene.index = 0;
    messages.push({ t: 'profile', game });
  } else if (operation === 'tick') {
    // Only the first occupied seat advances physics, even with two separate functions.
    if (online.indexOf(true) === who) {
      const result = advanceArcade(game, now, online);
      if (result) messages.push(result);
    }
  } else if (operation === 'play' && !midnight) {
    const result = play(game, who, action, now, online.every(Boolean), visit.photoCount);
    if (result && result.t !== 'input') messages.push(result);
    else if (!result && action.t !== 'move' && !(action.t === 'arcade' && action.kind === 'steer' &&
      (game.scene.done || game.scene.start !== action.round))) {
      reply = invalid('That action is not available right now.');
    }
  }
  visit.sealed = sealedWishes.get(game.chime);
  return {
    value: JSON.stringify(visit),
    event: messages.length && targets.some(Boolean) ? JSON.stringify({ targets, messages }) : null,
    reply
  };
}

function needsFrame(scene, online, who, now) {
  if (scene?.id !== 'arcade' || scene.done || !scene.kind || online.indexOf(true) !== who) return false;
  if (!scene.start) return online.every((here, i) => !here || scene.ready[i]);
  return scene.kind === 'pairs' ? now >= scene.resolveAt : now >= scene.start;
}

export function attachRooms(server, { profiles, visits, path, setupError, createCode }) {
  const sockets = new WebSocketServer({ server, path, maxPayload: 3200000 });
  sockets.on('connection', (socket, req) => {
    const origin = req.headers.origin;
    if (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.host)) {
      return socket.close(1008, 'Use the island link');
    }
    let player, visit, scene, online;
    let queue = Promise.resolve();
    let ticking = false, last = Date.now(), lastSeen = last;

    function send(packet) {
      if (!packet || socket.readyState !== WebSocket.OPEN) return;
      if (packet.t === 'expired') return socket.close(1012, 'Rejoin the island');
      if (packet.game) scene = packet.game.scene;
      if (packet.online) online = packet.online;
      socket.send(JSON.stringify(packet));
      if (packet.t === 'deleted') socket.close();
    }
    function enqueue(work) {
      queue = queue.then(work).catch(error => {
        console.error('Island update failed:', error.code || error.name);
        if (!player) send({ t: 'error', code: 'temporary', message: 'The server could not open your island. Check the storage setup and try again.' });
        else socket.close(1012, 'Island temporarily unavailable');
      });
    }
    function deliver(event) {
      enqueue(async () => {
        if (!player || socket.readyState !== WebSocket.OPEN) return;
        const { targets, messages } = JSON.parse(event);
        if (targets[player.who] !== player.connection) return;
        for (const message of messages) {
          if (message.t === 'step' && message.who === player.who) continue;
          if (message.t === 'profile') {
            const saved = await profiles.read(player.id);
            if (!saved) return send({ t: 'deleted' });
            message.profile = player.profile = saved.profile;
          }
          send(message);
        }
      });
    }
    async function change(operation, action) {
      const response = await visit.update(value => transition(value, player, operation, action));
      send(response);
    }
    async function join(action) {
      if (setupError) return send(invalid(setupError));
      const creating = action.t === 'create';
      let { id, key } = action;
      let profile;
      if (creating) {
        if (createCode && action.code !== createCode) {
          return send({ t: 'error', code: 'creator', message: 'Enter the creator code for this site.' });
        }
        profile = profileFrom(action.profile);
        if (!profile) return send(invalid('Check the names, nicknames, letter and photos, then try again.'));
        id = token();
        key = token();
      } else if (action.t !== 'join' || !validToken(id) || (key !== undefined && !validToken(key))) {
        return send(invalid('This invitation is incomplete.'));
      } else {
        const saved = await profiles.read(id);
        if (!saved || (key !== undefined && key !== saved.key)) return send(invalidLink);
        profile = saved.profile;
      }
      if (socket.readyState !== WebSocket.OPEN) return;
      visit = await visits(id, deliver, () => socket.close(1012, 'Rejoining island'));
      if (creating) await profiles.write(id, { key, profile });
      player = { id, key, profile, who: key === undefined ? 1 : 0, connection: token(), resume: token() };
      const response = await visit.update(value => transition(value, player, 'join', action));
      if (response.t !== 'welcome') {
        player = null;
        visit.close();
        visit = null;
      }
      send(response);
    }
    async function handle(action) {
      if (socket.readyState !== WebSocket.OPEN) return;
      if (!player) return join(action);
      if (action.t === 'edit' || action.t === 'delete') {
        if (player.who !== 0) return send(invalid('Only the island creator can make this change.'));
        if (action.t === 'delete') {
          await profiles.remove(player.id);
          return change('delete');
        }
        const profile = profileFrom(action.profile);
        if (!profile) return send(invalid('Check the names, nicknames, letter and photos, then try again.'));
        profile.midnight = player.profile.midnight;
        await profiles.write(player.id, { key: player.key, profile }, true);
        player.profile = profile;
        return change('edit');
      }
      await change('play', action);
    }
    socket.on('message', bytes => {
      let action;
      try {
        action = JSON.parse(bytes.toString());
      } catch {
        return send(invalid('Unreadable message.'));
      }
      if (!action || typeof action.t !== 'string') return send(invalid('Missing action.'));
      lastSeen = Date.now();
      if (action.t === 'pong') return;
      enqueue(() => handle(action));
    });
    socket.on('error', error => console.warn('Island socket error:', error.code || error.name));
    socket.on('pong', () => { lastSeen = Date.now(); });
    const heartbeat = setInterval(() => {
      if (Date.now() - lastSeen >= heartbeatMs * 3) return socket.terminate();
      // Browser-level heartbeats reach the client even when a proxy handles control frames.
      if (online && origin) send({ t: 'ping' });
      else socket.ping();
      if (online) enqueue(() => change('heartbeat'));
    }, heartbeatMs);
    const timer = setInterval(() => {
      if (!online || ticking || socket.readyState !== WebSocket.OPEN) return;
      const now = Date.now();
      const due = midnightDue(player.profile.midnight, last, now);
      last = now;
      if (!due && !needsFrame(scene, online, player.who, now)) return;
      ticking = true;
      enqueue(async () => {
        try { await change('tick'); }
        finally { ticking = false; }
      });
    }, 33);
    socket.on('close', code => {
      clearInterval(heartbeat);
      clearInterval(timer);
      enqueue(async () => {
        try {
          // A dropped function may never run this handler. A short lease covers that case.
          if (player && code !== 1006 && code !== 1012) await change('leave');
        } finally {
          visit?.close();
        }
      });
    });
  });
  server.on('close', () => sockets.close());
  return server;
}
