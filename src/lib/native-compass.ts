import type { Coordinates } from "./visit-tools";
export type CompassReading = { fresh: boolean; heading?: number; accuracy?: number; level?: boolean };
type NativeCompass = {
  start(options: Coordinates & {session: string}): Promise<void>;
  read(options: {session: string}): Promise<CompassReading>;
  stop(options: {session: string}): Promise<void>;
};
type Bridge = { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: { RihabCompass?: NativeCompass }; registerPlugin?: (name: string) => NativeCompass };
function bridge() { return (window as Window & { Capacitor?: Bridge }).Capacitor; }
export function isNativeAndroid() { return bridge()?.getPlatform?.() === "android"; }
export function nativeCompass(): NativeCompass | null {
  const cap = bridge();
  return cap?.Plugins?.RihabCompass ?? cap?.registerPlugin?.("RihabCompass") ?? null;
}
export function usableHeading(reading: CompassReading): number | null {
  return reading.fresh && reading.level === true && (reading.accuracy ?? 0) >= 2 &&
    typeof reading.heading === "number" && Number.isFinite(reading.heading) &&
    reading.heading >= 0 && reading.heading < 360 ? reading.heading : null;
}
