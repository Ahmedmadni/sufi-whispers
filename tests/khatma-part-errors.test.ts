import {expect,test} from "bun:test";
import {clientPartError,upstreamPartError} from "../src/lib/khatma-part-errors";
import {handleKhatmaGateway} from "../src/lib/khatma-gateway-handler";
import {createKhatmaGatewayAdapter} from "../src/lib/khatma-gateway-adapter";
const token="12345678-1234-4234-8234-123456789abc";
const base={p_id:token,p_part:4,p_token:token};
test("only exact part mutation errors are translated",()=>{
 expect(upstreamPartError("claim",{code:"23505",message:"Part already claimed"})?.code).toBe("part_claimed");
 expect(upstreamPartError("claim",{code:"23505",message:"private constraint"}) ).toBeNull();
 expect(upstreamPartError("complete",{code:"23505",message:"Part already claimed"})).toBeNull();
 expect(upstreamPartError("comment",{code:"P0001",message:"Expired request"})).toBeNull();
 expect(clientPartError("complete",403,{error:"part_not_owned"})?.message).toContain("لا يمكنك");
 expect(clientPartError("claim",503,{error:"part_claimed"})).toBeNull();
 expect(clientPartError("claim",409,{error:"private SQL"})).toBeNull();
});
test("gateway returns fixed safe error codes for claim conflicts, expiry and unauthorized completion",async()=>{
 const scenarios=[
  {operation:"claim",code:"23505",message:"Part already claimed",status:409,error:"part_claimed"},
  {operation:"claim",code:"P0001",message:"Expired request",status:410,error:"khatma_expired"},
  {operation:"complete",code:"P0001",message:"Expired request",status:410,error:"khatma_expired"},
  {operation:"complete",code:"42501",message:"Part not owned",status:403,error:"part_not_owned"},
  {operation:"claim",code:"23505",message:"unexpected private constraint",status:503,error:"Service unavailable"},
 ];
 for(const scenario of scenarios){
  const fetcher=(async(input:RequestInfo|URL)=>{
   if(String(input).endsWith("khatma_gateway_allow")) return new Response("true");
   return new Response(JSON.stringify({code:scenario.code,message:scenario.message,details:"private token"}),{status:400});
  }) as typeof fetch;
  const adapter=createKhatmaGatewayAdapter({url:"https://db.example.test",serviceKey:"server-key",identitySecret:"x".repeat(32),trustedIdentity:()=>"verified-client",fetcher});
  const args=scenario.operation==="claim"?{...base,p_name:"Reader"}:base;
  const result=await handleKhatmaGateway(new Request("https://app.example.test/api/khatma/"+scenario.operation,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(args)}),scenario.operation,adapter);
  expect(result.status).toBe(scenario.status);
  expect(await result.json()).toEqual({error:scenario.error});
 }
});
