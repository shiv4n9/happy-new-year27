import { canvas, clamp, randomSeed, smooth, tau } from './art.js';
import { favoriteName } from './game.js';

const gold = '#ffd783';
const pink = '#ff709f';
const ivory = '#fff5ce';
const rand = randomSeed(2027);
const stars = Array.from({ length: 490 }, () => [rand(), rand(), rand() ** 3, rand() * tau]);
const sparks = Array.from({ length: 88 }, () => [rand(), rand(), rand(), rand()]);

export function heartPoint(a) {
  return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(a * 2) - 2 * Math.cos(a * 3) - Math.cos(a * 4)) / 16];
}

function haze(ctx, x, y, radius, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function twinkle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.12, y, x + r * 0.76, y);
  ctx.quadraticCurveTo(x, y + r * 0.12, x, y + r);
  ctx.quadraticCurveTo(x, y + r * 0.12, x - r * 0.76, y);
  ctx.quadraticCurveTo(x - r * 0.12, y, x, y - r);
  ctx.fillStyle = color;
  ctx.fill();
}

function crescent(ctx, x, y, r) {
  haze(ctx, x, y, r * 3.95, '#ffc17b55');
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.51);
  ctx.shadowBlur = r * 0.56;
  ctx.shadowColor = gold;
  ctx.fillStyle = '#fff8bd';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.92, 5.36);
  ctx.arc(0.963 * r, 0, r * 0.873, -1.997, -4.28, true);
  ctx.fill();
  ctx.restore();
}

const curtain = canvas(256, 192, (ctx, w, h) => {
  const bands = ctx.createLinearGradient(0, 0, 0, h);
  bands.addColorStop(0, '#8645ff00');
  bands.addColorStop(0.37, '#bc67ff44');
  bands.addColorStop(0.62, '#3176ff77');
  bands.addColorStop(0.82, '#2df7caac');
  bands.addColorStop(0.91, '#98ffe2a1');
  bands.addColorStop(1, '#26bdc600');
  ctx.fillStyle = bands;
  const noise = randomSeed(13);
  for (let x = 0; x < w; x++) {
    ctx.globalAlpha = 0.41 + noise() * 0.42 + 0.13 * Math.sin(x / 8);
    ctx.fillRect(x, 0, 1, h);
  }
});

function northernLights(ctx, w, h, t, horizon, intensity) {
  const level = Math.min(h * 0.72, horizon);
  const step = Math.ceil(w / 240);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let x = 0; x < w; x += step) {
    const u = x / w;
    const a = u * 9 + t * 0.29;
    const fold = Math.sin(a + Math.sin(u * 5 - t * 0.34)) * 0.14 + Math.sin(u * 21 + t * 0.55) * 0.035;
    const y = level * (0.56 + fold);
    const height = h * (0.32 + 0.11 * Math.cos(a * 1.7 - t * 0.49));
    ctx.globalAlpha = intensity * (0.7 + 0.29 * Math.sin(a - t * 0.54));
    ctx.drawImage(curtain, Math.floor(u * 420 + t * 5) % curtain.width, 0, 1, curtain.height,
      x, y - height, step, height);
  }
  ctx.restore();
}

function shootingStar(ctx, w, h, t) {
  const p = (t + 0.6) % 6.4;
  if (p > 1.72) return;
  const x = w * (0.84 - p * 0.442), y = h * (0.028 + p * 0.17);
  const dx = w * 0.173, dy = h * 0.0665;
  ctx.save();
  ctx.globalAlpha = Math.sin(p / 1.72 * Math.PI);
  const tail = ctx.createLinearGradient(x, y, x + dx, y - dy);
  tail.addColorStop(0, '#fff6e5');
  tail.addColorStop(0.4, '#ffd8a990');
  tail.addColorStop(1, '#de9fff00');
  ctx.strokeStyle = tail;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx, y - dy);
  ctx.stroke();
  haze(ctx, x, y, 27, '#fabf7b97');
  twinkle(ctx, x, y, 8, ivory);
  ctx.restore();
}

