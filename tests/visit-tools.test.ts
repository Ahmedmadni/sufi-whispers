import { describe, expect, test } from "bun:test";
import { arabicSearch, KAABA, mapsDirections, mapsSearch, qiblaBearing, validCoordinates } from "../src/lib/visit-tools";
import { visitPlaces } from "../src/data/visit-places";
describe("visit and Qibla", () => {
  test("Cairo points southeast, Riyadh west-southwest", () => {
    expect(qiblaBearing({latitude: 30.0444, longitude: 31.2357})).toBeCloseTo(136, 0);
    const r = qiblaBearing({latitude: 24.7136, longitude: 46.6753})!;
    expect(r).toBeGreaterThan(235); expect(r).toBeLessThan(250);
  });
  test("degenerate and invalid coordinates", () => {
    expect(qiblaBearing(KAABA)).toBeNull();
    expect(validCoordinates({latitude: 91, longitude: 0})).toBe(false);
    expect(() => qiblaBearing({latitude: NaN, longitude: 0})).toThrow();
  });
  test("unique entries, alternate spelling and encoded map destinations", () => {
    expect(new Set(visitPlaces.map(p => p.id)).size).toBe(visitPlaces.length);
    const h = visitPlaces.find(p => p.id === "huriyya")!;
    expect(h.aliases!.map(arabicSearch)).toContain(arabicSearch("السيدة حرية"));
    expect(h.governorate).toBe("بني سويف");
    const url = new URL(mapsDirections(h.destination));
    expect(url.hostname).toBe("www.google.com");
    expect(url.searchParams.get("api")).toBe("1");
    expect(url.searchParams.get("destination")).toBe(h.destination);
    expect(new URL(mapsSearch("مقامات")).searchParams.get("query")).toBe("مقامات");
  });
});
