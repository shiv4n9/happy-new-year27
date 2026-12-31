import { escape } from './activities.js';
import { cover, rallyPainter } from './arcade-art.js';
import { clamp } from './art.js';
import { icon } from './icons.js';
import { arcadeGames, pairCount, rink, track } from './minigames.js';
import { chime } from './music.js';
import { burst } from './sky.js';

const instructions = {
  sprint: 'Steer left or right with the arrows or A / D. Gold stars give you a speed boost. Red buoys slow you down. First across the line wins!',
  rally: `Your paddle is at the bottom. Slide it with your finger, mouse or arrow keys. Hit the ball near an edge to change its angle. First to ${rink.points} wins!`,
  pairs: 'Find all six pairs in as few turns as possible. You can use the photos from your island, plus a few illustrated keepsakes.'
};
const badges = ['heartFill', 'sail', 'balloon', 'music', 'spark', 'key'];
const labels = { sprint: 'star', rally: 'return', pairs: 'turn' };
const stat = (value, kind) => `${value} ${labels[kind]}${value === 1 ? '' : 's'}`;

function lobby(el, game, select) {
  el.innerHTML = `<section class="game-shelf">
    <div class="chapter">Island game night</div>
    <h2>Moonlight <em>Arcade</em></h2>
    <div class="cabinets">${Object.entries(arcadeGames).map(([kind, data]) => `
      <button class="cabinet" data-pick="${kind}" aria-label="Play ${data.title}">
        ${cover(kind)}
        <span class="cabinet-info"><small>${data.type}</small><b>${data.title}</b>
          <span>${data.hint}</span>
          <strong>${game.bests?.[kind] !== undefined ? `${icon('trophy')} Best: ${stat(game.bests[kind], kind)}` : 'Play'} ${icon('arrow')}</strong>
        </span>
      </button>`).join('')}
    </div>
  </section>`;
  for (const button of el.querySelectorAll('[data-pick]')) button.onclick = () => select(button.dataset.pick);
}

function ready(el, scene, who, names, together, act) {
  const { kind } = scene;
  const { title, type } = arcadeGames[kind];
  const opponent = together ? names[1 - who] : 'Computer';
  const waiting = scene.ready[who];
  const otherReady = scene.ready[1 - who];
  const players = kind === 'pairs' ? (together ? 'One flip each per turn' : 'Solo') : `You vs. ${opponent}`;
  const label = !together ? 'Play now' : waiting ? 'Waiting for your partner…' : otherReady ? 'Ready · let’s go!' : 'I’m ready';
  el.innerHTML = `<section class="game-sheet ready-game">${cover(kind)}
    <div class="game-brief">
      <div class="game-type">${type} &nbsp; &middot; &nbsp; ${players}</div>
      <h2>${title}</h2><p>${instructions[kind]}</p>
      <button class="pill primary wide" id="ready" ${waiting ? 'disabled' : ''}>${icon(waiting ? 'clock' : 'play')}${label}</button>
    </div></section>`;
  el.querySelector('#ready').onclick = () => act('ready');
}

