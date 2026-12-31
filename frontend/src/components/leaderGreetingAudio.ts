type AudioHandle = {
  unlock: () => Promise<void>;
  setMuted: (muted: boolean) => void;
  startScore: () => void;
  syncTo: (time: number) => void;
  tanjiro: () => void;
  eren: () => void;
  light: () => void;
  chime: () => void;
  kanao: () => void;
  mikasa: () => void;
  misa: () => void;
  stop: () => void;
};

let shared: AudioHandle | null = null;

function noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  return buffer;
}

export function getLeaderAudio(): AudioHandle {
  if (shared) return shared;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  let wind: { sources: Array<AudioBufferSourceNode | OscillatorNode>; gain: GainNode; lfo: OscillatorNode } | null = null;
  let scoreStarted = false;
  const fired = new Set<string>();

  const ensure = async () => {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") await ctx.resume();
  };

  const now = () => ctx?.currentTime ?? 0;

  const connectOut = (node: AudioNode) => {
    if (master) node.connect(master);
  };

  const env = (peak: number, attack: number, hold: number, release: number, delay = 0) => {
    if (!ctx) return null;
    const gain = ctx.createGain();
    const t = now() + delay;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    gain.gain.setValueAtTime(Math.max(peak, 0.0002), t + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    connectOut(gain);
    return gain;
  };

  const noiseBurst = (
    duration: number,
    peak: number,
    type: BiquadFilterType,
    freq: number,
    q: number,
    delay = 0,
  ) => {
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx, duration + 0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = env(peak, 0.012, duration * 0.28, duration * 0.7, delay);
    if (!gain) return;
    source.connect(filter);
    filter.connect(gain);
    const t = now() + delay;
    source.start(t);
    source.stop(t + duration + 0.1);
  };

  const tone = (
    freq: number,
    duration: number,
    type: OscillatorType,
    peak: number,
    delay = 0,
    detune = 0,
  ) => {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    const gain = env(peak, 0.04, duration * 0.35, duration * 0.6, delay);
    if (!gain) return;
    osc.connect(gain);
    const t = now() + delay;
    osc.start(t);
    osc.stop(t + duration + 0.05);
  };

  const climbBeat = () => {
    noiseBurst(0.22, 0.09, "bandpass", 680 + Math.random() * 220, 1.1);
    noiseBurst(0.14, 0.05, "highpass", 1400, 0.7, 0.04);
    tone(72 + Math.random() * 18, 0.18, "sine", 0.045);
    tone(118, 0.12, "triangle", 0.02, 0.02);
  };

  const landing = () => {
    noiseBurst(0.45, 0.16, "lowpass", 280, 0.8);
    tone(48, 0.55, "sine", 0.16);
    tone(72, 0.4, "triangle", 0.06, 0.02);
    tone(96, 0.28, "sine", 0.03, 0.04);
  };

  const pull = () => {
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx, 0.5);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const t = now();
    filter.frequency.setValueAtTime(240, t);
    filter.frequency.exponentialRampToValueAtTime(1600, t + 0.32);
    filter.Q.value = 0.9;
    const gain = env(0.13, 0.02, 0.1, 0.28);
    if (gain) {
      source.connect(filter);
      filter.connect(gain);
      source.start(t);
      source.stop(t + 0.48);
    }
    tone(160, 0.16, "sine", 0.05, 0.18);
    noiseBurst(0.12, 0.06, "bandpass", 900, 1.4, 0.2);
  };

  const fanfare = () => {
    const chord = [196, 246.94, 293.66, 392, 493.88];
    chord.forEach((freq, i) => {
      tone(freq, 2.4, "sine", 0.055, i * 0.08);
      tone(freq * 2, 1.8, "triangle", 0.018, 0.12 + i * 0.08, 6);
    });
    tone(98, 2.8, "sine", 0.07);
    noiseBurst(1.6, 0.035, "bandpass", 500, 0.5, 0.1);
  };

  shared = {
    async unlock() {
      try {
        await ensure();
      } catch {
        // The mute toggle retries if the first gesture was lost.
      }
    },
    setMuted(next) {
      muted = next;
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.04);
    },
    startScore() {
      if (!ctx || !master || wind) return;
      scoreStarted = true;
      fired.clear();
      const low = ctx.createBufferSource();
      low.buffer = noiseBuffer(ctx, 3.2);
      low.loop = true;
      const air = ctx.createBufferSource();
      air.buffer = noiseBuffer(ctx, 2.6);
      air.loop = true;
      const lowFilter = ctx.createBiquadFilter();
      lowFilter.type = "lowpass";
      lowFilter.frequency.value = 380;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = "bandpass";
      airFilter.frequency.value = 720;
      airFilter.Q.value = 0.55;
      const gain = ctx.createGain();
      gain.gain.value = 0.07;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(airFilter.frequency);
      low.connect(lowFilter);
      air.connect(airFilter);
      lowFilter.connect(gain);
      airFilter.connect(gain);
      gain.connect(master);
      low.start();
      air.start();
      lfo.start();
      wind = { sources: [low, air], gain, lfo };

      const drone = ctx.createOscillator();
      drone.type = "sine";
      drone.frequency.value = 55;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.025;
      drone.connect(droneGain);
      droneGain.connect(master);
      drone.start();
      wind.sources.push(drone);
    },
    syncTo(time) {
      if (!scoreStarted) return;
      const cue = (id: string, at: number, play: () => void) => {
        if (time + 0.04 >= at && !fired.has(id)) {
          fired.add(id);
          play();
        }
      };
      for (let t = 0.4; t <= 9; t += 0.72) {
        cue(`climb-${t.toFixed(2)}`, t, climbBeat);
      }
      cue("land", 9.5, landing);
      const pulls = [10.5, 11.5, 12.5, 13.5, 14.5, 15.5];
      pulls.forEach((at, i) => cue(`pull-${i}`, at, pull));
      cue("fanfare", 17, fanfare);
    },
    tanjiro() {
      noiseBurst(0.7, 0.08, "bandpass", 640, 1.2);
      tone(392, 0.55, "sine", 0.04);
      tone(587.33, 0.7, "triangle", 0.025, 0.08);
      tone(784, 0.5, "sine", 0.018, 0.16);
    },
    eren() {
      noiseBurst(0.38, 0.12, "highpass", 900, 0.7);
      tone(110, 0.22, "sine", 0.05);
      tone(220, 0.18, "triangle", 0.03, 0.05);
      noiseBurst(0.2, 0.05, "bandpass", 1800, 1.1, 0.08);
    },
    light() {
      noiseBurst(0.28, 0.06, "bandpass", 2200, 1.6);
      tone(246.94, 0.35, "sine", 0.035);
      tone(185, 0.4, "triangle", 0.025, 0.1);
      noiseBurst(0.18, 0.04, "highpass", 2800, 0.8, 0.12);
    },
    chime() {
      tone(659.25, 0.9, "sine", 0.045);
      tone(987.77, 1.1, "sine", 0.028, 0.08);
      tone(1318.5, 0.8, "triangle", 0.012, 0.16);
    },
    kanao() {
      tone(523.25, 0.7, "sine", 0.035);
      tone(659.25, 0.8, "sine", 0.025, 0.1);
      noiseBurst(0.4, 0.03, "bandpass", 1400, 1.1, 0.04);
    },
    mikasa() {
      noiseBurst(0.45, 0.07, "bandpass", 520, 0.7);
      tone(196, 0.4, "sine", 0.04);
      tone(293.66, 0.5, "triangle", 0.02, 0.08);
    },
    misa() {
      tone(587.33, 0.45, "sine", 0.04);
      tone(739.99, 0.5, "sine", 0.03, 0.08);
      tone(880, 0.55, "triangle", 0.018, 0.16);
    },
    stop() {
      try {
        wind?.sources.forEach((source) => source.stop());
        wind?.lfo.stop();
      } catch {
        // Already stopped.
      }
      wind = null;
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

export function unlockLeaderAudio(): void {
  void getLeaderAudio().unlock();
}
