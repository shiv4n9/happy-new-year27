import { World } from './world.js';
import { controls } from './controls.js';
import { countdownMs, favoriteName, letter, midnightDue, newGame, newYear, places, play, wishFrom } from './game.js';
import { icon, wingedKey } from './icons.js';
import { chime, music, toggleMusic } from './music.js';
import { activity, escape } from './activities.js';
import { adventure } from './chime.js';
import { arcade } from './arcade.js';
import { advanceArcade } from './minigames.js';
import { $, panel, show, editor, explore, invite, countdown, clockText, dedication, help, notify, secretNote } from './panels.js';

for (const item of document.querySelectorAll('[data-icon]')) item.innerHTML = icon(item.dataset.icon);
$('#key').insertAdjacentHTML('afterbegin', wingedKey);
const entry = location.hash.match(/^#(home|join)=([\w-]{24})(?:\.([\w-]{24}))?$/);
let address = entry && { id: entry[2], key: entry[1] === 'home' ? entry[3] : undefined };
if (address) {
  $('#kicker').textContent = address.key ? 'Welcome back' : 'A private invitation';
  $('#tagline').textContent = address.key ? 'Your little world for two is right where you left it.' :
    'Someone saved a spot for you. Meet them under the lights and step into 2027 together.';
  $('#create').innerHTML = `${icon('heartFill')}${address.key ? 'Return to our island' : 'Join the island'}${icon('arrow')}`;
  $('#create').dataset.do = 'join';
  $('#preview').hidden = true;
}

let world, navigation, socket, profile, draft, game, updateActivity, lastScene;
let who = 0, together = false, solo = false, offset = 0, disconnected = false;
let lastClock = 0, takePhoto = false, retry, retryDelay = 450;
const now = () => Date.now() + offset;
const bubbles = [...document.querySelectorAll('.bubble')];
const bubbleTimers = [];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

$('#wish-file').onchange = async event => {
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;
  if (file.size > 16384) return notify('Choose a small wish JSON file with just the names and letter.');
  try {
    const wish = wishFrom(JSON.parse(await file.text()));
    if (!wish) return notify('Check the two names, optional nicknames and letter in the wish file.');
    draft = wish;
    $('#kicker').textContent = `For ${wish.names[1]} \u00b7 2027`;
    $('#tagline').textContent = `${favoriteName(wish, 1)}, save me the first dance of 2027.`;
    const signed = document.createElement('span');
    signed.className = 'signed';
    signed.textContent = `\u2014 ${wish.names[0]}${wish.nicknames[0].length ? `, your ${favoriteName(wish, 0)}` : ''}`;
    $('#tagline').append(signed);
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof DOMException)) throw error;
    notify('Could not read that wish. Select a valid JSON file.');
  }
};

function buttonState(id, label, name) {
  const item = $(id);
  item.setAttribute('aria-label', label);
  item.title = label;
  if (name) item.innerHTML = icon(name);
}

function clock(time) {
  if (Math.floor(time / 1000) === Math.floor(lastClock / 1000)) return;
  const previous = lastClock;
  lastClock = time;
  const diff = profile.midnight - time;
  const label = clockText(diff);
  $('#clock').innerHTML = icon(diff <= 0 ? 'spark' : 'clock') + label;
  const countdown = $('.countdown');
  if (countdown) countdown.textContent = label;
  if (solo && midnightDue(profile.midnight, previous, time)) {
    receive(play(game, who, { t: 'go', id: 'midnight' }, profile.midnight - countdownMs, false, 0));
  }
}

function chat(open) {
  $('#conversation').hidden = !open;
  $('#key').hidden = open || game.scene.id !== 'walk';
  $('#chat').setAttribute('aria-expanded', String(open));
  if (!open) return;
  navigation.reset();
  $('#messages').scrollTop = $('#messages').scrollHeight;
  $('#message').focus();
}

