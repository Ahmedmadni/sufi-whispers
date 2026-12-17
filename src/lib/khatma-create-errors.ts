// Public, allowlisted creation errors; never forward upstream details.
const messages = {
 operation_payload_mismatch: "توجد عملية نشر بنفس المعرّف ولكن ببيانات مختلفة. تحقق من ختماتك قبل بدء طلب جديد.",
 create_expired: "انتهت صلاحية عملية النشر. تحقق من ختماتك قبل بدء طلب جديد.",
 active_request_limit: "لديك ثلاث ختمات نشطة. انتظر انتهاء إحداها قبل نشر ختمة جديدة.",
 invalid_create_operation: "بيانات طلب الختمة غير صالحة.",
} as const;
export type KhatmaCreateErrorCode = keyof typeof messages;
export class KhatmaCreateError extends Error {
 constructor(readonly code: KhatmaCreateErrorCode) { super(messages[code]); this.name="KhatmaCreateError"; }
}
export function createErrorStatus(code: KhatmaCreateErrorCode):number {
 return code==="create_expired"?410:code==="invalid_create_operation"?400:409;
}
export function upstreamCreateError(method:string,payload:unknown):KhatmaCreateError|null {
 if((method!=="create"&&method!=="create_once")||!payload||typeof payload!=="object")return null;
 const {code,message}=payload as Record<string,unknown>;
 if(code==="P0001"&&message==="Active request limit")return new KhatmaCreateError("active_request_limit");
 if(method!=="create_once")return null;
 if(code==="P0001"&&message==="Expired request")return new KhatmaCreateError("create_expired");
 if(code==="22023"&&message==="Operation payload mismatch")return new KhatmaCreateError("operation_payload_mismatch");
 if(code==="22023"&&message==="Invalid create operation")return new KhatmaCreateError("invalid_create_operation");
 return null;
}
export function clientCreateError(method:string,status:number,payload:unknown):KhatmaCreateError|null {
 if(method!=="create"||!payload||typeof payload!=="object")return null;
 const {error}=payload as Record<string,unknown>;
 if(typeof error!=="string"||!Object.prototype.hasOwnProperty.call(messages,error))return null;
 const code=error as KhatmaCreateErrorCode;
 return createErrorStatus(code)===status?new KhatmaCreateError(code):null;
}
