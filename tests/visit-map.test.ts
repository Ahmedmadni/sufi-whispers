import {expect,test} from "bun:test";
import {fitMap,project,unproject,visibleTiles,panMap,TILE} from "../src/lib/visit-map";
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

test("map pan moves in projected pixels, clamps world bounds and rejects invalid deltas",()=>{
 const center={latitude:30,longitude:31},z=9,p=project(center,z);
 const moved=project(panMap(center,z,120,-80),z);
 expect(moved.x).toBeCloseTo(p.x+120,6);expect(moved.y).toBeCloseTo(p.y-80,6);
 const edge=project(panMap(center,z,1e9,-1e9),z);
 expect(edge.x).toBeCloseTo(TILE*2**z,6);expect(edge.y).toBeCloseTo(0,6);
 expect(panMap(center,z,NaN,0)).toEqual(center);
});
test("map supports primary pointer release, cancellation and clearing selection without eager tile requests",()=>{
 const ui=readFileSync("src/components/VisitMap.tsx","utf8");
 expect(ui).toContain("onPointerDown={beginDrag}");expect(ui).toContain("onPointerUp={endDrag}");
 expect(ui).toContain("onPointerCancel={cancelDrag}");expect(ui).toContain("onLostPointerCapture={cancelDrag}");
 expect(ui).toContain('closest("button,a")');expect(ui).toContain("Math.hypot(dx,dy)>=8");
 expect(ui).not.toContain("onPointerMove=");expect(ui).toContain('if(!id){setSelected("");return;}');
});

test("conditional map frame reconnects resize observation and clears any interrupted drag",()=>{
 const ui=readFileSync("src/components/VisitMap.tsx","utf8");
 expect(ui).toContain("const hasPoints=points.length>0;");
 expect(ui).toContain("if(!hasPoints||!el)return");
 expect(ui).toContain("ro.disconnect();drag.current=null;};},[hasPoints])");
 expect(ui).toContain("prev.width===width&&prev.height===height?prev");
});

test("map resets selection only for changed marker sets, not late resize measurements",()=>{
 const ui=readFileSync("src/components/VisitMap.tsx","utf8");
 expect(ui).toContain(".sort().join(\"|\")");
 expect(ui).toContain("const changed=previousKey.current!==key;");
 expect(ui).toContain('if(changed){manualView.current=false;drag.current=null;setSelected("");setTileError(false);}');
 expect(ui).toContain("if(!manualView.current)setView(");
 expect(ui).toContain("useLayoutEffect(()=>{");
});

test("manual map navigation persists across resize and selection clearing; fit resets intent",()=>{
 const ui=readFileSync("src/components/VisitMap.tsx","utf8");
 expect(ui).toContain("const manualView=useRef(false)");
 expect(ui).toContain("function zoom(delta:number){manualView.current=true;");
 expect(ui).toContain("function pan(dx:number,dy:number){manualView.current=true;");
 expect(ui).toContain("function fit(){manualView.current=false;");
 expect(ui).toContain('if(!id){setSelected("");return;}');
 expect(ui).toContain("if(p){manualView.current=true;");
 expect(ui).toContain("if(!manualView.current)setView(");
});
