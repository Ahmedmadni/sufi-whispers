import pointer from "../src/data/quran/hafsData_v2-0.json.asset.json";
import {validateQuranDataset} from "../src/lib/quran-validate";
import {khatmaPartBoundaries,khatmaPartPages} from "../src/lib/khatma-part-pages";
const url=new URL(pointer.url,process.env.QURAN_ASSET_BASE??"https://sufi-whispers.lovable.app");
const res=await fetch(url);
if(!res.ok) throw new Error("Quran asset unavailable");
const data=await res.json();
if(!validateQuranDataset(data).ok) throw new Error("Invalid Quran dataset");
let mismatches=0;
for(let part=1;part<=30;part++){
 const exact=khatmaPartBoundaries(data,part),approx=khatmaPartPages(part);
 const match=exact.start===approx.start&&exact.end===approx.end;
 if(!match)mismatches++;
 console.log(JSON.stringify({part,exact,approx,match}));
}
if(mismatches) throw new Error(`${mismatches} fallback page ranges differ from the validated Quran asset`);
