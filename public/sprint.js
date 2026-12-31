import * as T from 'three';
import { bake, ball, box, clamp, cord, cylinder, gem, glow, group, heart, mesh, pole, ring, smooth, tau } from './art.js';
import { track } from './minigames.js';

const water = -0.37;
const teal = '#4df8e4', coral = '#ff648e', gold = '#ffc640', ivory = '#fff6b9';
const laneX = lane => (lane - 1) * track.laneWidth;

function skiff(parent, tint) {
  const boat = group(parent);
  ball(boat, '#1c2044', 0, 0.107, 0, 0.628, 0.218, 1.214);
  ball(boat, tint, 0, 0.26, 0, 0.629, 0.207, 1.217);
  ball(boat, '#3a234d', 0, 0.419, 0.168, 0.42, 0.141, 0.561);
  ball(boat, ivory, 0, 0.533, -0.751, 0.378, 0.109, 0.437);
  pole(boat, '#312138', [-0.441, 0.773, -0.334], [0.441, 0.773, -0.334], 0.037);
  pole(boat, '#312138', [0, 0.773, -0.334], [0, 0.371, -0.574], 0.054);
  for (const s of [-1, 1]) {
    ball(boat, tint, 0.497 * s, 0.286, 0.39, 0.172, 0.174, 0.757);
    cord(boat, ivory, [[0, 0.307, -1.227], [s * 0.534, 0.247, -0.708], [s * 0.673, 0.266, 0.279], [s * 0.568, 0.317, 0.966]], 0.026, false);
    const x = 0.418 * s;
    ring(boat, '#403357', x, 0.235, 1.022, 0.15, 0.05);
    ball(boat, ivory, x, 0.238, 1.038, 0.127, 0.127, 0.064, false);
    glow(boat, x, 0.23, 1.16, 1.349, tint, 1.3);
  }
  heart(boat, ivory, 0, 0.426, 0.957, 0.24);
  bake(boat);
  const wake = group(boat);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const d = 0.153 * i;
      gem(wake, i % 3 ? tint : '#ebffff', s * (0.39 + d * 0.211 + 0.092 * Math.sin(i * 4)), 0.063, 1.03 + d,
        (15 - i) * 0.0093, 0.033, 0.19, false);
    }
  }
  return { boat, wake: bake(wake) };
}

function courseLights(parent) {
  const edges = group(parent);
  for (const s of [-1, 1]) {
    const tint = s === -1 ? teal : coral;
    box(edges, tint, 4.58 * s, 0.062, -42, 0.041, 0.04, 121, false);
    for (let i = 0; i < 20; i++) {
      const z = 13 - i * 6;
      box(edges, '#6aceef', s * 1.5, 0.039, z, 0.048, 0.028, 2.39, false);
      cylinder(edges, '#343868', s * 4.58, 0.126, z, 0.168, 0.235, 0.37);
      gem(edges, tint, s * 4.58, 0.41, z, 0.157, 0.224, 0.157, false);
      glow(edges, s * 4.58, 0.422, z, 1.95, tint);
      if (i % 3 !== 0) continue;
      const tower = group(edges, s * 6.62, 0, z);
      gem(tower, '#483567', 0, -0.28, 0, 1.62, 0.756, 1.48);
      for (let j = -1; j <= 1; j++) {
        const height = j === 0 ? 2.38 : 1.401;
        const crystal = group(tower, j * 0.501, 0.33, j * 0.287);
        crystal.rotation.z = -j * 0.26;
        cylinder(crystal, j ? '#965bcc' : '#409fc4', 0, height / 2, 0, 0.365, 0.241, height, 6);
        cylinder(crystal, j ? coral : teal, 0, height + 0.311, 0, 0, 0.368, 0.633, 6);
        glow(crystal, 0, height + 0.483, 0, 2.318, j ? coral : teal);
      }
      pole(tower, gold, [0, 0.3, 0], [0, 4.97, 0], 0.055);
      gem(tower, ivory, 0, 4.996, 0, 0.125, 0.204, 0.125, false);
      const flag = new T.BufferGeometry();
      flag.setAttribute('position', new T.Float32BufferAttribute([0, 4.93, 0, 0, 3.74, 0, s * 2.13, 4.23, 0.248], 3));
      flag.computeVertexNormals();
      mesh(tower, flag, tint, 0, 0, 0, false);
    }
  }
  return bake(edges);
}

function starGate(parent, shape) {
  const star = group(parent);
  mesh(star, shape, gold, 0, 0, 0, false);
  mesh(star, shape, ivory, 0, 0, 0.095, false).scale.setScalar(0.74);
  glow(star, 0, 0, 0.333, 4.384, '#ffbd1b', 1.11);
  for (let i = 0; i < 5; i++) {
    gem(star, ivory, Math.sin(i * 2.4) * 1.03, Math.cos(i * 2.4) * 0.879, 0, 0.058, 0.121, 0.058, false);
  }
  return bake(star);
}

