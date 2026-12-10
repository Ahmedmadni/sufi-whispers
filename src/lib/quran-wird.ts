export const QURAN_WIRD_KEY = "rihab:quran-wird:v1";
export const QURAN_PAGES = 604;
export type QuranWird = { mode: "daily" | "khatma"; pagesPerDay: number; completed: number; lastDay: string; dailyDay?: string; khatmaDay?: string; khatmaStart?: number };
export const initialQuranWird = (): QuranWird => ({ mode: "daily", pagesPerDay: 1, completed: 0, lastDay: "" });
export function validateQuranWird(value: unknown): QuranWird {
  if (!value || typeof value !== "object") throw new Error("بيانات الورد غير صالحة");
  const v = value as QuranWird;
  if (!["daily", "khatma"].includes(v.mode) || !Number.isInteger(v.pagesPerDay) || v.pagesPerDay < 1 || v.pagesPerDay > 604 || !Number.isInteger(v.completed) || v.completed < 0 || v.completed > 604 || typeof v.lastDay !== "string" || !/^(|\d{4}-\d{2}-\d{2})$/.test(v.lastDay)) throw new Error("بيانات الورد غير صالحة");
  const validDay = (d: unknown): d is string => typeof d === "string" && /^(|\d{4}-\d{2}-\d{2})$/.test(d);
  if ((v.dailyDay !== undefined && !validDay(v.dailyDay)) || (v.khatmaDay !== undefined && !validDay(v.khatmaDay)) || (v.khatmaStart !== undefined && (!Number.isInteger(v.khatmaStart) || v.khatmaStart < 1 || v.khatmaStart > v.completed))) throw new Error("بيانات الورد غير صالحة");
  return { mode: v.mode, pagesPerDay: v.pagesPerDay, completed: v.completed, lastDay: v.lastDay, dailyDay: v.dailyDay ?? (v.mode === "daily" ? v.lastDay : ""), khatmaDay: v.khatmaDay ?? (v.mode === "khatma" ? v.lastDay : ""), khatmaStart: v.khatmaStart };
}
export function wirdRange(state: QuranWird, day: string) {
  if (state.mode === "daily") {
    const [y,m,d] = day.split("-").map(Number);
    const index = Math.floor(Date.UTC(y!,m!-1,d!) / 86400000);
    const start = ((index % 604) + 604) % 604 + 1;
    return { start, end: start, done: (state.dailyDay ?? (state.mode === "daily" ? state.lastDay : "")) === day };
  }
  if ((state.khatmaDay ?? state.lastDay) === day && state.completed > 0) return { start: state.khatmaStart ?? Math.max(1, state.completed - state.pagesPerDay + 1), end: state.completed, done: true };
  return { start: Math.min(604, state.completed + 1), end: Math.min(604, state.completed + state.pagesPerDay), done: state.completed === 604 || (state.khatmaDay ?? state.lastDay) === day };
}
export function completeQuranWird(state: QuranWird, day: string): QuranWird {
  const range = wirdRange(state, day);
  if (range.done) return state;
  return state.mode === "khatma" ? { ...state, lastDay: day, dailyDay: state.dailyDay ?? "", khatmaDay: day, khatmaStart: range.start, completed: range.end } : { ...state, lastDay: day, dailyDay: day, khatmaDay: state.khatmaDay ?? "" };
}
