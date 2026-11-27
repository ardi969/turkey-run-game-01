// All of Gobble Dash's sounds, synthesised with WebAudio: no audio files, no
// network, just oscillators and noise shaped into gobbles, jumps and fanfares.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.35;
    master.connect(context.destination);
    return context;
  }

  function tone({ type = 'sine', from = 440, to = null, seconds = 0.15, at = 0, volume = 0.5 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noise({ seconds = 0.2, at = 0, volume = 0.4, lowpass = 1200 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + at;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    /** Call on the first user gesture so the browser unlocks audio. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone({ type: 'sine', from: 280, to: 620, seconds: 0.16, volume: 0.4 });
    },
    slide() {
      noise({ seconds: 0.14, volume: 0.25, lowpass: 900 });
    },
    dash() {
      noise({ seconds: 0.3, volume: 0.35, lowpass: 2400 });
      tone({ type: 'triangle', from: 500, to: 900, seconds: 0.2, volume: 0.2 });
    },
    pickup(combo) {
      const base = 620 + Math.min(combo, 5) * 60;
      tone({ type: 'triangle', from: base, seconds: 0.1, volume: 0.4 });
      tone({ type: 'triangle', from: base * 1.5, seconds: 0.14, at: 0.07, volume: 0.35 });
    },
    feather() {
      tone({ type: 'sine', from: 880, to: 1320, seconds: 0.18, volume: 0.35 });
      tone({ type: 'sine', from: 1320, to: 1760, seconds: 0.18, at: 0.1, volume: 0.3 });
    },
    hit() {
      tone({ type: 'sawtooth', from: 180, to: 60, seconds: 0.3, volume: 0.55 });
      noise({ seconds: 0.25, volume: 0.5, lowpass: 500 });
    },
    gobble() {
      // A turkey's gobble: three fast descending wobbles of a square wave.
      for (let i = 0; i < 3; i += 1) {
        tone({ type: 'square', from: 320 - i * 40, to: 180 - i * 30, seconds: 0.11, at: i * 0.12, volume: 0.22 });
      }
    },
    stage() {
      tone({ type: 'triangle', from: 523, seconds: 0.12, volume: 0.35 });
      tone({ type: 'triangle', from: 659, seconds: 0.12, at: 0.1, volume: 0.35 });
      tone({ type: 'triangle', from: 784, seconds: 0.2, at: 0.2, volume: 0.35 });
    },
    caught() {
      tone({ type: 'sawtooth', from: 392, to: 370, seconds: 0.35, volume: 0.4 });
      tone({ type: 'sawtooth', from: 370, to: 349, seconds: 0.35, at: 0.3, volume: 0.4 });
      tone({ type: 'sawtooth', from: 349, to: 220, seconds: 0.6, at: 0.6, volume: 0.4 });
    },
    escaped() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((note, i) => {
        tone({ type: 'triangle', from: note, seconds: 0.22, at: i * 0.13, volume: 0.4 });
      });
      for (let i = 0; i < 3; i += 1) {
        tone({ type: 'square', from: 300 - i * 30, to: 170, seconds: 0.1, at: 0.9 + i * 0.12, volume: 0.15 });
      }
    },
  };
}
