import { describe, expect, test } from "bun:test";
import { arabicSearch, KAABA, mapsDirections, mapsSearch, qiblaBearing, validCoordinates, distanceKm, rankVisitPlaces } from "../src/lib/visit-tools";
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

test("expanded sourced directory, distance ordering and no invented missing coordinates",()=>{
 expect(visitPlaces.length).toBe(15);
 expect(new Set(visitPlaces.map(p=>p.governorate)).size).toBe(11);
 expect(visitPlaces.filter(p=>p.country==="السعودية").map(p=>p.id)).toEqual(["baqi","malaa","ibn-abbas"]);
 expect(visitPlaces.filter(p=>p.country==="مصر")).toHaveLength(12);
 const point={latitude:31.20556,longitude:29.88222};
 const ranked=rankVisitPlaces(visitPlaces,point,true);
 expect(ranked[0].place.id).toBe("mursi");
 expect(ranked[0].distance).toBe(0);
 expect(ranked.at(-1)?.distance).toBeNull();
 expect(rankVisitPlaces(visitPlaces,null,true).map(r=>r.place.id)).toEqual(visitPlaces.map(p=>p.id));
 expect(distanceKm({latitude:0,longitude:0},{latitude:0,longitude:1})).toBeCloseTo(111.195,1);
 for(const p of visitPlaces){expect(new URL(p.source).protocol).toBe("https:");expect(["مصر","السعودية"]).toContain(p.country);expect(p.destination).toMatch(/(مصر|المملكة العربية السعودية)$/);if(p.visitInfoUrl)expect(new URL(p.visitInfoUrl).hostname).toBe("ekram.amana-md.gov.sa");if(p.coordinates){expect(validCoordinates(p.coordinates)).toBe(true);expect(p.coordinateSource).toBeDefined();}}
});
