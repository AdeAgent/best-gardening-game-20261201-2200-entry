// Petalbrook — all sound is synthesised with WebAudio: no audio files, no
// network. A tiny plip for planting, a shimmer for watering, a chime for
// harvest, a soft chord when the day ends. Nothing plays before the first
// interaction (browsers forbid it) and M mutes everything.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, at, dur, type, vol) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, ac.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(vol, ac.currentTime + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    plant() { tone(392, 0, 0.12, 'triangle', 0.18); tone(523, 0.05, 0.14, 'triangle', 0.14); },
    water() { tone(880, 0, 0.1, 'sine', 0.1); tone(1174, 0.07, 0.12, 'sine', 0.1); tone(1568, 0.14, 0.16, 'sine', 0.08); },
    harvest() { tone(523, 0, 0.12, 'triangle', 0.2); tone(659, 0.06, 0.12, 'triangle', 0.2); tone(784, 0.12, 0.2, 'triangle', 0.2); },
    weed() { tone(220, 0, 0.1, 'sawtooth', 0.06); },
    error() { tone(180, 0, 0.14, 'square', 0.06); },
    dayEnd() { tone(262, 0, 0.25, 'sine', 0.12); tone(330, 0.08, 0.25, 'sine', 0.12); tone(392, 0.16, 0.35, 'sine', 0.12); },
    seasonStar() { tone(523, 0, 0.15, 'triangle', 0.18); tone(784, 0.1, 0.15, 'triangle', 0.18); tone(1046, 0.2, 0.3, 'triangle', 0.18); },
  };
}
