import {copyFileSync,readFileSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
export function registerAdhanActivity(source){
 const registration="registerPlugin(RihabAdhanPlugin.class);";
 if(source.includes(registration))return source;
 const marker="super.onCreate(savedInstanceState);";
 if(!source.includes(marker))throw new Error("Cannot register native adhan service");
 return source.replace(marker,registration+"\n        "+marker);
}
export function addAdhanServiceManifest(xml){
 if(!/<manifest\b[^>]*>/.test(xml)||!/<application\b[^>]*>/.test(xml))throw new Error("Invalid Android manifest");
 for(const permission of ["FOREGROUND_SERVICE","FOREGROUND_SERVICE_MEDIA_PLAYBACK"]){
  const name="android.permission."+permission;
  if(!xml.includes('android:name="'+name+'"'))xml=xml.replace(/<manifest\b[^>]*>/,tag=>tag+'\n  <uses-permission android:name="'+name+'" />');
 }
 if(!xml.includes('android:name=".RihabAdhanService"'))xml=xml.replace(/<application\b[^>]*>/,tag=>tag+'\n    <service android:name=".RihabAdhanService" android:exported="false" android:foregroundServiceType="mediaPlayback" />');
 return xml;
}
export function installAdhanService(){
 const directory=resolve("android/app/src/main/java/com/rihabalkhaliliyya/app");
 for(const name of ["RihabAdhanService.java","RihabAdhanPlugin.java","RihabAdhanAlarms.java","RihabAdhanAlarmReceiver.java","RihabSolarTimes.java","RihabAdhanRenewal.java","RihabRadioAdhan.java"])copyFileSync(resolve("scripts/native/android",name),resolve(directory,name));
 const activity=resolve(directory,"MainActivity.java");
 writeFileSync(activity,registerAdhanActivity(readFileSync(activity,"utf8")));
}

export function addExactAdhanManifest(xml){
 const remove='<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />';
 if(!xml.includes(remove))throw new Error("Expected exact-alarm removal guard before explicit adhan grant");
 xml=xml.replace(remove,'<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />');
 if(!xml.includes('android:name=".RihabAdhanAlarmReceiver"'))xml=xml.replace(/<application\b[^>]*>/,tag=>tag+`
    <receiver android:name=".RihabAdhanAlarmReceiver" android:exported="false">
      <intent-filter>
        <action android:name="android.intent.action.BOOT_COMPLETED" />
        <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
        <action android:name="android.intent.action.TIME_SET" />
        <action android:name="android.intent.action.TIMEZONE_CHANGED" />
        <action android:name="android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" />
      </intent-filter>
    </receiver>`);
 return xml;
}
