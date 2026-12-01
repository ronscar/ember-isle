// Ember Isle — synthesised sounds only, no audio files (WebAudio blips).
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Audio is decoration; never let it break the game.
    }
  }

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    resume() { const ac = ensure(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); },
    gather() { blip(520, 0.09, 'triangle', 0.10, 760); },
    build() { blip(220, 0.16, 'square', 0.08, 330); setTimeout(() => blip(330, 0.14, 'square', 0.07, 440), 90); },
    eat() { blip(660, 0.08, 'sine', 0.10, 880); },
    craft() { blip(300, 0.10, 'triangle', 0.10, 500); },
    bite() { blip(140, 0.18, 'sawtooth', 0.14, 70); },
    wolfDown() { blip(420, 0.12, 'triangle', 0.10, 180); },
    night() { blip(196, 0.5, 'sine', 0.08, 98); },
    dawn() { blip(392, 0.4, 'sine', 0.08, 784); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.10), i * 130)); },
    over() { blip(220, 0.7, 'sawtooth', 0.10, 55); },
  };
}
