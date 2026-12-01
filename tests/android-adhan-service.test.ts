import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {addAdhanServiceManifest,registerAdhanActivity} from "../scripts/android-adhan-service.mjs";
test("private media-only service, idempotent permissions and activity bridge",()=>{
 const xml='<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application></application></manifest>';
 const out=addAdhanServiceManifest(xml);
 expect(out).toContain('android:exported="false" android:foregroundServiceType="mediaPlayback"');
 expect(out).toContain("android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK");
 expect(out).not.toContain("SCHEDULE_EXACT_ALARM");
 expect(addAdhanServiceManifest(out)).toBe(out);
 const activity=registerAdhanActivity("super.onCreate(savedInstanceState);");
 expect(activity.indexOf("registerPlugin")).toBeLessThan(activity.indexOf("super.onCreate"));
 expect(registerAdhanActivity(activity)).toBe(activity);
});
test("one-shot local resources and audio focus cleanup; no automatic restart",()=>{
 const service=readFileSync("scripts/native/android/RihabAdhanService.java","utf8");
 expect(service).toContain("START_NOT_STICKY");
 expect(service).toContain("setLooping(false)");
 expect(service).toContain("abandonAudioFocus");
 expect(service).toContain("setOnCompletionListener");
 expect(service).toContain("INTERRUPTION_FILTER_ALL");
 expect(service).toContain("FLAG_IMMUTABLE");
 expect(service).toContain("41036");
 expect(service).not.toContain("http://");
});
