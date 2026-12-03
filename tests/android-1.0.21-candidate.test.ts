import {expect,test} from "bun:test";
import {readFileSync,readdirSync} from "node:fs";
const read=(path:string)=>readFileSync(path,"utf8");
test("1.0.21 is a monotonic signed upgrade with the approved identity",()=>{
 const meta=JSON.parse(read("config/android-release.json"));
 expect(meta.versionName).toBe("1.0.21");expect(meta.versionCode).toBe(22);
 expect(meta.applicationId).toBe("com.rihabalkhaliliyya.app");
 expect(meta.signing).toEqual({keystoreFileName:"rihab-production.jks",keyAlias:"rihab-production"});
 const release=read(".github/workflows/android-release.yml");
 expect(release).toContain("93aa5aba07800c1b8da3aac64b5c789f2c2b632a8aa6cd026a27ae1f47bcd145");
 expect(release).toContain("Enforce release APK security flags and minimal permissions");
});
test("candidate has no automatic 1.0.21 publisher; old 1.0.20 remains immutable",()=>{
 const old=read(".github/workflows/publish-signed-android-v1.0.20.yml");
 expect(old).toMatch(/if: >-\n\s+false &&/);
 expect(old).toContain("Immutable release already exists; leaving original assets unchanged.");
 expect(readdirSync(".github/workflows").some(name=>name.startsWith("publish-signed-android-v1.0.21"))).toBe(false);
});
test("metadata changes trigger exact-source signed, debug and reader checks",()=>{
 const path='"config/android-release.json"';
 expect(read(".github/workflows/android-release.yml").split(path).length-1).toBeGreaterThanOrEqual(1);
 for(const name of ["android-debug","android-book-smoke"])expect(read(".github/workflows/"+name+".yml").split(path).length-1).toBeGreaterThanOrEqual(2);
 expect(read(".github/workflows/preview-smoke.yml")).not.toContain("paths:");
});
