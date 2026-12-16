const fields = {
 list: ["p_id"], mine: ["p_token"], create: ["p_name","p_reason","p_parts","p_token"],
 claim: ["p_id","p_part","p_name","p_token"], complete: ["p_id","p_part","p_token"],
 comment: ["p_id","p_name","p_body","p_token"], report: ["p_id","p_comment","p_token"],
} as const;
type Operation = keyof typeof fields;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const part = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 30;
export function parseKhatmaGatewayRequest(operation: string, body: string) {
 if (!Object.prototype.hasOwnProperty.call(fields, operation) || new TextEncoder().encode(body).length > 8192) return null;
 const method = operation as Operation;
 let value: unknown;
 try { value = JSON.parse(body); } catch { return null; }
 if (!value || typeof value !== "object" || Array.isArray(value)) return null;
 const args = value as Record<string, unknown>;
 const expected: readonly string[] = method === "create" && Object.prototype.hasOwnProperty.call(args,"p_operation_id") ? [...fields.create,"p_operation_id"] : fields[method];
 if (Object.keys(args).length !== expected.length || !expected.every(k => Object.prototype.hasOwnProperty.call(args,k))) return null;
 for (const k of expected) {
  const v = args[k];
  if (k === "p_id" || k === "p_token" || k === "p_comment" || k === "p_operation_id") {
   if (!(method === "list" && k === "p_id" && v === null) && (typeof v !== "string" || !uuid.test(v))) return null;
  } else if (k === "p_part") {
   if (!part(v)) return null;
  } else if (k === "p_parts") {
   if (!Array.isArray(v) || v.length < 3 || v.length > 30 || !v.every(part) || new Set(v).size !== v.length) return null;
  } else {
   const max = k === "p_name" ? 80 : k === "p_reason" ? 300 : 500;
   if (typeof v !== "string" || !v.trim() || Array.from(v.trim()).length > max) return null;
  }
 }
 return {method,args};
}
