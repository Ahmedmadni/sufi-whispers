import {useEffect,useLayoutEffect,useMemo,useRef,useState,type PointerEvent as ReactPointerEvent} from "react";
import {MapPin,Minus,Plus,Navigation,Maximize,ArrowUp,ArrowDown,ArrowLeft,ArrowRight} from "lucide-react";
import type {VisitPlace} from "@/data/visit-places";
import {fitMap,project,panMap,visibleTiles,TILE} from "@/lib/visit-map";
import {mapsDirections,validCoordinates,type Coordinates} from "@/lib/visit-tools";
const btn="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[#B8C8C0] bg-[#F5F7F4] text-[#0E2B24]";
export function VisitMap({places}:{places:VisitPlace[]}){
 const points=useMemo(()=>places.filter((p):p is VisitPlace&{coordinates:Coordinates}=>!!p.coordinates&&validCoordinates(p.coordinates)),[places]);
 const key=points.map(p=>p.id+":"+p.coordinates.latitude+":"+p.coordinates.longitude).sort().join("|");
 const hasPoints=points.length>0;
 const frame=useRef<HTMLDivElement>(null);
 const drag=useRef<{id:number;x:number;y:number}|null>(null);
 const [size,setSize]=useState({width:300,height:320});
 const [view,setView]=useState(()=>fitMap(points.map(p=>p.coordinates),300,320));
 const [selected,setSelected]=useState("");
 const previousKey=useRef(key);
 // Auto-fit only until the user explicitly navigates; selection and viewport intent are independent.
 const manualView=useRef(false);
 const [tileError,setTileError]=useState(false),[connected,setConnected]=useState(false);
 // The map frame is conditionally mounted after filtering. Observe every new frame.
 useEffect(()=>{const el=frame.current;if(!hasPoints||!el)return;const measure=()=>{const width=Math.max(1,Math.round(el.clientWidth)),height=Math.max(1,Math.round(el.clientHeight));setSize(prev=>prev.width===width&&prev.height===height?prev:{width,height});};measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>{ro.disconnect();drag.current=null;};},[hasPoints]);
 // Filtering changes the marker set; resizing must preserve manual navigation even with no selected marker.
 useLayoutEffect(()=>{
  const changed=previousKey.current!==key;
  previousKey.current=key;
  if(changed){manualView.current=false;drag.current=null;setSelected("");setTileError(false);}
  if(!manualView.current)setView(fitMap(points.map(p=>p.coordinates),size.width,size.height));
 },[key,size.width,size.height]);
 useEffect(()=>{setTileError(false);},[view.center.latitude,view.center.longitude,view.zoom,connected]);
 const current=points.find(p=>p.id===selected);
 const map=visibleTiles(view.center,view.zoom,size.width,size.height);
 function zoom(delta:number){manualView.current=true;setView(v=>({...v,zoom:Math.min(17,Math.max(3,v.zoom+delta))}));}
 function pan(dx:number,dy:number){manualView.current=true;setView(v=>{return {...v,center:panMap(v.center,v.zoom,dx,dy)};});}
 function fit(){manualView.current=false;setView(fitMap(points.map(p=>p.coordinates),size.width,size.height));setSelected("");}
 function focus(id:string){if(!id){setSelected("");return;}const p=points.find(x=>x.id===id);if(p){manualView.current=true;setSelected(id);setView(v=>({center:p.coordinates,zoom:Math.max(v.zoom,14)}));}}
 function beginDrag(e:ReactPointerEvent<HTMLDivElement>){
  if(!e.isPrimary||e.button!==0||drag.current||(e.target instanceof Element&&e.target.closest("button,a")))return;
  drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);
 }
 function endDrag(e:ReactPointerEvent<HTMLDivElement>){
  const start=drag.current;if(!start||start.id!==e.pointerId)return;drag.current=null;
  const dx=start.x-e.clientX,dy=start.y-e.clientY;
  // Commit only on release so dragging does not request a stream of intermediate tiles.
  if(Math.hypot(dx,dy)>=8)pan(dx,dy);
 }
 function cancelDrag(e:ReactPointerEvent<HTMLDivElement>){if(drag.current?.id===e.pointerId)drag.current=null;}
 return <section className="rihab-visit-map rounded-2xl border border-[#D4AA62]/50 bg-[#F5F7F4] p-3 space-y-3" style={{color:"#0E2B24"}} aria-label="خريطة المقامات">
  <div className="flex flex-wrap justify-between items-center gap-2"><h2 className="font-display text-lg font-bold">خريطة المقامات</h2><span className="text-sm">{points.length} من {places.length} على الخريطة</span></div>
  {points.length===0?<p role="status" className="text-sm">لا توجد إحداثيات في نتائج البحث الحالية. استخدم القائمة والاتجاهات.</p>:<>
   <div ref={frame} dir="ltr" className="relative w-full overflow-hidden rounded-xl border border-[#B8C8C0] bg-[#E2EBE6]" style={{height:"clamp(300px,48vh,460px)",touchAction:"none",userSelect:"none",cursor:"grab"}} aria-label="مواقع المقامات الجغرافية" onPointerDown={beginDrag} onPointerUp={endDrag} onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}>
    {connected&&map.tiles.map(t=><img key={t.key} src={t.url} alt="" aria-hidden="true" draggable={false} onError={()=>setTileError(true)} style={{position:"absolute",left:t.left,top:t.top,width:TILE,height:TILE,maxWidth:"none"}}/>)}
    {!connected&&<div className="absolute inset-0 grid place-items-center pointer-events-none" aria-hidden="true"><div className="bg-[#F5F7F4]/90 rounded-lg p-2 text-xs">عرض الإحداثيات · فعّل خلفية الخريطة</div></div>}
    {points.map(p=>{const m=project(p.coordinates,view.zoom),x=m.x-map.left,y=m.y-map.top;if(x<0||x>size.width||y<0||y>size.height)return null;return <button key={p.id} type="button" title={p.name} aria-label={p.name} aria-pressed={selected===p.id} onClick={()=>{manualView.current=true;setSelected(p.id);}} className="absolute grid place-items-center rounded-full shadow-md" style={{left:x,top:y,transform:"translate(-50%,-50%)",width:36,height:36,background:selected===p.id?"#D4AA62":"#1F4D41",color:selected===p.id?"#0E2B24":"#FFFFFF",border:"2px solid #FFFFFF",zIndex:selected===p.id?3:2}}><MapPin size={19}/></button>;})}
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="absolute bottom-0 right-0 bg-white/95 px-2 py-1 text-[11px] underline" style={{color:"#0E2B24",zIndex:4}}>© OpenStreetMap contributors</a>
   </div>
   <p className="text-xs">اسحب داخل الخريطة بإصبعك أو بالفأرة لتحريكها، أو استخدم أزرار الاتجاهات.</p>
   <div className="flex flex-wrap items-center gap-1" role="group" aria-label="أدوات الخريطة">
    <button type="button" className={btn} aria-label="تكبير الخريطة" disabled={view.zoom>=17} onClick={()=>zoom(1)}><Plus size={19}/></button><button type="button" className={btn} aria-label="تصغير الخريطة" disabled={view.zoom<=3} onClick={()=>zoom(-1)}><Minus size={19}/></button><button type="button" className={btn} aria-label="إظهار كل المقامات" onClick={fit}><Maximize size={19}/></button>
    <button type="button" className={btn} aria-label="تحريك شمالًا" onClick={()=>pan(0,-100)}><ArrowUp size={17}/></button><button type="button" className={btn} aria-label="تحريك جنوبًا" onClick={()=>pan(0,100)}><ArrowDown size={17}/></button><button type="button" className={btn} aria-label="تحريك غربًا" onClick={()=>pan(-100,0)}><ArrowLeft size={17}/></button><button type="button" className={btn} aria-label="تحريك شرقًا" onClick={()=>pan(100,0)}><ArrowRight size={17}/></button>
    <button type="button" className={btn+" px-3 text-sm"} aria-pressed={connected} onClick={()=>setConnected(v=>!v)}>{connected?"إخفاء الخلفية":"عرض خريطة الإنترنت"}</button>
   </div>
   {tileError&&<p role="status" className="text-sm">تعذر تحميل بعض أجزاء الخريطة. تبقى الإحداثيات والاتجاهات متاحة.</p>}
   <label className="block text-sm">اختيار مقام على الخريطة<select aria-label="اختيار مقام على الخريطة" value={selected} onChange={e=>focus(e.target.value)} className="block w-full min-w-0 rounded-lg border px-3 py-2 mt-1" style={{background:"#FFFFFF",color:"#0E2B24"}}><option value="">اختر مقامًا</option>{points.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   {current&&<div className="rounded-xl border border-[#B8C8C0] p-3 space-y-2"><h3 className="font-display font-bold">{current.name}</h3><p className="text-sm">{current.country} · {current.governorate} · {current.area}</p><a href={mapsDirections(current.destination)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 min-h-11 bg-[#1F4D41] text-white"><Navigation size={17}/> الاتجاهات عبر Google Maps</a></div>}
   <p className="text-xs">خلفية الخريطة تحتاج الإنترنت. لا نرسل موقعك إلى مزود الخريطة؛ العلامات تعتمد على الإحداثيات الموجودة في الدليل وليست تحديدًا لقبر فرد.</p>
  </>}
 </section>;
}
