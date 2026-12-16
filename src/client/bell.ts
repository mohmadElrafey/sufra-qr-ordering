let context: AudioContext | null = null;

/** Two short notes of a counter bell, generated so there is no audio file to load. */
export function ringBell(): void {
  context ??= new AudioContext();
  // Browsers suspend audio until the visitor interacts; the sound switch is that interaction.
  void context.resume();
  const start = context.currentTime;
  for (const [delay, frequency] of [
    [0, 1568],
    [0.16, 2093],
  ] as const) {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = "triangle";
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start + delay);
    volume.gain.linearRampToValueAtTime(0.22, start + delay + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.001, start + delay + 0.7);
    tone.connect(volume).connect(context.destination);
    tone.start(start + delay);
    tone.stop(start + delay + 0.75);
  }
}
