import {upstreamCreateError} from "./khatma-create-errors";
import {upstreamPartError} from "./khatma-part-errors";
const operations = new Set(["list","mine","create","claim","complete","comment","report"]);
export function createKhatmaGatewayAdapter(config:{url:string;serviceKey:string;identitySecret:string;trustedIdentity:(request:Request)=>string|null;fetcher?:typeof fetch}) {
 const url = new URL(config.url);
 if(url.protocol!=="https:" || !config.serviceKey || config.identitySecret.length<32) throw new Error("Invalid gateway configuration");
 const fetcher=config.fetcher??fetch;
 const encoder=new TextEncoder();
 const key=crypto.subtle.importKey("raw",encoder.encode(config.identitySecret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 async function call(method:string,args:Record<string,unknown>){
  const response=await fetcher(new URL("/rest/v1/rpc/khatma_"+method,url),{method:"POST",headers:{apikey:config.serviceKey,Authorization:"Bearer "+config.serviceKey,"Content-Type":"application/json"},body:JSON.stringify(args),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!response.ok) {
   const payload: unknown = await response.json().catch(()=>null);
   const known = upstreamPartError(method,payload)??upstreamCreateError(method,payload);
   if(known) throw known;
   throw new Error("Gateway upstream failure");
  }
  const body=await response.text();
  return body?JSON.parse(body):null;
 }
 return {
  async allow(request:Request,operation:string){
   if(!operations.has(operation)) return false;
   const identity=config.trustedIdentity(request);
   if(!identity || identity.length>256) return false;
   const signature=await crypto.subtle.sign("HMAC",await key,encoder.encode(identity));
   const hash=Array.from(new Uint8Array(signature),b=>b.toString(16).padStart(2,"0")).join("");
   return (await call("gateway_allow",{p_identity_hash:hash}))===true;
  },
  async rpc(operation:string,args:Record<string,unknown>){
   if(!operations.has(operation)) throw new Error("Unknown operation");
   // Explicit keys are never retried against the legacy RPC, even if the new RPC is unavailable.
   return call(operation==="create"&&Object.prototype.hasOwnProperty.call(args,"p_operation_id")?"create_once":operation,args);
  }
 };
}
