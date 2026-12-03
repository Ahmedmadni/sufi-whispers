package com.rihabalkhaliliyya.app;

import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** A limited handoff to an enabled, preinstalled OEM FM application.
 * This does NOT prove the receiver hardware is enabled or a station is tuned.
 * No private APIs, permissions, network or broad installed-app enumeration.
 */
@CapacitorPlugin(name="RihabFmRadio")
public class RihabFmRadioPlugin extends Plugin {
    private static final String[] PACKAGES={
        "com.android.fmradio","com.mediatek.FMRadio","com.caf.fmradio",
        "com.sec.android.app.fm","com.miui.fm","com.motorola.fmplayer",
        "com.lge.fmradio","com.huawei.android.FMRadio","com.oppo.fmradio",
        "com.realme.fmradio","com.vivo.FMRadio"
    };
    private Intent resolveFm(){
        PackageManager pm=getContext().getPackageManager();
        for(String name:PACKAGES){
            try{
                ApplicationInfo info=pm.getApplicationInfo(name,0);
                if(!info.enabled||(info.flags&(ApplicationInfo.FLAG_SYSTEM|ApplicationInfo.FLAG_UPDATED_SYSTEM_APP))==0)continue;
                Intent launch=pm.getLaunchIntentForPackage(name);
                if(launch!=null&&launch.resolveActivity(pm)!=null)return launch;
            }catch(PackageManager.NameNotFoundException|SecurityException ignored){}
        }
        return null;
    }
    @PluginMethod public void status(PluginCall call){
        getActivity().runOnUiThread(()->{
            JSObject result=new JSObject();
            result.put("available",resolveFm()!=null);
            call.resolve(result);
        });
    }
    @PluginMethod public void open(PluginCall call){
        getActivity().runOnUiThread(()->{
            Intent launch=resolveFm();
            if(launch==null){call.reject("No supported preinstalled FM app");return;}
            try{getActivity().startActivity(launch);call.resolve();}
            catch(RuntimeException e){call.reject("Could not open the FM app");}
        });
    }
}
