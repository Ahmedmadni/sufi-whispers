package com.rihabalkhaliliyya.app;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.media.*;
import android.os.*;
import java.io.FileInputStream;
import java.io.IOException;

/** One-shot local playback, explicit user action or approved exact alarm. */
public class RihabAdhanService extends Service {
    static final String CHANNEL = "rihab-adhan-playback-v1";
    static final String PLAY = "com.rihabalkhaliliyya.app.PLAY_ADHAN";
    static final String STOP = "com.rihabalkhaliliyya.app.STOP_ADHAN";
    static final int NOTICE = 41036;
    static volatile String state = "idle";
    private MediaPlayer player;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private boolean held;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final AudioManager.OnAudioFocusChangeListener listener = change -> {
        if (change < 0) handler.post(() -> finish("interrupted"));
    };
    static int resource(String id) {
        if ("beautiful".equals(id)) return R.raw.rihab_adhan_beautiful;
        if ("azan".equals(id)) return R.raw.rihab_adhan_azan;
        return 0;
    }
    static boolean available(Context context,String id) {
        return resource(id)!=0||RihabRadioAdhan.available(context,id);
    }
    static void channel(Context context) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CHANNEL, "مشغل الأذان", NotificationManager.IMPORTANCE_LOW);
            c.setSound(null, null);
            c.enableVibration(false);
            context.getSystemService(NotificationManager.class).createNotificationChannel(c);
        }
    }
    static boolean allowed(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled()) return false;
        // Do not query getCurrentInterruptionFilter: Android returns UNKNOWN without
        // notification-policy access. Keep that sensitive permission out of this app;
        // USAGE_ALARM/STREAM_ALARM lets Android enforce the user's DND policy itself.
        channel(context);
        return Build.VERSION.SDK_INT < 26 || manager.getNotificationChannel(CHANNEL).getImportance() != NotificationManager.IMPORTANCE_NONE;
    }
    @Override public IBinder onBind(Intent intent) { return null; }
    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && STOP.equals(intent.getAction())) {
            finish("idle"); return START_NOT_STICKY;
        }
        if (intent == null || !PLAY.equals(intent.getAction()) || !available(this,intent.getStringExtra("voice"))) {
            finish("idle"); return START_NOT_STICKY;
        }
        try {
            channel(this);
            Intent stop = new Intent(this, RihabAdhanService.class).setAction(STOP);
            PendingIntent stopAction = PendingIntent.getService(this, NOTICE, stop, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder builder = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
            Notification notification = builder.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("الأذان — رحاب الخليلية")
                .setContentText("تشغيل التسجيل الكامل").setOnlyAlertOnce(true).setOngoing(true)
                .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_pause, "إيقاف", stopAction).build()).build();
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTICE, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NOTICE, notification);
            releasePlayer();
            if (!allowed(this)) { finish("blocked"); return START_NOT_STICKY; }
            audio = getSystemService(AudioManager.class);
            boolean scheduled = intent.getBooleanExtra("scheduled", false);
            int stream = scheduled ? AudioManager.STREAM_ALARM : AudioManager.STREAM_MUSIC;
            if (audio.getStreamVolume(stream) == 0) { finish("blocked"); return START_NOT_STICKY; }
            AudioAttributes attrs = new AudioAttributes.Builder().setUsage(scheduled ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
            if (Build.VERSION.SDK_INT >= 26) {
                focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(attrs).setOnAudioFocusChangeListener(listener, handler).build();
                held = audio.requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
            } else held = audio.requestAudioFocus(listener, stream, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
            if (!held) { finish("interrupted"); return START_NOT_STICKY; }
            String voice=intent.getStringExtra("voice");
            if(RihabRadioAdhan.known(voice)){
                player=new MediaPlayer();
                player.setAudioAttributes(attrs);
                try(FileInputStream input=new FileInputStream(RihabRadioAdhan.file(this,voice))){
                    player.setDataSource(input.getFD());
                }
                player.prepare();
            }else player = MediaPlayer.create(this, resource(voice), attrs, 0);
            if (player == null) { finish("error"); return START_NOT_STICKY; }
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            player.setLooping(false);
            player.setOnCompletionListener(p -> finish("completed"));
            player.setOnErrorListener((p, what, extra) -> {finish("error");return true;});
            player.start();
            state = "playing";
        } catch (RuntimeException | IOException error) { finish("error"); }
        return START_NOT_STICKY;
    }
    private void releasePlayer() {
        if (player != null) { player.release(); player = null; }
        if (held && audio != null) {
            if (Build.VERSION.SDK_INT >= 26 && focus != null) audio.abandonAudioFocusRequest(focus);
            else audio.abandonAudioFocus(listener);
        }
        held = false; focus = null;
    }
    private void finish(String result) {
        state = result;
        releasePlayer();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }
    @Override public void onDestroy() {
        releasePlayer();
        if ("playing".equals(state) || "starting".equals(state)) state = "idle";
        super.onDestroy();
    }
}
