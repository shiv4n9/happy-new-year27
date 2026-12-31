import { favoriteName, letter, newYear, places, wishFrom } from './game.js';
import { icon, wingedKey } from './icons.js';
import { escape } from './activities.js';
import { canvas } from './art.js';

export const $ = selector => document.querySelector(selector);
export const panel = $('#panel');
const content = $('#content');

export function show(markup, style = '') {
  panel.className = style;
  content.innerHTML = markup;
  content.scrollTop = 0;
  if (!panel.open) panel.showModal();
}

let toastTimer;
export function notify(message) {
  const error = panel.open && panel.querySelector('.error');
  if (error) {
    error.textContent = message;
    error.scrollIntoView({ block: 'nearest' });
    return;
  }
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3850);
}

async function compress(file) {
  const image = await createImageBitmap(file);
  const size = Math.min(image.width, image.height);
  const side = Math.min(760, size);
  const tile = canvas(side, side, ctx => {
    ctx.fillStyle = '#fff7ea';
    ctx.fillRect(0, 0, side, side);
    ctx.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, side, side);
  });
  image.close();
  const url = tile.toDataURL('image/jpeg', 0.83);
  return url.length < 500000 ? url : tile.toDataURL('image/jpeg', 0.61);
}

export function editor(profile, save, draft = profile) {
  const photos = profile ? structuredClone(profile.photos) : [];
  show(`<h2>${profile ? 'Edit your island' : 'Make it yours'}</h2>
    <p>Two names, a letter, and a little midnight magic.</p>
    <form id="setup">
      <div class="name-fields">
        <label><span class="badge">Your name</span><input name="from" maxlength="22" placeholder="You" autocomplete="off" required></label>
        <label><span class="badge">Their name</span><input name="to" maxlength="22" placeholder="Your person" autocomplete="off" required></label>
      </div>
      <details>
        <summary>${icon('mail')}Personalize the letter${icon('next')}</summary>
        <textarea name="letter" aria-label="New Year letter" maxlength="1200"></textarea>
        <p class="fine">We&rsquo;ll add the greeting and signature for you.</p>
      </details>
      <details class="nicknames">
        <summary>${icon('heart')}Our nicknames${icon('next')}</summary>
        <p class="fine">Up to four each, separated by commas. The first goes in the letter and fireworks. The rest are just for chat.</p>
        <label>They call you<input name="mine" autocomplete="off" placeholder="Your nickname"></label>
        <label>You call them<input name="theirs" autocomplete="off" placeholder="Their nicknames"></label>
      </details>
      <div id="memories"></div>
      <input id="files" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>
      <button class="upload" type="button" id="upload">${icon('photo')}Add photos <span>(optional)</span></button>
      <p class="fine">Up to six square photos, or keep the illustrated memories. Your island is saved on this server. Only share the invite with your person.</p>
      <label id="creator-code" hidden>Creator code<input type="password" name="creatorCode" autocomplete="off"></label>
      <div class="error" role="alert"></div>
      <button class="primary pill wide" id="save">${profile ? 'Save changes' : 'Create private island'}${icon('arrow')}</button>
      ${profile ? '<button type="button" class="delete" data-do="remove">Delete island</button>' : ''}
    </form>`);
  const form = $('#setup');
  const upload = $('#upload');
  const files = $('#files');
  const submit = $('#save');
  const list = $('#memories');
  form.elements.from.value = draft?.names[0] || '';
  form.elements.to.value = draft?.names[1] || '';
  form.elements.letter.value = draft?.letter || letter;
  form.elements.mine.value = draft?.nicknames?.[0].join(', ') || '';
  form.elements.theirs.value = draft?.nicknames?.[1].join(', ') || '';
  function thumbnails() {
    list.replaceChildren();
    photos.forEach((photo, i) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `<img alt="Photo ${i + 1}"><input placeholder="Add a caption" aria-label="Caption ${i + 1}" maxlength="80">
        <button type="button" class="plain" aria-label="Remove photo ${i + 1}">${icon('close')}</button>`;
      row.querySelector('img').src = photo.url;
      const input = row.querySelector('input');
      input.value = photo.caption;
      input.oninput = () => { photo.caption = input.value; };
      row.querySelector('button').onclick = () => { photos.splice(i, 1); thumbnails(); };
      list.append(row);
    });
    upload.hidden = photos.length === 6;
    upload.querySelector('span').textContent = photos.length ? `(${photos.length}/6)` : '(optional)';
  }
  thumbnails();
  upload.onclick = () => files.click();
  files.onchange = async () => {
    const selected = Array.from(files.files);
    files.value = '';
    if (selected.length + photos.length > 6) return notify('Choose at most six photos in total.');
    submit.disabled = upload.disabled = true;
    form.querySelector('.error').textContent = '';
    try {
      for (const file of selected) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return notify('Please choose JPG, PNG or WebP images.');
        const url = await compress(file);
        if (url.length >= 500000) return notify('This photo is too detailed. Try a smaller copy.');
        photos.push({ url, caption: '' });
      }
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
      notify('A photo could not be read. Try saving it as a JPG.');
    } finally {
      thumbnails();
      submit.disabled = upload.disabled = false;
    }
  };
  form.onsubmit = e => {
    e.preventDefault();
    const names = [form.elements.from.value.trim(), form.elements.to.value.trim()];
    if (!names.every(Boolean)) return notify('Enter both names to create an invitation.');
    const note = form.elements.letter.value.trim();
    if (!note) return notify('Add a few words for your letter.');
    const nicknames = [form.elements.mine, form.elements.theirs].map(field =>
      field.value.split(',').map(n => n.trim()).filter(Boolean));
    const wish = wishFrom({ names, nicknames, letter: note });
    if (!wish) {
      form.querySelector('.nicknames').open = true;
      return notify('Use up to four nicknames each, no more than 22 characters per nickname.');
    }
    submit.disabled = true;
    const code = form.elements.creatorCode.value;
    form.elements.creatorCode.value = '';
    save({ ...wish, photos, midnight: profile?.midnight || newYear() }, code);
  };
}

