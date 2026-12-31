import { arcadeAction, pickIndices } from './minigames.js';

export const letter = `I tried to pick my favorite moment of the year. I kept coming back to the little ones. A laugh in the middle of a bad day. A goodnight that turned into another hour of talking.

If I could bottle a feeling and take it into 2027, it would be the way I feel when I'm with you.

So here's my wish: more walks with no destination, more songs that become ours, and a thousand ordinary days with your hand in mine.`;

export function wishFrom(input) {
  const validName = name => typeof name === 'string' && name.trim() && name.length <= 22;
  if (!Array.isArray(input?.names) || input.names.length !== 2 || !input.names.every(validName) ||
    typeof input.letter !== 'string' || !input.letter.trim() || input.letter.length > 1200) return;
  const { nicknames = [[], []] } = input;
  if (!Array.isArray(nicknames) || nicknames.length !== 2 || !nicknames.every(list =>
    Array.isArray(list) && list.length <= 4 && list.every(n => validName(n) && !/[,\r\n]/.test(n)))) return;
  return {
    names: input.names.map(name => name.trim()),
    nicknames: nicknames.map(list => list.map(n => n.trim())),
    letter: input.letter.trim()
  };
}

export function favoriteName(profile, player) {
  return profile.nicknames?.[player]?.[0] || profile.names[player];
}

export const places = {
  photos:   { x: -6, z: 10, title: 'Memory lane', icon: 'photo', hint: 'Flip through our photos' },
  pier:     { x: 0, z: -25, title: 'Letter on the pier', icon: 'mail', hint: 'Break the wax seal' },
  balloon:  { x: -11, z: -4, title: 'Balloon ride', icon: 'balloon', hint: 'Float above the lights' },
  boat:     { x: 0, z: -20, title: 'Lantern boat', icon: 'sail', hint: 'Sail around the island' },
  quiz:     { x: 11, z: 1, title: 'You or me?', icon: 'quiz', hint: 'See how often we agree' },
  dance:    { x: 0, z: 4, title: 'Starlight dance', icon: 'music', hint: 'A waltz for two' },
  fire:     { x: 14, z: 11.15, title: 'By the fire', icon: 'flame', hint: 'Talk about the year' },
  sky:      { x: -18, z: 5.8, title: 'Draw in the sky', icon: 'pen', hint: 'Turn a doodle into stars' },
  arcade:   { x: 6, z: 9.55, title: 'Moonlight Arcade', icon: 'gamepad', hint: 'Race, rally & match pairs' },
  midnight: { x: 0, z: 14, title: 'Midnight', icon: 'spark', hint: 'Count down to 2027' }
};

export const cottages = [
  [-5.4, -6.6, 0.48, '#fa5478'], [5.6, -6.58, -0.5, '#19beac'],
  [-11.32, -10, 0.5, '#f59b62'], [11.5, -10.94, -0.51, '#fa5478'],
  [-4.311, -15.21, 0.04, '#19beac'], [4.23, -15.41, 0, '#a480eb'],
  [15.82, 1.19, -1.819, '#ff9662'], [-16.1, 1.75, 1.708, '#ae80e7']
];
export const buildings = [[0, 0, 2.65], [11, -1.7, 2.16], [6.68, 7.36, 1.48], ...cottages.map(([x, z]) => [x, z, 2.31])];

export const questions = [
  'Who is more likely to steal the blanket?',
  'Who would stop to say hi to every dog?',
  'Who takes longer to say goodbye?',
  'Who would plan a surprise trip?',
  'Who will fall asleep first after midnight?',
  'Who would dance in the kitchen at 2 a.m.?',
  'Who would turn a five-minute walk into a photo shoot?',
  'Who would get lost while holding the map?',
  'Who would name a stray cat before saying hello?',
  'Who is most likely to laugh during a serious moment?',
  'Who would pack snacks for a trip to the moon?',
  'Who would save the last bite for the other?',
  'Who would start a pillow fight on New Year’s Day?',
  'Who would try to befriend a ghost?',
  'Who would remember the exact song playing when we met?'
];

export const charms = [
  { name: 'Moon', clue: 'I pull the sea without a touch. Some nights all you see is my smile.' },
  { name: 'Lantern', clue: 'My heart is fire, my skin is paper. Give me a wish and I rise.' },
  { name: 'Comet', clue: 'I carry winter close to the sun. My tail can stretch across the night.' }
];
export const fireflyCount = 6;
export const noteMs = 720;
export const wishLimit = 72;
const islandWishes = [
  'A slow Sunday, a train ticket, and nowhere we have to be.',
  'One laugh so big we forget what started it.',
  'More goodnights that turn into good mornings.',
  'A new favorite place we discover by getting lost together.'
];

