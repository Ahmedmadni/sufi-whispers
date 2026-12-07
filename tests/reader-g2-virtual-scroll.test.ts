import {describe,expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {createContinuousLayout,continuousWindow,pageAtContinuousOffset,preserveContinuousScroll,storedReaderMode,persistReaderMode,retainContinuousRenderSnapshot} from "../src/lib/reader-continuous";
describe("G2 bounded continuous book geometry",()=>{
  const lay=createContinuousLayout(1040,360,()=>1.5,12);
  test("does not render or allocate page pixels to create a full scroll geometry",()=>{
    expect(lay.pageCount).toBe(1040);
    expect(lay.starts).toHaveLength(1041);
    expect(lay.heights).toHaveLength(1040);
    expect(lay.totalHeight).toBe(1040*540+1039*12);
  });
  test("only two to five pages near the viewport render, even on 1040-page book",()=>{
    for(const p of [1,50,250,500,1030,1040]){
      const snap=continuousWindow(lay,lay.starts[p-1],760);
      expect(snap.rendered).toBeLessThanOrEqual(5);
      expect(snap.first).toBeGreaterThanOrEqual(1);
      expect(snap.last).toBeLessThanOrEqual(1040);
      expect(snap.first).toBeLessThanOrEqual(p);
      expect(snap.last).toBeGreaterThanOrEqual(p);
    }
  });
  test("high zoom renders fewer adjacent canvases instead of exhausting mobile WebView",()=>{
    const huge=createContinuousLayout(1040,1600,()=>1.4,12);
    const near=continuousWindow(huge,huge.starts[399],800,0);
    expect(near.rendered).toBe(1);
    expect(near.current).toBe(400);
  });
  test("boundary offsets and active page are stable",()=>{
    expect(pageAtContinuousOffset(lay,0)).toBe(1);
    expect(pageAtContinuousOffset(lay,lay.starts[50])).toBe(51);
    expect(pageAtContinuousOffset(lay,Infinity)).toBe(1);
    expect(pageAtContinuousOffset(lay,lay.totalHeight)).toBe(1040);
    expect(continuousWindow(createContinuousLayout(0,360,()=>1),0,300).rendered).toBe(0);
  });
  test("rotation preserves current page and percentage-of-page even when dimensions change",()=>{
    const before=createContinuousLayout(800,360,()=>1.4);
    const after=createContinuousLayout(800,560,()=>1.4);
    const previous=before.starts[249]+before.heights[249]*.35;
    const target=preserveContinuousScroll(before,after,previous);
    expect(pageAtContinuousOffset(after,target)).toBe(250);
    expect(Math.abs((target-after.starts[249])/after.heights[249]-.35)).toBeLessThan(.02);
    expect(preserveContinuousScroll(createContinuousLayout(0,360,()=>1),after,200)).toBe(0);
  });
  test("different source image page dimensions generate correct independent offsets",()=>{
    const g=createContinuousLayout(3,200,p=>p===2?2:1,10);
    expect(g.heights).toEqual([200,400,200]);
    expect(g.starts).toEqual([0,210,620,820]);
  });
  test("invalid geometry is safely clamped",()=>{
    expect(createContinuousLayout(25000,300,()=>1).pageCount).toBe(0);
    const x=createContinuousLayout(2,NaN,()=>NaN,-4);
    expect(x.heights).toEqual([510,510]);
  });
  test("continuous reading is the default and legacy paged preferences migrate safely",()=>{
    const values=new Map<string,string>();
    const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,v:string)=>{values.set(key,v)}};
    expect(storedReaderMode("ward",storage)).toBe("continuous");
    persistReaderMode("ward","continuous",storage);
    expect(storedReaderMode("ward",storage)).toBe("continuous");
    values.set("reader.mode.ward","paged");
    expect(storedReaderMode("ward",storage)).toBe("continuous");
  });
  test("the component never mounts every source image or PDF canvas",()=>{
    const s=readFileSync("src/components/ContinuousBookStack.tsx","utf8");
    expect(s).toContain("pages.map(page=>(");
    expect(s).toContain("continuousWindow(layout,snapshot.top,snapshot.height,overscan)");
    expect(s).toContain("scrollTo({top,behavior:\"auto\"})");
    expect(s).not.toContain("Array.from({length:layout.pageCount}");
  });
});

test("scrolling within an unchanged render window retains the same React snapshot",()=>{
 const layout=createContinuousLayout(1040,360,()=>2,12);
 const initial={top:0,height:300};
 let snapshot=initial;
 for(let top=1;top<=200;top++){
  snapshot=retainContinuousRenderSnapshot(layout,snapshot,{top,height:300},1);
  expect(snapshot).toBe(initial);
 }
 const moved={top:layout.starts[2],height:300};
 expect(retainContinuousRenderSnapshot(layout,snapshot,moved,1)).toBe(moved);
});
test("active reading page can change without remounting the virtual window",()=>{
 const layout=createContinuousLayout(5,200,()=>1,0);
 const before={top:0,height:500},after={top:50,height:500};
 const a=continuousWindow(layout,before.top,before.height,1);
 const b=continuousWindow(layout,after.top,after.height,1);
 expect(a.current).toBe(1);expect(b.current).toBe(2);
 expect(a.first).toBe(b.first);expect(a.last).toBe(b.last);
 expect(retainContinuousRenderSnapshot(layout,before,after,1)).toBe(before);
 const reader=readFileSync("src/components/ContinuousBookStack.tsx","utf8");
 expect(reader).toContain("const current=continuousWindow(layout,top,height).current");
 expect(reader).toContain("liveCallback.current(current)");
});
test("viewport resize and overscan changes still update the visible page window",()=>{
 const layout=createContinuousLayout(30,200,()=>1,0);
 const previous={top:400,height:200},larger={top:400,height:800};
 expect(retainContinuousRenderSnapshot(layout,previous,larger,0)).toBe(larger);
 expect(retainContinuousRenderSnapshot(layout,previous,{...previous},0)).toBe(previous);
 expect(continuousWindow(layout,400,200,0).rendered).toBeLessThan(continuousWindow(layout,400,200,1).rendered);
});
