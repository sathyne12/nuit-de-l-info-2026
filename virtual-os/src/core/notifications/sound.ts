import { NOTIFICATION_SOUNDS } from "@/config/sounds";
import type { NotificationType } from "@/core/types";

export interface SoundPlayer {
  play(type: NotificationType, volume: number): void;
}

/** Lecteur WebAudio (sons synthétisés, ou fichier si `url` est configurée). */
export class WebAudioSoundPlayer implements SoundPlayer {
  private context: AudioContext | null = null;

  play(type: NotificationType, volume: number): void {
    if (volume <= 0) return;
    const sound = NOTIFICATION_SOUNDS[type];
    try {
      if (sound.url) {
        const audio = new Audio(sound.url);
        audio.volume = Math.min(1, volume);
        void audio.play().catch(() => {});
        return;
      }
      const Ctor = typeof window !== "undefined" ? window.AudioContext : undefined;
      if (!Ctor) return;
      this.context ??= new Ctor();
      const ctx = this.context;
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      let start = ctx.currentTime;
      for (const frequency of sound.notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = sound.wave;
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.25 * volume, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + sound.noteDuration);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + sound.noteDuration + 0.02);
        start += sound.noteDuration * 0.9;
      }
    } catch {
      // L'audio peut être bloqué tant que l'utilisateur n'a pas interagi : on ignore.
    }
  }
}

export const silentSoundPlayer: SoundPlayer = { play: () => {} };
