import type {CreationStore,CreationChange} from "./khatma-create-operation";
const DB="rihab-khatma-operations-v1", STORE="pending";
function openStore():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB,1);
  let blocked=false;
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE);};
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>{blocked=true;reject(new Error("Operation store blocked"));};
  req.onsuccess=()=>{if(blocked)req.result.close();else resolve(req.result);};
 });
}
// Every read/compare/write is serialized by an IndexedDB readwrite transaction,
// including across tabs. Resolve only after the transaction commits.
export const browserCreationStore:CreationStore={
 async change<T>(key:string,update:(current:unknown)=>CreationChange<T>):Promise<T>{
  const db=await openStore();
  try{
   return await new Promise<T>((resolve,reject)=>{
    const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE),req=store.get(key);
    let result:T,failure:unknown;
    req.onsuccess=()=>{
     try{
      const change=update(req.result);
      result=change.result;
      if(change.value===null)store.delete(key);
      else if(change.value!==undefined)store.put(change.value,key);
     }catch(error){failure=error;tx.abort();}
    };
    tx.oncomplete=()=>resolve(result);
    tx.onabort=()=>reject(failure??tx.error??new Error("Operation store aborted"));
    tx.onerror=()=>{ /* onabort reports the failure */ };
   });
  }finally{db.close();}
 }
};
