/**
 * Optional daily reminders, stored on-device with Capacitor Local Notifications.
 * Never request a permission until the user enables reminders in Settings.
 * Exact-alarm access is deliberately not requested (Google Play restricted).
 */
export const WIRD_REMINDER_KEY = "rihab:wird-reminders:v1";
const IDS = [904, 922] as const;
const TEST_IDS = { 4: 923, 22: 924 } as const;
// One-time, optional diagnostic events. These IDs never overlap daily reminders.
const TEST_DELAY_MS = 30_000;
export const WIRD_TIMES_KEY = "rihab:wird-reminder-times:v1";
export type WirdTimes = { first: string; second: string };
export const DEFAULT_WIRD_TIMES: WirdTimes = { first: "09:00", second: "21:00" };
export function validateWirdTimes(value: unknown): WirdTimes {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("أوقات تذكير الأوراد غير صالحة.");
  const { first, second } = value as Partial<WirdTimes>;
  const valid = (v: unknown): v is string => typeof v === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
  if (!valid(first) || !valid(second)) throw new Error("أدخل أوقاتًا صحيحة بصيغة الساعة والدقيقة.");
  return { first, second };
}
export function readWirdTimes(storage?: Pick<Storage, "getItem">): WirdTimes {
  try {
    const source = storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
    const raw = source?.getItem(WIRD_TIMES_KEY);
    return raw ? validateWirdTimes(JSON.parse(raw)) : { ...DEFAULT_WIRD_TIMES };
  } catch { return { ...DEFAULT_WIRD_TIMES }; }
}
function clock(value: string): { hour: number; minute: number } {
  const [hour, minute] = value.split(":").map(Number);
  return { hour, minute };
}

