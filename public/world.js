import * as T from 'three';
import { bake, canvas, clamp, cylinder, gem, glow, group, heart, ring, smooth, spot, texture } from './art.js';
import { character } from './characters.js';
import { buildings, fireflyCount } from './game.js';
import { island } from './island.js';
import { balloon, boat, moonSwing } from './rides.js';
import { speedway } from './sprint.js';
import { burst, foreground, postcards, skyPainter, wishSky } from './sky.js';

const vec = (x, y, z) => new T.Vector3(x, y, z);
const floor = new T.Plane(vec(0, 1, 0), 0);
const pi = Math.PI;

function danceLight(scene, color) {
  const disc = group(scene);
  spot(disc, 0, 0.028, 0, 2.84, 2.84, color, 0.99, true);
  ring(disc, color, 0, 0.034, 0, 0.811, 0.026, false).rotation.x = pi / 2;
  const beam = new T.MeshBasicMaterial({
    color, transparent: true, opacity: 0.135, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide
  });
  cylinder(disc, beam, 0, 1.64, 0, 1.063, 0.817, 3.27, 34);
  glow(disc, 0, 0.35, 0, 2.4, color, 0.47);
  return bake(disc);
}

export class World {
  constructor(element) {
    this.renderer = new T.WebGLRenderer({ canvas: element.querySelector('#world'), antialias: true, alpha: true });
    this.back = element.querySelector('#sky').getContext('2d');
    this.front = element.querySelector('#effects').getContext('2d');
    this.paintSky = skyPainter(this.back);
    this.camera = new T.PerspectiveCamera(45, 1, 0.06, 1100);
    this.scene = new T.Scene();
    this.scene.fog = new T.FogExp2('#6a4991', 0.0125);
    this.scene.add(new T.HemisphereLight('#fff1ec', '#e590cb', 1.97));
    const sun = new T.DirectionalLight('#ffdb9c', 2.41);
    sun.position.set(-9, 10, 7);
    const rim = new T.DirectionalLight('#afc7ff', 2.29);
    rim.position.set(6, 5, -8);
    this.scene.add(sun, rim);
    this.land = island(this.scene);
    this.balloon = balloon(this.scene);
    this.boat = boat(this.scene);
    this.swing = moonSwing(this.scene);
    this.flares = [];
    this.fireflies = Array.from({ length: fireflyCount }, (_, i) => {
      const fly = group(this.scene);
      const color = ['#ffcf69', '#68fff1', '#ff8fc7'][i % 3];
      gem(fly, '#fffadc', 0, 0, 0, 0.028, 0.04, 0.028, false);
      glow(fly, 0, 0, 0, 0.76, color, 1.54);
      return bake(fly);
    });
    this.pointer = new T.Vector2();
    this.drift = new T.Vector2();
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.actors = [character(this.scene, 0), character(this.scene, 1)];
    this.discs = [danceLight(this.scene, '#53cfff'), danceLight(this.scene, '#ff58ac')];
    this.love = group(this.scene);
    heart(this.love, '#ff628b', 0, 0, 0, 0.351);
    glow(this.love, 0, 0, 0, 1.491, '#ff376e', 1.175);
    bake(this.love);
    this.photos = postcards();
    this.fillFrames();
    this.yaw = 0;
    this.height = 3.13;
    this.zoom = 6.71;
    this.waving = [0, 0];
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = this.w = window.innerWidth;
    const h = this.h = window.innerHeight;
    this.compact = w / h < 1.055;
    const ratio = Math.min(1.72, window.devicePixelRatio, Math.sqrt(2850000 / (w * h)));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    for (const ctx of [this.back, this.front]) {
      ctx.canvas.width = w * ratio;
      ctx.canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
  }

  fillFrames() {
    this.land.decorate(this.photos);
    this.land.frames.forEach((frame, i) => {
      frame.material.map.dispose();
      frame.material.map = texture(this.photos[i % this.photos.length].image);
    });
  }

  async memories(photos) {
    const list = await Promise.all(photos.map(async photo => {
      const image = new Image();
      image.src = photo.url;
      await image.decode();
      return { image, caption: photo.caption };
    }));
    this.photos = list.length ? list : postcards();
    this.fillFrames();
  }

  project(x, y, z) {
    const point = vec(x, y, z).project(this.camera);
    if (point.z < -1 || point.z > 1 || Math.abs(point.x) > 1.04 || Math.abs(point.y) > 1.08) return null;
    return [(point.x + 1) * this.w / 2, (1 - point.y) * this.h / 2];
  }

  ground(x, y) {
    const ray = new T.Raycaster();
    ray.setFromCamera({ x: 2 * x / this.w - 1, y: 1 - 2 * y / this.h }, this.camera);
    return ray.ray.intersectPlane(floor, new T.Vector3());
  }

  ignite({ x, y, at, who }) {
    const previous = this.flares.at(-1);
    const heart = previous && at - previous.at < 960;
    if (this.lastMode === 'dance' && (!this.twirlAt || at - this.twirlAt > 1500)) this.twirlAt = at;
    this.flares.push({ x, y, at, who, heart });
    if (this.flares.length > 6) this.flares.shift();
  }

  view(from, to, fov, center = 0.5) {
    const cam = this.camera;
    this.land.clearView(from, to);
    cam.position.copy(from);
    cam.lookAt(to);
    cam.fov = fov;
    cam.setViewOffset(this.w, this.h, this.w * (0.5 - center), 0, this.w, this.h);
    cam.updateMatrixWorld();
    this.focus = center;
    const dir = cam.getWorldDirection(new T.Vector3());
    this.horizon = this.h * (0.5 + dir.y / Math.hypot(dir.x, dir.z) * cam.projectionMatrix.elements[5] / 2);
  }

  frame(t, dt, game, profile, who, now) {
    const scene = game?.scene || { id: 'title' };
    const mode = scene.id === 'chime' ? game.chime.stage : scene.id === 'arcade' && scene.kind ? scene.kind : scene.id;
    const racing = mode === 'sprint';
    if (racing && !this.course) this.course = speedway(this.scene);
    if (this.course) this.course.root.visible = racing;
    const motion = !this.reduced.matches;
    const swing = this.swing;
    swing.visible = mode === 'swing';
    this.camera.near = mode === 'walk' ? 1.67 : 0.06;
    const elapsed = Math.max(0, (now - scene.at) / 1000) || 0;
    const small = this.compact;
    const actors = this.actors;
    for (const actor of actors) {
      actor.root.visible = true;
      actor.root.scale.setScalar(racing ? 0.74 : 1);
    }
    const yaw = this.yaw;
    const wave = i => this.waving[i] > now;
    const place = (i, point, angle, pose) => {
      actors[i].root.position.copy(point);
      actors[i].root.rotation.y = angle;
      actors[i].pose(t, { wave: wave(i), ...pose });
    };
    const love = (x, y, z, a = 0) => {
      this.love.visible = true;
      this.love.position.set(x, y + Math.sin(2.27 * t) * 0.064, z);
      this.love.rotation.set(0, a + Math.sin(t * 1.5) * 0.29, Math.sin(t * 1.954) * 0.103);
      this.love.scale.setScalar(1 + Math.sin(t * 3.649) * 0.059);
    };
    this.love.visible = false;
    const seconds = mode === 'midnight' ? Math.max(0, Math.ceil(10 - elapsed)) : game?.visited.includes('midnight') ? 0 : 3;
    this.land.animate(t, seconds, mode, elapsed, small);
    for (const disc of this.discs) disc.visible = false;
    const air = this.balloon, ship = this.boat;
    air.position.set(-11, 0.29 + 0.193 * Math.sin(t * 1.24), -6.63);
    air.scale.setScalar(1);
    air.rotation.set(0, t * 0.08, Math.sin(t * 0.823) * 0.022);
    ship.position.set(3.811, -0.304 + 0.113 * Math.sin(t * 2.3), -23.9);
    ship.rotation.set(0.026 * Math.cos(t * 1.489), 0.151, Math.sin(t * 1.768) * 0.055);

    if (mode === 'title') {
      const center = small ? 0.5 : 0.684;
      if (motion) this.drift.lerp(this.pointer, 1 - Math.exp(-dt * 4.5));
      const drift = Math.sin(t * 0.212) * 0.22 + this.drift.x * 0.34;
      const fov = small ? 67 : 45;
      this.view(vec(drift, (small ? 1.87 : 1.916) + this.drift.y * 0.117, (small ? 22.48 : 22.086) + 0.098 * Math.sin(t * 0.414)),
        vec(drift * 0.27, small ? 5.17 : 3.379, 0), fov, center);
      const airX = small ? -4.29 : -clamp(this.w / this.h * 3.63, 4.53, 8.11);
      air.position.set(airX + 0.254 * Math.cos(t * 0.457), 4.984 + 0.203 * Math.sin(t * 0.636), 0.81);
      air.scale.setScalar(0.69);
      for (let i = 0; i < 2; i++) {
        const s = 2 * i - 1;
        place(i, vec(s * 0.51, 0, 14.78), pi + s * 0.09, { held: true, look: s * (0.113 + 0.068 * Math.sin(t * 0.613)) });
      }
      love(0, 2.459, 14.78);
    } else if (mode === 'walk') {
      actors.forEach((actor, i) => {
        const { x, z, a } = game.people[i];
        const pos = actor.root.position;
        const dist = Math.hypot(pos.x - x, pos.z - z);
        const rate = dist > 3 || this.lastMode !== mode ? 1 : 1 - Math.exp(-dt * 16);
        pos.lerp(vec(x, 0, z), rate);
        const da = a - actor.root.rotation.y;
        actor.root.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * rate;
        actor.pose(t, { held: game.holding, speed: Math.min(0.41, dist * rate * 2.94), wave: wave(i) });
      });
      const target = actors[who].root.position.clone();
      if (game.holding) target.lerp(actors[1 - who].root.position, 0.5);
      const sx = Math.sin(yaw), sz = Math.cos(yaw);
      let lift = 0;
      for (const [x, z, radius] of buildings) {
        const dx = x - target.x, dz = z - target.z;
        const along = dx * sx + dz * sz;
        if (along < 0 || along > this.zoom + radius) continue;
        const distance = Math.hypot(dx - clamp(along, 0, this.zoom) * sx, dz - clamp(along, 0, this.zoom) * sz);
        lift = Math.max(lift, smooth((radius + 0.91 - distance) / 1.27));
      }
      const distance = this.zoom * (1 - lift * 0.845);
      const from = target.clone().add(vec(sx * distance, this.height + lift * 4.27, sz * distance));
      target.y += 1.68 - lift * 0.67;
      this.view(from, target, small ? 63 : 53);
    } else if (racing) {
      const [me, other] = [scene.frame.boats[who], scene.frame.boats[1 - who]];
      this.course.draw(scene, who, t, now, place);
      actors[1 - who].root.visible = me.z - other.z < 3.4;
      const fov = small ? 68 : 54;
      const slope = Math.tan(fov * pi / 360);
      const distance = Math.max(9.24, 4.75 * this.h / (this.w * slope));
      const y = distance * Math.tan(Math.atan(0.49 * slope) + Math.atan(0.46 * slope)) - 0.37;
      const pan = (me.x - 1) * 0.48;
      this.view(vec(pan, y, distance - 75), vec(pan, y - distance * 0.49 * slope, -75), fov);
    } else if (scene.id === 'arcade') {
      for (let i = 0; i < 2; i++) place(i, vec(5.67 + i * 1.03, 0, 8.99), pi - 0.28, { held: true });
      this.view(vec(4.63 + 0.48 * Math.sin(t * 0.32), 2.81, 14.438), vec(6.41, 1.86, 7.41), 52);
    } else if (mode === 'swing') {
      const since = (now - game.chime.pushedAt) / 1000;
      const boost = since >= 0 ? smooth(since / 0.4) * (1 - smooth(since / 5.4)) : 0;
      const phase = motion ? elapsed : 3;
      const sway = motion ? Math.sin(phase * 1.62) * (0.104 + boost * 0.169) : 0;
      const turn = 0.2 * Math.sin(phase * 0.503);
      swing.position.set(0, 3.56 + 7 * (1 - Math.cos(sway)), -46 + 7 * Math.sin(sway));
      swing.rotation.set(-sway, turn, 0.022 * Math.sin(phase));
      swing.updateWorldMatrix(true, false);
      for (let i = 0; i < 2; i++) {
        const s = 2 * i - 1;
        const point = swing.localToWorld(vec(s * 0.512, -0.433, 0.084));
        place(i, point, turn, { held: true, swapHands: true, sit: true, look: -s * (0.16 + 0.24 * Math.sin(phase)), wave: boost > 0.7 });
      }
      const intro = 1 - smooth(phase / 3.4);
      const distance = small ? Math.max(7.68, 3.43 * this.h / this.w) : 7.56;
      const eye = vec(intro * 4.61 + Math.sin(phase * 0.29), 4.12 + intro * 1.02, -46 + distance + intro * 2.78);
      this.view(eye, vec(0, 5.29, -46), small ? 58 : 45);
    } else if (scene.id === 'chime') {
      const tower = mode === 'riddle';
      const z = tower ? 6.4 : -27.17;
      for (let i = 0; i < 2; i++) place(i, vec(i - 0.5, 0, z), pi, { held: true });
      const pan = motion ? 0.49 * Math.sin(t * 0.221) : 0;
      if (tower) this.view(vec(1.42 + pan, 2.17, 12.18), vec(0, 4.81, 0), small ? 61 : 46);
      else this.view(vec(pan, 0.88, z + 8.17), vec(0, 3.426, z), 55);
    } else if (mode === 'boat' || mode === 'balloon') {
      const flying = mode === 'balloon';
      const ride = flying ? air : ship;
      const angle = (flying ? -1.921 : pi) + elapsed * (flying ? 0.098 : 0.146);
      const rise = smooth(elapsed / 6.19);
      const r = flying ? 11.7 + 5.72 * rise : 28.39;
      ride.position.x = Math.sin(angle) * r;
      ride.position.z = Math.cos(angle) * r;
      if (flying) ride.position.y += 4.5 + rise * 10.97 + 0.473 * Math.sin(elapsed * 0.82);
      ride.rotation.y = angle + (flying ? 0 : pi / 2);
      ride.updateWorldMatrix(true, false);
      const onBoard = (x, y, z) => ride.localToWorld(vec(x, y, z));
      for (let i = 0; i < 2; i++) {
        place(i, onBoard((2 * i - 1) * 0.525, flying ? 0.247 : 0.013, 0.483), ride.rotation.y,
          { held: true, swapHands: true, sit: !flying, look: i ? -0.21 : 0.21 });
      }
      if (flying) {
        const wide = smooth(elapsed / 6) * (0.71 - 0.29 * Math.cos(elapsed * 0.41));
        this.view(onBoard(4.872 * Math.sin(elapsed * 0.288), 3.163 + 7.74 * wide, 6.83 + 7.62 * wide),
          onBoard(0, 1.51 + 1.985 * wide, 0), small ? 59 : 47);
      } else {
        this.view(onBoard(-6.122 + Math.sin(elapsed * 0.42) * 2.69, 2.533 + 0.207 * Math.sin(t), 5.152),
          onBoard(0, 1.527, 0.05), small ? 65 : 43);
      }
    } else if (mode === 'dance' || mode === 'hug') {
      const spin = mode === 'dance';
      const center = spin ? vec(0, 0, 4) : vec(scene.center[0], 0, scene.center[1]);
      const close = smooth(elapsed / (spin ? 2.9 : 1.09));
      const twirl = motion && this.twirlAt >= scene.at ? smooth((now - this.twirlAt) / 1500) : 0;
      const a = spin ? Math.max(0, elapsed - 2.5) * 0.914 + 2 * pi * twirl : 0;
      const apart = 1.217 - 0.804 * close;
      for (let i = 0; i < 2; i++) {
        const s = i * 2 - 1;
        const point = center.clone().add(vec(s * Math.cos(a) * apart, 0, s * Math.sin(a) * apart));
        if (spin) {
          this.discs[i].visible = true;
          this.discs[i].position.copy(point);
        }
        point.y = close * (0.027 + 0.027 * Math.sin(elapsed * 4.8) + (i === 1 ? 0.064 : 0));
        place(i, point, -s * pi / 2 - a, { embrace: close > 0.372, look: 0.286 * close });
      }
      love(center.x, 2.784, center.z);
      this.view(center.clone().add(vec(Math.sin(t * 0.362) * 0.91, 1.56, 5.38)), center.add(vec(0, 1.395, 0)), small ? 62 : 41);
    } else if (mode === 'midnight') {
      const shift = smooth((elapsed - 8) / 3.28);
      const z = 24.294 + shift * 1.364;
      this.view(vec(0, 1.89 + shift * 1.11, z), vec(0, small ? 4.68 : 4.07, 0), small ? 50 : 43);
      for (let i = 0; i < 2; i++) {
        const s = 2 * i - 1;
        place(i, vec(0.51 * s, 0, 15.39), pi + 0.136 * s, { held: true, wave: elapsed > 10 && elapsed < 13 });
      }
    } else {
      const { x, z } = game.people[0];
      const center = vec(x + 0.5, 0, z);
      if (mode === 'fire') center.set(14, 0, 10);
      const face = mode === 'quiz' ? 0 : mode === 'sky' ? -pi / 2 - 0.263 : pi;
      for (let i = 0; i < 2; i++) {
        const offset = (2 * i - 1) * (mode === 'quiz' ? 0.82 : 0.5);
        const point = center.clone().add(vec(-Math.cos(face) * offset, 0, Math.sin(face) * offset));
        if (mode === 'quiz') {
          const reveal = !scene.votes.includes(null);
          const chosen = reveal && scene.votes.includes(i);
          const bounce = motion && chosen ? Math.sin(clamp(elapsed / 0.63) * pi) * 0.31 : 0;
          point.set(center.x + offset, 0.101 + bounce, center.z - 1.29);
          place(i, point, face, { wave: chosen && elapsed < 1.67, look: reveal && !chosen ? (i ? -0.53 : 0.53) : 0 });
          if (chosen && scene.votes[0] === scene.votes[1]) love(point.x, 2.91 + bounce, point.z);
        } else place(i, point, face, { held: true, sit: mode === 'fire' });
      }
      if (mode === 'sky') this.view(center.clone().add(vec(6.781, 0.903, 1.81)), center.add(vec(0, 2.538, 0)), 57);
      else if (mode === 'fire') this.view(vec(small ? 8.57 : 9.45, small ? 3.02 : 2.52, 5.95), vec(14, 0.517, 9.14), small ? 62 : 46);
      else if (mode === 'quiz') this.view(center.clone().add(vec(0, 1.689, 6.22)), center.add(vec(0, 0.844, -1.22)), small ? 57 : 44);
      else this.view(center.clone().add(vec(Math.sin(t * 0.311) * 2.34, 2.069, 5.166)), center.add(vec(0, 1.35, 0)), 46);
    }
    this.lastMode = mode;
    const enchanted = scene.id === 'chime' || game?.chime?.stage === 'swing' || racing;
    this.fireflies.forEach((fly, i) => {
      fly.visible = mode === 'walk' && game.chime?.caught?.includes(i) === true;
      if (!fly.visible) return;
      const actor = actors[i % 2].root.position;
      const phase = (motion ? t : 0) * (1.09 + i * 0.055) + i * 2.4;
      fly.position.set(actor.x + 1.1 * Math.cos(phase), 1.34 + 0.98 * Math.sin(phase * 1.31), actor.z + Math.sin(phase));
      fly.scale.setScalar(0.87 + Math.sin(phase * 2) * 0.33);
    });
    this.paintSky(this.w, this.h, motion ? t : 0.35, this.horizon, mode, elapsed, small, enchanted);
    this.renderer.render(this.scene, this.camera);
    foreground(this.front, this.w, this.h, t, this.horizon, this.focus, mode, elapsed, scene, small, profile, this.photos);
    if (swing.visible) wishSky(this.front, this.w, this.h, profile, game.chime, elapsed, now);
    while (this.flares.length && now - this.flares[0].at >= 1650) this.flares.shift();
    for (const flare of this.flares) {
      const radius = Math.min(this.w, this.h) * (flare.heart ? 0.143 : 0.117);
      burst(this.front, this.w * flare.x, this.h * flare.y, radius, (now - flare.at) / 1650,
        flare.heart ? '#ff6b9f' : flare.who ? '#ffb47c' : '#6cf8ff', flare.heart);
    }
  }

  snapshot() {
    const image = this.renderer.domElement;
    return canvas(image.width, image.height, ctx => {
      ctx.drawImage(this.back.canvas, 0, 0);
      ctx.drawImage(image, 0, 0);
      ctx.drawImage(this.front.canvas, 0, 0);
    });
  }
}
