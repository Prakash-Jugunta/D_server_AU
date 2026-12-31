type AudioHandle = {
  unlock: () => Promise<void>;
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
  startWind: () => void;
  climbScrape: () => void;
  fanfare: () => void;
  pullWhoosh: () => void;
  tanjiro: () => void;
  eren: () => void;
  light: () => void;
  stop: () => void;
};

let shared: AudioHandle | null = null;

function noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function getLeaderAudio(): AudioHandle {
  if (shared) return shared;

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  let windNodes: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

  const ensure = async () => {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
  };

  const now = () => ctx?.currentTime ?? 0;

  const envGain = (peak: number, attack: number, hold: number, release: number) => {
    if (!ctx || !master) return null;
    const gain = ctx.createGain();
    const t = now();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.setValueAtTime(peak, t + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    gain.connect(master);
    return gain;
  };

  const playNoise = (
    duration: number,
    peak: number,
    filterType: BiquadFilterType,
    freq: number,
    q = 0.8,
  ) => {
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx, duration + 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = envGain(peak, 0.01, duration * 0.35, duration * 0.6);
    if (!gain) return;
    source.connect(filter);
    filter.connect(gain);
    source.start();
    source.stop(now() + duration + 0.08);
  };

  const playTone = (
    freq: number,
    duration: number,
    type: OscillatorType,
    peak: number,
    delay = 0,
  ) => {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    const t = now() + delay;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  };

  shared = {
    async unlock() {
      try {
        await ensure();
      } catch {
        // Autoplay can still be blocked; the mute toggle retries on click.
      }
    },
    setMuted(next) {
      muted = next;
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.03);
      }
    },
    isMuted() {
      return muted;
    },
    startWind() {
      if (!ctx || !master || windNodes) return;
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer(ctx, 2.4);
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 420;
      filter.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.value = 0.045;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
      windNodes = { source, gain };
    },
    climbScrape() {
      playNoise(0.16, 0.12, "highpass", 900, 0.7);
      playTone(90 + Math.random() * 30, 0.12, "triangle", 0.05);
    },
    fanfare() {
      const notes = [392, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        playTone(freq, 0.55, "sawtooth", 0.07, i * 0.12);
        playTone(freq * 2, 0.4, "triangle", 0.03, i * 0.12);
      });
      playTone(196, 1.1, "sine", 0.08, 0.1);
    },
    pullWhoosh() {
      if (!ctx) return;
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer(ctx, 0.35);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      const t = now();
      filter.frequency.setValueAtTime(280, t);
      filter.frequency.exponentialRampToValueAtTime(1800, t + 0.28);
      const gain = envGain(0.16, 0.02, 0.08, 0.22);
      if (!gain) return;
      source.connect(filter);
      filter.connect(gain);
      source.start();
      source.stop(t + 0.36);
    },
    tanjiro() {
      playNoise(0.55, 0.1, "bandpass", 700, 1.4);
      playTone(523.25, 0.4, "sine", 0.05);
      playTone(784, 0.5, "triangle", 0.035, 0.08);
    },
    eren() {
      playNoise(0.28, 0.14, "highpass", 1200, 0.8);
      playTone(140, 0.18, "square", 0.04);
      playTone(880, 0.12, "sawtooth", 0.03, 0.06);
    },
    light() {
      playNoise(0.22, 0.08, "bandpass", 2400, 2);
      playTone(330, 0.2, "triangle", 0.04);
      playTone(220, 0.28, "sine", 0.035, 0.1);
    },
    stop() {
      try {
        windNodes?.source.stop();
      } catch {
        // Already stopped.
      }
      windNodes = null;
      if (ctx) {
        void ctx.close();
      }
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
