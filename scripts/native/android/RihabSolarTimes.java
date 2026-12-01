package com.rihabalkhaliliyya.app;
import java.util.*;
import java.text.SimpleDateFormat;

/** Mirrors the approximate NOAA model in prayer-times.ts; no Android dependencies. */
final class RihabSolarTimes {
 static final long DAY=86400000L, MIN=60000L;
 static final double RAD=Math.PI/180;
 static final TimeZone UTC=TimeZone.getTimeZone("UTC");
 static String civil(long t,TimeZone zone){
  SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM-dd",Locale.US);fmt.setTimeZone(zone);return fmt.format(new Date(t));
 }
 static long midnight(String day){
  try{SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM-dd",Locale.US);fmt.setLenient(false);fmt.setTimeZone(UTC);return fmt.parse(day).getTime();}
  catch(Exception e){throw new IllegalArgumentException("Invalid civil date",e);}
 }
 static double[] solar(double t){
  Calendar c=new GregorianCalendar(UTC,Locale.US);c.setTimeInMillis((long)t);int year=c.get(Calendar.YEAR);
  c.clear();c.set(year,Calendar.JANUARY,1);long first=c.getTimeInMillis();
  c.clear();c.set(year+1,Calendar.JANUARY,1);double days=(c.getTimeInMillis()-first)/(double)DAY;
  double g=2*Math.PI/days*((t-first)/DAY-.5);
  double eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  double dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  return new double[]{eq,dec};
 }
 static double noon(long base,double lon){
  double t=base+(720-4*lon)*MIN;
  for(int i=0;i<3;i++)t=base+(720-4*lon-solar(t)[0])*MIN;
  return t;
 }
 interface Altitude{double get(double dec);}
 static long event(long base,double noon,double lat,double lon,Altitude altitude,int direction){
  double t=noon;
  for(int i=0;i<4;i++){
   double[] s=solar(t);double ratio=(Math.sin(altitude.get(s[1]))-Math.sin(lat)*Math.sin(s[1]))/(Math.cos(lat)*Math.cos(s[1]));
   if(!Double.isFinite(ratio)||ratio < -1||ratio > 1)return -1;
   t=base+(720-4*lon-s[0]+direction*4*Math.acos(ratio)/RAD)*MIN;
  }
  return Math.round(t/MIN)*MIN;
 }
 static long[] times(String day,double latitude,double lon,TimeZone zone,String method,int shadow,boolean ramadan){
  if(!Double.isFinite(latitude)||!Double.isFinite(lon)||Math.abs(latitude)>90||Math.abs(lon)>180||(shadow!=1&&shadow!=2)||!Arrays.asList("egypt","umm-al-qura","mwl").contains(method))throw new IllegalArgumentException("Invalid prayer options");
  long nominal=midnight(day),base=Long.MIN_VALUE;
  for(long candidate:new long[]{nominal,nominal-DAY,nominal+DAY})if(civil((long)noon(candidate,lon),zone).equals(day)){base=candidate;break;}
  if(base==Long.MIN_VALUE)throw new IllegalArgumentException("No solar transit");
  double transit=noon(base,lon),lat=latitude*RAD;
  double dawn=method.equals("egypt")?19.5:method.equals("umm-al-qura")?18.5:18;
  double dusk=method.equals("egypt")?17.5:17;
  long fajr=event(base,transit,lat,lon,d->-dawn*RAD,-1);
  long dhuhr=(long)Math.ceil(transit/MIN)*MIN;
  long asr=event(base,transit,lat,lon,d->Math.atan(1/(shadow+Math.tan(Math.abs(lat-d)))),1);
  long maghrib=event(base,transit,lat,lon,d->-.833*RAD,1);
  long isha=method.equals("umm-al-qura")?(maghrib<0?-1:maghrib+(ramadan?120:90)*MIN):event(base,transit,lat,lon,d->-dusk*RAD,1);
  return new long[]{fajr,dhuhr,asr,maghrib,isha};
 }
}
