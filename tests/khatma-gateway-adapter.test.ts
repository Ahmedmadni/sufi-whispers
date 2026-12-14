import {expect,test} from "bun:test";
import {createKhatmaGatewayAdapter} from "../src/lib/khatma-gateway-adapter";
test("adapter denies missing identity and hashes trusted identity",async()=>{
 const calls:{url:string;body:string}[]=[];
 const fetcher=(async(input:RequestInfo|URL,init?:RequestInit)=>{
 calls.push({url:String(input),body:String(init?.body)});
 return new Response("true");
 }) as typeof fetch;
 const config={url:"https://example.test",serviceKey:"server-key",identitySecret:"x".repeat(32),fetcher};
 const req=new Request("https://app.test",{headers:{"x-forwarded-for":"spoofed"}});
 expect(await createKhatmaGatewayAdapter({...config,trustedIdentity:()=>null}).allow(req,"list")).toBe(false);
 expect(calls.length).toBe(0);
 const adapter=createKhatmaGatewayAdapter({...config,trustedIdentity:()=>"trusted-ip"});
 expect(await adapter.allow(req,"list")).toBe(true);
 expect(JSON.parse(calls[0]!.body).p_identity_hash).toMatch(/^[0-9a-f]{64}$/);
 expect(calls[0]!.body).not.toContain("trusted-ip");
 expect(await adapter.allow(req,"unknown")).toBe(false);
 expect(calls.length).toBe(1);
});
