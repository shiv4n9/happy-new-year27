import * as T from 'three';
import { bake, ball, box, cord, cylinder, gem, glow, group, heart, mesh, pole, ring, tau } from './art.js';
import { garland } from './island.js';

export function moonSwing(parent) {
  const seat = group(parent);
  const gold = '#ffc677', ivory = '#fff1b0';
  for (let i = -1; i <= 1; i++) box(seat, i ? '#ad5143' : '#d87946', 0, 0, i * 0.278, 2.97, 0.14, 0.257);
  for (const z of [-0.429, 0.429]) {
    cord(seat, gold, [[-1.57, 0.12, z], [-1.45, -0.07, z], [0, -0.13, z], [1.45, -0.07, z], [1.57, 0.12, z]], 0.053);
  }
  heart(seat, '#ff688b', 0, -0.144, 0.465, 0.265);
  glow(seat, 0, -0.16, 0.49, 1.19, '#ff649a');
  for (const s of [-1, 1]) {
    const anchor = 1.32 * s;
    for (const z of [-0.34, 0.34]) {
      pole(seat, gold, [anchor, 0, z], [s * 1.53, 1.26, 0], 0.036);
      ring(seat, gold, anchor, 0, z, 0.115, 0.034);
    }
    const path = [];
    for (let i = 0; i <= 36; i++) {
      const y = 1.26 + 0.199 * i;
      const x = s * (1.53 + i * 0.043);
      const a = i * 0.81;
      path.push([x + 0.078 * Math.sin(a), y, 0.078 * Math.cos(a)]);
      if (i % 2 === 0) {
        ball(seat, ivory, x, y, 0.038, 0.056, 0.068, 0.056, false);
        glow(seat, x, y, 0.046, 0.714, '#ffb03c', 0.95);
      } else {
        const side = i % 4 === 1 ? 1 : -1;
        gem(seat, side > 0 ? '#38b799' : '#167a70', x + 0.086 * side, y, 0, 0.064, 0.183, 0.087).rotation.z = -side * 0.91;
      }
    }
    cord(seat, '#179473', path, 0.034);
    pole(seat, gold, [s * 1.53, 1.26, 0], path.at(-1), 0.024);
    for (let i = 0; i < 9; i++) {
      const x = s * (0.81 + i * 0.092), y = 0.13 + Math.cos(i * 2.69) * 0.05;
      gem(seat, i % 2 ? '#22a77e' : '#16878a', x, y, 0.09, 0.15, 0.19, 0.147).rotation.z = i;
      for (let j = 0; j < 5; j++) {
        const a = tau * j / 5;
        gem(seat, i % 3 ? '#ff6d87' : '#ffb28e', x + 0.055 * Math.cos(a), y + 0.055 * Math.sin(a), 0.219, 0.05);
      }
      gem(seat, ivory, x, y, 0.252, 0.033, 0.033, 0.03, false);
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (0.53 + i * 0.399), y = i === 1 ? -0.69 : -0.459;
      pole(seat, gold, [x, -0.081, 0], [x, y, 0], 0.009);
      gem(seat, ivory, x, y, 0, 0.058, 0.157, 0.058, false);
      glow(seat, x, y, 0, 0.898, gold);
    }
  }
  return bake(seat);
}

