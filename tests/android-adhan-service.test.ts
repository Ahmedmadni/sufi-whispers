import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
import {addAdhanServiceManifest,registerAdhanActivity} from "../scripts/android-adhan-service.mjs";
test("private media-only service, idempotent permissions and activity bridge",()=>{
 const xml='<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application></application></manifest>';
 const out=addAdhanServiceManifest(xml);
 expect(out).toContain('android:exported="false" android:foregroundServiceType="mediaPlayback"');
 expect(out).toContain("android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK");
 expect(out).not.toContain("SCHEDULE_EXACT_ALARM");
 expect(out).not.toContain("ACCESS_NOTIFICATION_POLICY");
 expect(addAdhanServiceManifest(out)).toBe(out);
 const activity=registerAdhanActivity("super.onCreate(savedInstanceState);");
 expect(activity.indexOf("registerPlugin")).toBeLessThan(activity.indexOf("super.onCreate"));
 expect(registerAdhanActivity(activity)).toBe(activity);
});
test("playback failure copy does not claim Do Not Disturb access is required",()=>{
 const plugin=readFileSync("scripts/native/android/RihabAdhanPlugin.java","utf8");
 expect(plugin).toContain("Notifications or alarm audio settings block playback");
 expect(plugin).not.toContain("Do Not Disturb block playback");
 expect(plugin).not.toContain("DND block playback");
});

test("one-shot local resources and audio focus cleanup; no automatic restart",()=>{
 const service=readFileSync("scripts/native/android/RihabAdhanService.java","utf8");
 expect(service).toContain("START_NOT_STICKY");
 expect(service).toContain("setLooping(false)");
 expect(service).toContain("abandonAudioFocus");
 expect(service).toContain("setOnCompletionListener");
 expect(service).not.toMatch(/manager\.getCurrentInterruptionFilter\s*\(/);
 expect(service).not.toContain("INTERRUPTION_FILTER_ALL");
 expect(service).toContain("AudioAttributes.USAGE_ALARM");
 expect(service).toContain("AudioManager.STREAM_ALARM");
 expect(service).toContain("areNotificationsEnabled()");
 expect(service).toContain("NotificationManager.IMPORTANCE_NONE");
 expect(service).toContain("FLAG_IMMUTABLE");
 expect(service).toContain("41036");
 expect(service).not.toContain("http://");
});

test("foreground return restores saved exact alarms without starting media or enabling a new schedule",()=>{
 const plugin=readFileSync("scripts/native/android/RihabAdhanPlugin.java","utf8");
 const alarms=readFileSync("scripts/native/android/RihabAdhanAlarms.java","utf8");
 const resume=plugin.slice(plugin.indexOf("protected void handleOnResume()"),plugin.indexOf("@PluginMethod public void play"));
 expect(resume).toContain("super.handleOnResume()");
 expect(resume).toContain("RihabAdhanAlarms.restoreSavedOnResume(getContext())");
 expect(resume).not.toContain("startForegroundService");
 const restore=alarms.slice(alarms.indexOf("static void restoreSavedOnResume"),alarms.indexOf("static String consume"));
 expect(restore).toContain("if(!continuous(c)&&read(c).length()==0)return;");
 expect(restore).toContain("if(needsLocationRefresh(c))return;");
 expect(restore).toContain("if(!permitted(c))return;");
 expect(restore).toContain("at>now&&at<=now+HORIZON&&at>delivered(c,id)");
 expect(restore).not.toContain("startForegroundService");
});
