import { charms, fireflyCount, noteMs, wishLimit } from './game.js';
import { escape } from './activities.js';
import { icon, wingedKey } from './icons.js';
import { chime } from './music.js';

const glyphs = {
  Moon: '<path d="M38 5a28 28 0 1 0 21 39A25 25 0 0 1 38 5Z"/><path d="m48 10 2 8 8 2-8 2-2 8-2-8-8-2 8-2Z"/>',
  Lantern: '<path d="M23 10V8a9 7 0 0 1 18 0v2h-3V8a6 4 0 0 0-12 0v2ZM18 12h28v5H18Zm0 34h28v5H18Zm12 7h4v9h-4Z"/><rect x="12" y="19" width="40" height="25" rx="10"/><path d="m32 21 3 8 7 2-7 2-3 8-3-8-7-2 7-2Z" fill="#c05b48"/>',
  Comet: '<path d="m4 38 17-4 7-17 4 17 17 6-18 4-7 17-4-17ZM35 24 59 3 39 28Zm10 6L62 18 49 33Zm-21-15L39 2 27 18Z"/>',
  Star: '<path d="M32 3 41 22 62 25 47 40 50 61 32 51 14 61 17 40 2 25 23 22Z"/>',
  Heart: '<path d="M32 57 8 33C-9 14 16-7 32 12 48-7 73 14 56 33Z"/>',
  Sun: '<circle cx="32" cy="32" r="17"/><path d="M32 1v8m0 46v8M1 32h8m46 0h8M10 10l6 6m32 32 6 6M10 54l6-6m32-32 6-6" stroke="currentColor" stroke-width="4"/>'
};

function glyph(name) {
  return `<svg class="glyph" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">${glyphs[name]}</svg>`;
}

const firefly = `<svg viewBox="0 0 80 80" aria-hidden="true">
  <path d="M36 31Q18 10 7 20Q4 33 36 38M44 31Q62 10 73 20Q76 33 44 38" fill="#fffde5"/>
  <path d="M33 38C4 31 12 57 33 43M47 38C76 31 68 57 47 43" fill="currentColor"/>
  <path d="M40 31Q39 16 31 16M40 31Q41 16 49 16" stroke-width="2" stroke="#ffdaa0" fill="none"/>
  <ellipse cx="40" cy="43" rx="9" ry="14" fill="#fffad2"/>
  <circle cx="40" cy="32" r="8" fill="#653469" stroke="currentColor" stroke-width="2"/>
  <circle cx="37" cy="31" r="1.6" fill="white"/><circle cx="43" cy="31" r="1.6" fill="white"/>
</svg>`;
const flight = [[14, 23], [44, 16], [76, 27], [86, 75], [54, 71], [23, 79]];
const bells = ['Moon', 'Heart', 'Sun', 'Star'];
const pitches = [72, 76, 79, 83];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function heading(number, title, text) {
  return `<div class="chapter">Lock ${number} of III</div><h2>${title}</h2><p class="clue" role="status">${text}</p>`;
}

function riddle(el, quest, act, entering) {
  if (entering) {
    el.innerHTML = `<div class="puzzle">
      ${heading('I', 'Who am I?', charms[quest.answer].clue)}
      <div class="charms">${charms.map(({ name }) =>
        `<button class="charm"><i class="spark"></i>${glyph(name)}<span>${name}</span></button>`).join('')}</div>
      <p class="whisper" role="status"></p>
    </div>`;
  }
  el.querySelectorAll('.charm').forEach((button, i) => {
    button.disabled = quest.misses.includes(i);
    button.onclick = () => act('answer', i);
  });
  el.querySelector('.whisper').textContent = quest.misses.length ? 'That charm went quiet. Try another.' : 'Choose a charm';
}

