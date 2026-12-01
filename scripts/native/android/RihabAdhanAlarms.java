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
    static final int FIRST = 42000, COUNT = 35, MAINTENANCE = 42035;
    static final String MAINTAIN = ACTION + ".MAINTAIN";
    static final long HORIZON = 8L * 86400000, MAX_LATE = 120000;
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("rihab_adhan_alarms_v1", Context.MODE_PRIVATE); }
    private static AlarmManager manager(Context c) { return c.getSystemService(AlarmManager.class); }
    static boolean permitted(Context c) { return Build.VERSION.SDK_INT < 31 || manager(c).canScheduleExactAlarms(); }
    static String zone() { return TimeZone.getDefault().getID(); }
    private static PendingIntent pending(Context c, int id, int flag) {
        return PendingIntent.getBroadcast(c, id, new Intent(c, RihabAdhanAlarmReceiver.class).setAction(ACTION).putExtra("id", id), flag | PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent maintenance(Context c,int flag){return PendingIntent.getBroadcast(c,MAINTENANCE,new Intent(c,RihabAdhanAlarmReceiver.class).setAction(MAINTAIN),flag|PendingIntent.FLAG_IMMUTABLE);}
    static boolean continuous(Context c){return prefs(c).contains("renewal");}
    static void cancel(Context c) {
        if (!prefs(c).edit().clear().commit()) throw new IllegalStateException("Cannot clear alarm settings");
        PendingIntent m=maintenance(c,PendingIntent.FLAG_NO_CREATE);if(m!=null){manager(c).cancel(m);m.cancel();}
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
    static void enableRenewal(Context c,JSONObject input)throws Exception{
        if(!permitted(c))throw new SecurityException("Exact alarm access required");
        JSONObject clean=RihabAdhanRenewal.validate(input);
        JSONArray events=RihabAdhanRenewal.plan(clean,System.currentTimeMillis());
        if(events.length()==0)throw new IllegalArgumentException("No future prayer times");
        cancel(c);
        if(!prefs(c).edit().putString("renewal",clean.toString()).putString("zone",zone()).putString("events",events.toString()).commit())throw new IllegalStateException("Cannot save renewal");
        try{restore(c);}catch(RuntimeException e){cancel(c);throw e;}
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
        if(continuous(c)){
            try{
                JSONObject config=RihabAdhanRenewal.validate(new JSONObject(prefs(c).getString("renewal","")));
                JSONArray next=RihabAdhanRenewal.plan(config,now);
                // Remove expired slot alarms; do not discard other reminder namespaces.
                HashSet<Integer> keep=new HashSet<>();for(int i=0;i<next.length();i++)keep.add(next.getJSONObject(i).getInt("id"));
                for(int id=FIRST;id<FIRST+COUNT;id++)if(!keep.contains(id)){PendingIntent p=pending(c,id,PendingIntent.FLAG_NO_CREATE);if(p!=null){manager(c).cancel(p);p.cancel();}}
                if(!prefs(c).edit().putString("events",next.toString()).commit())throw new IllegalStateException("Cannot save refreshed schedule");
                events=next;
                manager(c).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,now+12*3600000L,maintenance(c,PendingIntent.FLAG_UPDATE_CURRENT));
            }catch(Exception e){throw new IllegalStateException("Cannot renew prayer schedule",e);}
        }
        for(int i=0;i<events.length();i++){
            JSONObject e=events.optJSONObject(i); if(e==null)continue;
            int id=e.optInt("id",-1); long at=e.optLong("at");
            if(id>=FIRST&&id<FIRST+COUNT&&at>now&&at<=now+HORIZON){
                String voice=e.optString("voice");
                if("system".equals(voice))manager(c).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pending(c,id,PendingIntent.FLAG_UPDATE_CURRENT));
                else if(RihabAdhanService.resource(voice)!=0)manager(c).setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pending(c,id,PendingIntent.FLAG_UPDATE_CURRENT));
            }
        }
    }
    static String consume(Context c,int id) {
        if(!permitted(c)||!zone().equals(prefs(c).getString("zone","")))return null;
        JSONArray events=read(c),remaining=new JSONArray(); String voice=null; long now=System.currentTimeMillis();
        for(int i=0;i<events.length();i++){
            JSONObject e=events.optJSONObject(i);if(e==null)continue;
            if(e.optInt("id")==id){long at=e.optLong("at"); if(now<at){remaining.put(e);continue;} if(now-at<=("system".equals(e.optString("voice"))?15*60000L:MAX_LATE))voice=e.optString("voice");}
            else if(e.optLong("at")>now-MAX_LATE)remaining.put(e);
        }
        // Consume before playback; duplicate or stale delivery cannot replay.
        if(!prefs(c).edit().putString("events",remaining.toString()).commit())return null;
        return "system".equals(voice)||RihabAdhanService.resource(voice)!=0?voice:null;
    }
}
