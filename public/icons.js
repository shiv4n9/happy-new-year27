const art = {
  gamepad: 'M8 6h8c3 0 4.4 2 5 5l1.2 6c.5 3-2.6 4.4-4.6 2.2L15 16H9l-2.6 3.2C4.4 21.4 1.3 20 1.8 17L3 11c.6-3 2-5 5-5Zm0 3v5m-2.5-2.5h5m4.5 1h.1M18 10h.1',
  star: 'm12 2 3 6.5 7 1-5 5 .98 7L12 18l-6 3.5 1-7-5-5 7-1Z',
  trophy: 'M6 4h12v5a6 6 0 0 1-12 0Zm-1 2H2v2a5 5 0 0 0 5 5m12-7h3v2a5 5 0 0 1-5 5m-5 2v5m-5 1h10',
  flag: 'M5 22V3m0 1c5-6 9 5 16 0v10c-7 5-11-6-16 0',
  key: 'M14 13a5.5 5.5 0 1 0-3-3L2 19v3h4v-3h3v-3h2ZM18 6h.01',
  heart: 'M20.7 5.8a5.5 5.5 0 0 0-7.8 0L12 6.7l-.9-.9a5.5 5.5 0 0 0-7.8 7.8L12 22l8.7-8.4a5.5 5.5 0 0 0 0-7.8Z',
  play: 'M7 4.8c0-.9 1-1.4 1.8-.9l11 7.1a1.2 1.2 0 0 1 0 2l-11 7.1c-.8.5-1.8 0-1.8-.9Z',
  muted: 'M12 4 6 9H3v6h3l6 5ZM16 10l5 5m0-5-5 5',
  sound: 'M12 4 6 9H3v6h3l6 5Zm4 5a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  left: 'M20 12H4m6-6-6 6 6 6',
  next: 'm9 5 7 7-7 7',
  prev: 'm15 5-7 7 7 7',
  check: 'm4 13 5 5L20 6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.5 2.59C12 12.5 12 13 12 14m0 3h.01',
  close: 'M6 6l12 12M6 18 18 6',
  home: 'm3 10 9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  camera: 'M5 6h2l2-3h6l2 3h2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Zm11 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-5-5-3 7-7 3 3-7Z',
  hands: 'M12 11 8.3 7.4a2.6 2.6 0 0 1 3.7-3.7 2.6 2.6 0 0 1 3.7 3.7ZM8 21l-5-5V9a1.5 1.5 0 0 1 3 0v4l3.5 3.5-2-2A1.5 1.5 0 0 1 9.6 12.4L12 15v6m4 0 5-5V9a1.5 1.5 0 0 0-3 0v4l-3.5 3.5 2-2a1.5 1.5 0 0 0-2.1-2.1L12 15',
  chat: 'M4 17a9 9 0 0 1-2-5.5C2 6.3 6.5 3 12 3s10 3.3 10 8.5S17.5 20 12 20a12 12 0 0 1-4.2-.7L3 21Zm4-5.5h.01m4 0h.01m4 0h.01',
  send: 'm3 10 18-7-7 18-3-8Zm8 3 10-10',
  plus: 'M12 4v16M4 12h16',
  invite: 'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21a8 7 0 0 1 14-4m3-3v7m-3.5-3.5h7',
  photo: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm16 13-5-5-8 10m1-14a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3Z',
  mail: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-2 2 10 7L22 7',
  balloon: 'M8 16c-2-2-4-4-4-7a8 7 0 1 1 16 0c0 3-2 5-4 7Zm2 3h4v3h-4Zm2-17q-6 5-1 14m1-14q6 5 1 14',
  sail: 'M11 3 3 14h8Zm3 3 6 8h-6Zm-12 11h20l-4 4H6Z',
  quiz: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0M5 6a3 3 0 0 0 0 6m14-6a3 3 0 0 1 0 6',
  music: 'M9 17V6l12-3v11M9 10l12-3M9 18a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0Zm12-3a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0Z',
  flame: 'M11 2q7 3 6 11 3-1 3-4c5 19-22 15-14 1 0 2 2 3 2 3-1-5 4-6 3-11Zm1 12q-5 6 0 8 6-2 0-8Z',
  pen: 'M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1Zm9-9 5 5',
  spark: 'm10 4 2.3 6.7L19 13l-6.7 2.3L10 22l-2.3-6.7L1 13l6.7-2.3ZM19 2v6m-3-3h6m-2 13v4m-2-2h4',
  undo: 'M4 4v7h7M4 11a9 9 0 1 1 2 7',
  copy: 'M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Zm6-4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2'
};

export function icon(name) {
  const solid = name === 'heartFill' || name === 'play';
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${solid ? 'currentColor' : 'none'}" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9"><path d="${art[name === 'heartFill' ? 'heart' : name]}"/></svg>`;
}

const wing = `<g class="feathers" stroke="#ffe4a0" stroke-width="1.3" stroke-linejoin="round">
  <path d="M46 36C34 23 18 27 4 12q0 14 15 21l-9-1q4 10 19 11l-7 3q11 6 24-1Z" fill="#fff4cf"/>
  <path d="M44 39Q24 37 13 23m30 20q-10 0-18-4" fill="none" stroke="#edaf75"/>
</g>`;

export const wingedKey = `<svg class="winged" viewBox="0 0 120 100" aria-hidden="true">
  ${wing}<g transform="translate(120 0) scale(-1 1)">${wing}</g>
  <g transform="rotate(21 60 35)" stroke-linejoin="round">
    <path d="M56 49v42h8v-5h10v-6h-7v-5h7v-6H64V49" fill="#faaf48" stroke="#fff1b2" stroke-width="2"/>
    <path d="M60 51v37" stroke="#fff6bb" stroke-width="2"/>
    <path d="M60 19c-13-13-30 2-21 16l21 22 21-22c9-14-8-29-21-16Z" fill="#f3a547" stroke="#fff3bc" stroke-width="3"/>
    <path d="M60 26c-11-12-23 0-14 10l14 14 14-14c9-10-3-22-14-10Z" fill="#874671"/>
    <path d="m60 23 10 10-10 12-10-12Z" fill="#ff81ad" stroke="#ffde98" stroke-width="2"/>
    <path d="M60 23v20l-9-10Z" fill="#ffe4ef"/>
    <path d="M53 56h14" stroke="#fff4be" stroke-width="5" stroke-linecap="round"/>
  </g>
  <path fill="#fff4bb" d="m90 56 2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM27 53l1 5 5 1-5 1-1 5-1-5-5-1 5-1Zm49 24 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
</svg>`;