export function balloon(parent) {
  const ride = group(parent);
  const palette = ['#f04875', '#ffbb59', '#ffedb4', '#19acb8', '#ffde91', '#f45f5c'];
  const profile = [
    [0.648, 3.084], [0.912, 3.633], [1.386, 4.441], [1.852, 5.268], [2.096, 6.06],
    [2.12, 6.72], [1.996, 7.315], [1.678, 7.886], [1.202, 8.249], [0.58, 8.461], [0.012, 8.5]
  ];
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12;
    const points = profile.map(([r, y]) => new T.Vector2(r, y));
    mesh(ride, new T.LatheGeometry(points, 6, a, tau / 12 + 0.002), palette[i % 6], 0, 0, 0);
    cord(ride, '#ffcb74', profile.map(([r, y]) => [r * Math.sin(a), y, r * Math.cos(a)]), 0.019);
    const arc = [-1, 0, 1].map(k => {
      const b = a + tau / 24 * (1 + k);
      return [1.874 * Math.sin(b), 5.28 + k * k * 0.23, 1.874 * Math.cos(b)];
    });
    cord(ride, '#ffe193', arc, 0.023, false);
    gem(ride, '#fff7b9', ...arc[0], 0.063, 0.092, 0.063, false);
    glow(ride, ...arc[0], 0.889);
  }
  for (const h of [3.03, 3.133]) ring(ride, '#ffcd75', 0, h, 0, 0.646, 0.042, false).rotation.x = Math.PI / 2;
  cylinder(ride, '#e4a65b', 0, 0.088, 0, 1.197, 1.107, 0.318, 20);
  const wall = new T.CylinderGeometry(1.392, 1.191, 0.54, 20, 1, true);
  mesh(ride, wall, '#df9450', 0, 0.508, 0);
  for (const [y, r] of [[0.034, 1.18], [0.481, 1.321], [0.78, 1.385]]) {
    ring(ride, '#884236', 0, y, 0, r, 0.086).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 20; i++) {
    const a = tau * i / 20;
    const x = Math.sin(a), z = Math.cos(a);
    pole(ride, '#ab6335', [x * 1.092, 0, z * 1.092], [x * 1.409, 0.805, z * 1.409], 0.022);
    gem(ride, '#fff5af', 1.381 * x, 0.871, 1.381 * z, 0.067, 0.067, 0.067, false);
    glow(ride, 1.381 * x, 0.871, 1.381 * z, 0.845);
  }
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) pole(ride, '#ffba6e', [s * 1.208, 0.77, d * 0.55], [s * 1.35, 4.66, d * 0.597], 0.029);
    heart(ride, '#fa4e68', 0, 0.45, s * 1.351, 0.383);
  }
  gem(ride, '#fff19c', 0, 2.873, 0, 0.22, 0.347, 0.22, false);
  glow(ride, 0, 2.968, 0, 4.643, '#ff9a2d', 1.287);
  return bake(ride);
}

export function boat(parent) {
  const ride = group(parent);
  for (const s of [-1, 1]) {
    const hull = [], triangles = [];
    const rail = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 12 - 1, x = s * (1 - t * t) ** 0.65 * 1.49, z = t * 3.144;
      const y = 0.375 + t ** 4 * 0.563;
      hull.push(x * 0.55, -0.45, z, x * 0.913, -0.04, z, x, y, z);
      if (i) {
        const k = i * 3;
        triangles.push(k - 3, k, k - 2, k - 2, k, k + 1, k - 2, k + 1, k - 1, k - 1, k + 1, k + 2);
      }
      rail.push([x, y, z]);
      if (i % 2 === 0) {
        gem(ride, '#ffefab', x, y + 0.107, z, 0.084, 0.087, 0.084, false);
        glow(ride, x, y + 0.107, z, 0.845);
      }
    }
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(hull, 3));
    shape.setIndex(triangles);
    shape.computeVertexNormals();
    mesh(ride, shape, '#057981', 0, 0, 0);
    cord(ride, '#e69049', rail, 0.063);
    cylinder(ride, '#944e35', s * 1.295, 1.955, -0.992, 0.052, 0.074, 3.293);
    cylinder(ride, '#ff9868', s * 1.295, 2.603, -0.992, 0.198, 0.198, 0.51, 12, false);
    for (const y of [2.323, 2.874]) cylinder(ride, '#863545', s * 1.295, y, -0.992, 0.19, 0.191, 0.061);
    glow(ride, s * 1.295, 2.627, -0.992, 2.943, '#ff7939', 1.227);
  }
  for (let i = -6; i <= 6; i++) {
    const width = 2.58 * (1 - ((Math.abs(i) + 0.49) / 7.64) ** 2) ** 0.65;
    box(ride, i % 2 ? '#e99652' : '#df814c', 0, -0.021, i * 0.411, width, 0.078, 0.4);
  }
  box(ride, '#b15837', 0, 0.483, 0.229, 2.798, 0.173, 0.568);
  garland(ride, [-1.295, 3.601, -0.992], [1.295, 3.601, -0.992], 0.387, 8);
  return bake(ride);
}
