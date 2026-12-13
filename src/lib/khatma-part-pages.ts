// Starting pages in the standard 604-page Madani mushaf.
const starts = [1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582,605];
export function khatmaPartPages(part:number) {
 if (!Number.isInteger(part)||part<1||part>30) throw new RangeError("Invalid juz");
 return {start:starts[part-1]!,end:starts[part]!-1};
}