function results(el, game, who, names, select) {
  const { kind, winner, frame, turns, record: improved } = game.scene;
  const title = kind === 'pairs' ? turns === pairCount ? 'A perfect match!' : 'All paired up!' :
    winner === -1 ? 'A photo finish!' : winner === who ? 'You win!' : `${names[winner]} wins!`;
  let summary;
  if (kind === 'pairs') summary = `${pairCount} pairs in ${turns} turns`;
  else if (kind === 'rally') summary = `${frame.score[who]} : ${frame.score[1 - who]} &nbsp; &middot; &nbsp; Longest rally: ${stat(frame.best, kind)}`;
  else summary = `${stat(frame.boats[who].stars, kind)} collected &nbsp; &middot; &nbsp; ${((frame.time - game.scene.start) / 1000).toFixed(1)}s race`;
  el.innerHTML = `<section class="game-sheet end-game">
    <span class="prize">${icon(kind === 'pairs' ? 'heartFill' : 'trophy')}</span>
    <div class="chapter">${arcadeGames[kind].title}</div>
    <h2>${title}</h2><p>${summary}</p>
    <div class="best">${icon('star')}${improved ? 'New best' : 'Island best'} &middot; ${stat(game.bests[kind], kind)}</div>
    <div class="tools"><button class="pill glass" data-do="back">All games</button>
      <button class="pill primary" id="rematch">${icon('undo')}Play again</button></div>
  </section>`;
  el.querySelector('#rematch').onclick = () => select(kind);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fireworks = document.createElement('canvas');
  fireworks.className = 'victory';
  el.prepend(fireworks);
  const ctx = fireworks.getContext('2d');
  let finished = false;
  return now => {
    if (finished) return;
    const t = (now - game.scene.done) / 1000;
    if (t > 3.6) {
      fireworks.remove();
      finished = true;
      return;
    }
    const w = innerWidth, h = innerHeight;
    if (fireworks.width !== w || fireworks.height !== h) {
      fireworks.width = w;
      fireworks.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    const narrow = w < 620;
    const dx = narrow ? w * 0.293 : Math.min(w * 0.401, 299);
    const r = Math.min(w, h) * 0.16;
    burst(ctx, w / 2 - dx, h * (narrow ? 0.167 : 0.29), r, t / 2, '#5ef2ef', false);
    burst(ctx, w / 2 + dx, h * (narrow ? 0.188 : 0.37), r, (t - 0.46) / 2.33, '#ff80aa', true);
    burst(ctx, w / 2 - dx, h * (narrow ? 0.844 : 0.71), r, (t - 1.27) / 2.22, '#ffc768', true);
  };
}

function pairs(el, scene, who, names, together, photos, act, entering) {
  if (entering) {
    el.innerHTML = `<section class="pairs-table">
      <div class="chapter">Perfect Pairs</div>
      <h3 role="status"></h3>
      <div class="photo-deck">${scene.deck.map(id => `
        <button class="memory-tile" data-face="${id}">
          <span class="card-back">${icon('spark')}</span>
          <span class="card-face">${icon(badges[id])}</span>
        </button>`).join('')}</div>
      <div class="pair-score"></div>
    </section>`;
  }
  const { faceUp, found, turns, first } = scene;
  const waiting = together && faceUp.length === 1 && first === who;
  const matching = faceUp.length === 2 && found.includes(scene.deck[faceUp[0]]);
  const status = !faceUp.length ? 'Flip any card' : faceUp.length === 2 ? matching ? 'A match!' : 'Remember those two…' :
    waiting ? `${names[1 - who]}’s turn` : 'Find its twin';
  el.querySelector('h3').innerHTML = status;
  el.querySelector('.pair-score').textContent = `${found.length} / ${pairCount} pairs  ·  ${stat(turns, 'pairs')}`;
  el.querySelectorAll('.memory-tile').forEach((tile, i) => {
    const id = scene.deck[i];
    const matched = found.includes(id);
    const shown = matched || faceUp.includes(i);
    const image = photos[id]?.image;
    if (tile.photo !== image) {
      tile.querySelector('canvas')?.remove();
      if (image) {
        const photo = document.createElement('canvas');
        photo.width = photo.height = 260;
        photo.getContext('2d').drawImage(image, 0, 0, 260, 260);
        tile.querySelector('.card-face').prepend(photo);
      }
      tile.photo = image;
    }
    tile.setAttribute('aria-label', `Card ${i + 1}${shown ? `: ${badges[id]}` : ''}${matched ? ', matched' : ''}`);
    tile.classList.toggle('turned', shown);
    tile.classList.toggle('matched', matched);
    tile.disabled = shown || waiting || !!scene.resolveAt;
    tile.onclick = () => act('flip', i);
  });
  if (!entering && faceUp.length) chime(matching ? [76, 79, 84] : faceUp.length === 2 ? [67, 62] : [79]);
}

function banner(element, text) {
  if (element.textContent === text) return;
  element.hidden = !text;
  element.textContent = text;
  if (['3', '2', '1', 'Go!'].includes(text)) chime(text === 'Go!' ? [79, 84] : [72]);
}

function countdown(scene, now) {
  const remaining = scene.start - now;
  return remaining > 0 ? String(Math.ceil(remaining / 1000)) : remaining > -425 ? 'Go!' : '';
}

function race(el, scene, who, names, act) {
  el.innerHTML = `<div class="race-timing glass">
      ${names.map((name, i) => `<div class="pilot p${i}"><b>${name}</b>
        <progress max="${track.finish}" value="0" aria-label="${name} race progress"></progress>
        <span>${icon('star')}<strong>0</strong></span></div>`).join('')}
    </div>
    <div class="race-pop" role="status" hidden></div>
    <div class="race-input">
      <button class="glass" aria-label="Steer left" data-lane="-1">${icon('left')}</button>
      <span><b></b><small>to finish</small></span>
      <button class="glass" aria-label="Steer right" data-lane="1">${icon('arrow')}</button>
    </div>`;
  const notice = el.querySelector('.race-pop');
  const distance = el.querySelector('.race-input b');
  const meters = el.querySelectorAll('progress');
  const scores = el.querySelectorAll('.pilot strong');
  let gate = scene.frame.boats[who].gate;
  for (const button of el.querySelectorAll('[data-lane]')) {
    button.onclick = () => act('steer', Number(button.dataset.lane));
  }
  return now => {
    const { boats } = scene.frame;
    const me = boats[who];
    if (me.gate !== gate) {
      gate = me.gate;
      if (me.effect) chime(me.effect > 0 ? [81, 88] : [57, 50]);
    }
    boats.forEach((boat, i) => {
      meters[i].value = boat.z;
      if (scores[i].textContent !== String(boat.stars)) scores[i].textContent = boat.stars;
    });
    distance.textContent = `${Math.ceil(track.finish - me.z)} m`;
    const effect = me.effect === 1 ? 'Boost!' : me.effect === -1 ? 'Slowed!' : '';
    notice.classList.toggle('slow', me.effect === -1);
    notice.classList.toggle('pickup', !!effect);
    banner(notice, countdown(scene, now) || effect);
  };
}

function rally(el, scene, who, names, act) {
  el.innerHTML = `<section class="rally-table">
    <div class="rally-score" role="status">
      <div class="p${who}"><span>You</span><b>0</b></div>
      <span>First to ${rink.points}</span>
      <div class="p${1 - who}"><b>0</b><span>${names[1 - who]}</span></div>
    </div>
    <div class="rink"><canvas width="600" height="720" tabindex="0" aria-label="Lunar Rally: drag or use the arrow keys to move the bottom paddle"></canvas>
      <div class="race-pop" hidden></div></div>
    <p class="rally-tip">Slide to move &middot; Your paddle is below</p>
  </section>`;
  const board = el.querySelector('canvas');
  const notice = el.querySelector('.race-pop');
  const points = el.querySelectorAll('.rally-score b');
  const draw = rallyPainter(board, who);
  let target = scene.frame.targets[who];
  let lastTarget = target, lastSent = 0;
  let hits = 0, goal;
  function aim(event) {
    const rect = board.getBoundingClientRect();
    target = clamp((event.clientX - rect.left) / rect.width);
  }
  board.onpointerdown = event => {
    board.setPointerCapture(event.pointerId);
    aim(event);
  };
  board.onpointermove = event => {
    if (event.pointerType === 'mouse' || board.hasPointerCapture(event.pointerId)) aim(event);
  };
  return (now, dt, direction) => {
    const f = scene.frame;
    if (direction) target = clamp(target + dt * direction * 1.13);
    if (target !== lastTarget && now - lastSent >= 30) {
      act('steer', target);
      lastTarget = target;
      lastSent = now;
    }
    if (f.hits > hits) chime([74 + f.hits % 9]);
    if (goal !== f.serveAt) {
      if (goal !== undefined) chime(f.scorer === who ? [76, 83, 88] : [64, 59]);
      points[0].textContent = f.score[who];
      points[1].textContent = f.score[1 - who];
    }
    hits = f.hits;
    goal = f.serveAt;
    const scored = now < f.serveAt ? f.scorer === who ? 'Your point!' : 'Their point!' : '';
    banner(notice, countdown(scene, now) || scored);
    draw(f, now);
  };
}

export function arcade(el, game, profile, who, together, photos, send) {
  const scene = game.scene;
  const stage = !scene.kind ? 'lobby' : scene.done ? 'results' : scene.start ? 'live' : 'ready';
  const style = `arcade ${stage} ${scene.kind || ''}`;
  const entering = el.className !== style;
  el.className = style;
  const names = profile.names.map(escape);
  if (!together && scene.kind !== 'pairs') names[1 - who] = 'CPU';
  const act = (kind, value) => send({ t: 'arcade', kind, value, round: scene.start });
  const select = kind => act('pick', kind);
  if (stage === 'lobby') return lobby(el, game, select);
  if (stage === 'ready') return ready(el, scene, who, names, together, act);
  if (stage === 'results') {
    if (entering) chime([67, 72, 76, 79, 84]);
    return results(el, game, who, names, select);
  }
  if (scene.kind === 'pairs') return pairs(el, scene, who, names, together, photos, act, entering);
  if (scene.kind === 'sprint') {
    names[who] = 'You';
    return race(el, scene, who, names, act);
  }
  return rally(el, scene, who, names, act);
}