function chase(el, quest, act, entering, start) {
  if (entering) {
    el.innerHTML = `<div class="chase-title">
      ${heading('II', 'Catch the fireflies', 'Tap the little lights before they drift away.')}
      <div class="catch-score"><span></span><time></time></div></div>
      <div class="fly-field">${flight.map((_, i) =>
        `<button class="firefly" aria-label="Catch firefly ${i + 1}">${firefly}</button>`).join('')}</div>`;
  }
  const flies = [...el.querySelectorAll('.firefly')];
  flies.forEach((fly, i) => {
    if (quest.caught.includes(i) && !fly.disabled) {
      fly.disabled = true;
      if (!entering) chime([72 + quest.caught.length * 2]);
    }
    fly.onpointerdown = e => fly.setPointerCapture(e.pointerId);
    fly.onclick = () => act('catch', i);
  });
  el.querySelector('.catch-score span').textContent = `${quest.caught.length} / ${fireflyCount}`;
  const timer = el.querySelector('time');
  return now => {
    const t = reduced.matches ? 0 : (now - start) / 1000;
    flies.forEach((fly, i) => {
      if (fly.disabled && fly.style.left) return;
      const [x, y] = flight[i];
      const a = t * (0.88 + i * 0.126) + i * 2.5;
      fly.style.left = `${x + 7 * Math.sin(a)}%`;
      fly.style.top = `${y + 13 * Math.sin(a * 1.52)}%`;
    });
    if (quest.caught.length) timer.textContent = `${((now - quest.firstCatch) / 1000).toFixed(1)}s`;
  };
}

function echo(el, quest, act, entering) {
  const { notes, step, listenAt, mistakes } = quest;
  if (entering) {
    el.innerHTML = `<div class="puzzle">
      ${heading('III', 'Echo the lanterns', '')}
      <div class="bells">${bells.map((name, i) => `<button class="bell" aria-label="Play ${i + 1}: ${name}">
        <span class="paper-light">${glyph(name)}</span><span>${i + 1} &middot; ${name}</span></button>`).join('')}</div>
      <div class="echo-progress" aria-label="Melody progress"></div>
      <div class="echo-tools">
        <button class="glass pill" id="listen">${icon('undo')}Replay melody</button>
        <button class="glass pill" id="show-notes" aria-pressed="false">${icon('help')}Hint</button>
      </div></div>`;
  }
  const status = el.querySelector('.clue');
  const lanterns = [...el.querySelectorAll('.bell')];
  const replay = el.querySelector('#listen');
  const hint = el.querySelector('#show-notes');
  const progress = el.querySelector('.echo-progress');
  function drawProgress() {
    const help = hint.getAttribute('aria-pressed') === 'true';
    progress.innerHTML = notes.map((note, i) =>
      `<span class="${i < step ? 'played' : ''}">${help || i < step ? note + 1 : '&middot;'}</span>`).join('');
  }
  drawProgress();
  hint.onclick = () => {
    hint.setAttribute('aria-pressed', String(hint.getAttribute('aria-pressed') !== 'true'));
    drawProgress();
  };
  replay.onclick = () => act('listen');
  lanterns.forEach((lamp, i) => { lamp.onclick = () => act('note', i, step); });
  if (step && !entering) chime([pitches[notes[step - 1]]]);
  let previous;
  return now => {
    const beat = Math.max(-1, Math.min(notes.length, Math.floor((now - listenAt) / noteMs)));
    if (beat === previous) return;
    previous = beat;
    const listening = beat < notes.length;
    replay.disabled = listening;
    lanterns.forEach((lamp, i) => {
      lamp.disabled = listening;
      lamp.classList.toggle('lit', notes[beat] === i);
    });
    if (beat < 0) {
      status.textContent = mistakes ? 'Almost! Watch once more…' : `Six lights in ${(quest.catchTime / 1000).toFixed(1)}s. Watch closely…`;
    } else if (listening) {
      chime([pitches[notes[beat]]]);
      status.textContent = `${beat + 1} of ${notes.length}  ·  ${bells[notes[beat]]}`;
    } else {
      status.textContent = step ? 'Keep going…' : 'Your turn. Tap the lanterns in the same order.';
    }
  };
}

