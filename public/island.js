import * as T from 'three';
import { cottages } from './game.js';
import { bake, ball, box, canvas, cord, cylinder, gem, glow, group, heart, mesh, picture, pole, randomSeed, ring, spot, tau, texture } from './art.js';

const blue = '#193452';
const gold = '#f2a844';
const cream = '#fff1b6';
const rose = '#fa5478';
const mint = '#19beac';
const wood = '#8d4940';
const flags = [rose, gold, '#52debf', '#a891ff', '#fff5cc'];
const rand = randomSeed(27);

function pavement(shadows) {
  return canvas(2048, 2048, (ctx, w) => {
    const scale = w / 44;
    ctx.translate(w / 2, w / 2);
    ctx.scale(scale, scale);
    function disk(x, z, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, z, r, 0, tau);
      ctx.fill();
    }
    function circle(r, thickness, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
      ctx.stroke();
    }
    function wash(x, z, r, center, edge) {
      const falloff = ctx.createRadialGradient(x, z, 0, x, z, r);
      falloff.addColorStop(0, center);
      falloff.addColorStop(1, edge);
      disk(x, z, r, falloff);
    }
    disk(0, 0, 22, '#ac8292');
    circle(19, 2.8, '#c99d92');
    disk(0, 0, 18.15, '#204e57');
    wash(0, 0, 18, '#548a68', '#245563');
    for (let i = 0; i < 14500; i++) {
      const a = rand() * tau, r = Math.sqrt(rand()) * 21;
      disk(Math.cos(a) * r, Math.sin(a) * r, 0.014 + rand() ** 4 * 0.092, i % 2 ? '#fffaba19' : '#27204117');
    }
    circle(11.6, 2.8, '#796074');
    circle(11.6, 2.6, '#b08b92');
    circle(11.6, 2.38, '#cba598');
    for (let j = 0; j < 4; j++) {
      ctx.save();
      ctx.rotate(j * Math.PI / 2);
      const width = j === 0 ? 5.4 : 3.3;
      ctx.fillStyle = '#745c72';
      ctx.fillRect(-width / 2 - 0.15, 0, width + 0.3, 18);
      ctx.fillStyle = '#c6927b';
      ctx.fillRect(-width / 2 - 0.066, 0, width + 0.132, 18);
      for (let row = 0; row < 26; row++) {
        const n = j === 0 ? (row % 2 ? 6 : 7) : 4;
        for (let k = 0; k < n; k++) {
          const x = -width / 2 + k * width / n;
          ctx.fillStyle = ['#bd9395', '#cea59c', '#c8a19e', '#b99399', '#c69b99'][Math.floor(rand() * 5)];
          ctx.beginPath();
          ctx.roundRect(x + 0.014, row * 0.7, width / n - 0.028, 0.664, 0.076);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    disk(0, 0, 6.65, '#c59d99');
    circle(6.5, 0.19, '#edbb8f');
    circle(6.15, 0.37, '#226572');
    for (let i = 0; i < 80; i++) {
      ctx.rotate(tau / 80);
      ctx.fillStyle = '#f1c9ab';
      ctx.fillRect(-0.018, 5.88, 0.036, 0.52);
    }
    circle(3.27, 0.09, '#ffe2a5');
    wash(0, 0, 4, '#40223d', '#40223d00');
    for (const side of [-1, 1]) {
      for (const z of [6.6, 10.8, 15.5]) {
        wash(side * 2.97, z, 3.2, '#ffbb5aeb', '#ff875600');
        wash(side * 2.97, z, 1.1, '#fff0a6', '#fff0a600');
      }
    }
    for (let i = 0; i < 14; i++) {
      const a = i * tau / 14;
      wash(13.35 * Math.cos(a), 13.35 * Math.sin(a), 3.2, '#ffd078ab', '#ff875600');
    }
    wash(14, 8.3, 5, '#ff893c', '#ffbf6f00');
    for (const [x, z, r] of shadows) {
      wash(x, z, r, '#1b112eaa', '#21123a00');
      wash(x + r * 0.256, z - r * 0.326, r * 1.36, '#200c353d', '#200c3500');
    }
    for (let i = 0; i < 55000; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#fff0d510' : '#140b370d';
      ctx.fillRect(rand() * 44 - 22, rand() * 44 - 22, 0.029, 0.025);
    }
  });
}

function sea(scene) {
  const water = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 pos;
      void main(){
        vec4 world = modelMatrix * vec4(position, 1.);
        pos = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec2 pos;
      uniform float time;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.31, 289.1))) * 4327.129);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)), f.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x),f.y);
      }
      void main(){
        vec2 view = normalize(pos-cameraPosition.xz);
        float depth = length(pos);
        float waves = noise(pos*vec2(1.8,8.)+vec2(time*.25,time*.71))
                    + .6*noise(pos*vec2(3.1,13.)-time*.72);
        float shoal = 1. - smoothstep(21., 33., depth + waves*2.);
        vec3 col = mix(vec3(.065,.136,.335),vec3(.046,.638,.704),shoal);
        col += vec3(.02,.052,.113)*waves;
        float moon = max(0., 1.-abs(view.x-.37)*3.0);
        col += vec3(.54,.52,.42)*smoothstep(1.-moon*.4,1.42,waves)*moon;
        float foam = sin((depth-21.)*3.5-waves*1.7-time*1.24);
        col += vec3(.39,.49,.43)*smoothstep(.89,.99,foam)*(1.-smoothstep(21.,24.,depth));
        col += vec3(.35,.48,.6)*smoothstep(1.33,1.52,waves);
        gl_FragColor=vec4(mix(col,vec3(.245,.21,.46),smoothstep(55.,175.,depth)),1.);
      }`
  });
  const ocean = mesh(scene, new T.PlaneGeometry(1500, 1500), water, 0, -0.4, 0);
  ocean.rotation.x = -Math.PI / 2;
  return water.uniforms.time;
}

function clockDial() {
  return canvas(512, 512, ctx => {
    ctx.translate(256, 256);
    const light = ctx.createRadialGradient(0, -54, 20, 0, 0, 245);
    light.addColorStop(0, '#fffef0');
    light.addColorStop(0.88, '#ffe7a0');
    light.addColorStop(1, '#ffb957');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(0, 0, 250, 0, tau);
    ctx.fill();
    ctx.fillStyle = '#612b38';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 41px Georgia, serif';
    for (let i = 0; i < 60; i++) {
      ctx.rotate(tau / 60);
      ctx.fillRect(-2, -231, 4, i % 5 ? 10 : 21);
    }
    for (let i = 1; i <= 12; i++) ctx.fillText(i, 179 * Math.sin(tau * i / 12), -179 * Math.cos(tau * i / 12));
  });
}

function clockTower(p) {
  const stone = '#ffcf9a';
  const edge = '#df8257';
  const teal = '#136278';
  for (let i = 0; i < 3; i++) cylinder(p, i === 2 ? stone : '#d59479', 0, i * 0.15 + 0.081, 0, 2.6 - i * 0.26, 2.6 - i * 0.26, 0.16, 12);
  cylinder(p, stone, 0, 2.27, 0, 1.23, 1.66, 3.66, 8).rotation.y = Math.PI / 8;
  cylinder(p, teal, 0, 0.675, 0, 1.719, 1.733, 0.46, 8).rotation.y = Math.PI / 8;
  cylinder(p, gold, 0, 0.94, 0, 1.689, 1.713, 0.11, 8).rotation.y = Math.PI / 8;
  box(p, teal, 0, 5.05, 0, 2.79, 2.72, 2.79);
  for (const [h, w, color, d] of [
    [3.62, 2.89, edge, 0.21], [3.81, 3.15, gold, 0.21], [3.92, 3.02, cream, 0.037],
    [6.31, 2.98, gold, 0.135], [6.43, 3.29, teal, 0.135], [6.51, 3.48, gold, 0.091]
  ]) box(p, color, 0, h, 0, w, d, w, color !== cream);
  const dial = clockDial();
  const clock = canvas(512, 512);
  const face = new T.MeshBasicMaterial({ map: texture(clock), transparent: true, alphaTest: 0.05 });
  for (let i = 0; i < 4; i++) {
    const side = group(p);
    side.rotation.y = i * tau / 4;
    const gate = group(side, 0, 0.42, 1.557);
    gate.rotation.x = -0.112;
    for (const [z, w, c] of [[0, 0.665, edge], [0.04, 0.58, gold], [0.09, 0.494, '#763c41']]) {
      box(gate, c, 0, 0.54, z, w * 2, 1.06, 0.083);
      cylinder(gate, c, 0, 1.065, z, w, w, 0.083, 32).rotation.x = Math.PI / 2;
    }
    heart(gate, '#ffcb77', 0, 1.101, 0.153, 0.44);
    ball(gate, gold, 0.331, 0.663, 0.16, 0.054);
    glow(gate, 0, 1.1, 0.29, 1.64, '#ff9a54', 0.45);
    for (const s of [-1, 1]) {
      pole(side, edge, [s * 0.65, 0.9, 1.48], [s * 0.5, 3.6, 1.21], 0.097);
      box(side, gold, s * 1.34, 5.07, 1.361, 0.125, 2.37, 0.128);
      for (let j = 0; j < 4; j++) {
        const y = 4.14 + j * 0.62;
        gem(side, cream, s * 1.207, y, 1.418, 0.075, 0.112, 0.075, false);
        glow(side, s * 1.207, y, 1.47, 0.79);
      }
    }
    ring(side, gold, 0, 5.09, 1.427, 1.085, 0.092);
    ring(side, cream, 0, 5.09, 1.512, 1.066, 0.024, false);
    mesh(side, new T.PlaneGeometry(2.131, 2.131), face, 0, 5.09, 1.46);
    glow(side, 0, 5.09, 1.65, 5.7, '#ffb54c', 0.27);
    for (const s of [-1, 1]) pole(side, gold, [1.693 * s, 6.54, 1.693], [0.11 * s, 7.74, 0.11], 0.043);
  }
  cylinder(p, '#117387', 0, 7.122, 0, 0.16, 2.424, 1.225, 4).rotation.y = Math.PI / 4;
  cylinder(p, gold, 0, 7.87, 0, 0.06, 0.151, 0.527);
  heart(p, '#ffd475', 0, 8.258, 0, 0.565);
  glow(p, 0, 8.283, 0, 2.8, '#ffaf3e', 1.08);
  let previous;
  return seconds => {
    if (previous === seconds) return;
    previous = seconds;
    const ctx = clock.getContext('2d');
    ctx.clearRect(0, 0, clock.width, clock.height);
    ctx.drawImage(dial, 0, 0);
    ctx.save();
    ctx.translate(256, 256);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#462338';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(0, -121);
    ctx.lineTo(0, 0);
    ctx.rotate(-seconds * tau / 60);
    ctx.lineTo(0, -162);
    ctx.stroke();
    ctx.fillStyle = '#dc5460';
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, tau);
    ctx.fill();
    ctx.restore();
    face.map.needsUpdate = true;
  };
}

function palm(p, x, z, h, tilt) {
  p.userData.shadows.push([x, z, 1.15]);
  const tree = group(p, x, 0, z);
  tree.rotation.y = tilt;
  tree.scale.setScalar(h / 5);
  for (let j = 0; j < 10; j++) {
    const at = k => [0.82 * Math.sin(k * 0.152), k * 0.501, 0];
    pole(tree, j % 3 ? '#8a524a' : '#794341', at(j), at(j + 1), 0.26 - j * 0.012, 0.294 - j * 0.014);
  }
  const top = group(tree, 0.83, 5, 0);
  for (let i = 0; i < 12; i++) {
    const blade = group(top);
    blade.rotation.y = i * 2.4;
    const length = i < 7 ? 2.84 + rand() * 0.58 : 1.67 + rand() * 0.69;
    const lift = i < 7 ? 0.62 : 1.23;
    const droop = i < 7 ? 1.43 : 0.56;
    const vertices = [], triangles = [];
    for (let j = 0; j <= 18; j++) {
      const t = j / 18;
      const width = (0.02 + Math.sin(Math.PI * t) ** 0.56 * 0.41) * (j > 6 && j % 3 === 0 ? 0.34 : 1);
      const y = Math.sin(Math.PI * t) * lift - droop * t * t;
      vertices.push(t * length, y, 0, t * length - 0.083, y - width * 0.61, width, t * length - 0.083, y - width * 0.71, -width);
      const k = j * 3;
      if (j) triangles.push(k - 3, k - 2, k, k - 2, k + 1, k, k - 3, k, k - 1, k - 1, k, k + 2);
    }
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    shape.setIndex(triangles);
    shape.computeVertexNormals();
    mesh(blade, shape, ['#20937d', '#106879', '#309479', '#45b788', '#148484'][i % 5], 0, 0, 0);
  }
  for (let k = 0; k < 3; k++) gem(top, '#af683a', 0.31 * Math.cos(k * 2), -0.145, 0.27 * Math.sin(k * 2), 0.211, 0.268, 0.221);
  const crown = top.getWorldPosition(new T.Vector3());
  p.userData.palms.push({ tree: bake(tree), crown, trunk: tree.position.clone().lerp(crown, 0.5) });
}

export function garland(p, a, b, sag, count, bunting = false) {
  const line = t => a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? sag * Math.sin(t * Math.PI) : 0));
  cord(p, '#513747', Array.from({ length: 11 }, (_, i) => line(i / 10)), 0.019);
  for (let i = 1; i < count; i++) {
    const [x, y, z] = line(i / count);
    if (bunting) {
      const flag = cylinder(p, flags[i % 5], x, y - 0.207, z, 0.212, 0.003, 0.416, 3);
      flag.rotation.y = Math.atan2(b[2] - a[2], b[0] - a[0]);
    } else {
      const warm = i % 5 !== 0;
      const color = warm ? '#fff4bc' : '#ffc2af';
      cylinder(p, gold, x, y - 0.066, z, 0.025, 0.055, 0.132, 6);
      gem(p, color, x, y - 0.172, z, 0.086, 0.114, 0.086, false);
      glow(p, x, y - 0.168, z, 1.083, warm ? '#ffb45c' : '#ff728e', 0.84);
    }
  }
}

function lantern(p, x, z, h) {
  p.userData.shadows.push([x, z, 0.65]);
  const lamp = group(p, x, 0, z);
  cylinder(lamp, blue, 0, h / 2, 0, 0.053, 0.105, h, 10);
  cylinder(lamp, blue, 0, 0.18, 0, 0.13, 0.22, 0.36, 8);
  cylinder(lamp, gold, 0, 0.36, 0, 0.138, 0.15, 0.069);
  cylinder(lamp, blue, 0, h, 0, 0.26, 0.108, 0.19, 6);
  cylinder(lamp, gold, 0, h + 0.106, 0, 0.25, 0.249, 0.065, 6);
  cylinder(lamp, '#fff2ac', 0, h + 0.379, 0, 0.279, 0.193, 0.52, 6, false);
  for (let i = 0; i < 6; i++) {
    const a = tau * i / 6;
    pole(lamp, '#b06345', [0.2 * Math.sin(a), h + 0.094, 0.2 * Math.cos(a)], [0.28 * Math.sin(a), h + 0.646, 0.28 * Math.cos(a)], 0.017);
  }
  cylinder(lamp, blue, 0, h + 0.766, 0, 0, 0.392, 0.295, 6);
  gem(lamp, gold, 0, h + 0.939, 0, 0.059, 0.096, 0.059);
  glow(lamp, 0, h + 0.366, 0, 2.79, '#ff9744', 1.02);
}

function flowers(p, x, z, scale) {
  p.userData.shadows.push([x, z, scale * 1.29]);
  const shrub = group(p, x, 0, z);
  shrub.scale.setScalar(scale);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4;
    const x = 0.37 * Math.sin(a), z = 0.4 * Math.cos(a);
    gem(shrub, ['#136665', '#398364', '#269577'][i % 3], x, 0.196, z, 0.429, 0.36, 0.454);
    const bloom = group(shrub, x, 0.559, z);
    bloom.rotation.y = a;
    bloom.rotation.x = -1.08;
    const petal = ['#ff667c', '#ffbad1', '#ffb138'][i % 3];
    for (let j = 0; j < 5; j++) {
      gem(bloom, petal, Math.cos(j * 1.257) * 0.085, Math.sin(j * 1.257) * 0.085, 0, 0.077, 0.076, 0.052);
    }
    gem(bloom, cream, 0, 0, 0.046, 0.066, 0.061, 0.043, false);
  }
}

function cottage(p, x, z, angle, color) {
  p.userData.shadows.push([x, z, 3.69]);
  const shop = group(p, x, 0, z);
  shop.rotation.y = angle;
  box(shop, '#f8b684', 0, 1.199, 0, 3.55, 2.4, 2.72);
  box(shop, '#a15049', 0, 0.261, 0, 3.68, 0.521, 2.86);
  for (let s = -1; s <= 1; s += 2) {
    box(shop, color, 0, 2.836, s * 0.904, 4.136, 0.194, 2.25).rotation.x = s * 0.57;
    box(shop, wood, s * 1.625, 1.24, 1.373, 0.147, 2.48, 0.163);
    box(shop, wood, s * 1.79, 1.334, 0, 0.055, 1.382, 1.47);
    box(shop, '#ffcf80', s * 1.821, 1.34, 0, 0.044, 1.159, 1.236, false);
    box(shop, wood, s * 1.86, 1.34, 0, 0.04, 1.164, 0.075);
  }
  box(shop, '#ffe7a0', 0, 1.5, 1.368, 2.592, 1.249, 0.067, false);
  box(shop, wood, 0, 0.881, 1.528, 3.18, 0.133, 0.519);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.398, c = i % 2 ? '#ffecba' : color;
    box(shop, c, x, 2.311, 1.607, 0.402, 0.148, 1.11).rotation.x = 0.461;
    box(shop, c, x, 2.019, 2.077, 0.402, 0.246, 0.102);
    gem(shop, cream, x, 1.894, 2.096, 0.065, 0.079, 0.064, false);
    gem(shop, flags[(i + 4) % 5], x * 0.82, 1.141, 1.636, 0.145, 0.195, 0.134);
  }
  for (const x of [-0.46, 0.46]) box(shop, wood, x, 1.448, 1.411, 0.062, 1.174, 0.06);
  glow(shop, 0, 1.581, 1.747, 5.272, '#ffb344', 0.62);
}

function pier(p) {
  for (let i = 0; i < 26; i++) box(p, i % 2 ? '#b06146' : '#c87956', 0, -0.078, -18.03 - i * 0.41, 3.65, 0.168, 0.394);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = s * 1.751, z = -18 - i * 2.086;
      cylinder(p, wood, x, 0, z, 0.108, 0.132, 1.92);
      cylinder(p, gold, x, 0.932, z, 0.139, 0.145, 0.103);
      gem(p, cream, x, 1.101, z, 0.138, 0.171, 0.138, false);
      glow(p, x, 1.101, z, 1.712);
      if (i) cord(p, '#ffca92', [[x, 0.785, z], [x, 0.342, z + 1.043], [x, 0.785, z + 2.086]], 0.035);
    }
  }
  box(p, wood, 0.911, 0.42, -26.69, 0.865, 0.841, 0.813);
  box(p, gold, 0.911, 0.732, -26.69, 0.902, 0.08, 0.869);
  box(p, rose, 0.911, 0.865, -26.69, 0.592, 0.047, 0.405);
  heart(p, cream, 0.911, 1.325, -26.69, 0.279);
  glow(p, 0.911, 1.341, -26.69, 1.696, '#ff6683', 0.95);
}

function campfire(scene, p) {
  const fire = group(p, 14, 0, 8.3);
  for (let i = 0; i < 13; i++) {
    const a = i * tau / 13;
    gem(fire, i % 3 ? '#88677b' : '#c59a91', Math.sin(a), 0.178, Math.cos(a), 0.308, 0.253, 0.267);
    pole(fire, '#9e5141', [Math.sin(a) * 0.807, 0.184, Math.cos(a) * 0.807], [0, 0.714, 0], 0.127);
  }
  for (const x of [-1, 1]) pole(fire, wood, [-1.62, 0.255, x * 1.7], [1.62, 0.255, x * 1.7], 0.269, 0.269, 10);
  spot(scene, 14, 0.028, 8.291, 6, 6, '#ff6626', 0.67, true);
  const flames = group(scene, 14, 0.449, 8.3);
  for (let i = 0; i < 18; i++) {
    const x = Math.cos(i * 2.4) * rand() * 0.43, z = Math.sin(i * 2.4) * rand() * 0.41;
    const h = 0.6 + rand() * 0.69;
    cylinder(flames, i % 3 ? '#ffb43c' : '#fff69e', x, h * 0.5, z, 0, 0.262, h, 7, false).rotation.z = x;
  }
  glow(flames, 0, 0.466, 0, 4.561, '#ff7027', 1.53);
  return bake(flames);
}

function littleStage(p) {
  const stage = group(p, 11, 0, -1.7);
  box(stage, '#a75658', 0, 1.958, 0, 4.16, 3.898, 0.213);
  box(stage, '#955375', 0, 1.91, 0.118, 3.941, 3.64, 0.151);
  garland(stage, [-2.2, 3.86, 0.24], [2.2, 3.86, 0.24], 0.32, 10, true);
  const title = canvas(512, 128, ctx => {
    ctx.font = 'italic 79px Georgia, serif';
    ctx.fillStyle = '#fff5b8';
    ctx.textAlign = 'center';
    ctx.fillText('You or me?', 256, 96);
  });
  picture(stage, title, 0, 2.795, 0.216, 3.541, 0.885, true);
  for (const s of [-1, 1]) {
    const c = s === -1 ? mint : rose;
    cylinder(stage, c, s * 0.821, 0.049, 1.423, 0.728, 0.807, 0.102);
    heart(stage, c, s * 0.821, 1.121, 0.276, 0.601);
    glow(stage, s * 0.821, 1.116, 0.3, 2.311, c);
  }
}

function photoGlobe(scene) {
  const globe = group(scene, 0, 10.36, 0);
  const album = canvas(1200, 600);
  const map = texture(album);
  cylinder(globe, gold, 0, -0.981, 0, 0.027, 0.037, 2.164);
  cylinder(globe, gold, 0, 1.51, 0, 0.022, 0.05, 0.734);
  ball(globe, cream, 0, 1.885, 0, 0.087, 0.087, 0.087, false);
  glow(globe, 0, 1.885, 0, 1.35);
  mesh(globe, new T.SphereGeometry(1.306, 48, 32), new T.MeshBasicMaterial({ map }), 0, 0, 0);
  bake(globe);
  return {
    globe,
    decorate(photos) {
      const ctx = album.getContext('2d');
      ctx.fillStyle = '#ffe5aa';
      ctx.fillRect(0, 0, album.width, album.height);
      for (let i = 0; i < 72; i++) {
        ctx.drawImage(photos[i % photos.length].image, i % 12 * 100 + 4, Math.floor(i / 12) * 100 + 4, 92, 92);
      }
      map.needsUpdate = true;
    }
  };
}

function balloonArch(scene) {
  const arch = group(scene);
  const colors = ['#ff4561', '#ffba24', '#30b9b2', '#9964de', '#fff3d8', '#ff8197'];
  for (let i = 0; i <= 34; i++) {
    const a = Math.PI * i / 34;
    const x = 4.66 * Math.cos(a), y = 1.26 + 5.018 * Math.sin(a);
    const r = 0.316 + 0.061 * Math.cos(i * 4.465);
    ball(arch, colors[i % colors.length], x, y, 0.17 * Math.sin(i), r, r * 1.13, r);
    if (i % 2 === 0) {
      ball(arch, colors[(i + 3) % colors.length], x * 1.079, y * 1.04, -0.124, 0.242, 0.274, 0.242);
      gem(arch, cream, x * 0.933, y * 0.943, 0.173, 0.056, 0.062, 0.056, false);
      glow(arch, x * 0.933, y * 0.943, 0.173, 0.88);
    }
  }
  for (const s of [-1, 1]) cylinder(arch, gold, s * 4.66, 0.63, 0, 0.046, 0.07, 1.26);
  return bake(arch);
}

function arcadeCabinet(land) {
  const booth = group(land, 6.68, 0, 7.36);
  booth.rotation.y = -0.32;
  land.userData.shadows.push([6.68, 7.36, 2.4]);
  const violet = '#382757', teal = '#69ffdd', pink = '#ff80b0';
  box(booth, violet, 0, 1.35, 0, 2.25, 2.7, 1.14);
  box(booth, '#16113a', 0, 1.85, 0.586, 1.98, 1.12, 0.08);
  box(booth, violet, 0, 0.97, 0.287, 2.24, 0.326, 1.457);
  box(booth, pink, 0, 0.989, 1.019, 2.24, 0.046, 0.028, false);
  box(booth, '#241633', 0, 2.816, 0, 2.481, 0.601, 1.42);
  const title = canvas(512, 110, ctx => {
    ctx.font = '900 91px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffecb0';
    ctx.shadowColor = '#ff7484';
    ctx.shadowBlur = 14;
    ctx.fillText('ARCADE', 256, 89);
  });
  picture(booth, title, 0, 2.822, 0.72, 2.41, 0.513, true);
  heart(booth, pink, 0, 1.864, 0.695, 0.66);
  glow(booth, 0, 1.88, 0.78, 2.113, pink);
  for (const s of [-1, 1]) {
    const tint = s === -1 ? teal : pink;
    box(booth, tint, s * 1.08, 1.319, 0.575, 0.056, 2.46, 0.054, false);
    box(booth, tint, 0, 2.817 + 0.278 * s, 0.716, 2.448, 0.042, 0.035, false);
    box(booth, tint, s * 0.776, 1.733, 0.65, 0.084, 0.447, 0.048, false);
    pole(booth, cream, [s * 0.746, 1.13, 0.834], [s * 0.746, 1.321, 0.834], 0.028);
    ball(booth, tint, s * 0.746, 1.321, 0.834, 0.089, 0.089, 0.089, false);
    for (let i = 0; i < 3; i++) cylinder(booth, [tint, gold, cream][i], s * (0.195 + 0.159 * i), 1.143, 0.828, 0.063, 0.063, 0.056, 10, false);
    glow(booth, s * 1.06, 2.773, 0.779, 1.81, tint, 0.68);
  }
}

export function island(scene) {
  const land = group(scene);
  land.userData.shadows = [];
  land.userData.palms = [];
  const time = sea(scene);
  cylinder(land, '#e7af91', 0, -0.435, 0, 21.442, 21.873, 0.81, 128);
  const updateClock = clockTower(land);
  pier(land);
  const flames = campfire(scene, land);
  littleStage(land);
  arcadeCabinet(land);
  for (const [x, z, h] of [[-9.9, 4.1, 4.31], [7.6, 5, 5.9], [-9.6, 10.1, 5.2], [9.5, 11.4, 6.3],
    [-7.74, 14.6, 5.9], [6.94, 14.4, 5.7], [-14, -5, 5.5], [12.6, -5, 5.1]]) {
    palm(land, x, z, h, x > 0 ? Math.PI : 0);
  }
  for (let i = 0; i < 25; i++) {
    const a = (i + 0.24) * tau / 25;
    const x = Math.sin(a) * 19.48, z = Math.cos(a) * 19.48;
    const path = Math.abs(x) < (z > 0 ? 6.3 : 3.2);
    const cove = x < -16 && z > 1 && z < 9;
    if (!path && !cove) palm(land, x, z, 3.8 + rand() * 2.11, a);
    const d = 21.459 + rand() * 0.68;
    if (Math.abs(x) > 3) gem(land, i % 2 ? '#696582' : '#716182', d * Math.sin(a), -0.131, d * Math.cos(a), 0.56 + rand(), 0.236 + rand() * 0.66, 0.751);
  }
  for (const data of cottages) cottage(land, ...data);
  for (const s of [-1, 1]) {
    const post = (x, z, h) => {
      cylinder(land, gold, x * s, h / 2, z, 0.055, 0.082, h);
      gem(land, cream, x * s, h, z, 0.13, 0.154, 0.13, false);
      glow(land, x * s, h, z, 1.113);
      return [x * s, h, z];
    };
    const high = post(4.16, 9.3, 5.411);
    const low = post(3.43, 3.4, 4.31);
    garland(land, high, low, 0.791, 10);
    garland(land, low, [1.303 * s, 5.967, 1.339], 0.804, 8);
    garland(land, high, [11.67 * s, 4.851, 6.57], 1.728, 15);
    garland(land, low, [10.67 * s, 4.172, -1.321], 1.198, 12, true);
    garland(land, [1.18 * s, 5.77, -1.297], [7.91 * s, 4.591, -10], 1.381, 11);
    garland(land, [4.51 * s, 5.662, 15.3], high, 0.872, 9);
    for (const z of [6.6, 10.8, 15.5]) {
      lantern(land, 2.963 * s, z, z === 10.8 ? 2.45 : 1.09);
      flowers(land, 3.551 * s, z + 0.237, 0.85);
      flowers(land, 3.286 * s, z - 0.579, 0.67);
    }
    for (const z of [13.1, 14.18, 16.42, 17.02]) flowers(land, s * (3.46 + rand() * 0.5), z, 0.85 + rand() * 0.47);
  }
  for (let i = 0; i < 14; i++) {
    const a = i * tau / 14;
    if (Math.abs(Math.sin(a)) < 0.17 || Math.abs(Math.cos(a)) < 0.1) continue;
    lantern(land, 13.37 * Math.cos(a), 13.37 * Math.sin(a), 1.85);
    flowers(land, 13.36 * Math.cos(a + 0.073), 13.36 * Math.sin(a + 0.073), 1.04);
  }
  for (let j = 0; j < 80; j++) {
    const a = rand() * tau, r = rand() * 10 + 7.2;
    const x = r * Math.cos(a), z = r * Math.sin(a);
    if (Math.abs(r - 11.62) < 1.7 || Math.abs(x) < 3.4 || Math.abs(z) < 2.4) continue;
    for (let k = 0; k < 5; k++) {
      const blade = gem(land, k % 2 ? '#47945b' : '#368560', x + rand() * 0.348, 0.143, z, 0.073, 0.267, 0.067);
      blade.rotation.z = (k - 2) * 0.348;
    }
  }
  const frames = [-1, 1].map(s => {
    const frame = group(land, s * 4.34, 0, 7.731);
    frame.rotation.y = -s * 0.392;
    for (const d of [-1, 1]) cylinder(frame, wood, d * 0.847, 1.33, 0, 0.054, 0.064, 2.66);
    box(frame, gold, 0, 2.654, 0, 1.923, 0.083, 0.078);
    box(frame, '#fff8dc', 0, 1.65, 0, 1.352, 1.58, 0.061);
    heart(frame, rose, 0, 1.007, 0.066, 0.16);
    return picture(frame, canvas(2, 2), 0, 1.752, 0.035, 1.211, 1.211);
  });
  const map = texture(pavement(land.userData.shadows));
  map.repeat.set(21.442 / 22, 21.442 / 22);
  map.offset.set(0.01268, 0.01268);
  const sand = mesh(land, new T.CircleGeometry(21.442, 128), new T.MeshBasicMaterial({ map }), 0, 0, 0);
  sand.rotation.x = -Math.PI / 2;
  bake(land);
  const { globe, decorate } = photoGlobe(scene);
  const arch = balloonArch(scene);
  const sight = new T.Line3(), nearest = new T.Vector3();
  return {
    frames, decorate,
    clearView(from, to) {
      sight.set(from, to);
      for (const { tree, crown, trunk } of land.userData.palms) {
        tree.visible = sight.closestPointToPoint(trunk, true, nearest).distanceToSquared(trunk) > 1.95 &&
          sight.closestPointToPoint(crown, true, nearest).distanceToSquared(crown) > 6.76;
      }
    },
    animate(t, seconds, mode, elapsed, compact) {
      updateClock(seconds);
      globe.visible = ['walk', 'boat', 'balloon'].includes(mode);
      globe.rotation.y = t * 0.307;
      arch.visible = mode === 'midnight' && elapsed >= 10;
      if (arch.visible) {
        const rise = Math.min(1, (elapsed - 10) / 2.1);
        arch.position.set(0, 0, 8.65);
        arch.scale.set(1, (compact ? 1.19 : 1.014) * (1 - (1 - rise) ** 3), 1);
      }
      time.value = t;
      flames.scale.y = 1 + Math.sin(t * 8) * 0.16 + Math.cos(t * 19) * 0.096;
      flames.rotation.y = t * 1.314;
    }
  };
}
