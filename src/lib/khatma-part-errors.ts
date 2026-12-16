// Only these business errors are exposed for part mutations. Never return
// upstream error details, hints, SQL or capability tokens to the client.
const messages = {
 part_claimed: "حجز مشارك آخر هذا الجزء. اختر جزءاً متاحاً.",
 khatma_expired: "هذه الختمة غير متاحة أو انتهت صلاحيتها.",
 part_not_owned: "لا يمكنك تأكيد قراءة جزء غير محجوز باسم مشاركتك.",
} as const;
export type KhatmaPartErrorCode = keyof typeof messages;
export class KhatmaPartError extends Error {
 constructor(readonly code: KhatmaPartErrorCode) {
  super(messages[code]);
  this.name = "KhatmaPartError";
 }
}
export function upstreamPartError(operation: string, payload: unknown): KhatmaPartError | null {
 if (operation !== "claim" && operation !== "complete") return null;
 if (!payload || typeof payload !== "object") return null;
 const {code,message} = payload as Record<string,unknown>;
 if (operation === "claim" && code === "23505" && message === "Part already claimed") return new KhatmaPartError("part_claimed");
 if (code === "P0001" && message === "Expired request") return new KhatmaPartError("khatma_expired");
 if (operation === "complete" && code === "42501" && message === "Part not owned") return new KhatmaPartError("part_not_owned");
 return null;
}
export function partErrorStatus(code: KhatmaPartErrorCode): number {
 return code === "part_claimed" ? 409 : code === "khatma_expired" ? 410 : 403;
}
export function clientPartError(operation: string,status: number,payload: unknown): KhatmaPartError | null {
 if (!payload || typeof payload !== "object") return null;
 const {error} = payload as Record<string,unknown>;
 if (operation === "claim" && status === 409 && error === "part_claimed") return new KhatmaPartError(error);
 if ((operation === "claim" || operation === "complete") && status === 410 && error === "khatma_expired") return new KhatmaPartError(error);
 if (operation === "complete" && status === 403 && error === "part_not_owned") return new KhatmaPartError(error);
 return null;
}
