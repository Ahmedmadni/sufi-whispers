import {KhatmaCreateError,createErrorStatus} from "./khatma-create-errors";
import {KhatmaPartError,partErrorStatus} from "./khatma-part-errors";
import {parseKhatmaGatewayRequest} from "./khatma-gateway-validation";

type Dependencies = {
 allow: (request: Request, operation: string) => Promise<boolean>;
 rpc: (operation: string, args: Record<string, unknown>) => Promise<unknown>;
};
const reply = (status: number, value: unknown) => new Response(JSON.stringify(value), {
 status, headers: {"content-type":"application/json","cache-control":"no-store"},
});
export async function handleKhatmaGateway(request: Request, operation: string, deps: Dependencies): Promise<Response> {
 if (request.method !== "POST") return reply(405,{error:"Method not allowed"});
 if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") return reply(415,{error:"Unsupported content type"});
 try {
  if (!(await deps.allow(request, operation))) return reply(429,{error:"Too many requests"});
  if (!request.body) return reply(400,{error:"Invalid request"});
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let body = "", size = 0;
  try {
   for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) { await reader.cancel(); return reply(413,{error:"Request too large"}); }
    body += decoder.decode(value,{stream:true});
   }
   body += decoder.decode();
  } finally { reader.releaseLock(); }
  const parsed = parseKhatmaGatewayRequest(operation,body);
  if (!parsed) return reply(400,{error:"Invalid request"});
  const result = await deps.rpc(parsed.method,parsed.args);
  return reply(200,result ?? null);
 } catch (error) {
  if(error instanceof KhatmaCreateError) return reply(createErrorStatus(error.code),{error:error.code});
  if(error instanceof KhatmaPartError) return reply(partErrorStatus(error.code),{error:error.code});
  return reply(503,{error:"Service unavailable"});
 }
}
