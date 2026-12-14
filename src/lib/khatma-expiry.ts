export function remainingKhatmaMinutes(expires:string,now:number):number{
 const end=Date.parse(expires);
 return Number.isFinite(end)&&Number.isFinite(now)?Math.max(0,Math.ceil((end-now)/60000)):0;
}
export function formatKhatmaRemaining(expires:string,now:number):string{
 const minutes=remainingKhatmaMinutes(expires,now);
 if(!minutes)return "انتهت الصلاحية";
 const days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60),rest=minutes%60;
 return [days?days+" يوم":null,hours?hours+" ساعة":null,rest?rest+" دقيقة":null].filter(Boolean).join(" و ");
}
