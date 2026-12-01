package com.rihabalkhaliliyya.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashSet;
import java.util.TimeZone;

/** User-approved, bounded future alarms. No location or network access. */
final class RihabAdhanAlarms {
    static final String ACTION = "com.rihabalkhaliliyya.app.ADHAN_ALARM";
    static final int FIRST = 42000, COUNT = 35;
    static final long HORIZON = 8L * 86400000, MAX_LATE = 120000;
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("rihab_adhan_alarms_v1", Context.MODE_PRIVATE); }
    private static AlarmManager manager(Context c) { return c.getSystemService(AlarmManager.class); }
    static boolean permitted(Context c) { return Build.VERSION.SDK_INT < 31 || manager(c).canScheduleExactAlarms(); }
    static String zone() { return TimeZone.getDefault().getID(); }
    private static PendingIntent pending(Context c, int id, int flag) {
        return PendingIntent.getBroadcast(c, id, new Intent(c, RihabAdhanAlarmReceiver.class).setAction(ACTION).putExtra("id", id), flag | PendingIntent.FLAG_IMMUTABLE);
    }
    static void cancel(Context c) {
        if (!prefs(c).edit().clear().commit()) throw new IllegalStateException("Cannot clear alarm settings");
        for(int id=FIRST; id<FIRST+COUNT; id++) {
            PendingIntent p=pending(c,id,PendingIntent.FLAG_NO_CREATE);
            if(p!=null){manager(c).cancel(p);p.cancel();}
        }
    }
    static JSONArray read(Context c) {
        try {return new JSONArray(prefs(c).getString("events","[]"));} catch(Exception e){return new JSONArray();}
    }
    static void replace(Context c, JSONArray events) throws Exception {
        if(!permitted(c))throw new SecurityException("Exact alarm access required");
        if(events.length()==0||events.length()>COUNT)throw new IllegalArgumentException("Invalid alarm count");
        long now=System.currentTimeMillis();
        HashSet<Integer> ids=new HashSet<>();
        JSONArray clean=new JSONArray();
        for(int i=0;i<events.length();i++){
            JSONObject e=events.getJSONObject(i);
            int id=e.getInt("id"); long at=e.getLong("at"); String voice=e.getString("voice");
            if(id<FIRST||id>=FIRST+COUNT||!ids.add(id)||at<=now||at>now+HORIZON||RihabAdhanService.resource(voice)==0)
                throw new IllegalArgumentException("Invalid scheduled adhan");
            clean.put(new JSONObject().put("id",id).put("at",at).put("voice",voice));
        }
        cancel(c);
        if(!prefs(c).edit().putString("events",clean.toString()).putString("zone",zone()).commit())
            throw new IllegalStateException("Cannot save schedule");
        try { restore(c); } catch(Exception e){cancel(c);throw e;}
    }
    static int futureCount(Context c) {
        if(!permitted(c)||!zone().equals(prefs(c).getString("zone","")))return 0;
        int count=0; long now=System.currentTimeMillis(); JSONArray events=read(c);
        for(int i=0;i<events.length();i++){JSONObject e=events.optJSONObject(i);if(e!=null&&e.optLong("at")>now)count++;}
        return count;
    }
    static void restore(Context c) {
        if(!zone().equals(prefs(c).getString("zone",""))){cancel(c);return;}
        if(!permitted(c))return;
        long now=System.currentTimeMillis(); JSONArray events=read(c);
        for(int i=0;i<events.length();i++){
            JSONObject e=events.optJSONObject(i); if(e==null)continue;
            int id=e.optInt("id",-1); long at=e.optLong("at");
            if(id>=FIRST&&id<FIRST+COUNT&&at>now&&at<=now+HORIZON&&RihabAdhanService.resource(e.optString("voice"))!=0)
                manager(c).setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pending(c,id,PendingIntent.FLAG_UPDATE_CURRENT));
        }
    }
    static String consume(Context c,int id) {
        if(!permitted(c)||!zone().equals(prefs(c).getString("zone","")))return null;
        JSONArray events=read(c),remaining=new JSONArray(); String voice=null; long now=System.currentTimeMillis();
        for(int i=0;i<events.length();i++){
            JSONObject e=events.optJSONObject(i);if(e==null)continue;
            if(e.optInt("id")==id){long at=e.optLong("at"); if(now>=at&&now-at<=MAX_LATE)voice=e.optString("voice");}
            else if(e.optLong("at")>now-MAX_LATE)remaining.put(e);
        }
        // Consume before playback; duplicate or stale delivery cannot replay.
        if(!prefs(c).edit().putString("events",remaining.toString()).commit())return null;
        return RihabAdhanService.resource(voice)!=0?voice:null;
    }
}
