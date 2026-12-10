export const QURAN_WIRD_KEY = "rihab:quran-wird:v1";
export const QURAN_PAGES = 604;
export type QuranWird = { mode: "daily" | "khatma"; pagesPerDay: number; completed: number; lastDay: string };
export const initialQuranWird = (): QuranWird => ({ mode: "daily", pagesPerDay: 1, completed: 0, lastDay: "" });
export function validateQuranWird(value: unknown): QuranWird {
  if (!value || typeof value !== "object") throw new Error("بيانات الورد غير صالحة");
  const v = value as QuranWird;
  if (!["daily", "khatma"].includes(v.mode) || !Number.isInteger(v.pagesPerDay) || v.pagesPerDay < 1 || v.pagesPerDay > 604 || !Number.isInteger(v.completed) || v.completed < 0 || v.completed > 604 || typeof v.lastDay !== "string" || !/^(|\d{4}-\d{2}-\d{2})$/.test(v.lastDay)) throw new Error("بيانات الورد غير صالحة");
  return { mode: v.mode, pagesPerDay: v.pagesPerDay, completed: v.completed, lastDay: v.lastDay };
}
export function wirdRange(state: QuranWird, day: string) {
  if (state.mode === "daily") {
    const [y,m,d] = day.split("-").map(Number);
    const index = Math.floor(Date.UTC(y!,m!-1,d!) / 86400000);
    const start = ((index % 604) + 604) % 604 + 1;
    return { start, end: start, done: state.lastDay === day };
  }
  return { start: Math.min(604, state.completed + 1), end: Math.min(604, state.completed + state.pagesPerDay), done: state.completed === 604 || state.lastDay === day };
}
export function completeQuranWird(state: QuranWird, day: string): QuranWird {
  const range = wirdRange(state, day);
  if (range.done) return state;
  return { ...state, lastDay: day, completed: state.mode === "khatma" ? range.end : state.completed };
}