function message({ who: sender, text }) {
  const line = document.createElement('p');
  line.innerHTML = `<b>${escape(profile.names[sender])}:</b> ${escape(text)}`;
  const log = $('#messages');
  log.append(line);
  if (log.children.length > 40) log.firstElementChild.remove();
  log.scrollTop = log.scrollHeight;
  const bubble = bubbles[sender];
  bubble.textContent = text;
  if (/\u2764|love you|hug me/i.test(text)) {
    const hearts = document.createElement('div');
    hearts.className = 'hearts';
    hearts.innerHTML = icon('heartFill').repeat(5);
    bubble.append(hearts);
  }
  bubble.hidden = false;
  clearTimeout(bubbleTimers[sender]);
  bubbleTimers[sender] = setTimeout(() => { bubble.hidden = true; }, 4700);
  world.waving[sender] = now() + 1510;
  if (who !== sender) {
    chime([84]);
    const pos = world.actors[sender].root.position;
    if (game.scene.id === 'arcade' || !world.project(pos.x, pos.y + 2.38, pos.z)) notify(`${profile.names[sender]}: ${text}`);
  }
}

function party() {
  const other = escape(profile.names[1 - who]);
  const label = solo ? `${icon('spark')}Solo preview` :
    together ? `<i class="status"></i><span>${other}</span>` :
      who === 0 ? `${icon('invite')}Invite` : `${icon('clock')}<span>Waiting for ${other}</span>`;
  $('#party').innerHTML = disconnected ? 'Reconnecting&hellip;' : label;
  $('#party').title = solo ? 'Create your own island' : who ? 'About your island' : 'Invite or edit your island';
  bubbles.forEach((bubble, i) => { bubble.nextElementSibling.textContent = profile.names[i]; });
  quickChats();
}

function renderGame(force = false) {
  const id = game.scene.id;
  const walk = id === 'walk';
  const inArcade = id === 'arcade';
  if (lastScene !== id) {
    if (panel.open) panel.close();
    chat(false);
    for (const bubble of bubbles) bubble.hidden = true;
    navigation.enter(now());
    if (id !== 'chime') chime(walk ? [72, 79] : [72, 76, 83]);
  }
  $('#key span').textContent = game.chime?.stage === 'swing' ? 'Revisit' : game.chime ? 'Resume' : 'Follow me';
  $('.party').hidden = $('#clock').hidden = $('#walk').hidden = !walk;
  $('#back').hidden = walk;
  $('#games').hidden = !walk;
  $('#labels').hidden = inArcade;
  $('#snap').hidden = inArcade && (game.scene.kind !== 'sprint' || !game.scene.start || !!game.scene.done);
  if (inArcade || lastScene === 'arcade') {
    $('#back').innerHTML = icon('left') + (inArcade && game.scene.kind ? 'Back to games' : 'Back to island');
  }
  $('#hug').hidden = $('#hands').hidden = !walk;
  if (lastScene === 'walk' && walk && $('#hands').getAttribute('aria-pressed') !== String(game.holding)) {
    notify(game.holding ? 'Holding hands. Either of you can lead.' : 'You can walk separately now.');
  }
  $('#hands').setAttribute('aria-pressed', String(game.holding));
  buttonState('#hands', game.holding ? 'Let go of hands' : 'Hold hands');
  $('#count').textContent = `${game.visited.length}/${Object.keys(places).length}`;
  if (inArcade) {
    updateActivity = arcade($('#activity'), game, profile, who, together, world.photos, send);
  } else if (id === 'chime') {
    updateActivity = adventure($('#activity'), game, profile, who, together, solo, send);
  } else if (!walk || lastScene !== id || force) {
    updateActivity = activity($('#activity'), game, profile, who, world.photos, send);
  }
  lastScene = id;
}

async function personalize() {
  party();
  try {
    await world.memories(profile.photos);
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    notify('A memory could not load. Edit the photos to replace it.');
  }
  if (game?.scene.id === 'photos' || game?.scene.kind === 'pairs') renderGame(true);
}

function enter() {
  if (panel.open) panel.close();
  document.body.className = 'playing';
  $('.brand').hidden = $('#intro').hidden = true;
  $('#snap').hidden = $('#hud').hidden = false;
  $('#messages').replaceChildren();
  const greeting = document.createElement('p');
  greeting.textContent = solo ? 'Solo preview: your companion replies to quick messages.' :
    'Only you two can see these messages while you are connected.';
  $('#messages').append(greeting);
  lastScene = null;
  party();
  clock(now());
  renderGame(true);
}

