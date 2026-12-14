const operations = new Set(["list","mine","create","claim","complete","comment","report"]);
export function khatmaGatewayEndpoint(base:string,operation:string):string{
 if(!operations.has(operation)) throw new Error("Invalid operation");
 const url=new URL(base);
 if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash) throw new Error("Invalid gateway URL");
 return url.href.replace(/\/+$/,"")+"/"+operation;
}
