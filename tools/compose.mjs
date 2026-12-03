// Render the original 24-bar waltz locally. The tail wraps into the pickup for a continuous loop.
import { mkdirSync, writeFileSync } from 'node:fs';

const sampleRate = 24000;
const beat = 60 / 112;
const bars = [
  // Bass note, chord voicing, melody (MIDI pitches in six eighth-note slots, 0 sustains).
  [48,[64,67,71],[67,0,71,72,0,0]], [45,[60,64,67],[76,0,74,0,72,71]],
  [50,[62,65,69],[69,0,65,0,69,72]], [43,[59,62,65],[71,0,0,67,0,0]],
  [48,[60,64,67],[64,67,72,0,76,0]], [41,[60,64,69],[77,0,76,74,0,72]],
  [50,[62,65,69],[69,0,72,0,74,0]], [43,[59,62,65],[71,0,0,0,67,69]],
  [53,[60,65,69],[72,0,77,0,81,0]], [52,[59,64,67],[79,0,76,74,0,71]],
  [45,[60,64,67],[72,76,81,0,79,76]], [50,[62,65,69],[77,0,0,74,0,0]],
  [41,[60,65,69],[69,72,77,0,76,74]], [44,[60,63,68],[75,0,72,0,68,0]],
  [43,[60,64,67],[67,0,72,0,76,0]], [43,[59,62,65],[74,0,0,71,0,67]],
  [48,[64,67,71],[67,0,71,72,0,76]], [45,[60,64,67],[79,0,76,0,72,71]],
  [50,[62,65,69],[69,0,65,69,72,0]], [43,[59,62,65],[71,0,0,67,0,0]],
  [41,[60,65,69],[69,72,77,0,76,74]], [50,[62,65,69],[72,0,69,0,65,0]],
  [43,[59,62,65],[67,0,74,0,71,0]], [48,[60,64,67],[72,0,0,0,0,0]],
];
const mix = new Float32Array(Math.round(bars.length * 3 * beat * sampleRate));
function voice(start, beats, pitch, instrument, level) {
  const frequency = 440 * 2 ** ((pitch - 69) / 12);
  const duration = beat * beats;
  const offset = Math.round(start * beat * sampleRate);
  const release = instrument === 'bass' ? .09 : .24;
  for (let i = 0; i < (duration + release) * sampleRate; i++) {
    const t = i / sampleRate;
    const phase = 2 * Math.PI * frequency * t;
    const damp = Math.exp(-t * (instrument === 'bass' ? 3 : 1.8));
    const env = Math.min(1, t / .009) * Math.max(0, 1 - Math.max(0, t - duration) / release) ** 2;
    let tone = Math.sin(phase);
    if (instrument === 'bell') tone += .45 * Math.sin(phase * 2.01) * Math.exp(-t * 6) + .17 * Math.sin(phase * 4.12) * Math.exp(-t * 10);
    if (instrument === 'strings') tone += .35 * Math.sin(phase * 2) + .12 * Math.sin(phase * 3.005);
    if (instrument === 'bass') tone += .35 * Math.sin(phase * 2) * Math.exp(-t * 5);
    mix[(offset + i) % mix.length] += tone * damp * env * level;
  }
}
bars.forEach(([bass, chord, melody], bar) => {
  const start = bar * 3;
  voice(start, .82, bass, 'bass', .19);
  for (const pulse of [1, 2]) chord.forEach((pitch, i) => voice(start + pulse + i * .023, .36, pitch, 'strings', pulse === 1 ? .043 : .034));
  melody.forEach((note, i) => {
    if (!note) return;
    let length = 1;
    while (i + length < melody.length && !melody[i + length]) length++;
    voice(start + i / 2, length / 2 * .87, note, 'bell', .22);
    if (bar >= 8 && bar < 16) voice(start + i / 2 + .025, length / 2 * .8, note - 12, 'strings', .055);
  });
});
const wav = Buffer.alloc(44 + mix.length * 2);
wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36);
wav.writeUInt32LE(mix.length * 2, 40);
for (let i = 0; i < mix.length; i++) wav.writeInt16LE(Math.round(32767 * Math.tanh(mix[i] * 1.45)), 44 + i * 2);
const dir = new URL('../src/audio/', import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL('valse-du-siphon.wav', dir), wav);
