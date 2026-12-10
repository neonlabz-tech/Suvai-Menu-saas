let sharedCtx: AudioContext | null = null;

/** Plays a 3-tone alert chime, reusing a single AudioContext to avoid browser instance limits. */
export function playOrderBeep() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    if (!sharedCtx || sharedCtx.state === "closed") sharedCtx = new Ctx();
    const ctx = sharedCtx!;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    [0, 0.22, 0.44].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.2);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.22);
    });
  } catch {}
}