// The server checkpoints this separately. It is never part of a client game update.
export const sealedWishes = new WeakMap();

function unlock(chime, who, action, now, together) {
  const { kind, value } = action;
  switch (chime.stage) {
    case 'riddle':
      if (kind !== 'answer' || !Number.isInteger(value) || !charms[value] || chime.misses.includes(value)) return false;
      if (chime.answer === value) Object.assign(chime, { stage: 'flies', caught: [] });
      else chime.misses.push(value);
      return true;
    case 'flies':
      if (kind !== 'catch' || !Number.isInteger(value) || value < 0 || value >= fireflyCount || chime.caught.includes(value)) return false;
      if (!chime.caught.length) chime.firstCatch = now;
      chime.caught.push(value);
      if (chime.caught.length === fireflyCount) {
        Object.assign(chime, {
          stage: 'echo', catchTime: now - chime.firstCatch, notes: pickIndices(4, 4),
          step: 0, listenAt: now + 1700, mistakes: 0
        });
      }
      return true;
    case 'echo':
      if (now < chime.listenAt + noteMs * chime.notes.length) return false;
      if (kind === 'listen') {
        chime.listenAt = now + 350;
        return true;
      }
      if (kind !== 'note' || action.step !== chime.step || !chime.notes.includes(value)) return false;
      if (value !== chime.notes[chime.step]) {
        chime.mistakes++;
        chime.step = 0;
        chime.listenAt = now + 1150;
      } else if (++chime.step === chime.notes.length) {
        chime.stage = 'wish';
        chime.sealedBy = null;
      }
      return true;
    case 'wish': {
      const island = kind === 'island';
      if (island) {
        if (together || chime.sealedBy !== who) return false;
      } else {
        if (kind !== 'seal' || chime.sealedBy === who || typeof value !== 'string' ||
          !value.trim() || value.length > wishLimit) return false;
        if (chime.sealedBy === null) {
          sealedWishes.set(chime, value.trim());
          chime.sealedBy = who;
          return true;
        }
      }
      const wishes = [];
      wishes[chime.sealedBy] = sealedWishes.get(chime);
      wishes[1 - chime.sealedBy] = island ? islandWishes[Math.floor(Math.random() * islandWishes.length)] : value.trim();
      sealedWishes.delete(chime);
      Object.assign(chime, { stage: 'swing', wishes, island });
      return true;
    }
    case 'swing':
      if (kind !== 'push') return false;
      chime.pushedAt = now;
      return true;
    default: return false;
  }
}

export const prompts = [
  "What's one small moment from this year you'd live twice?",
  'Which song should we play first in 2027?',
  'If we could wake up anywhere tomorrow, where would it be?',
  'What little tradition should we start, just the two of us?',
  'What do you wish for us this year?'
];

export function newYear() {
  return new Date(2027, 0, 1).getTime();
}

export const countdownMs = 10000;

export function midnightDue(midnight, previous, now) {
  const start = midnight - countdownMs;
  return previous < start && now >= start && now < midnight + 3000;
}

export function duo(x, z, a = Math.PI) {
  return [-0.5, 0.5].map(d => ({ x: x - d * Math.cos(a), z: z + d * Math.sin(a), a }));
}

export function newGame() {
  return { people: duo(0, 14), holding: true, scene: { id: 'walk' }, visited: [] };
}

export function walkable(x, z) {
  if (Math.abs(x) <= 1.1 && z >= -27.8 && z < -19) return true;
  return Math.hypot(x, z) < 20.6 && Math.hypot(x - 14, z - 8.3) > 1.45 &&
    buildings.every(([bx, bz, radius]) => Math.hypot(x - bx, z - bz) > radius);
}

export function move(game, who, x, z, a) {
  if (game.holding) game.people = duo(x, z, a);
  else game.people[who] = { x, z, a };
}

export function soloVote(scene) {
  if (scene.id !== 'quiz' || !scene.votes.includes(null) || scene.votes.every(v => v === null)) return;
  scene.votes[scene.votes.indexOf(null)] = Math.random() < 0.5 ? 0 : 1;
}

