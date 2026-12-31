export const assets = new Map(Object.entries({
  '/': 'public/index.html',
  '/three.js': 'node_modules/three/build/three.module.min.js',
  '/three.core.min.js': 'node_modules/three/build/three.core.min.js',
  '/geometry.js': 'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',
  '/nunito.woff2': 'node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2',
  '/display.woff2': 'node_modules/@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2',
  '/italic.woff2': 'node_modules/@fontsource/dm-serif-display/files/dm-serif-display-latin-400-italic.woff2',
  '/hand.woff2': 'node_modules/@fontsource/caveat/files/caveat-latin-600-normal.woff2'
}));

export const publicPath = /^\/[\w-]+\.(js|html|css|svg)$/;