type Reminder = { id: number; title: string; body: string; schedule: { on: { hour: number; minute: number }; allowWhileIdle: boolean }; isExactNotification: boolean; actionTypeId: string; extra: { wird: number } };
type TestReminder = { id: number; title: string; body: string; schedule: { at: Date; allowWhileIdle: boolean }; isExactNotification: boolean; actionTypeId: string; extra: { wird: number } };
type Permission = { display: "granted" | "denied" | "prompt" | "prompt-with-rationale" };
type Handle = { remove: () => Promise<void> };
type Native = {
  checkPermissions(): Promise<Permission>;
  requestPermissions(): Promise<Permission>;
  registerActionTypes(options: { types: Array<{ id: string; actions: Array<{ id: string; title: string; foreground: boolean }> }> }): Promise<void>;
  schedule(options: { notifications: Array<Reminder | TestReminder> }): Promise<unknown>;
  cancel(options: { notifications: Array<{ id: number }> }): Promise<void>;
  getPending(): Promise<{ notifications: Array<{ id: number }> }>;
  addListener(event: string, callback: (event: { actionId?: string; notification?: { extra?: { wird?: number } } }) => void): Promise<Handle>;
};
type CapBridge = { Plugins?: { LocalNotifications?: Native }; registerPlugin?: (name: string) => Native; isNativePlatform?: () => boolean };
export function nativeReminders(): Native | null {
  if (typeof window === "undefined") return null;
  const cap = (window as Window & { Capacitor?: CapBridge }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.LocalNotifications ?? cap.registerPlugin?.("LocalNotifications") ?? null;
}
export function reminderItems(times: WirdTimes = DEFAULT_WIRD_TIMES): Reminder[] {
  const valid = validateWirdTimes(times);
  return [
    { id: IDS[0], title: "ورد الاستغفار — الحزب الأول", body: "حان وقت الحزب الأول. افتح الورد للقراءة أو اختر الاستماع للتسجيل الصوتي.",
      schedule: { on: clock(valid.first), allowWhileIdle: true }, isExactNotification: false,
      actionTypeId: "RIHAB_WIRD_OPEN", extra: { wird: 4 } },
    { id: IDS[1], title: "ورد الاستغفار — الحزب الثاني", body: "حان وقت الحزب الثاني. افتح الورد للقراءة أو اختر الاستماع للتسجيل الصوتي.",
      schedule: { on: clock(valid.second), allowWhileIdle: true }, isExactNotification: false,
      actionTypeId: "RIHAB_WIRD_OPEN", extra: { wird: 22 } },
  ];
}
export function requestedWirdPage(bookId: string, location: Pick<Location, "search" | "hash">): number | null {
  if (bookId !== "ward") return null;
  const query = location.hash.includes("?") ? location.hash.split("?").slice(1).join("?") : location.search.slice(1);
  const value = new URLSearchParams(query).get("wird");
  return value === "4" || value === "22" ? Number(value) : null;
}
/** Resolves notification actions to a strict local route. No arbitrary page targets. */
export function wirdReminderDestination(page: unknown, actionId?: string): string | null {
  if (page !== 4 && page !== 22) return null;
  return "#/books/ward?wird=" + page + (actionId === "listen-wird" ? "&listen=1" : "");
}
/** Replace the two notifications transactionally. If a device rejects the new
 * schedule or reports only a partial installation, restore the previous
 * schedule instead of leaving the user's reminders silently disabled.
 *
 * The pure helper accepts a small native interface for failure-path tests;
 * it never reads storage or requests permissions.
 */
export async function replaceWirdSchedule(
  native: Pick<Native, "cancel" | "getPending"> & { schedule(options: { notifications: Reminder[] }): Promise<unknown> },
  times: WirdTimes,
  previous: WirdTimes | null = null,
): Promise<void> {
  const next = reminderItems(times); // Validate before touching existing alarms.
  const cancellation = { notifications: IDS.map(id => ({ id })) };
  try {
    await native.cancel(cancellation);
    await native.schedule({ notifications: next });
    const pending = await native.getPending();
    if (!IDS.every(id => pending.notifications.some(notification => notification.id === id))) {
      throw new Error("لم يؤكد Android جدولة التذكيرين. أعد المحاولة.");
    }
  } catch (reason) {
    try {
      // May have installed just one reminder before the error.
      await native.cancel(cancellation);
      if (previous) {
        await native.schedule({ notifications: reminderItems(previous) });
        const restored = await native.getPending();
        if (!IDS.every(id => restored.notifications.some(notification => notification.id === id))) {
          throw new Error("Previous notifications could not be restored.");
        }
      }
    } catch {
      throw new Error("تعذّر تحديث التذكيرات ولم يمكن استعادة المواعيد السابقة. افتح الإعدادات وأعد تفعيلها.");
    }
    throw reason;
  }
}

/** One-off on-device verification for both notification buttons, without
 * replacing or editing the user's two recurring reminders. Android inexact
 * alarms may be delayed by battery management.
 */
export function wirdTestReminder(page: 4 | 22, now = new Date()): TestReminder {
  const id = TEST_IDS[page];
  return {
    id,
    title: "اختبار تذكير ورد الاستغفار",
    body: "إشعار تجريبي للحزب " + (page === 4 ? "الأول" : "الثاني") + "؛ جرّب زر الاستماع.",
    schedule: { at: new Date(now.getTime() + TEST_DELAY_MS), allowWhileIdle: true },
    isExactNotification: false,
    actionTypeId: "RIHAB_WIRD_OPEN",
    extra: { wird: page },
  };
}

/** Exported for deterministic mock tests; only touches the diagnostic ID. */
export async function scheduleWirdTest(
  native: Pick<Native, "cancel" | "getPending"> & { schedule(options: { notifications: TestReminder[] }): Promise<unknown> },
  page: 4 | 22,
  now = new Date(),
): Promise<void> {
  const notification = wirdTestReminder(page, now);
  await native.cancel({ notifications: [{ id: notification.id }] });
  await native.schedule({ notifications: [notification] });
  const pending = await native.getPending();
  if (!pending.notifications.some(item => item.id === notification.id)) {
    throw new Error("لم يؤكد Android جدولة إشعار الاختبار. راجع إعدادات الإشعارات.");
  }
}

export async function testWirdNotification(page: 4 | 22): Promise<string> {
  const native = nativeReminders();
  if (!native) throw new Error("اختبار الإشعارات متاح في تطبيق Android فقط.");
  let permission = await native.checkPermissions();
  if (permission.display !== "granted") permission = await native.requestPermissions();
  if (permission.display !== "granted") throw new Error("اسمح للتطبيق بإظهار الإشعارات من إعدادات Android أولًا.");
  await native.registerActionTypes({ types: [{ id: "RIHAB_WIRD_OPEN",
    actions: [{ id: "open-wird", title: "فتح الورد", foreground: true },
      { id: "listen-wird", title: "الاستماع للحزب", foreground: true }] }] });
  await scheduleWirdTest(native, page);
  return "تم جدولة إشعار اختبار الحزب " + (page === 4 ? "الأول" : "الثاني") +
    ". يفترض ظهوره بعد قليل، وقد يؤخّره نظام توفير البطارية. لا تتغير التذكيرات اليومية.";
}

export async function enableWirdReminders(times: WirdTimes = readWirdTimes()): Promise<string> {
  const valid = validateWirdTimes(times);
  const native = nativeReminders();
  if (!native) throw new Error("التذكير اليومي متاح عبر تطبيق Android فقط.");
  let permission = await native.checkPermissions();
  if (permission.display !== "granted") permission = await native.requestPermissions();
  if (permission.display !== "granted") throw new Error("لم تسمح بإظهار الإشعارات. يمكنك منح الإذن من إعدادات Android.");
  await native.registerActionTypes({ types: [{ id: "RIHAB_WIRD_OPEN",
    actions: [{ id: "open-wird", title: "فتح الورد", foreground: true },
      { id: "listen-wird", title: "الاستماع للحزب", foreground: true }] }] });
  const previous = localStorage.getItem(WIRD_REMINDER_KEY) === "on" ? readWirdTimes() : null;
  await replaceWirdSchedule(native, valid, previous);
  localStorage.setItem(WIRD_TIMES_KEY, JSON.stringify(valid));
  localStorage.setItem(WIRD_REMINDER_KEY, "on");
  return `تم جدولة تذكيري الورد يوميًا عند ${valid.first} و${valid.second} بتوقيت الجهاز. وقد يتأخر التنفيذ بفعل توفير البطارية.`;
}
/** Save time preferences offline, rescheduling on Android if reminders are active.
 * Validate before any cancellation. Do not request notification permission to edit disabled preferences. */
export async function updateWirdTimes(value: unknown): Promise<WirdTimes> {
  const valid = validateWirdTimes(value);
  if (typeof localStorage !== "undefined" && localStorage.getItem(WIRD_REMINDER_KEY) === "on") {
    await enableWirdReminders(valid);
  } else if (typeof localStorage !== "undefined") {
    localStorage.setItem(WIRD_TIMES_KEY, JSON.stringify(valid));
  }
  return valid;
}
export async function disableWirdReminders(): Promise<void> {
  const native = nativeReminders();
  if (native) await native.cancel({ notifications: IDS.map(id => ({ id })) });
  localStorage.setItem(WIRD_REMINDER_KEY, "off");
}
/** Runs only in mobile WebView; action works when app is already open or resumed. */
export async function listenForWirdOpens(): Promise<void> {
  const native = nativeReminders();
  if (!native) return;
  await native.registerActionTypes({ types: [{ id: "RIHAB_WIRD_OPEN",
    actions: [{ id: "open-wird", title: "فتح الورد", foreground: true },
      { id: "listen-wird", title: "الاستماع للحزب", foreground: true }] }] });
  await native.addListener("localNotificationActionPerformed", event => {
    if (event.notification?.extra?.wird === 604) { window.location.hash = "#/"; window.location.reload(); return; }
    const destination = wirdReminderDestination(event.notification?.extra?.wird, event.actionId);
    if (!destination) return;
    if (window.location.hash !== destination) window.location.hash = destination;
    // A repeated same-book notification must still reopen the requested chapter.
    window.location.reload();
  });
}

export const QURAN_REMINDER_KEY = "rihab:quran-reminder:v1";
const QURAN_REMINDER_ID = 1604;
export function quranReminderItem(time: string): Reminder {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("موعد غير صالح");
  return { id: QURAN_REMINDER_ID, title: "الورد القرآني اليومي", body: "حان وقت وردك القرآني. افتح الصفحة الرئيسية لمتابعة القراءة.", schedule: { on: clock(time), allowWhileIdle: true }, isExactNotification: false, actionTypeId: "", extra: { wird: 604 } };
}
export function previousQuranReminder(raw: string | null): Reminder | null {
  try {
    const value = raw ? JSON.parse(raw) : null;
    return value?.enabled === true && typeof value.time === "string" ? quranReminderItem(value.time) : null;
  } catch { return null; }
}
export async function setQuranReminder(time: string, enabled: boolean): Promise<void> {
  const item = quranReminderItem(time);
  const native = nativeReminders();
  if (!native) throw new Error("التذكير متاح في تطبيق Android فقط.");
  const cancel = { notifications: [{ id: item.id }] };
  const previous = localStorage.getItem(QURAN_REMINDER_KEY);
  const previousItem = previousQuranReminder(previous);
  if (enabled) {
    let permission = await native.checkPermissions();
    if (permission.display !== "granted") permission = await native.requestPermissions();
    if (permission.display !== "granted") throw new Error("لم يتم منح إذن الإشعارات.");
  }
  try {
    await native.cancel(cancel);
    if (enabled) {
      await native.schedule({ notifications: [item] });
      if (!(await native.getPending()).notifications.some(n => n.id === item.id)) throw new Error("تعذر تأكيد الجدولة.");
    }
    localStorage.setItem(QURAN_REMINDER_KEY, JSON.stringify({time, enabled}));
  } catch (error) {
    try {
      await native.cancel(cancel);
      if (previousItem) {
        await native.schedule({ notifications: [previousItem] });
        if (!(await native.getPending()).notifications.some(n => n.id === previousItem.id)) throw new Error("rollback unconfirmed");
      }
    } catch {
      throw new Error("تعذر تحديث تذكير القرآن واستعادة الموعد السابق. أعد تفعيله من الإعدادات.");
    }
    throw error;
  }
}
