import { clamp, tau } from './art.js';
import { favoriteName, places, prompts, questions } from './game.js';
import { icon } from './icons.js';
import { heartPoint, trace } from './sky.js';

export const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function drawing(surface, send) {
  const ctx = surface.getContext('2d');
  const lines = [];
  let active;
  function render() {
    ctx.clearRect(0, 0, surface.width, surface.height);
    trace(ctx, lines, 0, 0, surface.width, surface.height);
    document.querySelector('#light').disabled = !lines.length;
  }
  function point(event) {
    const rect = surface.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width);
    const y = clamp((event.clientY - rect.top) / rect.height);
    if (active.length >= 1200) return;
    active.push(+x.toFixed(4), +y.toFixed(4));
    render();
  }
  surface.onpointerdown = e => {
    if (active || lines.length === 40) return;
    surface.setPointerCapture(e.pointerId);
    active = [];
    lines.push(active);
    point(e);
  };
  surface.onpointermove = e => {
    if (surface.hasPointerCapture(e.pointerId) && active) point(e);
  };
  surface.onlostpointercapture = () => {
    if (active?.length === 2) lines.pop();
    active = null;
    render();
  };
  document.querySelector('#undo').onclick = () => { lines.pop(); render(); };
  document.querySelector('#preset').onclick = () => {
    const heart = [];
    for (let i = 0; i <= 140; i++) {
      const [x, y] = heartPoint(i * tau / 140);
      heart.push(0.5 + 0.286 * x, 0.47 + 0.436 * y);
    }
    lines.splice(0, lines.length, heart);
    render();
  };
  document.querySelector('#light').onclick = () => send({ t: 'draw', lines });
}

export function activity(element, game, profile, who, photos, send) {
  const { id, index, votes, matches, opened, lines } = game.scene;
  const names = profile.names.map(escape);
  element.innerHTML = '';
  element.className = '';
  if (id === 'walk') return;
  const button = (name, label, style = 'primary') => `<button class="pill ${style}" data-do="${name}">${label}</button>`;
  const center = contents => {
    element.className = 'dim';
    element.innerHTML = `<div class="center">${contents}</div>`;
  };
  const card = contents => { element.innerHTML = `<div class="glass moment">${contents}</div>`; };
  if (id === 'photos') {
    const photo = photos[index];
    if (!photo) {
      center('<span>Loading memories&hellip;</span>');
      return;
    }
    center(`<figure class="polaroid"><img alt="Memory ${index + 1}"><figcaption>${escape(photo.caption)}</figcaption></figure>
      <div class="pages">
        <button data-do="prev" class="glass round" aria-label="Previous memory">${icon('prev')}</button>
        ${index + 1} / ${photos.length}
        <button data-do="next" class="glass round" aria-label="Next memory">${icon('next')}</button>
      </div>`);
    element.querySelector('img').src = photo.image.src || photo.image.toDataURL();
  } else if (id === 'pier') {
    if (!opened) {
      center(`<button class="envelope" data-do="open" aria-label="Open letter">
        <span class="wax">${icon('heartFill')}</span><b>For ${names[1]}</b></button>
        <span>Tap the seal to open</span>`);
    } else {
      const words = profile.letter.split(/(\s+)/);
      const greeting = escape(favoriteName(profile, 1));
      const signature = profile.nicknames?.[0].length ? `Your ${escape(favoriteName(profile, 0))}` : names[0];
      center(`<article class="paper" tabindex="0"><strong>Dear ${greeting},</strong>${words.map(word => `<span>${escape(word)}</span>`).join('')}<strong>${signature} &hearts;</strong></article>
        <button data-do="reveal">Show full letter ${icon('next')}</button>
        <button class="pill primary" data-do="dance" hidden>${icon('music')}Dance with me</button>`);
      const spans = element.querySelectorAll('.paper span, .paper strong:last-child');
      const full = element.querySelector('[data-do="reveal"]');
      const dance = element.querySelector('[data-do="dance"]');
      const page = element.querySelector('.paper');
      spans[spans.length - 1].style.visibility = 'hidden';
      let visible = 0;
      function show(n) {
        while (visible < n && visible < spans.length) spans[visible++].style.visibility = 'visible';
        if (visible === spans.length && !full.hidden) {
          full.hidden = true;
          if (profile.nicknames?.[1].length) dance.hidden = false;
        }
      }
      full.onclick = page.onclick = () => show(spans.length);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) show(spans.length);
      return now => show((now - opened) / 55);
    }
  } else if (id === 'quiz') {
    const { deck } = game.scene;
    if (index === deck.length) {
      card(`<h3>${matches} out of ${deck.length} matches!</h3><div class="tools">${button('quiz', 'Play again')}${button('secret', icon('key') + 'A secret', 'glass')}</div>`);
    } else {
      const intro = `<div class="sub">You or me? &nbsp;&middot;&nbsp; ${index + 1} / ${deck.length}</div><h3>${questions[deck[index]]}</h3>`;
      if (!votes.includes(null)) {
        const result = votes[0] === votes[1] ? `You both picked ${names[votes[0]]}!` :
          `You picked ${names[votes[who]]}. ${names[1 - who]} picked ${names[votes[1 - who]]}.`;
        card(`${intro}<div class="sub">${result}</div>${button('advance', index + 1 === deck.length ? 'See results' : 'Next question')}`);
      } else if (votes[who] !== null) {
        card(`${intro}<div class="sub">Waiting for ${names[1 - who]}&hellip;</div>`);
      } else {
        card(`${intro}<div class="tools">${names.map((name, i) => button('vote' + i, `<span>${name}</span>`, 'answer')).join('')}</div>`);
      }
    }
  } else if (id === 'fire') {
    card(`<div class="sub">Fireside questions &nbsp;&middot;&nbsp; ${index + 1} / ${prompts.length}</div>
      <h3>${prompts[index]}</h3>${button('next', 'Next question ' + icon('arrow'), 'glass')}`);
  } else if (id === 'sky' && !lines) {
    center(`<div class="draw-panel">
      <h3>Draw a wish in the stars</h3><canvas id="draw" width="1000" height="610" aria-label="Draw your wish"></canvas>
      <div class="tools">
        <button class="round glass" id="undo" aria-label="Undo" title="Undo">${icon('undo')}</button>
        <button class="round glass" id="preset" aria-label="Draw a heart" title="Draw a heart">${icon('heart')}</button>
        <button class="pill primary" id="light" disabled>${icon('spark')}Light up the sky</button>
      </div></div>`);
    drawing(element.querySelector('canvas'), send);
  } else if (id === 'midnight' || id === 'sky') {
    element.innerHTML = `<div class="again" hidden>${button(id === 'sky' ? 'sky' : 'replay', icon('undo') + (id === 'sky' ? 'Draw again' : 'Replay'), 'glass')}</div>`;
    const again = element.firstElementChild;
    return now => { again.hidden = now - game.scene.at < (id === 'sky' ? 2400 : 11400); };
  } else {
    const hint = id === 'dance' ? 'Tap to twirl' : 'Tap the sky for fireworks';
    element.innerHTML = `<span class="caption glass">${id === 'hug' ? 'A hug for you' : `${places[id].title} &middot; ${hint}`}</span>`;
  }
}