// The same rules run on the room server and in the offline solo preview.
export function play(game, who, action, now, together, photoCount) {
  const scene = game.scene;
  switch (action.t) {
    case 'arcade': return arcadeAction(game, who, action, now, together);
    case 'move': {
      const { x, z, a } = action;
      if (scene.id !== 'walk' || ![x, z, a].every(Number.isFinite) || !walkable(x, z)) return;
      move(game, who, x, z, a);
      return { t: 'step', who, people: game.people };
    }
    case 'chat': {
      if (typeof action.text !== 'string') return;
      const text = action.text.trim().slice(0, 180);
      if (text) return { t: 'chat', text, who };
      return;
    }
    case 'flare': {
      const { x, y } = action;
      if (![x, y].every(n => Number.isFinite(n) && n >= 0 && n <= 1)) return;
      return { t: 'flare', x, y, who, at: now };
    }
    case 'chime': {
      if (scene.id !== 'chime') return;
      const previous = game.chime.stage;
      if (!unlock(game.chime, who, action, now, together)) return;
      if (game.chime.stage !== previous) scene.at = now;
      break;
    }
    case 'hands': {
      if (scene.id !== 'walk') return;
      game.holding = !game.holding;
      if (game.holding) {
        const { x, z, a } = game.people[who];
        const other = game.people[1 - who];
        const close = Math.hypot(x - other.x, z - other.z) < 1.8;
        const midX = (x + other.x) / 2, midZ = (z + other.z) / 2;
        game.people = close && walkable(midX, midZ) ? duo(midX, midZ, a) : duo(x, z, a);
      } else {
        const [left, right] = game.people;
        const x = (left.x + right.x) / 2, z = (left.z + right.z) / 2;
        for (const person of game.people) {
          if (!walkable(person.x, person.z)) Object.assign(person, { x, z });
        }
      }
      break;
    }
    case 'go': {
      const id = action.id;
      if (id !== 'walk' && id !== 'chime' && id !== 'hug' && (typeof id !== 'string' || !Object.hasOwn(places, id))) return;
      if (scene.id === 'chime' && game.chime.stage === 'flies' && game.chime.caught.length) {
        game.chime.pausedAt = now;
      }
      if (id === 'walk') {
        game.scene = { id };
        break;
      }
      if (id === 'chime') {
        game.chime ||= { stage: 'riddle', answer: Math.floor(Math.random() * charms.length), misses: [] };
        if (game.chime.pausedAt !== undefined) {
          game.chime.firstCatch += now - game.chime.pausedAt;
          delete game.chime.pausedAt;
        }
        game.scene = { id, at: now };
        break;
      }
      if (id !== 'hug') {
        const { x, z } = places[id];
        game.people = duo(x, z);
        if (!game.visited.includes(id)) game.visited.push(id);
      }
      game.scene = { id, at: now, index: 0 };
      if (id === 'hug') {
        const { x, z } = game.people[who];
        game.scene.center = game.holding ?
          [(x + game.people[1 - who].x) / 2, (z + game.people[1 - who].z) / 2] : [x, z];
      }
      if (id === 'quiz') {
        const deck = pickIndices(questions.length, 5, scene.deck);
        Object.assign(game.scene, { deck, votes: [null, null], matches: 0 });
      }
      break;
    }
    case 'open':
      if (scene.id !== 'pier' || scene.opened) return;
      scene.opened = now;
      break;
    case 'page': {
      if (!['photos', 'fire'].includes(scene.id) || ![1, -1].includes(action.by)) return;
      const n = scene.id === 'photos' ? photoCount || 3 : prompts.length;
      scene.index = (scene.index + action.by + n) % n;
      break;
    }
    case 'vote':
      if (scene.id !== 'quiz' || scene.index >= scene.deck.length || scene.votes[who] !== null || ![0, 1].includes(action.value)) return;
      scene.votes[who] = action.value;
      if (!together) soloVote(scene);
      if (!scene.votes.includes(null)) scene.at = now;
      break;
    case 'next':
      if (scene.id !== 'quiz' || scene.votes.includes(null) || scene.index >= scene.deck.length) return;
      if (scene.votes[0] === scene.votes[1]) scene.matches++;
      scene.index++;
      scene.votes = [null, null];
      break;
    case 'draw': {
      const lines = action.lines;
      if (scene.id !== 'sky' || !Array.isArray(lines) || !lines.length || lines.length > 40) return;
      if (!lines.every(line => Array.isArray(line) && line.length >= 4 && line.length % 2 === 0 &&
        line.length <= 1200 && line.every(v => Number.isFinite(v) && v >= 0 && v <= 1))) return;
      scene.lines = lines;
      scene.at = now;
      break;
    }
    default: return;
  }
  return { t: 'state', game };
}
