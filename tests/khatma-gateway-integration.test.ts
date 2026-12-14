import {expect,test} from "bun:test";
import {handleKhatmaGateway} from "../src/lib/khatma-gateway-handler";
import {createKhatmaGatewayAdapter} from "../src/lib/khatma-gateway-adapter";
const token="12345678-1234-4234-8234-123456789abc";
test("gateway checks shared limiter before forwarding valid mutations",async()=>{
 const calls:string[]=[];
 let allowed=true;
 const fetcher=(async(input:RequestInfo|URL,init?:RequestInit)=>{
 const method=String(input).split("khatma_").pop()!;
 calls.push(method);
 expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer server-key");
 if(method==="gateway_allow"){
 expect(JSON.parse(String(init?.body)).p_identity_hash).toMatch(/^[0-9a-f]{64}$/);
 return new Response(JSON.stringify(allowed));
 }
 expect(JSON.parse(String(init?.body)).p_parts).toEqual([1,2,3]);
 return new Response(JSON.stringify(token));
 }) as typeof fetch;
 const adapter=createKhatmaGatewayAdapter({url:"https://db.example.test",serviceKey:"server-key",identitySecret:"x".repeat(32),trustedIdentity:()=>"verified-client",fetcher});
 const request=(parts:number[])=>new Request("https://app.example.test/api/khatma/create",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({p_name:"أحمد",p_reason:"دعاء",p_parts:parts,p_token:token})});
 const result=await handleKhatmaGateway(request([1,2,3]),"create",adapter);
 expect(result.status).toBe(200);
 expect(await result.json()).toBe(token);
 expect(result.headers.get("cache-control")).toBe("no-store");
 expect(await (await handleKhatmaGateway(request([1,2]),"create",adapter)).status).toBe(400);
 allowed=false;
 expect((await handleKhatmaGateway(request([1,2,3]),"create",adapter)).status).toBe(429);
 expect(calls).toEqual(["gateway_allow","create","gateway_allow","gateway_allow"]);
});
test("upstream limiter failure prevents mutation and hides error details",async()=>{
 let calls=0;
 const fetcher=(async()=>{calls++;return new Response("private upstream details",{status:500});}) as typeof fetch;
 const adapter=createKhatmaGatewayAdapter({url:"https://db.example.test",serviceKey:"server-key",identitySecret:"x".repeat(32),trustedIdentity:()=>"verified-client",fetcher});
 const response=await handleKhatmaGateway(new Request("https://app.example.test/api/khatma/list",{method:"POST",headers:{"content-type":"application/json"},body:'{"p_id":null}'}),"list",adapter);
 expect(response.status).toBe(503);
 expect(await response.text()).not.toContain("private upstream details");
 expect(calls).toBe(1);
});
