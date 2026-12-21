import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Compass, MapPin, Navigation, LocateFixed, Clock } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { PrayerTools } from "@/components/PrayerTools";
import { SiteFooter } from "@/components/SiteFooter";
import { isNativeAndroid, nativeCompass, usableHeading } from "@/lib/native-compass";
import { visitPlaces } from "@/data/visit-places";
import { VisitMap } from "@/components/VisitMap";
import { arabicSearch, currentCoordinates, mapsDirections, mapsSearch, normalizeDegrees, qiblaBearing, validCoordinates, rankVisitPlaces, type Coordinates } from "@/lib/visit-tools";

export const Route = createFileRoute("/visit-tools")({
 validateSearch: (search: Record<string, unknown>): {tab?: "visit"|"qibla"|"prayer"} =>
   search.tab==="visit"||search.tab==="qibla"||search.tab==="prayer"?{tab:search.tab}:{},
 component: VisitTools
});
const control = "rihab-editorial-field min-h-12 rounded-xl border border-gold/30 bg-background px-3 py-2 text-foreground";
const action = "rihab-editorial-action inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gold/40 px-4 py-2 text-gold-soft hover:bg-gold/10";
const countries = [...new Set(visitPlaces.map(p => p.country))];
const cities = [
  {name: "القاهرة", latitude: 30.0444, longitude: 31.2357},
  {name: "بني سويف", latitude: 29.0661, longitude: 31.0994},
  {name: "الإسكندرية", latitude: 31.2001, longitude: 29.9187},
  {name: "طنطا", latitude: 30.7865, longitude: 31.0004},
  {name: "الرياض", latitude: 24.7136, longitude: 46.6753},
  {name: "مكة المكرمة", latitude: 21.3891, longitude: 39.8579},
  {name: "المدينة المنورة", latitude: 24.4672, longitude: 39.6111},
  {name: "جدة", latitude: 21.4858, longitude: 39.1925},
  {name: "الدمام", latitude: 26.4207, longitude: 50.0888},
  {name: "الطائف", latitude: 21.27037, longitude: 40.40847},
];