function skyImage(width, height) {
  return canvas(width, height, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h * 0.6);
    gradient.addColorStop(0, '#0d103d');
    gradient.addColorStop(0.38, '#262660');
    gradient.addColorStop(0.72, '#514794');
    gradient.addColorStop(1, '#dc819e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    haze(ctx, 0.77 * w, 0.19 * h, 0.4 * h, '#7a388a70');
    haze(ctx, 0.4 * w, 0.19 * h, 0.45 * h, '#2856b656');
    for (const [x, y, size] of stars) {
      ctx.fillStyle = `rgba(255,235,224,${0.41 + size * 0.54})`;
      const r = Math.max(1, (0.65 + size * 1.81) * h / 910);
      ctx.beginPath();
      ctx.arc(x * w, y * h * 0.558, r * 0.53, 0, tau);
      ctx.fill();
    }
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = ['#8251906e', '#673e7f94', '#383366af'][j];
      ctx.beginPath();
      for (let x = 0; x < w + 19; x += 18) {
        const a = x / h * 23 + j * 32;
        const y = 0.507 + j * 0.024 + Math.sin(a) * 0.022 + Math.cos(a * 3.2) * 0.006 + Math.sin(a * 0.464) * 0.03;
        ctx.lineTo(x, y * h);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
    }
  });
}

export function postcards() {
  const captions = ['All the little moments.', 'The wishes we make together.', 'Wherever we go next.'];
  return captions.map((caption, i) => ({
    caption,
    image: canvas(560, 560, ctx => {
      const sky = ctx.createLinearGradient(0, 0, 0, 560);
      sky.addColorStop(0, ['#201867', '#281448', '#6742aa'][i]);
      sky.addColorStop(0.61, ['#ed84a6', '#be547d', '#ffa46f'][i]);
      sky.addColorStop(1, '#513284');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 560, 560);
      for (const [x, y, r] of stars.slice(0, 165)) twinkle(ctx, 560 * x, 375 * y, 1 + r * 4, ivory);
      if (i !== 1) crescent(ctx, 380, 133, 57);
      for (let m = 0; m < 3; m++) {
        ctx.fillStyle = ['#663674', '#402054', '#241537'][m];
        ctx.beginPath();
        for (let x = 0; x <= 560; x += 10) {
          ctx.lineTo(x, 364 + 54 * m + Math.sin(x / 82 + m * 5) * 38 + Math.cos(x / 34) * 16);
        }
        ctx.lineTo(560, 560);
        ctx.lineTo(0, 560);
        ctx.fill();
      }
      if (i === 0) {
        burst(ctx, 189, 159, 107, 0.36, '#ffd5b1', true);
        for (const [x, h] of [[248, 0], [311, 10]]) {
          ctx.beginPath();
          ctx.arc(x, 386 + h, 35, 0, tau);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(x - 31, 411 + h, 62, 155, 29);
          ctx.fill();
        }
        ctx.fillStyle = pink;
        ctx.font = '54px Georgia';
        ctx.fillText('\u2665', 256, 322);
      } else if (i === 1) {
        for (const [x, y, r] of stars.slice(0, 22)) {
          const w = 10 + r * 42;
          haze(ctx, x * 560, y * 470, w * 2.21, '#ff8e28aa');
          ctx.fillStyle = '#ffb450';
          ctx.beginPath();
          ctx.roundRect(x * 560 - w / 2, y * 470 - w * 0.75, w, w * 1.42, w / 4);
          ctx.fill();
          ctx.fillStyle = ivory;
          ctx.fillRect(x * 560 - w * 0.29, y * 470 + w * 0.33, w * 0.58, w * 0.32);
        }
      } else {
        ctx.translate(218, 182);
        for (const [r, color] of [[108, '#d82b69'], [79, '#ffd96f'], [48, '#ef5275'], [19, '#fff0bc']]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(-r / 4, 153);
          ctx.bezierCurveTo(-r * 1.7, -11, -r, -112, 0, -112);
          ctx.bezierCurveTo(r, -112, r * 1.7, -11, r / 4, 153);
          ctx.fill();
        }
        ctx.fillStyle = '#78354e';
        ctx.fillRect(-25, 171, 50, 34);
        ctx.fillRect(-23, 151, 3, 28);
        ctx.fillRect(21, 151, 3, 28);
      }
    })
  }));
}

