export type Coordinates = { latitude: number; longitude: number };
export const KAABA: Coordinates = { latitude: 21.422487, longitude: 39.826206 };
export const normalizeDegrees = (angle: number) => ((angle % 360) + 360) % 360;
const rad = (value: number) => value * Math.PI / 180;
export function validCoordinates(value: Coordinates): boolean {
  return Number.isFinite(value.latitude) && Number.isFinite(value.longitude)
    && Math.abs(value.latitude) <= 90 && Math.abs(value.longitude) <= 180;
}
export function qiblaBearing(point: Coordinates): number | null {
  if (!validCoordinates(point)) throw new Error("Invalid coordinates");
  const a = rad(point.latitude), b = rad(KAABA.latitude);
  const delta = rad(KAABA.longitude - point.longitude);
  const y = Math.sin(delta) * Math.cos(b);
  const x = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(delta);
  if (Math.hypot(x, y) < 1e-10) return null; // Kaaba or antipodal ambiguity
  return normalizeDegrees(Math.atan2(y, x) * 180 / Math.PI);
}
export function mapsDirections(destination: string): string {
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination);
}
export function mapsSearch(query: string, point?: Coordinates): string {
  const location = point && validCoordinates(point) ? " " + point.latitude + "," + point.longitude : "";
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query + location);
}
export function arabicSearch(value: string): string {
  return value.normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();
}
type NativeGeo = { requestPermissions(options: { permissions: string[] }): Promise<{ location: string; coarseLocation: string }>; getCurrentPosition(options: { enableHighAccuracy: boolean; timeout: number; maximumAge: number }): Promise<{ coords: Coordinates }> };
type Bridge = { isNativePlatform?: () => boolean; registerPlugin?: (name: string) => NativeGeo; Plugins?: { Geolocation?: NativeGeo } };
export async function currentCoordinates(): Promise<Coordinates> {
  const cap = (window as Window & { Capacitor?: Bridge }).Capacitor;
  if (cap?.isNativePlatform?.()) {
    const geo = cap.Plugins?.Geolocation ?? cap.registerPlugin?.("Geolocation");
    if (!geo) throw new Error("Native location unavailable");
    const permission = await geo.requestPermissions({ permissions: ["location"] });
    if (permission.location !== "granted" && permission.coarseLocation !== "granted") throw new Error("Location denied");
    const { coords } = await geo.getCurrentPosition({ enableHighAccuracy: permission.location === "granted", timeout: 15000, maximumAge: 0 });
    if (!validCoordinates(coords)) throw new Error("Invalid location");
    return { latitude: coords.latitude, longitude: coords.longitude };
  }
  if (!navigator.geolocation) throw new Error("Location unavailable");
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
    ({coords}) => resolve({latitude: coords.latitude, longitude: coords.longitude}), reject,
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
  ));
}
