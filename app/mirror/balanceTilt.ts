import { requestSensorAccess, rememberSensorAccess, orientationToGameTilt, motionToGameTilt, sensorScreenAngle, type SensorAccess } from "./sensorAccess.ts";
export type TiltStatus = "idle" | "requesting" | "waiting" | "active" | "denied" | "unavailable";

// Called directly from a tap: Safari requires permission requests within that gesture.
export async function startBalanceTilt(onReading: (value: number) => void, onStatus: (status: TiltStatus) => void, existingAccess?: SensorAccess): Promise<() => void> {
  const noop = () => {};
  if (!window.isSecureContext) { onStatus("unavailable"); return noop; }
  if (!existingAccess) onStatus("requesting");
  const access = existingAccess ?? await requestSensorAccess();
  const { orientation: allowOrientation, motion: allowMotion } = access;
  if (!allowOrientation && !allowMotion) { onStatus(access.reason === "denied" ? "denied" : "unavailable"); return noop; }
  onStatus("waiting");
  const startedAt = performance.now();
  let lastOrientation = -Infinity;
  let lastReading = performance.now();
  let active = false;
  const publish = (degrees: number) => {
    if (!Number.isFinite(degrees)) return;
    lastReading = performance.now();
    if (!active) { active = true; onStatus("active"); }
    onReading(Math.abs(degrees) < 1.5 ? 0 : Math.max(-1, Math.min(1, degrees / 22)));
  };
  const orient = (event: DeviceOrientationEvent) => {
    if (event.gamma === null || !Number.isFinite(event.gamma) || event.beta === null || !Number.isFinite(event.beta)) return;
    lastOrientation = performance.now();
    rememberSensorAccess({ orientation: true, motion: false });
    publish(orientationToGameTilt(event.gamma, event.beta, sensorScreenAngle()));
  };
  const move = (event: DeviceMotionEvent) => {
    if (performance.now() - startedAt < 250) return;
    if (performance.now() - lastOrientation < 1000) return;
    const gravity = event.accelerationIncludingGravity;
    if (typeof gravity?.x !== "number" || typeof gravity.y !== "number") return;
    if (!Number.isFinite(gravity.x) || !Number.isFinite(gravity.y)) return;
    rememberSensorAccess({ orientation: false, motion: true });
    publish(motionToGameTilt(gravity.x, gravity.y, sensorScreenAngle()) * 5.8);
  };
  // Listening never prompts for permission. Keep listening for orientation
  // even if only motion was observed during the initial permission probe.
  window.addEventListener("deviceorientation", orient);
  window.addEventListener("devicemotion", move);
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
