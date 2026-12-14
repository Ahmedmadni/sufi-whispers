import {expect,test} from "bun:test";
import {handleKhatmaGateway as handle} from "../src/lib/khatma-gateway-handler";
const req = (body:string) => new Request("https://example.test/khatma/list",{method:"POST",headers:{"content-type":"application/json"},body});
test("gateway invokes RPC only for valid allowed requests",async()=>{
 let calls=0;
 const deps={allow:async()=>true,rpc:async()=>{calls++;return [];}};
 expect((await handle(req('{"p_id":null}'),"list",deps)).status).toBe(200);
 expect((await handle(req("{}"),"list",deps)).status).toBe(400);
 expect((await handle(req(" ".repeat(8193)),"list",deps)).status).toBe(413);
 expect((await handle(req("{}"),"unknown",deps)).status).toBe(400);
 expect(calls).toBe(1);
});
test("gateway fails closed when rate limiter denies or fails",async()=>{
 const rpc=async()=>{throw new Error("must not invoke");};
 expect((await handle(req('{"p_id":null}'),"list",{allow:async()=>false,rpc})).status).toBe(429);
 expect((await handle(req('{"p_id":null}'),"list",{allow:async()=>{throw new Error("offline");},rpc})).status).toBe(503);
});
