import {expect,test} from "bun:test";
import {gradleDownloadFailure,retryGradleDownloads} from "../scripts/gradle-download-retry.mjs";
import {readFileSync} from "node:fs";
test("recognizes observed Maven 429 and network failures, not compilation/signature failures",()=>{
 for(const text of ["Received status code 429 from server: Too Many Requests","Received status code 503 from server: Service Unavailable","HTTP response code: 502","Read timed out","Connection reset"])expect(gradleDownloadFailure(text)).toBe(true);
 for(const text of ["Compilation failed","Keystore password was incorrect","Received status code 401 from server","Received status code 404 from server","version 429"])expect(gradleDownloadFailure(text)).toBe(false);
});
test("retries transient Gradle failures twice, then returns real result",async()=>{
 let calls=0;const waits=[];
 const status=await retryGradleDownloads(async()=>({status:++calls===3?0:1,transient:true}),{sleep:async ms=>{waits.push(ms);},warn:()=>{}});
 expect(status).toBe(0);expect(calls).toBe(3);expect(waits).toEqual([15000,30000]);
});
test("persistent transient failures remain failures; nontransient and terminated processes fail immediately",async()=>{
 for(const result of [{status:7,transient:true},{status:8,transient:false},{status:null,signal:"SIGTERM",transient:true}]){
  let calls=0;const status=await retryGradleDownloads(async()=>{calls++;return result;},{sleep:async()=>{},warn:()=>{}});
  expect(calls).toBe(result.transient&&!result.signal?3:1);expect(status).toBe(result.status||1);
 }
});
test("signed build keeps preflight and checks both output files after the retry",()=>{
 const script=readFileSync("scripts/android-dev.mjs","utf8");
 expect(script).toContain("validateReleaseEnvironment(process.env");
 expect(script).toContain('spawnGradleAttempt(gradle, ["assembleRelease", "bundleRelease"]');
 expect(script).toContain("if (status !== 0) process.exit(status)");
 expect(script).toContain("app-release.apk");expect(script).toContain("app-release.aab");
});
