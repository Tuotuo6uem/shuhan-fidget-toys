// 网页轻量版：音效与手机触觉震动模块
// 说明：正式接入抖音小站时，音效将替换为 44.1kHz 离线 .mp3，震动将接入 dy.vibrateShort / dy.vibrateLong

class AudioHaptics {
  constructor() {
    this.soundEnabled = true;
    this.vibeEnabled = true;
    this.ctx = null;
    this.breathOsc = null;
    this.breathGain = null;
  }

  ensureAudio() {
    if (!this.soundEnabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  vibrate(pattern) {
    if (!this.vibeEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
    }
  }

  // 1. 机械按键：清脆青轴咔哒 + 轻触底
  playKeyClick(pitchIndex = 0) {
    this.vibrate(14);
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = [920, 1020, 1120, 980, 1220][pitchIndex % 5];

    // 高频清脆咔哒
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.42, now + 0.035);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);

    // 低频实体触底
    const thock = ctx.createOscillator();
    const tGain = ctx.createGain();
    thock.type = 'sine';
    thock.frequency.setValueAtTime(210, now);
    thock.frequency.exponentialRampToValueAtTime(85, now + 0.04);
    tGain.gain.setValueAtTime(0.18, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    thock.connect(tGain).connect(ctx.destination);
    thock.start(now);
    thock.stop(now + 0.055);
  }

  // 2. 跷跷板开关：厚重两段啪嗒声
  playSwitchToggle(isOn) {
    this.vibrate([16, 20, 12]);
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const f1 = isOn ? 420 : 340;
    const f2 = isOn ? 680 : 480;

    [0, 0.028].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'triangle';
      const f = i === 0 ? f1 : f2;
      osc.frequency.setValueAtTime(f, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f * 0.38, now + offset + 0.032);
      gain.gain.setValueAtTime(i === 0 ? 0.09 : 0.2, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.04);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.045);
    });
  }

  // 3. 阻尼波轮：轻脆棘轮“哒”
  playWheelTick(wheelIndex = 0) {
    this.vibrate(8);
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = [1350, 1520, 1680][wheelIndex % 3];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.02);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  // 4. 360°摇杆：柔韧推拉与弹性回中
  playJoystickPop(isRelease = false) {
    this.vibrate(isRelease ? 12 : 7);
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (isRelease) {
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.075);
    } else {
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    }
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // 5. 刻度转盘：机械表滴答声
  playDialTick(step = 0) {
    this.vibrate(7);
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = step % 3 === 0 ? 1850 : 1480;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.018);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  // 6. 呼吸气囊：长按柔和共鸣 + 松手治愈风铃
  startBreathHold() {
    this.vibrate(10);
    const ctx = this.ensureAudio();
    if (!ctx) return;
    this.stopBreathHold(false);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(261.63, now); // C4
    osc.frequency.linearRampToValueAtTime(392.0, now + 1.8); // G4
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.8);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    this.breathOsc = osc;
    this.breathGain = gain;
  }

  stopBreathHold(playReleaseChime = true, charge = 0.5) {
    const ctx = this.ctx;
    if (this.breathOsc && this.breathGain && ctx) {
      const now = ctx.currentTime;
      try {
        this.breathGain.gain.cancelScheduledValues(now);
        this.breathGain.gain.setTargetAtTime(0.0001, now, 0.08);
        this.breathOsc.stop(now + 0.35);
      } catch (_) {}
    }
    this.breathOsc = null;
    this.breathGain = null;

    if (playReleaseChime) {
      this.vibrate(charge > 0.5 ? [14, 24, 18] : 10);
      this.playSoftChime([523.25, 659.25, 783.99]); // C5 E5 G5
    }
  }

  // 压力清零：光遇感五声音阶治愈琶音
  playClearCelebration() {
    this.vibrate([18, 36, 18, 36, 32]);
    this.playSoftChime([523.25, 587.33, 659.25, 783.99, 1046.5], 0.085);
  }

  playSoftChime(notes, stepSec = 0.06) {
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = now + i * stepSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }
}

export const audioHaptics = new AudioHaptics();
