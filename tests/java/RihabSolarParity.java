package com.rihabalkhaliliyya.app;
import java.util.TimeZone;
import java.io.BufferedReader;
import java.io.InputStreamReader;
public class RihabSolarParity {
 public static void main(String[] args)throws Exception{
  BufferedReader reader=new BufferedReader(new InputStreamReader(System.in));
  String line;
  while((line=reader.readLine())!=null){
   String[] v=line.split("\\|");
   long[] times=RihabSolarTimes.times(v[0],Double.parseDouble(v[1]),Double.parseDouble(v[2]),TimeZone.getTimeZone(v[3]),v[4],Integer.parseInt(v[5]),Boolean.parseBoolean(v[6]));
   for(int i=0;i<times.length;i++){if(i>0)System.out.print(",");System.out.print(times[i]);}
   System.out.println();
  }
 }
}
