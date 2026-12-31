import { group, ball, cylinder, box, cord, ring, heart, bake, spot, tau } from './art.js';

const skin = '#ffc093';
const dark = '#301828';
const leather = '#723a31';
const wool = '#ffe0a4';
const berry = '#ce315f';

function makeHead(parent, pink) {
  const head = group(parent, 0, 1.68, 0.02);
  const eyes = group(head, 0, -0.021, 0);
  const hair = pink ? '#512335' : '#381f2a';
  const light = pink ? '#712f39' : '#57302d';
  ball(head, skin, 0, 0, 0, 0.49, 0.48, 0.46);
  ball(head, hair, 0, 0.08, -0.12, 0.54, 0.52, 0.45);
  ball(head, '#f8a57a', 0, -0.09, 0.456, 0.044, 0.03, 0.026);
  cord(head, '#983645', [[-0.083, -0.154, 0.425], [0, -0.18, 0.431], [0.083, -0.154, 0.425]], 0.012);
  for (const s of [-1, 1]) {
    ball(head, skin, s * 0.46, -0.06, 0, 0.09, 0.115, 0.08);
    ball(head, '#ff907c', s * 0.30, -0.115, 0.354, 0.087, 0.044, 0.02).rotation.y = s * 0.69;
    const eye = group(eyes, s * 0.205, 0, 0.414);
    eye.rotation.y = s * 0.43;
    ball(eye, '#fff1d4', 0, 0, -0.007, 0.092, 0.113, 0.034);
    ball(eye, dark, 0, 0.01, 0.012, 0.075, 0.104, 0.035);
    ball(eye, '#904131', 0, -0.045, 0.034, 0.047, 0.037, 0.012);
    ball(eye, '#fffaff', -0.027, 0.052, 0.049, 0.024, 0.024, 0.012, false);
    ball(eye, '#fffaff', 0.031, -0.024, 0.049, 0.012, 0.012, 0.009, false);
    const brow = group(head, s * 0.205, -0.021, 0.414);
    brow.rotation.y = eye.rotation.y;
    cord(brow, hair, [[-0.08, 0.14, -0.028], [0, 0.169, -0.018], [0.082, 0.144, -0.028]], 0.018);
    if (pink) {
      cord(eye, dark, [[s * 0.065, 0.04, 0.02], [s * 0.096, 0.064, 0], [s * 0.11, 0.089, 0]], 0.009);
      ball(head, '#ffc459', s * 0.49, -0.146, 0.06, 0.035);
    }
    ball(head, hair, s * 0.454, 0.116, 0.13, 0.071, 0.22, 0.129).rotation.z = s * 0.13;
  }
  if (pink) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 3.55;
      const x = Math.sin(a) * 0.423, z = -Math.cos(a) * 0.41;
      const y = -0.45 + Math.cos(2 * i) * 0.07;
      ball(head, i % 3 ? hair : light, x, -0.24, z, 0.159, 0.422, 0.156).rotation.z = Math.sin(i) * 0.11;
      ball(head, hair, x * 1.05, y, z - 0.044, 0.158, 0.24, 0.146).rotation.z = Math.cos(i) * 0.4;
      ball(head, light, x * 1.11, y - 0.134, z - 0.087, 0.14, 0.101, 0.118);
    }
    ball(head, hair, -0.23, 0.24, 0.337, 0.306, 0.126, 0.104).rotation.z = 0.45;
    ball(head, light, 0.277, 0.23, 0.334, 0.251, 0.128, 0.103).rotation.z = -0.68;
    const hat = group(head, 0, 0.24, -0.03);
    hat.rotation.x = -0.19;
    hat.rotation.z = -0.08;
    ball(hat, '#ee477e', 0, 0.058, 0, 0.571, 0.416, 0.57);
    cylinder(hat, '#fa6997', 0, 0.051, 0, 0.592, 0.575, 0.165, 40);
    for (let i = 0; i < 48; i++) {
      const a = tau * i / 48;
      ball(hat, '#ff79a2', Math.sin(a) * 0.583, 0.058, Math.cos(a) * 0.583, 0.014, 0.073, 0.014);
      if (i % 4 === 0) {
        cord(hat, '#ff6994', [0.15, 0.25, 0.36, 0.427].map(y => {
          const r = 0.572 * Math.sqrt(1 - ((y - 0.058) / 0.416) ** 2);
          return [r * Math.sin(a), y, r * Math.cos(a)];
        }), 0.011);
      }
    }
    ball(hat, '#ff91af', 0, 0.527, -0.032, 0.169);
    for (let i = 0; i < 18; i++) {
      ball(hat, '#ffabc2', 0.122 * Math.cos(i * 2.4), 0.53 + 0.09 * Math.cos(i), 0.122 * Math.sin(i * 2.4), 0.064);
    }
    heart(hat, '#fff1b8', 0, 0.05, 0.593, 0.105);
  } else {
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * tau;
      const y = 0.17 + 0.125 * Math.cos(a) + 0.052 * Math.sin(5 * a);
      const lock = ball(head, i % 4 ? hair : light, Math.sin(a) * 0.371, y, Math.cos(a) * 0.362,
        0.193, 0.221 + 0.034 * Math.sin(i), 0.175);
      lock.rotation.z = 0.53 * Math.sin(2 * a);
    }
    for (let i = 0; i < 7; i++) {
      ball(head, i % 2 ? hair : light, (i - 3) * 0.13, 0.412 - Math.abs(i - 3) * 0.032,
        -0.06 + 0.141 * Math.cos(i * 3), 0.135, 0.22, 0.204).rotation.z = -0.75;
    }
    ball(head, hair, -0.076, 0.361, 0.378, 0.291, 0.14, 0.141).rotation.z = 0.4;
    ball(head, light, 0.087, 0.52, -0.098, 0.128, 0.217, 0.133).rotation.z = -0.94;
    cord(head, hair, [[0, 0.47, 0], [-0.06, 0.68, 0.01], [-0.18, 0.69, 0.03]], 0.023);
  }
  bake(eyes);
  return { head: bake(head), eyes };
}