export function burst(ctx, x, y, r, age, color, heart) {
  if (age >= 1 || age < 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = (1 - age ** 1.9) * 0.93;
  haze(ctx, 0, 0, r * (0.4 + age), color + '42');
  const progress = 1 - (1 - age) ** 3;
  const tail = 1 - (1 - Math.max(0, age - 0.116)) ** 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < sparks.length; i++) {
    const [length, angle, size, flicker] = sparks[i];
    const a = (i + angle * 0.642) * tau / sparks.length;
    const [vx, vy] = heart ? heartPoint(a) : [Math.cos(a), Math.sin(a)];
    const d = r * (heart ? (0.96 + length * 0.08) : (0.291 + length * 0.789));
    const dx = vx * d, dy = vy * d;
    const drop = r * age ** 2 * (heart ? 0.16 : 0.38);
    const px = dx * progress, py = dy * progress + drop;
    ctx.strokeStyle = color + (heart ? '7e' : 'ac');
    ctx.lineWidth = 0.48 + 0.98 * size;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(dx * tail, dy * tail + drop * 0.79);
    ctx.stroke();
    const radius = (0.64 + size * 1.3) * (heart ? 1.27 : 1);
    if (flicker < 0.36) haze(ctx, px, py, 8, color + '99');
    if (flicker > 0.906) twinkle(ctx, px, py, 4.7 * size, ivory);
    ctx.fillStyle = size > 0.657 ? ivory : color;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, tau);
    ctx.fill();
  }
  ctx.restore();
}

