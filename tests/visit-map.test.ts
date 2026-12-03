import {expect,test} from "bun:test";
import {fitMap,project,unproject,visibleTiles} from "../src/lib/visit-map";
import {visitPlaces} from "../src/data/visit-places";
import {readFileSync} from "node:fs";
test("Mercator round-trip and all known directory markers fit the viewport",()=>{
 const points=visitPlaces.flatMap(p=>p.coordinates?[p.coordinates]:[]);
 for(const size of [{w:294,h:320},{w:1000,h:460}]){
  const v=fitMap(points,size.w,size.h),map=visibleTiles(v.center,v.zoom,size.w,size.h);
  for(const p of points){const m=project(p,v.zoom),back=unproject(m,v.zoom);expect(back.latitude).toBeCloseTo(p.latitude,7);expect(back.longitude).toBeCloseTo(p.longitude,7);expect(m.x-map.left).toBeGreaterThanOrEqual(0);expect(m.x-map.left).toBeLessThanOrEqual(size.w);expect(m.y-map.top).toBeGreaterThanOrEqual(0);expect(m.y-map.top).toBeLessThanOrEqual(size.h);}
  expect(map.tiles.length).toBeLessThan(24);expect(map.tiles.every(t=>t.url.startsWith("https://tile.openstreetmap.org/"))).toBe(true);
 }
});
test("map is integrated with filtered directory, no inferred coordinates or user location sent",()=>{
 const ui=readFileSync("src/components/VisitMap.tsx","utf8"),route=readFileSync("src/routes/visit-tools.tsx","utf8");
 expect(route).toContain("<VisitMap places={shown.map(row=>row.place)}");
 expect(ui).toContain("validCoordinates(p.coordinates)");expect(ui).toContain("connected&&map.tiles.map");expect(ui).toContain("© OpenStreetMap contributors");expect(ui).not.toContain("navigator.geolocation");
 expect(ui).toContain("mapsDirections(current.destination)");
});
