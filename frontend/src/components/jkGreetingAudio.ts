// Retro 16-bit chiptune WebAudio synthesizer for JK's pixel-art greeting.
// Uses square and triangle oscillators plus soft filtered noise for water & fireworks.

type JkAudioHandle = {
  unlock: () => Promise<void>;
  setMuted: (muted: boolean) => void;
  startScore: () => void;
  syncTo: (time: number) => void;
  waterDrip: (step: number) => void;
  branchBloom: (index: number) => void;
  fullBloom: () => void;
  stop: () => void;
};

let shared: JkAudioHandle | null = null;

// C-major pentatonic frequencies for cheerful, warm 16-bit chimes
const BLOOM_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

function makeNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function getJkAudio(): JkAudioHandle {
  if (shared) return shared;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  let scoreStarted = false;
  let padTimer: number | null = null;
  const fired = new Set<string>();

  const ensure = async () => {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.7;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
  };

  const now = () => ctx?.currentTime ?? 0;

  /** Play a crisp retro chip note (square or triangle wave). */
  const chipNote = (
    freq: number,
    duration: number,
    wave: OscillatorType,
    peak: number,
    delay = 0,
    slideTo?: number,
  ) => {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now() + delay;

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    }

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  };

  /** Soft filtered noise puff for pixel rain splashes and fireworks pops. */
  const noisePuff = (
    duration: number,
    peak: number,
    freq: number,
    q: number,
    delay = 0,
  ) => {
    if (!ctx || !master) return;
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, duration + 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    const t = now() + delay;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
    src.stop(t + duration + 0.06);
  };

  const rainDrop = (i: number) => {
    const base = 420 + (i % 4) * 90;
    chipNote(base, 0.11, "triangle", 0.035, 0, base * 1.45);
    noisePuff(0.08, 0.018, 1800, 1.8);
  };

  const fireworkPop = (delay = 0) => {
    noisePuff(0.28, 0.055, 1100, 0.9, delay);
    chipNote(880, 0.12, "square", 0.02, delay + 0.04, 1320);
    chipNote(1046.5, 0.16, "triangle", 0.03, delay + 0.1);
  };

  const stopPad = () => {
    if (padTimer !== null) {
      window.clearInterval(padTimer);
      padTimer = null;
    }
  };

  shared = {
    async unlock() {
      try {
        await ensure();
      } catch {
        // Retry on next user gesture if autoplay was blocked.
      }
    },

    setMuted(next) {
      muted = next;
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.03);
      }
    },

    startScore() {
      if (!ctx || !master || scoreStarted) return;
      scoreStarted = true;
      fired.clear();

      // Gentle 16-bit triangle bass pulse while the video plays
      const bassLine = [130.81, 164.81, 196.0, 174.61];
      let step = 0;
      const playPulse = () => {
        if (!scoreStarted) return;
        const note = bassLine[step % bassLine.length];
        chipNote(note, 0.55, "triangle", 0.045);
        step += 1;
      };
      playPulse();
      padTimer = window.setInterval(playPulse, 750);
    },

    syncTo(time) {
      if (!scoreStarted) return;
      const cue = (id: string, at: number, play: () => void) => {
        if (time + 0.05 >= at && !fired.has(id)) {
          fired.add(id);
          play();
        }
      };

      // Rain droplets soaking the roots (0.6s - 4.8s)
      for (let i = 0; i < 8; i += 1) {
        cue(`rain-${i}`, 0.6 + i * 0.55, () => rainDrop(i));
      }

      // Six branches blooming with crew names (5.5s - 10.5s)
      for (let i = 0; i < 6; i += 1) {
        cue(`branch-${i}`, 5.5 + i * 0.95, () => {
          const note = BLOOM_NOTES[i % BLOOM_NOTES.length];
          chipNote(note, 0.24, "square", 0.028);
          chipNote(note * 1.5, 0.34, "triangle", 0.04, 0.07);
        });
      }

      // Fireworks + title card fanfare (11.8s - 14.2s)
      cue("fw-1", 11.8, () => fireworkPop(0));
      cue("fw-2", 12.6, () => fireworkPop(0));
      cue("fanfare", 12.1, () => {
        stopPad();
        const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
        chord.forEach((f, idx) => {
          chipNote(f, 1.4, "triangle", 0.05, idx * 0.07);
          chipNote(f * 2, 0.7, "square", 0.016, idx * 0.07 + 0.05);
        });
      });
    },

    waterDrip(step) {
      const base = 360 + step * 35;
      chipNote(base, 0.14, "triangle", 0.07, 0, base * 1.65);
      chipNote(base * 1.25, 0.1, "square", 0.022, 0.05, base * 1.9);
      noisePuff(0.09, 0.025, 1600, 2.0, 0.02);
    },

    branchBloom(index) {
      const root = BLOOM_NOTES[index % BLOOM_NOTES.length];
      chipNote(root, 0.22, "square", 0.032, 0.08);
      chipNote(root * 1.25, 0.26, "triangle", 0.055, 0.14);
      chipNote(root * 1.5, 0.38, "triangle", 0.048, 0.21);
    },

    fullBloom() {
      // Warm 16-bit major-9th celebration chord + sparkle arpeggio
      const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
      chord.forEach((f, i) => {
        chipNote(f, 1.9, "triangle", 0.06, i * 0.06);
      });
      const sparkle = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.51];
      sparkle.forEach((f, i) => {
        chipNote(f, 0.28, "square", 0.024, 0.22 + i * 0.07);
      });
      fireworkPop(0.35);
      fireworkPop(0.75);
    },

    stop() {
      stopPad();
      scoreStarted = false;
      fired.clear();
      if (ctx) void ctx.close();
      ctx = null;
      master = null;
      shared = null;
    },
  };

  return shared;
}

export function unlockJkAudio(): void {
  void getJkAudio().unlock();
}