export function skyPainter(ctx) {
  let sky;
  return (w, h, t, horizon, mode, elapsed, compact, enchanted) => {
    if (!sky || sky.width !== Math.round(w) || sky.height !== Math.round(h)) sky = skyImage(Math.round(w), Math.round(h));
    const offset = clamp(horizon - h * 0.592, -h * 0.332, h * 0.296);
    ctx.drawImage(sky, 0, Math.min(0, offset), w, h + Math.max(0, offset) / 0.592);
    const title = mode === 'title';
    if (horizon > h * 0.12) {
      northernLights(ctx, w, h, t, horizon, enchanted ? 1 : title ? 0.65 : 0.32);
      if (mode !== 'midnight') shootingStar(ctx, w, h, t);
    }
    ctx.save();
    ctx.translate(0, offset);
    for (const [x, y, size, phase] of stars.slice(0, 74)) {
      const light = (1.5 + Math.sin(t * 1.69 + phase)) / 2.5;
      twinkle(ctx, w * x, h * 0.482 * y, 1.2 + size * 4.6 * light, '#fff9d5');
    }
    const unit = Math.min(w, h);
    if (mode !== 'midnight' || !compact) {
      crescent(ctx, w * (title ? 0.845 : 0.167), h * (title ? compact ? 0.277 : 0.151 : 0.213), unit * (compact ? 0.054 : 0.034));
    }
    for (let i = 0; i < 20; i++) {
      const [u, v, amp] = stars[i];
      const x = w * u;
      const y = (0.575 - ((v + t * 0.018) % 1) * 0.457) * h;
      const r = 1 + amp * 3.2;
      ctx.globalAlpha = clamp((y - h * 0.14) / (h * 0.144));
      haze(ctx, x, y, 4.78 * r, '#ff8b297e');
      ctx.fillStyle = '#ffbc6c';
      ctx.fillRect(x - r, y - r * 1.4, r * 2, r * 2.8);
    }
    ctx.restore();
    if (mode === 'midnight' && elapsed >= 10) {
      for (let i = 0; i < 8; i++) {
        const [x, y, size] = stars[i + 20];
        const age = ((elapsed - 10 + i * 0.43) % 3.72) / 2.37;
        const side = i % 2 ? 1 : -1;
        const cx = w * (0.5 + side * (0.161 + x * 0.23));
        const cy = h * (0.13 + y * 0.277 + (compact ? 0.104 : 0));
        burst(ctx, cx, cy, unit * (0.107 + 0.135 * size), age,
          [pink, gold, '#65dffd', '#ffa1c6'][i % 4], i % 3 === 0);
      }
    } else if (mode === 'swing') {
      for (let i = 0; i < 26; i++) {
        const [u, v, size, phase] = stars[i];
        const x = w * (u + Math.sin(t * 0.42 + phase) * 0.024);
        const p = (v + t * 0.028) % 1;
        const y = (1 - p) * horizon;
        const r = (0.008 + 0.018 * size) * unit;
        ctx.save();
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.88;
        ctx.translate(x, y);
        ctx.rotate(Math.sin(t + phase) * 0.14);
        haze(ctx, 0, 0, r * 4.66, '#ff852cab');
        ctx.fillStyle = '#ff9056';
        ctx.beginPath();
        ctx.roundRect(-0.79 * r, -r, 1.58 * r, r * 2, r * 0.42);
        ctx.fill();
        haze(ctx, 0, 0.49 * r, r, '#ffffc3');
        ctx.fillStyle = ivory;
        ctx.fillRect(-r * 0.53, r * 0.73, 1.06 * r, 0.18 * r);
        ctx.restore();
      }
    } else if (title) {
      const radius = unit * 0.147;
      const level = compact ? h * 0.39 : h * 0.282;
      burst(ctx, w * (compact ? 0.171 : 0.568), level, radius, ((t + 0.74) % 4.733) / 2.84, pink, true);
      burst(ctx, w * (compact ? 0.837 : 0.807), level + 0.021 * h, radius * 0.91, ((t + 1.041) % 3.81) / 2.62, '#ffc171', false);
      burst(ctx, w * (compact ? 0.283 : 0.49), level - 0.157 * h, radius * 0.63, ((t + 2.522) % 4.098) / 2.79, '#abacff', false);
      burst(ctx, w * 0.926, level - 0.036 * h, radius * 0.788, ((t + 2.725) % 4.5) / 2.92, pink, true);
    } else if (mode === 'walk' || mode === 'balloon' || mode === 'boat') {
      burst(ctx, w * 0.756, horizon - h * 0.28, unit * 0.119, (t % 7) / 2.58, pink, true);
    }
  };
}

