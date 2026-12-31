let audio;
let nextNote = 0;
let beat = 0;
let countdown;
const chords = [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 57, 60], [43, 50, 55, 59]];
const melody = [76, 79, 83, 79, 74, 72, 71, 67, 72, 76, 79, 81, 79, 76, 74, 71];

function note(pitch, at, volume, duration = 1.7) {
  const voice = audio.createOscillator();
  const gain = audio.createGain();
  voice.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
  voice.connect(gain).connect(audio.destination);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.024);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  voice.start(at);
  voice.stop(at + duration);
}

export function chime(pitches = [79, 84]) {
  if (audio?.state !== 'running') return;
  pitches.forEach((pitch, i) => note(pitch, audio.currentTime + i * 0.114, 0.043));
}

export async function toggleMusic() {
  if (!audio) audio = new AudioContext();
  else if (audio.state === 'running') {
    await audio.suspend();
    return false;
  }
  await audio.resume();
  nextNote = audio.currentTime + 0.02;
  return true;
}

export function music(remaining, mode) {
  if (audio?.state !== 'running') return;
  if (remaining !== countdown && remaining >= 0) {
    chime(remaining ? [76, 64] : [60, 64, 67, 72, 76, 79, 84]);
  }
  countdown = remaining;
  if (nextNote > audio.currentTime + 0.12) return;
  nextNote = Math.max(audio.currentTime, nextNote);
  if (mode === 'echo') return;
  const chord = chords[Math.floor(beat / 8) % chords.length];
  note(chord[[0, 1, 2, 3, 1, 2, 3, 2][beat % 8]], nextNote, 0.033, 2.82);
  if (beat % 2 === 0 && !['riddle', 'wish'].includes(mode)) note(melody[(beat / 2) % melody.length], nextNote, 0.022, 2.2);
  if (mode === 'swing' && beat % 4 === 3) note(chord[3] + 24, nextNote, 0.014, 3.11);
  nextNote += ['dance', 'flies', 'sprint', 'rally'].includes(mode) ? 0.295 : ['riddle', 'wish', 'swing'].includes(mode) ? 0.574 : 0.409;
  beat++;
}
