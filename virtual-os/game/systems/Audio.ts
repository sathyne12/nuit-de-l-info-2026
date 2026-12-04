type Channel = "ambience" | "interface" | "notification" | "movement" | "interaction" | "tablet";
const sounds = { "tablet.open": [420, 680], "tablet.close": [560, 330], "interaction.scan": [540, 770], "notification.new": [710, 820] } as const;

export class GameAudio {
  private ctx?: AudioContext;
  volume = 0.4;
  muted = false;
  levels: Record<Channel, number> = { ambience: 1, interface: 1, notification: 1, movement: 1, interaction: 1, tablet: 1 };
  unlock() {
    try { this.ctx ??= new AudioContext(); void this.ctx.resume().catch(() => {}); } catch { /* Audio facultatif. */ }
  }
  play(id: keyof typeof sounds, position?: [number, number, number]) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || this.muted) return;
    const gain = ctx.createGain(), osc = ctx.createOscillator(), now = ctx.currentTime;
    const level = this.volume * this.levels[id.split(".")[0] as Channel] * 0.14;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.012);
    gain.gain.linearRampToValueAtTime(0, now + 0.16);
    osc.frequency.setValueAtTime(sounds[id][0], now);
    osc.frequency.exponentialRampToValueAtTime(sounds[id][1], now + 0.12);
    osc.connect(gain);
    const pan = position ? ctx.createPanner() : undefined;
    if (pan && position) { pan.positionX.value = position[0]; pan.positionY.value = position[1]; pan.positionZ.value = position[2]; gain.connect(pan); pan.connect(ctx.destination); }
    else gain.connect(ctx.destination);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); pan?.disconnect(); };
    osc.start(now); osc.stop(now + 0.18);
  }
  /** Son libre (effets du labyrinthe) : glissement de `from` à `to` Hz. */
  tone(from: number, to: number, duration = .35) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || this.muted) return;
    const gain = ctx.createGain(), osc = ctx.createOscillator(), now = ctx.currentTime;
    const level = this.volume * this.levels.interaction * 0.12;
    osc.type = "triangle";
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + duration * .8);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(now); osc.stop(now + duration + .02);
  }
  dispose() { void this.ctx?.close(); }
}
