import type { Coordinates } from "./visit-tools";
export type MapPoint={x:number;y:number};
export const TILE=256;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export function project(p:Coordinates,z:number):MapPoint{
 const world=TILE*2**z,lat=clamp(p.latitude,-85.05112878,85.05112878)*Math.PI/180;
 return {x:(p.longitude+180)/360*world,y:(1-Math.asinh(Math.tan(lat))/Math.PI)/2*world};
}
export function unproject(p:MapPoint,z:number):Coordinates{
 const world=TILE*2**z;
 return {longitude:clamp(p.x/world*360-180,-180,180),latitude:Math.atan(Math.sinh(Math.PI*(1-2*clamp(p.y,0,world)/world)))*180/Math.PI};
}
export function fitMap(points:Coordinates[],width:number,height:number){
 if(!points.length)return {center:{latitude:26,longitude:35},zoom:5};
 const normalized=points.map(p=>project(p,0));
 const x=normalized.map(p=>p.x),y=normalized.map(p=>p.y);
 const minX=Math.min(...x),maxX=Math.max(...x),minY=Math.min(...y),maxY=Math.max(...y);
 const zoom=clamp(Math.floor(Math.log2(Math.min(Math.max(32,width-80)/Math.max(.00001,maxX-minX),Math.max(32,height-80)/Math.max(.00001,maxY-minY)))),3,15);
 return {center:unproject({x:(minX+maxX)/2,y:(minY+maxY)/2},0),zoom};
}
export function visibleTiles(center:Coordinates,z:number,width:number,height:number){
 const p=project(center,z),left=p.x-width/2,top=p.y-height/2,n=2**z;
 const tiles:{key:string;url:string;left:number;top:number}[]=[];
 for(let y=Math.max(0,Math.floor(top/TILE));y<=Math.min(n-1,Math.floor((top+height-1)/TILE));y++){
  for(let x=Math.max(0,Math.floor(left/TILE));x<=Math.min(n-1,Math.floor((left+width-1)/TILE));x++){
   tiles.push({key:z+"/"+x+"/"+y,url:"https://tile.openstreetmap.org/"+z+"/"+x+"/"+y+".png",left:x*TILE-left,top:y*TILE-top});
  }
 }
 return {left,top,tiles};
}

/** Pan in projected pixels; a released drag requests just the final viewport. */
export function panMap(center:Coordinates,zoom:number,dx:number,dy:number):Coordinates{
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return center;
 const p=project(center,zoom),world=TILE*2**zoom;
 return unproject({x:clamp(p.x+dx,0,world),y:clamp(p.y+dy,0,world)},zoom);
}
