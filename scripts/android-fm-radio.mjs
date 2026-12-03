import {copyFileSync,readFileSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
export const FM_PACKAGES=["com.android.fmradio","com.mediatek.FMRadio","com.caf.fmradio","com.sec.android.app.fm","com.miui.fm","com.motorola.fmplayer","com.lge.fmradio","com.huawei.android.FMRadio","com.oppo.fmradio","com.realme.fmradio","com.vivo.FMRadio"];
export function addFmQueries(xml){
 if(!/<manifest\b[^>]*>/.test(xml)||!/<application\b[^>]*>/.test(xml))throw new Error("Invalid Android manifest");
 const missing=FM_PACKAGES.filter(name=>!xml.includes('<package android:name="'+name+'"'));
 if(!missing.length)return xml;
 const entries=missing.map(name=>'    <package android:name="'+name+'" />').join("\n");
 if(/<queries\b[^>]*>/.test(xml))return xml.replace(/<queries\b[^>]*>/,tag=>tag+"\n"+entries);
 return xml.replace(/<application\b[^>]*>/,tag=>"<queries>\n"+entries+"\n  </queries>\n  "+tag);
}
export function registerFmActivity(source){
 const registration="registerPlugin(RihabFmRadioPlugin.class);";
 if(source.includes(registration))return source;
 const marker="super.onCreate(savedInstanceState);";
 if(!source.includes(marker))throw new Error("Cannot register native FM handoff");
 return source.replace(marker,registration+"\n        "+marker);
}
export function installFmRadio(){
 const directory=resolve("android/app/src/main/java/com/rihabalkhaliliyya/app"),activity=resolve(directory,"MainActivity.java");
 copyFileSync(resolve("scripts/native/android/RihabFmRadioPlugin.java"),resolve(directory,"RihabFmRadioPlugin.java"));
 writeFileSync(activity,registerFmActivity(readFileSync(activity,"utf8")));
}
