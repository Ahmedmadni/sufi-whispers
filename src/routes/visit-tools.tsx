import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Compass, MapPin, Navigation, LocateFixed } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { visitPlaces } from "@/data/visit-places";
import { arabicSearch, currentCoordinates, mapsDirections, mapsSearch, normalizeDegrees, qiblaBearing, validCoordinates, type Coordinates } from "@/lib/visit-tools";

export const Route = createFileRoute("/visit-tools")({ component: VisitTools });
const control = "min-h-12 rounded-xl border border-gold/30 bg-background px-3 py-2 text-foreground";
const action = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gold/40 px-4 py-2 text-gold-soft hover:bg-gold/10";
const regions = [...new Set(visitPlaces.map(p => p.governorate))];
const cities = [
  {name: "القاهرة", latitude: 30.0444, longitude: 31.2357},
  {name: "بني سويف", latitude: 29.0661, longitude: 31.0994},
  {name: "الإسكندرية", latitude: 31.2001, longitude: 29.9187},
  {name: "طنطا", latitude: 30.7865, longitude: 31.0004},
  {name: "الرياض", latitude: 24.7136, longitude: 46.6753},
  {name: "مكة المكرمة", latitude: 21.3891, longitude: 39.8579},
];

function VisitTools() {
  const [tab, setTab] = useState<"visit" | "qibla">("visit");
  const [region, setRegion] = useState("");
  const [query, setQuery] = useState("");
  const [point, setPoint] = useState<Coordinates | null>(null);
  const [positionLabel, setPositionLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [heading, setHeading] = useState<number | null>(null);
  const [manualLat, setManualLat] = useState("");
  const [manualLon, setManualLon] = useState("");
  const [sensorEnabled, setSensorEnabled] = useState(false);
  const [sensorMessage, setSensorMessage] = useState("");
  useEffect(() => {
    if (tab !== "qibla" || !sensorEnabled) return;
    let timer = window.setTimeout(() => setSensorMessage("لم يصل اتجاه مطلق من المستشعر. استخدم الزاوية من الشمال الحقيقي."), 5000);
    function receive(event: DeviceOrientationEvent) {
      const ios = (event as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      const value = typeof ios === "number" && ios >= 0 ? ios : event.absolute && event.alpha !== null ? 360 - event.alpha : null;
      if (value === null || !Number.isFinite(value)) return;
      const orientation = screen.orientation?.angle ?? 0;
      setHeading(normalizeDegrees(value + orientation));
      setSensorMessage("");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { setHeading(null); setSensorMessage("توقف تحديث المستشعر؛ الزاوية الثابتة لا تزال متاحة."); }, 5000);
    }
    window.addEventListener("deviceorientationabsolute", receive);
    window.addEventListener("deviceorientation", receive);
    return () => {
      window.removeEventListener("deviceorientationabsolute", receive);
      window.removeEventListener("deviceorientation", receive);
      window.clearTimeout(timer);
    };
  }, [tab, sensorEnabled]);
  async function locate() {
    setBusy(true); setMessage("");
    try { setPoint(await currentCoordinates()); setPositionLabel("موقع الجهاز"); }
    catch { setMessage("تعذر تحديد الموقع. تحقق من الإذن وتشغيل الموقع أو اختر مدينة يدويًا."); }
    finally { setBusy(false); }
  }
  async function startSensor() {
    setHeading(null); setSensorMessage("");
    try {
      const api = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
      if (!api) throw new Error("Unavailable");
      if (api.requestPermission && await api.requestPermission() !== "granted") throw new Error("Denied");
      setSensorEnabled(true);
    } catch { setSensorMessage("المستشعر غير متاح أو الإذن مرفوض. استخدم الزاوية الثابتة."); }
  }
  const bearing = point ? qiblaBearing(point) : null;
  const shown = visitPlaces.filter(p => (!region || p.governorate === region) && arabicSearch([p.name,p.area,p.governorate,...(p.aliases ?? [])].join(" ")).includes(arabicSearch(query)));
  return <div className="min-h-screen flex flex-col" dir="rtl">
    <SiteHeader />
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10 space-y-5 font-body">
      <h1 className="font-display text-2xl text-gold-soft">الزيارة والقبلة</h1>
      <div className="grid grid-cols-2 gap-2">
        <button className={action} aria-pressed={tab === "visit"} onClick={() => {setTab("visit");setSensorEnabled(false);setHeading(null);}}><MapPin size={20}/> زيارة آل البيت</button>
        <button className={action} aria-pressed={tab === "qibla"} onClick={() => setTab("qibla")}><Compass size={20}/> بوصلة القبلة</button>
      </div>
      <section className="space-y-2 rounded-2xl border border-gold/20 p-4">
        <button className={action} disabled={busy} onClick={locate}><LocateFixed size={18}/>{busy ? "جارٍ تحديد الموقع…" : "استخدم موقعي الحالي"}</button>
        {positionLabel && <p className="text-sm text-muted-foreground">{positionLabel} — لا يُحفظ الموقع داخل التطبيق.</p>}
        {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
      </section>
      {tab === "visit" ? <section className="space-y-4">
        <p className="text-sm text-muted-foreground">دليل مصري أولي للمساجد والمقامات المعروفة بأسمائها المتداولة. تحقق من نتيجة الخرائط ومواعيد الزيارة قبل التوجه.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <input aria-label="البحث عن مقام" className={control} placeholder="ابحث عن اسم أو منطقة" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="المحافظة" className={control} value={region} onChange={e => setRegion(e.target.value)}><option value="">جميع المحافظات</option>{regions.map(g => <option key={g}>{g}</option>)}</select>
        </div>
        <a className={action} href={mapsSearch("مقامات آل البيت والأولياء", point ?? undefined)} target="_blank" rel="noopener noreferrer">البحث في Google Maps بالقرب مني</a>
        <p className="text-xs text-muted-foreground">البحث الخارجي يرسل الموقع إلى Google فقط عند الضغط على الرابط.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map(p => <article key={p.id} className="rounded-2xl border border-gold/20 bg-card p-4 space-y-2">
            <p className="text-xs text-muted-foreground">{p.governorate} · {p.category}</p>
            <h2 className="font-display text-lg text-gold-soft">{p.name}</h2><p>{p.area}</p>
            <div className="flex flex-wrap gap-2"><a className={action} href={mapsDirections(p.destination)} target="_blank" rel="noopener noreferrer"><Navigation size={16}/> الاتجاهات</a><a className={action} href={p.source} target="_blank" rel="noopener noreferrer">المصدر</a></div>
          </article>)}
          {!shown.length && <p role="status">لا توجد نتائج في الدليل الحالي. جرّب البحث الخارجي.</p>}
        </div>
      </section> : <section className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-gold/20 p-4">
          <h2 className="font-display text-lg">الموقع والاتجاه</h2>
          <select aria-label="اختيار مدينة تقريبية" className={control + " w-full"} defaultValue="" onChange={e => {const city = cities.find(c => c.name === e.target.value); if (city) {setPoint(city);setPositionLabel("مركز " + city.name + " (تقريبي)");}}}>
            <option value="">اختر مدينة تقريبية</option>{cities.map(c => <option key={c.name}>{c.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2" dir="ltr">
            <input aria-label="خط العرض" className={control + " min-w-0"} placeholder="Latitude" inputMode="decimal" value={manualLat} onChange={e => setManualLat(e.target.value)}/>
            <input aria-label="خط الطول" className={control + " min-w-0"} placeholder="Longitude" inputMode="decimal" value={manualLon} onChange={e => setManualLon(e.target.value)}/>
          </div>
          <button className={action} onClick={() => {const p = {latitude: Number(manualLat),longitude: Number(manualLon)};if (!manualLat.trim() || !manualLon.trim() || !validCoordinates(p)) {setMessage("أدخل إحداثيات صحيحة.");return;}setPoint(p);setPositionLabel("إحداثيات يدوية");setMessage("");}}>اعتماد الإحداثيات</button>
          <button className={action} disabled={sensorEnabled} onClick={startSensor}>تشغيل المستشعر</button>
          {sensorMessage && <p role="status" className="text-sm text-muted-foreground">{sensorMessage}</p>}
          <p className="text-xs text-muted-foreground">الاتجاه الحسابي من الشمال الحقيقي. المستشعر قد يعتمد على الشمال المغناطيسي؛ أبعد الجهاز عن المعادن وعايره بحركة رقم ٨.</p>
        </div>
        <div className="rounded-2xl border border-gold/20 p-4 text-center space-y-3">
          <div className="relative mx-auto aspect-square w-full max-w-64 rounded-full border-2 border-gold/50 bg-card" aria-hidden="true">
            <span className="absolute top-2 left-1/2 -translate-x-1/2 text-sm">شمال</span>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-sm">جنوب</span>
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-sm">شرق</span>
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm">غرب</span>
            {bearing !== null && <div className="absolute inset-8 flex justify-center items-start text-gold-soft" style={{transform: "rotate(" + normalizeDegrees(bearing - (heading ?? 0)) + "deg)"}}><Navigation className="-rotate-45" size={48} fill="currentColor"/></div>}
          </div>
          <p className="text-2xl font-display text-gold-soft">{bearing === null ? "—" : Math.round(bearing) + "°"}</p>
          <p className="text-sm">{!point ? "حدد موقعك أولًا" : bearing === null ? "لا يوجد اتجاه وحيد عند هذه النقطة" : heading === null ? "زاوية من الشمال الحقيقي (عرض ثابت)" : "مؤشر مستشعر تقريبي بالنسبة للجهاز"}</p>
        </div>
      </section>}
    </main><SiteFooter />
  </div>;
}