function receive(packet) {
  switch (packet.t) {
    case 'welcome': {
      offset = packet.time - Date.now();
      const returning = disconnected;
      disconnected = false;
      retryDelay = 450;
      solo = false;
      who = packet.who;
      together = packet.online.every(Boolean);
      address = { id: packet.id, key: packet.key, resume: packet.resume };
      game = packet.game;
      profile = packet.profile;
      if (packet.creating) history.replaceState(null, '', `#home=${address.id}.${address.key}`);
      if (returning) renderGame(true);
      else enter();
      personalize();
      if (packet.creating) invite(profile, address.id, false);
      else if (returning) notify('Back on the island.');
      else if (who === 1 && profile.nicknames?.[1].length && game.scene.id === 'walk') dedication(profile);
      else if (together) notify(`${profile.names[1 - who]} is here with you.`);
      else notify('Explore while you wait. Your person can join at any time.');
      break;
    }
    case 'step':
      if (game.holding) game.people = packet.people;
      else game.people[packet.who] = packet.people[packet.who];
      break;
    case 'flare':
      world.ignite(packet);
      chime(packet.who ? [79, 83] : [76, 84]);
      break;
    case 'frame':
      if (game.scene.id === 'arcade' && game.scene.start === packet.round && !game.scene.done) {
        game.scene.frame = packet.frame;
      }
      break;
    case 'state':
      game = packet.game;
      renderGame();
      break;
    case 'presence': {
      const wasTogether = together;
      game = packet.game;
      together = packet.online.every(Boolean);
      party();
      if (lastScene !== game.scene.id || ['quiz', 'chime', 'arcade'].includes(game.scene.id)) renderGame();
      if (wasTogether === together) break;
      if (panel.open && $('#copy')) invite(profile, address.id, together);
      else notify(together ? `${profile.names[1 - who]} just joined!` : 'Your partner left. You can keep exploring.');
      break;
    }
    case 'profile':
      profile = packet.profile;
      game = packet.game;
      if (panel.open) panel.close();
      personalize();
      if (game.scene.id !== 'photos') renderGame(true);
      notify('Island updated.');
      break;
    case 'deleted':
      clearTimeout(retry);
      socket.onclose = null;
      location.replace(location.pathname);
      break;
    case 'chat':
      message(packet);
      break;
    case 'error':
      if ($('#save')) $('#save').disabled = false;
      if (packet.code === 'creator' && $('#creator-code')) {
        $('#creator-code').hidden = false;
        $('#creator-code input').focus();
      }
      $('#create').disabled = false;
      if (disconnected && packet.code === 'temporary') {
        socket.close();
        break;
      }
      if (!game || solo || disconnected) {
        socket.onclose = null;
        socket.close();
      }
      notify(packet.message);
      break;
  }
}

function connect(request) {
  clearTimeout(retry);
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/live`);
  socket = ws;
  ws.onopen = () => ws.send(JSON.stringify(request));
  ws.onmessage = event => {
    const packet = JSON.parse(event.data);
    if (packet.t !== 'ping') receive(packet);
    else if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'pong' }));
  };
  ws.onclose = () => {
    if (socket !== ws) return;
    if ($('#save')) $('#save').disabled = false;
    $('#create').disabled = false;
    if (!game || solo) {
      notify('Could not reach the island server. Check your connection and try again.');
      return;
    }
    if (!disconnected) notify('Connection lost. Rejoining your island\u2026');
    disconnected = true;
    party();
    retry = setTimeout(() => connect({ t: 'join', ...address }), retryDelay);
    retryDelay = Math.min(10000, retryDelay * 2);
  };
}

const usualReplies = [
  ['Hi!', 'Hi, you!'], ['I love you', 'I love you more!'], ['\u2764\ufe0f', '\u2764\ufe0f'],
  ['Hug me!', 'Come here!'], ['Let’s dance', 'Only with you.'], ['Happy New Year!', 'Here’s to us!']
];
let replies;
function quickChats() {
  const mine = favoriteName(profile, who);
  const nicknames = profile.nicknames?.[1 - who] || [];
  const greetings = nicknames.map((name, i) => i === 0
    ? [`${name} \u2764\ufe0f`, `Hey, ${mine} \u2764\ufe0f`]
    : [`${['Oye', 'Psst', 'Hey'][i - 1]}, ${name}!`, `${mine}! You're trouble \ud83d\ude1c`]);
  replies = new Map([...greetings, ...usualReplies]);
  const quick = $('#quick');
  quick.replaceChildren();
  for (const text of replies.keys()) {
    const button = document.createElement('button');
    button.textContent = text;
    button.onclick = () => { send({ t: 'chat', text }); chat(false); };
    quick.append(button);
  }
}

