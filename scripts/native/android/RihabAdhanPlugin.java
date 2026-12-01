package com.rihabalkhaliliyya.app;
import android.content.Intent;
import android.os.Build;
import android.net.Uri;
import android.provider.Settings;
import org.json.JSONArray;
import org.json.JSONObject;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "RihabAdhan")
public class RihabAdhanPlugin extends Plugin {
    @PluginMethod public void play(PluginCall call) {
        String voice = call.getString("voice");
        if (RihabAdhanService.resource(voice) == 0) { call.reject("Unknown recording"); return; }
        getActivity().runOnUiThread(() -> {
            try {
                if (!RihabAdhanService.allowed(getContext())) { call.reject("Notifications or Do Not Disturb block playback"); return; }
                Intent intent = new Intent(getContext(), RihabAdhanService.class).setAction(RihabAdhanService.PLAY).putExtra("voice", voice);
                RihabAdhanService.state = "starting";
                if (Build.VERSION.SDK_INT >= 26) getContext().startForegroundService(intent);
                else getContext().startService(intent);
                call.resolve();
            } catch (RuntimeException error) { RihabAdhanService.state = "error"; call.reject("Cannot start Android audio service"); }
        });
    }
    @PluginMethod public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), RihabAdhanService.class));
        RihabAdhanService.state = "idle";
        call.resolve();
    }
    @PluginMethod public void alarmStatus(PluginCall call) {
        JSObject result=new JSObject();
        result.put("allowed",RihabAdhanAlarms.permitted(getContext()));
        result.put("count",RihabAdhanAlarms.futureCount(getContext()));
        result.put("continuous",RihabAdhanAlarms.continuous(getContext()));
        result.put("needsLocationRefresh",RihabAdhanAlarms.needsLocationRefresh(getContext()));
        call.resolve(result);
    }
    @PluginMethod public void openAlarmSettings(PluginCall call) {
        getActivity().runOnUiThread(()->{
            try{
                if(Build.VERSION.SDK_INT>=31&&!RihabAdhanAlarms.permitted(getContext()))
                    getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getContext().getPackageName())));
                call.resolve();
            }catch(RuntimeException e){call.reject("Cannot open exact alarm settings");}
        });
    }
    @PluginMethod public void scheduleAlarms(PluginCall call) {
        JSONArray events=call.getArray("events");
        if(events==null){call.reject("Missing events");return;}
        getActivity().runOnUiThread(()->{
            try{
                if(!RihabAdhanService.allowed(getContext()))throw new IllegalStateException("Notifications or DND block playback");
                RihabAdhanAlarms.replace(getContext(),events);
                JSObject result=new JSObject();result.put("count",RihabAdhanAlarms.futureCount(getContext()));call.resolve(result);
            }catch(Exception e){call.reject("Cannot schedule full adhan; verify exact alarm and notification access");}
        });
    }
    @PluginMethod public void enableRenewal(PluginCall call) {
        JSONObject config=call.getObject("config");
        if(config==null){call.reject("Missing renewal settings");return;}
        getActivity().runOnUiThread(()->{
            try{
                if(!RihabAdhanService.allowed(getContext()))throw new IllegalStateException("Playback blocked");
                RihabAdhanAlarms.enableRenewal(getContext(),config);
                JSObject result=new JSObject();result.put("count",RihabAdhanAlarms.futureCount(getContext()));call.resolve(result);
            }catch(Exception e){call.reject("Cannot enable continuous adhan renewal");}
        });
    }
    @PluginMethod public void cancelAlarms(PluginCall call) {
        getActivity().runOnUiThread(()->{try{RihabAdhanAlarms.cancel(getContext());call.resolve();}catch(RuntimeException e){call.reject("Cannot cancel alarms");}});
    }
    @PluginMethod public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("state", RihabAdhanService.state);
        call.resolve(result);
    }
}
