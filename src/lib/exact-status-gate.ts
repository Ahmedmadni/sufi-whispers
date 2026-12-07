/** A foreground read must never overwrite a newer read or an explicit schedule mutation. */
export function createExactStatusGate(){
 let generation=0,active=false,mutating=false;
 return {
  mount(){active=true;generation++;},
  dispose(){active=false;generation++;},
  beginRead(){return active&&!mutating?++generation:null;},
  accepts(ticket:number){return active&&!mutating&&generation===ticket;},
  beginMutation(){if(!active||mutating)return false;mutating=true;generation++;return true;},
  finishMutation(){mutating=false;generation++;},
 };
}
