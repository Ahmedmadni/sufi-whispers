import {handleKhatmaGateway} from "./khatma-gateway-handler";
import {createKhatmaGatewayAdapter} from "./khatma-gateway-adapter";
export async function khatmaServerIngress(request:Request,env:unknown):Promise<Response|null>{
 const path=new URL(request.url).pathname;
 if(!path.startsWith("/api/khatma/")) return null;
 const unavailable=()=>new Response(JSON.stringify({error:"Service unavailable"}),{status:503,headers:{"content-type":"application/json","cache-control":"no-store"}});
 const e=(env??{}) as Record<string,unknown>;
 const get=(k:string)=>typeof e[k]==="string"?e[k] as string:"";
 const secret=get("KHATMA_INGRESS_SECRET");
 const identity=request.headers.get("x-khatma-verified-identity");
 // Only a trusted reverse proxy may inject these headers; it must strip client values.
 if(secret.length<32 || request.headers.get("x-khatma-ingress-secret")!==secret || !identity) return unavailable();
 try{
  const adapter=createKhatmaGatewayAdapter({url:get("KHATMA_SERVER_URL"),serviceKey:get("KHATMA_SERVICE_KEY"),identitySecret:get("KHATMA_IDENTITY_SECRET"),trustedIdentity:()=>identity});
  return await handleKhatmaGateway(request,path.slice("/api/khatma/".length),adapter);
 }catch{return unavailable();}
}