function buoy(parent) {
  const node = group(parent);
  cylinder(node, '#241d42', 0, 0.092, 0, 0.828, 0.875, 0.31);
  cylinder(node, '#d43152', 0, 0.764, 0, 0.496, 0.778, 1.27, 12);
  cylinder(node, '#fff2dc', 0, 0.457, 0, 0.707, 0.747, 0.18, 12);
  cylinder(node, '#ff3146', 0, 1.382, 0, 0.52, 0.542, 0.101, 12, false);
  gem(node, '#ff5328', 0, 1.558, 0, 0.178, 0.188, 0.178, false);
  glow(node, 0, 1.62, 0, 2.48, '#ff2626', 1.19);
  for (const s of [-1, 1]) box(node, '#fff7de', 0, 0.944, 0.648, 0.14, 0.806, 0.055, false).rotation.z = s * Math.PI / 4;
  return bake(node);
}

function finishLine(parent) {
  const arch = group(parent);
  for (const s of [-1, 1]) {
    cylinder(arch, gold, 4.453 * s, 2.73, 0, 0.082, 0.133, 5.68);
    for (let i = 0; i < 8; i++) {
      gem(arch, ivory, s * 4.453, i * 0.783, 0, 0.119, 0.119, 0.119, false);
      glow(arch, s * 4.453, i * 0.783, 0, 0.921);
    }
  }
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 2; j++) {
      const x = (i - 9.5) * 0.445;
      const c = (i + j) % 2 ? '#302049' : ivory;
      box(arch, c, x, 4.48 + j * 0.447, 0, 0.446, 0.448, 0.087, false);
      box(arch, c, x, 0.047, j * 0.443, 0.446, 0.04, 0.446, false);
    }
  }
  heart(arch, coral, 0, 5.509, 0, 1.245);
  glow(arch, 0, 5.51, 0, 3.76, coral);
  return bake(arch);
}

export function speedway(scene) {
  const root = group(scene, 0, water, -75);
  const lights = courseLights(root);
  const finish = finishLine(root);
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = tau * i / 10, r = i % 2 ? 0.421 : 0.913;
    if (i === 0) shape.moveTo(0, r);
    else shape.lineTo(r * Math.sin(a), r * Math.cos(a));
  }
  shape.closePath();
  const star = new T.ExtrudeGeometry(shape, { depth: 0.111, bevelSize: 0.039, bevelThickness: 0.026, bevelSegments: 1 });
  const gates = Array.from({ length: 4 }, () => ({ prize: starGate(root, star), hazard: buoy(root) }));
  const craft = [skiff(root, teal), skiff(root, coral)];
  const anchor = new T.Vector3();
  return {
    root,
    draw(round, who, t, now, place) {
      const { boats } = round.frame;
      const me = boats[who];
      const z = me.z;
      lights.position.z = z % 18;
      finish.position.z = z - track.finish;
      finish.visible = finish.position.z > -85;
      gates.forEach(({ prize, hazard }, i) => {
        const gate = me.gate + i;
        const row = round.course[gate];
        prize.visible = hazard.visible = !!row;
        if (!row) return;
        const depth = z - track.first - gate * track.gap;
        prize.position.set(laneX(row[0]), 1.187 + 0.117 * Math.cos(t * 4.7 + i), depth);
        prize.rotation.set(-0.22, 0.512 * Math.sin(t * 4.47), t * 0.675);
        hazard.position.set(laneX(row[1]), 0.037 * Math.sin(t * 3.78), depth);
        hazard.rotation.z = 0.055 * Math.sin(t * 3.71);
      });
      const sideBySide = (1 - smooth(Math.abs(boats[0].z - boats[1].z) / 2.68)) *
        (1 - smooth(Math.abs(boats[0].x - boats[1].x)));
      boats.forEach((racer, i) => {
        const { boat, wake } = craft[i];
        const gap = z - racer.z;
        const x = laneX(racer.x) + (i ? 1 : -1) * 0.681 * sideBySide;
        const turn = clamp(racer.lane - racer.x, -1, 1);
        const bump = racer.effect < 0 ? 0.098 * Math.sin(t * 27) : 0;
        boat.position.set(x, 0.039 * Math.sin(6 * t + i), gap);
        boat.rotation.set(racer.effect > 0 ? 0.098 : 0, -turn * 0.257, -turn * 0.193 + bump);
        wake.visible = now > round.start;
        wake.scale.z = 0.926 + 0.209 * Math.sin(t * 26) + racer.effect * 0.408;
        boat.visible = gap < 3.4;
        anchor.copy(boat.position).add(root.position);
        anchor.y += 0.136;
        place(i, anchor, Math.PI + boat.rotation.y, { sit: true, wave: round.winner === i });
      });
    }
  };
}
