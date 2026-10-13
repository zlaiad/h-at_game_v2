type SensorApi = { requestPermission?: () => Promise<PermissionState> };
export type TiltStatus = "idle" | "requesting" | "waiting" | "active" | "denied" | "unavailable";

// Called directly from a tap: Safari requires permission requests within that gesture.
export async function startBalanceTilt(onReading: (value: number) => void, onStatus: (status: TiltStatus) => void): Promise<() => void> {
  const noop = () => {};
  if (!window.isSecureContext) { onStatus("unavailable"); return noop; }
  const orientation = window.DeviceOrientationEvent as unknown as SensorApi | undefined;
  const motion = window.DeviceMotionEvent as unknown as SensorApi | undefined;
  const ask = (api: SensorApi | undefined): Promise<boolean> => {
    if (!api) return Promise.resolve(false);
    try { return api.requestPermission ? api.requestPermission().then((value) => value === "granted", () => false) : Promise.resolve(true); }
    catch { return Promise.resolve(false); }
  };
  onStatus("requesting");
  const [allowOrientation, allowMotion] = await Promise.all([ask(orientation), ask(motion)]);
  if (!allowOrientation && !allowMotion) { onStatus(orientation || motion ? "denied" : "unavailable"); return noop; }
  onStatus("waiting");
  let lastOrientation = -Infinity;
  let lastReading = performance.now();
  let active = false;
  const publish = (degrees: number) => {
    if (!Number.isFinite(degrees)) return;
    lastReading = performance.now();
    if (!active) { active = true; onStatus("active"); }
    onReading(Math.abs(degrees) < 1.5 ? 0 : Math.max(-1, Math.min(1, degrees / 22)));
  };
  const angle = () => (window.screen.orientation?.angle ?? (window as Window & { orientation?: number }).orientation ?? 0) * Math.PI / 180;
  const orient = (event: DeviceOrientationEvent) => {
    if (event.gamma === null || !Number.isFinite(event.gamma) || event.beta === null || !Number.isFinite(event.beta)) return;
    lastOrientation = performance.now();
    const a = angle();
    publish(event.gamma * Math.cos(a) + event.beta * Math.sin(a));
  };
  const move = (event: DeviceMotionEvent) => {
    if (performance.now() - lastOrientation < 1000) return;
    const gravity = event.accelerationIncludingGravity;
    if (typeof gravity?.x !== "number" || typeof gravity.y !== "number") return;
    const a = angle();
    publish((-gravity.x * Math.cos(a) + gravity.y * Math.sin(a)) * 5.8);
  };
  if (allowOrientation) window.addEventListener("deviceorientation", orient);
  if (allowMotion) window.addEventListener("devicemotion", move);
  const watchdog = window.setInterval(() => {
    if (performance.now() - lastReading > 1800) {
      onReading(0);
      if (active) active = false;
      onStatus("unavailable");
    }
  }, 1000);
  return () => {
    window.removeEventListener("deviceorientation", orient);
    window.removeEventListener("devicemotion", move);
    window.clearInterval(watchdog);
    onReading(0);
  };
}
