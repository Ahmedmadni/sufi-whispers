/** Media callbacks from an abandoned stream must never mutate a new connection. */
export function createRadioSessionGate<T extends object>(){
 let current:T|null=null;
 return {
  replace(value:T){current=value;},
  clear(){current=null;},
  isCurrent(value:T){return current===value;},
 };
}
