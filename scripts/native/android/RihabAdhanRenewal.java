package com.rihabalkhaliliyya.app;

import android.content.Context;
import android.icu.util.IslamicCalendar;
import android.icu.util.TimeZone;
import org.json.*;
import java.util.Arrays;
import java.util.HashSet;

/** Only explicit opt-in persists this local calculation configuration. */
final class RihabAdhanRenewal {
 static final String[] PRAYERS={"fajr","dhuhr","asr","maghrib","isha"};
 static JSONObject validate(Context context,JSONObject input)throws JSONException{
  double lat=input.getDouble("latitude"),lon=input.getDouble("longitude");
  String method=input.getString("method"),zone=input.getString("zone"),voice=input.getString("voice");
  int shadow=input.getInt("shadow");JSONArray enabled=input.getJSONArray("enabled");
  if(!Double.isFinite(lat)||!Double.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180||
    !Arrays.asList(java.util.TimeZone.getAvailableIDs()).contains(zone)||
    !Arrays.asList("egypt","umm-al-qura","mwl").contains(method)||(shadow!=1&&shadow!=2)||
    !RihabAdhanService.available(context,voice)||enabled.length()==0||enabled.length()>5)throw new IllegalArgumentException("Invalid renewal settings");
  HashSet<String> seen=new HashSet<>();
  for(int i=0;i<enabled.length();i++){String p=enabled.getString(i);if(!Arrays.asList(PRAYERS).contains(p)||!seen.add(p))throw new IllegalArgumentException("Invalid prayer");}
  return new JSONObject().put("latitude",lat).put("longitude",lon).put("method",method).put("zone",zone).put("voice",voice).put("shadow",shadow).put("enabled",enabled);
 }
 static boolean ramadan(long localDay,String zone){
  IslamicCalendar islamic=new IslamicCalendar(TimeZone.getTimeZone(zone));
  islamic.setCalculationType(IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
  islamic.setTimeInMillis(localDay);
  return islamic.get(IslamicCalendar.MONTH)==8;
 }
 static JSONArray plan(JSONObject config,long now)throws JSONException{
  java.util.TimeZone zone=java.util.TimeZone.getTimeZone(config.getString("zone"));
  String method=config.getString("method"),voice=config.getString("voice");
  HashSet<String> enabled=new HashSet<>();JSONArray selected=config.getJSONArray("enabled");
  for(int i=0;i<selected.length();i++)enabled.add(selected.getString(i));
  long first=RihabSolarTimes.midnight(RihabSolarTimes.civil(now,zone));
  JSONArray out=new JSONArray();
  for(int i=0;i<7;i++){
   long day=first+i*RihabSolarTimes.DAY;
   String civil=RihabSolarTimes.civil(day,RihabSolarTimes.UTC);
   // Local noon, not UTC midnight, selects the Umm al-Qura civil date.
   long localNoon=day+12*3600000L-zone.getOffset(day+12*3600000L);
   long[] times=RihabSolarTimes.times(civil,config.getDouble("latitude"),config.getDouble("longitude"),zone,method,config.getInt("shadow"),method.equals("umm-al-qura")&&ramadan(localNoon,zone.getID()));
   int slot=(int)Math.floorMod(day/RihabSolarTimes.DAY,7L);
   for(int j=0;j<5;j++)if(enabled.contains(PRAYERS[j])&&times[j]>now+1000)
    out.put(new JSONObject().put("id",RihabAdhanAlarms.FIRST+slot*5+j).put("at",times[j]).put("voice",j==0?"system":voice));
  }
  return out;
 }
}