export function character(parent, index) {
  const pink = index === 1;
  const coat = pink ? '#ffc27c' : '#087c81';
  const trim = pink ? '#b45c4b' : '#094659';
  const sleeve = pink ? '#ffce90' : '#129696';
  const scarf = pink ? berry : wool;
  const root = group(parent);
  const body = group(root);
  body.scale.setScalar(pink ? 0.864 : 0.936);
  const torso = group(body);
  const { head, eyes } = makeHead(body, pink);
  const shadow = spot(root, 0, 0.025, 0, 1.52, 0.91);
  cylinder(torso, coat, 0, 0.872, 0, 0.277, 0.372, 0.676, 24);
  ball(torso, coat, 0, 1.118, 0, 0.348, 0.212, 0.331);
  cylinder(torso, trim, 0, 0.556, 0, 0.373, 0.37, 0.046, 24);
  cylinder(torso, sleeve, 0, 0.602, 0, 0.373, 0.375, 0.046, 24);
  box(torso, trim, 0, 0.85, 0.334, 0.026, 0.55, 0.015).rotation.x = -0.136;
  for (let i = 0; i < 3; i++) ball(torso, '#ffbe54', 0.041, 0.72 + i * 0.153, 0.36 - i * 0.022, 0.033);
  if (!pink) {
    ball(torso, '#0a636f', 0, 1.045, -0.223, 0.394, 0.27, 0.242);
    cord(torso, sleeve, [[-0.317, 1.194, -0.215], [-0.235, 1.01, -0.398], [0, 0.92, -0.442],
      [0.235, 1.01, -0.398], [0.317, 1.194, -0.215]], 0.036);
  }
  ball(torso, scarf, 0, 1.236, 0, 0.409, 0.147, 0.399);
  ring(torso, scarf, 0, 1.249, 0, 0.319, 0.099).rotation.x = Math.PI / 2;
  const tail = group(torso, 0.18, 1.228, 0.319);
  tail.rotation.z = 0.13;
  tail.rotation.x = -0.13;
  box(tail, scarf, 0, -0.227, 0, 0.147, 0.454, 0.063);
  box(tail, pink ? '#ff7b92' : '#d8754a', 0, -0.394, 0, 0.151, 0.03, 0.067);
  for (let i = -2; i < 3; i++) box(tail, scarf, i * 0.029, -0.47, 0, 0.016, 0.066, 0.044);
  const limbs = [-1, 1].map(s => {
    const arm = group(body, s * 0.311, 1.106, 0);
    ball(arm, sleeve, 0, -0.163, 0, 0.13, 0.256, 0.144);
    cylinder(arm, trim, 0, -0.341, 0, 0.112, 0.107, 0.077);
    ball(arm, skin, 0, -0.436, 0.021, 0.093, 0.111, 0.101);
    ball(arm, skin, -s * 0.065, -0.424, 0.074, 0.051);
    const leg = group(body, s * 0.156, 0.647, 0);
    cylinder(leg, pink ? '#502f49' : '#292846', 0, -0.228, 0, 0.139, 0.106, 0.43);
    ball(leg, leather, 0, -0.53, 0.061, 0.135, 0.117, 0.189);
    ball(leg, '#311c31', 0, -0.593, 0.066, 0.139, 0.053, 0.191);
    cylinder(leg, leather, 0, -0.446, 0, 0.128, 0.122, 0.143);
    cylinder(leg, pink ? wool : '#9a4f33', 0, -0.385, 0, 0.133, 0.135, 0.067);
    return { s, arm: bake(arm), leg: bake(leg) };
  });
  bake(torso);
  let stride = 0;
  function pose(time, { speed = 0, held = false, sit = false, embrace = false, look = 0, wave = false, swapHands = false } = {}) {
    const breath = Math.sin(time * 2.54 + index);
    const blink = (time + index * 1.63) % (4.73 + index * 0.46);
    eyes.scale.y = Math.min(1, 0.09 + Math.abs(blink - 3.89) * 11);
    stride += speed;
    const step = Math.sin(stride);
    body.position.y = 0.009 * breath + Math.abs(step) * Math.min(0.073, speed * 1.5);
    head.rotation.set(-0.055 + 0.027 * breath - (embrace ? 0.11 : 0), look, (pink ? 1 : -1) * (embrace ? 0.23 : 0.036 * Math.cos(time)));
    shadow.visible = !sit && root.position.y < 0.06;
    for (const { s, arm, leg } of limbs) {
      const swing = s * step * Math.min(speed * 9, 0.63);
      leg.rotation.x = sit ? -1.32 + 0.09 * breath : swing;
      const inner = (pink ? 1 : -1) * (swapHands ? -1 : 1);
      const linked = held && s === inner;
      arm.rotation.set(embrace ? -1.342 : sit ? -0.91 : linked ? -0.13 : -swing - 0.057, 0,
        s * (embrace ? 0.26 : linked ? 0.538 : 0.173 + breath * 0.022));
      if (wave && s !== inner) arm.rotation.z = s * (2.07 + 0.35 * Math.sin(time * 9));
    }
  }
  return { root, pose };
}
