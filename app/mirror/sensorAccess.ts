type SensorApi = { requestPermission?: () => Promise<PermissionState> };
export type SensorAccess = { orientation: boolean; motion: boolean; reason?: "prompt" | "denied" | "insecure" | "unsupported" | "cancelled" };
const sessions = new WeakMap<Window, SensorAccess>();
const requests = new WeakMap<Window, Promise<SensorAccess>>();
const none = (reason: SensorAccess["reason"]): SensorAccess => ({ orientation: false, motion: false, reason });
export const hasSensorAccess = (access: SensorAccess) => access.orientation || access.motion;

// Screen-space control: negative moves left, positive moves right.
// Portrait gamma already has that sign. Do not apply another inversion.
export function orientationToGameTilt(gamma: number, beta: number, screenAngle: number): number {
  const angle = screenAngle * Math.PI / 180;
  return gamma * Math.cos(angle) + beta * Math.sin(angle);
}

// WebKit on iOS forwards CoreMotion gravity, whereas Android reports the
// opposite accelerometer convention. Normalize only this fallback, not gamma.
// See WebCoreMotionManager.mm: totalAccel = userAcceleration + gravity.
export function motionToGameTilt(x: number, y: number, screenAngle: number): number {
  const angle = screenAngle * Math.PI / 180;
  const ios = typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  const projected = x * Math.cos(angle) - y * Math.sin(angle);
  return ios ? projected : -projected;
}

export const sensorScreenAngle = (): number => window.screen.orientation?.angle ?? (window as Window & { orientation?: number }).orientation ?? 0;

function APIs() {
  return {
    orientation: window.DeviceOrientationEvent as unknown as SensorApi | undefined,
    motion: window.DeviceMotionEvent as unknown as SensorApi | undefined,
  };
}

/** Grant state lasts for this document only, never a localStorage permission flag. */
export function rememberSensorAccess(access: SensorAccess) {
  if (!hasSensorAccess(access)) return;
  const previous = sessions.get(window);
  sessions.set(window, { orientation: !!previous?.orientation || access.orientation, motion: !!previous?.motion || access.motion });
}

/** No permission request here. Existing grants or actual readings enable later games silently. */
export async function probeSensorAccess(signal?: AbortSignal): Promise<SensorAccess> {
  if (signal?.aborted) return none("cancelled");
  if (!window.isSecureContext) return none("insecure");
  const known = sessions.get(window);
  if (known && hasSensorAccess(known)) return known;
  const apis = APIs();
  if (!apis.orientation && !apis.motion) return none("unsupported");
  const automatic = { orientation: !!apis.orientation && !apis.orientation.requestPermission, motion: !!apis.motion && !apis.motion.requestPermission };
  if (hasSensorAccess(automatic)) return automatic;
  return new Promise((resolve) => {
    const observed: SensorAccess = { orientation: false, motion: false };
    let finished = false;
    const finish = (access: SensorAccess) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      window.removeEventListener("deviceorientation", orientation);
      window.removeEventListener("devicemotion", motion);
      signal?.removeEventListener("abort", cancel);
      rememberSensorAccess(access);
      resolve(access);
    };
    const orientation = (event: DeviceOrientationEvent) => {
      if (typeof event.gamma !== "number" || !Number.isFinite(event.gamma) || typeof event.beta !== "number" || !Number.isFinite(event.beta)) return;
      observed.orientation = true;
      finish({ ...observed });
    };
    const motion = (event: DeviceMotionEvent) => {
      const gravity = event.accelerationIncludingGravity;
      if (typeof gravity?.x !== "number" || !Number.isFinite(gravity.x) || typeof gravity.y !== "number" || !Number.isFinite(gravity.y)) return;
      observed.motion = true;
      // Safari may dispatch motion before orientation in the same update.
      // Do not lock both games to the fallback just because it arrived first.
    };
    const cancel = () => finish(none("cancelled"));
    const timer = window.setTimeout(() => finish(hasSensorAccess(observed) ? { ...observed } : none("prompt")), 900);
    window.addEventListener("deviceorientation", orientation);
    window.addEventListener("devicemotion", motion);
    signal?.addEventListener("abort", cancel, { once: true });
  });
}

/** Must be invoked in the user's tap handler; later games reuse the granted APIs. */
export function requestSensorAccess(): Promise<SensorAccess> {
  if (!window.isSecureContext) return Promise.resolve(none("insecure"));
  const known = sessions.get(window);
  if (known && hasSensorAccess(known)) return Promise.resolve(known);
  const pending = requests.get(window);
  if (pending) return pending;
  const apis = APIs();
  if (!apis.orientation && !apis.motion) return Promise.resolve(none("unsupported"));
  const ask = (api: SensorApi | undefined): Promise<boolean> => {
    if (!api) return Promise.resolve(false);
    try { return api.requestPermission ? api.requestPermission().then((value) => value === "granted", () => false) : Promise.resolve(true); }
    catch { return Promise.resolve(false); }
  };
  const host = window;
  // Both requests start synchronously, preserving Safari's user activation.
  const result = Promise.all([ask(apis.orientation), ask(apis.motion)]).then(([orientation, motion]) => {
    const access: SensorAccess = { orientation, motion, ...(!orientation && !motion ? { reason: "denied" as const } : {}) };
    if (hasSensorAccess(access)) sessions.set(host, access);
    return access;
  }).finally(() => requests.delete(host));
  requests.set(host, result);
  return result;
}
