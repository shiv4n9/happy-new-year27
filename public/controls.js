import { clamp } from './art.js';
import { places, move, walkable } from './game.js';
import { icon } from './icons.js';
import { $, panel } from './panels.js';

const steering = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'];
const movement = [...steering, 'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'];
const keys = new Set();
const key = (a, b) => Number(keys.has(a) || keys.has(b));
const axis = () => key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
const near = $('#near');
const stick = $('#stick');
const labels = [...document.querySelectorAll('.person')];
const markers = Object.entries(places).map(([id, place]) => {
  const marker = document.createElement('button');
  marker.className = 'marker';
  marker.dataset.do = id;
  marker.innerHTML = `${icon(place.icon)}<span>${place.title}</span>`;
  $('#markers').append(marker);
  return { marker, id, ...place, z: id === 'midnight' ? 1.9 : place.z };
});

function position(element, coords) {
  element.hidden = !coords;
  if (coords) element.style.transform = `translate(${Math.round(coords[0])}px,${Math.round(coords[1])}px)`;
}

export function controls(world, send) {
  const surface = $('#world');
  let drag, destination, lastSent = 0, moving = false, lastHelp = 0;
  let horizontal = 0, vertical = 0;
  function enabled() {
    return world.lastMode === 'walk' && !panel.open && $('#conversation').hidden;
  }
  function reset() {
    keys.clear();
    destination = drag = null;
    horizontal = vertical = 0;
    stick.firstElementChild.style.transform = '';
  }
  window.addEventListener('keydown', e => {
    if (['sprint', 'rally'].includes(world.lastMode) && $('#conversation').hidden && !panel.open &&
      !e.ctrlKey && !e.metaKey && !e.altKey && steering.includes(e.code)) {
      e.preventDefault();
      keys.add(e.code);
      if (world.lastMode === 'sprint' && !e.repeat && axis()) $(`[data-lane="${axis()}"]`)?.click();
      return;
    }
    if (!enabled() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (movement.includes(e.code)) {
      e.preventDefault();
      keys.add(e.code);
    }
    if (e.repeat) return;
    if (e.code === 'KeyE' && !near.hidden) near.click();
    if (e.code === 'KeyM') $('#explore').click();
    if (e.code === 'KeyT') {
      e.preventDefault();
      $('#chat').click();
    }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', reset);
  function joystick(e) {
    const rect = stick.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    const r = Math.max(0.268, Math.hypot(x, y));
    horizontal = x / r;
    vertical = y / r;
    stick.firstElementChild.style.transform = `translate(${horizontal * 28}px,${vertical * 28}px)`;
  }
  stick.onpointerdown = e => {
    stick.setPointerCapture(e.pointerId);
    joystick(e);
  };
  stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) joystick(e); };
  stick.onlostpointercapture = () => {
    horizontal = vertical = 0;
    stick.firstElementChild.style.transform = '';
  };
  surface.onpointerdown = e => {
    if (!enabled()) return;
    drag = { x: e.clientX, y: e.clientY, yaw: world.yaw, height: world.height, moved: false };
    surface.setPointerCapture(e.pointerId);
  };
  surface.onpointermove = e => {
    if (world.lastMode === 'title' && e.pointerType === 'mouse') {
      world.pointer.set(e.clientX / world.w * 2 - 1, e.clientY / world.h * 2 - 1);
    }
    if (!drag || !surface.hasPointerCapture(e.pointerId)) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (Math.hypot(x, y) < 5 && !drag.moved) return;
    drag.moved = true;
    world.yaw = drag.yaw - x * 0.007;
    world.height = clamp(drag.height + y * 0.019, 1.12, 7.6);
  };
  surface.onpointerleave = () => world.pointer.set(0, 0);
  surface.onpointerup = e => {
    const tapped = drag && !drag.moved;
    drag = null;
    if (panel.open || !$('#conversation').hidden) return;
    if (tapped && enabled()) {
      destination = world.ground(e.clientX, e.clientY);
      if (destination) return;
    } else if (!['title', 'swing', 'boat', 'balloon', 'dance', 'hug', 'midnight'].includes(world.lastMode)) return;
    send({ t: 'flare', x: e.clientX / world.w, y: e.clientY / world.h });
  };
  surface.onpointercancel = () => { drag = null; };
  surface.onwheel = e => {
    if (enabled()) world.zoom = clamp(world.zoom + e.deltaY * 0.006, 3.75, 9.4);
  };
  function center(game, who) {
    if (!game.holding) return game.people[who];
    const [a, b] = game.people;
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  }
  function walk(game, who, dt, now) {
    if (game.scene.id !== 'walk') return;
    const { x, z } = center(game, who);
    let dx = 0, dz = 0;
    if (enabled()) {
      const u = horizontal + axis();
      const v = vertical + key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp');
      dx = u * Math.cos(world.yaw) + v * Math.sin(world.yaw);
      dz = v * Math.cos(world.yaw) - u * Math.sin(world.yaw);
      if (Math.hypot(dx, dz) > 0.05) destination = null;
      if (destination) {
        dx = destination.x - x;
        dz = destination.z - z;
        if (Math.hypot(dx, dz) < Math.max(0.15, 4.55 * dt)) destination = null;
      }
    }
    const mag = Math.hypot(dx, dz);
    const go = mag > 0.05;
    if (go) {
      const step = 4.5 * dt / mag;
      let nx = x + dx * step, nz = z + dz * step;
      if (!walkable(nx, nz)) {
        if (walkable(nx, z)) nz = z;
        else if (walkable(x, nz)) nx = x;
        else { nx = x; nz = z; }
        destination = null;
      }
      move(game, who, nx, nz, Math.atan2(dx, dz));
      lastHelp = 0;
    }
    if ((go && now - lastSent > 58) || (moving && !go)) {
      send({ t: 'move', ...center(game, who), a: game.people[who].a });
      lastSent = now;
    }
    moving = go;
  }
  function update(game, who, now) {
    const roaming = game.scene.id === 'walk';
    const points = labels.map((label, i) => {
      const p = world.actors[i].root.position;
      label.lastElementChild.hidden = !roaming;
      return world.project(p.x, p.y + 2.31, p.z);
    });
    if (points.every(Boolean) && (Math.abs(points[0][1] - points[1][1]) < 27 || labels.some(label => !label.firstElementChild.hidden))) {
      const gap = (labels[0].offsetWidth + labels[1].offsetWidth) / 2 + 10;
      if (Math.abs(points[0][0] - points[1][0]) < gap) {
        const left = points[0][0] < points[1][0] ? 0 : 1;
        const x = clamp((points[0][0] + points[1][0] - gap) / 2,
          labels[left].offsetWidth / 2 + 4, world.w - labels[1 - left].offsetWidth / 2 - gap - 4);
        points[left][0] = x;
        points[1 - left][0] = x + gap;
      }
    }
    labels.forEach((label, i) => position(label, points[i]));
    if (!roaming) return;
    const me = center(game, who);
    let nearest, distance = 2.67;
    for (const { marker, id, x, z } of markers) {
      const d = Math.hypot(me.x - x, me.z - z);
      if (d < distance) {
        nearest = id;
        distance = d;
      }
      const point = d < 16 && d > 2.65 && world.project(x, id === 'midnight' ? 4.31 : 2.62, z);
      const visible = point && point[0] > 22 && point[0] < world.w - 22 && point[1] > 95 && point[1] < world.h - 116;
      position(marker, visible && point);
    }
    near.hidden = !nearest;
    if (nearest && near.dataset.do !== nearest) {
      near.dataset.do = nearest;
      near.innerHTML = `${icon(places[nearest].icon)}${places[nearest].title}<kbd class="keyboard">E</kbd>`;
    }
    $('#hint').hidden = !!nearest || now - lastHelp > 10700;
  }
  return {
    walk, update, reset, axis,
    enter(now) {
      reset();
      moving = false;
      lastHelp = now;
      world.yaw = 0;
      world.height = 3.13;
      world.zoom = 6.71;
    }
  };
}