function send(action) {
  if (!game && action.t === 'flare') {
    receive({ ...action, who: 0, at: now() });
  } else if (solo) {
    const result = play(game, who, action, now(), false, profile.photos.length);
    if (result && result.t !== 'step' && result.t !== 'input') receive(result);
    if (action.t === 'chat' && replies.has(action.text)) {
      setTimeout(() => { if (solo) message({ who: 1, text: replies.get(action.text) }); }, 1100);
    }
  } else if (socket?.readyState === WebSocket.OPEN && !disconnected) {
    socket.send(JSON.stringify(action));
  } else if (action.t !== 'move') {
    if ($('#save')) $('#save').disabled = false;
    notify('Waiting for a connection.');
  }
}

function create() {
  editor(null, (profile, code) => connect({ t: 'create', profile, code }), draft);
}

const actions = {
  create,
  load: () => $('#wish-file').click(),
  close: () => panel.close(),
  join: () => {
    panel.close();
    $('#create').disabled = true;
    connect({ t: 'join', ...address });
  },
  preview: () => {
    solo = true;
    game = newGame();
    profile = { ...(draft || { names: ['Sky', 'Luna'], letter }), midnight: newYear(), photos: [] };
    enter();
    if (draft?.nicknames[1].length && game.scene.id === 'walk') dedication(profile);
  },
  games: () => {
    if (!game) actions.preview();
    send({ t: 'go', id: 'arcade' });
  },
  secret: () => {
    if (game?.chime) return actions.follow();
    chime([67, 74, 79, 83]);
    secretNote(!!game, !!address);
  },
  follow: () => {
    panel.close();
    if (!game) actions.preview();
    send({ t: 'go', id: 'chime' });
  },
  help,
  home: () => show(`<h2>Leave the island?</h2>
    <p>${solo ? 'You can create a private island from the welcome screen.' : 'Keep your current address so you can come back to this island.'}</p>
    <div class="row area"><button class="glass pill" data-do="close">Stay</button>
    <button class="primary pill" data-do="leave">Leave island</button></div>`),
  leave: () => location.assign(location.pathname),
  invite: () => {
    if (solo) return create();
    if (who === 0) return invite(profile, address.id, together);
    show(`<h2>Just you two</h2><p>${escape(profile.names[0])} made this island for you. ${together ? 'You’re both here!' : 'Keep exploring while you wait for them to join.'}</p>
      <button class="primary pill wide area" data-do="help">How to play</button>`);
  },
  edit: () => editor(profile, profile => send({ t: 'edit', profile })),
  remove: () => show(`<h2>Delete this island?</h2><p>Both links will stop working. Your letter, names and photos will be removed from the server. This cannot be undone.</p>
    <div class="error" role="alert"></div><div class="row area"><button class="glass pill" data-do="close">Cancel</button>
    <button class="primary pill" data-do="delete">Delete island</button></div>`),
  delete: () => send({ t: 'delete' }),
  snap: () => { takePhoto = true; },
  sound: async () => {
    try {
      const on = await toggleMusic();
      buttonState('#sound', on ? 'Mute sound' : 'Turn on sound', on ? 'sound' : 'muted');
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
      notify('Your browser blocked sound. Check its audio settings.');
    }
  },
  fullscreen: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof DOMException)) throw error;
      notify('Fullscreen mode is not available in this browser.');
    }
  },
  explore: () => explore(game.visited, game.chime),
  midnight: () => countdown(profile.midnight, now()),
  replay: () => send({ t: 'go', id: 'midnight' }),
  back: () => send({ t: 'go', id: game.scene.id === 'arcade' && game.scene.kind ? 'arcade' : 'walk' }),
  chat: () => chat($('#conversation').hidden),
  hands: () => send({ t: 'hands' }),
  open: () => { chime([72, 79, 83]); send({ t: 'open' }); },
  next: () => send({ t: 'page', by: 1 }),
  prev: () => send({ t: 'page', by: -1 }),
  vote0: () => send({ t: 'vote', value: 0 }),
  vote1: () => send({ t: 'vote', value: 1 }),
  advance: () => send({ t: 'next' })
};

