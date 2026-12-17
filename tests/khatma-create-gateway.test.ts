import {expect,test} from "bun:test";
import {parseKhatmaGatewayRequest} from "../src/lib/khatma-gateway-validation";
import {handleKhatmaGateway} from "../src/lib/khatma-gateway-handler";
import {createKhatmaGatewayAdapter} from "../src/lib/khatma-gateway-adapter";
import {clientCreateError} from "../src/lib/khatma-create-errors";
const token="12345678-1234-4234-8234-123456789abc",operationId="22345678-1234-4234-8234-123456789abc";
const legacy={p_name:"قارئ",p_reason:"دعاء",p_parts:[1,2,3],p_token:token};
const keyed={...legacy,p_operation_id:operationId};
const req=(args:unknown,operation="create")=>new Request("https://app.test/api/khatma/"+operation,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(args)});
test("operation IDs are optional for creation only and direct create_once is not a public route",()=>{
 expect(parseKhatmaGatewayRequest("create",JSON.stringify(legacy))?.args).toEqual(legacy);
 expect(parseKhatmaGatewayRequest("create",JSON.stringify(keyed))?.args).toEqual(keyed);
 for(const id of ["bad",null,42])expect(parseKhatmaGatewayRequest("create",JSON.stringify({...keyed,p_operation_id:id}))).toBeNull();
 expect(parseKhatmaGatewayRequest("mine",JSON.stringify({p_token:token,p_operation_id:operationId}))).toBeNull();
 expect(parseKhatmaGatewayRequest("create_once",JSON.stringify(keyed))).toBeNull();
});
test("gateway preserves the legacy RPC and routes keyed creates only to service RPC",async()=>{
 const calls:string[]=[];
 const fetcher=(async(input:RequestInfo|URL,init?:RequestInit)=>{
  const method=String(input).split("khatma_").pop()!;calls.push(method);
  if(method==="gateway_allow")return new Response("true");
  expect(JSON.parse(String(init?.body))).toEqual(method==="create_once"?keyed:legacy);
  return new Response(JSON.stringify(token));
 }) as typeof fetch;
 const adapter=createKhatmaGatewayAdapter({url:"https://db.test",serviceKey:"service",identitySecret:"x".repeat(32),trustedIdentity:()=>"trusted",fetcher});
 expect((await handleKhatmaGateway(req(legacy),"create",adapter)).status).toBe(200);
 expect((await handleKhatmaGateway(req(keyed),"create",adapter)).status).toBe(200);
 expect((await handleKhatmaGateway(req(keyed,"create_once"),"create_once",adapter)).status).toBe(429);
 expect(calls).toEqual(["gateway_allow","create","gateway_allow","create_once"]);
});
test("business errors sanitized and upstream failure never falls back to legacy",async()=>{
 const scenarios=[
  {code:"22023",message:"Operation payload mismatch",status:409,error:"operation_payload_mismatch"},
  {code:"P0001",message:"Expired request",status:410,error:"create_expired"},
  {code:"P0001",message:"Active request limit",status:409,error:"active_request_limit"},
  {code:"22023",message:"Invalid create operation",status:400,error:"invalid_create_operation"},
  {code:"PGRST202",message:"private upstream detail",status:503,error:"Service unavailable"},
 ];
 for(const scenario of scenarios){
  const calls:string[]=[];
  const fetcher=(async(input:RequestInfo|URL)=>{
   const method=String(input).split("khatma_").pop()!;calls.push(method);
   if(method==="gateway_allow")return new Response("true");
   return new Response(JSON.stringify({code:scenario.code,message:scenario.message,details:"secret token"}),{status:400});
  }) as typeof fetch;
  const adapter=createKhatmaGatewayAdapter({url:"https://db.test",serviceKey:"service",identitySecret:"x".repeat(32),trustedIdentity:()=>"trusted",fetcher});
  const response=await handleKhatmaGateway(req(keyed),"create",adapter);
  const body=await response.json();
  expect(response.status).toBe(scenario.status);
  expect(body).toEqual({error:scenario.error});
  expect(calls).toEqual(["gateway_allow","create_once"]);
  if(scenario.status!==503)expect(clientCreateError("create",scenario.status,body)?.code).toBe(scenario.error);
 }
});