export function dedication(profile) {
  const to = escape(favoriteName(profile, 1));
  const from = escape(favoriteName(profile, 0));
  show(`<div class="chapter">For ${escape(profile.names[1])}</div>
    <h2>Hey, <em>${to}</em></h2>
    <p>There&rsquo;s a letter waiting for you at the end of the pier. Look for the little gold heart.</p>
    <p class="signed">With love, ${from} &hearts;</p>
    <button class="primary pill wide" data-do="pier">${icon('mail')}Take me to the pier</button>
    <button class="for-two" data-do="close">Explore first</button>`, 'dedication');
}

export function invite(profile, id, online) {
  const href = `${location.origin}${location.pathname}#join=${id}`;
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  show(`<div class="heading-icon">${icon('invite')}</div>
    <h2>${online ? 'Together at last' : 'Your island is ready'}</h2>
    <p>${online ? `${escape(profile.names[1])} is here with you.` : `Send this private invite to ${escape(profile.names[1])}. You can explore together as soon as they join.`}</p>
    <div class="copy-box"><input readonly aria-label="Private invite" value="${escape(href)}">
      <button id="copy" class="primary pill">${icon('copy')}Copy invite link</button></div>
    <p class="fine">${local ? 'This is a local preview. The link works in a second tab on this computer. For two devices, open the site on a shared host first. ' : ''}Keep your own address private. Bookmark it to return as the creator.</p>
    <div class="error" role="alert"></div>
    <div class="row area"><button data-do="edit" class="pill glass">${icon('pen')}Edit</button>
    <button class="pill glass" data-do="close">Explore now ${icon('arrow')}</button></div>`);
  const field = $('.copy-box input');
  field.onclick = () => field.select();
  $('#copy').onclick = async e => {
    const button = e.currentTarget;
    field.select();
    try {
      if (!navigator.clipboard) throw new DOMException('Clipboard unavailable');
      await navigator.clipboard.writeText(href);
      button.innerHTML = `${icon('check')}Invite copied`;
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
      notify('Select and copy the invite address above.');
    }
  };
}

