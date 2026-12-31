export const arcadeGames = {
  sprint: { title: 'Starwake Sprint', type: 'Race', hint: 'Steer through a starlit sea.' },
  rally: { title: 'Lunar Rally', type: 'Duel', hint: 'Defend your end of the rink.' },
  pairs: { title: 'Perfect Pairs', type: 'Co-op', hint: 'Match your photo cards together.' }
};

export const track = { first: 30, gap: 21, gates: 14, finish: 330, laneWidth: 3 };
export const rink = { paddle: 0.28, radius: 0.022, goal: 0.116, points: 3 };
export const pairCount = 6;

export function pickIndices(size, count, exclude = []) {
  const pool = Array.from({ length: size }, (_, i) => i).filter(i => !exclude.includes(i));
  return Array.from({ length: count }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
}

function serve(direction) {
  const angle = (0.21 + Math.random() * 0.21) * (Math.random() < 0.5 ? 1 : -1);
  return { x: 0.5, y: 0.5, vx: angle, vy: direction * 0.56 };
}

function prepare(kind, now) {
  const scene = { id: 'arcade', kind, at: now, ready: [false, false] };
  if (kind === 'sprint') {
    scene.course = Array.from({ length: track.gates }, () => pickIndices(3, 2));
    scene.frame = {
      boats: [0, 2].map(lane => ({ lane, x: lane, z: 0, stars: 0, gate: 0, effect: 0, until: 0 }))
    };
  } else if (kind === 'rally') {
    scene.frame = {
      targets: [0.5, 0.5], paddles: [0.5, 0.5], score: [0, 0], hits: 0, best: 0,
      ball: serve(Math.random() < 0.5 ? 1 : -1), serveAt: 0
    };
  } else {
    scene.deck = pickIndices(pairCount * 2, pairCount * 2).map(n => n % pairCount);
    scene.faceUp = [];
    scene.found = [];
    scene.turns = 0;
  }
  return scene;
}

function start(scene, now) {
  scene.start = now + (scene.kind === 'pairs' ? 0 : 3000);
  if (scene.frame) scene.frame.time = scene.start;
}

function finish(game, now, value, winner) {
  const scene = game.scene;
  scene.done = now;
  scene.winner = winner;
  game.bests ||= {};
  const previous = game.bests[scene.kind];
  const improve = scene.kind === 'pairs' ? value < previous : value > previous;
  scene.record = previous !== undefined && improve;
  if (previous === undefined || improve) game.bests[scene.kind] = value;
}

function flip(scene, index, who, together, now) {
  if (!Number.isInteger(index) || index < 0 || index >= scene.deck.length || scene.resolveAt ||
    scene.found.includes(scene.deck[index]) || scene.faceUp.includes(index)) return false;
  if (!scene.faceUp.length) scene.first = who;
  else if (together && scene.first === who) return false;
  scene.faceUp.push(index);
  if (scene.faceUp.length === 2) {
    scene.turns++;
    const match = scene.deck[scene.faceUp[0]] === scene.deck[index];
    if (match) scene.found.push(scene.deck[index]);
    scene.resolveAt = now + (match ? 570 : 1100);
  }
  return true;
}

export function arcadeAction(game, who, action, now, together) {
  const scene = game.scene;
  if (scene.id !== 'arcade') return;
  const { kind, value } = action;
  if (kind === 'pick') {
    if (typeof value !== 'string' || !Object.hasOwn(arcadeGames, value) || (scene.kind && !scene.done)) return;
    game.scene = prepare(value, now);
  } else if (kind === 'ready') {
    if (!scene.kind || scene.start || scene.ready[who]) return;
    scene.ready[who] = true;
    if (!together || scene.ready.every(Boolean)) start(scene, now);
  } else {
    if (!scene.start || scene.done || action.round !== scene.start) return;
    if (kind === 'flip' && scene.kind === 'pairs') {
      if (!flip(scene, value, who, together, now)) return;
    } else if (kind === 'steer' && scene.kind === 'sprint' && (value === 1 || value === -1)) {
      const boat = scene.frame.boats[who];
      boat.lane = Math.min(2, Math.max(0, boat.lane + value));
      return { t: 'input' };
    } else if (kind === 'steer' && scene.kind === 'rally' && Number.isFinite(value) && value >= 0 && value <= 1) {
      scene.frame.targets[who] = value;
      return { t: 'input' };
    } else return;
  }
  return { t: 'state', game };
}

function approach(x, target, step) {
  return x + Math.max(-step, Math.min(step, target - x));
}

function race(game, dt, online) {
  const { frame, course } = game.scene;
  const { boats, time } = frame;
  boats.forEach((boat, i) => {
    const row = course[boat.gate];
    const gateZ = track.first + track.gap * boat.gate;
    if (!online[i] && row && gateZ - boat.z < 12) {
      const [star, buoy] = row;
      boat.lane = boat.gate % 7 === 5 ? buoy : boat.gate % 3 === 1 ? 3 - star - buoy : star;
    }
    boat.x = approach(boat.x, boat.lane, 4.7 * dt);
    if (time >= boat.until) boat.effect = 0;
    boat.z += (13.5 + boat.effect * 7.5) * dt;
    if (!row || boat.z < gateZ) return;
    const lane = Math.round(boat.x);
    boat.effect = row[0] === lane ? 1 : row[1] === lane ? -1 : 0;
    boat.until = time + 970;
    if (boat.effect === 1) boat.stars++;
    boat.gate++;
  });
  const lead = Math.max(boats[0].z, boats[1].z);
  if (lead >= track.finish) {
    const winner = boats[0].z === boats[1].z ? -1 : boats.findIndex(b => b.z === lead);
    finish(game, time, Math.max(...boats.map((b, i) => online[i] ? b.stars : 0)), winner);
  }
}

function rally(game, dt, online) {
  const f = game.scene.frame;
  const { ball, paddles, targets, time } = f;
  const half = rink.paddle / 2;
  for (let i = 0; i < 2; i++) {
    if (!online[i]) {
      const incoming = i === 0 ? ball.vy > 0 : ball.vy < 0;
      const drift = 0.065 + Math.min(f.hits * 0.026, 0.138);
      targets[i] = incoming ? ball.x + drift * Math.sin(time / 376) : 0.5;
    }
    const target = Math.max(half, Math.min(1 - half, targets[i]));
    paddles[i] = approach(paddles[i], target, dt * (online[i] ? 1.74 : 0.74));
  }
  if (time < f.serveAt) return;
  ball.x += ball.vx * dt;
  if (ball.x < rink.radius || ball.x > 1 - rink.radius) {
    ball.x = Math.max(rink.radius, Math.min(1 - rink.radius, ball.x));
    ball.vx *= -1;
  }
  const defender = ball.vy > 0 ? 0 : 1;
  const distance = defender ? ball.y : 1 - ball.y;
  ball.y += ball.vy * dt;
  const impact = (ball.x - paddles[defender]) / (half + rink.radius);
  if (distance > rink.goal && distance - Math.abs(ball.vy * dt) <= rink.goal && Math.abs(impact) <= 1) {
    f.hits++;
    f.best = Math.max(f.best, f.hits);
    ball.vy = (defender ? 1 : -1) * Math.min(1.29, 0.56 + 0.064 * f.hits);
    ball.vx = Math.max(-1.15, Math.min(1.15, impact * 0.84 + ball.vx * 0.22));
    if (Math.abs(ball.vx) < 0.16) ball.vx = ball.vx < 0 ? -0.16 : 0.16;
  }
  if (ball.y >= 0 && ball.y <= 1) return;
  const scorer = 1 - defender;
  f.score[scorer]++;
  f.hits = 0;
  f.scorer = scorer;
  f.serveAt = time + 1350;
  f.ball = serve(defender === 0 ? 1 : -1);
  if (f.score[scorer] >= rink.points) finish(game, time, f.best, scorer);
}

// Only this clock runs physics: the room server in paired play, the browser in preview.
export function advanceArcade(game, now, online) {
  const scene = game.scene;
  if (scene.id !== 'arcade' || !scene.kind || scene.done || !online.some(Boolean)) return;
  if (!scene.start) {
    if (online.every((here, i) => !here || scene.ready[i])) {
      start(scene, now);
      return { t: 'state', game };
    }
    return;
  }
  if (scene.kind === 'pairs') {
    if (!scene.resolveAt || now < scene.resolveAt) return;
    scene.faceUp = [];
    delete scene.resolveAt;
    if (scene.found.length === pairCount) finish(game, now, scene.turns, -1);
    return { t: 'state', game };
  }
  const f = scene.frame;
  if (now <= f.time) return;
  // Small substeps prevent crossing a paddle or skipping a gate on a slow frame.
  f.time = Math.max(f.time, now - 250);
  while (f.time < now && !scene.done) {
    const ms = Math.min(10, now - f.time);
    f.time += ms;
    if (scene.kind === 'sprint') race(game, ms / 1000, online);
    else rally(game, ms / 1000, online);
  }
  if (scene.done) return { t: 'state', game };
  return { t: 'frame', round: scene.start, frame: f };
}
