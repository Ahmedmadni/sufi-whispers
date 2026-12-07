import { describe, expect, test } from "bun:test";
import {
  createContinuousLayout,
  continuousWindow,
  pageAtContinuousOffset,
  persistReaderMode,
  preserveContinuousScroll,
  readerModeKey,
  storedReaderMode,
  availableReaderWidth,
  sourcePageRatio,
} from "../src/lib/reader-continuous";

describe("continuous book reader geometry", () => {
  test("fits the actual column after rail, gap, borders, padding and scrollbar", () => {
    const mainWidth = 393 - 22 - 2;
    const clientWidth = mainWidth - 2 - 10;
    expect(availableReaderWidth(clientWidth, 2, 2)).toBe(353);
    expect(availableReaderWidth(80, 2, 2)).toBe(76);
  });
  test("mixed landscape cover and portrait pages reserve their own complete height", () => {
    const ratios = [sourcePageRatio(842, 595), sourcePageRatio(595, 842), sourcePageRatio(200, 1000)];
    const layout = createContinuousLayout(3, 363, page => ratios[page - 1]);
    expect(layout.heights).toEqual([257, 514, 1815]);
    expect(layout.starts).toEqual([0, 269, 795, 2610]);
    for (let i = 0; i < 3; i++) {
      expect(layout.heights[i]).toBeGreaterThanOrEqual(363 * ratios[i]);
      if (i < 2) expect(layout.starts[i + 1] - layout.starts[i] - layout.heights[i]).toBe(12);
    }
  });
  test("page 400 stays reachable and anchored after per-page metadata and zoom changes", () => {
    const before = createContinuousLayout(432, 363, () => 1.415);
    const offset = before.starts[399] + before.heights[399] * .4;
    const after = createContinuousLayout(432, 726, page => page === 1 ? .706 : 1.415);
    const restored = preserveContinuousScroll(before, after, offset);
    expect(pageAtContinuousOffset(after, restored)).toBe(400);
    expect(Math.abs((restored - after.starts[399]) / after.heights[399] - .4)).toBeLessThan(.001);
    expect(continuousWindow(after, after.starts[399], 700).current).toBe(400);
  });
  test("creates stable page starts and removes the trailing gap", () => {
    const layout = createContinuousLayout(3, 200, () => 1.5, 10);
    expect(layout.pageCount).toBe(3);
    expect(layout.heights).toEqual([300, 300, 300]);
    expect(layout.starts).toEqual([0, 310, 620, 920]);
    expect(layout.totalHeight).toBe(920);
  });

  test("maps offsets to the correct source page at boundaries", () => {
    const layout = createContinuousLayout(3, 200, () => 1, 10);
    expect(pageAtContinuousOffset(layout, -10)).toBe(1);
    expect(pageAtContinuousOffset(layout, 0)).toBe(1);
    expect(pageAtContinuousOffset(layout, 209)).toBe(1);
    expect(pageAtContinuousOffset(layout, 210)).toBe(2);
    expect(pageAtContinuousOffset(layout, 419)).toBe(2);
    expect(pageAtContinuousOffset(layout, 420)).toBe(3);
    expect(pageAtContinuousOffset(layout, 421)).toBe(3);
    expect(pageAtContinuousOffset(layout, 620)).toBe(3);
    expect(pageAtContinuousOffset(layout, Number.NaN)).toBe(1);
  });

  test("keeps the rendered window bounded and includes overscan", () => {
    const layout = createContinuousLayout(500, 300, () => 1.4, 12);
    const window = continuousWindow(layout, layout.starts[249], 600, 1);
    expect(window.current).toBe(250);
    expect(window.first).toBeGreaterThanOrEqual(1);
    expect(window.last).toBeLessThanOrEqual(500);
    expect(window.rendered).toBe(window.last - window.first + 1);
    expect(window.rendered).toBeLessThan(10);
  });

  test("preserves the same relative reading position when page geometry changes", () => {
    const oldLayout = createContinuousLayout(4, 200, () => 1, 10);
    const nextLayout = createContinuousLayout(4, 400, () => 1.5, 10);
    const oldOffset = oldLayout.starts[1] + oldLayout.heights[1] * 0.4;
    const nextOffset = preserveContinuousScroll(oldLayout, nextLayout, oldOffset);
    expect(pageAtContinuousOffset(nextLayout, nextOffset)).toBe(2);
    expect(nextOffset).toBe(nextLayout.starts[1] + nextLayout.heights[1] * 0.4);
  });

  test("defaults safely to continuous mode and persists an explicit mode", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    expect(storedReaderMode("book-a", storage)).toBe("continuous");
    persistReaderMode("book-a", "paged", storage);
    expect(values.get(readerModeKey("book-a"))).toBe("paged");
    expect(storedReaderMode("book-a", storage)).toBe("continuous");
    persistReaderMode("book-a", "continuous", storage);
    expect(storedReaderMode("book-a", storage)).toBe("continuous");
  });

  test("rejects invalid page counts without allocating a giant layout", () => {
    expect(createContinuousLayout(0, 300, () => 1).pageCount).toBe(0);
    expect(createContinuousLayout(10001, 300, () => 1).totalHeight).toBe(0);
  });
});

test("a short final page is active at the actual scroll limit, not at the initial viewport",()=>{
  const layout=createContinuousLayout(5,300,p=>p===5?.2:1,12);
  const height=760, bottom=layout.totalHeight-height;
  expect(bottom).toBeGreaterThan(0);
  expect(pageAtContinuousOffset(layout,bottom+height*.32)).toBeLessThan(5);
  const end=continuousWindow(layout,bottom,height);
  expect(end.current).toBe(5);
  expect(end.last).toBe(5);
  expect(continuousWindow(layout,bottom-20,height).current).toBeLessThan(5);
  expect(continuousWindow(layout,0,height).current).toBe(1);
  const small=createContinuousLayout(2,300,()=>1);
  expect(continuousWindow(small,0,760).current).toBe(1);
});
