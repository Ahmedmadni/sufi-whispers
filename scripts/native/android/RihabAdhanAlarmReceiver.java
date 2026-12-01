package com.rihabalkhaliliyya.app;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.*;
import android.os.Build;
import android.util.Log;

public class RihabAdhanAlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent) {
        String action=intent.getAction();
        try {
            if(Intent.ACTION_TIMEZONE_CHANGED.equals(action)){RihabAdhanAlarms.pauseForTimezoneChange(c);return;}
            if(Intent.ACTION_BOOT_COMPLETED.equals(action)||Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)||
               Intent.ACTION_TIME_CHANGED.equals(action)||AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED.equals(action)){
                RihabAdhanAlarms.restore(c);return; // never start media from boot
            }
            if(RihabAdhanAlarms.MAINTAIN.equals(action)){RihabAdhanAlarms.restore(c);return;}
            if(!RihabAdhanAlarms.ACTION.equals(action))return;
            String voice=RihabAdhanAlarms.consume(c,intent.getIntExtra("id",-1),intent.getLongExtra("at",-1));
            if(RihabAdhanAlarms.continuous(c)){try{RihabAdhanAlarms.restore(c);}catch(RuntimeException e){Log.w("RihabAdhan","Renewal unavailable",e);}}
            if("system".equals(voice)){
                NotificationManager manager=c.getSystemService(NotificationManager.class);
                if(!manager.areNotificationsEnabled())return;
                String channel="rihab-prayer-system-v1";
                if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel(channel,"الصلاة — صوت النظام",NotificationManager.IMPORTANCE_HIGH));
                Notification.Builder builder=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,channel):new Notification.Builder(c).setDefaults(Notification.DEFAULT_SOUND);
                manager.notify(42036,builder.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("حان وقت صلاة الفجر").setContentText("تذكير بالمواقيت الحسابية — رحاب الخليلية").setAutoCancel(true).build());
                return;
            }
            if(voice==null||!RihabAdhanService.allowed(c))return;
            if("playing".equals(RihabAdhanService.state)||"starting".equals(RihabAdhanService.state))return;
            Intent play=new Intent(c,RihabAdhanService.class).setAction(RihabAdhanService.PLAY).putExtra("voice",voice).putExtra("scheduled",true);
            RihabAdhanService.state="starting";
            if(Build.VERSION.SDK_INT>=26)c.startForegroundService(play);else c.startService(play);
        }catch(RuntimeException e){RihabAdhanService.state="error";Log.w("RihabAdhan","Alarm operation unavailable",e);}
    }
}