function VisitTools() {
  const {tab: requestedTab}=Route.useSearch();
  const navigate=Route.useNavigate();
  const tab=requestedTab??"visit";
  const setTab=(value:"visit"|"qibla"|"prayer")=>void navigate({search:{tab:value}});
  const [country,setCountry]=useState("");
  const [region, setRegion] = useState("");
  const [category,setCategory]=useState("");
  const [nearest,setNearest]=useState(true);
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
  const sensorRequest = useRef(0);
  // Compass is deliberately foreground-only; do not restart it without an explicit tap.
  useEffect(() => {
    function visibilityChanged() {
      if (!document.hidden) return;
      sensorRequest.current++;
      setHeading(null);
      setSensorEnabled(false);
      if (sensorEnabled) setSensorMessage("توقف المستشعر عند إخفاء التطبيق. شغّله مجددًا عند الحاجة.");
    }
    document.addEventListener("visibilitychange", visibilityChanged);
    visibilityChanged();
    return () => {
      sensorRequest.current++;
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, [tab, sensorEnabled]);
  useEffect(()=>{if(tab!=="qibla"){setSensorEnabled(false);setHeading(null);}},[tab]);
  useEffect(() => {
    if (tab !== "qibla" || !sensorEnabled || document.hidden) return;
    if (isNativeAndroid()) {
      const plugin = nativeCompass();
      if (!plugin || !point) { setHeading(null); setSensorMessage("حدد موقعك لتصحيح الشمال المغناطيسي."); return; }
      const session = crypto.randomUUID();
      let cancelled = false;
      let timer: number | undefined;
      setHeading(null);
      setSensorMessage("جارٍ معايرة المستشعر…");
      async function poll() {
        if (cancelled || !plugin || document.hidden) return;
        try {
          const reading = await plugin.read({session});
          if (cancelled || document.hidden) return;
          const value = usableHeading(reading);
          setHeading(value);
          setSensorMessage(value !== null ? "" : !reading.fresh ? "في انتظار المستشعر…" : !reading.level ? "ضع الهاتف أفقيًا ومستويًا." : "حرّك الهاتف على شكل رقم ٨ لتحسين دقة البوصلة.");
          timer = window.setTimeout(poll, 200);
        } catch {
          if (!cancelled) { setHeading(null); setSensorMessage("تعذر قراءة مستشعر Android."); setSensorEnabled(false); }
        }
      }
      void plugin.start({...point, session}).then(() => {
        if (cancelled || document.hidden) { void plugin.stop({session}).catch(() => {}); return; }
        void poll();
      }).catch(() => {
        if (!cancelled) { setHeading(null); setSensorMessage("لا يتوفر مستشعر اتجاه مطلق على الجهاز."); setSensorEnabled(false); }
      });
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
        void plugin.stop({session}).catch(() => {});
      };
    }
    let timer = window.setTimeout(() => setSensorMessage("لم يصل اتجاه مطلق من المستشعر. استخدم الزاوية من الشمال الحقيقي."), 5000);
    function receive(event: DeviceOrientationEvent) {
      if (document.hidden) return;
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
  }, [tab, sensorEnabled, point]);
  async function locate() {
    setBusy(true); setMessage("");
    try { setPoint(await currentCoordinates()); setPositionLabel("موقع الجهاز"); }
    catch { setMessage("تعذر تحديد الموقع. تحقق من الإذن وتشغيل الموقع أو اختر مدينة يدويًا."); }
    finally { setBusy(false); }
  }
  async function startSensor() {
    if (document.hidden) return;
    const request = ++sensorRequest.current;
    setHeading(null); setSensorMessage("");
    try {
      if (isNativeAndroid()) {
        if (!point) { setSensorMessage("حدد موقعك أولًا."); return; }
        setSensorEnabled(true);
        return;
      }
      const api = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
      if (!api) throw new Error("Unavailable");
      if (api.requestPermission && await api.requestPermission() !== "granted") throw new Error("Denied");
      if (request !== sensorRequest.current || document.hidden) return;
      setSensorEnabled(true);
    } catch { if (request === sensorRequest.current && !document.hidden) setSensorMessage("المستشعر غير متاح أو الإذن مرفوض. استخدم الزاوية الثابتة."); }
  }
  const bearing = point ? qiblaBearing(point) : null;
  const regionOptions = [...new Set(visitPlaces.filter(p=>!country||p.country===country).map(p=>p.governorate))];
  const shown = rankVisitPlaces(visitPlaces.filter(p => (!country||p.country===country) && (!region || p.governorate === region) && (!category || p.category===category) && arabicSearch([p.name,p.area,p.governorate,p.country,...(p.aliases ?? [])].join(" ")).includes(arabicSearch(query))),point,nearest);
  return <div className="min-h-screen flex flex-col rihab-visit-tools" dir="rtl">
    <SiteHeader />
    <main className="rihab-visit-tools mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10 space-y-5 font-body">
      <h1 className="font-display text-2xl text-gold-soft">الزيارة والقبلة والصلاة</h1>
      <div className="grid grid-cols-3 gap-2">
        <button className={action + " rihab-luxury-tab"} aria-pressed={tab === "visit"} onClick={() => {setTab("visit");setSensorEnabled(false);setHeading(null);}}><MapPin size={20}/> زيارة آل البيت</button>
        <button className={action + " rihab-luxury-tab"} aria-pressed={tab === "qibla"} onClick={() => setTab("qibla")}><Compass size={20}/> القبلة</button>
        <button className={action + " rihab-luxury-tab"} aria-pressed={tab === "prayer"} onClick={() => {setTab("prayer");setSensorEnabled(false);setHeading(null);}}><Clock size={20}/> الصلاة</button>
      </div>
      <section className="rihab-location-panel space-y-2 rounded-2xl border border-gold/20 p-4">
        <button className={action} disabled={busy} onClick={locate}><LocateFixed size={18}/>{busy ? "جارٍ تحديد الموقع…" : "استخدم موقعي الحالي"}</button>
        {positionLabel && <p className="text-sm text-muted-foreground">{positionLabel} — لا يُحفظ الموقع إلا عند اختيار تجديد مواقيت الصلاة محليًا.</p>}
        {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
      </section>
      {tab === "prayer" ? <PrayerTools point={point} choosePoint={(p,name)=>{setPoint(p);setPositionLabel(name);setMessage("");}}/> : tab === "visit" ? <section className="rihab-visit-directory space-y-4 min-w-0">
        <p className="text-sm text-muted-foreground">دليل لمواقع الزيارة التاريخية في مصر والسعودية، مع توثيق المصادر وتمييز المواقع المنسوبة عن المواضع المؤكدة. لا يحدد الدليل موضع قبر فرد داخل المقابر. تحقق من شروط الدخول ومواعيد الزيارة قبل التوجه.</p>
        <div className="rihab-visit-filters grid grid-cols-1 gap-2 sm:grid-cols-2">
          <select aria-label="الدولة" className={control} value={country} onChange={e=>{setCountry(e.target.value);setRegion("");}}><option value="">كل الدول</option>{countries.map(c=><option key={c}>{c}</option>)}</select>
          <input aria-label="البحث عن مقام" className={control} placeholder="ابحث عن اسم أو منطقة" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="المحافظة" className={control} value={region} onChange={e => setRegion(e.target.value)}><option value="">جميع المناطق</option>{regionOptions.map(g => <option key={g}>{g}</option>)}</select>
          <select aria-label="التصنيف" className={control} value={category} onChange={e=>setCategory(e.target.value)}><option value="">جميع التصنيفات</option><option>آل البيت</option><option>الأولياء</option></select>
          <label className="flex items-center gap-2 min-h-12"><input type="checkbox" checked={nearest} onChange={e=>setNearest(e.target.checked)}/> ترتيب الأقرب عند توفر الموقع</label>
        </div>
        <a className={action} href={mapsSearch("مقامات آل البيت والأولياء", point ?? undefined)} target="_blank" rel="noopener noreferrer">البحث في Google Maps بالقرب مني</a>
        <p className="text-xs text-muted-foreground">البحث الخارجي يرسل الموقع إلى Google فقط عند الضغط على الرابط. المسافات تقديرية بخط مستقيم وليست مسافات الطريق؛ المواقع بلا إحداثيات موثقة تُعرض دون مسافة.</p>
        <p className="text-sm" role="status">{shown.length} من {visitPlaces.filter(p=>!country||p.country===country).length} موقعًا · الدول المتاحة: {countries.length}</p>
        <VisitMap places={shown.map(row=>row.place)} />
        <div className="rihab-visit-results grid grid-cols-1 gap-3 sm:grid-cols-2">
          {shown.map(({place:p,distance}) => <article key={p.id} className="rihab-visit-card min-w-0 rounded-2xl border border-gold/20 bg-card p-4 space-y-2">
            <p className="text-xs text-muted-foreground">{p.country} · {p.governorate} · {p.category}</p>
            <h2 className="font-display text-lg text-gold-soft">{p.name}</h2><p>{p.area}</p>
            {!p.coordinates || !p.coordinateSource || !validCoordinates(p.coordinates)
              ? <p className="text-sm text-muted-foreground">إحداثيات غير موثقة</p>
              : point && distance !== null && <p className="text-sm text-muted-foreground">
                {new Intl.NumberFormat("ar", { maximumFractionDigits: 1 }).format(distance)} كم تقريبًا (خط مستقيم)
              </p>}
            {p.note&&<p className="text-xs text-muted-foreground">{p.note}</p>}
            <div className="rihab-visit-actions flex flex-wrap gap-2"><a className={action} href={mapsDirections(p.destination)} target="_blank" rel="noopener noreferrer"><Navigation size={16}/> الاتجاهات</a><a className={action} href={p.source} target="_blank" rel="noopener noreferrer">المصدر</a>{p.coordinateSource&&<a className={action} href={p.coordinateSource} target="_blank" rel="noopener noreferrer">مصدر الإحداثيات</a>}{p.visitInfoUrl&&<a className={action} href={p.visitInfoUrl} target="_blank" rel="noopener noreferrer">تعليمات الزيارة الرسمية</a>}</div>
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
          <button className={action} onClick={() => { if (sensorEnabled) {setSensorEnabled(false); setHeading(null); setSensorMessage("");} else void startSensor(); }}>{sensorEnabled ? "إيقاف المستشعر" : "تشغيل المستشعر"}</button>
          {sensorMessage && <p role="status" className="text-sm text-muted-foreground">{sensorMessage}</p>}
          <p className="text-xs text-muted-foreground">الاتجاه الحسابي من الشمال الحقيقي. Android يصحح الانحراف المغناطيسي حسب الموقع؛ في المتصفح قد يكون الاتجاه تقريبيًا. أبعد الجهاز عن المعادن وعايره بحركة رقم ٨.</p>
        </div>
        <div className="rihab-qibla-compass rounded-2xl border border-gold/20 p-4 text-center space-y-3">
          <div className="rihab-qibla-dial relative mx-auto aspect-square w-full max-w-64 rounded-full border-2 border-gold/50 bg-card" aria-hidden="true">
            <span className="absolute top-2 left-1/2 -translate-x-1/2 text-sm">شمال</span>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-sm">جنوب</span>
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-sm">شرق</span>
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm">غرب</span>
            {bearing !== null && <div className="absolute inset-8 flex justify-center items-start text-gold-soft" style={{transform: "rotate(" + normalizeDegrees(bearing - (heading ?? 0)) + "deg)"}}><Navigation className="-rotate-45" size={48} fill="currentColor"/></div>}
          </div>
          <p className="text-2xl font-display text-gold-soft">{bearing === null ? "—" : Math.round(bearing) + "°"}</p>
          <p className="text-sm">{!point ? "حدد موقعك أولًا" : bearing === null ? "لا يوجد اتجاه وحيد عند هذه النقطة" : heading === null ? "زاوية من الشمال الحقيقي (عرض ثابت)" : "اتجاه القبلة بالنسبة للجهاز"}</p>
        </div>
      </section>}
    </main><SiteFooter />
  </div>;
}
