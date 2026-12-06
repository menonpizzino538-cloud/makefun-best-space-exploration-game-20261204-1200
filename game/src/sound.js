// Starlight Survey — tiny WebAudio synth. No audio files, no network.
export function createSound() {
  let ctx = null;
  let muted = false;
  let scanTick = 0;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function beep(freq, dur, type = "sine", gain = 0.08, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
    scanProgressTick() {
      scanTick += 1;
      if (scanTick % 12 === 0) beep(880, 0.06, "sine", 0.03);
    },
    scanComplete() {
      beep(523, 0.12, "sine", 0.09);
      beep(659, 0.12, "sine", 0.09, 0.1);
      beep(784, 0.22, "sine", 0.1, 0.2);
    },
    pickup() { beep(660, 0.1, "triangle", 0.07); beep(990, 0.14, "triangle", 0.06, 0.07); },
    hit() { beep(110, 0.25, "sawtooth", 0.12); beep(70, 0.3, "square", 0.08, 0.02); },
    click() { beep(440, 0.05, "sine", 0.05); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.25, "sine", 0.09, i * 0.13));
    },
    lose() {
      [330, 262, 196].forEach((f, i) => beep(f, 0.35, "sine", 0.09, i * 0.2));
    },
  };
}
