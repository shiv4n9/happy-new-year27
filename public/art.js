import * as T from 'three';
import { mergeGeometries } from '/geometry.js';

export const tau = Math.PI * 2;
export const up = new T.Vector3(0, 1, 0);
export const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
export const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));

export function randomSeed(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  };
}

export function canvas(width, height, draw) {
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  draw?.(image.getContext('2d'), width, height);
  return image;
}

export function texture(image) {
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

const materials = new Map();
function paint(color, lit) {
  if (color.isMaterial) return color;
  const key = `${color}${lit}`;
  if (!materials.has(key)) {
    const Type = lit ? T.MeshLambertMaterial : T.MeshBasicMaterial;
    materials.set(key, new Type({ color, side: T.DoubleSide }));
  }
  return materials.get(key);
}

export function mesh(parent, shape, color, x, y, z, lit = true) {
  const item = new T.Mesh(shape, paint(color, lit));
  item.position.set(x, y, z);
  parent.add(item);
  return item;
}

const cube = new T.BoxGeometry();
const sphere = new T.SphereGeometry(1, 16, 12);
const pebble = new T.DodecahedronGeometry();
const plane = new T.PlaneGeometry();
export function box(p, c, x, y, z, w, h, d, lit) {
  const item = mesh(p, cube, c, x, y, z, lit);
  item.scale.set(w, h, d);
  return item;
}

export function ball(p, c, x, y, z, rx, ry = rx, rz = rx, lit) {
  const item = mesh(p, sphere, c, x, y, z, lit);
  item.scale.set(rx, ry, rz);
  return item;
}

export function gem(p, c, x, y, z, rx, ry = rx, rz = rx, lit) {
  const item = mesh(p, pebble, c, x, y, z, lit);
  item.scale.set(rx, ry, rz);
  return item;
}

export function cylinder(p, c, x, y, z, top, bottom, h, sides = 16, lit) {
  return mesh(p, new T.CylinderGeometry(top, bottom, h, sides), c, x, y, z, lit);
}

export function pole(p, c, a, b, r, end = r, sides = 8, lit) {
  const start = new T.Vector3(...a);
  const delta = new T.Vector3(...b).sub(start);
  const center = start.addScaledVector(delta, 0.5);
  const item = cylinder(p, c, center.x, center.y, center.z, end, r, delta.length(), sides, lit);
  item.quaternion.setFromUnitVectors(up, delta.normalize());
  return item;
}

export function cord(p, c, points, radius, lit) {
  const curve = new T.CatmullRomCurve3(points.map(pos => new T.Vector3(...pos)));
  return mesh(p, new T.TubeGeometry(curve, Math.max(10, points.length * 2), radius, 6), c, 0, 0, 0, lit);
}

export function ring(p, c, x, y, z, radius, width, lit) {
  return mesh(p, new T.TorusGeometry(radius, width, 8, 40), c, x, y, z, lit);
}

export function picture(p, image, x, y, z, w, h, transparent = false) {
  const mat = new T.MeshBasicMaterial({ map: texture(image), transparent, alphaTest: 0.05 });
  const item = mesh(p, plane, mat, x, y, z);
  item.scale.set(w, h, 1);
  return item;
}

const heartShape = new T.Shape();
heartShape.moveTo(0, 0.24);
heartShape.bezierCurveTo(-0.38, 0.73, -0.88, 0.16, 0, -0.5);
heartShape.bezierCurveTo(0.88, 0.16, 0.38, 0.73, 0, 0.24);
const heartGeo = new T.ExtrudeGeometry(heartShape, {
  depth: 0.06, bevelThickness: 0.07, bevelSize: 0.055, bevelSegments: 3, curveSegments: 12
});
heartGeo.center();
export function heart(p, c, x, y, z, size, lit = false) {
  const item = mesh(p, heartGeo, c, x, y, z, lit);
  item.scale.setScalar(size);
  return item;
}

const spotMap = texture(canvas(128, 128, ctx => {
  const falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  falloff.addColorStop(0, '#fff');
  falloff.addColorStop(0.42, '#ffffffa0');
  falloff.addColorStop(1, '#ffffff00');
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 128, 128);
}));

export function spot(p, x, y, z, w, d, color = '#170e2e', opacity = 0.6, light = false) {
  const item = mesh(p, plane, new T.MeshBasicMaterial({
    map: spotMap, color, transparent: true, opacity, depthWrite: false,
    blending: light ? T.AdditiveBlending : T.NormalBlending
  }), x, y, z);
  item.scale.set(w, d, 1);
  item.rotation.x = -Math.PI / 2;
  return item;
}

export function glow(p, x, y, z, diameter, color = '#ffac52', power = 0.6) {
  (p.userData.glows ||= []).push({ x, y, z, diameter, color, power });
}

// One point cloud for the soft halos, sized in world units so bulbs shrink with distance.
function halos(pos, sizes, colors) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('tint', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('diameter', new T.Float32BufferAttribute(sizes, 1));
  const mat = new T.ShaderMaterial({
    uniforms: { focus: { value: 1 } }, transparent: true,
    blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: `
      uniform float focus;
      attribute float diameter;
      attribute vec3 tint;
      varying vec3 shade;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        shade = tint;
        gl_PointSize = max(1., diameter * focus * length(modelMatrix[0].xyz) / -mv.z);
        mv.z += diameter * .085;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 shade;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        gl_FragColor = vec4(shade, pow(max(0., 1.-d), 2.8));
      }`
  });
  const points = new T.Points(geo, mat);
  points.onBeforeRender = (renderer, scene, camera) => {
    mat.uniforms.focus.value = renderer.domElement.height * camera.projectionMatrix.elements[5] / 2;
  };
  return points;
}

// Collapse fixed, solid parts of a model into two draws. Textured and moving parts stay separate.
export function bake(root) {
  const parts = [[], []];
  const remove = [];
  const pos = [], colors = [], sizes = [];
  root.updateWorldMatrix(true, true);
  const local = root.matrixWorld.clone().invert();
  root.traverse(node => {
    const matrix = new T.Matrix4().multiplyMatrices(local, node.matrixWorld);
    if (node.userData.glows) {
      for (const g of node.userData.glows) {
        const point = new T.Vector3(g.x, g.y, g.z).applyMatrix4(matrix);
        pos.push(...point.toArray());
        sizes.push(g.diameter * matrix.getMaxScaleOnAxis());
        colors.push(...new T.Color(g.color).convertLinearToSRGB().multiplyScalar(g.power).toArray());
      }
      delete node.userData.glows;
    }
    if (!node.isMesh || node.material.map || node.material.transparent || node.material.vertexColors) return;
    const geo = node.geometry.clone().applyMatrix4(matrix);
    geo.deleteAttribute('uv');
    const n = geo.attributes.position.count;
    if (!geo.index) geo.setIndex(Array.from({ length: n }, (_, i) => i));
    const rgb = new Float32Array(n * 3);
    for (let i = 0; i < rgb.length; i += 3) node.material.color.toArray(rgb, i);
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts[node.material.isMeshBasicMaterial ? 1 : 0].push(geo);
    remove.push(node);
  });
  for (const item of remove) item.removeFromParent();
  parts.forEach((geos, i) => {
    if (!geos.length) return;
    const Type = i ? T.MeshBasicMaterial : T.MeshLambertMaterial;
    root.add(new T.Mesh(mergeGeometries(geos), new Type({ vertexColors: true, side: T.DoubleSide })));
  });
  if (pos.length) root.add(halos(pos, sizes, colors));
  return root;
}
