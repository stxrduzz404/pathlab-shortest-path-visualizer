export class AnimationPlayer {
  constructor(onFrame, onState) { this.onFrame = onFrame; this.onState = onState; this.events = []; this.index = 0; this.speed = 80; this.timer = null; }
  load(events) { this.stop(); this.events = events; this.index = 0; this.onState(this); }
  step() { if (this.index >= this.events.length) { this.pause(); return; } this.onFrame(this.events[this.index], this.index, this.events.length); this.index++; this.onState(this); if (this.index >= this.events.length) this.pause(); }
  play() { if (this.timer || !this.events.length) return; if (this.index >= this.events.length) this.index = 0; this.timer = setInterval(() => this.step(), this.speed); this.onState(this); }
  pause() { clearInterval(this.timer); this.timer = null; this.onState(this); }
  stop() { this.pause(); this.events = []; this.index = 0; this.onState(this); }
  replay() { this.pause(); this.index = 0; this.play(); }
  seek(frameNumber) {
    if (!this.events.length || !Number.isInteger(frameNumber)) return;
    this.pause();
    const next = Math.max(1, Math.min(this.events.length, frameNumber));
    this.index = next;
    this.onFrame(this.events[next - 1], next - 1, this.events.length);
    this.onState(this);
  }
  setSpeed(ms) { this.speed = ms; if (this.timer) { this.pause(); this.play(); } }
}
