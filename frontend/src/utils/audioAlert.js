// Web Audio API emergency alert sound generator for JalDrishti SIH 2026
class AudioAlertService {
  constructor() {
    this.ctx = null;
    this.isEnabled = localStorage.getItem('jaldrishti_audio_enabled') !== 'false';
    this.isMuted = false;
    this.isPlaying = false;
    this.intervalId = null;
  }

  init() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) {
      console.warn('Could not initialize AudioContext:', e);
    }
  }

  // Play a realistic two-tone emergency disaster siren pulse
  playSirenPulse() {
    if (!this.isEnabled || this.isMuted) return;
    try {
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      
      // Tone 1: High alarm sweep (880 Hz down to 720 Hz)
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(880, now);
      osc1.frequency.exponentialRampToValueAtTime(720, now + 0.20);
      gain1.gain.setValueAtTime(0.22, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.20);
      osc1.connect(gain1);
      gain1.connect(this.ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.20);

      // Tone 2: Rising emergency warning sweep (660 Hz up to 940 Hz)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(660, now + 0.24);
      osc2.frequency.exponentialRampToValueAtTime(940, now + 0.46);
      gain2.gain.setValueAtTime(0.25, now + 0.24);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.48);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now + 0.24);
      osc2.stop(now + 0.48);

      // Tone 3: Resonant piercing alert pulse
      const osc3 = this.ctx.createOscillator();
      const gain3 = this.ctx.createGain();
      osc3.type = 'triangle';
      osc3.frequency.setValueAtTime(987.77, now + 0.52);
      gain3.gain.setValueAtTime(0.28, now + 0.52);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.80);
      osc3.connect(gain3);
      gain3.connect(this.ctx.destination);
      osc3.start(now + 0.52);
      osc3.stop(now + 0.80);
    } catch (e) {
      console.warn('Audio alert error:', e);
    }
  }

  // Play a clean confirmation test chime
  playTestChime() {
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.18, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.25);
      });
    } catch (e) {
      console.warn('Audio chime error:', e);
    }
  }

  // Start periodic siren pulses when Tier-1 alert is active
  startEmergencyAlarmLoop() {
    if (this.intervalId || !this.isEnabled || this.isMuted) return;
    this.isPlaying = true;
    this.playSirenPulse();
    this.intervalId = setInterval(() => {
      if (this.isPlaying && this.isEnabled && !this.isMuted) {
        this.playSirenPulse();
      }
    }, 2800); // Repeats every 2.8s
  }

  stopEmergencyAlarmLoop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isPlaying = false;
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopEmergencyAlarmLoop();
    }
    return this.isMuted;
  }

  setEnabled(val) {
    this.isEnabled = val;
    localStorage.setItem('jaldrishti_audio_enabled', val ? 'true' : 'false');
    if (!val) {
      this.stopEmergencyAlarmLoop();
    }
  }
}

export const audioAlert = new AudioAlertService();
