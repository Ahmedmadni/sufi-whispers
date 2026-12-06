package com.rihabalkhaliliyya.app;
import android.app.Activity;
import android.content.Intent;
import android.content.Context;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.annotation.ActivityCallback;
import java.io.File;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import java.util.concurrent.atomic.AtomicBoolean;
import android.net.Uri;
import android.provider.Settings;
import org.json.JSONArray;
import org.json.JSONObject;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "RihabAdhan")
public class RihabAdhanPlugin extends Plugin {
    private final AtomicBoolean importing=new AtomicBoolean(false);
    private final Handler main=new Handler(Looper.getMainLooper());
    @Override protected void handleOnResume() {
        super.handleOnResume();
        // Android force-stop may remove alarms while retaining the saved settings.
        // Restore future alarms on explicit foreground return, never play media here.
        try { RihabAdhanAlarms.restoreSavedOnResume(getContext()); }
        catch(RuntimeException e) { android.util.Log.w("RihabAdhan","Saved schedule restoration unavailable",e); }
    }
    @PluginMethod public void play(PluginCall call) {
        String voice = call.getString("voice");
        if (!RihabAdhanService.available(getContext(),voice)) { call.reject("Unknown recording"); return; }
        getActivity().runOnUiThread(() -> {
            try {
                if (!RihabAdhanService.allowed(getContext())) { call.reject("Notifications or alarm audio settings block playback"); return; }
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
    @PluginMethod public void listRadioVoices(PluginCall call){
        JSONArray ids=new JSONArray();
        for(String id:RihabRadioAdhan.IDS)if(RihabRadioAdhan.available(getContext(),id))ids.put(id);
        JSObject result=new JSObject();result.put("ids",ids);call.resolve(result);
    }
    @PluginMethod public void importRadioVoice(PluginCall call){
        String id=call.getString("id");
        if(!Boolean.TRUE.equals(call.getBoolean("authorized"))||!RihabRadioAdhan.editable(getContext(),id)){
            call.reject("Confirm authorized audio and cancel any active schedule before importing");return;
        }
        if(!importing.compareAndSet(false,true)){call.reject("Another recording import is active");return;}
        try{
            Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*");
            startActivityForResult(call,pick,"radioAudioPicked");
        }catch(RuntimeException e){importing.set(false);call.reject("Cannot open audio picker");}
    }
    @ActivityCallback private void radioAudioPicked(PluginCall call,ActivityResult result){
        if(call==null){importing.set(false);return;}
        if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null){importing.set(false);call.reject("Audio selection canceled");return;}
        String id=call.getString("id");Uri uri=result.getData().getData();Context c=getContext().getApplicationContext();
        new Thread(()->{
            File tmp=null;
            try{
                tmp=RihabRadioAdhan.stage(c,uri);
                final File staged=tmp;
                if(!main.post(()->{
                    try{RihabRadioAdhan.install(c,id,staged);call.resolve();}
                    catch(Exception e){call.reject("Cannot replace a scheduled recording");}
                    finally{staged.delete();importing.set(false);}
                }))throw new IllegalStateException("Main thread unavailable");
            }catch(Exception e){if(tmp!=null)tmp.delete();importing.set(false);call.reject("Choose a playable audio-only file up to 8 MiB, 20 seconds to 10 minutes");}
        },"rihab-radio-import").start();
    }
    @PluginMethod public void removeRadioVoice(PluginCall call){
        getActivity().runOnUiThread(()->{
            try{RihabRadioAdhan.remove(getContext(),call.getString("id"));call.resolve();}
            catch(Exception e){call.reject("Cancel playback or active schedule before removing audio");}
        });
    }
    @PluginMethod public void alarmStatus(PluginCall call) {
        main.post(()->{
            JSObject result=new JSObject();
            result.put("allowed",RihabAdhanAlarms.permitted(getContext()));
            result.put("count",RihabAdhanAlarms.futureCount(getContext()));
            result.put("continuous",RihabAdhanAlarms.continuous(getContext()));
            JSONObject config=RihabAdhanAlarms.savedConfig(getContext());
            if(config!=null)result.put("config",config);
            JSONObject next=RihabAdhanAlarms.nextAlarm(getContext());
            if(next!=null)result.put("nextAlarm",next);
            result.put("needsLocationRefresh",RihabAdhanAlarms.needsLocationRefresh(getContext()));
            JSONArray voices=RihabAdhanAlarms.configuredVoices(getContext());
            result.put("configuredVoices",voices);
            result.put("missingVoices",RihabAdhanAlarms.missingVoices(getContext(),voices));
            call.resolve(result);
        });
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
                if(!RihabAdhanService.allowed(getContext()))throw new IllegalStateException("Notifications or alarm audio settings block playback");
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
