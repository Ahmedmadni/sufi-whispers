import {expect,test} from "bun:test";
import {CREATE_RETRY_MAX_MS,pendingCreationStatus,discardPendingCreation,submitKhatmaCreation,type CreationStore,type CreationChange,type PendingCreation} from "../src/lib/khatma-create-operation";
const token="12345678-1234-4234-8234-123456789abc",other="22345678-1234-4234-8234-123456789abc";
const resultId="32345678-1234-4234-8234-123456789abc";
const draft={name:" أحمد ",reason:" دعاء ",parts:[3,1,2]};
const now=1700000000000;
function memoryStore(){
 const entries=new Map<string,PendingCreation>();
 let fail=false;
 const store:CreationStore={async change<T>(key:string,update:(current:unknown)=>CreationChange<T>):Promise<T>{
  if(fail)throw new Error("Storage denied");
  const change=update(entries.get(key));
  if(change.value===null)entries.delete(key);
  else if(change.value!==undefined)entries.set(key,change.value);
  return change.result;
 }};
 return {store,entries,setFail:(value:boolean)=>{fail=value;}};
}
test("lost response retains operation identity and canonical payload across reload",async()=>{
 const {store,entries}=memoryStore(),keys:unknown[]=[];
 await expect(submitKhatmaCreation(store,token,draft,async args=>{keys.push(args.p_operation_id);expect(entries.size).toBe(1);expect(args.p_parts).toEqual([1,2,3]);throw new Error("lost response");},now)).rejects.toThrow("lost response");
 expect((await pendingCreationStatus(store,token,now+1)).state).toBe("pending");
 expect(JSON.stringify([...entries])).not.toContain("أحمد");
 expect(JSON.stringify([...entries])).not.toContain("دعاء");
 expect(JSON.stringify([...entries])).not.toContain(token);
 await expect(submitKhatmaCreation(store,token,{name:"أحمد",reason:"دعاء",parts:[2,3,1]},async args=>{keys.push(args.p_operation_id);return resultId;},now+1)).resolves.toEqual({id:resultId,cleanupFailed:false});
 expect(keys[0]).toBe(keys[1]);
 expect((await pendingCreationStatus(store,token,now+2)).state).toBe("none");
 await submitKhatmaCreation(store,token,draft,async args=>{expect(args.p_operation_id).not.toBe(keys[0]);return resultId;},now+2);
});
test("changed, stale and backwards-clock attempts fail before dispatch; explicit discard permits new intent",async()=>{
 const {store}=memoryStore();
 const fail=async()=>{throw new Error("offline");};
 await expect(submitKhatmaCreation(store,token,draft,fail,now)).rejects.toThrow("offline");
 let calls=0;
 const rpc=async()=>{calls++;return resultId;};
 await expect(submitKhatmaCreation(store,token,{...draft,reason:"different"},rpc,now+1)).rejects.toMatchObject({code:"mismatch"});
 await expect(submitKhatmaCreation(store,token,draft,rpc,now-1)).rejects.toMatchObject({code:"stale"});
 const expired=await pendingCreationStatus(store,token,now+CREATE_RETRY_MAX_MS);
 expect(expired.state).toBe("stale");
 await expect(submitKhatmaCreation(store,token,draft,rpc,now+CREATE_RETRY_MAX_MS)).rejects.toMatchObject({code:"stale"});
 expect(calls).toBe(0);
 await discardPendingCreation(store,token,expired);
 await submitKhatmaCreation(store,token,draft,rpc,now+CREATE_RETRY_MAX_MS);
 expect(calls).toBe(1);
});
test("storage failure blocks sending; malformed response retains identity",async()=>{
 const {store,setFail}=memoryStore();let calls=0;
 setFail(true);
 await expect(submitKhatmaCreation(store,token,draft,async()=>{calls++;return resultId;},now)).rejects.toMatchObject({code:"storage"});
 expect(calls).toBe(0);setFail(false);
 await expect(submitKhatmaCreation(store,token,draft,async()=>null,now)).rejects.toMatchObject({code:"uncertain"});
 expect((await pendingCreationStatus(store,token,now)).state).toBe("pending");
});
test("concurrent uncertain submissions share the same key, and identities are isolated by owner",async()=>{
 const {store}=memoryStore();const ids:unknown[]=[];
 let release!:()=>void;const barrier=new Promise<void>(r=>release=r);
 const rpc=async(args:Record<string,unknown>)=>{ids.push(args.p_operation_id);if(ids.length===2)release();await barrier;throw new Error("uncertain");};
 const results=await Promise.allSettled([submitKhatmaCreation(store,token,draft,rpc,now),submitKhatmaCreation(store,token,draft,rpc,now)]);
 expect(results.every(r=>r.status==="rejected")).toBe(true);expect(ids.length).toBe(2);expect(ids[0]).toBe(ids[1]);
 expect((await pendingCreationStatus(store,other,now)).state).toBe("none");
 await submitKhatmaCreation(store,other,draft,async args=>{expect(args.p_operation_id).not.toBe(ids[0]);return resultId;},now);
});
test("confirmed response survives cleanup failure and an outdated cancellation cannot erase a newer operation",async()=>{
 const {store,setFail}=memoryStore();
 const confirmed=await submitKhatmaCreation(store,token,draft,async()=>{setFail(true);return resultId;},now);
 expect(confirmed).toEqual({id:resultId,cleanupFailed:true});
 setFail(false);
 const old=await pendingCreationStatus(store,token,now);
 await discardPendingCreation(store,token,old);
 await expect(submitKhatmaCreation(store,token,draft,async()=>{throw new Error("new request uncertain");},now+1)).rejects.toThrow();
 await expect(discardPendingCreation(store,token,old)).rejects.toMatchObject({code:"changed"});
});

test("outdated Resume cannot publish after another tab confirmed or replaced the operation",async()=>{
 const {store}=memoryStore();
 await expect(submitKhatmaCreation(store,token,draft,async()=>{throw new Error("lost");},now)).rejects.toThrow();
 const pending=await pendingCreationStatus(store,token,now);
 expect(pending.id).toBeDefined();
 await submitKhatmaCreation(store,token,draft,async()=>resultId,now+1,pending.id);
 let calls=0;
 const rpc=async()=>{calls++;return resultId;};
 await expect(submitKhatmaCreation(store,token,draft,rpc,now+2,pending.id)).rejects.toMatchObject({code:"changed"});
 await expect(submitKhatmaCreation(store,token,draft,async()=>{throw new Error("new operation lost");},now+3)).rejects.toThrow();
 const replacement=await pendingCreationStatus(store,token,now+3);
 expect(replacement.id).not.toBe(pending.id);
 await expect(submitKhatmaCreation(store,token,draft,rpc,now+4,pending.id)).rejects.toMatchObject({code:"changed"});
 expect((await pendingCreationStatus(store,token,now+4)).id).toBe(replacement.id);
 expect(calls).toBe(0);
});
