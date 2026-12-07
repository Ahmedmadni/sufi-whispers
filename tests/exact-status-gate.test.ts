import {expect,test} from "bun:test";
import {createExactStatusGate} from "../src/lib/exact-status-gate";
test("out-of-order read completion accepts only the newest request",()=>{
 const gate=createExactStatusGate();gate.mount();
 const older=gate.beginRead()!,newer=gate.beginRead()!;
 expect(gate.accepts(older)).toBe(false);
 expect(gate.accepts(newer)).toBe(true);
});
test("cancellation or replacement invalidates in-flight reads and blocks polling until completion",()=>{
 const gate=createExactStatusGate();gate.mount();
 const old=gate.beginRead()!;
 expect(gate.beginMutation()).toBe(true);
 expect(gate.beginMutation()).toBe(false);
 expect(gate.accepts(old)).toBe(false);
 expect(gate.beginRead()).toBeNull();
 gate.finishMutation();
 const fresh=gate.beginRead()!;
 expect(gate.accepts(fresh)).toBe(true);
 expect(gate.accepts(old)).toBe(false);
});
test("unmount and remount never accept the previous lifecycle's responses",()=>{
 const gate=createExactStatusGate();gate.mount();
 const old=gate.beginRead()!;
 gate.dispose();expect(gate.beginRead()).toBeNull();expect(gate.accepts(old)).toBe(false);
 gate.mount();expect(gate.accepts(old)).toBe(false);
 expect(gate.accepts(gate.beginRead()!)).toBe(true);
});
