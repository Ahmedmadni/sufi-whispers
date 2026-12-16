// Inclusive fallback page ranges verified against the application's validated
// 604-page Quran asset (boundary audit 2026-12-16). Adjacent juz can share
// a printed page; do not derive the previous end from the next start.
const starts = [1,22,42,62,82,102,121,142,162,182,202,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
const ends = [21,41,61,81,101,121,141,161,181,201,221,241,261,281,301,321,341,361,381,401,421,441,461,481,502,521,541,561,581,604];
export function khatmaPartPages(part:number) {
 if (!Number.isInteger(part)||part<1||part>30) throw new RangeError("Invalid juz");
 return {start:starts[part-1]!,end:ends[part-1]!};
}

/** Exact boundaries from the validated Quran dataset; pages may overlap between juz. */
export function khatmaPartBoundaries(verses:readonly {jozz:number;page:number;sura_no:number;aya_no:number}[],part:number){
 if(!Number.isInteger(part)||part<1||part>30) throw new RangeError("Invalid juz");
 const matching=verses.filter(v=>v.jozz===part);
 const first=matching[0],last=matching[matching.length-1];
 if(!first||!last) throw new Error("Missing juz in Quran dataset");
 return {start:first.page,end:last.page,first:{sura:first.sura_no,aya:first.aya_no},last:{sura:last.sura_no,aya:last.aya_no}};
}