export function secretNote(playing, invited) {
  show(`<div class="seal-art">${wingedKey}</div>
    <div class="chapter">Postmarked &middot; 31 Dec 2027</div>
    <h2>The 13th chime</h2>
    <p class="note-body">Of all the minutes we spent together this year, I kept one just for us. I hid it between the last second of 2026 and the first of 2027.</p>
    <p class="note-sign">Three locks. One little key.<br>With love, our future selves</p>
    <button class="primary wide pill area" data-do="${playing || !invited ? 'follow' : 'join'}">
      ${icon('key')}${playing ? 'Follow the key' : invited ? 'Join the island' : 'Try the mystery solo'}${icon('arrow')}
    </button>
    ${!playing && !invited ? '<button class="for-two" data-do="create">Create an island for two instead</button>' : ''}`, 'mystery-note');
}

export function explore(visited, quest) {
  show(`<h2>Explore the island</h2>
    <p>Pick a place to take both of you there.</p>
    <div class="stops">${Object.entries(places).map(([id, place]) =>
      `<button class="stop" data-do="${id}"><span class="icon">${icon(place.icon)}</span>
        <span>${place.title}<small>${place.hint}</small></span>${visited.includes(id) ? icon('check') : ''}</button>`
    ).join('')}</div>
    <button class="secret-route" data-do="secret">${icon('key')}
      ${quest?.stage === 'swing' ? 'Return to our secret minute' : quest ? 'Continue the 13th chime' : 'A key with no door…'}${icon('next')}</button>
    <p class="fine">${visited.length} of ${Object.keys(places).length} places visited &nbsp;&middot;&nbsp; Revisit any time.</p>`, 'map');
}

export function clockText(ms) {
  if (ms <= 0) return 'Happy 2027';
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
}

export function countdown(midnight, now) {
  const future = midnight > now;
  const time = new Date(midnight).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  show(`<div class="heading-icon">${icon('spark')}</div><h2>A wish at midnight</h2>
    <div class="countdown">${clockText(midnight - now)}</div>
    <p>${future ? `We'll start the fireworks countdown together ten seconds before the creator's midnight (${time} your time). Or celebrate right now.` : 'The new year is here. Take a moment to count down together, as many times as you like.'}</p>
    <button class="primary wide pill area" data-do="replay">${icon('spark')}Celebrate now</button>`);
}

export function help() {
  const items = [
    ['invite', 'Bring someone special.', 'Create an island and send just the private invite link. The second spot is theirs.'],
    ['compass', 'Take a walk.', 'Use WASD, the arrow keys or the touch joystick. Drag to look around. Tap a path to walk there, or use Explore to jump to a shared activity.'],
    ['hands', 'Stay close.', 'Tap the hands to walk together or let go. Tap the heart for a hug or the speech bubble for live chat.'],
    ['gamepad', 'Visit the arcade.', 'Race speedboats, play a paddle duel or match your photos. Ready up together, or play against the computer when alone.'],
    ['key', 'Follow the winged key.', 'There are three locks to solve together or solo. You can leave and come back during your visit. Tap the sky to launch a firework, or tap twice for a heart.'],
    ['spark', 'Meet at midnight.', 'The clock counts down to 2027 in the creator’s time zone. Tap it to start early. Save a photo with the camera.']
  ];
  show(`<h2>How to play</h2><div class="guide">${items.map(([key, heading, detail]) =>
    `<div class="row"><span class="icon">${icon(key)}</span><p><strong>${heading}</strong> ${detail}</p></div>`
  ).join('')}</div><button data-do="close" class="pill primary wide area">Got it ${icon('check')}</button>`);
}
