import {khatmaInvite,type Khatma} from "./collective-khatma";
export function khatmaInvitationText(row:Khatma,includeLink=true):string{
 const available=30-new Set(row.parts.map(p=>p.part)).size;
 const remaining=30-row.parts.filter(p=>p.completed).length;
 return ["ندعوكم للمشاركة في ختمة قرآنية",row.reason,"الأجزاء المتاحة للحجز: "+available,"الأجزاء المتبقية للقراءة: "+remaining,includeLink?khatmaInvite(row.id):""].filter(Boolean).join("\n");
}