document.addEventListener('click', event => {
  const action = event.target.closest('button')?.dataset.do;
  if (!action) return;
  if (action !== 'chat' && !$('#conversation').hidden) chat(false);
  if (action === 'replay' || action === 'hug' || Object.hasOwn(places, action)) panel.close();
  if (Object.hasOwn(actions, action)) actions[action]();
  else if (action === 'hug' || Object.hasOwn(places, action)) send({ t: 'go', id: action });
  if (panel.open) navigation?.reset();
});
panel.onclick = e => { if (e.target === panel) panel.close(); };
document.addEventListener('fullscreenchange', () => {
  const full = document.fullscreenElement;
  buttonState('#fullscreen', full ? 'Exit fullscreen' : 'Enter fullscreen', full ? 'shrink' : 'expand');
});
$('#fullscreen').hidden = !document.fullscreenEnabled;
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || panel.open || !game) return;
  if (!$('#conversation').hidden) chat(false);
  else if (game.scene.id !== 'walk') actions.back();
  else actions.explore();
});
$('#send').onsubmit = e => {
  e.preventDefault();
  const text = $('#message').value.trim();
  if (!text) return;
  send({ t: 'chat', text });
  $('#message').value = '';
  $('#message').focus();
};

function snapshot() {
  world.snapshot().toBlob(blob => {
    if (!blob) return notify('Could not create the picture.');
    const link = document.createElement('a');
    link.download = 'Midnight-Island-2027.png';
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    chime([84, 86]);
  });
}

let start = 0, last = 0;
function animate(stamp) {
  requestAnimationFrame(animate);
  if (stamp - last < (reduced.matches && !game ? 125 : 15)) return;
  const dt = Math.min((stamp - last) / 1000, 0.094);
  last = stamp;
  if (!start) start = stamp;
  const t = reduced.matches && !game ? 0.35 : (stamp - start) / 1000;
  const time = now();
  if (game) {
    clock(time);
    if (solo && game.scene.id === 'arcade') {
      const update = advanceArcade(game, time, [true, false]);
      if (update?.t === 'state') receive(update);
    }
    if (!disconnected) navigation.walk(game, who, dt, time);
  }
  world.frame(t, dt, game, profile, who, time);
  if (game) {
    if (game.scene.id !== 'arcade') navigation.update(game, who, time);
    updateActivity?.(time, dt, navigation.axis());
  }
  music(game?.scene.id === 'midnight' ? Math.ceil(10 - (time - game.scene.at) / 1000) : -1, world.lastMode);
  if (takePhoto) {
    takePhoto = false;
    snapshot();
  }
}

try {
  world = new World($('#stage'));
  navigation = controls(world, send);
  world.frame(0, 0, null, null, 0, Date.now());
  $('#loading').hidden = true;
  $('#key').hidden = false;
  $('#games').hidden = $('#load-wish').hidden = !!address;
  $('#create').disabled = $('#preview').disabled = false;
  requestAnimationFrame(animate);
} catch (error) {
  $('#loading').textContent = '3D could not start. Enable WebGL 2 and reload in a recent browser.';
  throw error;
}
