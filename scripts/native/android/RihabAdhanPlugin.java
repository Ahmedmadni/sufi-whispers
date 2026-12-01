package com.rihabalkhaliliyya.app;
import android.content.Intent;
import android.os.Build;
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
    @PluginMethod public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("state", RihabAdhanService.state);
        call.resolve(result);
    }
}