const ideas = [
  'One whole day without checking the time.',
  'A balcony, two cups of tea, and the first rain of the year.',
  'Dancing badly in a city neither of us has been to.',
  'Let’s take a photo in the same spot every month.'
];

function wishing(el, quest, act, names, who, together, solo) {
  const partner = names[1 - who];
  if (quest.sealedBy === who) {
    const waiting = solo ? 'The island has tucked a wish beside yours.' :
      `Waiting for ${partner} to seal a wish.${together ? '' : ' Or let the island write the other one.'}`;
    el.innerHTML = `<div class="puzzle wish-page">
      ${wingedKey}<h2>Yours is sealed.</h2><p class="clue" role="status">${waiting}</p>
      ${together ? '' : `<button class="pill primary area" id="island-wish">${icon('spark')}${solo ? 'Open both wishes' : 'Let the island answer'}</button>`}
    </div>`;
    if (!together) el.querySelector('#island-wish').onclick = () => act('island');
    return;
  }
  const status = quest.sealedBy === null ? 'Both wishes stay hidden until the second one is sealed.' :
    `${partner} has sealed a wish. Yours will open both.`;
  if (el.querySelector('#wish-line')) {
    el.querySelector('.fine').innerHTML = status;
    return;
  }
  el.innerHTML = `<form class="puzzle wish-page">
    <div class="chapter">The 13th chime</div><h2>One extra minute.</h2>
    <label class="clue" for="wish-line">What do you wish for the two of you in 2027?</label>
    <input id="wish-line" placeholder="A sunrise from a sleeper train…" maxlength="${wishLimit}" required autocomplete="off">
    <div class="row"><button type="button" id="idea">${icon('spark')}Give me an idea</button>
      <button class="pill primary">${icon('mail')}Seal my wish</button></div>
    <p class="fine" role="status">${status}</p>
  </form>`;
  const input = el.querySelector('#wish-line');
  input.oninput = () => input.setCustomValidity('');
  let index = Math.floor(Math.random() * ideas.length);
  el.querySelector('#idea').onclick = () => {
    input.value = ideas[index++ % ideas.length];
    input.setCustomValidity('');
  };
  el.querySelector('form').onsubmit = e => {
    e.preventDefault();
    if (!input.value.trim()) {
      input.setCustomValidity('Add a wish first.');
      input.reportValidity();
    } else act('seal', input.value.trim());
  };
}

export function adventure(el, game, profile, who, together, solo, send) {
  const quest = game.chime;
  const style = `chime ${quest.stage}`;
  const entering = el.className !== style;
  if (entering) {
    el.className = style;
    chime(quest.stage === 'swing' ? [60, 67, 72, 76, 79, 84, 88] : [76, 79, 83]);
  }
  const act = (kind, value, step) => send({ t: 'chime', kind, value, step });
  switch (quest.stage) {
    case 'riddle': return riddle(el, quest, act, entering);
    case 'flies': return chase(el, quest, act, entering, game.scene.at);
    case 'echo': return echo(el, quest, act, entering);
    case 'wish': return wishing(el, quest, act, profile.names.map(escape), who, together, solo);
    case 'swing':
      if (entering) {
        el.innerHTML = `<div class="swing-action">
          <span class="spoken" role="status"></span>
          <span>Tap the sky for fireworks</span>
          <button class="pill glass">${icon('spark')}Swing higher</button></div>`;
        el.querySelector('button').onclick = () => act('push');
      } else chime([79, 83, 86]);
      el.querySelector('.spoken').textContent = quest.wishes.map((wish, i) =>
        `${quest.island && i !== quest.sealedBy ? 'The island' : profile.names[i]}: ${wish}`).join(' ');
      break;
  }
}
