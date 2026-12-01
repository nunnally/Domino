// Melodia original da página: sinos suaves sobre acordes de piano sintetizado.
// A reprodução começa apenas após o clique e não depende de serviços externos.
export function createChristmasMusic() {
  let context: AudioContext | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let master: GainNode | null = null;
  const beat = 0.48;
  const melody: Array<[number, number]> = [
    [76, 0], [79, 1], [81, 2], [79, 3.5], [76, 4], [74, 5], [72, 6],
    [74, 8], [77, 9], [79, 10], [77, 11.5], [74, 12], [72, 13], [71, 14],
    [72, 16], [76, 17], [79, 18], [83, 19.5], [81, 20], [79, 21], [76, 22],
    [77, 24], [76, 25], [74, 26], [72, 28], [79, 30],
  ];

  const note = (pitch: number, at: number, length: number, volume: number, bell = false) => {
    if (!context || !master) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = bell ? "sine" : "triangle";
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(volume, at + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(at);
    oscillator.stop(at + length + 0.05);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
  };

  const schedule = (start: number) => {
    if (!context) return;
    melody.forEach(([pitch, position]) => {
      note(pitch, start + position * beat, 1.5, 0.2, true);
      note(pitch + 12, start + position * beat, 0.7, 0.035, true);
    });
    [[48, 52, 55], [53, 57, 60], [45, 48, 52], [43, 47, 50]].forEach((chord, index) => {
      chord.forEach((pitch, voice) => note(pitch, start + index * 8 * beat + voice * 0.045, 3.5, 0.055));
    });
    const nextStart = start + beat * 32;
    timer = setTimeout(() => schedule(nextStart), Math.max(100, (nextStart - context.currentTime - 0.35) * 1000));
  };

  return {
    async play() {
      context ??= new AudioContext();
      await context.resume();
      if (timer !== undefined) return;
      master = context.createGain();
      master.gain.value = 0.24;
      master.connect(context.destination);
      schedule(context.currentTime + 0.06);
    },
    stop() {
      clearTimeout(timer);
      timer = undefined;
      if (context && master) {
        master.gain.setTargetAtTime(0, context.currentTime, 0.06);
        const stoppedMaster = master;
        setTimeout(() => stoppedMaster.disconnect(), 350);
      }
      master = null;
    },
    dispose() {
      clearTimeout(timer);
      timer = undefined;
      void context?.close();
      context = null;
      master = null;
    },
  };
}
