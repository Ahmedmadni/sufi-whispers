import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {createReaderFrameQueue} from "../src/lib/reader-frame-queue";
function fakeClock(){
 let id=0;const callbacks=new Map<number,()=>void>();const cancelled:number[]=[];
 const queue=createReaderFrameQueue({request:fn=>{callbacks.set(++id,fn);return id;},cancel:n=>{cancelled.push(n);}});
 return {queue,callbacks,cancelled,count:()=>id,fire:(n:number)=>callbacks.get(n)?.()};
}
test("rapid pinch movement applies only the latest target once per frame",()=>{
 const c=fakeClock(),seen:number[]=[];
 for(let i=0;i<100;i++)c.queue.enqueue(()=>seen.push(i));
 expect(c.count()).toBe(1);expect(seen).toEqual([]);
 c.fire(1);expect(seen).toEqual([99]);
 c.queue.enqueue(()=>seen.push(100));expect(c.count()).toBe(2);
 c.fire(2);expect(seen).toEqual([99,100]);
});
test("cancellation invalidates even a late old frame and preserves a newer target",()=>{
 const c=fakeClock(),seen:number[]=[];
 c.queue.enqueue(()=>seen.push(1));c.queue.cancel();
 expect(c.cancelled).toEqual([1]);
 c.queue.enqueue(()=>seen.push(2));c.fire(1);expect(seen).toEqual([]);
 c.fire(2);expect(seen).toEqual([2]);
 c.queue.cancel();expect(c.cancelled).toEqual([1]);
});
test("both reader paths share a stable frame queue and cancel when switching surfaces",()=>{
 for(const path of ["src/components/OfflineBookPages.tsx","src/components/PdfBookViewer.tsx"]){
  const ui=readFileSync(path,"utf8");
  expect(ui).toContain("useMemo(createBrowserReaderFrameQueue,[])");
  expect(ui).toContain("pinchFrames.enqueue");
  expect(ui).toContain("useLayoutEffect(()=>()=>pinchFrames.cancel()");
  expect(ui).toContain("const onCancel = () => { pinchFrames.cancel();");
 }
 const stack=readFileSync("src/components/ContinuousBookStack.tsx","utf8");
 expect(stack).toContain("if(frames.current!==null)return;");
});
