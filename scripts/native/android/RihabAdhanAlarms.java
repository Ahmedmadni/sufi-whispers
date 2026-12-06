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
    private static PendingIntent pending(Context c, int id, int flag) {return pending(c,id,flag,-1);}
    private static PendingIntent pending(Context c, int id, int flag,long at) {
        return PendingIntent.getBroadcast(c, id, new Intent(c, RihabAdhanAlarmReceiver.class).setAction(ACTION).putExtra("id", id).putExtra("at",at), flag | PendingIntent.FLAG_IMMUTABLE);
    }
    private static long lateness(JSONObject e){return "system".equals(e.optString("voice"))?15*60000L:MAX_LATE;}
    private static long delivered(Context c,int id){return prefs(c).getLong("delivered_"+id,Long.MIN_VALUE);}
    private static PendingIntent maintenance(Context c,int flag){return PendingIntent.getBroadcast(c,MAINTENANCE,new Intent(c,RihabAdhanAlarmReceiver.class).setAction(MAINTAIN),flag|PendingIntent.FLAG_IMMUTABLE);}
    static boolean usesVoice(Context c,String id){
        if(id==null)return false;
        try{if(id.equals(new JSONObject(prefs(c).getString("renewal","{}")).optString("voice")))return true;}catch(Exception ignored){}
        JSONArray events=read(c);long now=System.currentTimeMillis();
        for(int i=0;i<events.length();i++){JSONObject e=events.optJSONObject(i);if(e!=null&&id.equals(e.optString("voice"))&&e.optLong("at")>now-MAX_LATE)return true;}
        return false;
    }
    static boolean continuous(Context c){return prefs(c).contains("renewal");}
    static JSONObject savedConfig(Context c){
        if(!continuous(c))return null;
        try{return new JSONObject(prefs(c).getString("renewal",""));}catch(Exception ignored){return null;}
    }
    static boolean needsLocationRefresh(Context c){return prefs(c).getBoolean("needs_location_refresh",false);}
    static void pauseForTimezoneChange(Context c){
        if(!continuous(c)){cancel(c);return;}
        SharedPreferences.Editor editor=prefs(c).edit().remove("events").putBoolean("needs_location_refresh",true);
        if(!editor.commit())throw new IllegalStateException("Cannot pause schedule safely");
        PendingIntent m=maintenance(c,PendingIntent.FLAG_NO_CREATE);if(m!=null){manager(c).cancel(m);m.cancel();}
        for(int id=FIRST;id<FIRST+COUNT;id++){PendingIntent p=pending(c,id,PendingIntent.FLAG_NO_CREATE);if(p!=null){manager(c).cancel(p);p.cancel();}}
    }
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
            if(id<FIRST||id>=FIRST+COUNT||!ids.add(id)||at<=now||at>now+HORIZON||!RihabAdhanService.available(c,voice))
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
        JSONObject clean=RihabAdhanRenewal.validate(c,input);
        JSONArray events=RihabAdhanRenewal.plan(clean,System.currentTimeMillis());
        if(events.length()==0)throw new IllegalArgumentException("No future prayer times");
        cancel(c);
        if(!prefs(c).edit().putString("renewal",clean.toString()).putString("zone",zone()).putString("events",events.toString()).commit())throw new IllegalStateException("Cannot save renewal");
        try{restore(c);}catch(RuntimeException e){cancel(c);throw e;}
    }
    static JSONArray configuredVoices(Context c) {
        java.util.LinkedHashSet<String> ids=new java.util.LinkedHashSet<>();
        try {
            String voice=new JSONObject(prefs(c).getString("renewal","{}")).optString("voice");
            if(!voice.isEmpty()&&!"system".equals(voice))ids.add(voice);
        } catch(Exception ignored){}
        JSONArray events=read(c);long now=System.currentTimeMillis();
        for(int i=0;i<events.length();i++){
            JSONObject e=events.optJSONObject(i);if(e==null||e.optLong("at")<=now)continue;
            String voice=e.optString("voice");
            if(!voice.isEmpty()&&!"system".equals(voice))ids.add(voice);
        }
        JSONArray result=new JSONArray();for(String id:ids)result.put(id);
        return result;
    }
    static JSONArray missingVoices(Context c,JSONArray voices) {
        JSONArray missing=new JSONArray();
        for(int i=0;i<voices.length();i++){
            String voice=voices.optString(i);
            if(!RihabAdhanService.available(c,voice))missing.put(voice);
        }
        return missing;
    }
    static int futureCount(Context c) {
        if(needsLocationRefresh(c)||!permitted(c)||!zone().equals(prefs(c).getString("zone","")))return 0;
        int count=0; long now=System.currentTimeMillis(); JSONArray events=read(c);
        for(int i=0;i<events.length();i++){JSONObject e=events.optJSONObject(i);if(e!=null&&e.optLong("at")>now&&("system".equals(e.optString("voice"))||RihabAdhanService.available(c,e.optString("voice"))))count++;}
        return count;
    }
    // Read only the next actually saved, playable alarm. No network or new location.
    static JSONObject nextAlarm(Context c) {
        // Show the next alarm for both continuous renewal and a saved one-shot
        // seven-day schedule. The stored zone is authoritative in either mode.
        if(futureCount(c)==0)return null;
        JSONObject config=savedConfig(c);
        String zone=config!=null?config.optString("zone",prefs(c).getString("zone","")):prefs(c).getString("zone","");
        if(!java.util.Arrays.asList(TimeZone.getAvailableIDs()).contains(zone))return null;
        long now=System.currentTimeMillis(),best=Long.MAX_VALUE;
        JSONObject result=null;JSONArray events=read(c);
        for(int i=0;i<events.length();i++){
            JSONObject e=events.optJSONObject(i);if(e==null)continue;
            int id=e.optInt("id",-1);long at=e.optLong("at");
            String voice=e.optString("voice");
            if(id<FIRST||id>=FIRST+COUNT||at<=now||at>=best||at<=delivered(c,id))continue;
            if(!"system".equals(voice)&&!RihabAdhanService.available(c,voice))continue;
            try{
                result=new JSONObject().put("prayer",RihabAdhanRenewal.PRAYERS[(id-FIRST)%5])
                    .put("at",at).put("zone",zone).put("system", "system".equals(voice));
                best=at;
            }catch(Exception ignored){return null;}
        }
        return result;
    }
    static void restoreSavedOnResume(Context c) {
        if(!continuous(c)&&read(c).length()==0)return;
        restore(c);
    }
    static void restore(Context c) {
        if(needsLocationRefresh(c))return;
        if(!zone().equals(prefs(c).getString("zone",""))){pauseForTimezoneChange(c);return;}
        if(!permitted(c))return;
        long now=System.currentTimeMillis(); JSONArray events=read(c);
        if(continuous(c)){
            try{
                JSONObject config=RihabAdhanRenewal.validate(c,new JSONObject(prefs(c).getString("renewal","")));
                JSONArray generated=RihabAdhanRenewal.plan(config,now),next=new JSONArray();
                HashSet<Integer> seen=new HashSet<>();
                for(int i=0;i<generated.length();i++){
                    JSONObject e=generated.getJSONObject(i);int id=e.getInt("id");
                    if(e.getLong("at")>delivered(c,id)){next.put(e);seen.add(id);}
                }
                // Preserve still-due alarms during a simultaneous maintenance/other prayer delivery.
                // Never generate an alarm for an already consumed timestamp after a clock rollback.
                for(int i=0;i<events.length();i++){
                    JSONObject e=events.optJSONObject(i);if(e==null)continue;
                    int id=e.optInt("id",-1);long at=e.optLong("at");
                    if(id>=FIRST&&id<FIRST+COUNT&&!seen.contains(id)&&at<=now&&now-at<=lateness(e)&&at>delivered(c,id)){next.put(e);seen.add(id);}
                }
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
            if(id>=FIRST&&id<FIRST+COUNT&&at>now&&at<=now+HORIZON&&at>delivered(c,id)){
                String voice=e.optString("voice");
                if("system".equals(voice)||RihabAdhanService.available(c,voice))manager(c).setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pending(c,id,PendingIntent.FLAG_UPDATE_CURRENT,at));
            }
        }
    }
    static String consume(Context c,int id,long expectedAt) {
        if(!permitted(c)||!zone().equals(prefs(c).getString("zone","")))return null;
        JSONArray events=read(c),remaining=new JSONArray(); String voice=null; long now=System.currentTimeMillis();
        long consumedAt=Long.MIN_VALUE;
        for(int i=0;i<events.length();i++){
            JSONObject e=events.optJSONObject(i);if(e==null)continue;
            if(e.optInt("id")==id){
                long at=e.optLong("at");
                if(at!=expectedAt||now<at){remaining.put(e);continue;}
                if(at>delivered(c,id)&&now-at<=lateness(e)){voice=e.optString("voice");consumedAt=at;}
            }else if(e.optLong("at")>now-lateness(e))remaining.put(e);
        }
        // Consume before playback; duplicate or stale delivery cannot replay.
        SharedPreferences.Editor editor=prefs(c).edit().putString("events",remaining.toString());
        if(consumedAt!=Long.MIN_VALUE)editor.putLong("delivered_"+id,consumedAt);
        if(!editor.commit())return null;
        return "system".equals(voice)||RihabAdhanService.available(c,voice)?voice:null;
    }
}
