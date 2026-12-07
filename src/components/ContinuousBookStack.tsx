import {useLayoutEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref, type RefObject} from "react";
import {continuousWindow, preserveContinuousScroll, retainContinuousRenderSnapshot, type ContinuousLayout} from "@/lib/reader-continuous";

export type ContinuousBookHandle = { jumpToPage: (page: number) => void };
type Props = {
  layout: ContinuousLayout;
  width: number;
  initialPage: number;
  viewportRef: RefObject<HTMLDivElement | null>;
  onActivePage: (page: number) => void;
  renderPage: (page: number) => ReactNode;
  overscan?: number;
  ref?: Ref<ContinuousBookHandle>;
};

/** Render only the handful of visible pages; placeholders preserve the FULL
 * scroll geometry, but neither adjacent images nor PDF canvases are mounted.
 * Each page remains in its own original, unmodified source order.
 */
export function ContinuousBookStack({layout,width,initialPage,viewportRef,onActivePage,renderPage,overscan=1,ref}:Props) {
  const [snapshot,setSnapshot]=useState({top:0,height:760});
  const didInitialJump=useRef(false);
  const initialPageRef=useRef(initialPage);
  const previousLayout=useRef(layout);
  const liveCallback=useRef(onActivePage);
  const lastActive=useRef(initialPage);
  const frames=useRef<number|null>(null);
  liveCallback.current=onActivePage;

  useImperativeHandle(ref,()=>({
    jumpToPage:(page:number)=>{
      const el=viewportRef.current;
      if(!el || !layout.pageCount)return;
      const index=Math.min(layout.pageCount,Math.max(1,Math.round(page)))-1;
      const top=layout.starts[index];
      el.scrollTo({top,behavior:"auto"});
      // Scroll requests near the end are clamped by the actual scroll container.
      // Render the real viewport immediately, even if no scroll event fires.
      setSnapshot({top:el.scrollTop,height:el.clientHeight||760});
    },
  }),[layout,viewportRef]);

  useLayoutEffect(()=>{
    const el=viewportRef.current;
    if(!el)return;
    // Position exactly at the saved page only when entering continuous mode;
    // zoom and render-window changes must NEVER snap reading back to start.
    if(!didInitialJump.current && layout.pageCount>0) {
      didInitialJump.current=true;
      const clamped=Math.min(layout.pageCount,Math.max(1,Math.round(initialPageRef.current)));
      el.scrollTop=layout.starts[clamped-1];
    } else if(previousLayout.current!==layout && didInitialJump.current) {
      // A scroll event may still be queued in requestAnimationFrame while PDF
      // metadata, device rotation or pinch changes the layout. The React
      // snapshot can therefore lag behind the reader's ACTUAL position.
      // Use the live viewport offset, not the previously rendered snapshot.
      el.scrollTop=preserveContinuousScroll(previousLayout.current,layout,el.scrollTop);
    }
    previousLayout.current=layout;
    const currentTop=el.scrollTop, currentHeight=el.clientHeight||760;
    setSnapshot(previous=>previous.top===currentTop && previous.height===currentHeight
      ? previous : {top:currentTop,height:currentHeight});
    const update=()=>{
      // Read live scroll geometry once per display frame; do not cancel and
      // reschedule on every scroll/resize event.
      if(frames.current!==null)return;
      frames.current=requestAnimationFrame(()=>{
        frames.current=null;
        const top=el.scrollTop,height=el.clientHeight||760;
        // The native scroll container already moves the mounted pages.
        // Skip React reconciliation if the visible/overscan range is unchanged.
        setSnapshot(prev=>retainContinuousRenderSnapshot(layout,prev,{top,height},overscan));
        const current=continuousWindow(layout,top,height).current;
        if(current!==lastActive.current){
          lastActive.current=current;
          liveCallback.current(current);
        }
      });
    };
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(update):null;
    observer?.observe(el);
    el.addEventListener("scroll",update,{passive:true});
    update();
    return ()=> {
      el.removeEventListener("scroll",update);
      observer?.disconnect();
      if(frames.current!==null){cancelAnimationFrame(frames.current);frames.current=null;}
    };
  },[layout,viewportRef,overscan]);

  const view=continuousWindow(layout,snapshot.top,snapshot.height,overscan);
  const pages:number[]=[];
  for(let p=view.first;p<=view.last;p++)pages.push(p);
  return (
    <div className="continuous-book-stack relative flex-shrink-0" dir="ltr"
      style={{width:Math.floor(width),height:layout.totalHeight}}
      role="list" aria-label="صفحات الكتاب بالقراءة المتواصلة">
      {pages.map(page=>(
        <div key={page} role="listitem" aria-label={`صفحة ${page} من ${layout.pageCount}`}
          className="continuous-book-page absolute inset-x-0"
          style={{top:layout.starts[page-1],height:layout.heights[page-1]}}>
          {renderPage(page)}
        </div>
      ))}
    </div>
  );
}