export function wishSky(ctx, w, h, profile, chime, elapsed, now) {
  const portrait = w < h;
  const top = portrait ? Math.max(94, h * 0.138) : h * 0.128;
  const width = Math.min(w * 0.84, h * 0.545);
  const size = Math.min(w * 0.051, h * 0.034);
  const shadow = ctx.createLinearGradient(0, 0, 0, h * 0.52);
  shadow.addColorStop(0, '#0a082d9e');
  shadow.addColorStop(0.6, '#160f4580');
  shadow.addColorStop(1, '#150f4500');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, w, h * 0.52);
  lettering(ctx, profile.names.join(' \u2661 '), w / 2, top, Math.min(h * 0.064, w * 0.101), width);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic ${size}px Display, Georgia, serif`;
  ctx.shadowBlur = 8;
  ctx.shadowColor = '#05041c';
  chime.wishes.forEach((wish, i) => {
    const credit = chime.island && i !== chime.sealedBy ? ' \u2014 The island' : '';
    const quote = `\u201c${wish}\u201d${credit}`;
    const lines = [quote];
    if (ctx.measureText(quote).width > width) {
      const letters = Array.from(quote);
      let split = Math.floor(letters.length / 2);
      for (let d = 0; d < 9; d++) {
        if (letters[split + d] === ' ') { split += d; break; }
        if (letters[split - d] === ' ') { split -= d; break; }
      }
      lines.splice(0, 1, letters.slice(0, split).join('').trim(), letters.slice(split).join('').trim());
    }
    const fade = smooth((elapsed - 0.56 - 0.94 * i) / 0.84);
    const y = top + h * (0.092 + i * 0.094) + (1 - fade) * 21;
    ctx.globalAlpha = fade;
    ctx.fillStyle = i === 0 ? '#c5fff5' : '#ffd0dd';
    lines.forEach((line, j) => ctx.fillText(line, w / 2, y + (j - (lines.length - 1) / 2) * size * 1.15, width));
  });
  ctx.restore();
  const age = chime.pushedAt ? (now - chime.pushedAt) / 2350 : elapsed / 2.35;
  for (const s of [-1, 1]) burst(ctx, w * (0.5 + 0.348 * s), h * 0.394, Math.min(w, h) * 0.143, age, s < 0 ? '#53deff' : pink, true);
}

export function trace(ctx, lines, x, y, w, h, progress = 1) {
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff7c3';
  ctx.lineWidth = Math.max(2.8, w / 118);
  ctx.shadowColor = '#ffae45';
  ctx.shadowBlur = 11;
  let remaining = lines.reduce((n, line) => n + line.length / 2, 0) * progress;
  ctx.beginPath();
  for (const line of lines) {
    for (let i = 0; i < line.length && remaining > 0; i += 2, remaining--) {
      const px = x + w * line[i], py = y + h * line[i + 1];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
  ctx.stroke();
  ctx.restore();
}

function lettering(ctx, text, x, y, size, width, tint = ivory) {
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = `${size}px Display, Georgia, serif`;
  ctx.shadowColor = '#ffab4e';
  ctx.fillStyle = tint;
  ctx.shadowBlur = size * 0.31;
  ctx.fillText(text, x, y, width);
  ctx.shadowBlur = size * 0.09;
  ctx.fillText(text, x, y, width);
  ctx.restore();
}

// Sample by distance, not angle, so the cards don't pile up at the point of the heart.
function heartPositions(count) {
  const samples = [];
  let length = 0;
  for (let i = 0; i <= 512; i++) {
    const [x, y] = heartPoint(i / 512 * tau);
    const prev = samples.at(-1);
    if (prev) length += Math.hypot(x - prev.x, y - prev.y);
    samples.push({ x, y, length });
  }
  return Array.from({ length: count }, (_, i) => samples.find(p => p.length >= length * i / count));
}
const cards = heartPositions(22);

function photoHeart(ctx, photos, w, h, t) {
  const open = smooth((t - 9.52) / 2.83);
  const radius = Math.min(h * 0.22, w * 0.372);
  const ry = Math.min(h * 0.164, radius * 1.05);
  const tile = radius * 0.247;
  const cy = h * (0.316 + 0.102 * open);
  if (open > 0.95) {
    ctx.save();
    ctx.strokeStyle = '#ffd976';
    ctx.shadowColor = '#ff9f39';
    ctx.lineWidth = 3.4;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (const { x, y } of cards) ctx.lineTo(w / 2 + x * radius, cy + y * ry);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  cards.forEach(({ x: dx, y: dy }, i) => {
    const latitude = (i + 0.5) / cards.length * 2 - 1;
    const turn = i * 2.4 + t * 1.32;
    const x = w / 2 + radius * (open * dx + (1 - open) * Math.cos(turn) * Math.sqrt(1 - latitude ** 2) * 0.35);
    const y = cy + ry * (open * dy + (1 - open) * latitude * 0.48);
    const d = tile * (open + (1 - open) * (0.518 + Math.sin(turn) * 0.123));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((1 - open) * Math.sin(turn) * 0.34 + Math.sin(i * 2 + t * 0.702) * 0.112);
    ctx.shadowBlur = d * 0.37;
    ctx.shadowColor = gold;
    ctx.fillStyle = '#fff9e8';
    ctx.fillRect(-d * 0.54, -d * 0.54, d * 1.08, d * 1.161);
    ctx.shadowBlur = 0;
    ctx.drawImage(photos[i % photos.length].image, -d / 2, -d / 2, d, d);
    ctx.restore();
  });
}

export function foreground(ctx, w, h, t, horizon, focus, mode, elapsed, scene, compact, profile, photos) {
  ctx.clearRect(0, 0, w, h);
  if (mode === 'title') {
    const size = Math.min(h * 0.117, w * 0.119);
    const top = compact ? h * 0.324 : h * 0.142;
    lettering(ctx, '2027', w * focus, top, size, w * 0.282);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.399;
      twinkle(ctx, w * focus + size * 1.349 * Math.cos(a), top + size * 0.509 * Math.sin(a), 3.7 + Math.cos(t * 2.43 + i) * 3.4, gold);
    }
  }
  if (mode === 'sky' && scene.lines) {
    const width = Math.min(w * 0.79, h * 0.605);
    const height = width * 0.61;
    trace(ctx, scene.lines, (w - width) / 2, horizon * 0.46 - height / 2, width, height, clamp(elapsed / 2.37));
  }
  if (mode === 'midnight') {
    const n = 10 - Math.floor(elapsed);
    photoHeart(ctx, photos, w, h, elapsed);
    if (n > 0 && elapsed < 9.61) {
      const beat = 1 - elapsed % 1;
      lettering(ctx, '2026', w / 2, h * (compact ? 0.112 : 0.081), h * 0.044, w * 0.55);
      lettering(ctx, `${n}`, w / 2, h * (compact ? 0.188 : 0.168), h * (0.092 + 0.026 * beat ** 3), w * 0.68);
    } else {
      const pop = Math.sin(clamp((elapsed - 10) / 0.44) * Math.PI) * 0.163;
      const size = Math.min(w * 0.156, h * 0.109) * (1 + pop);
      const phase = (elapsed - 10) % 12;
      const showNames = phase > 4;
      const pair = phase > 8 ? [favoriteName(profile, 0), favoriteName(profile, 1)] : profile.names;
      const names = pair.join(' \u2661 ');
      const top = compact ? 0.124 : 0.086;
      if (n <= 0) lettering(ctx, showNames ? 'Happy New Year 2027' : 'Happy New Year', w / 2, h * top, size * 0.434, w * 0.812);
      ctx.save();
      ctx.translate(w / 2, h * (compact ? 0.202 : 0.168));
      ctx.scale(1, clamp(Math.abs(elapsed - 10) * 5));
      const nameSize = Math.min(size * 0.765, Math.max(20, w * 1.48 / names.length));
      lettering(ctx, showNames ? names : n > 0 ? '2026' : '2027', 0, 0, showNames ? nameSize : size, w * 0.793);
      ctx.restore();
      if (elapsed >= 10 && elapsed < 10.56) {
        ctx.fillStyle = `rgba(255,240,206,${(10.56 - elapsed) * 1.16})`;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }
  const dancing = ['dance', 'hug'].includes(mode);
  const festive = mode === 'midnight' && elapsed >= 10;
  if (dancing || festive || mode === 'title' || mode === 'fire' || mode === 'swing') {
    ctx.save();
    for (let i = 0; i < sparks.length; i++) {
      const [u, v, size, phase] = sparks[i];
      const p = (v + t * (dancing ? 0.29 : 0.055) * (1 + size)) % 1;
      const y = h * (1.03 - p * (dancing ? 0.78 : 0.62));
      const x = w * focus + (u - 0.5) * (dancing ? Math.min(w, h) * 0.921 : w) + Math.sin(p * 4 + phase * 15) * 36;
      const r = (dancing ? 4.6 : 2.54) * size + 0.646;
      ctx.globalAlpha = Math.sin(p * Math.PI) * (dancing || festive ? 1 : 0.788);
      if ((dancing || festive) && i % 7 === 0) {
        ctx.font = `${r * 6}px Georgia`;
        ctx.fillStyle = '#ff9cbf';
        ctx.fillText('\u2665', x, y);
      } else {
        if (size > 0.53) haze(ctx, x, y, r * 4.73, dancing ? '#ff75ed89' : '#ffad3372');
        twinkle(ctx, x, y, r * 1.573, ivory);
      }
    }
    ctx.restore();
  }
}
